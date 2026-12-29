import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, stat, symlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { KeystoneService } from '../src/service.js';
import { registerTools } from '../src/tools.js';
import { fixture, scopeData } from './host-fixtures.js';

const requestFor = (requirement, action, data, extra = {}) => ({ type: 'mutate', action,
  requirementId: requirement.id, expectedRevision: requirement.revision, requestId: randomUUID(), data, ...extra });

test('only the authenticated command path can decide a versioned checkpoint', async t => {
  const f = await fixture(t);
  await f.create({ policy: { mode: 'every_stage', checkpoints: [] } });
  const scope = (await f.read()).stages.find(stage => stage.stageKey === 'scope');
  await f.mutate('start_stage', { stageId: scope.id });
  const advance = await f.report(scope.id);
  const checkpoint = advance.result.entity;
  const requirement = await f.read();
  const payload = requestFor(requirement, 'checkpoint_decide', {
    checkpointId: checkpoint.id, reportId: checkpoint.reportId, reportVersion: checkpoint.reportVersion,
    decision: 'approved', reason: '已检查当前版本并允许继续',
  });
  const forged = await f.raw({ ...payload, actor: { kind: 'user' }, source: 'user' });
  assert.equal(forged.ok, false);
  assert.equal(forged.error.code, 'USER_ONLY');
  assert.equal((await f.read()).stages.find(stage => stage.id === scope.id).status, 'waiting_confirmation');
  const command = await f.service.command({ agent: f.leader, rawInput: `  ${JSON.stringify(payload)} `,
    commandId: 'actual-command-id', attachments: [], signal: new AbortController().signal });
  assert.equal(command.kind, 'success');
  const actual = JSON.parse(command.text);
  assert.equal(actual.ok, true, command.text);
  const approved = actual.result.requirement.checkpoints.find(item => item.id === checkpoint.id);
  assert.deepEqual(approved.source, { sessionId: f.leader.id, commandId: 'actual-command-id' });
  assert.equal(actual.result.requirement.stages.find(stage => stage.id === scope.id).completionBasis.kind, 'user');
  assert.equal(actual.result.requirement.stages.find(stage => stage.id === scope.id).status, 'completed');
});

test('quickstart creates a draft session in the current workspace and queues analysis only for a real user', async t => {
  const f = await fixture(t);
  const calls = [];
  f.ctx.get = name => name === 'sessionController' ? {
    create: async request => { calls.push({ kind: 'create', request }); return { sessionId: 'quickstart-session' }; },
    prompt: async (request, signal) => { calls.push({ kind: 'prompt', request, signal }); },
  } : name === 'workspaceRegistry' ? {
    list: () => [{ path: f.root, title: 'Current workspace' }, { path: '/tmp/other-workspace', title: 'Other workspace' }],
    resolveByPath: async path => path === f.root ? { id: 'workspace-keystone' } : undefined,
  } : undefined;
  const listed = await f.raw({ type: 'query', view: 'workspaces' }, 'agent');
  assert.equal(listed.ok, true, JSON.stringify(listed));
  assert.deepEqual(listed.result.workspaces[0], { path: f.root, title: 'Current workspace', current: true });
  assert.ok(listed.result.workspaces.some(item => item.path === '/tmp/other-workspace' && item.title === 'Other workspace'));
  const denied = await f.raw({ type: 'quickstart', raw: '给 dbackup2 增加自动重试' }, 'agent');
  assert.equal(denied.ok, false);
  assert.equal(denied.error.code, 'USER_ONLY');
  const result = await f.raw({ type: 'quickstart', raw: '给 dbackup2 增加自动重试', workspace: f.root }, 'user');
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.equal(result.result.sessionId, 'quickstart-session');
  assert.equal(calls[0].kind, 'create');
  assert.equal(calls[0].request.workspaceId, 'workspace-keystone');
  assert.equal(calls[0].request.cwd, undefined);
  assert.equal(calls[1].kind, 'prompt');
  assert.equal(calls[1].request.sessionId, 'quickstart-session');
  assert.match(calls[1].request.content[0].text, /给 dbackup2 增加自动重试/);
  assert.match(calls[1].request.content[0].text, /create_requirement/);
});

test('workspace candidates use cwd, project bindings and registry without enumerating sessions', async t => {
  const f = await fixture(t);
  const boundRoot = path.join(f.root, 'bound-project');
  const alias = path.join(f.root, 'current-alias');
  await mkdir(boundRoot);
  await symlink(f.root, alias, 'dir');
  f.leader.session.cwd = boundRoot;
  await f.create();
  f.leader.session.cwd = f.root;
  let sessionLists = 0;
  f.ctx.get = name => name === 'workspaceRegistry' ? { list: () => [
    { path: alias, title: 'Current workspace' },
    { path: boundRoot, title: 'Bound project' },
    { path: '/missing/registered-workspace', title: 'Offline workspace' },
  ] } : name === 'sessionController' ? { list: async () => {
    sessionLists++;
    return { items: [{ cwd: '/session-history-only' }] };
  } } : undefined;
  const listed = await f.raw({ type: 'query', view: 'workspaces' });
  assert.equal(listed.ok, true, JSON.stringify(listed));
  assert.equal(sessionLists, 0, 'workspace discovery must not scan session history');
  assert.deepEqual(listed.result.workspaces, [
    { path: f.root, title: 'Current workspace', current: true },
    { path: boundRoot, title: 'Bound project', current: false },
    { path: '/missing/registered-workspace', title: 'Offline workspace', current: false },
  ]);
  f.ctx.get = name => name === 'sessionController' ? { list: async () => { sessionLists++; throw new Error('history unavailable'); } } : undefined;
  const withoutRegistry = await f.raw({ type: 'query', view: 'workspaces' });
  assert.equal(withoutRegistry.ok, true, JSON.stringify(withoutRegistry));
  assert.equal(sessionLists, 0);
  assert.deepEqual(withoutRegistry.result.workspaces.map(item => item.path), [f.root, boundRoot]);
});

test('DSH 0.4 workspace registry environments resolve registered directories', async t => {
  const f = await fixture(t);
  const boundRoot = path.join(f.root, 'environment-project');
  await mkdir(boundRoot);
  f.ctx.get = name => name === 'workspaceRegistry' ? {
    list: () => [
      { id: 'ws-env', defaultEnvironmentId: 'env-main', title: 'Environment workspace' },
      { id: 'ws-missing', defaultEnvironmentId: 'env-missing', title: 'Skip me' },
    ],
    environments: { mainDirectory: id => id === 'env-main' ? boundRoot : undefined },
  } : undefined;
  const listed = await f.raw({ type: 'query', view: 'workspaces' });
  assert.equal(listed.ok, true, JSON.stringify(listed));
  assert.ok(listed.result.workspaces.some(item => item.path === boundRoot && item.title === 'Environment workspace'));
  assert.ok(!listed.result.workspaces.some(item => item.title === 'Skip me'));
});

test('user command affordances do not grant agent mutation authority or bypass child scope', async t => {
  const f = await fixture(t);
  await f.create();
  const current = await f.read();
  const other = { kind: 'agent', sessionId: 'other-root' };
  const flags = requirement => {
    const { canMutate, canDecide, canTransfer, canArchive, canUnarchive } = f.service.capabilities(other, null, requirement);
    return { canMutate, canDecide, canTransfer, canArchive, canUnarchive };
  };
  assert.deepEqual(flags(null), { canMutate: true, canDecide: true, canTransfer: false, canArchive: false, canUnarchive: false });
  assert.deepEqual(flags(current), { canMutate: false, canDecide: true, canTransfer: true, canArchive: false, canUnarchive: false });
  for (const status of ['delivered', 'cancelled']) {
    const terminal = { ...current, status };
    assert.deepEqual(flags(terminal), { canMutate: false, canDecide: false, canTransfer: true, canArchive: true, canUnarchive: false });
    const archived = { ...terminal, archive: { archivedAt: '2026-01-01T00:00:00Z' } };
    assert.deepEqual(flags(archived), { canMutate: false, canDecide: false, canTransfer: true, canArchive: false, canUnarchive: true });
    for (const attemptStatus of ['dispatching', 'running', 'cancelling', 'unknown']) {
      assert.equal(flags({ ...terminal, attempts: [{ status: attemptStatus }] }).canArchive, false);
      assert.equal(flags({ ...archived, attempts: [{ status: attemptStatus }] }).canUnarchive, false);
    }
    for (const requirement of [terminal, archived]) {
      const child = f.service.capabilities(other, { requirementId: current.id }, requirement);
      for (const key of ['canMutate', 'canDecide', 'canTransfer', 'canArchive', 'canUnarchive']) assert.equal(child[key], false, key);
    }
  }
  assert.equal(f.service.capabilities({ kind: 'agent', sessionId: f.leader.id }, null, current).canMutate, true);
});

test('a real user can recover leadership from a new same-project session without reviving the old leader', async t => {
  const f = await fixture(t);
  await f.create();
  const old = await f.read();
  const replacement = { id: 'new-leader', status: 'idle', session: { header: { id: 'new-leader', cwd: f.root }, cwd: f.root } };
  f.agents.set(replacement.id, replacement);
  f.agents.delete(f.leader.id);
  const payload = requestFor(old, 'transfer_leader', { newSessionId: replacement.id, reason: '旧会话已结束，由当前主会话接管' });
  const agentAttempt = await f.raw(payload, 'agent', replacement);
  assert.equal(agentAttempt.ok, false);
  assert.equal(agentAttempt.error.code, 'USER_ONLY');
  const user = await f.raw(payload, 'user', replacement);
  assert.equal(user.ok, true, JSON.stringify(user));
  assert.equal(user.result.requirement.leaderSessionId, replacement.id);
  f.agents.set(f.leader.id, f.leader);
  const denied = await f.raw(requestFor(user.result.requirement, 'add_story', scopeData('旧主会话越权')));
  assert.equal(denied.ok, false);
  assert.equal(denied.error.code, 'NOT_LEADER');
});

test('bound expert queries use the original project and cannot modify adjacent Story plans', async t => {
  const f = await fixture(t);
  const { task, stories } = await f.readyTask();
  const dispatch = await f.run('dispatch', { taskId: task.id });
  assert.equal(dispatch.ok, true, JSON.stringify(dispatch));
  const child = f.controls[0].child;
  const changedDirectory = path.join(f.root, 'another-directory');
  await mkdir(changedDirectory);
  child.session.cwd = changedDirectory;
  const context = await f.raw({ type: 'query', view: 'context', requirementId: f.requirementId, taskId: task.id }, 'agent', child);
  assert.equal(context.ok, true, JSON.stringify(context));
  assert.equal(context.projectRoot, f.root);
  assert.equal(context.result.context.requirement.id, f.requirementId);
  assert.match(context.result.context.storyDirectory.find(item => item.id === stories[1].id).scope, /专家运行/);
  const workspaces = await f.raw({ type: 'query', view: 'workspaces' }, 'agent', child);
  assert.equal(workspaces.ok, false);
  assert.equal(workspaces.error.code, 'FORBIDDEN');
  const denied = await f.raw(requestFor(await f.read(), 'update_story', {
    storyId: stories[1].id, scope: '偷偷承担调度器', reason: '越界', impactStoryIds: [],
  }), 'agent', child);
  assert.equal(denied.ok, false);
  assert.equal(denied.error.code, 'FORBIDDEN');
  for (const source of ['agent', 'user']) for (const archived of [true, false]) {
    const archive = await f.raw(requestFor(await f.read(), 'set_archived', { archived, reason: 'Child cannot manage project archival' }), source, child);
    assert.equal(archive.ok, false);
    assert.equal(archive.error.code, 'FORBIDDEN');
  }
  const ownArtifact = await f.raw(requestFor(await f.read(), 'register_artifact', {
    stageId: task.stageId, taskId: task.id, kind: 'analysis', title: '自身任务结果', uri: 'inline:child-result', content: '没有改写其他责任',
  }), 'agent', child);
  assert.equal(ownArtifact.ok, true, JSON.stringify(ownArtifact));
  await assert.rejects(stat(path.join(changedDirectory, '.keystone')), error => error.code === 'ENOENT');
});

test('unbound children fail closed and persisted bindings are restored only by reopening the original project', async t => {
  const f = await fixture(t);
  const { task } = await f.readyTask();
  const dispatch = await f.run('dispatch', { taskId: task.id });
  assert.equal(dispatch.ok, true, JSON.stringify(dispatch));
  const child = f.controls[0].child;
  await f.service.close();
  f.agents.set(child.id, child);
  const resumed = new KeystoneService(f.ctx, f.config);
  try {
    const unopened = await resumed.handle(child, { type: 'query', view: 'context', requirementId: f.requirementId, taskId: task.id }, 'agent');
    assert.equal(unopened.ok, false);
    assert.equal(unopened.error.code, 'PROJECT_NOT_OPEN');
    const reopened = await resumed.handle(f.leader, { type: 'query', view: 'overview' }, 'agent');
    assert.equal(reopened.ok, true, JSON.stringify(reopened));
    const restored = await resumed.handle(child, { type: 'query', view: 'context', requirementId: f.requirementId, taskId: task.id }, 'agent');
    assert.equal(restored.ok, true, JSON.stringify(restored));
    assert.equal(restored.projectRoot, f.root);
  } finally { await resumed.close(); }
});

test('restart reconciliation records real cold terminal evidence and never starts another child', async t => {
  const f = await fixture(t);
  const { task } = await f.readyTask();
  const entry = (await f.service.entryFor(f.leader)).entry;
  const before = await f.read();
  const childId = randomUUID();
  const reserved = entry.engine.execute({ action: '_reserve_attempt', requirementId: before.id,
    expectedRevision: before.revision, requestId: randomUUID(), data: { taskId: task.id,
      childSessionId: childId, parentSessionId: f.leader.id, projectRoot: f.root, provider: 'spawn',
      runtimeEpoch: 'previous-host-process:1', cwd: f.root, baseline: {} } },
  { kind: 'runtime', sessionId: f.leader.id });
  await f.service.close();
  f.observations.set(childId, { source: 'prepared', header: { id: childId, parentSession: f.leader.id, cwd: f.root },
    inheritedEventCount: 0, projections: { values: { workingDirectory: f.root } }, events: [
      { seq: 0, type: 'turn/start', data: { turn: 1 } },
      { seq: 1, type: 'assistant/message', data: { turn: 1, step: 1, message: { content: [{ type: 'text', text: '宿主已保存的真实结果' }] } } },
      { seq: 2, type: 'turn/end', data: { turn: 1, reason: { kind: 'completed' } } },
    ] });
  const resumed = new KeystoneService(f.ctx, f.config);
  try {
    const overview = await resumed.handle(f.leader, { type: 'query', view: 'requirement', requirementId: f.requirementId }, 'agent');
    assert.equal(overview.ok, true, JSON.stringify(overview));
    const observed = await resumed.handle(f.leader, { type: 'run', action: 'reconcile', requirementId: f.requirementId,
      expectedRevision: overview.revision, requestId: randomUUID(), data: { attemptId: reserved.result.entity.id } }, 'agent');
    assert.equal(observed.ok, true, JSON.stringify(observed));
    assert.equal(observed.result.intentAccepted, true);
    const recovered = await resumed.handle(f.leader, { type: 'query', view: 'requirement', requirementId: f.requirementId }, 'agent');
    assert.equal(recovered.result.requirement.attempts[0].status, 'completed');
    assert.equal(recovered.result.requirement.tasks[0].status, 'submitted');
    assert.equal(f.controls.length, 0);
  } finally { await resumed.close(); }
});

test('revision waits time out honestly, abort without stopping attempts, and drain on unload', async t => {
  const f = await fixture(t);
  await f.create();
  const current = await f.read();
  const immediate = await f.run('wait', { afterRevision: current.revision, timeoutMs: 0 });
  assert.equal(immediate.result.changed, false);
  const short = await f.run('wait', { afterRevision: current.revision, timeoutMs: 1 });
  assert.equal(short.ok, true);
  assert.equal(short.result.changed, false);
  const abort = new AbortController();
  const waiting = f.raw({ type: 'run', action: 'wait', requirementId: current.id,
    data: { afterRevision: current.revision, timeoutMs: 30000 } }, 'agent', f.leader, { signal: abort.signal });
  abort.abort();
  assert.equal((await waiting).error.code, 'CANCELLED');
  const entry = (await f.service.entryFor(f.leader)).entry;
  const closingWait = f.service.wait(entry, current.id, current.revision, 30000);
  await f.service.close();
  await assert.rejects(closingWait, error => error.code === 'RUNTIME_CLOSED');
});

test('tools share Service semantics and never expose user authority or trusted Host actions', async t => {
  const f = await fixture(t);
  await f.create();
  const definitions = [];
  registerTools({ tools: { register(definition) { definitions.push(definition); return () => {}; } } }, f.service);
  assert.deepEqual(definitions.map(item => item.name), ['keystone_query', 'keystone_mutate', 'keystone_storage', 'keystone_run']);
  const mutate = definitions.find(item => item.name === 'keystone_mutate');
  assert.equal(mutate.parameters.properties.action.enum.includes('checkpoint_decide'), false);
  assert.equal(mutate.parameters.properties.action.enum.includes('transfer_leader'), false);
  assert.equal(mutate.parameters.properties.action.enum.some(action => action.startsWith('_')), false);
  const fromTool = await mutate.execute({ action: 'add_story', requestId: randomUUID(), requirementId: f.requirementId,
    expectedRevision: (await f.read()).revision, data: scopeData('经工具规划') },
  { agent: f.leader, signal: new AbortController().signal });
  assert.equal(fromTool.ok, true, JSON.stringify(fromTool));
  const fromCommand = await f.service.command({ agent: f.leader, commandId: randomUUID(), attachments: [],
    signal: new AbortController().signal,
    rawInput: JSON.stringify(requestFor(await f.read(), 'add_story', scopeData('经用户规划'))) });
  const parsed = JSON.parse(fromCommand.text);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.result.requirement.stories.length, 2);
  const spoof = await mutate.execute({ action: '_settle_attempt', requestId: randomUUID(), data: {} }, { agent: f.leader });
  assert.equal(spoof.ok, false);
  assert.equal(spoof.error.code, 'UNKNOWN_ACTION');
});

test('bounded tool output never reintroduces an Attempt input snapshot through entity', async t => {
  const f = await fixture(t);
  const definitions = [];
  registerTools({ tools: { register(value) { definitions.push(value); return () => {}; } } }, f.service);
  const stories = Array.from({ length: 40 }, (_, index) => ({ id: `story-${index}`, title: `Story ${index}${'\u0000'.repeat(1024)}`,
    goal: 'g', scope: '详细且合法的职责边界'.repeat(400), nonGoals: [], acceptance: ['结果可验证'], qualityChecks: [], status: 'active' }));
  const requirement = { id: 'requirement-fixture', revision: 1, title: '大工程', status: 'active', stories,
    tasks: [], artifacts: [], attempts: [] };
  const entity = { id: 'attempt-fixture', status: 'running', taskId: 'task-fixture',
    inputContext: { storyDirectory: stories } };
  const value = { ok: true, projectRoot: f.root, revision: 1, result: { requirement, entity, entityType: 'attempt' } };
  const text = definitions.find(item => item.name === 'keystone_query').output.render({ view: 'requirement' }, value)[0].text;
  const rendered = JSON.parse(text);
  assert.equal(rendered.bounded, true);
  assert.ok(Buffer.byteLength(text) <= 128 * 1024);
  assert.equal(rendered.result.entity.inputContext, undefined);
  assert.equal(rendered.detailQueries.attempt.view, 'attempt');
  assert.equal(value.result.entity.inputContext.storyDirectory.length, 40, 'projection does not mutate stored facts');
});

test('event tool output stays bounded and omits full before/after payloads', async t => {
  const f = await fixture(t);
  const definitions = [];
  registerTools({ tools: { register(value) { definitions.push(value); return () => {}; } } }, f.service);
  const huge = 'x'.repeat(200000);
  const value = { ok: true, requirementId: 'requirement-fixture', revision: 3,
    result: { total: 1, hasMore: false, nextOffset: null, events: [{ seq: 1, eventId: 'event-1', revision: 3,
      type: 'verification.recorded', actor: { kind: 'agent', sessionId: 'leader' },
      occurredAt: '2026-01-01T00:00:00.000Z', recordedAt: '2026-01-01T00:00:00.000Z', correlationId: 'request-1',
      payload: { action: 'record_verification', entityType: 'verification', entityId: 'verification-1',
        reason: 'r'.repeat(200000), before: null, after: huge } }] } };
  const text = definitions.find(item => item.name === 'keystone_query').output.render({ view: 'events' }, value)[0].text;
  const rendered = JSON.parse(text);
  assert.equal(rendered.bounded, true);
  assert.ok(Buffer.byteLength(text) < 1024 * 32);
  assert.equal(rendered.result.events[0].payload.reason.length, 256);
  assert.equal(rendered.result.events[0].payload.reasonTruncated, true);
  assert.equal(rendered.result.events[0].payload.hasAfter, true);
  assert.equal(rendered.result.events[0].payload.after, undefined);
});

test('insight tool projection is byte-bounded, explicit about truncation, and keeps the full timeline page', async t => {
  const f = await fixture(t);
  const definitions = [];
  registerTools({ tools: { register(value) { definitions.push(value); return () => {}; } } }, f.service);
  const coverage = Array.from({ length: 150 }, (_, index) => ({ criterionId: `c-${index}`, criterionRevision: 1,
    scope: 'requirement', targetId: 'r', check: '中'.repeat(6000), checkTruncated: false, result: 'missing',
    current: false, coveredBy: Array.from({ length: 20 }, (_, item) => ({ type: 'story', id: `s-${index}-${item}`,
      title: '中'.repeat(256), status: 'active' })) }));
  const model = { schemaVersion: 1, requirementId: 'r', requirementRevision: 1, generatedAt: 'now',
    summary: { events: { total: 26, returned: 26, hasMore: false, nextOffset: null, offset: 0, limit: 26 } },
    status: { evidence: { missing: 150 }, delivery: { kind: 'documents', status: 'recorded', target: '中'.repeat(65535) } },
    graph: { nodes: Array.from({ length: 200 }, (_, index) => ({ id: `n-${index}`, type: 'story', title: `N${index}` })),
      edges: Array.from({ length: 300 }, (_, index) => ({ id: `edge-${index}`, kind: 'depends_on',
        from: `n-${index % 200}`, to: `n-${(index + 1) % 200}`, status: 'active' })) },
    coverage, timeline: Array.from({ length: 26 }, (_, index) => ({ seq: index + 1, eventId: `e-${index}`,
      type: 'requirement.updated', revision: 1, occurredAt: 'now', recordedAt: 'now', actor: { kind: 'agent' },
      entityType: 'requirement', entityId: 'r', reason: '中'.repeat(6000) })) };
  const text = definitions.find(item => item.name === 'keystone_query').output.render({ view: 'insight' }, { ok: true, result: model })[0].text;
  const rendered = JSON.parse(text);
  assert.equal(rendered.bounded, true);
  assert.ok(Buffer.byteLength(text) <= 128 * 1024);
  assert.equal(rendered.result.coverageTruncated, true);
  assert.equal(rendered.result.timeline.length, 26);
  assert.ok(rendered.result.coverage.length < 150);
  assert.ok(Buffer.byteLength(rendered.result.coverage[0].check) <= 512);
  assert.ok(Buffer.byteLength(rendered.result.coverage[0].coveredBy[0].title) <= 256);
  assert.ok(Buffer.byteLength(rendered.result.status.delivery.target) <= 512);
  assert.equal(rendered.result.coverage[0].coveredByTruncated, true);
  const nodeIds = new Set(rendered.result.graph.nodes.map(item => item.id));
  assert.ok(rendered.result.graph.nodesTruncated); assert.ok(rendered.result.graph.edgesTruncated);
  assert.ok(rendered.result.graph.edges.every(edge => nodeIds.has(edge.from) && nodeIds.has(edge.to)));
});

test('Service unload drains an already-admitted asynchronous mutation before closing SQLite', async t => {
  const f = await fixture(t);
  await f.create();
  let entered;
  let release;
  const reached = new Promise(resolve => { entered = resolve; });
  const gate = new Promise(resolve => { release = resolve; });
  const original = f.service.mutate.bind(f.service);
  f.service.mutate = async (...args) => { entered(); await gate; return original(...args); };
  const writing = f.raw(requestFor(await f.read(), 'add_story', scopeData('已接纳的范围变更')));
  await reached;
  let closed = false;
  const closing = f.service.close().then(() => { closed = true; });
  try {
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(closed, false);
    release();
    const result = await writing;
    assert.equal(result.ok, true, JSON.stringify(result));
    assert.equal(result.result.entity.title, '已接纳的范围变更');
    await closing;
    assert.equal(closed, true);
  } finally { release(); await writing; await closing; }
});

test('ordinary root forks are not confused with managed children by durable parentSession lineage', async t => {
  const f = await fixture(t);
  await f.create();
  const fork = { id: 'ordinary-fork', status: 'idle', session: {
    header: { id: 'ordinary-fork', parentSession: 'historical-source', cwd: f.root }, cwd: f.root,
  } };
  f.agents.set(fork.id, fork);
  const overview = await f.raw({ type: 'query', view: 'overview' }, 'agent', fork);
  assert.equal(overview.ok, true, JSON.stringify(overview));
  const transfer = await f.raw(requestFor(await f.read(), 'transfer_leader', {
    newSessionId: fork.id, reason: '这是实际主会话根，parentSession只记录历史来源',
  }), 'user', fork);
  assert.equal(transfer.ok, true, JSON.stringify(transfer));
  assert.equal(transfer.result.requirement.leaderSessionId, fork.id);
});

test('R2: successful leader transfer replays before rechecking a target that later closed', async t => {
  const f = await fixture(t); await f.create();
  const target = { id: 'handoff-target', status: 'idle', session: { header: { id: 'handoff-target', cwd: f.root }, cwd: f.root } };
  f.agents.set(target.id, target);
  const payload = requestFor(await f.read(), 'transfer_leader', { newSessionId: target.id, reason: 'Explicit handoff' });
  const first = await f.raw(payload, 'user');
  assert.equal(first.ok, true, JSON.stringify(first));
  f.agents.delete(target.id);
  const second = await f.raw(payload, 'user');
  assert.equal(second.ok, true, JSON.stringify(second));
  assert.deepEqual(second.result, first.result);
  assert.equal((await f.read()).revision, first.revision);
  const changed = await f.raw({ ...payload, data: { ...payload.data, newSessionId: 'other-target' } }, 'user');
  assert.equal(changed.error.code, 'IDEMPOTENCY_CONFLICT');
});

for (const change of ['closed', 'replaced']) test(`R2: transfer rejects a target ${change} during the canonical-directory await`, async t => {
  const f = await fixture(t); await f.create();
  const target = { id: 'racing-target', status: 'idle', session: { header: { id: 'racing-target', cwd: f.root }, cwd: f.root } };
  f.agents.set(target.id, target);
  const original = f.ctx.workingDirectory.get;
  f.ctx.workingDirectory.get = session => {
    if (session === target.session) queueMicrotask(() => {
      if (change === 'closed') f.agents.delete(target.id);
      else f.agents.set(target.id, { ...target, runtimeParentId: f.leader.id,
        session: { ...target.session, header: { ...target.session.header, origin: 'subagent' } } });
    });
    return original(session);
  };
  const before = await f.read();
  const result = await f.raw(requestFor(before, 'transfer_leader', { newSessionId: target.id, reason: 'Must still be the exact live root' }), 'user');
  assert.equal(result.ok, false);
  assert.equal(result.error.code, 'NOT_FOUND');
  const after = await f.read();
  assert.equal(after.revision, before.revision);
  assert.equal(after.leaderSessionId, f.leader.id);
});

for (const action of ['cancel', 'reconcile']) test(`R1: ${action} replays its original acceptance without repeating effects or stale-CAS failure`, async t => {
  const f = await fixture(t, action === 'reconcile' ? { startError: new Error('Publication uncertain') } : {});
  const { task } = await f.readyTask();
  await f.run('dispatch', { taskId: task.id });
  const current = await f.read(), attemptId = current.attempts[0].id;
  const payload = { type: 'run', action, requestId: randomUUID(), requirementId: current.id,
    expectedRevision: current.revision, data: { attemptId } };
  const first = await f.raw(payload);
  assert.equal(first.ok, true, JSON.stringify(first));
  assert.equal(first.result.intentAccepted, true);
  await f.service.runtime.records.get(attemptId)?.settled;
  const before = await f.read(), disposed = f.controls[0]?.disposed ?? 0;
  const second = await f.raw(payload);
  assert.equal(second.ok, true, JSON.stringify(second));
  assert.deepEqual(second.result, first.result);
  assert.equal(second.revision, first.revision);
  assert.equal((await f.read()).revision, before.revision);
  assert.equal(f.controls[0]?.disposed ?? 0, disposed);
  const conflict = await f.raw({ ...payload, data: { attemptId: 'different-attempt' } });
  assert.equal(conflict.error.code, 'IDEMPOTENCY_CONFLICT');
});

test('R1: a persisted stop intent alone does not prove delivery; replay preserves it and a new key retries the effect', async t => {
  const f = await fixture(t); const { task } = await f.readyTask(); await f.run('dispatch', { taskId: task.id });
  const current = await f.read(), attemptId = current.attempts[0].id;
  const request = { action: 'cancel', requestId: randomUUID(), requirementId: current.id,
    expectedRevision: current.revision, data: { attemptId } };
  const entry = (await f.service.entryFor(f.leader)).entry;
  const acceptance = entry.engine.acceptRun(request, { kind: 'agent', sessionId: f.leader.id }, { managedCancel: true });
  assert.equal(acceptance.accepted, true);
  assert.equal(f.controls[0].disposed, 0, 'the pure transaction has not delivered a stop');
  const replay = await f.raw({ type: 'run', ...request });
  assert.equal(replay.ok, true, JSON.stringify(replay));
  assert.equal(replay.result.entity.status, 'cancelling');
  assert.equal(f.controls[0].disposed, 0, 'same key returns the persisted intent only');
  assert.equal((await f.read()).tasks[0].status, 'running');
  const retryEffect = await f.run('cancel', { attemptId });
  assert.equal(retryEffect.ok, true, JSON.stringify(retryEffect));
  assert.ok(f.controls[0].disposed >= 1);
});

test('model tools normalize empty optional placeholders without discarding meaningful invalid fields', async t => {
  const f = await fixture(t), definitions = [];
  registerTools({ tools: { register(value) { definitions.push(value); return () => {}; } } }, f.service);
  const exec = { agent: f.leader, signal: new AbortController().signal };
  const query = definitions.find(item => item.name === 'keystone_query');
  const mutate = definitions.find(item => item.name === 'keystone_mutate');
  const run = definitions.find(item => item.name === 'keystone_run');
  const emptyQuery = { view: 'overview', action: '', requirementId: '', storyId: '', taskId: '', artifactId: '', attemptId: '', reportId: '', offset: 0, limit: 50 };
  const overview = await query.execute(emptyQuery, exec);
  assert.equal(overview.ok, true, JSON.stringify(overview));
  assert.equal(overview.result.total, 0);
  const created = await mutate.execute({ action: 'create_requirement', requirementId: '', expectedRevision: 1, requestId: randomUUID(),
    data: scopeData('Tool envelope', { policy: { mode: 'autonomous', checkpoints: [] }, delivery: { kind: 'documents', target: 'Result' } }) }, exec);
  assert.equal(created.ok, true, JSON.stringify(created));
  const detail = await query.execute({ ...emptyQuery, view: 'requirement', requirementId: created.requirementId }, exec);
  assert.equal(detail.ok, true, JSON.stringify(detail));
  const invalidCreation = await mutate.execute({ action: 'create_requirement', requirementId: '', expectedRevision: 2, requestId: randomUUID(),
    data: scopeData('Invalid revision', { policy: { mode: 'autonomous', checkpoints: [] }, delivery: { kind: 'documents', target: 'Result' } }) }, exec);
  assert.equal(invalidCreation.error.code, 'INVALID_INPUT');
  const invalidWait = await run.execute({ action: 'wait', requirementId: created.requirementId, expectedRevision: 1, requestId: '',
    data: { taskId: '', attemptId: '', afterRevision: 1, timeoutMs: '' } }, exec);
  assert.equal(invalidWait.error.code, 'INVALID_INPUT');
  const strictCommand = await f.raw({ type: 'query', view: 'overview', action: '' });
  assert.equal(strictCommand.error.code, 'INVALID_INPUT');
  const { task } = await f.readyTask();
  const base = { action: 'dispatch', requirementId: f.requirementId, expectedRevision: (await f.read()).revision,
    data: { taskId: task.id, attemptId: '', afterRevision: 0, timeoutMs: 0 } };
  const invalid = await run.execute({ ...base, requestId: randomUUID(), data: { ...base.data, timeoutMs: 7 } }, exec);
  assert.equal(invalid.error.code, 'INVALID_INPUT');
  assert.equal(f.controls.length, 0);
  const dispatched = await run.execute({ ...base, requestId: randomUUID() }, exec);
  assert.equal(dispatched.ok, true, JSON.stringify(dispatched));
  assert.equal(f.controls.length, 1);
});

test('archive is read-only and cleanup removes only archived output files', async t => {
  const f = await fixture(t);
  await f.create({ template: { id: 'archive-test', version: '1', title: 'Archive test', stages: [
    { stageKey: 'scope', scope: 'requirement', title: 'Scope', requiredArtifacts: ['scope-brief'] },
    { stageKey: 'implementation', scope: 'story', title: 'Implementation', dependsOn: ['scope'] },
    { stageKey: 'delivery', scope: 'requirement', title: 'Delivery', dependsOn: ['scope'], requiredArtifacts: ['delivery-record'] },
  ] } });
  let requirement = await f.read();
  const scope = requirement.stages.find(item => item.stageKey === 'scope');
  await f.mutate('start_stage', { stageId: scope.id });
  await f.report(scope.id);
  requirement = await f.read();
  const verified = await f.mutate('record_verification', { targetType: 'requirement', targetId: f.requirementId,
    targetVersion: requirement.version, check: requirement.acceptance[0], result: 'passed', basis: 'review', evidence: '已核对交付结果' });
  const overall = verified.result.entity;
  requirement = await f.read();
  const delivery = requirement.stages.find(item => item.stageKey === 'delivery');
  await f.mutate('start_stage', { stageId: delivery.id });
  await f.report(delivery.id, { verificationIds: [overall.id] });
  requirement = await f.read();
  const deliveryArtifact = requirement.artifacts.find(item => item.stageId === delivery.id);
  await f.mutate('deliver_requirement', { summary: '交付结果已登记', artifactIds: [deliveryArtifact.id], verificationIds: [overall.id] });
  requirement = await f.read();
  assert.equal(requirement.status, 'delivered');
  const store = f.service.store;
  const inject = { kind: 'agent', sessionId: f.leader.id };
  store.transact({ action: 'record_verification', requirementId: f.requirementId, expectedRevision: requirement.revision,
    requestId: 'inject-active-attempt', data: { reason: 'test fixture active attempt' } }, inject, () => {}, r => {
    r.attempts.push({ id: 'attempt-still-running', taskId: 'task-still-running', status: 'running' });
    return { requirement: r };
  });
  const current = await f.read();
  const blocked = await f.raw({ type: 'mutate', action: 'set_archived', requirementId: f.requirementId,
    expectedRevision: current.revision, requestId: randomUUID(), data: { archived: true, reason: '不能归档仍在执行的工程' } });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.error.code, 'WORKSPACE_BUSY');
  store.transact({ action: 'record_verification', requirementId: f.requirementId, expectedRevision: current.revision,
    requestId: 'release-active-attempt', data: { reason: 'test fixture release attempt' } }, inject, () => {}, r => {
    r.attempts = r.attempts.filter(attempt => attempt.id !== 'attempt-still-running');
    return { requirement: r };
  });
  const replacement = { id: 'archive-recovery-root', status: 'idle', session: {
    header: { id: 'archive-recovery-root', cwd: f.root }, cwd: f.root,
  } };
  f.agents.set(replacement.id, replacement);
  const archiveRequest = requestFor(await f.read(), 'set_archived', { archived: true, reason: '交付完成，暂无后续工作' });
  const denied = await f.raw(archiveRequest, 'agent', replacement);
  assert.equal(denied.ok, false);
  assert.equal(denied.error.code, 'NOT_LEADER');
  const beforeArchive = await f.raw({ type: 'query', view: 'requirement', requirementId: f.requirementId }, 'agent', replacement);
  assert.equal(beforeArchive.capabilities.canMutate, false);
  assert.equal(beforeArchive.capabilities.canArchive, true);
  const archivedCommand = await f.service.command({ agent: replacement, commandId: 'real-archive-command',
    rawInput: JSON.stringify(archiveRequest), signal: new AbortController().signal });
  const archived = JSON.parse(archivedCommand.text);
  assert.equal(archived.ok, true, archivedCommand.text);
  assert.equal(archived.result.entity.archive.reason, '交付完成，暂无后续工作');
  assert.equal(archived.result.entity.archive.archivedBy, replacement.id);
  assert.equal(archived.result.entity.leaderSessionId, f.leader.id);
  const read = await f.raw({ type: 'query', view: 'requirement', requirementId: f.requirementId });
  assert.equal(read.capabilities.archived, true);
  assert.equal(read.capabilities.canMutate, false);
  assert.equal(read.capabilities.canUnarchive, true);
  const excluded = await f.raw({ type: 'query', view: 'overview' });
  assert.deepEqual(excluded.result.requirements, []);
  const only = await f.raw({ type: 'query', view: 'overview', archive: 'only' });
  assert.deepEqual(only.result.requirements.map(item => item.id), [f.requirementId]);
  const projectDir = path.join(f.service.storage.projectsRoot, f.requirementId);
  const outputs = path.join(projectDir, 'outputs');
  await mkdir(outputs, { recursive: true });
  await writeFile(path.join(outputs, 'result.json'), '{}');
  f.service.config.archive = { cleanup: false, retentionDays: 1 };
  await f.service.sweepArchive(Date.now() + 2 * 24 * 60 * 60 * 1000);
  assert.equal((await stat(outputs)).isDirectory(), true);
  f.service.config.archive = { cleanup: true, retentionDays: 0 };
  await f.service.sweepArchive(Date.now() + 2 * 24 * 60 * 60 * 1000);
  assert.equal((await stat(outputs)).isDirectory(), true);
  f.service.config.archive = { cleanup: true, retentionDays: 1 };
  await f.service.sweepArchive(Date.now() + 2 * 24 * 60 * 60 * 1000);
  const after = await f.read();
  assert.equal(typeof after.archive.purgedAt, 'string');
  assert.equal(after.status, 'delivered');
  await assert.rejects(stat(outputs), error => error.code === 'ENOENT');
  assert.equal((await stat(projectDir)).isDirectory(), true);
  const events = await f.raw({ type: 'query', view: 'events', requirementId: f.requirementId, limit: 100 });
  assert.ok(events.result.events.some(item => item.type === 'archive.purged'));
  const recover = await f.raw({ type: 'query', view: 'requirement', requirementId: f.requirementId }, 'agent', replacement);
  assert.equal(recover.capabilities.canMutate, false);
  assert.equal(recover.capabilities.canTransfer, true);
  assert.equal(recover.capabilities.canUnarchive, true);
  const unarchiveRequest = requestFor(await f.read(), 'set_archived', { archived: false, reason: '需要再次查看' });
  const agentRecovery = await f.raw(unarchiveRequest, 'agent', replacement);
  assert.equal(agentRecovery.ok, false);
  assert.equal(agentRecovery.error.code, 'NOT_LEADER');
  const unarchiveCommand = await f.service.command({ agent: replacement, commandId: 'real-unarchive-command',
    rawInput: JSON.stringify(unarchiveRequest), signal: new AbortController().signal });
  const unarchived = JSON.parse(unarchiveCommand.text);
  assert.equal(unarchived.ok, true, unarchiveCommand.text);
  assert.equal(unarchived.result.entity.archive.archivedAt, null);
  assert.equal(unarchived.result.entity.archive.purgedAt !== null, true);
  assert.equal(unarchived.result.entity.leaderSessionId, f.leader.id);
});

test('desktop AgentRegistry without roots() still authorizes the top-level session and rejects subagents', async t => {
  const f = await fixture(t);
  delete f.ctx.agents.roots;
  await f.create();
  const overview = await f.raw({ type: 'query', view: 'overview' });
  assert.equal(overview.ok, true, JSON.stringify(overview));
  const subagent = { id: 'desktop-subagent', status: 'idle',
    session: { header: { id: 'desktop-subagent', origin: 'subagent', cwd: f.root }, cwd: f.root } };
  f.agents.set(subagent.id, subagent);
  const denied = await f.raw({ type: 'query', view: 'overview' }, 'agent', subagent);
  assert.equal(denied.ok, false);
  assert.equal(denied.error.code, 'PROJECT_NOT_OPEN');
  const transfer = await f.raw({ type: 'mutate', action: 'transfer_leader', requestId: randomUUID(),
    requirementId: f.requirementId, expectedRevision: (await f.read()).revision,
    data: { newSessionId: subagent.id, reason: '子会话不能接管' } }, 'user');
  assert.equal(transfer.ok, false);
  assert.equal(transfer.error.code, 'FORBIDDEN');
});

test('compact mutate responses omit the full requirement and keep entity plus revision', async t => {
  const f = await fixture(t);
  await f.create();
  const requirement = await f.read();
  const full = await f.raw({ type: 'mutate', action: 'update_requirement', requirementId: f.requirementId,
    expectedRevision: requirement.revision, requestId: randomUUID(), data: { title: 'Full projection title', reason: 'projection test' } });
  assert.equal(full.ok, true, JSON.stringify(full));
  assert.ok(full.result.requirement);
  const compact = await f.raw({ type: 'mutate', action: 'update_requirement', requirementId: f.requirementId,
    expectedRevision: full.result.requirement.revision, requestId: randomUUID(), projection: 'compact',
    data: { title: 'Compact projection title', reason: 'projection test' } });
  assert.equal(compact.ok, true, JSON.stringify(compact));
  assert.equal(compact.result.requirement, undefined);
  assert.equal(compact.result.revision, compact.revision);
  assert.deepEqual(Object.keys(compact.result.entity).sort(), ['id', 'revision', 'status', 'title']);
  assert.equal(compact.result.entity.title, 'Compact projection title');
  const requirement2 = await f.read();
  const story = await f.raw({ type: 'mutate', action: 'add_story', requirementId: f.requirementId,
    expectedRevision: requirement2.revision, requestId: randomUUID(), projection: 'compact',
    data: { title: 'Compact story', goal: 'Story goal', scope: 'Story scope', nonGoals: [],
      acceptance: ['Story works'], qualityChecks: [] } });
  assert.equal(story.ok, true, JSON.stringify(story));
  assert.equal(story.result.requirement, undefined);
  assert.equal(story.result.entityType, 'story');
  assert.equal(story.result.entity.title, 'Compact story');
  const rejected = await f.raw({ type: 'query', view: 'overview', projection: 'compact' });
  assert.equal(rejected.ok, false);
  assert.equal(rejected.error.code, 'INVALID_INPUT');
});

test('diff query supports workspaceId and allowlisted single-file path lookup', async t => {
  const f = await fixture(t);
  const { execFile } = await import('node:child_process');
  const { promisify } = await import('node:util');
  const runGit = promisify(execFile);
  await runGit('git', ['-C', f.root, 'init', '-b', 'main']);
  await runGit('git', ['-C', f.root, 'config', 'user.name', 'Keystone test']);
  await runGit('git', ['-C', f.root, 'config', 'user.email', 'keystone@example.invalid']);
  await writeFile(path.join(f.root, 'alpha.js'), 'export const a = 1;\n');
  await writeFile(path.join(f.root, 'beta.js'), 'export const b = 1;\n');
  await runGit('git', ['-C', f.root, 'add', 'alpha.js', 'beta.js']);
  await runGit('git', ['-C', f.root, 'commit', '-m', 'init']);

  await f.create();
  const story = (await f.mutate('add_story', scopeData('单文件 Diff'))).result.entity;
  const prov = await f.mutate('provision_workspace', { storyId: story.id });
  const ws = prov.result.entity;
  await writeFile(path.join(ws.path, 'alpha.js'), 'export const a = 2;\n');
  await writeFile(path.join(ws.path, 'beta.js'), 'export const b = 9;\n');

  const summary = await f.raw({ type: 'query', view: 'diff', requirementId: f.requirementId, storyId: story.id }, 'agent');
  assert.equal(summary.ok, true, JSON.stringify(summary));
  assert.equal(summary.result.diffs.length, 1);
  assert.equal(summary.result.diffs[0].fileStats.length, 2);

  const single = await f.raw({ type: 'query', view: 'diff', requirementId: f.requirementId, storyId: story.id, workspaceId: ws.id, path: 'alpha.js' }, 'agent');
  assert.equal(single.ok, true, JSON.stringify(single));
  assert.equal(single.result.path, 'alpha.js');
  assert.match(single.result.diffs[0].diff, /export const a = 2/);
  assert.doesNotMatch(single.result.diffs[0].diff, /export const b = 9/);

  const missingPath = await f.raw({ type: 'query', view: 'diff', requirementId: f.requirementId, workspaceId: ws.id, path: '../escape.js' }, 'agent');
  assert.equal(missingPath.ok, false);
  assert.equal(missingPath.error.code, 'NOT_FOUND');

  const missingWs = await f.raw({ type: 'query', view: 'diff', requirementId: f.requirementId, workspaceId: 'ws-unknown' }, 'agent');
  assert.equal(missingWs.ok, false);
  assert.equal(missingWs.error.code, 'NOT_FOUND');

  const unbound = (await f.mutate('add_story', scopeData('未绑定工作区'))).result.entity;
  const unboundPath = await f.raw({ type: 'query', view: 'diff', requirementId: f.requirementId, storyId: unbound.id, path: 'alpha.js' }, 'agent');
  assert.equal(unboundPath.ok, false);
  assert.equal(unboundPath.error.code, 'NOT_FOUND');
});
