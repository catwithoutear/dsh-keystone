import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { fixture, scopeData } from './host-fixtures.js';
import { registerTools, serializeReadinessText, serializeUiActionEnvelope, clipBytes } from '../src/tools.js';

const query = (f, scope = {}, source = 'agent', agent = f.leader, metadata = {}) => f.service.handle(agent,
  { view: 'readiness', requirementId: f.requirementId, ...scope }, source, metadata);
const action = (result, name) => result.result.items.flatMap(row => row.actions).find(a => a.action === name);
const snapshot = f => Object.fromEntries(['requirements', 'requests', 'history', 'events'].map(table => [table,
  f.service.store.db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all()]));
function inject(f, change) {
  const r = f.service.store.get(f.requirementId); change(r);
  f.service.store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(r), r.id);
  return f.service.store.get(r.id);
}
const mutation = (r, name, data) => ({ type: 'mutate', action: name, requirementId: r.id,
  expectedRevision: r.revision, requestId: randomUUID(), data });

test('Service scopes every source through the same binding gate, including real user commands and stale responsibility', async t => {
  const f = await fixture(t); const { task, stories } = await f.readyTask();
  await f.run('dispatch', { taskId: task.id }); const child = f.controls[0].child;
  const childQuery = await query(f, { taskId: task.id }, 'agent', child);
  assert.equal(childQuery.ok, true, JSON.stringify(childQuery));
  assert.equal(childQuery.result.audience.boundTaskId, task.id);
  assert.equal(action(childQuery, 'submit_task').actorAllowed, true);
  assert.equal(action(childQuery, 'dispatch').actorAllowed, false);
  assert.equal(action(childQuery, 'review_task').authorityReason.code, 'FORBIDDEN');
  const ownArtifact = await f.raw(mutation(await f.read(), 'register_artifact', { stageId: task.stageId, taskId: task.id,
    title: 'Own result', kind: 'document', uri: 'inline:child' }), 'agent', child);
  assert.equal(ownArtifact.ok, true, JSON.stringify(ownArtifact));
  const own = await f.raw(mutation(await f.read(), 'submit_task', { taskId: task.id, summary: 'Own submission',
    artifactIds: [ownArtifact.result.entity.id], attemptId: childQuery.result.items[0].actions.find(a => a.action === 'cancel').seed.attemptId }), 'agent', child);
  assert.equal(own.ok, true, JSON.stringify(own));
  const foreign = await f.raw({ view: 'readiness', requirementId: 'another-requirement', taskId: task.id }, 'agent', child);
  assert.equal(foreign.error.code, 'FORBIDDEN');
  const otherTask = (await f.mutate('add_task', { ...scopeData('Another responsibility'), stageId: task.stageId,
    inputs: 'Separate', outputs: 'Separate result', assignee: 'another' })).result.entity;
  const cross = await query(f, { taskId: otherTask.id }, 'agent', child);
  assert.equal(action(cross, 'submit_task').authorityReason.reasonKey, 'readiness.child_task');
  const denied = await f.raw(mutation(await f.read(), 'submit_task', { taskId: otherTask.id, summary: 'Other result', artifactIds: [] }), 'agent', child);
  assert.equal(denied.error.code, action(cross, 'submit_task').authorityReason.code);
});

test('bound child real-user checkpoint and requirement operations stay forbidden; other targets and old bindings agree with writes', async t => {
  const f = await fixture(t); const { task } = await f.readyTask(); await f.run('dispatch', { taskId: task.id });
  const child = f.controls[0].child;
  const scope = (await f.read()).stages.find(s => s.stageKey === 'scope');
  const r = inject(f, r => {
    const stage = r.stages.find(s => s.id === scope.id), report = r.reports.find(report => report.id === stage.reportId);
    stage.status = 'waiting_confirmation';
    r.checkpoints.push({ id: 'pending-scope', stageId: stage.id, reportId: report.id, reportVersion: report.version,
      contentVersion: stage.contentVersion, evidenceVersion: stage.evidenceVersion, decision: 'pending' });
  });
  for (const source of ['agent', 'user']) {
    const value = await query(f, { stageId: scope.id }, source, child, { commandId: 'real-command' });
    assert.equal(value.ok, true, JSON.stringify(value));
    const checkpoint = action(value, 'checkpoint_decide');
    assert.equal(checkpoint.actorAllowed, false); assert.equal(checkpoint.userCommandAvailable, false);
    assert.equal(checkpoint.authorityReason.code, source === 'agent' ? 'USER_ONLY' : 'FORBIDDEN');
    const cp = r.checkpoints[0];
    const actual = await f.service.handle(child, mutation(r, 'checkpoint_decide', { checkpointId: cp.id, reportId: cp.reportId,
      reportVersion: cp.reportVersion, decision: 'deferred', reason: 'Real user still cannot cross child binding' }), source, { commandId: 'real-command' });
    assert.equal(actual.error.code, checkpoint.authorityReason.code);
    const whole = await query(f, {}, source, child, { commandId: 'real-command' });
    assert.equal(action(whole, 'deliver_requirement').actorAllowed, false);
    assert.equal(action(whole, 'deliver_requirement').authorityReason.code, 'FORBIDDEN');
  }
  const rootAgent = await query(f, { stageId: scope.id });
  assert.equal(action(rootAgent, 'checkpoint_decide').actorAllowed, false);
  assert.equal(action(rootAgent, 'checkpoint_decide').userCommandAvailable, true);
  const noCommand = await query(f, { stageId: scope.id }, 'user');
  assert.equal(action(noCommand, 'checkpoint_decide').authorityReason.reasonKey, 'readiness.user_command_required');
  const command = await f.service.command({ agent: f.leader, commandId: 'actual-read-command', signal: new AbortController().signal,
    rawInput: JSON.stringify({ view: 'readiness', requirementId: f.requirementId, stageId: scope.id }) });
  const user = JSON.parse(command.text);
  assert.equal(action(user, 'checkpoint_decide').actorAllowed, true);
  assert.equal(action(user, 'checkpoint_decide').business, 'needs_input');
  assert.deepEqual(action(user, 'checkpoint_decide').seed, { checkpointId: 'pending-scope' });
  const binding = f.service.children.get(child.id);
  const saved = binding.attemptId; binding.attemptId = 'superseded-binding';
  const stale = await query(f, { taskId: task.id }, 'user', child, { commandId: 'real-command' });
  assert.equal(action(stale, 'submit_task').authorityReason.reasonKey, 'readiness.child_binding_stale');
  const submit = await f.raw(mutation(await f.read(), 'submit_task', { taskId: task.id, summary: 'Outdated', artifactIds: [] }), 'user', child);
  assert.equal(submit.error.code, 'FORBIDDEN');
  binding.attemptId = saved;
  const other = (await f.read()).stories.find(s => s.id !== task.storyId);
  const cross = await query(f, { storyId: other.id, taskId: task.id }, 'user', child);
  assert.equal(cross.error.code, 'INVALID_INPUT');
});

test('runtime scalar snapshots distinguish managed, cold and unconfirmed cancellation at the same revision', async t => {
  const f = await fixture(t); const { task } = await f.readyTask(); const dispatched = await f.run('dispatch', { taskId: task.id });
  const attemptId = dispatched.result.entity.id;
  const record = f.service.runtime.records.get(attemptId);
  const replacement = { id: 'new-leader', status: 'idle', session: { header: { id: 'new-leader', cwd: f.root }, cwd: f.root } };
  f.agents.set(replacement.id, replacement);
  await f.mutate('transfer_leader', { newSessionId: replacement.id, reason: 'Explicit fixture user transfer' }, 'user');
  const revision = (await f.read()).revision;
  const managed = await query(f, { taskId: task.id }, 'agent', replacement);
  assert.equal(action(managed, 'cancel').actorAllowed, true);
  const scalars = f.service.runtime.readRunFacts([attemptId]);
  assert.deepEqual(Object.keys(scalars), ['nativeAvailable', 'managedCancelByAttempt']);
  assert.equal(scalars.managedCancelByAttempt[attemptId], true);
  f.service.runtime.records.delete(attemptId);
  try {
    const cold = await query(f, { taskId: task.id }, 'agent', replacement);
    assert.equal(cold.revision, revision);
    assert.equal(action(cold, 'cancel').authorityReason.reasonKey, 'readiness.cancel_not_parent_or_managed');
    const actual = await f.raw({ type: 'run', action: 'cancel', requirementId: f.requirementId, expectedRevision: revision,
      requestId: randomUUID(), data: { attemptId } }, 'agent', replacement);
    assert.equal(actual.error.code, action(cold, 'cancel').authorityReason.code);
    const user = await query(f, { taskId: task.id }, 'user', replacement, { commandId: 'user-stop' });
    assert.equal(action(user, 'cancel').actorAllowed, true);
    const oldParent = await query(f, { taskId: task.id });
    assert.equal(action(oldParent, 'cancel').authorityReason.code, 'NOT_LEADER');
    const readFacts = f.service.runtime.readRunFacts;
    f.service.runtime.readRunFacts = ids => ({ nativeAvailable: true,
      managedCancelByAttempt: Object.fromEntries(ids.map(id => [id, 'unknown'])) });
    try {
      const unknown = await query(f, { taskId: task.id }, 'agent', replacement);
      assert.equal(unknown.revision, revision);
      assert.equal(action(unknown, 'cancel').authorityReason.code, 'RUNTIME_UNCONFIRMED');
      assert.equal(action(unknown, 'cancel').actorAllowed, false);
    } finally { f.service.runtime.readRunFacts = readFacts; }
  } finally { f.service.runtime.records.set(attemptId, record); }
  const stillManaged = await query(f, { taskId: task.id }, 'agent', replacement);
  assert.equal(stillManaged.revision, revision); assert.equal(action(stillManaged, 'cancel').actorAllowed, true);
  const accepted = await f.raw({ type: 'run', action: 'cancel', requirementId: f.requirementId, expectedRevision: revision,
    requestId: randomUUID(), data: { attemptId } }, 'agent', replacement);
  assert.equal(accepted.ok, true, JSON.stringify(accepted));
  assert.equal(accepted.result.entity.status, 'cancelling');
});

test('runtime readRunFacts returns unknown for unavailable observations and no records or handles', async t => {
  const f = await fixture(t); await f.create();
  const runtime = f.service.runtime;
  runtime.records.set('probe', { privateHandle: 'must not escape' });
  const facts = runtime.readRunFacts(['probe', 'absent']);
  assert.deepEqual({ ...facts.managedCancelByAttempt }, { probe: true, absent: false });
  const available = runtime.available, has = runtime.records.has;
  runtime.available = () => { throw new Error('Cannot observe'); };
  runtime.records.has = () => { throw new Error('Cannot observe'); };
  try { assert.deepEqual({ ...runtime.readRunFacts(['probe']).managedCancelByAttempt }, { probe: 'unknown' });
    assert.equal(runtime.readRunFacts([]).nativeAvailable, 'unknown'); }
  finally { runtime.available = available; runtime.records.has = has; runtime.records.delete('probe'); }
});

test('initialized reads use one post-entry aggregate snapshot and perform no business or native write', async t => {
  const f = await fixture(t); const { task } = await f.readyTask();
  const service = f.service, before = snapshot(f), forbidden = [];
  const originals = [];
  const ban = (object, names) => { for (const name of names) { originals.push([object, name, object[name]]);
    object[name] = () => { forbidden.push(name); throw new Error(`Forbidden read effect: ${name}`); }; } };
  ban(service, ['mutate', 'response']); ban(service.engine, ['execute', 'replay', 'acceptRun']); ban(service.store, ['transact']);
  ban(service.runtime, ['dispatch', 'cancel', 'reconcile', 'internal', 'executionLocation', 'verifyChild', 'coldSnapshot']);
  ban(f.ctx.subagents, ['startActivation', 'interrupt', 'drainChildren']);
  let prepared = false, reads = 0, samples = 0;
  const entryFor = service.entryFor, get = service.store.get, readRunFacts = service.runtime.readRunFacts;
  service.entryFor = async (...args) => { const value = await entryFor.apply(service, args); prepared = true; return value; };
  service.store.get = function (...args) { if (prepared) reads++; return get.apply(this, args); };
  service.runtime.readRunFacts = function (ids) { samples++; assert.deepEqual(ids, []); return readRunFacts.call(this, ids); };
  try {
    const result = await query(f, { taskId: task.id });
    assert.equal(result.ok, true, JSON.stringify(result));
    assert.equal(reads, 1); assert.equal(samples, 1); assert.deepEqual(forbidden, []);
  } finally {
    service.entryFor = entryFor; service.store.get = get; service.runtime.readRunFacts = readRunFacts;
    for (const [object, name, original] of originals.reverse()) object[name] = original;
  }
  assert.deepEqual(snapshot(f), before);
});

test('archive maintenance concurrent with a read is separately attributable to the runtime event', async t => {
  const f = await fixture(t); await f.create();
  const r = inject(f, r => { r.status = 'delivered'; r.archive = { archivedAt: '2000-01-01T00:00:00.000Z', archivedBy: 'leader', reason: 'Fixture archive', purgedAt: null }; });
  f.service.config.archive = { cleanup: true, retentionDays: 1 };
  let entered, release;
  const started = new Promise(resolve => { entered = resolve; }), gate = new Promise(resolve => { release = resolve; });
  const purge = f.service.storage.purgeOutputs;
  f.service.storage.purgeOutputs = async function (...args) { entered(); await gate; return purge.apply(this, args); };
  const before = snapshot(f), sweep = f.service.sweepArchive();
  try {
    await started;
    const read = await query(f);
    assert.equal(read.ok, true, JSON.stringify(read)); assert.equal(read.revision, r.revision);
    assert.deepEqual(snapshot(f), before);
  } finally { release(); await sweep; f.service.storage.purgeOutputs = purge; }
  const after = f.service.store.get(f.requirementId);
  assert.equal(after.revision, r.revision + 1); assert.ok(after.archive.purgedAt);
  const events = f.service.store.events(r.id, { limit: 100 }).events;
  assert.equal(events.at(-1).payload.action, '_purge_archive');
  assert.deepEqual(events.at(-1).actor, { kind: 'runtime', sessionId: 'keystone-archive' });
  assert.equal(snapshot(f).requests.length, before.requests.length + 1);
});

test('service bounds display/ref copies and actual Tool render preserves rows, IDs, actions and pagination', async t => {
  const f = await fixture(t); const { task } = await f.readyTask();
  inject(f, r => {
    r.tasks[0].title = '\"\\界😀'.repeat(200);
    for (let i = 0; i < 90; i++) r.attempts.push({ id: `probe-attempt-${i}`, taskId: task.id,
      status: 'unknown', childSessionId: null, parentSessionId: 'leader' });
  });
  // A genuinely oversized complete task row must fail, rather than lose stop actions.
  const oversized = await query(f, { taskId: task.id });
  assert.equal(oversized.ok, false); assert.equal(oversized.error.code, 'INPUT_TOO_LARGE');
  inject(f, r => { r.attempts = []; });
  const definitions = [];
  registerTools({ tools: { register(definition) { definitions.push(definition); return () => {}; } } }, f.service);
  const tool = definitions.find(definition => definition.name === 'keystone_query');
  assert.ok(tool.parameters.properties.view.enum.includes('readiness'));
  const result = await tool.execute({ view: 'readiness', requirementId: f.requirementId, stageId: '', taskId: task.id },
    { agent: f.leader, signal: new AbortController().signal });
  assert.equal(result.ok, true, JSON.stringify(result));
  const text = tool.output.render({}, result)[0].text;
  assert.equal(text, serializeReadinessText(result));
  assert.deepEqual(JSON.parse(text).result, result.result);
  assert.ok(Buffer.byteLength(text) <= 128 * 1024);
  assert.ok(Buffer.byteLength(serializeUiActionEnvelope(result)) <= 128 * 1024);
  assert.ok(Buffer.byteLength(result.result.items[0].title) <= 256);
  assert.ok(!result.result.items[0].title.endsWith('\uD83D'));
  assert.equal(clipBytes('😀'.repeat(10), 7), '😀');
  const metadata = { storage: { extremelyLongOuter: '\"\\界😀'.repeat(30000) } };
  assert.throws(() => f.service.boundReadinessResponse(result.result, metadata), { code: 'INPUT_TOO_LARGE' });
});

test('large reason refs carry their original total and precise detail entry after display truncation', async t => {
  const f = await fixture(t); const { task } = await f.readyTask();
  const artifact = (await f.mutate('register_artifact', { taskId: task.id, stageId: task.stageId, kind: 'document', title: 'Result', uri: 'inline:x' })).result.entity;
  await f.mutate('submit_task', { taskId: task.id, summary: 'Submit', artifactIds: [artifact.id] });
  await f.mutate('review_task', { taskId: task.id, decision: 'accepted', summary: 'Review', checks: [{ criterion: task.acceptance[0], result: 'passed', evidence: 'Fixture' }] });
  inject(f, r => { for (let i = 0; i < 100; i++) r.issues.push({ id: `issue-${i}`, taskId: task.id,
    title: '\"\\中文😀'.repeat(90), status: 'open', severity: 'blocking' }); });
  const value = await query(f, { taskId: task.id });
  assert.equal(value.ok, true, JSON.stringify(value));
  const reason = value.result.items[0].facts.acceptanceReason;
  assert.equal(reason.code, 'STAGE_BLOCKED'); assert.equal(reason.reasonKey, 'readiness.blocking_issues');
  assert.equal(reason.total, 101); assert.equal(reason.refs.length, 20); assert.equal(reason.truncated, true);
  assert.deepEqual(reason.detailQuery, { view: 'readiness', requirementId: f.requirementId, taskId: task.id });
  assert.equal(reason.refs[0].id, task.id);
  assert.ok(reason.refs.every(ref => ref.title == null || Buffer.byteLength(ref.title) <= 256));
});
