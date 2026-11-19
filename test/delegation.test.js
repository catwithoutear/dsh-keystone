import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { fixture, scopeData } from './host-fixtures.js';
import { RUNTIME_EPOCH } from '../src/runtime.js';
import { teamFinalizationNotice } from '../src/contracts.js';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Native execution and the Team board are controlled external substitutes.
// Service, reservation/link/settlement transactions, SQLite, FS and locks are real.
const settle = f => Promise.all([...f.service.runtime.records.values()].map(record => record.settled).filter(Boolean));
const error = code => Object.assign(new Error(`native ${code}`), { code });
const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; };

async function otherTask(f, stage, readOnly = true) {
  return (await f.mutate('add_task', { ...scopeData('另一项独立任务'), stageId: stage.id,
    inputs: '当前输入', outputs: '独立结果', assignee: '专家', readOnly })).result.entity;
}

function assertNoListeners(f) {
  assert.equal([...f.listeners.values()].reduce((sum, set) => sum + set.size, 0), 0);
  for (const registration of f.registrations) {
    assert.equal(registration.disposed, 1);
    assert.equal(f.providers.has(registration.provider.name), false);
  }
}

test('fixed Workflow executes agent(), links native identities, and Team completion only submits SQLite task', async t => {
  const f = await fixture(t, { workflow: true, team: true, nativeShape: 'current' });
  const { task } = await f.readyTask();
  const requestId = randomUUID();
  const response = await f.run('dispatch', { taskId: task.id }, { requestId });
  assert.equal(response.ok, true, JSON.stringify(response));
  const attempt = response.result.entity;
  assert.equal(attempt.executionMode, 'workflow');
  assert.equal(attempt.workflowRunId, f.workflows[0].run.id);
  assert.equal(attempt.childSessionId, f.controls[0].child.id);
  assert.equal(attempt.teamTaskId, 'task-1');
  assert.equal(f.teamTasks.get('task-1').ownerId, attempt.childSessionId);
  assert.equal(f.teamTasks.get('task-1').status, 'in_progress');
  assert.match(f.controls[0].spec.prompt[0].text, /不再 claim/);
  assert.equal(f.workflows[0].agentCalls, 1);
  assert.deepEqual(f.workflows[0].request.args.label, `Keystone ${task.id}`);
  assert.equal(f.workflows[0].request.parent, f.leader);
  const alias = f.registrations[0].provider;
  assert.equal(f.workflows[0].request.subagentProvider, alias.name);
  assert.equal(alias.capabilities, f.spawn.capabilities);
  assert.equal(alias.inheritsParentContext, f.spawn.inheritsParentContext);
  assert.equal(alias.agentRouteDefaults, f.spawn.agentRouteDefaults);
  assert.equal(f.preparations[0].cwd, f.root);
  assert.equal(f.workflows[0].request.maxTotalAgents, 1);
  assert.equal((await f.run('dispatch', { taskId: task.id }, { requestId })).result.replayed, true);
  assert.equal(f.workflows.length, 1);
  assert.equal(f.teamCalls.filter(call => call.action === 'create').length, 1);
  f.controls[0].finish();
  await settle(f);
  const r = await f.read();
  assert.equal(r.attempts[0].status, 'completed');
  assert.equal(r.attempts[0].output, '实际结果');
  assert.ok(r.attempts[0].outputUri);
  assert.equal(r.tasks[0].status, 'submitted');
  assert.equal(r.tasks[0].review, null);
  assert.equal(r.stages.find(stage => stage.id === task.stageId).status, 'active');
  assert.equal(f.teamTasks.get('task-1').status, 'completed');
  assert.equal(r.attempts[0].coordinationError, '');
  assert.ok(!f.teamCalls.some(call => call.action === 'claim'));
  assertNoListeners(f);
});

test('required read signal: Workflow settlement supplies fresh passive signals for both snapshots and saves the result', async t => {
  const f = await fixture(t, { workflow: true, team: true, nativeShape: 'current' });
  const { task } = await f.readyTask({ readOnly: false });
  const signals = [];
  const state = f.ctx.sessionController.state;
  f.ctx.sessionController.state = async (request, signal) => {
    signals.push(signal);
    return state(request, signal);
  };
  const dispatched = await f.run('dispatch', { taskId: task.id });
  assert.equal(dispatched.ok, true, JSON.stringify(dispatched));
  const record = f.service.runtime.records.get(dispatched.result.entity.id);
  const output = [{ type: 'text', text: '严格 SDK 读取后保留的实际成果' }];
  f.controls[0].finish({ stopReason: 'completed', output });
  await record.settled;
  const r = await f.read();
  const attempt = r.attempts[0];
  assert.equal(signals.length, 2, 'both stopping snapshots must reach the strict state API');
  assert.ok(signals.every(signal => signal instanceof AbortSignal && !signal.aborted));
  assert.ok(signals.every(signal => signal !== record.controller.signal), 'passive reads do not reuse the execution cancellation signal');
  assert.equal(attempt.status, 'completed');
  assert.ok(attempt.endedAt);
  assert.equal(r.tasks[0].status, 'submitted');
  const raw = JSON.parse(await readFile(fileURLToPath(attempt.outputUri), 'utf8'));
  assert.deepEqual(raw.output, output);
  assert.equal(f.teamTasks.get('task-1').status, 'completed');
  assert.equal(f.service.runtime.records.size, 0);
  assertNoListeners(f);
});

test('required read signal: an explicitly aborted caller signal is preserved and cannot release a cold writer', async t => {
  const f = await fixture(t, { nativeShape: 'current' });
  const { task, stage } = await f.readyTask({ readOnly: false });
  const other = await otherTask(f, stage, false);
  const r = await f.read();
  const entry = (await f.service.entryFor(f.leader)).entry;
  const childId = randomUUID();
  const reserved = entry.engine.execute({ action: '_reserve_attempt', requirementId: r.id,
    expectedRevision: r.revision, requestId: randomUUID(), data: { taskId: task.id,
      childSessionId: childId, parentSessionId: f.leader.id, projectRoot: f.root,
      provider: 'spawn', cwd: f.root, baseline: {}, runtimeEpoch: 'previous-host:required-signal' } },
  { kind: 'runtime', sessionId: f.leader.id });
  const activation = await f.ctx.subagents.startActivation({ provider: 'spawn', childId, parent: f.leader,
    cwd: f.root, prompt: [{ type: 'text', text: '已结束但尚未核对的原生输入' }],
    signal: new AbortController().signal, delivery: 'caller' });
  f.controls[0].finish(); await activation.dispose();
  const signals = [];
  const state = f.ctx.sessionController.state;
  f.ctx.sessionController.state = async (request, signal) => {
    signals.push(signal);
    return state(request, signal);
  };
  const caller = new AbortController();
  const reason = new Error('caller cancelled the passive read');
  caller.abort(reason);
  await assert.rejects(f.service.runtime.coldSnapshot(reserved.result.entity, caller.signal), cause => cause === reason);
  await f.service.runtime.reconcileOne(entry, r.id, reserved.result.entity, 'explicitly-aborted-read', caller.signal);
  assert.equal(signals.length, 2);
  assert.ok(signals.every(signal => signal === caller.signal));
  const current = await f.read();
  const attempt = current.attempts[0];
  assert.equal(attempt.status, 'unknown');
  assert.equal(attempt.endedAt, null);
  assert.equal(attempt.outputUri, undefined);
  assert.match(attempt.diagnostic, /caller cancelled the passive read/);
  assert.equal(current.tasks.find(item => item.id === task.id).status, 'running');
  const denied = await f.run('dispatch', { taskId: other.id });
  assert.equal(denied.error.code, 'WORKSPACE_BUSY');
  assert.equal(f.controls.length, 1);
});

test('native capability and parent cwd routing preserve spawn with both startup shapes', async t => {
  for (const nativeShape of ['legacy', 'current']) await t.test(nativeShape, async t => {
    const f = await fixture(t, { workflow: true, team: 'disabled', nativeShape });
    const { task } = await f.readyTask();
    assert.deepEqual(f.service.runtime.delegationCapabilities(f.leader), { workflow: true, team: false });
    f.leader.session.cwd = '/';
    const response = await f.run('dispatch', { taskId: task.id });
    assert.equal(response.ok, true, JSON.stringify(response));
    assert.equal(response.result.entity.executionMode, 'spawn');
    assert.equal(response.result.entity.delegationReason, 'workflow-cwd-mismatch');
    assert.equal(f.workflows.length, 0);
    assert.equal(f.teamCalls.length, 0);
    assert.equal(f.controls[0].spec.cwd, f.root);
    assert.deepEqual(f.controls[0].spec.prompt, f.controls[0].spec.request.prompt);
    assert.equal(f.controls[0].spec.parent, f.controls[0].spec.request.parent);
    f.controls[0].finish(); await settle(f);
    assert.equal((await f.read()).tasks[0].status, 'submitted');
  });
});

test('missing Workflow/events capability falls back and provider removal does not duplicate or lose an existing holder', async t => {
  const options = { workflow: true, nativeShape: 'current' };
  const f = await fixture(t, options);
  const { task } = await f.readyTask();
  const requestId = randomUUID();
  const response = await f.run('dispatch', { taskId: task.id }, { requestId });
  delete f.ctx.workflowEngine;
  delete f.ctx.on;
  options.available = false;
  assert.deepEqual(f.service.runtime.delegationCapabilities(f.leader), { workflow: false, team: false });
  const replay = await f.run('dispatch', { taskId: task.id }, { requestId });
  assert.equal(replay.ok, true);
  assert.equal(replay.result.entity.id, response.result.entity.id);
  const cancelled = await f.run('cancel', { attemptId: response.result.entity.id });
  assert.equal(cancelled.ok, true);
  await settle(f);
  assert.equal((await f.read()).attempts[0].status, 'interrupted');
  assert.equal(f.workflows.length, 1);
  assertNoListeners(f);
});

test('F1: swallowed child disposal failure retains unknown writer and refuses another writer', async t => {
  const f = await fixture(t, { workflow: true, team: true, nativeShape: 'current',
    childDisposeError: error('DISPOSE_FAILED'), expectedCleanupFailure: true });
  const { task, stage } = await f.readyTask({ readOnly: false });
  const other = await otherTask(f, stage, false);
  const response = await f.run('dispatch', { taskId: task.id });
  f.controls[0].finish(); await settle(f);
  assert.equal((await f.workflows[0].run.result).stopReason, 'completed');
  assert.equal(f.workflows[0].swallowedCleanupError.code, 'DISPOSE_FAILED');
  assert.equal((await f.read()).attempts[0].status, 'unknown');
  assert.equal(f.teamTasks.get('task-1').status, 'in_progress');
  const denied = await f.run('dispatch', { taskId: other.id });
  assert.equal(denied.error.code, 'WORKSPACE_BUSY');
  assert.equal(f.service.runtime.records.has(response.result.entity.id), true);
  assertNoListeners(f);
});

test('F1: normal holder can prove same-epoch stop, but an ordinary cold observation cannot', async t => {
  const f = await fixture(t, { workflow: true, nativeShape: 'current' });
  const { task } = await f.readyTask();
  const response = await f.run('dispatch', { taskId: task.id });
  f.controls[0].finish(); await settle(f);
  const attempt = (await f.read()).attempts[0];
  assert.equal(attempt.runtimeEpoch, RUNTIME_EPOCH);
  assert.equal(attempt.status, 'completed');
  await assert.rejects(f.service.runtime.coldSnapshot(attempt), { code: 'RUNTIME_UNCONFIRMED' });
  assert.equal(response.ok, true);
});

for (const fault of ['queue', 'descendant', 'controller', 'cursor', 'instance']) test(`F1: ${fault} evidence never releases a settled Workflow writer`, async t => {
  const f = await fixture(t, { workflow: true, nativeShape: 'current', expectedCleanupFailure: true });
  const { task } = await f.readyTask({ readOnly: false });
  await f.run('dispatch', { taskId: task.id });
  const childId = f.controls[0].child.id;
  if (fault === 'queue') {
    const state = f.ctx.sessionController.state;
    f.ctx.sessionController.state = async (request, signal) => ({ ...await state(request, signal), queue: [{ id: 'parked' }] });
  } else if (fault === 'descendant') f.ctx.subagents.listDescendants = async () => [{ kind: 'diagnostic', id: 'unreadable' }];
  else if (fault === 'controller') delete f.ctx.sessionController;
  else {
    let reads = 0;
    f.ctx.subagents.listDescendants = async () => {
      if (++reads === 2) {
        if (fault === 'cursor') f.observations.get(childId).events.push({ seq: 4, type: 'tool/result', data: {} });
        else f.agents.set(childId, { id: childId, status: 'idle' });
      }
      return [];
    };
  }
  f.controls[0].finish(); await settle(f);
  assert.equal((await f.read()).attempts[0].status, 'unknown');
  assert.notEqual((await f.read()).tasks[0].status, 'submitted');
  assertNoListeners(f);
});

test('no publication cannot hang dispatch or send null to native identity APIs; cold restart keeps unknown', async t => {
  const f = await fixture(t, { workflow: true, nativeShape: 'current', noWorkflowEvent: true,
    expectedCleanupFailure: true, onStart(control) { control.finish(); } });
  const { task } = await f.readyTask({ readOnly: false });
  const response = await f.run('dispatch', { taskId: task.id });
  assert.equal(response.ok, false);
  assert.equal(response.error.code, 'RUNTIME_UNCONFIRMED');
  const attempt = (await f.read()).attempts[0];
  assert.equal(attempt.childSessionId, null);
  assert.equal(attempt.status, 'unknown');
  const entry = (await f.service.entryFor(f.leader)).entry;
  const calls = [];
  for (const key of ['interrupt', 'listDescendants']) {
    const original = f.ctx.subagents[key];
    f.ctx.subagents[key] = (...args) => { calls.push(args[0]); return original(...args); };
  }
  await f.service.runtime.reconcileOne(entry, f.requirementId, attempt, 'cold-no-child');
  const holder = f.service.runtime.records.get(attempt.id);
  f.service.runtime.records.delete(attempt.id); // Simulate lost holder after plugin reload.
  const cancelled = await f.run('cancel', { attemptId: attempt.id });
  assert.equal(cancelled.ok, true);
  assert.equal((await f.read()).attempts[0].status, 'unknown');
  assert.deepEqual(calls, []);
  assert.deepEqual(f.interrupts, []);
  assertNoListeners(f);
  // Restore the failed holder so production close still asserts its unconfirmed cleanup.
  f.service.runtime.records.set(attempt.id, holder);
});

test('interleaved read-only runs bind only their own run, reject early child access, and accept fast cold publication', async t => {
  let early;
  const options = { workflow: true, nativeShape: 'current', async onStart(control) {
    early = await f.raw({ type: 'query', view: 'context', requirementId: f.requirementId }, 'agent', control.child);
  } };
  const f = await fixture(t, options);
  const { task, stage } = await f.readyTask();
  const secondTask = await otherTask(f, stage);
  const first = await f.run('dispatch', { taskId: task.id });
  assert.equal(early.error.code, 'PROJECT_NOT_OPEN');
  const second = await f.run('dispatch', { taskId: secondTask.id });
  f.ctx.emit('workflow/agent-start', f.workflows[1].info, { seq: 1, childId: second.result.entity.childSessionId });
  assert.notEqual(first.result.entity.childSessionId, second.result.entity.childSessionId);
  f.controls.forEach(control => control.finish()); await settle(f);
  assert.equal((await f.read()).attempts.every(attempt => attempt.status === 'completed'), true);
  assertNoListeners(f);
  options.onStart = control => { control.finish(); f.agents.delete(control.child.id); };
  const thirdTask = await otherTask(f, stage);
  const third = await f.run('dispatch', { taskId: thirdTask.id });
  assert.equal(third.ok, true, JSON.stringify(third));
  await settle(f);
  assert.equal((await f.read()).attempts.at(-1).status, 'completed');
});

test('late publication after cancellation preserves held parent identity and does not become running again', async t => {
  const entered = deferred(), release = deferred();
  const f = await fixture(t, { workflow: true, nativeShape: 'current',
    async beforeWorkflowPublish() { entered.resolve(); await release.promise; } });
  const { task } = await f.readyTask();
  const dispatching = f.run('dispatch', { taskId: task.id });
  await entered.promise;
  let r = await f.read();
  const attempt = r.attempts[0];
  const next = { id: 'new-leader', status: 'idle', session: { header: { id: 'new-leader', cwd: f.root }, cwd: f.root } };
  f.agents.set(next.id, next);
  await f.mutate('transfer_leader', { newSessionId: next.id, reason: '真实用户移交' }, 'user');
  r = await f.read();
  let cancel;
  try {
    cancel = await f.raw({ type: 'run', action: 'cancel', requirementId: r.id,
      expectedRevision: r.revision, requestId: randomUUID(), data: { attemptId: attempt.id } }, 'agent', next);
  } finally { release.resolve(); }
  assert.equal(cancel.ok, true, JSON.stringify(cancel));
  const response = await dispatching;
  assert.equal(response.ok, true, JSON.stringify(response));
  await settle(f);
  r = await f.read();
  assert.equal(r.attempts[0].parentSessionId, 'leader');
  assert.equal(r.attempts[0].childSessionId, f.controls[0].child.id);
  assert.equal(r.attempts[0].status, 'interrupted');
  assertNoListeners(f);
});

test('Team create flush failure binds visible record, does not start a model or create twice', async t => {
  const f = await fixture(t, { workflow: true, team: true, nativeShape: 'current', teamCreateError: error('TEAM_TASK_PERSISTENCE_UNCONFIRMED') });
  const { task } = await f.readyTask();
  const requestId = randomUUID();
  const response = await f.run('dispatch', { taskId: task.id }, { requestId });
  assert.equal(response.ok, false);
  const r = await f.read();
  assert.equal(r.attempts[0].status, 'interrupted');
  assert.equal(r.attempts[0].teamTaskId, 'task-1');
  assert.match(r.attempts[0].coordinationError, /^TEAM_TASK_PERSISTENCE_UNCONFIRMED:/);
  assert.equal(f.workflows.length, 0);
  assert.equal(f.controls.length, 0);
  assert.equal((await f.run('dispatch', { taskId: task.id }, { requestId })).ok, true);
  assert.equal(f.teamCalls.filter(call => call.action === 'create').length, 1);
});

for (const change of ['owner', 'edit', 'delete', 'reopen', 'completed']) test(`F2: external Team ${change} is never reclaimed or overwritten`, async t => {
  const f = await fixture(t, { workflow: true, team: true, nativeShape: 'current' });
  const { task } = await f.readyTask();
  await f.run('dispatch', { taskId: task.id });
  const team = f.teamTasks.get('task-1');
  if (change === 'owner') team.ownerId = 'human-assigned';
  else if (change === 'edit') team.description += '\n人工新增约束';
  else if (change === 'delete') team.status = 'deleted';
  else if (change === 'reopen') { team.status = 'pending'; delete team.ownerId; team.revision++; }
  else team.status = 'completed';
  team.revision++;
  const expected = structuredClone(team);
  f.controls[0].finish(); await settle(f);
  assert.deepEqual(f.teamTasks.get('task-1'), expected);
  const r = await f.read();
  assert.equal(r.attempts[0].status, 'completed');
  assert.equal(r.tasks[0].status, 'submitted');
  if (change !== 'completed') {
    assert.match(r.attempts[0].coordinationError, /TEAM_TASK_CHANGED:/);
    assert.ok(r.attempts[0].coordinationError.split('\n').includes(teamFinalizationNotice(r.attempts[0])));
  } else assert.equal(r.attempts[0].coordinationError, '');
  assert.equal(f.teamCalls.filter(call => call.action === 'complete').length, 0);
});

test('Team CAS conflict after manual assignment is diagnosed without a second mutation', async t => {
  const f = await fixture(t, { workflow: true, team: true, nativeShape: 'current',
    beforeTeamUpdate(request, tasks) {
      if (request.action !== 'reassign') return;
      const task = tasks.get(request.taskId); task.ownerId = 'manual'; task.status = 'in_progress'; task.revision++;
    } });
  const { task } = await f.readyTask();
  await f.run('dispatch', { taskId: task.id });
  f.controls[0].finish(); await settle(f);
  const r = await f.read();
  assert.match(r.attempts[0].coordinationError, /TEAM_TASK_CONFLICT:/);
  assert.equal(f.teamTasks.get('task-1').ownerId, 'manual');
  assert.equal(f.teamCalls.filter(call => call.action === 'reassign').length, 1);
  assert.equal(f.teamCalls.filter(call => call.action === 'complete').length, 0);
});

test('Workflow null is failed and tombstones only the unchanged automatic Team task', async t => {
  const f = await fixture(t, { workflow: true, team: true, nativeShape: 'current', workflowValue: null });
  const { task } = await f.readyTask();
  await f.run('dispatch', { taskId: task.id });
  f.controls[0].finish(); await settle(f);
  assert.equal((await f.read()).attempts[0].status, 'failed');
  assert.equal((await f.read()).tasks[0].status, 'planned');
  assert.equal(f.teamTasks.get('task-1').status, 'deleted');
});

test('Team update flush uncertainty remains diagnostic even when the visible target was achieved', async t => {
  const options = { workflow: true, team: true, nativeShape: 'current', teamUpdateError: error('TEAM_TASK_PERSISTENCE_UNCONFIRMED') };
  const f = await fixture(t, options);
  const { task } = await f.readyTask();
  const response = await f.run('dispatch', { taskId: task.id });
  assert.equal(response.ok, true, JSON.stringify(response));
  assert.equal(f.teamTasks.get('task-1').status, 'in_progress');
  assert.match((await f.read()).attempts[0].coordinationError, /^TEAM_TASK_PERSISTENCE_UNCONFIRMED:/);
  f.controls[0].finish(); await settle(f);
  assert.equal((await f.read()).attempts[0].status, 'completed');
  assert.equal((await f.read()).tasks[0].status, 'submitted');
  assert.equal(f.teamCalls.filter(call => call.action === 'reassign').length, 1);
  // The uncertain assignment is never upgraded to durable or retried.
  assert.equal(f.teamCalls.filter(call => call.action === 'complete').length, 0);
});

test('Workflow dispose rejection preserves unknown and close reports cleanup failure', async t => {
  const f = await fixture(t, { workflow: true, nativeShape: 'current', workflowDisposeError: error('WORKFLOW_DISPOSE'), expectedCleanupFailure: true });
  const { task } = await f.readyTask();
  await f.run('dispatch', { taskId: task.id });
  f.controls[0].finish(); await settle(f);
  assert.equal((await f.read()).attempts[0].status, 'unknown');
  assert.notEqual((await f.read()).tasks[0].status, 'submitted');
  assertNoListeners(f);
});

test('close owns a late Workflow publication and drains its result and listener', async t => {
  const entered = deferred(), release = deferred();
  const f = await fixture(t, { workflow: true, nativeShape: 'current',
    async beforeWorkflowPublish() { entered.resolve(); await release.promise; } });
  const { task } = await f.readyTask();
  const dispatching = f.run('dispatch', { taskId: task.id });
  await entered.promise;
  const closing = f.service.runtime.close();
  release.resolve();
  await closing;
  const response = await dispatching;
  assert.equal(response.ok, true, JSON.stringify(response));
  assert.equal((await f.read()).attempts[0].status, 'interrupted');
  assertNoListeners(f);
});

test('cold Workflow recovery uses real child observations and preserves the ordinary epoch guard', async t => {
  const f = await fixture(t, { nativeShape: 'current' });
  const { task } = await f.readyTask();
  const r = await f.read();
  const entry = (await f.service.entryFor(f.leader)).entry;
  const reserved = entry.engine.execute({ action: '_reserve_attempt', requirementId: r.id,
    expectedRevision: r.revision, requestId: randomUUID(), data: { taskId: task.id,
      parentSessionId: f.leader.id, executionMode: 'workflow', projectRoot: f.root,
      provider: 'spawn', cwd: f.root, baseline: {}, runtimeEpoch: 'previous-host:1' } },
  { kind: 'runtime', sessionId: f.leader.id });
  const activation = await f.ctx.subagents.startActivation({ provider: 'spawn', parent: f.leader,
    cwd: f.root, prompt: [{ type: 'text', text: '旧尝试的真实输入' }], label: 'cold fixture', signal: new AbortController().signal, delivery: 'caller' });
  const record = { entry, requirementId: r.id, attempt: reserved.result.entity };
  f.service.runtime.linkDelegation(record, { childSessionId: activation.childId, workflowRunId: 'prior-workflow' });
  f.controls[0].finish();
  await activation.dispose();
  assert.equal((await f.run('reconcile', { attemptId: record.attempt.id })).ok, true);
  const current = await f.read();
  assert.equal(current.attempts[0].executionMode, 'workflow');
  assert.equal(current.attempts[0].status, 'completed');
  assert.equal(current.tasks[0].status, 'submitted');
  assert.equal(current.attempts[0].output, '实际结果');
});

test('D1: Team create cwd drift is rejected by the provider guard before any child exists', async t => {
  const f = await fixture(t, { workflow: true, team: true, nativeShape: 'current' });
  const { task, stage } = await f.readyTask({ readOnly: false });
  const other = await otherTask(f, stage, false);
  const create = f.ctx.agentTeams.createTask;
  f.ctx.agentTeams.createTask = async (...args) => {
    const result = await create(...args); f.leader.session.cwd = '/'; return result;
  };
  const response = await f.run('dispatch', { taskId: task.id });
  assert.equal(response.error.code, 'WORKSPACE_MISMATCH');
  assert.equal(f.workflows.length, 1);
  assert.equal(f.controls.length, 0);
  assert.equal(f.preparations.length, 0);
  const r = await f.read();
  assert.equal(r.attempts[0].childSessionId, null);
  assert.equal(r.attempts[0].status, 'interrupted');
  assert.equal(f.teamTasks.get('task-1').status, 'deleted');
  assert.equal(r.attempts[0].coordinationError, '');
  assertNoListeners(f);
  const retry = await f.run('dispatch', { taskId: other.id });
  assert.equal(retry.ok, true, JSON.stringify(retry));
  assert.equal(retry.result.entity.executionMode, 'spawn');
  assert.equal(f.controls[0].spec.cwd, f.root);
});

test('D1: a queued directory set before Workflow ensure cannot start a child in the changed cwd', async t => {
  const f = await fixture(t, { workflow: true, nativeShape: 'current' });
  const { task } = await f.readyTask({ readOnly: false });
  f.ctx.workingDirectory.ensure = agent => {
    const queuedSet = Promise.resolve().then(() => { agent.session.cwd = '/'; });
    return queuedSet.then(() => f.ctx.workingDirectory.get(agent.session));
  };
  const response = await f.run('dispatch', { taskId: task.id });
  assert.equal(response.error.code, 'WORKSPACE_MISMATCH');
  assert.equal(f.controls.length, 0);
  assert.equal(f.preparations.length, 0);
  assert.equal((await f.read()).attempts[0].status, 'interrupted');
  assertNoListeners(f);
});

test('D1: cwd captured before original preparation remains pinned when the parent changes afterward', async t => {
  const options = { workflow: true, nativeShape: 'current' };
  const f = await fixture(t, options);
  const { task } = await f.readyTask();
  options.onPrepare = request => {
    assert.equal(Object.isFrozen(request), true);
    assert.equal(request.parent, f.leader);
    assert.equal(request.cwd, f.root);
    f.leader.session.cwd = '/';
    return {};
  };
  const response = await f.run('dispatch', { taskId: task.id });
  assert.equal(response.ok, true, JSON.stringify(response));
  assert.equal(f.controls[0].child.session.cwd, f.root);
  f.controls[0].finish(); await settle(f);
  assert.equal((await f.read()).attempts[0].status, 'completed');
  assert.equal((await f.read()).tasks[0].status, 'submitted');
  assert.equal(f.preparations.length, 1);
  assertNoListeners(f);
});

for (const change of ['removed', 'replaced']) test(`D1: pinned spawn ${change} before preparation refuses without delegation or fallback`, async t => {
  const f = await fixture(t, { workflow: true, nativeShape: 'current', beforeNativePrepare(_request, _provider, ctx) {
    if (change === 'removed') f.providers.delete('spawn');
    else f.providers.set('spawn', { ...f.spawn });
  } });
  const { task } = await f.readyTask();
  const requestId = randomUUID();
  const response = await f.run('dispatch', { taskId: task.id }, { requestId });
  assert.equal(response.error.code, 'PROVIDER_CHANGED');
  assert.equal(f.controls.length, 0);
  assert.equal(f.preparations.length, 0);
  assert.equal((await f.read()).attempts[0].status, 'interrupted');
  assert.equal((await f.run('dispatch', { taskId: task.id }, { requestId })).ok, true);
  assert.equal(f.workflows.length, 1);
  assertNoListeners(f);
});

test('D1: a missing guard API keeps exact-directory spawn; registration refusal never starts Workflow', async t => {
  const f = await fixture(t, { workflow: true, nativeShape: 'current' });
  const { task } = await f.readyTask();
  delete f.ctx.subagents.registerProvider;
  const response = await f.run('dispatch', { taskId: task.id });
  assert.equal(response.ok, true, JSON.stringify(response));
  assert.equal(response.result.entity.delegationReason, 'workflow-guard-unavailable');
  assert.equal(f.workflows.length, 0);
  assert.equal(f.controls[0].spec.cwd, f.root);
  const broken = await fixture(t, { workflow: true, team: true, nativeShape: 'current', registerError: error('REGISTRY_FAILED') });
  const ready = await broken.readyTask();
  const refused = await broken.run('dispatch', { taskId: ready.task.id });
  assert.equal(refused.ok, false);
  assert.equal(broken.workflows.length, 0);
  assert.equal(broken.controls.length, 0);
  assert.equal((await broken.read()).attempts[0].status, 'interrupted');
  assert.equal(broken.teamTasks.get('task-1').status, 'deleted');
  assertNoListeners(broken);
});

test('D1: an original preparation failure remains native startup uncertainty after delegation', async t => {
  const f = await fixture(t, { workflow: true, nativeShape: 'current', expectedCleanupFailure: true,
    onPrepare() { throw error('NATIVE_PREPARATION_FAILED'); } });
  const { task } = await f.readyTask({ readOnly: false });
  const response = await f.run('dispatch', { taskId: task.id });
  assert.equal(response.ok, false);
  assert.equal(f.preparations.length, 1);
  assert.equal(f.controls.length, 0);
  assert.equal((await f.read()).attempts[0].status, 'unknown');
  assertNoListeners(f);
});

test('D2: successful live finish removes only its exact pending line from the latest attempt', async t => {
  const options = { workflow: true, team: true, nativeShape: 'current' };
  const f = await fixture(t, options);
  const { task } = await f.readyTask();
  const dispatched = await f.run('dispatch', { taskId: task.id });
  const record = f.service.runtime.records.get(dispatched.result.entity.id);
  const otherLine = 'TEAM_TASK_FINALIZATION_PENDING: unrelated diagnostic stays';
  f.service.runtime.linkDelegation(record, { coordinationError: `ORIGINAL_ERROR: preserved\n${otherLine}` });
  options.beforeTeamUpdate = request => {
    if (request.action !== 'complete') return;
    const latest = f.service.runtime.refreshAttempt(record);
    assert.ok(latest.coordinationError.split('\n').includes(teamFinalizationNotice(latest)));
    f.service.runtime.linkDelegation(record, { coordinationError: `${latest.coordinationError}\nDURING_FINISH: preserved` });
  };
  f.controls[0].finish(); await settle(f);
  const attempt = (await f.read()).attempts[0];
  assert.equal(attempt.status, 'completed');
  assert.equal(attempt.coordinationError, `ORIGINAL_ERROR: preserved\n${otherLine}\nDURING_FINISH: preserved`);
  assert.equal(f.teamTasks.get('task-1').status, 'completed');
});

test('D2: missing live Team ownership preserves pending responsibility after a correct Keystone terminal', async t => {
  const f = await fixture(t, { workflow: true, team: true, nativeShape: 'current' });
  const { task } = await f.readyTask();
  const dispatched = await f.run('dispatch', { taskId: task.id });
  const record = f.service.runtime.records.get(dispatched.result.entity.id);
  delete record.team;
  f.controls[0].finish(); await settle(f);
  const attempt = (await f.read()).attempts[0];
  assert.equal(attempt.status, 'completed');
  assert.equal((await f.read()).tasks[0].status, 'submitted');
  assert.equal(attempt.coordinationError, teamFinalizationNotice(attempt));
  assert.equal(f.teamTasks.get('task-1').status, 'in_progress');
  assert.equal(f.teamCalls.filter(call => call.action === 'complete').length, 0);
});

test('D2: live finish flush uncertainty preserves pending plus original native diagnostics', async t => {
  const options = { workflow: true, team: true, nativeShape: 'current' };
  const f = await fixture(t, options);
  const { task } = await f.readyTask();
  const dispatched = await f.run('dispatch', { taskId: task.id });
  const record = f.service.runtime.records.get(dispatched.result.entity.id);
  f.service.runtime.linkDelegation(record, { coordinationError: 'PRIOR_NATIVE_ERROR: preserved' });
  options.teamUpdateError = error('TEAM_TASK_PERSISTENCE_UNCONFIRMED');
  f.controls[0].finish(); await settle(f);
  const attempt = (await f.read()).attempts[0];
  assert.equal(attempt.status, 'completed');
  assert.ok(attempt.coordinationError.split('\n').includes(teamFinalizationNotice(attempt)));
  assert.match(attempt.coordinationError, /^PRIOR_NATIVE_ERROR: preserved\n/);
  assert.match(attempt.coordinationError, /TEAM_TASK_PERSISTENCE_UNCONFIRMED:/);
  assert.equal(f.teamCalls.filter(call => call.action === 'complete').length, 1);
  assert.equal(f.teamTasks.get('task-1').status, 'completed');
});

test('O-01: Workflow aggregate conversion is unnecessary; persisted output remains the original child blocks', async t => {
  const f = await fixture(t, { workflow: true, nativeShape: 'current', workflowValue: 'different Workflow aggregate' });
  const { task } = await f.readyTask();
  await f.run('dispatch', { taskId: task.id });
  const output = [{ type: 'text', text: '原始甲' }, { type: 'text', text: '原始乙' }];
  f.controls[0].finish({ stopReason: 'completed', output }); await settle(f);
  const attempt = (await f.read()).attempts[0];
  assert.equal(attempt.status, 'completed');
  assert.equal(attempt.output, '原始甲\n原始乙');
  const raw = JSON.parse(await readFile(fileURLToPath(attempt.outputUri), 'utf8'));
  assert.deepEqual(raw.output, output);
  assert.equal(Object.hasOwn(raw, 'structured'), false);
});

test('caller scope: retained preset Workflow publishes across realms while shared Team uses the exact caller', async t => {
  const options = { team: true, nativeShape: 'current' };
  const f = await fixture(t, options);
  const { task } = await f.readyTask();
  const composition = f.context({ workflow: true });
  f.leader.ctx = Object.create(f.ctx);
  f.bindPreset(f.leader, composition.ctx);
  assert.equal(f.ctx.get('workflowEngine'), undefined);
  assert.equal(f.leader.ctx.get('workflowEngine'), undefined);
  let hostEvents = 0;
  const offProbe = f.ctx.on('workflow/agent-start', () => { hostEvents++; });
  options.beforeWorkflowPublish = () => composition.ctx.emit('workflow/agent-start', { id: 'foreign-run' }, { seq: 1, childId: 'foreign-child' });
  const query = await f.raw({ type: 'query', view: 'requirement', requirementId: f.requirementId });
  assert.deepEqual(query.capabilities.delegation, { workflow: true, team: true });
  const response = await f.run('dispatch', { taskId: task.id });
  assert.equal(response.ok, true, JSON.stringify(response));
  assert.equal(response.result.entity.executionMode, 'workflow');
  assert.equal(response.result.entity.workflowRunId, f.workflows[0].run.id);
  assert.equal(response.result.entity.childSessionId, f.controls[0].child.id);
  assert.equal(f.workflows[0].context, composition.ctx);
  assert.equal(hostEvents, 0);
  offProbe();
  assert.equal(f.teamCalls[0].caller, f.leader);
  assert.equal(f.teamTasks.get('task-1').ownerId, f.controls[0].child.id);
  f.controls[0].finish(); await settle(f);
  assert.equal((await f.read()).tasks[0].status, 'submitted');
  assert.equal(f.teamTasks.get('task-1').status, 'completed');
  assertNoListeners(f);
});

test('caller scope: direct unbound services and Team board take precedence over different Host services', async t => {
  const f = await fixture(t, { workflow: true, team: true, nativeShape: 'current' });
  const { task } = await f.readyTask();
  const caller = f.context({ workflow: true, team: true });
  f.leader.ctx = caller.ctx;
  f.ctx.agentPresets = { composedPreset: () => undefined, serviceFor() { assert.fail('unbound callers use their public context'); } };
  const response = await f.run('dispatch', { taskId: task.id });
  assert.equal(response.ok, true, JSON.stringify(response));
  assert.equal(f.workflows[0].context, caller.ctx);
  assert.equal(f.teamCalls.length, 0);
  assert.equal(caller.teamTasks.get('task-1').ownerId, f.controls[0].child.id);
  const captured = f.workflows[0].run;
  f.leader.ctx = f.context().ctx;
  caller.dispose();
  await f.service.runtime.close();
  assert.equal((await f.read()).attempts[0].status, 'interrupted');
  assert.equal(caller.teamTasks.get('task-1').status, 'deleted');
  assert.equal(captured, f.workflows[0].run);
  assert.ok(f.workflows[0].disposed > 0);
  assertNoListeners(f);
});

for (const binding of ['bound-disabled', 'direct-missing', 'bound-old-api']) test(`caller scope: ${binding} never borrows a Host Workflow or Team fallback`, async t => {
  const f = await fixture(t, { workflow: true, team: true, nativeShape: 'current' });
  const { task } = await f.readyTask();
  const caller = f.context();
  f.leader.ctx = caller.ctx;
  if (binding === 'bound-disabled') {
    // Ordinary Agent.ctx lookup can still select Host realm; the retained
    // composition's missing Workflow is authoritative, even in that case.
    caller.ctx.workflowEngine = f.ctx.workflowEngine;
    f.bindPreset(f.leader, f.context().ctx);
  } else if (binding === 'bound-old-api') f.ctx.agentPresets = { composedPreset: () => 'known-composition' };
  assert.deepEqual(f.service.runtime.delegationCapabilities(f.leader), { workflow: false, team: false });
  const response = await f.run('dispatch', { taskId: task.id });
  assert.equal(response.ok, true, JSON.stringify(response));
  assert.equal(response.result.entity.executionMode, 'spawn');
  assert.equal(response.result.entity.delegationReason, 'workflow-unavailable');
  assert.equal(f.workflows.length, 0);
  assert.equal(f.teamCalls.length, 0);
  assert.equal(caller.teamCalls.length, 0);
  f.controls[0].finish(); await settle(f);
  assert.equal((await f.read()).tasks[0].status, 'submitted');
});

test('caller scope: old agents without ctx and direct contexts without preset APIs remain compatible', async t => {
  const f = await fixture(t, { workflow: true, nativeShape: 'current' });
  const { task, stage } = await f.readyTask();
  assert.equal(f.leader.ctx, undefined);
  const first = await f.run('dispatch', { taskId: task.id });
  assert.equal(first.ok, true, JSON.stringify(first));
  assert.equal(f.workflows[0].context, f.ctx);
  f.controls[0].finish(); await settle(f);
  const caller = f.context({ workflow: true });
  f.leader.ctx = caller.ctx;
  f.ctx.agentPresets = {};
  const other = await otherTask(f, stage);
  const second = await f.run('dispatch', { taskId: other.id });
  assert.equal(second.ok, true, JSON.stringify(second));
  assert.equal(f.workflows[1].context, caller.ctx);
  f.controls[1].finish(); await settle(f);
  assertNoListeners(f);
});

test('caller scope: simultaneous retained compositions never exchange engines, child links or Team ownership', async t => {
  const f = await fixture(t, { team: true, nativeShape: 'current' });
  const { task, stage } = await f.readyTask();
  const other = await otherTask(f, stage);
  const firstContext = f.context({ team: true }), firstEngine = f.context({ workflow: true });
  const secondContext = f.context({ team: true }), secondEngine = f.context({ workflow: true });
  f.leader.ctx = firstContext.ctx;
  f.bindPreset(f.leader, firstEngine.ctx, 'retained-first');
  const second = { id: 'second-caller', status: 'idle', ctx: secondContext.ctx,
    session: { header: { id: 'second-caller', cwd: f.root, agentPreset: 'ignored-session-declaration' }, cwd: f.root } };
  f.agents.set(second.id, second);
  f.bindPreset(second, secondEngine.ctx, 'retained-second');
  const first = await f.run('dispatch', { taskId: task.id });
  assert.equal(first.ok, true, JSON.stringify(first));
  const firstRecord = f.service.runtime.records.get(first.result.entity.id);
  await f.mutate('transfer_leader', { newSessionId: second.id, reason: '只转移调度责任，旧holder保留原执行事实' }, 'user');
  const r = await f.read();
  const started = await f.raw({ type: 'run', action: 'dispatch', requirementId: r.id, expectedRevision: r.revision,
    requestId: randomUUID(), data: { taskId: other.id } }, 'agent', second);
  assert.equal(started.ok, true, JSON.stringify(started));
  assert.equal(f.workflows[0].context, firstEngine.ctx);
  assert.equal(f.workflows[1].context, secondEngine.ctx);
  assert.equal(f.workflows[0].request.parent, f.leader);
  assert.equal(f.workflows[1].request.parent, second);
  assert.equal(first.result.entity.childSessionId, f.controls[0].child.id);
  assert.equal(started.result.entity.childSessionId, f.controls[1].child.id);
  assert.equal(firstContext.teamTasks.get('task-1').ownerId, f.controls[0].child.id);
  assert.equal(secondContext.teamTasks.get('task-1').ownerId, f.controls[1].child.id);
  assert.equal(f.teamCalls.length, 0);
  f.bindPreset(f.leader, secondEngine.ctx, 'retained-second');
  f.bindPreset(second, firstEngine.ctx, 'retained-first');
  f.controls[0].finish(); await firstRecord.settled;
  assert.equal(firstContext.teamTasks.get('task-1').status, 'completed');
  assert.equal(secondContext.teamTasks.get('task-1').status, 'in_progress');
  f.controls[1].finish(); await settle(f);
  assert.equal(secondContext.teamTasks.get('task-1').status, 'completed');
  assert.ok((await f.read()).attempts.every(attempt => attempt.status === 'completed'));
  assert.equal(firstContext.teamCalls.at(-1).caller, f.leader);
  assert.equal(secondContext.teamCalls.at(-1).caller, second);
  assertNoListeners(f);
});

test('caller scope: late publication and cancellation keep the admitted run and listener after caller context disposal', async t => {
  const entered = deferred(), release = deferred();
  const f = await fixture(t, { nativeShape: 'current',
    async beforeWorkflowPublish() { entered.resolve(); await release.promise; } });
  const { task } = await f.readyTask();
  const composition = f.context({ workflow: true });
  f.leader.ctx = Object.create(f.ctx);
  f.bindPreset(f.leader, composition.ctx);
  const dispatching = f.run('dispatch', { taskId: task.id });
  await entered.promise;
  const attempt = (await f.read()).attempts[0];
  const run = f.workflows[0].run;
  composition.dispose();
  f.bindPreset(f.leader, f.context().ctx);
  let cancellation;
  try { cancellation = await f.run('cancel', { attemptId: attempt.id }); }
  finally { release.resolve(); }
  assert.equal(cancellation.ok, true, JSON.stringify(cancellation));
  assert.equal((await dispatching).ok, true);
  await settle(f);
  const current = (await f.read()).attempts[0];
  assert.equal(current.status, 'interrupted');
  assert.equal(current.workflowRunId, run.id);
  assert.equal(current.childSessionId, f.controls[0].child.id);
  assert.equal(f.workflows.length, 1);
  assert.ok(f.workflows[0].disposed > 0);
  assertNoListeners(f);
});

test('Workflow validation refusal is known not-started; no retry or leaked listeners', async t => {
  const f = await fixture(t, { workflow: true, nativeShape: 'current', workflowStartError: error('META_INVALID') });
  const { task } = await f.readyTask();
  assert.equal((await f.run('dispatch', { taskId: task.id })).ok, false);
  assert.equal((await f.read()).attempts[0].status, 'interrupted');
  assert.equal(f.controls.length, 0);
  assert.equal(f.workflows.length, 0);
  assertNoListeners(f);
});
