import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fixture, scopeData } from './host-fixtures.js';
import { KeystoneError } from '../src/errors.js';
import { getContract, getRunContract, LIMITS, validateQuery } from '../src/contracts.js';

const query = (f, scope = {}) => f.raw({ view: 'readiness', requirementId: f.requirementId, ...scope });
const action = (row, name) => row.actions.find(a => a.action === name);
const rows = f => Object.fromEntries(['requirements', 'requests', 'history', 'events'].map(table => [table,
  f.service.store.db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all()]));
async function unchangedRead(f, scope) {
  const before = rows(f), aggregate = f.service.store.get(f.requirementId);
  const result = await query(f, scope);
  const after = f.service.store.get(f.requirementId);
  assert.deepEqual(rows(f), before);
  assert.equal(JSON.stringify(after), JSON.stringify(aggregate));
  assert.equal(after.revision, aggregate.revision);
  return result;
}
function inject(f, change) {
  const r = f.service.store.get(f.requirementId);
  change(r);
  f.service.store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(r), r.id);
  return f.service.store.get(r.id);
}
async function accepted(f, task) {
  const artifact = (await f.mutate('register_artifact', { taskId: task.id, stageId: task.stageId,
    kind: 'document', title: 'Result', uri: 'inline:result', content: 'Result' })).result.entity;
  await f.mutate('submit_task', { taskId: task.id, summary: 'Submit', artifactIds: [artifact.id] });
  await f.mutate('review_task', { taskId: task.id, decision: 'accepted', summary: 'Review',
    checks: [...task.acceptance, ...task.qualityChecks].map(criterion => ({ criterion, result: 'passed', evidence: 'Fixture review' })) });
  return artifact;
}

test('readiness contract rejects forged authority, replay inputs and incompatible scope without changing old insight', async t => {
  for (const field of ['actor', 'commandId', 'data', 'action', 'parts', 'artifactId', 'kind']) {
    assert.throws(() => validateQuery({ view: 'readiness', requirementId: 'r', [field]: field === 'parts' ? ['status'] : 'fake' }), { code: 'INVALID_INPUT' });
  }
  assert.throws(() => validateQuery({ view: 'readiness', requirementId: 'r', stageId: 's', taskId: 't' }), { code: 'INVALID_INPUT' });
  assert.throws(() => validateQuery({ view: 'readiness' }), { code: 'INVALID_INPUT' });
  assert.throws(() => validateQuery({ view: 'insight', requirementId: 'r', stageId: 's' }), { code: 'INVALID_INPUT' });
  const f = await fixture(t); const { task, stories, stage } = await f.readyTask();
  for (const [scope, code] of [[{ taskId: 'missing' }, 'NOT_FOUND'], [{ storyId: stories[1].id, taskId: task.id }, 'INVALID_INPUT'],
    [{ storyId: stories[1].id, stageId: stage.id }, 'INVALID_INPUT']]) assert.equal((await query(f, scope)).error.code, code);
  const a = await query(f, { taskId: task.id });
  assert.equal(a.result.view, 'readiness'); assert.equal(a.result.items.length, 1);
  assert.equal(a.result.items[0].targetId, task.id);
  const overview = await query(f); const expected = ['requirement', ...stories.map(() => 'story'), 'stage', 'stage', 'stage'];
  assert.deepEqual(overview.result.items.map(row => row.targetType), expected);
  const page = await query(f, { storyId: stories[0].id, limit: 1 });
  assert.equal(page.result.total, 4); assert.equal(page.result.items[0].facts.totalNonCancelled, 1);
  assert.equal(page.result.nextOffset, 1);
  const old = await f.raw({ view: 'insight', requirementId: f.requirementId });
  assert.deepEqual(Object.keys(old.result).sort(), ['coverage', 'generatedAt', 'graph', 'requirementId', 'requirementRevision', 'schemaVersion', 'status', 'summary', 'timeline']);
  const partial = await f.raw({ view: 'insight', requirementId: f.requirementId, parts: ['status'] });
  assert.equal(partial.result.graph, undefined); assert.ok(partial.result.status);
});

test('current acceptance uses the entire Story task set and keeps historical lifecycle separate', async t => {
  const f = await fixture(t); const { task, stories } = await f.readyTask();
  const scope = { storyId: stories[0].id, limit: 1 };
  const count = async () => (await query(f, scope)).result.items[0].facts;
  assert.deepEqual(await count(), { totalNonCancelled: 1, acceptedCurrent: 0 });
  const artifact = await accepted(f, task);
  assert.deepEqual(await count(), { totalNonCancelled: 1, acceptedCurrent: 1 });
  const baseline = f.service.store.get(f.requirementId);
  for (const change of [
    r => { r.tasks[0].submittedInputVersion.taskVersion--; },
    r => { r.criteria.find(c => c.ownerId === task.id).revision++; },
    r => { r.artifacts.push({ ...r.artifacts.find(a => a.id === artifact.id), id: 'superseding-result', supersedes: artifact.id }); },
    r => { r.tasks[0].needsReassessment = true; },
    r => { r.attempts.push({ id: 'active-null-child', taskId: task.id, status: 'unknown', childSessionId: null, parentSessionId: 'leader' }); r.tasks[0].attemptIds.push('active-null-child'); },
    r => { r.issues.push({ id: 'blocking', status: 'open', severity: 'blocking', taskId: task.id, title: 'Must fix' }); },
  ]) {
    f.service.store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(baseline), baseline.id);
    const injected = inject(f, change); assert.equal(injected.tasks[0].status, 'accepted');
    assert.equal((await count()).acceptedCurrent, 0);
    assert.equal(f.service.store.get(f.requirementId).tasks[0].status, 'accepted');
  }
  f.service.store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(baseline), baseline.id);
  inject(f, r => r.issues.push({ id: 'advisory', status: 'open', severity: 'advisory', taskId: task.id, title: 'Later' }));
  assert.equal((await count()).acceptedCurrent, 1);
  inject(f, r => { r.tasks[0].status = 'cancelled'; });
  assert.deepEqual(await count(), { totalNonCancelled: 0, acceptedCurrent: 0 });
  const empty = await query(f, { storyId: stories[1].id });
  assert.deepEqual(empty.result.items[0].facts, { totalNonCancelled: 0, acceptedCurrent: 0 });
});

test('candidate prefixes preserve the exact first refusal and stop before unknown review/selection branches', async t => {
  const f = await fixture(t); const { task, stage } = await f.readyTask();
  const before = await query(f, { taskId: task.id });
  for (const name of ['acknowledge_task', 'review_task']) {
    const candidate = action(before.result.items[0], name);
    const r = await f.read();
    const data = name === 'acknowledge_task' ? { taskId: task.id, reason: 'Reassess' }
      : { taskId: task.id, decision: 'accepted', summary: 'Review', checks: [] };
    const refused = await f.raw({ type: 'mutate', action: name, data, requirementId: r.id, expectedRevision: r.revision, requestId: randomUUID() });
    assert.equal(candidate.businessReason.code, refused.error.code);
    assert.deepEqual(candidate.businessReason.params, refused.error.details);
  }
  const result = (await f.mutate('register_artifact', { taskId: task.id, stageId: stage.id, kind: 'document', title: 'Result', uri: 'inline:x' })).result.entity;
  await f.mutate('submit_task', { taskId: task.id, summary: 'Submit', artifactIds: [result.id] });
  await f.mutate('record_issue', { taskId: task.id, title: 'Blocking', detail: 'Explicit issue', severity: 'blocking', owner: 'leader' });
  const read = await query(f, { taskId: task.id }); const review = action(read.result.items[0], 'review_task');
  assert.equal(review.business, 'needs_input'); assert.equal(review.businessReason, null);
  assert.deepEqual(review.seed, { taskId: task.id });
  assert.deepEqual(review.requiredFields, getContract('review_task').schema.required.filter(key => key !== 'taskId'));
  assert.deepEqual(action(read.result.items[0], 'dispatch').requiredFields, getRunContract('dispatch').schema.required.filter(key => key !== 'taskId'));
  const changed = await f.mutate('review_task', { taskId: task.id, decision: 'changes_requested', summary: 'Return for changes', checks: [] });
  assert.equal(changed.result.entity.status, 'planned');
  assert.equal(changed.result.requirement.issues[0].status, 'open');
});

for (const decision of ['pending', 'deferred']) for (const status of ['active', 'waiting_confirmation']) {
  test(`readiness advance retains matching ${decision} checkpoint from ${status} without writing`, async t => {
    const f = await fixture(t); await f.create({ policy: { mode: 'every_stage', checkpoints: [] } });
    const s = (await f.read()).stages.find(s => s.stageKey === 'scope');
    await f.mutate('start_stage', { stageId: s.id }); const checkpoint = (await f.report(s.id)).result.entity;
    inject(f, r => { r.stages.find(stage => stage.id === s.id).status = status; r.checkpoints[0].decision = decision; });
    const saved = rows(f); const read = await query(f, { stageId: s.id });
    assert.equal(read.ok, true, JSON.stringify(read));
    assert.equal(action(read.result.items[0], 'advance_stage').business, 'eligible');
    assert.equal(action(read.result.items[0], 'checkpoint_decide').business, status === 'active' ? 'blocked' : 'needs_input');
    assert.equal(read.result.items[0].facts.matchingCheckpointId, checkpoint.id);
    assert.deepEqual(rows(f), saved);
    const actual = await f.mutate('advance_stage', { stageId: s.id });
    assert.equal(actual.result.entity.id, checkpoint.id); assert.equal(actual.result.requirement.checkpoints.length, 1);
  });
}

test('required-reference faults survive SQLite reads and never become business blocked; ordinary stale data stays blocked', async t => {
  const f = await fixture(t); const { task, stage, stories } = await f.readyTask();
  await accepted(f, task);
  const base = f.service.store.get(f.requirementId);
  const faults = [
    ['task stage', r => { r.tasks[0].stageId = 'missing-stage'; }, 'NOT_FOUND', 'missing-stage'],
    ['task dependency', r => { r.relations.push({ id: 'fault-dep', kind: 'depends_on', fromType: 'task', fromId: task.id, toType: 'task', toId: 'missing-task', status: 'active', revision: 1 }); }, 'NOT_FOUND', 'missing-task'],
    ['Story dependency', r => { r.relations.push({ id: 'fault-story', kind: 'depends_on', fromType: 'story', fromId: stories[0].id, toType: 'story', toId: 'missing-story', status: 'active', revision: 1 }); }, 'NOT_FOUND', 'missing-story'],
    ['artifact attempt', r => { r.artifacts.find(a => a.taskId === task.id).attemptId = 'missing-attempt'; }, 'NOT_FOUND', 'missing-attempt'],
    ['current report', r => { r.stages.find(s => s.id === stage.id).reportId = 'missing-report'; }, 'NOT_FOUND', 'missing-report'],
    ['pending checkpoint', r => { r.checkpoints.push({ id: 'bad-checkpoint', stageId: stage.id, reportId: 'checkpoint-report', decision: 'pending' }); }, 'NOT_FOUND', 'checkpoint-report'],
    ['criterion', r => { r.verifications.find(v => v.targetId === task.id).criterionId = 'missing-criterion'; }, 'NOT_FOUND', 'missing-criterion'],
    ['Issue target', r => { r.issues.push({ id: 'fault-issue', storyId: stories[0].id, taskId: 'issue-task', status: 'open', severity: 'blocking' }); }, 'NOT_FOUND', 'issue-task'],
    ['workspace', r => { r.stories[0].workspaceId = 'missing-workspace'; }, 'NOT_FOUND', 'missing-workspace'],
    ['template', r => { r.stages.find(s => s.id === stage.id).stageKey = 'missing-definition'; }, 'STORAGE_CORRUPT', null],
    ['required template instance', r => { r.stages = r.stages.filter(s => s.stageKey !== 'design'); }, 'STORAGE_CORRUPT', null],
    ['required version metadata', r => { r.stages.find(s => s.id === stage.id).contentVersion = 0; }, 'STORAGE_CORRUPT', null],
  ];
  for (const [name, change, code, id] of faults) {
    f.service.store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(base), base.id);
    inject(f, change); const saved = rows(f);
    const result = await query(f, { taskId: task.id });
    assert.equal(result.ok, false, name); assert.equal(result.error.code, code, name);
    if (id) assert.equal(result.error.details.id, id, name);
    assert.deepEqual(rows(f), saved, name);
  }
  f.service.store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(base), base.id);
  inject(f, r => { r.tasks[0].submittedInputVersion.taskVersion--; });
  const stale = await query(f, { taskId: task.id });
  assert.equal(stale.ok, true); assert.equal(stale.result.items[0].facts.acceptanceReason.code, 'DEPENDENCY_UNMET');
  f.service.store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(base), base.id);
  const noReport = await query(f, { stageId: stage.id });
  assert.equal(noReport.ok, true); assert.equal(action(noReport.result.items[0], 'advance_stage').businessReason.code, 'STALE_REPORT');
  inject(f, r => { r.reports.push({ id: 'optional-history', stageId: 'deleted-historical-stage', artifactIds: ['deleted-historical-artifact'], verificationIds: [] }); });
  assert.equal((await query(f, { taskId: task.id })).ok, true);
});

test('shared stage readiness rejects a missing required Story prerequisite instance before business evaluation', async t => {
  const f = await fixture(t);
  const stage = (stageKey, scope, dependsOn = [], requiredArtifacts = []) => ({ stageKey, scope, title: stageKey,
    dependsOn, requiredArtifacts, checks: [], optional: false, requiresStoriesCompleted: false });
  await f.create({ template: { id: 'shared-prerequisite', version: '1', title: 'Shared prerequisite', stages: [
    stage('scope', 'requirement', [], ['scope-brief']), stage('work', 'story', ['scope']),
    stage('gate', 'requirement', ['work'], ['delivery-record']),
  ] } });
  const one = (await f.mutate('add_story', scopeData('one'))).result.entity;
  const two = (await f.mutate('add_story', scopeData('two'))).result.entity;
  let r = await f.read(); const scope = r.stages.find(s => s.stageKey === 'scope');
  await f.mutate('start_stage', { stageId: scope.id }); await f.report(scope.id);
  r = await f.read(); const work = r.stages.find(s => s.storyId === one.id && s.stageKey === 'work');
  await f.mutate('start_stage', { stageId: work.id }); await f.report(work.id);
  r = await f.read(); const gate = r.stages.find(s => s.stageKey === 'gate');
  const missing = r.stages.find(s => s.storyId === two.id && s.stageKey === 'work');
  const read = async scope => {
    const before = rows(f), aggregate = JSON.stringify(f.service.store.get(f.requirementId));
    const result = await query(f, scope);
    assert.deepEqual(rows(f), before);
    assert.equal(JSON.stringify(f.service.store.get(f.requirementId)), aggregate);
    return result;
  };
  const pending = await read({ stageId: gate.id });
  assert.equal(pending.ok, true, JSON.stringify(pending));
  const start = action(pending.result.items[0], 'start_stage');
  assert.equal(start.business, 'blocked'); assert.equal(start.businessReason.code, 'DEPENDENCY_UNMET');
  assert.equal(start.businessReason.params.prerequisiteStageId, missing.id);
  // Test setup above and this explicit SQLite fault injection write; only reads below are asserted unchanged.
  const damaged = inject(f, r => { r.stages = r.stages.filter(s => s.id !== missing.id); });
  assert.ok(damaged.stages.some(s => s.id === work.id));
  assert.ok(!damaged.stages.some(s => s.id === missing.id));
  const narrow = await read({ stageId: gate.id });
  assert.equal(narrow.ok, false, JSON.stringify(narrow));
  assert.equal(narrow.error.code, 'STORAGE_CORRUPT');
  assert.deepEqual(narrow.error.details, { storyId: two.id, stageKey: 'work', referencePath: `stage:${gate.id}.dependsOn` });
  const broad = await read({ storyId: two.id });
  assert.equal(broad.ok, false); assert.equal(broad.error.code, 'STORAGE_CORRUPT');
});

test('shared prerequisites preserve satisfied, narrow task and excluded Story reference boundaries', async t => {
  const f = await fixture(t);
  await f.create({ template: { id: 'shared-boundaries', version: '1', title: 'Shared boundaries', stages: [
    { stageKey: 'scope', scope: 'requirement', title: 'scope', requiredArtifacts: ['scope-brief'] },
    { stageKey: 'work', scope: 'story', title: 'work', dependsOn: ['scope'] },
    { stageKey: 'history', scope: 'story', title: 'history', dependsOn: ['scope'] },
    { stageKey: 'gate', scope: 'requirement', title: 'gate', dependsOn: ['work'], requiredArtifacts: ['delivery-record'], requiresStoriesCompleted: false },
  ] } });
  const one = (await f.mutate('add_story', scopeData('one'))).result.entity;
  const two = (await f.mutate('add_story', scopeData('two'))).result.entity;
  const optional = (await f.mutate('add_story', scopeData('optional', { required: false }))).result.entity;
  const cancelled = (await f.mutate('add_story', scopeData('cancelled'))).result.entity;
  let r = await f.read(); const scope = r.stages.find(s => s.stageKey === 'scope');
  await f.mutate('start_stage', { stageId: scope.id }); await f.report(scope.id);
  for (const story of [one, two]) {
    r = await f.read(); const work = r.stages.find(s => s.storyId === story.id && s.stageKey === 'work');
    await f.mutate('start_stage', { stageId: work.id }); await f.report(work.id);
  }
  r = await f.read(); const gate = r.stages.find(s => s.stageKey === 'gate');
  const workOne = r.stages.find(s => s.storyId === one.id && s.stageKey === 'work');
  const workTwo = r.stages.find(s => s.storyId === two.id && s.stageKey === 'work');
  const gateTask = (await f.mutate('add_task', { ...scopeData('Gate task'), stageId: gate.id,
    inputs: 'Shared prerequisites', outputs: 'Gate result', assignee: 'gate', readOnly: true })).result.entity;
  // Controlled setup writes exclude Stories and damage only references outside the gate's required closure.
  inject(f, r => {
    r.stories.find(s => s.id === cancelled.id).status = 'cancelled';
    r.stages = r.stages.filter(s => ![optional.id, cancelled.id].includes(s.storyId));
    r.stages.find(s => s.storyId === two.id && s.stageKey === 'history').reportId = 'unrelated-history-report';
    r.reports.push({ id: 'unrelated-history', stageId: 'deleted-history-stage', artifactIds: ['deleted-history-artifact'], verificationIds: [] });
  });
  const read = async scope => {
    const before = rows(f), aggregate = JSON.stringify(f.service.store.get(f.requirementId));
    const result = await query(f, scope);
    assert.deepEqual(rows(f), before);
    assert.equal(JSON.stringify(f.service.store.get(f.requirementId)), aggregate);
    return result;
  };
  const satisfied = await read({ stageId: gate.id });
  assert.equal(satisfied.ok, true, JSON.stringify(satisfied));
  assert.equal(action(satisfied.result.items[0], 'start_stage').business, 'eligible');
  assert.equal((await read({ taskId: gateTask.id })).ok, true);
  const base = f.service.store.get(f.requirementId);
  inject(f, r => { r.stages.find(s => s.id === workTwo.id).reportId = 'required-work-report'; });
  const requiredReport = await read({ stageId: gate.id });
  assert.equal(requiredReport.ok, false); assert.equal(requiredReport.error.code, 'NOT_FOUND');
  assert.equal(requiredReport.error.details.id, 'required-work-report');
  assert.equal(requiredReport.error.details.referencePath, `stage:${workTwo.id}.reportId`);
  f.service.store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(base), base.id);
  inject(f, r => { r.stages = r.stages.filter(s => s.id !== workTwo.id); });
  const missing = await read({ taskId: gateTask.id });
  assert.equal(missing.ok, false); assert.equal(missing.error.code, 'STORAGE_CORRUPT');
  assert.deepEqual(missing.error.details, { storyId: two.id, stageKey: 'work', referencePath: `stage:${gate.id}.dependsOn` });
  assert.equal((await read({ stageId: workOne.id })).ok, true);
  f.service.store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(base), base.id);
  inject(f, r => { r.stages = r.stages.filter(s => ![workOne.id, workTwo.id].includes(s.id)); });
  for (const scope of [{ stageId: gate.id }, { taskId: gateTask.id }]) {
    const allMissing = await read(scope);
    assert.equal(allMissing.ok, false); assert.equal(allMissing.error.code, 'STORAGE_CORRUPT');
    assert.deepEqual(allMissing.error.details, { storyId: one.id, stageKey: 'work', referencePath: `stage:${gate.id}.dependsOn` });
  }
  f.service.store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(base), base.id);
  // Completed-Story policy intentionally needs the wider closure; keep its existing strict behavior.
  inject(f, r => { r.stages.find(s => s.id === gate.id).requiresStoriesCompleted = true; });
  const full = await read({ stageId: gate.id });
  assert.equal(full.ok, false); assert.equal(full.error.code, 'NOT_FOUND');
  assert.equal(full.error.details.id, 'unrelated-history-report');
});

for (const excluded of ['no Stories', 'all cancelled', 'all nonrequired']) {
  test(`shared prerequisite fallback retains the shared ancestor with ${excluded}`, async t => {
    const f = await fixture(t);
    await f.create({ template: { id: 'shared-fallback', version: '1', title: 'Shared fallback', stages: [
      { stageKey: 'scope', scope: 'requirement', title: 'scope', requiredArtifacts: ['scope-brief'] },
      { stageKey: 'work', scope: 'story', title: 'work', dependsOn: ['scope'] },
      { stageKey: 'gate', scope: 'requirement', title: 'gate', dependsOn: ['work'], requiredArtifacts: ['delivery-record'], requiresStoriesCompleted: false },
    ] } });
    if (excluded !== 'no Stories') {
      await f.mutate('add_story', scopeData('excluded', { required: excluded !== 'all nonrequired' }));
      // Explicit fixture writes remove excluded instances; subsequent queries must still see the shared ancestor.
      inject(f, r => {
        if (excluded === 'all cancelled') r.stories[0].status = 'cancelled';
        r.stages = r.stages.filter(s => s.storyId === null);
      });
    }
    const r = await f.read(), gate = r.stages.find(s => s.stageKey === 'gate'), scope = r.stages.find(s => s.stageKey === 'scope');
    const read = async () => {
      const before = rows(f), aggregate = JSON.stringify(f.service.store.get(f.requirementId));
      const result = await query(f, { stageId: gate.id });
      assert.deepEqual(rows(f), before);
      assert.equal(JSON.stringify(f.service.store.get(f.requirementId)), aggregate);
      assert.equal(result.ok, true, JSON.stringify(result));
      return action(result.result.items[0], 'start_stage');
    };
    const pending = await read();
    assert.equal(pending.business, 'blocked'); assert.equal(pending.businessReason.code, 'DEPENDENCY_UNMET');
    assert.equal(pending.businessReason.params.prerequisiteStageId, scope.id);
    await f.mutate('start_stage', { stageId: scope.id }); await f.report(scope.id);
    assert.equal((await read()).business, 'eligible');
  });
}

test('empty Story fallback rejects a missing shared ancestor in a narrow stage read', async t => {
  const f = await fixture(t);
  await f.create({ template: { id: 'empty-ancestor-fault', version: '1', title: 'Empty ancestor fault', stages: [
    { stageKey: 'scope', scope: 'requirement', title: 'scope', requiredArtifacts: ['scope-brief'] },
    { stageKey: 'work', scope: 'story', title: 'work', dependsOn: ['scope'] },
    { stageKey: 'gate', scope: 'requirement', title: 'gate', dependsOn: ['work'], requiredArtifacts: ['delivery-record'], requiresStoriesCompleted: false },
  ] } });
  const r = f.service.store.get(f.requirementId), gate = r.stages.find(s => s.stageKey === 'gate'), scope = r.stages.find(s => s.stageKey === 'scope');
  const read = () => unchangedRead(f, { stageId: gate.id });
  const pending = await read();
  assert.equal(pending.ok, true, JSON.stringify(pending));
  assert.equal(action(pending.result.items[0], 'start_stage').businessReason.code, 'DEPENDENCY_UNMET');
  assert.equal(action(pending.result.items[0], 'start_stage').businessReason.params.prerequisiteStageId, scope.id);
  // Initialization and this explicit fault injection write only to the self-cleaning fixture.
  const damaged = inject(f, r => { r.stages = r.stages.filter(s => s.id !== scope.id); });
  assert.equal(damaged.stories.length, 0); assert.equal(damaged.stages.some(s => s.id === scope.id), false);
  const result = await read();
  assert.equal(result.ok, false, JSON.stringify(result));
  assert.equal(result.error.code, 'STORAGE_CORRUPT');
  assert.deepEqual(result.error.details, { storyId: null, stageKey: 'scope', referencePath: `stage:${gate.id}.dependsOn` });
});

for (const excluded of ['no Stories', 'all cancelled', 'all nonrequired']) {
  test(`empty Story fallback checks multilevel and shared ancestor branches with ${excluded}`, async t => {
    const f = await fixture(t);
    await f.create({ template: { id: 'multilevel-fallback', version: '1', title: 'Multilevel fallback', stages: [
      { stageKey: 'base', scope: 'requirement', title: 'base', requiredArtifacts: ['scope-brief'] },
      { stageKey: 'support', scope: 'requirement', title: 'support', requiredArtifacts: ['document'] },
      { stageKey: 'review', scope: 'requirement', title: 'review', dependsOn: ['base'], requiredArtifacts: ['design'] },
      { stageKey: 'draft', scope: 'story', title: 'draft', dependsOn: ['review'] },
      { stageKey: 'build', scope: 'story', title: 'build', dependsOn: ['draft', 'support'] },
      { stageKey: 'inspect', scope: 'story', title: 'inspect', dependsOn: ['review', 'support'] },
      { stageKey: 'unrelated', scope: 'requirement', title: 'unrelated', optional: true, requiredArtifacts: ['document'] },
      { stageKey: 'gate', scope: 'requirement', title: 'gate', dependsOn: ['build', 'inspect'], requiredArtifacts: ['delivery-record'], requiresStoriesCompleted: false },
    ] } });
    if (excluded !== 'no Stories') await f.mutate('add_story', scopeData('excluded', { required: excluded !== 'all nonrequired' }));
    // Explicit setup excludes cancelled/nonrequired instances and corrupts optional history outside this closure.
    const initial = inject(f, r => {
      if (excluded === 'all cancelled') r.stories[0].status = 'cancelled';
      r.stages = r.stages.filter(s => s.storyId === null);
      r.stages.find(s => s.stageKey === 'unrelated').reportId = 'unrelated-history-report';
      r.reports.push({ id: 'optional-history', stageId: 'deleted-stage', artifactIds: ['deleted-artifact'], verificationIds: [] });
    });
    assert.equal(initial.stories.filter(s => s.required && s.status !== 'cancelled').length, 0);
    const gate = initial.stages.find(s => s.stageKey === 'gate'), review = initial.stages.find(s => s.stageKey === 'review');
    const gateTask = (await f.mutate('add_task', { ...scopeData('Gate fallback task'), stageId: gate.id,
      inputs: 'Shared ancestor chain', outputs: 'Gate result', assignee: 'gate', readOnly: true })).result.entity;
    const scopes = [{ stageId: gate.id }, { taskId: gateTask.id }];
    const pending = await unchangedRead(f, scopes[0]);
    assert.equal(pending.ok, true, JSON.stringify(pending));
    assert.equal(action(pending.result.items[0], 'start_stage').business, 'blocked');
    assert.equal(action(pending.result.items[0], 'start_stage').businessReason.code, 'DEPENDENCY_UNMET');
    assert.equal(action(pending.result.items[0], 'start_stage').businessReason.params.prerequisiteStageId, review.id);
    assert.equal((await unchangedRead(f, scopes[1])).ok, true);
    const base = f.service.store.get(f.requirementId);
    for (const [missingKey, ownerId] of [['review', gate.id], ['support', gate.id], ['base', review.id]]) {
      f.service.store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(base), base.id);
      const damaged = inject(f, r => { r.stages = r.stages.filter(s => s.stageKey !== missingKey); });
      assert.equal(damaged.stages.some(s => s.stageKey === missingKey), false);
      for (const scope of scopes) {
        const result = await unchangedRead(f, scope);
        assert.equal(result.ok, false, JSON.stringify(result)); assert.equal(result.error.code, 'STORAGE_CORRUPT');
        assert.deepEqual(result.error.details, { storyId: null, stageKey: missingKey, referencePath: `stage:${ownerId}.dependsOn` });
      }
    }
    f.service.store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(base), base.id);
    for (const key of ['base', 'review', 'support']) {
      const stage = base.stages.find(s => s.stageKey === key);
      await f.mutate('start_stage', { stageId: stage.id }); await f.report(stage.id);
    }
    const satisfied = await unchangedRead(f, scopes[0]);
    assert.equal(satisfied.ok, true, JSON.stringify(satisfied));
    assert.equal(action(satisfied.result.items[0], 'start_stage').business, 'eligible');
    await f.mutate('start_stage', { stageId: gate.id });
    const task = await unchangedRead(f, scopes[1]);
    assert.equal(task.ok, true, JSON.stringify(task));
    assert.equal(action(task.result.items[0], 'dispatch').business, 'needs_host_check');
  });
}

test('empty Story fallback with no shared ancestors remains eligible', async t => {
  const f = await fixture(t);
  await f.create({ template: { id: 'empty-leaf-fallback', version: '1', title: 'Empty leaf fallback', stages: [
    { stageKey: 'work', scope: 'story', title: 'work' },
    { stageKey: 'gate', scope: 'requirement', title: 'gate', dependsOn: ['work'], requiredArtifacts: ['delivery-record'], requiresStoriesCompleted: false },
  ] } });
  const gate = f.service.store.get(f.requirementId).stages[0];
  const result = await unchangedRead(f, { stageId: gate.id });
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.equal(action(result.result.items[0], 'start_stage').business, 'eligible');
});

test('shared fallback ancestor report references fail in narrow stage and task reads', async t => {
  const f = await fixture(t);
  await f.create({ template: { id: 'ancestor-report-fault', version: '1', title: 'Ancestor report fault', stages: [
    { stageKey: 'prepare', scope: 'requirement', title: 'prepare', requiredArtifacts: ['scope-brief'] },
    { stageKey: 'build', scope: 'story', title: 'build', dependsOn: ['prepare'] },
    { stageKey: 'gate', scope: 'requirement', title: 'gate', dependsOn: ['build'], requiredArtifacts: ['delivery-record'], requiresStoriesCompleted: false },
  ] } });
  const r = f.service.store.get(f.requirementId), prepare = r.stages.find(s => s.stageKey === 'prepare'), gate = r.stages.find(s => s.stageKey === 'gate');
  const gateTask = (await f.mutate('add_task', { ...scopeData('Gate report control'), stageId: gate.id,
    inputs: 'Shared ancestor', outputs: 'Gate result', assignee: 'gate', readOnly: true })).result.entity;
  await f.mutate('start_stage', { stageId: prepare.id }); await f.report(prepare.id);
  const base = f.service.store.get(f.requirementId), reportId = base.stages.find(s => s.id === prepare.id).reportId;
  const scopes = [{ stageId: gate.id }, { taskId: gateTask.id }];
  for (const scope of scopes) assert.equal((await unchangedRead(f, scope)).ok, true);
  // Restore/inject operations are fixture setup writes; unchangedRead brackets only the product queries.
  for (const [change, id, path] of [
    [r => { r.stages.find(s => s.id === prepare.id).reportId = 'missing-ancestor-report'; }, 'missing-ancestor-report', `stage:${prepare.id}.reportId`],
    [r => { r.reports.find(p => p.id === reportId).artifactIds = ['missing-ancestor-artifact']; }, 'missing-ancestor-artifact', `report:${reportId}.artifactIds`],
    [r => { r.reports.find(p => p.id === reportId).verificationIds = ['missing-ancestor-verification']; }, 'missing-ancestor-verification', `report:${reportId}.verificationIds`],
  ]) {
    f.service.store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(base), base.id);
    inject(f, change);
    for (const scope of scopes) {
      const result = await unchangedRead(f, scope);
      assert.equal(result.ok, false, JSON.stringify(result)); assert.equal(result.error.code, 'NOT_FOUND');
      assert.equal(result.error.details.id, id); assert.equal(result.error.details.referencePath, path);
    }
  }
});

test('unexpected errors and untagged KeystoneError are failures, never successful blocked projections', async t => {
  const f = await fixture(t); const { stage } = await f.readyTask();
  const original = f.service.engine.assertStageExit;
  t.after(() => { f.service.engine.assertStageExit = original; });
  for (const error of [new KeystoneError('CHECK_FAILED', 'Unexpected unclassified branch', { id: 'diagnostic' }), new Error('Unexpected defect')]) {
    f.service.engine.assertStageExit = () => { throw error; };
    const result = await query(f, { stageId: stage.id });
    assert.equal(result.ok, false);
    assert.equal(result.error.code, error.code ?? 'INFRASTRUCTURE_ERROR');
  }
});

test('a deeper dependency failure is strict in readiness while the old Boolean write behavior remains intact', async t => {
  const f = await fixture(t); const { task } = await f.readyTask(); await accepted(f, task);
  const next = (await f.mutate('add_task', { ...scopeData('Dependent task'), stageId: task.stageId,
    inputs: 'Accepted upstream', outputs: 'Result', assignee: 'next', dependencies: [task.id] })).result.entity;
  const artifact = (await f.mutate('register_artifact', { taskId: next.id, stageId: next.stageId, kind: 'document', title: 'Next', uri: 'inline:next' })).result.entity;
  await f.mutate('submit_task', { taskId: next.id, summary: 'Submit dependent', artifactIds: [artifact.id] });
  const actual = inject(f, r => { r.tasks.find(t => t.id === task.id).stageId = 'missing-upstream-stage'; });
  assert.equal(actual.tasks.find(t => t.id === task.id).stageId, 'missing-upstream-stage');
  const before = rows(f);
  const read = await query(f, { taskId: next.id });
  assert.equal(read.error.code, 'NOT_FOUND'); assert.equal(read.error.details.id, 'missing-upstream-stage');
  const write = await f.raw({ type: 'mutate', action: 'review_task', requirementId: actual.id, expectedRevision: actual.revision,
    requestId: randomUUID(), data: { taskId: next.id, decision: 'changes_requested', summary: 'Old behavior', checks: [] } });
  assert.equal(write.error.code, 'STAGE_BLOCKED');
  assert.deepEqual(rows(f), before);
});

test('required report/checkpoint/integration references fail, unrelated historical objects stay outside the narrow closure', async t => {
  const f = await fixture(t); const { task, stories } = await f.readyTask();
  const base = f.service.store.get(f.requirementId);
  inject(f, r => {
    r.stages.find(s => s.storyId === stories[1].id).reportId = 'unrelated-old-report';
    r.verifications.push({ id: 'unrelated-history', targetType: 'task', targetId: 'removed-historical-task', targetVersion: 1, criterionId: 'removed-history' });
  });
  assert.equal((await query(f, { taskId: task.id })).ok, true);
  f.service.store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(base), base.id);
  inject(f, r => r.integrations.push({ id: 'current-integration', storyId: task.storyId, storyVersion: 1,
    status: 'queued', version: 1, verificationIds: ['missing-integration-verification'] }));
  const integration = await query(f, { storyId: task.storyId });
  assert.equal(integration.error.code, 'NOT_FOUND'); assert.equal(integration.error.details.id, 'missing-integration-verification');
  f.service.store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(base), base.id);
  inject(f, r => {
    const report = r.reports[0];
    r.stages.find(s => s.id === task.stageId).reportId = report.id;
  });
  assert.equal((await query(f, { taskId: task.id })).error.code, 'STORAGE_CORRUPT');
});

test('requiredFields follow changed source contracts without a readiness-owned required-field table', async t => {
  const f = await fixture(t); const { task } = await f.readyTask();
  const contractsUrl = new URL('../src/contracts.js', import.meta.url), engineUrl = new URL('../src/engine.js', import.meta.url);
  const absoluteImports = (source, base) => source.replace(/from '(\.\.?\/[^']+)'/g, (_, relative) => `from '${new URL(relative, base).href}'`);
  let contracts = await readFile(contractsUrl, 'utf8');
  assert.equal(contracts.split('return structuredClone(definitions[action]);').length, 2);
  contracts = contracts.replace('return structuredClone(definitions[action]);', `const value = structuredClone(definitions[action]);
    if (action === 'submit_task') { value.schema.properties.addedInput = { type: 'string' }; value.schema.required.push('addedInput'); }
    return value;`);
  contracts = contracts.replace('return { action, schema: structuredClone(schema) };', `const value = { action, schema: structuredClone(schema) };
    if (action === 'dispatch') { value.schema.properties.addedRunInput = { type: 'string' }; value.schema.required.push('addedRunInput'); }
    return value;`);
  const dataUrl = 'data:text/javascript;base64,' + Buffer.from(absoluteImports(contracts, contractsUrl)).toString('base64');
  const source = absoluteImports(await readFile(engineUrl, 'utf8'), engineUrl).replace(contractsUrl.href, dataUrl);
  const { KeystoneEngine } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  const engine = new KeystoneEngine(f.service.store);
  const model = engine.readiness(f.service.store.get(f.requirementId), { view: 'readiness', requirementId: f.requirementId, taskId: task.id },
    { actor: { kind: 'agent', sessionId: f.leader.id }, runFacts: { nativeAvailable: true } });
  assert.deepEqual(action(model.items[0], 'submit_task').requiredFields, ['summary', 'artifactIds', 'addedInput']);
  assert.deepEqual(action(model.items[0], 'dispatch').requiredFields, ['addedRunInput']);
  assert.equal(action(model.items[0], 'dispatch').business, 'needs_input');
});

test('V09 near-16MiB aggregate, 100 rows and deep diamond dependencies retain complete counts and zero business writes', async t => {
  const f = await fixture(t); const { task, stories } = await f.readyTask(); await accepted(f, task);
  const r = inject(f, r => {
    const taskBase = r.tasks[0], resultBase = r.artifacts.find(a => a.taskId === task.id);
    const criterionBase = r.criteria.find(c => c.ownerId === task.id), verificationBase = r.verifications.find(v => v.targetId === task.id);
    r.tasks = []; r.artifacts = r.artifacts.filter(a => !a.taskId); r.criteria = r.criteria.filter(c => c.ownerId !== task.id);
    r.verifications = r.verifications.filter(v => v.targetId !== task.id);
    for (let i = 0; i < 110; i++) {
      const id = `scale-task-${String(i).padStart(3, '0')}`, artifactId = `scale-artifact-${i}`, criterionId = `scale-criterion-${i}`;
      const dependencies = i ? [i - 1, ...(i > 1 ? [i - 2] : [])] : [];
      const input = { ...structuredClone(taskBase.submittedInputVersion), dependencyVersions: dependencies.map(d => ({ taskId: `scale-task-${String(d).padStart(3, '0')}`, version: 1, artifactIds: [`scale-artifact-${d}`] })) };
      r.tasks.push({ ...structuredClone(taskBase), id, title: id, artifactIds: [artifactId], submittedArtifactIds: [artifactId], submittedInputVersion: input });
      r.artifacts.push({ ...structuredClone(resultBase), id: artifactId, taskId: id });
      r.criteria.push({ ...criterionBase, id: criterionId, ownerId: id });
      r.verifications.push({ ...verificationBase, id: `scale-verification-${i}`, targetId: id, criterionId });
      for (const d of dependencies) r.relations.push({ id: `scale-dep-${i}-${d}`, status: 'active', revision: 1, kind: 'depends_on', fromType: 'task', fromId: id, toType: 'task', toId: `scale-task-${String(d).padStart(3, '0')}` });
    }
    r.artifacts.at(-1).content = '界'.repeat(5 * 1024 * 1024);
  });
  const bytes = Buffer.byteLength(JSON.stringify(r));
  assert.ok(bytes > 15 * 1024 * 1024 && bytes < LIMITS.aggregateBytes, String(bytes));
  const before = rows(f), memory = process.memoryUsage().rss, start = performance.now();
  const result = await query(f, { storyId: stories[0].id, limit: 100 });
  const durationMs = performance.now() - start, rssDelta = process.memoryUsage().rss - memory;
  assert.equal(result.ok, true, JSON.stringify(result.error));
  const story = result.result.items.find(row => row.targetType === 'story');
  assert.deepEqual(story.facts, { totalNonCancelled: 110, acceptedCurrent: 110 });
  assert.equal(result.result.total, 113); assert.ok(result.result.items.length > 0 && result.result.items.length <= 100);
  assert.deepEqual(rows(f), before);
  t.diagnostic(JSON.stringify({ aggregateBytes: bytes, dependencyDepth: 110, requestedRows: 100, returnedRows: result.result.items.length, durationMs, rssDelta }));
});
