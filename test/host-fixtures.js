import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { KeystoneService } from '../src/service.js';

export const scopeData = (title, extra = {}) => ({ title, goal: `${title}的可查结果`, scope: `${title}只承担自身约定职责`,
  nonGoals: ['不修改相邻 Story 的责任范围'], acceptance: [`${title}可验证`], qualityChecks: [], ...extra });

export async function fixture(t, options = {}) {
  const directory = await mkdtemp(path.join(tmpdir(), 'dsh-keystone-host-'));
  const root = path.join(directory, 'workspace');
  await mkdir(root);
  const config = { storageRoot: path.join(directory, 'dsh-home', 'keystone') };
  const agents = new Map();
  const observations = new Map();
  const controls = [];
  const interrupts = [];
  const drains = [];
  const leader = { id: 'leader', status: 'idle', session: { header: { id: 'leader', cwd: root }, cwd: root } };
  agents.set(leader.id, leader);
  const ctx = {
    agents: { get: id => agents.get(id), roots: () => [...agents.values()].filter(agent => !agent.runtimeParentId) },
    workingDirectory: { get: session => session.cwd ?? session.header.cwd },
    subagents: {
      getProvider: name => name === 'spawn' && options.available !== false ? { name } : undefined,
      listDescendants: async () => [],
      interrupt: (childId, authority) => { interrupts.push({ childId, authority }); },
      async drainChildren(parent, ids) {
        drains.push([parent.id, ...ids]);
        assert.equal(agents.get(parent.id), parent);
        for (const id of ids) {
          const control = controls.find(item => item.child.id === id);
          if (control) await control.activation.dispose();
          else agents.delete(id);
        }
      },
      async startActivation(spec) {
        if (options.startError) throw options.startError;
        let resolve;
        let reject;
        let finished = false;
        const result = new Promise((done, fail) => { resolve = done; reject = fail; });
        const child = { id: spec.childId, status: 'running', runtimeParentId: spec.request.parent.id,
          session: { header: { id: spec.childId, parentSession: spec.request.parent.id, origin: 'subagent', cwd: spec.request.cwd }, cwd: spec.request.cwd } };
        agents.set(child.id, child);
        const messageId = `message-${child.id}`;
        const control = { spec, child, messageId, disposed: 0,
          rejectResult(error) { if (!finished) { finished = true; reject(error); } },
          finish(value = { stopReason: 'completed', output: [{ type: 'text', text: '实际结果' }] }) {
            if (finished) return;
            finished = true;
            child.status = 'idle';
            const kind = value.stopReason === 'completed' ? 'completed' : value.stopReason === 'aborted' ? 'aborted' : 'error';
            observations.set(child.id, {
              source: 'prepared', header: child.session.header, inheritedEventCount: 0,
              projections: { values: { workingDirectory: child.session.cwd } },
              events: [
                { seq: 0, type: 'turn/start', data: { turn: 1 } },
                { seq: 1, type: 'user/message', data: { id: messageId, content: spec.request.prompt } },
                { seq: 2, type: 'assistant/message', data: { turn: 1, step: 1, message: { content: value.output ?? [] } } },
                { seq: 3, type: 'turn/end', data: { turn: 1, reason: { kind } } },
              ],
            });
            resolve(value);
          },
        };
        const activation = { childId: child.id, messageId, result,
          async dispose() { control.disposed++; control.finish({ stopReason: 'aborted', output: [] }); agents.delete(child.id); },
        };
        control.activation = activation;
        controls.push(control);
        if (options.onStart) await options.onStart(control, ctx);
        return activation;
      },
    },
    sessionController: {
      async state({ sessionId }) {
        const live = agents.get(sessionId);
        const observation = observations.get(sessionId);
        return { cursor: observation?.events.at(-1)?.seq ?? -1, active: Boolean(live),
          running: live?.status === 'running', queue: live ? [] : null, pendingInput: [] };
      },
    },
    sessionQuery: {
      async observeSession(id) {
        const observation = observations.get(id);
        if (!observation) throw Object.assign(new Error('Session not found'), { code: 'NOT_FOUND' });
        return { ...structuredClone(observation), cursor: observation.events.at(-1)?.seq ?? -1,
          [Symbol.dispose]() { options.onDispose?.(); } };
      },
    },
  };
  const service = new KeystoneService(ctx, config);
  const f = { root, config, ctx, leader, agents, observations, controls, interrupts, drains, service, requirementId: null };
  t.after(async () => {
    for (const control of controls) control.finish({ stopReason: 'aborted', output: [] });
    await service.close();
    assert.equal(path.resolve(directory), directory);
    assert.ok(directory.startsWith(path.join(tmpdir(), 'dsh-keystone-host-')));
    await rm(directory, { recursive: true, force: true });
  });
  f.raw = (payload, source = 'agent', agent = leader, metadata = {}) => service.handle(agent, payload, source,
    source === 'user' ? { commandId: randomUUID(), ...metadata } : metadata);
  f.create = async (data = {}) => {
    const response = await f.raw({ type: 'mutate', action: 'create_requirement', requestId: randomUUID(),
      data: scopeData('工程', { policy: { mode: 'autonomous', checkpoints: [] }, delivery: { kind: 'documents', target: '需求文档' }, shared: '统一接口版本为 v1', ...data }) });
    assert.equal(response.ok, true, JSON.stringify(response));
    f.requirementId = response.requirementId;
    return response.result.requirement;
  };
  f.read = async () => {
    const response = await f.raw({ type: 'query', view: 'requirement', requirementId: f.requirementId });
    assert.equal(response.ok, true, JSON.stringify(response));
    return response.result.requirement;
  };
  f.mutate = async (action, data, source = 'agent') => {
    const requirement = await f.read();
    const response = await f.raw({ type: 'mutate', action, data, requirementId: f.requirementId,
      expectedRevision: requirement.revision, requestId: randomUUID() }, source);
    assert.equal(response.ok, true, JSON.stringify(response));
    return response;
  };
  f.run = async (action, data, extra = {}) => {
    const requirement = await f.read();
    return f.raw({ type: 'run', action, data, requirementId: f.requirementId,
      ...(action === 'wait' ? {} : { expectedRevision: requirement.revision, requestId: randomUUID() }), ...extra });
  };
  const currentArtifacts = requirement => requirement.artifacts.filter(artifact => artifact.applicable !== false
    && !requirement.artifacts.some(newer => newer.supersedes === artifact.id));
  // Host-flow convenience: satisfy the current template contract; gate negatives belong in direct mutate tests.
  f.report = async (stageId, { artifactIds, verificationIds = [] } = {}) => {
    let requirement = await f.read();
    let stage = requirement.stages.find(item => item.id === stageId);
    const kinds = stage.requiredArtifacts.length ? stage.requiredArtifacts : ['document'];
    for (const kind of kinds) {
      const existing = currentArtifacts(requirement).find(artifact => artifact.stageId === stageId && artifact.kind === kind
        && !artifact.taskId && artifact.iteration === stage.iteration);
      if (!existing) {
        await f.mutate('register_artifact', { stageId, kind, title: `阶段成果 ${kind}`,
          uri: `inline:${randomUUID()}`, content: '已保存的实际阶段结果' });
        requirement = await f.read(); stage = requirement.stages.find(item => item.id === stageId);
      }
    }
    const ids = artifactIds ?? currentArtifacts(requirement).filter(item => item.stageId === stageId
      && item.iteration === stage.iteration && !item.taskId).map(item => item.id);
    const currentVerifications = [...verificationIds];
    for (const check of stage.checks) {
      if (!requirement.verifications.some(verification => verification.targetType === 'stage' && verification.targetId === stageId
        && verification.targetVersion === stage.contentVersion && verification.check === check && verification.result === 'passed')) {
        const verification = await f.mutate('record_verification', { targetType: 'stage', targetId: stageId,
          targetVersion: stage.contentVersion, check, result: 'passed', basis: 'review', evidence: '已按当前成果核对阶段合同检查' });
        currentVerifications.push(verification.result.entity.id);
        requirement = await f.read(); stage = requirement.stages.find(item => item.id === stageId);
      }
    }
    await f.mutate('report_stage', { stageId, summary: '阶段目标已形成实际结果', results: '阶段产物和验证均可查',
      artifactIds: ids, verificationIds: currentVerifications, risks: [], nextSteps: '按明确依赖继续' });
    return f.mutate('advance_stage', { stageId });
  };
  f.readyTask = async ({ readOnly = true, storyCount = 2 } = {}) => {
    await f.create();
    const stories = [];
    for (let i = 0; i < storyCount; i++) stories.push((await f.mutate('add_story', scopeData(i === 0 ? '阶段确认' : '专家执行', {
      scope: i === 0 ? '负责审批与阶段推进条件' : '负责专家运行、结果和核对',
      nonGoals: [i === 0 ? '不得重复实现专家调度器，该职责归专家执行 Story' : '不得自行批准阶段成果'],
    }))).result.entity);
    let requirement = await f.read();
    const scope = requirement.stages.find(stage => stage.stageKey === 'scope');
    await f.mutate('start_stage', { stageId: scope.id });
    await f.report(scope.id);
    requirement = await f.read();
    const design = requirement.stages.find(stage => stage.stageKey === 'design');
    await f.mutate('skip_stage', { stageId: design.id, reason: '此文档任务无需单独共享架构，已有约定适用' });
    requirement = await f.read();
    const stage = requirement.stages.find(item => item.storyId === stories[0].id && item.stageKey === 'implementation');
    await f.mutate('start_stage', { stageId: stage.id });
    const task = (await f.mutate('add_task', {
      ...scopeData('门禁实现', { nonGoals: ['不实现专家调度器'], scope: '只验证审批与阶段约束' }),
      stageId: stage.id, inputs: '使用共享接口 v1', outputs: '可检查的门禁结果', assignee: '阶段专家', readOnly,
      skills: [{ name: 'domain-review', version: '1' }],
    })).result.entity;
    return { stories, stage, task };
  };
  return f;
}
