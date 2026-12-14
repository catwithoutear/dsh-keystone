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
  const workflows = [];
  const teamTasks = new Map();
  const teamCalls = [];
  const listeners = new Map();
  const listenerOwners = new Map();
  const providers = new Map();
  const registrations = [];
  const preparations = [];
  const spawn = options.providerMode === 'continuable'
    ? {
        name: 'spawn',
        continuable: true,
        inheritsParentContext: false,
        capabilities: { agentOptions: true, agentPreset: true, outputSchema: true, depthLimit: true },
      }
    : {
        name: 'spawn', inheritsParentContext: true,
        capabilities: { agentOptions: true, agentPreset: true, outputSchema: true, depthLimit: true },
        agentRouteDefaults: { provider: 'fixture-provider', model: 'fixture-model' },
        async prepareContinuable(request) {
          assert.equal(this, spawn);
          preparations.push(request);
          if (options.onPrepare) return options.onPrepare(request);
          return {};
        },
      };
  providers.set('spawn', spawn);
  const leader = { id: 'leader', status: 'idle', session: { header: { id: 'leader', cwd: root }, cwd: root } };
  agents.set(leader.id, leader);
  const ctx = {
    get(name) { return this[name]; },
    on(name, listener, eventOptions = {}) {
      if (!listeners.has(name)) listeners.set(name, new Set());
      listeners.get(name).add(listener);
      listenerOwners.set(listener, { context: this, global: eventOptions.global === true });
      return () => { listenerOwners.delete(listener); return listeners.get(name).delete(listener); };
    },
    emit(name, ...args) {
      for (const listener of listeners.get(name) ?? []) {
        const owner = listenerOwners.get(listener);
        if (owner.global || owner.context === this) listener(...args);
      }
    },
    agents: { get: id => agents.get(id), roots: () => [...agents.values()].filter(agent => !agent.runtimeParentId) },
    workingDirectory: {
      get: session => session.cwd ?? session.header.cwd,
      async ensure(agent) { return this.get(agent.session); },
    },
    subagents: {
      getProvider: name => name === 'spawn' && options.available === false ? undefined : providers.get(name),
      registerProvider(provider) {
        if (options.registerError) throw options.registerError;
        assert.ok(!providers.has(provider.name));
        providers.set(provider.name, provider);
        const registration = { provider, disposed: 0 };
        registrations.push(registration);
        return () => {
          if (registration.disposed) return;
          registration.disposed++;
          if (providers.get(provider.name) === provider) providers.delete(provider.name);
        };
      },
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
        const request = options.nativeShape === 'current' ? spec : spec.request;
        assert.ok(request?.parent && Array.isArray(request.prompt) && typeof request.cwd === 'string');
        let resolve;
        let reject;
        let finished = false;
        const result = new Promise((done, fail) => { resolve = done; reject = fail; });
        const childId = spec.childId ?? randomUUID();
        const provider = ctx.subagents.getProvider(spec.provider);
        if (!provider) throw Object.assign(new Error('provider unavailable'), { code: 'PROVIDER_UNAVAILABLE' });
        // Match manager.startLocal: capture creation inputs before preparation;
        // the immutable request's cwd is also the eventual child creation cwd.
        const createRequest = Object.freeze({ sessionId: childId, parent: request.parent,
          cwd: request.cwd, signal: spec.signal });
        if (options.beforeNativePrepare) await options.beforeNativePrepare(createRequest, provider, ctx);
        if (ctx.subagents.getProvider(spec.provider) !== provider) throw Object.assign(new Error('provider changed'), { code: 'PROVIDER_CHANGED' });
        if (provider.continuable === true && typeof provider.prepareContinuable !== 'function') {
          const inherited = provider.inheritsParentContext;
          assert.equal(typeof inherited, 'boolean');
          preparations.push(createRequest);
          if (options.onPrepare) await options.onPrepare(createRequest);
        } else {
          await provider.prepareContinuable?.call(provider, createRequest);
        }
        const child = { id: childId, status: 'running', runtimeParentId: request.parent.id,
          session: { header: { id: childId, parentSession: createRequest.parent.id, origin: 'subagent', cwd: createRequest.cwd }, cwd: createRequest.cwd } };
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
                { seq: 1, type: 'user/message', data: { id: messageId, content: request.prompt } },
                { seq: 2, type: 'assistant/message', data: { turn: 1, step: 1, message: { content: value.output ?? [] } } },
                { seq: 3, type: 'turn/end', data: { turn: 1, reason: { kind } } },
              ],
            });
            resolve(value);
          },
        };
        const activation = { childId: child.id, messageId, result,
          async dispose() {
            control.disposed++;
            if (options.childDisposeError) throw options.childDisposeError;
            control.finish({ stopReason: 'aborted', output: [] }); agents.delete(child.id);
          },
        };
        control.activation = activation;
        controls.push(control);
        if (options.onStart) await options.onStart(control, ctx);
        return activation;
      },
    },
    sessionController: {
      async state({ sessionId }, signal) {
        assert.ok(signal instanceof AbortSignal, 'sessionController.state requires an AbortSignal');
        signal.throwIfAborted();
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
  const workflowService = context => ({
    start(request) {
      if (options.workflowStartError) throw options.workflowStartError;
      const info = { id: randomUUID(), meta: request.meta };
      const controller = new AbortController();
      const cwd = ctx.workingDirectory.ensure(request.parent, controller.signal);
      const control = { request, info, context, disposed: 0, agentCalls: 0 };
      workflows.push(control);
      let activation;
      const disposeChild = async () => {
        try { await activation?.dispose(); } catch (cause) { control.swallowedCleanupError = cause; }
      };
      const agent = async (prompt, agentOptions) => {
        assert.equal(++control.agentCalls, 1);
        assert.equal(request.maxTotalAgents, 1);
        assert.deepEqual(Object.keys(agentOptions), ['label']);
        if (options.beforeWorkflowChild) await options.beforeWorkflowChild(control);
        const spec = { provider: request.subagentProvider, parent: request.parent,
          cwd: await cwd, prompt: [{ type: 'text', text: prompt }],
          signal: controller.signal, delivery: 'caller', label: agentOptions.label };
        activation = await ctx.subagents.startActivation(options.nativeShape === 'current' ? spec : { ...spec, request: spec });
        control.activation = activation;
        const childInfo = { seq: 1, label: agentOptions.label, childId: activation.childId };
        control.publish = () => context.emit('workflow/agent-start', info, childInfo);
        if (options.beforeWorkflowPublish) await options.beforeWorkflowPublish(control);
        if (!options.noWorkflowEvent) control.publish();
        const result = await activation.result;
        if (options.workflowValue !== undefined) return options.workflowValue;
        return result.stopReason === 'completed' ? result.output.filter(block => block.type === 'text').map(block => block.text).join('\n') : null;
      };
      const onAbort = () => { controller.abort(); void disposeChild(); };
      request.signal?.addEventListener('abort', onAbort, { once: true });
      const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
      const result = Promise.resolve().then(() => new AsyncFunction('agent', 'args', request.script)(agent, request.args))
        .then(value => ({ value, stopReason: controller.signal.aborted ? 'cancelled' : 'completed', agentsStarted: control.agentCalls }),
          cause => ({ value: null, stopReason: 'error', error: cause.message, errorCode: 'AGENT_START', agentsStarted: control.agentCalls }))
        .finally(async () => { await disposeChild(); request.signal?.removeEventListener('abort', onAbort); });
      const run = { ...info, result, cancel: onAbort,
        async dispose() { control.disposed++; onAbort(); await result; if (options.workflowDisposeError) throw options.workflowDisposeError; },
      };
      control.run = run;
      return run;
    },
  });
  if (options.workflow) ctx.workflowEngine = workflowService(ctx);
  const teamService = (tasks, calls) => ({
    isEnabled: () => options.team !== 'disabled',
    listTasks: () => [...tasks.values()].filter(task => task.status !== 'deleted').map(task => structuredClone(task)),
    getTask(_caller, id) {
      assert.ok(id);
      const task = tasks.get(id);
      if (!task) throw Object.assign(new Error('Team task not found'), { code: 'TEAM_TASK_NOT_FOUND' });
      return structuredClone(task);
    },
    async createTask(caller, request) {
      calls.push({ action: 'create', caller, request });
      const task = { id: `task-${tasks.size + 1}`, revision: 1, ...structuredClone(request),
        blockedBy: request.blockedBy ?? [], writeScopes: request.writeScopes ?? [], status: 'pending', ready: true };
      tasks.set(task.id, task);
      if (options.teamCreateError) throw options.teamCreateError;
      return structuredClone(task);
    },
    async updateTask(caller, request) {
      calls.push({ ...request, caller });
      if (options.beforeTeamUpdate) await options.beforeTeamUpdate(request, tasks);
      const task = tasks.get(request.taskId);
      if (task.revision !== request.expectedRevision) throw Object.assign(new Error('revision changed'), { code: 'TEAM_TASK_CONFLICT' });
      if (request.action === 'reassign') { task.ownerId = request.owner; task.status = 'in_progress'; }
      else if (request.action === 'complete') { assert.equal(task.status, 'in_progress'); task.status = 'completed'; }
      else if (request.action === 'delete') task.status = 'deleted';
      else assert.fail(`Unexpected native Team action ${request.action}`);
      task.revision++;
      if (options.teamUpdateError) throw options.teamUpdateError;
      return structuredClone(task);
    },
  });
  if (options.team) ctx.agentTeams = teamService(teamTasks, teamCalls);
  const service = new KeystoneService(ctx, config);
  const f = { root, config, ctx, leader, agents, observations, controls, interrupts, drains,
    workflows, teamTasks, teamCalls, listeners, listenerOwners, providers, registrations, preparations, spawn, service, requirementId: null };
  f.context = ({ workflow = false, team = false } = {}) => {
    const tasks = new Map(), calls = [];
    const context = Object.assign(Object.create(ctx), { workflowEngine: undefined, agentTeams: undefined });
    if (workflow) context.workflowEngine = workflowService(context);
    if (team) context.agentTeams = teamService(tasks, calls);
    return { ctx: context, teamTasks: tasks, teamCalls: calls,
      dispose() {
        for (const [listener, owner] of listenerOwners) if (owner.context === context) {
          for (const registered of listeners.values()) registered.delete(listener);
          listenerOwners.delete(listener);
        }
      },
    };
  };
  const bindings = new WeakMap();
  f.bindPreset = (agent, providerContext, id = 'fixture-preset') => {
    ctx.agentPresets ??= {
      composedPreset: context => bindings.get(context)?.id,
      serviceFor: (caller, name) => bindings.get(caller.ctx)?.providerContext[name],
    };
    bindings.set(agent.ctx, { providerContext, id });
  };
  t.after(async () => {
    for (const control of controls) control.finish({ stopReason: 'aborted', output: [] });
    if (options.expectedCleanupFailure) {
      await assert.rejects(service.close(), { code: 'RUNTIME_CLEANUP_FAILED' });
      // The substituted native boundary has no processes; close the real SQLite
      // fixture explicitly after asserting production refused unsafe release.
      service.store?.close();
    } else await service.close();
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
