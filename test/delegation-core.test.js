import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { SqliteStore } from '../src/store.js';
import { KeystoneEngine } from '../src/engine.js';
import { KeystoneError } from '../src/errors.js';
import { getContract, PUBLIC_ACTIONS, INTERNAL_ACTIONS, validateExecute, validateRunRequest, teamFinalizationNotice } from '../src/contracts.js';
import { fixture } from './host-fixtures.js';

const leader = { kind: 'agent', sessionId: 'leader' };
const runtime = { kind: 'runtime', sessionId: 'leader' };
const user = { kind: 'user', sessionId: 'leader', commandId: 'transfer-command' };
const code = expected => error => error instanceof KeystoneError && error.code === expected;
const boundary = title => ({ title, goal: `${title} outcome`, scope: `${title} responsibility`,
  nonGoals: ['No automatic acceptance'], acceptance: [`${title} works`], qualityChecks: [] });
let fixtureSerial = 0;

function setup(t, sharedStore) {
  const store = sharedStore ?? new SqliteStore(':memory:');
  if (!sharedStore) t.after(() => store.close());
  const engine = new KeystoneEngine(store);
  const prefix = ++fixtureSerial;
  let serial = 0;
  const requestId = () => `delegation-${prefix}-${++serial}`;
  const requirementId = engine.execute({ action: 'create_requirement', requestId: requestId(), data: {
    ...boundary('Requirement'), policy: { mode: 'autonomous', checkpoints: [] },
    delivery: { kind: 'documents', target: 'Reviewable evidence' }, shared: 'Frozen input',
  } }, leader).requirementId;
  const r = () => store.get(requirementId);
  const request = (action, data, overrides = {}) => ({ action, requirementId, expectedRevision: r().revision,
    requestId: requestId(), data, ...overrides });
  const run = (action, data, actor = runtime, overrides) => engine.execute(request(action, data, overrides), actor);
  const stageId = r().stages.find(stage => stage.stageKey === 'scope').id;
  run('start_stage', { stageId }, leader);
  const task = (readOnly = false) => run('add_task', { ...boundary('Task'), stageId, inputs: 'Frozen input',
    outputs: 'Reviewable result', assignee: 'specialist', readOnly }, leader).result.entity;
  const reserveData = (taskId, extra = {}) => ({ taskId, parentSessionId: 'leader', provider: 'spawn',
    projectRoot: '/project', cwd: '/project', baseline: {}, executionMode: 'workflow', ...extra });
  const reserve = (taskId, extra) => run('_reserve_attempt', reserveData(taskId, extra)).result.entity;
  const link = (attemptId, extra, actor = runtime, overrides) => run('_link_delegation', { attemptId, ...extra }, actor, overrides);
  return { store, engine, requirementId, r, request, run, stageId, task, reserveData, reserve, link };
}

test('delegation contracts stay internal, omit workflow child input and preserve spawn/run validation', t => {
  const f = setup(t);
  assert.ok(INTERNAL_ACTIONS.includes('_link_delegation'));
  assert.ok(!PUBLIC_ACTIONS.includes('_link_delegation'));
  assert.deepEqual(Object.keys(getContract('_link_delegation').schema.properties),
    ['attemptId', 'workflowRunId', 'teamTaskId', 'childSessionId', 'coordinationError']);
  const data = f.reserveData('task');
  validateExecute(f.request('_reserve_attempt', data));
  validateExecute(f.request('_reserve_attempt', { ...data, executionMode: 'spawn', childSessionId: 'native-child' }));
  for (const invalid of [{ ...data, executionMode: 'other' }, { ...data, executionMode: 'spawn' },
    { ...data, childSessionId: null }, { ...data, executionMode: undefined }]) {
    assert.throws(() => validateExecute(f.request('_reserve_attempt', invalid)), code('INVALID_INPUT'));
  }
  const legacy = { ...data }; delete legacy.executionMode;
  assert.throws(() => validateExecute(f.request('_reserve_attempt', legacy)), code('INVALID_INPUT'));
  validateExecute(f.request('_reserve_attempt', { ...legacy, childSessionId: 'legacy-child' }));
  assert.throws(() => validateExecute(f.request('_link_delegation', { attemptId: 'a', coordinationError: { code: 'ERROR' } })), code('INVALID_INPUT'));
  assert.throws(() => validateRunRequest({ action: 'dispatch', requirementId: f.requirementId, requestId: 'dispatch',
    expectedRevision: f.r().revision, data: { taskId: 'task', executionMode: 'workflow' } }), code('INVALID_INPUT'));
});

test('null workflow reservations coexist but retain frozen inputs and cross-project write ownership', t => {
  const first = setup(t), second = setup(t, first.store);
  const writer = first.task(), competingWriter = second.task(), reader = second.task(true), otherReader = first.task(true);
  const attempt = first.reserve(writer.id, { delegationReason: 'Parent cwd supports Workflow' });
  const readAttempt = second.reserve(reader.id), otherReadAttempt = first.reserve(otherReader.id);
  assert.equal(attempt.childSessionId, null);
  assert.equal(readAttempt.childSessionId, null);
  assert.equal(otherReadAttempt.childSessionId, null);
  assert.equal(attempt.executionMode, 'workflow');
  assert.equal(attempt.delegationReason, 'Parent cwd supports Workflow');
  assert.equal(attempt.inputContext.task.id, writer.id);
  assert.equal(attempt.inputContext.shared.content, 'Frozen input');
  assert.equal(first.r().tasks.find(task => task.id === writer.id).status, 'running');
  assert.throws(() => second.reserve(competingWriter.id), code('WORKSPACE_BUSY'));
  first.run('_attempt_status', { attemptId: attempt.id, status: 'unknown', reason: 'No published child identity' });
  assert.throws(() => second.reserve(competingWriter.id), code('WORKSPACE_BUSY'));
  assert.throws(() => first.reserve(writer.id), code('STAGE_BLOCKED'));
  assert.throws(() => first.run('update_task', { taskId: writer.id, inputs: 'Changed', reason: 'Still owned' }, leader), code('WORKSPACE_BUSY'));
  first.run('update_requirement', { shared: 'Later input', reason: 'New baseline' }, leader);
  assert.equal(first.r().attempts[0].inputContext.shared.content, 'Frozen input');
});

test('linking publishes only the bound child authority and appends the real SQLite delegation event', t => {
  const f = setup(t), task = f.task(), attempt = f.reserve(task.id);
  const child = { kind: 'agent', sessionId: 'published-child' };
  const artifactData = { stageId: f.stageId, taskId: task.id, kind: 'document', title: 'Child output', uri: 'keystone:test-output' };
  assert.throws(() => f.run('register_artifact', artifactData, child), code('NOT_LEADER'));
  const before = f.r();
  const receipt = f.link(attempt.id, { workflowRunId: 'workflow-actual', teamTaskId: 'team-actual', childSessionId: child.sessionId });
  assert.equal(receipt.result.entityType, 'attempt');
  assert.equal(receipt.result.entity.id, attempt.id);
  assert.equal(receipt.result.entity.workflowRunId, 'workflow-actual');
  assert.equal(receipt.result.entity.teamTaskId, 'team-actual');
  assert.equal(receipt.result.entity.childSessionId, child.sessionId);
  assert.equal(receipt.result.entity.status, 'dispatching');
  const after = f.r();
  assert.deepEqual(after.tasks, before.tasks);
  assert.deepEqual(after.stages, before.stages);
  assert.deepEqual(after.verifications, []);
  const event = f.store.events(f.requirementId, { limit: 100 }).events.at(-1);
  assert.equal(event.type, 'attempt.delegation_linked');
  assert.equal(event.revision, receipt.revision);
  assert.deepEqual(event.actor, runtime);
  assert.equal(event.payload.entityType, 'attempt');
  assert.equal(event.payload.entityId, attempt.id);
  assert.equal(event.payload.before.childSessionId, null);
  assert.equal(event.payload.after.childSessionId, child.sessionId);
  f.run('register_artifact', artifactData, child);
  assert.throws(() => f.run('review_task', { taskId: task.id, decision: 'accepted', summary: 'Self acceptance', checks: [] }, child), code('NOT_LEADER'));
  f.run('_settle_attempt', { attemptId: attempt.id, stopReason: 'completed', output: 'Execution result' });
  assert.equal(f.r().tasks[0].status, 'submitted');
  assert.equal(f.r().tasks[0].review, null);
  assert.deepEqual(f.r().verifications, []);
});

test('delegation identities are field-once and conflicting links roll back every supplied field', t => {
  const f = setup(t), task = f.task(true), attempt = f.reserve(task.id);
  assert.throws(() => f.link(attempt.id, {}), code('INVALID_INPUT'));
  assert.throws(() => f.link(attempt.id, { childSessionId: 'child-without-run' }), code('INVALID_INPUT'));
  f.link(attempt.id, { workflowRunId: 'run-one', teamTaskId: 'team-one', childSessionId: 'child-one' });
  f.link(attempt.id, { workflowRunId: 'run-one', teamTaskId: 'team-one', childSessionId: 'child-one' });
  for (const [field, replacement] of [['workflowRunId', 'run-two'], ['teamTaskId', 'team-two'], ['childSessionId', 'child-two']]) {
    const before = f.r(), count = f.store.events(f.requirementId).total;
    assert.throws(() => f.link(attempt.id, { [field]: replacement, coordinationError: 'Must roll back' }), code('INVALID_INPUT'));
    assert.deepEqual(f.r(), before);
    assert.equal(f.store.events(f.requirementId).total, count);
  }
  f.link(attempt.id, { coordinationError: 'TEAM_CAS_CONFLICT: task was manually reassigned' });
  f.link(attempt.id, { coordinationError: 'TEAM_PERSISTENCE_UNCONFIRMED: visible but flush failed' });
  assert.match(f.r().attempts[0].coordinationError, /^TEAM_PERSISTENCE_UNCONFIRMED:/);
  assert.equal(f.r().attempts[0].childSessionId, 'child-one');
});

test('real child identities are unique across workflow and spawn attempts in every project, including terminal history', t => {
  const first = setup(t), second = setup(t, first.store);
  const nativeTask = first.task(true), workflowTask = second.task(true);
  const nativeData = first.reserveData(nativeTask.id, { childSessionId: 'globally-owned-child' });
  delete nativeData.executionMode;
  const native = first.run('_reserve_attempt', nativeData).result.entity;
  assert.equal(native.executionMode, 'spawn');
  first.run('_settle_attempt', { attemptId: native.id, stopReason: 'failed', output: 'Historical child still has a stable identity' });
  const workflow = second.reserve(workflowTask.id);
  assert.throws(() => second.link(workflow.id, { workflowRunId: 'run', teamTaskId: 'not-committed', childSessionId: native.childSessionId }), code('INVALID_INPUT'));
  assert.equal(second.r().attempts[0].workflowRunId, undefined);
  assert.equal(second.r().attempts[0].teamTaskId, undefined);
  second.link(workflow.id, { workflowRunId: 'run', childSessionId: 'new-real-child' });
  const nextNativeTask = first.task(true);
  assert.throws(() => first.reserve(nextNativeTask.id, { executionMode: 'spawn', childSessionId: 'new-real-child' }), code('INVALID_INPUT'));
  assert.throws(() => first.link(native.id, { childSessionId: 'replacement-child' }), code('STAGE_BLOCKED'));
});

test('child publication requires an active workflow but cancellation and unknown retain their original responsibility', t => {
  const f = setup(t);
  for (const status of ['dispatching', 'running', 'cancelling', 'unknown']) {
    const task = f.task(true), attempt = f.reserve(task.id);
    f.link(attempt.id, { workflowRunId: `run-${status}` });
    if (status !== 'dispatching') f.run('_attempt_status', { attemptId: attempt.id, status });
    const linked = f.link(attempt.id, { childSessionId: `child-${status}` }).result.entity;
    assert.equal(linked.status, status);
    assert.equal(linked.endedAt, null);
  }
  const task = f.task(true), attempt = f.reserve(task.id);
  f.run('_settle_attempt', { attemptId: attempt.id, stopReason: 'aborted', output: 'Invocation never occurred' });
  const before = f.r();
  for (const field of ['workflowRunId', 'teamTaskId', 'childSessionId']) {
    assert.throws(() => f.link(attempt.id, { [field]: `late-${field}`, coordinationError: 'Must not bypass identity guard' }), code('STAGE_BLOCKED'));
  }
  assert.deepEqual(f.r(), before);
  f.link(attempt.id, { coordinationError: 'TEAM_CLEANUP_FAILED: retained coordination fact' });
  assert.equal(f.r().attempts.at(-1).status, 'interrupted');
  assert.equal(f.r().attempts.at(-1).childSessionId, null);
});

test('original parent alone can link after leader transfer, including replay of its exact intent', t => {
  const f = setup(t), task = f.task(), attempt = f.reserve(task.id);
  const request = f.request('_link_delegation', { attemptId: attempt.id, workflowRunId: 'original-run' });
  const receipt = f.engine.execute(request, runtime);
  f.run('transfer_leader', { newSessionId: 'new-leader', reason: 'User transferred planning' }, user);
  for (const actor of [leader, { kind: 'runtime', sessionId: 'new-leader' }, { kind: 'runtime', sessionId: 'stranger' }]) {
    assert.throws(() => f.link(attempt.id, { childSessionId: 'forged-child' }, actor), code('FORBIDDEN'));
  }
  assert.deepEqual(f.engine.execute(request, runtime), receipt);
  f.link(attempt.id, { teamTaskId: 'original-team', childSessionId: 'original-child' });
  assert.equal(f.r().attempts[0].parentSessionId, 'leader');
  assert.equal(f.r().attempts[0].childSessionId, 'original-child');
  assert.equal(f.r().leaderSessionId, 'new-leader');
  assert.throws(() => f.engine.execute({ ...request, data: { ...request.data, workflowRunId: 'different-run' } }, runtime), code('IDEMPOTENCY_CONFLICT'));
});

test('SQLite reopen preserves null reservations, link receipts and exactly one event per committed intent', t => {
  const directory = resolve(mkdtempSync(join(tmpdir(), 'keystone-delegation-')));
  const filename = join(directory, 'keystone.sqlite');
  let store = new SqliteStore(filename);
  t.after(() => {
    store.close();
    assert.ok(directory.startsWith(`${resolve(tmpdir())}/keystone-delegation-`));
    rmSync(directory, { recursive: true, force: true });
  });
  const f = setup(t, store), task = f.task(), attempt = f.reserve(task.id);
  store.close(); store = new SqliteStore(filename);
  const engine = new KeystoneEngine(store);
  assert.equal(store.get(f.requirementId).attempts[0].childSessionId, null);
  const request = { action: '_link_delegation', requirementId: f.requirementId, expectedRevision: store.get(f.requirementId).revision,
    requestId: 'persisted-link-intent', data: { attemptId: attempt.id, workflowRunId: 'persisted-run', childSessionId: 'persisted-child' } };
  const receipt = engine.execute(request, runtime), count = store.events(f.requirementId).total;
  assert.throws(() => engine.execute({ ...request, requestId: 'stale-link', data: { attemptId: attempt.id, teamTaskId: 'stale-team' } }, runtime), code('STALE_REVISION'));
  store.close(); store = new SqliteStore(filename);
  const reopened = new KeystoneEngine(store);
  assert.deepEqual(reopened.execute(request, runtime), receipt);
  assert.equal(store.events(f.requirementId).total, count);
  assert.equal(store.history(f.requirementId).total, count);
  const persisted = reopened.query({ view: 'attempt', requirementId: f.requirementId, attemptId: attempt.id }).result.attempt;
  assert.equal(persisted.childSessionId, 'persisted-child');
  assert.equal(persisted.workflowRunId, 'persisted-run');
  assert.equal(persisted.teamTaskId, undefined);
  reopened.execute({ action: '_link_delegation', requirementId: f.requirementId, expectedRevision: store.get(f.requirementId).revision,
    requestId: 'persisted-team-intent', data: { attemptId: attempt.id, teamTaskId: 'persisted-team', coordinationError: 'TEAM_TASK_CHANGED: existing error' } }, runtime);
  const terminalRequest = { action: '_settle_attempt', requirementId: f.requirementId, expectedRevision: store.get(f.requirementId).revision,
    requestId: 'persisted-terminal-before-team-finish', data: { attemptId: attempt.id, stopReason: 'completed', output: 'Confirmed result' } };
  const terminalReceipt = reopened.execute(terminalRequest, runtime);
  const expectedError = `TEAM_TASK_CHANGED: existing error\n${teamFinalizationNotice(terminalReceipt.result.entity)}`;
  store.close(); store = new SqliteStore(filename);
  const recovered = new KeystoneEngine(store), countAfterTerminal = store.events(f.requirementId).total;
  const pending = store.get(f.requirementId).attempts[0];
  assert.equal(pending.status, 'completed');
  assert.equal(pending.coordinationError, expectedError);
  assert.equal(store.get(f.requirementId).tasks[0].status, 'submitted');
  assert.equal(store.events(f.requirementId, { limit: 100 }).events.at(-1).payload.after.coordinationError, expectedError);
  assert.deepEqual(recovered.execute(terminalRequest, runtime), terminalReceipt);
  assert.equal(store.events(f.requirementId).total, countAfterTerminal);
});

test('delivered and archived projects retain original-parent terminal diagnostics without reopening identity or acceptance', t => {
  const f = setup(t), task = f.task(), attempt = f.reserve(task.id);
  f.link(attempt.id, { workflowRunId: 'closed-run', teamTaskId: 'closed-team', childSessionId: 'closed-child' });
  f.run('_settle_attempt', { attemptId: attempt.id, stopReason: 'aborted', output: 'Confirmed no execution' });
  f.run('cancel_task', { taskId: task.id, reason: 'No task result required' }, leader);
  const finish = (stageKey, extraVerificationIds = []) => {
    const stage = f.r().stages.find(stage => stage.stageKey === stageKey);
    if (stage.status === 'pending') f.run('start_stage', { stageId: stage.id }, leader);
    const artifact = f.run('register_artifact', { stageId: stage.id, kind: stage.requiredArtifacts[0],
      title: 'Stage result', uri: `keystone:test-${stageKey}` }, leader).result.entity;
    const verificationIds = stage.checks.map(check => f.run('record_verification', { targetType: 'stage', targetId: stage.id,
      targetVersion: f.r().stages.find(current => current.id === stage.id).contentVersion,
      check, result: 'passed', basis: 'tool_run', evidence: 'Test setup gate evidence' }, leader).result.entity.id);
    f.run('report_stage', { stageId: stage.id, summary: 'Stage complete', results: 'Reviewable result',
      artifactIds: [artifact.id], verificationIds: [...verificationIds, ...extraVerificationIds], risks: [], nextSteps: 'Next activity' }, leader);
    f.run('advance_stage', { stageId: stage.id }, leader);
    return artifact.id;
  };
  finish('scope');
  f.run('skip_stage', { stageId: f.r().stages.find(stage => stage.stageKey === 'design').id, reason: 'No separate design in this fixture' }, leader);
  const overall = f.run('record_verification', { targetType: 'requirement', targetId: f.requirementId,
    targetVersion: f.r().version, check: 'Requirement works', result: 'passed', basis: 'tool_run', evidence: 'Test setup gate evidence' }, leader).result.entity;
  const artifactId = finish('delivery', [overall.id]);
  f.run('deliver_requirement', { summary: 'Document result delivered', artifactIds: [artifactId], verificationIds: [overall.id] }, leader);
  f.run('transfer_leader', { newSessionId: 'new-leader', reason: 'Transferred after delivery' }, user);
  for (const archived of [false, true]) {
    if (archived) f.run('set_archived', { archived: true, reason: 'Retain finished project' }, { kind: 'agent', sessionId: 'new-leader' });
    const before = f.r();
    f.link(attempt.id, { coordinationError: `TEAM_FINISH_FAILED: archived=${archived}` });
    const after = f.r();
    assert.equal(after.status, 'delivered');
    assert.deepEqual(after.archive, before.archive);
    assert.deepEqual(after.tasks, before.tasks);
    assert.deepEqual(after.stages, before.stages);
    assert.deepEqual(after.verifications, before.verifications);
    assert.throws(() => f.link(attempt.id, { coordinationError: 'Forged parent' }, { kind: 'runtime', sessionId: 'new-leader' }), code('FORBIDDEN'));
    for (const field of ['workflowRunId', 'teamTaskId', 'childSessionId']) {
      assert.throws(() => f.link(attempt.id, { [field]: before.attempts[0][field], coordinationError: 'Mixed shape rejected' }), code(archived ? 'ARCHIVED' : 'STAGE_BLOCKED'));
    }
  }
});

test('Team finalization notice is a pure exact line identifying the attempt, task and original parent', () => {
  const attempt = Object.freeze({ id: 'attempt-one', teamTaskId: 'team-one', parentSessionId: 'original-parent' });
  assert.equal(teamFinalizationNotice(attempt), 'TEAM_TASK_FINALIZATION_PENDING: Team task="team-one"; attempt="attempt-one"; parent="original-parent"。当前负责人请协调用户回原 parent 检查 Team task 的 owner 和人工变更，再确认完成或清理；冷恢复不自动 CAS。');
  assert.equal(teamFinalizationNotice({ ...attempt, teamTaskId: 'task\nwith-newline' }).split('\n').length, 1);
});

for (const [stopReason, status, taskStatus, priorError] of [
  ['completed', 'completed', 'submitted', undefined],
  ['failed', 'failed', 'planned', 'TEAM_TASK_PERSISTENCE_UNCONFIRMED: original flush failed'],
  ['cancelled', 'interrupted', 'planned', 'TEAM_TASK_CHANGED: manual owner\nTEAM_TASK_FINALIZATION_PENDING: unrelated earlier diagnostic'],
]) test(`first ${stopReason} settlement atomically saves Team finalization responsibility and preserves prior errors`, t => {
  const f = setup(t), task = f.task(), attempt = f.reserve(task.id);
  f.link(attempt.id, { workflowRunId: 'original-run', teamTaskId: 'original-team', childSessionId: 'original-child',
    ...(priorError ? { coordinationError: priorError } : {}) });
  f.run('transfer_leader', { newSessionId: 'new-leader', reason: 'Preserve original execution owner' }, user);
  const request = f.request('_settle_attempt', { attemptId: attempt.id, stopReason, output: 'Confirmed terminal result' });
  const receipt = f.engine.execute(request, runtime);
  const expectedNotice = teamFinalizationNotice({ ...attempt, teamTaskId: 'original-team' });
  const expectedError = priorError ? `${priorError}\n${expectedNotice}` : expectedNotice;
  assert.equal(receipt.result.entity.status, status);
  assert.equal(receipt.result.entity.coordinationError, expectedError);
  const persisted = f.r();
  assert.equal(persisted.attempts[0].coordinationError, expectedError);
  assert.equal(persisted.tasks[0].status, taskStatus);
  assert.equal(persisted.tasks[0].review, null);
  assert.equal(persisted.leaderSessionId, 'new-leader');
  assert.deepEqual(persisted.verifications, []);
  const event = f.store.events(f.requirementId, { limit: 100 }).events.at(-1);
  assert.equal(event.type, 'attempt.settled');
  assert.equal(event.revision, receipt.revision);
  assert.equal(event.payload.after.status, status);
  assert.equal(event.payload.after.coordinationError, expectedError);
  assert.equal(event.payload.before.coordinationError, priorError);
  assert.deepEqual(event.actor, runtime);
  const count = f.store.events(f.requirementId).total;
  assert.deepEqual(f.engine.execute(request, runtime), receipt);
  assert.equal(f.store.events(f.requirementId).total, count);
  assert.throws(() => f.link(attempt.id, { coordinationError: '' }, { kind: 'runtime', sessionId: 'new-leader' }), code('FORBIDDEN'));
  assert.throws(() => f.link(attempt.id, { teamTaskId: 'different-team' }), code('STAGE_BLOCKED'));
});

test('unknown, unlinked and historical terminal attempts do not gain Team finalization responsibility', t => {
  const f = setup(t), task = f.task(true), attempt = f.reserve(task.id);
  const priorError = 'TEAM_TASK_CHANGED: keep original diagnostic';
  f.link(attempt.id, { teamTaskId: 'linked-team', coordinationError: priorError });
  f.run('_settle_attempt', { attemptId: attempt.id, stopReason: 'unknown', output: 'Candidate output' });
  assert.equal(f.r().attempts[0].coordinationError, priorError);
  assert.equal(f.r().attempts[0].endedAt, null);
  const terminalRequest = f.request('_settle_attempt', { attemptId: attempt.id, stopReason: 'completed', output: 'Confirmed output' });
  const terminalReceipt = f.engine.execute(terminalRequest, runtime);
  const terminal = f.r().attempts[0];
  const notice = teamFinalizationNotice(terminal);
  assert.equal(terminal.coordinationError, `${priorError}\n${notice}`);
  // The live adapter can acknowledge this exact pending line after a confirmed Team finish.
  f.link(attempt.id, { coordinationError: priorError });
  assert.deepEqual(f.engine.execute(terminalRequest, runtime), terminalReceipt);
  assert.equal(f.r().attempts[0].coordinationError, priorError);
  const replay = f.request('_settle_attempt', { attemptId: attempt.id, stopReason: 'completed', output: 'Confirmed output' });
  f.engine.execute(replay, runtime);
  f.run('_settle_attempt', { attemptId: attempt.id, stopReason: 'failed', output: 'Different late result' });
  assert.equal(f.r().attempts[0].coordinationError, priorError);
  assert.equal(f.r().attempts[0].lateResults.length, 1);
  const unlinked = f.reserve(f.task(true).id);
  f.run('_settle_attempt', { attemptId: unlinked.id, stopReason: 'failed', output: 'No Team association' });
  assert.equal(f.r().attempts[1].coordinationError, undefined);
  // A genuine old row may already be terminal without the new marker. Reading and late facts do not migrate it.
  const historical = f.r();
  delete historical.attempts[0].coordinationError;
  f.store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(historical), f.requirementId);
  assert.equal(f.engine.query({ view: 'attempt', requirementId: f.requirementId, attemptId: attempt.id }).result.attempt.coordinationError, undefined);
  f.run('_settle_attempt', { attemptId: attempt.id, stopReason: 'completed', output: 'Another historical late result' });
  assert.equal(f.r().attempts[0].coordinationError, undefined);
});

for (const [stopReason, manualChange] of [
  ['completed', 'none'], ['failed', 'edit'], ['cancelled', 'reassign'], ['completed', 'reopen'], ['failed', 'delete'],
]) test(`cold ${stopReason} preserves Team ${manualChange} state and records a visible original-parent responsibility`, async t => {
  const f = await fixture(t, { team: true, nativeShape: 'current' });
  const { task } = await f.readyTask();
  const r = await f.read();
  const entry = (await f.service.entryFor(f.leader)).entry;
  const reserved = entry.engine.execute({ action: '_reserve_attempt', requirementId: r.id, expectedRevision: r.revision,
    requestId: 'cold-team-reservation', data: { taskId: task.id, parentSessionId: f.leader.id,
      executionMode: 'workflow', projectRoot: f.root, provider: 'spawn', cwd: f.root, baseline: {}, runtimeEpoch: 'previous-host:1' } }, runtime);
  const record = { entry, requirementId: r.id, attempt: reserved.result.entity, controller: new AbortController() };
  const rt = f.service.runtime;
  await rt.delegation.prepareTeam(record, f.leader);
  const activation = await f.ctx.subagents.startActivation({ provider: 'spawn', parent: f.leader, cwd: f.root,
    prompt: [{ type: 'text', text: 'Previously frozen expert input' }], signal: record.controller.signal, delivery: 'caller' });
  rt.linkDelegation(record, { childSessionId: activation.childId, workflowRunId: 'previous-workflow' });
  await rt.delegation.assign(record);
  const teamTask = f.teamTasks.get(record.attempt.teamTaskId);
  if (manualChange !== 'none') {
    teamTask.revision++;
    if (manualChange === 'edit') teamTask.description += '\nHuman-edited responsibility';
    else if (manualChange === 'reassign') teamTask.ownerId = 'human-selected-owner';
    else if (manualChange === 'reopen') { teamTask.status = 'pending'; delete teamTask.ownerId; }
    else teamTask.status = 'deleted';
  }
  const teamBefore = structuredClone(teamTask), callsBefore = f.teamCalls.length;
  assert.equal(rt.records.has(record.attempt.id), false);
  if (stopReason !== 'cancelled') {
    f.controls[0].finish({ stopReason: stopReason === 'completed' ? 'completed' : 'error', output: [{ type: 'text', text: 'Observed cold result' }] });
    await activation.dispose();
  }
  const response = await f.run(stopReason === 'cancelled' ? 'cancel' : 'reconcile', { attemptId: record.attempt.id });
  assert.equal(response.ok, true, JSON.stringify(response));
  const after = await f.read(), settled = after.attempts[0];
  assert.equal(settled.status, stopReason === 'completed' ? 'completed' : stopReason === 'cancelled' ? 'interrupted' : 'failed');
  assert.equal(settled.coordinationError, teamFinalizationNotice(settled));
  assert.equal(after.tasks[0].status, stopReason === 'completed' ? 'submitted' : 'planned');
  assert.equal(after.tasks[0].review, null);
  assert.deepEqual(f.teamTasks.get(teamTask.id), teamBefore);
  assert.equal(f.teamCalls.length, callsBefore);
  assert.equal((await f.run('reconcile', { attemptId: record.attempt.id })).ok, true);
  assert.equal(f.teamCalls.length, callsBefore);
  assert.equal((await f.read()).attempts[0].coordinationError, settled.coordinationError);
});

test('legacy attempts without executionMode keep their native child and accept Team diagnostics without migration', t => {
  const f = setup(t), task = f.task(), attempt = f.reserve(task.id, { executionMode: 'spawn', childSessionId: 'legacy-child' });
  // A persisted pre-extension aggregate has no executionMode. Exercise that actual row through the normal transaction path.
  const legacy = f.r(); delete legacy.attempts[0].executionMode;
  f.store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(legacy), f.requirementId);
  const linked = f.link(attempt.id, { teamTaskId: 'legacy-team', coordinationError: 'TEAM_CAS_CONFLICT: retained diagnostic' }).result.entity;
  assert.equal(linked.executionMode, undefined);
  assert.equal(linked.childSessionId, 'legacy-child');
  assert.equal(linked.teamTaskId, 'legacy-team');
  assert.throws(() => f.link(attempt.id, { childSessionId: 'new-child' }), code('INVALID_INPUT'));
  f.run('_settle_attempt', { attemptId: attempt.id, stopReason: 'completed', output: 'Existing spawn result' });
  assert.equal(f.r().tasks[0].status, 'submitted');
});
