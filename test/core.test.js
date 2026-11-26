import test from 'node:test';
import assert from 'node:assert/strict';
import { SqliteStore } from '../src/store.js';
import { KeystoneEngine } from '../src/engine.js';
import { KeystoneError } from '../src/errors.js';
import { DEFAULT_TEMPLATE, normalizeTemplate } from '../src/templates.js';
import { normalizeAggregateVerifications } from '../src/criteria.js';
import { registerTools } from '../src/tools.js';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const leader = { kind: 'agent', sessionId: 'leader' };
const runtime = { kind: 'runtime', sessionId: 'leader' };
const user = { kind: 'user', sessionId: 'leader', commandId: 'user-command' };
const code = expected => error => error instanceof KeystoneError && error.code === expected;
const boundary = (title = 'Scope') => ({ title, goal: `${title} observable outcome`, scope: `${title} responsibility`, nonGoals: ['No duplicate scheduler or UI'], acceptance: [`${title} works`], qualityChecks: [] });

let fixtureSerial = 0;
function setup(t, { mode = 'autonomous', checkpoints = [], delivery = { kind: 'documents', target: 'reviewable documents' }, template, store: sharedStore } = {}) {
  const store = sharedStore ?? new SqliteStore(':memory:');
  if (!sharedStore) t.after(() => store.close());
  const engine = new KeystoneEngine(store);
  const prefix = ++fixtureSerial;
  let serial = 0;
  const created = engine.execute({ action: 'create_requirement', requestId: `intent-${prefix}-${++serial}`, data: { ...boundary('Requirement'),
    policy: { mode, checkpoints }, delivery, shared: 'contract version one', ...(template ? { template } : {}) } }, leader);
  const requirementId = created.requirementId;
  const r = () => engine.query({ view: 'requirement', requirementId }).result.requirement;
  const request = (action, data, overrides = {}) => ({ action, requirementId, expectedRevision: r().revision, requestId: `intent-${prefix}-${++serial}`, data, ...overrides });
  const run = (action, data, actor = leader, overrides = {}, facts) => engine.execute(request(action, data, overrides), actor, facts);
  const stage = (key, storyId = null) => r().stages.find(s => s.stageKey === key && s.storyId === storyId);
  const story = title => run('add_story', boundary(title)).result.entity;
  const artifact = (stageId, taskId, kind) => {
    const stage = r().stages.find(s => s.id === stageId);
    return run('register_artifact', { stageId, ...(taskId ? { taskId } : {}),
      kind: kind ?? (taskId ? 'document' : stage.requiredArtifacts[0] ?? 'document'),
      title: 'Discoverable result', uri: 'file:///result.txt', content: 'Verified result' }).result.entity;
  };
  const verify = (targetType, targetId, check, result = 'passed', reason, basis = 'tool_run') => {
    const current = r();
    const targets = { requirement: [current], story: current.stories, task: current.tasks, stage: current.stages, integration: current.integrations };
    const target = targets[targetType].find(value => value.id === targetId);
    return run('record_verification', { targetType, targetId, targetVersion: targetType === 'stage' ? target.contentVersion : target.version,
      check, result, basis, evidence: 'independent executable evidence', ...(reason ? { reason } : {}) }).result.entity;
  };
  const approve = stageId => {
    const current = r(); const s = current.stages.find(s => s.id === stageId);
    if (s.status !== 'waiting_confirmation') return;
    const cp = current.checkpoints.findLast(cp => cp.stageId === stageId && cp.reportId === s.reportId);
    return run('checkpoint_decide', { checkpointId: cp.id, reportId: cp.reportId, reportVersion: cp.reportVersion, decision: 'approved', reason: 'Reviewed this exact report' }, user);
  };
  const stageArtifacts = stageId => {
    const current = r(); const stage = current.stages.find(s => s.id === stageId);
    return current.artifacts.filter(a => a.stageId === stageId && a.iteration === stage.iteration && a.applicable !== false
      && (!a.taskId || current.tasks.find(task => task.id === a.taskId)?.submittedArtifactIds?.includes(a.id))
      && !current.artifacts.some(newer => newer.supersedes === a.id));
  };
  // Test convenience: finish() satisfies the current template contract; negative tests call
  // report_stage/advance_stage directly so the gate itself is exercised.
  const ensureArtifacts = stageId => {
    let current = r(); let stage = current.stages.find(s => s.id === stageId);
    if (!stage.requiredArtifacts.length && stageArtifacts(stageId).length === 0) artifact(stageId, null, 'document');
    for (const kind of stage.requiredArtifacts) {
      if (!stageArtifacts(stageId).some(a => a.kind === kind)) artifact(stageId, null, kind);
      current = r(); stage = current.stages.find(s => s.id === stageId);
    }
  };
  const satisfyChecks = stageId => {
    const ids = [];
    let current = r(); let stage = current.stages.find(s => s.id === stageId);
    for (const check of stage.checks) {
      const passed = current.verifications.some(v => v.targetType === 'stage' && v.targetId === stageId
        && v.targetVersion === stage.contentVersion && v.check === check && v.result === 'passed');
      if (!passed) ids.push(verify('stage', stageId, check).id);
      current = r(); stage = current.stages.find(s => s.id === stageId);
    }
    return ids;
  };
  const report = (stageId, verificationIds = []) => {
    ensureArtifacts(stageId);
    return run('report_stage', { stageId, summary: 'Stage outcome', results: 'Observable results saved',
      artifactIds: stageArtifacts(stageId).map(a => a.id), verificationIds, risks: [], nextSteps: 'Proceed to the next applicable activity' }).result.entity;
  };
  const finish = (key, storyId = null, verificationIds = [], approveNow = true) => {
    const s = stage(key, storyId);
    if (s.status === 'pending') run('start_stage', { stageId: s.id });
    ensureArtifacts(s.id);
    report(s.id, [...verificationIds, ...satisfyChecks(s.id)]);
    const receipt = run('advance_stage', { stageId: s.id });
    if (approveNow) approve(s.id);
    return receipt;
  };
  const shared = () => { finish('scope'); run('skip_stage', { stageId: stage('design').id, reason: 'No separate architecture work applies' }); approve(stage('design').id); };
  const task = (stageId, extras = {}) => run('add_task', { ...boundary('Task'), stageId, inputs: 'Effective shared inputs', outputs: 'Reviewable result', assignee: 'specialist', ...extras }).result.entity;
  const accept = taskId => {
    const current = r().tasks.find(t => t.id === taskId);
    const a = artifact(current.stageId, taskId);
    run('submit_task', { taskId, summary: 'Ready for independent review', artifactIds: [a.id] });
    run('review_task', { taskId, decision: 'accepted', summary: 'Checked current result', checks: [...current.acceptance, ...current.qualityChecks].map(criterion => ({ criterion, result: 'passed', evidence: 'Checked known expected output' })) });
    return r().verifications.filter(v => v.targetType === 'task' && v.targetId === taskId && v.targetVersion === current.version).map(v => v.id);
  };
  const reserve = (taskId, extra = {}, actor = runtime, overrides = {}) => run('_reserve_attempt', { taskId, childSessionId: `child-${prefix}-${++serial}`,
    parentSessionId: actor.sessionId, projectRoot: '/project', provider: 'spawn', cwd: '/project', baseline: {}, ...extra }, actor, overrides).result.entity;
  return { store, engine, requirementId, r, run, request, stage, story, artifact, verify, approve, report, finish, shared, task, accept, reserve };
}

for (const policy of [
  { mode: 'every_stage', checkpoints: [] },
  { mode: 'selected_stages', checkpoints: ['validation', 'delivery'] },
  { mode: 'autonomous', checkpoints: [] },
]) test(`full document delivery honors ${policy.mode}, with execution/acceptance kept separate`, t => {
  const f = setup(t, policy); const story = f.story('Story A'); f.shared();
  const implementation = f.stage('implementation', story.id); f.run('start_stage', { stageId: implementation.id });
  const task = f.task(implementation.id, { qualityChecks: ['quality check'] });
  const a = f.artifact(implementation.id, task.id);
  f.run('submit_task', { taskId: task.id, summary: 'Submitted, not accepted', artifactIds: [a.id] });
  assert.equal(f.r().tasks[0].status, 'submitted');
  f.report(implementation.id);
  assert.throws(() => f.run('advance_stage', { stageId: implementation.id }), code('DEPENDENCY_UNMET'));
  f.run('review_task', { taskId: task.id, decision: 'accepted', summary: 'Criteria checked', checks: [
    { criterion: 'Task works', result: 'passed', evidence: 'Known expected result' },
    { criterion: 'quality check', result: 'not_applicable', evidence: '', reason: 'Document only; no executable runtime' },
  ] });
  const taskVerifications = f.r().verifications.filter(v => v.targetId === task.id).map(v => v.id);
  assert.ok(f.r().verifications.filter(v => v.targetId === task.id).every(v => v.basis === 'review'));
  f.finish('implementation', story.id, taskVerifications);
  const storyCheck = f.verify('story', story.id, story.acceptance[0]);
  f.finish('validation', story.id, [storyCheck.id]);
  f.run('complete_story', { storyId: story.id, summary: 'Story delivery definition met' });
  const overall = f.verify('requirement', f.requirementId, 'Requirement works');
  f.finish('delivery', null, [overall.id]);
  const deliveryArtifact = f.r().artifacts.find(a => a.stageId === f.stage('delivery').id);
  f.run('deliver_requirement', { summary: 'Configured document result delivered', artifactIds: [deliveryArtifact.id], verificationIds: [overall.id] });
  assert.equal(f.r().status, 'delivered');
  assert.equal(f.r().tasks[0].status, 'accepted');
  assert.ok(f.r().stages.every(s => ['completed', 'skipped'].includes(s.status)));
  if (policy.mode === 'autonomous') {
    assert.equal(f.r().checkpoints.length, 0);
    assert.ok(f.r().stages.every(s => s.completionBasis.kind === 'policy'));
  } else assert.ok(f.r().checkpoints.every(cp => cp.decision === 'approved' && cp.source.commandId));
});

test('selected checkpoints do not insert an implicit final approval', t => {
  const f = setup(t, { mode: 'selected_stages', checkpoints: ['design'] });
  f.finish('scope');
  f.run('skip_stage', { stageId: f.stage('design').id, reason: 'N/A, but selected checkpoint still required' });
  assert.equal(f.stage('design').status, 'waiting_confirmation');
  assert.throws(() => f.run('start_stage', { stageId: f.stage('delivery').id }), code('DEPENDENCY_UNMET'));
  f.approve(f.stage('design').id);
  assert.equal(f.stage('design').status, 'skipped');
  const overall = f.verify('requirement', f.requirementId, 'Requirement works');
  f.finish('delivery', null, [overall.id]);
  assert.equal(f.stage('delivery').completionBasis.kind, 'policy');
  assert.equal(f.r().checkpoints.length, 1);
});

test('one Story waiting for approval does not stop an independent Story or stale its confirmation', t => {
  const f = setup(t, { mode: 'every_stage' }); const a = f.story('A'), b = f.story('B'); f.shared();
  f.finish('implementation', a.id, [], false);
  assert.equal(f.stage('implementation', a.id).status, 'waiting_confirmation');
  assert.throws(() => f.run('start_stage', { stageId: f.stage('validation', a.id).id }), code('DEPENDENCY_UNMET'));
  f.run('start_stage', { stageId: f.stage('implementation', b.id).id });
  f.task(f.stage('implementation', b.id).id);
  f.approve(f.stage('implementation', a.id).id);
  assert.equal(f.stage('implementation', a.id).status, 'completed');
  assert.equal(f.stage('implementation', b.id).status, 'active');
});

test('optional skip requires reason, satisfied prerequisites and no required tasks; mandatory stages cannot be skipped', t => {
  const f = setup(t);
  assert.throws(() => f.run('skip_stage', { stageId: f.stage('scope').id, reason: 'shortcut' }), code('STAGE_BLOCKED'));
  assert.throws(() => f.run('skip_stage', { stageId: f.stage('design').id, reason: 'too early' }), code('DEPENDENCY_UNMET'));
  f.finish('scope'); f.task(f.stage('design').id);
  assert.throws(() => f.run('skip_stage', { stageId: f.stage('design').id, reason: 'required task exists' }), code('STAGE_BLOCKED'));
  assert.equal(f.stage('design').status, 'pending');
});

test('default scope rejects an undeclared result kind until the contract artifact is current', t => {
  const f = setup(t); const scope = f.stage('scope');
  f.run('start_stage', { stageId: scope.id });
  const wrong = f.artifact(scope.id, null, 'document');
  const payload = { stageId: scope.id, summary: 'Scope formed', results: 'A document exists', risks: [], nextSteps: 'Continue' };
  assert.throws(() => f.run('report_stage', { ...payload, artifactIds: [wrong.id], verificationIds: [] }), code('MISSING_ARTIFACT'));
  const brief = f.artifact(scope.id, null, 'scope-brief');
  f.run('report_stage', { ...payload, artifactIds: [brief.id], verificationIds: [] });
  f.run('advance_stage', { stageId: scope.id });
  assert.equal(f.stage('scope').status, 'completed');
});

test('default stage checks require passed evidence; not_applicable cannot satisfy the contract', t => {
  const f = setup(t); f.finish('scope'); const design = f.stage('design');
  f.run('start_stage', { stageId: design.id });
  const artifact = f.artifact(design.id);
  assert.deepEqual(artifact.kind, 'design');
  const check = design.checks[0];
  const na = f.verify('stage', design.id, check, 'not_applicable', 'No separate design applies');
  const payload = { stageId: design.id, summary: 'Design considered', results: 'Design artifact recorded', risks: [], nextSteps: 'Continue' };
  f.run('report_stage', { ...payload, artifactIds: [artifact.id], verificationIds: [na.id] });
  assert.throws(() => f.run('advance_stage', { stageId: design.id }), code('CHECK_FAILED'));
  const passed = f.verify('stage', design.id, check);
  f.run('report_stage', { ...payload, artifactIds: [artifact.id], verificationIds: [passed.id] });
  f.run('advance_stage', { stageId: design.id });
  assert.equal(f.stage('design').status, 'completed');
});

test('custom templates cannot drop shared stage contracts, and the builtin id resolves to the builtin contract', t => {
  let serial = 0;
  const create = template => {
    const store = new SqliteStore(':memory:');
    try {
      return new KeystoneEngine(store).execute({ action: 'create_requirement', requestId: `template-${++serial}`,
        data: { ...boundary('Requirement'), policy: { mode: 'autonomous', checkpoints: [] },
          delivery: { kind: 'documents', target: 'docs' }, template } }, leader);
    } finally { store.close(); }
  };
  const stages = [{ stageKey: 'scope', scope: 'requirement', title: 'Scope', requiredArtifacts: ['document'] },
    { stageKey: 'build', scope: 'story', title: 'Build', dependsOn: ['scope'] }];
  assert.throws(() => create({ id: 'empty', version: '1', stages: [{ stageKey: 'scope', scope: 'requirement', title: 'Scope' },
    { stageKey: 'build', scope: 'story', title: 'Build', dependsOn: ['scope'] }] }), code('INVALID_INPUT'));
  assert.deepEqual(normalizeTemplate({ id: 'keystone-default', version: '9', stages }), DEFAULT_TEMPLATE);
  assert.ok(create({ id: 'custom', version: '1', stages }).requirementId);
});

test('validation contract rejects a missing test report and non-passed checks', t => {
  const f = setup(t); const story = f.story('A'); f.shared();
  f.finish('implementation', story.id);
  const s = f.stage('validation', story.id); f.run('start_stage', { stageId: s.id });
  const wrong = f.artifact(s.id, null, 'document');
  const payload = { stageId: s.id, summary: 'Validation', results: 'Checks observed', risks: [], nextSteps: 'Continue' };
  assert.throws(() => f.run('report_stage', { ...payload, artifactIds: [wrong.id], verificationIds: [] }), code('MISSING_ARTIFACT'));
  const report = f.artifact(s.id, null, 'test-report');
  const failed = f.verify('stage', s.id, s.checks[0], 'failed');
  f.run('report_stage', { ...payload, artifactIds: [report.id], verificationIds: [failed.id] });
  assert.throws(() => f.run('advance_stage', { stageId: s.id }), code('CHECK_FAILED'));
  const passed = f.verify('stage', s.id, s.checks[0]);
  f.run('report_stage', { ...payload, artifactIds: [report.id], verificationIds: [passed.id] });
  f.run('advance_stage', { stageId: s.id });
  assert.equal(f.stage('validation', story.id).status, 'completed');
});

test('delivery contract rejects a missing delivery record and non-passed checks', t => {
  const f = setup(t); const story = f.story('A'); f.shared();
  f.finish('implementation', story.id);
  const storyCheck = f.verify('story', story.id, story.acceptance[0]);
  f.finish('validation', story.id, [storyCheck.id]);
  f.run('complete_story', { storyId: story.id, summary: 'Story complete' });
  const s = f.stage('delivery'); f.run('start_stage', { stageId: s.id });
  const wrong = f.artifact(s.id, null, 'document');
  const payload = { stageId: s.id, summary: 'Delivery', results: 'Delivered', risks: [], nextSteps: 'Close' };
  assert.throws(() => f.run('report_stage', { ...payload, artifactIds: [wrong.id], verificationIds: [] }), code('MISSING_ARTIFACT'));
  const record = f.artifact(s.id, null, 'delivery-record');
  const failed = f.verify('stage', s.id, s.checks[0], 'failed');
  f.run('report_stage', { ...payload, artifactIds: [record.id], verificationIds: [failed.id] });
  assert.throws(() => f.run('advance_stage', { stageId: s.id }), code('CHECK_FAILED'));
  const passed = f.verify('stage', s.id, s.checks[0]);
  f.run('report_stage', { ...payload, artifactIds: [record.id], verificationIds: [passed.id] });
  f.run('advance_stage', { stageId: s.id });
  assert.equal(f.stage('delivery').status, 'completed');
});

test('verification records its basis; user acceptance cannot be claimed by an agent', t => {
  const f = setup(t);
  const claimed = f.verify('requirement', f.requirementId, 'Requirement works', 'passed', undefined, 'agent_report');
  assert.equal(claimed.basis, 'agent_report');
  const data = { targetType: 'requirement', targetId: f.requirementId, targetVersion: 1,
    check: 'User accepted the result', result: 'passed', basis: 'user_acceptance', evidence: 'User reviewed the result' };
  assert.throws(() => f.run('record_verification', data), code('USER_ONLY'));
  assert.throws(() => f.run('record_verification', data, { kind: 'user', sessionId: 'leader' }), code('USER_ONLY'));
  const incomplete = { ...data, basis: 'ci_run', check: 'CI passed', evidence: '   ' };
  assert.throws(() => f.run('record_verification', incomplete), code('INVALID_INPUT'));
  const accepted = f.run('record_verification', data, user).result.entity;
  assert.equal(accepted.basis, 'user_acceptance');
  assert.equal(accepted.author.kind, 'user');
});

test('criteria keep stable ids for unchanged text, rotate on rename, and drive trace/assertions', t => {
  const f = setup(t);
  const criterion = f.r().criteria.find(item => item.ownerType === 'requirement' && item.kind === 'acceptance' && item.text === 'Requirement works');
  assert.ok(criterion?.id); assert.equal(criterion.status, 'active');
  const verification = f.verify('requirement', f.requirementId, 'Requirement works');
  assert.equal(verification.criterionId, criterion.id); assert.equal(verification.criterionRevision, criterion.revision);
  const explicit = f.run('record_verification', { targetType: 'requirement', targetId: f.requirementId,
    targetVersion: f.r().version, check: criterion.text, criterionId: criterion.id,
    result: 'passed', basis: 'tool_run', evidence: 'Explicit criterion id' }).result.entity;
  assert.equal(explicit.criterionId, criterion.id);
  assert.throws(() => f.run('record_verification', { targetType: 'requirement', targetId: f.requirementId,
    targetVersion: f.r().version, check: criterion.text, criterionId: 'criterion-other',
    result: 'passed', basis: 'tool_run', evidence: 'Unknown criterion' }), code('NOT_FOUND'));
  const row = f.engine.query({ view: 'trace', requirementId: f.requirementId }).result.trace.rows
    .find(item => item.scope === 'requirement' && item.criterionId === criterion.id);
  assert.equal(row.check, 'Requirement works');
  f.run('update_requirement', { acceptance: ['Requirement works'], reason: 'Same criterion text' });
  assert.equal(f.r().criteria.find(item => item.id === criterion.id).revision, criterion.revision);
  f.run('update_requirement', { acceptance: ['Renamed requirement'], reason: 'Criterion renamed' });
  assert.equal(f.r().criteria.find(item => item.id === criterion.id).status, 'removed');
  const renamed = f.r().criteria.find(item => item.ownerType === 'requirement' && item.kind === 'acceptance' && item.status === 'active');
  assert.notEqual(renamed.id, criterion.id); assert.equal(renamed.text, 'Renamed requirement');
  f.run('update_requirement', { acceptance: ['Renamed again'], acceptanceIds: [renamed.id], reason: 'Identity-aware rename' });
  const retained = f.r().criteria.find(item => item.id === renamed.id);
  assert.equal(retained.text, 'Renamed again'); assert.equal(retained.revision, renamed.revision + 1);
  f.run('update_requirement', { qualityChecks: ['Q1', 'Q2'], reason: 'Add quality checks' });
  const quality = f.r().criteria.filter(item => item.ownerType === 'requirement' && item.kind === 'qualityChecks' && item.status === 'active');
  assert.equal(quality.length, 2);
  assert.throws(() => f.run('add_story', { ...boundary('Rejected ids'), acceptanceIds: [criterion.id] }), code('INVALID_INPUT'));
  f.run('update_requirement', { acceptance: ['Requirement works'], qualityCheckIds: [quality[1].id, quality[0].id], reason: 'Ids without quality text are ignored' });
  const qualityAfter = f.r().criteria.filter(item => item.ownerType === 'requirement' && item.kind === 'qualityChecks' && item.status === 'active');
  assert.deepEqual(qualityAfter.map(item => [item.id, item.revision]), quality.map(item => [item.id, item.revision]));
  const stage = f.stage('scope');
  assert.equal(stage.definitionKey, 'scope'); assert.equal(stage.templateVersion, '2');
  assert.ok(Array.isArray(stage.checkDefinitions));
});

test('query view=events exposes the domain event journal', t => {
  const f = setup(t); f.story('A');
  const page = f.engine.query({ view: 'events', requirementId: f.requirementId }).result;
  assert.equal(page.total, 2); assert.equal(page.events[0].type, 'requirement.created');
  assert.equal(page.events[1].type, 'story.added'); assert.equal(page.events[1].payload.after.title, 'A');
  assert.ok(page.events.every(event => event.actor.sessionId === 'leader'));
});

test('verification changes evidenceVersion, not contentVersion, and stale confirmation cannot unlock new evidence', t => {
  const f = setup(t, { mode: 'every_stage' }); const story = f.story('A'); f.shared();
  const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id }); f.artifact(s.id);
  const before = f.stage('implementation', story.id);
  const verification = f.verify('stage', s.id, 'smoke');
  const after = f.stage('implementation', story.id);
  assert.equal(after.contentVersion, before.contentVersion);
  assert.equal(after.evidenceVersion, before.evidenceVersion + 1);
  assert.equal(verification.targetVersion, after.contentVersion);
  f.report(s.id, [verification.id]); f.run('advance_stage', { stageId: s.id });
  const cp = f.r().checkpoints.at(-1);
  const failure = f.verify('stage', s.id, 'smoke', 'failed');
  assert.throws(() => f.run('checkpoint_decide', { checkpointId: cp.id, reportId: cp.reportId, reportVersion: cp.reportVersion, decision: 'approved', reason: 'Old report' }, user), code('STALE_REPORT'));
  f.report(s.id, [failure.id]);
  assert.throws(() => f.run('advance_stage', { stageId: s.id }), code('CHECK_FAILED'));
  assert.equal(f.r().checkpoints.at(-1).decision, 'pending');
});

test('checkpoint decisions are user-only; forged source fields and old report versions fail', t => {
  const f = setup(t, { mode: 'every_stage' }); f.finish('scope', null, [], false);
  const cp = f.r().checkpoints[0];
  const data = { checkpointId: cp.id, reportId: cp.reportId, reportVersion: cp.reportVersion, decision: 'approved', reason: 'Explicit user approval' };
  assert.throws(() => f.run('checkpoint_decide', data), code('USER_ONLY'));
  assert.throws(() => f.run('checkpoint_decide', data, { kind: 'user', sessionId: 'leader' }), code('USER_ONLY'));
  assert.throws(() => f.run('checkpoint_decide', { ...data, source: { kind: 'user' } }), code('INVALID_INPUT'));
  assert.throws(() => f.run('checkpoint_decide', { ...data, reportVersion: cp.reportVersion + 1 }, user), code('STALE_REPORT'));
  f.run('checkpoint_decide', { ...data, decision: 'deferred' }, user);
  assert.equal(f.stage('scope').status, 'waiting_confirmation');
  f.run('checkpoint_decide', data, { ...user, commandId: 'later-command' });
  assert.equal(f.stage('scope').status, 'completed');
  assert.equal(f.r().checkpoints[0].decisionHistory.length, 2);
});

test('Story milestone dependencies wait for the named stage, not entire Story, and cycles are atomic refusals', t => {
  const f = setup(t); const a = f.story('A'), b = f.story('B');
  f.run('add_dependency', { kind: 'story', fromId: a.id, toId: b.id, stageKey: 'implementation' });
  const revision = f.r().revision;
  assert.throws(() => f.run('add_dependency', { kind: 'story', fromId: b.id, toId: a.id }), code('CYCLE'));
  assert.equal(f.r().revision, revision); assert.deepEqual(f.r().stories.find(s => s.id === b.id).dependencies, []);
  f.shared();
  assert.throws(() => f.run('start_stage', { stageId: f.stage('implementation', a.id).id }), code('DEPENDENCY_UNMET'));
  f.finish('implementation', b.id);
  assert.notEqual(f.r().stories.find(s => s.id === b.id).status, 'completed');
  f.run('start_stage', { stageId: f.stage('implementation', a.id).id });
  assert.equal(f.stage('implementation', a.id).status, 'active');
});

test('dependency mutations materialize depends_on relations without changing graph behavior', t => {
  const f = setup(t); const a = f.story('A'), b = f.story('B');
  f.run('add_dependency', { kind: 'story', fromId: b.id, toId: a.id });
  const relation = f.r().relations.find(item => item.kind === 'depends_on' && item.fromId === b.id);
  assert.equal(relation.toId, a.id); assert.equal(relation.status, 'active');
  assert.deepEqual(f.r().stories.find(item => item.id === b.id).dependencies.map(item => item.storyId), [a.id]);
  const page = f.engine.query({ view: 'relations', requirementId: f.requirementId, kind: 'depends_on' }).result;
  assert.equal(page.total, 1); assert.equal(page.relations[0].id, relation.id);
  assert.throws(() => f.run('remove_relation', { relationId: relation.id, reason: 'Structural relation' }), code('INVALID_INPUT'));
  assert.throws(() => f.run('add_dependency', { kind: 'story', fromId: a.id, toId: b.id }), code('CYCLE'));
});

test('task dependency requires acceptance, and task graph cycles are rejected', t => {
  const f = setup(t); const story = f.story('A'); f.shared(); const stage = f.stage('implementation', story.id);
  f.run('start_stage', { stageId: stage.id });
  const a = f.task(stage.id), b = f.task(stage.id, { dependencies: [a.id] });
  assert.throws(() => f.reserve(b.id), code('DEPENDENCY_UNMET'));
  assert.throws(() => f.run('add_dependency', { kind: 'task', fromId: a.id, toId: b.id }), code('CYCLE'));
  const art = f.artifact(stage.id, a.id); f.run('submit_task', { taskId: a.id, summary: 'not reviewed', artifactIds: [art.id] });
  assert.throws(() => f.reserve(b.id), code('DEPENDENCY_UNMET'));
  f.run('review_task', { taskId: a.id, decision: 'accepted', summary: 'reviewed', checks: [{ criterion: 'Task works', result: 'passed', evidence: 'Checked output' }] });
  const attempt = f.reserve(b.id); assert.equal(attempt.taskId, b.id);
});

test('task reviews require complete checks and artifacts, preserve changes requested, and forbid N/A acceptance', t => {
  const f = setup(t); const story = f.story('A'); f.shared(); const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id });
  const task = f.task(s.id, { qualityChecks: ['quality'] });
  assert.throws(() => f.run('submit_task', { taskId: task.id, summary: 'empty claim', artifactIds: [] }), code('MISSING_ARTIFACT'));
  const a = f.artifact(s.id, task.id); f.run('submit_task', { taskId: task.id, summary: 'result', artifactIds: [a.id] });
  assert.throws(() => f.run('review_task', { taskId: task.id, decision: 'accepted', summary: 'no checks', checks: [] }), code('CHECK_FAILED'));
  assert.throws(() => f.run('review_task', { taskId: task.id, decision: 'accepted', summary: 'N/A acceptance', checks: [
    { criterion: 'Task works', result: 'not_applicable', evidence: '', reason: 'cannot skip requirement' },
    { criterion: 'quality', result: 'passed', evidence: 'checked' },
  ] }), code('CHECK_FAILED'));
  f.run('review_task', { taskId: task.id, decision: 'changes_requested', summary: 'Needs correction', checks: [{ criterion: 'Task works', result: 'failed', evidence: 'Reproducer' }] });
  assert.equal(f.r().tasks[0].status, 'planned'); assert.equal(f.r().tasks[0].version, 2);
  assert.equal(f.r().verifications[0].result, 'failed');
  assert.throws(() => f.run('submit_task', { taskId: task.id, summary: 'reuse obsolete artifact', artifactIds: [a.id] }), code('MISSING_ARTIFACT'));
});

test('duplicate criterion text across acceptance and quality remains verifiable by criterion id', t => {
  const f = setup(t); const story = f.story('A'); f.shared(); const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id });
  const task = f.task(s.id, { acceptance: ['Same check'], qualityChecks: ['Same check'] });
  const criteria = f.r().criteria.filter(item => item.ownerType === 'task' && item.ownerId === task.id && item.status === 'active');
  assert.equal(criteria.length, 2); assert.deepEqual(new Set(criteria.map(item => item.text)), new Set(['Same check']));
  const artifact = f.artifact(s.id, task.id); f.run('submit_task', { taskId: task.id, summary: 'result', artifactIds: [artifact.id] });
  const legacyRequest = f.request('record_verification', {});
  f.engine.store.transact(legacyRequest, leader, () => {}, r => {
    const legacy = { id: 'verification-legacy-duplicate', targetType: 'task', targetId: task.id,
      targetVersion: f.r().tasks.find(item => item.id === task.id).version, check: 'Same check', result: 'failed',
      basis: 'agent_report', evidence: 'ambiguous legacy text', author: leader, createdAt: new Date().toISOString() };
    r.verifications.push(legacy); normalizeAggregateVerifications(r);
    return { requirement: r, entity: legacy, entityType: 'verification' };
  });
  assert.throws(() => f.run('record_verification', { targetType: 'task', targetId: task.id, targetVersion: task.version,
    check: 'Same check', result: 'passed', basis: 'tool_run', evidence: 'ambiguous text' }), code('INVALID_INPUT'));
  assert.throws(() => f.run('review_task', { taskId: task.id, decision: 'accepted', summary: 'ambiguous', checks: [
    { criterion: 'Same check', result: 'passed', evidence: 'ambiguous text' }] }), code('INVALID_INPUT'));
  assert.throws(() => f.run('review_task', { taskId: task.id, decision: 'accepted', summary: 'foreign id', checks: [
    { criterion: 'Same check', criterionId: f.r().criteria.find(item => item.ownerType === 'requirement').id, result: 'passed', evidence: 'foreign' }] }), code('INVALID_INPUT'));
  f.run('review_task', { taskId: task.id, decision: 'accepted', summary: 'both checks', checks: criteria.map(criterion => ({
    criterion: 'Same check', criterionId: criterion.id, result: 'passed', evidence: 'same text, explicit identity' })) });
  assert.equal(f.r().tasks[0].status, 'accepted');
  assert.deepEqual(new Set(f.r().verifications.filter(v => v.targetType === 'task' && v.targetId === task.id).map(v => v.criterionId)), new Set(criteria.map(c => c.id)));
  const rows = f.engine.query({ view: 'trace', requirementId: f.requirementId }).result.trace.rows
    .filter(row => row.scope === 'task' && row.targetId === task.id);
  assert.equal(rows.length, 2); assert.ok(rows.every(row => row.current && row.result === 'passed'));
});

test('review text mismatch returns lossless candidates and criterionId still works', t => {
  const f = setup(t); const story = f.story('A'); f.shared(); const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id });
  const task = f.task(s.id, { acceptance: ['Alpha works', 'Beta works', 'Gamma works', 'Delta works', 'Task works', 'Zeta works'], qualityChecks: [] });
  const artifact = f.artifact(s.id, task.id); f.run('submit_task', { taskId: task.id, summary: 'result', artifactIds: [artifact.id] });
  const criteria = f.r().criteria.filter(item => item.ownerType === 'task' && item.ownerId === task.id && item.status === 'active');
  let error;
  try { f.run('review_task', { taskId: task.id, decision: 'accepted', summary: 'typo', checks: [
    { criterion: 'Task work', result: 'passed', evidence: 'typo text' }] }); } catch (caught) { error = caught; }
  assert.ok(error instanceof KeystoneError); assert.equal(error.code, 'INVALID_INPUT');
  assert.ok(Array.isArray(error.details.candidates) && error.details.candidates.length >= 1);
  assert.equal(error.details.candidates.length, 5);
  assert.equal(error.details.candidates[0].criterionId, criteria.find(item => item.text === 'Task works').id);
  assert.equal(error.details.candidates[0].text, 'Task works');
  assert.equal(Object.hasOwn(error.details, 'criterionId'), false);
  assert.doesNotThrow(() => JSON.stringify(error.details));
  f.run('review_task', { taskId: task.id, decision: 'accepted', summary: 'by id', checks: criteria.map(criterion => ({
    criterionId: criterion.id, result: 'passed', evidence: 'explicit identity' })) });
  assert.equal(f.r().tasks[0].status, 'accepted');
});

test('legacy text verification links to criteria so newer passed evidence supersedes an old failure', t => {
  const f = setup(t); const story = f.story('A'); f.shared();
  const request = f.request('record_verification', {});
  f.engine.store.transact(request, leader, () => {}, r => {
    const legacy = { id: 'verification-legacy', targetType: 'story', targetId: story.id, targetVersion: story.version,
      check: 'A works', result: 'failed', basis: 'agent_report', evidence: 'legacy text-only evidence', author: leader, createdAt: new Date().toISOString() };
    r.verifications.push(legacy);
    normalizeAggregateVerifications(r);
    return { requirement: r, entity: legacy, entityType: 'verification' };
  });
  const proof = f.verify('story', story.id, 'A works');
  f.finish('implementation', story.id); f.finish('validation', story.id, [proof.id]);
  f.run('complete_story', { storyId: story.id, summary: 'Superseded legacy failure' });
  assert.equal(f.r().stories.find(item => item.id === story.id).status, 'completed');
});

test('design artifacts keep source, pre-render and review identity', t => {
  const f = setup(t); const story = f.story('A'); f.shared(); const stage = f.stage('implementation', story.id);
  f.run('start_stage', { stageId: stage.id });
  const source = f.run('register_artifact', { stageId: stage.id, kind: 'design', title: 'Seeded design',
    uri: 'file:///design.mmd', designFormat: 'mermaid', designSource: 'flowchart LR\n  A --> B' }).result.entity;
  assert.equal(source.designFormat, 'mermaid'); assert.equal(source.designSource, 'flowchart LR\n  A --> B');
  const render = f.run('register_artifact', { stageId: stage.id, kind: 'design-render', title: 'Seeded design SVG',
    uri: 'file:///design.svg', designFormat: 'svg', designRenderOf: source.id }).result.entity;
  assert.equal(render.designRenderOf, source.id);
  const reviewed = f.run('review_design', { artifactId: source.id, decision: 'approved', notes: 'Reviewed source' }).result.entity;
  assert.equal(reviewed.designReview.decision, 'approved');
  assert.throws(() => f.run('register_artifact', { stageId: stage.id, kind: 'design-render', title: 'Orphan',
    uri: 'file:///orphan.svg', designFormat: 'svg', designRenderOf: 'artifact-missing' }), code('NOT_FOUND'));
  assert.throws(() => f.run('register_artifact', { stageId: stage.id, kind: 'design', title: 'No format', uri: 'file:///x', designSource: 'flowchart LR' }), code('INVALID_INPUT'));
  assert.throws(() => f.run('register_artifact', { stageId: stage.id, kind: 'design-render', title: 'No source', uri: 'file:///x.svg', designFormat: 'svg' }), code('INVALID_INPUT'));
  assert.throws(() => f.run('register_artifact', { stageId: stage.id, kind: 'design', title: 'Bad source', uri: 'file:///x.mmd', designFormat: 'mermaid', designSource: 'x', designRenderOf: source.id }), code('INVALID_INPUT'));
  assert.throws(() => f.run('register_artifact', { stageId: stage.id, kind: 'design-render', title: 'Bad render', uri: 'file:///x.svg', designFormat: 'svg', designSource: 'x', designRenderOf: source.id }), code('INVALID_INPUT'));
});

test('quickstart creates initial Stories and dependencies atomically without Tasks', t => {
  const f = setup(t);
  const before = f.store.directory().total;
  const data = { ...boundary('Quickstart'), policy: { mode: 'selected_stages', checkpoints: ['design', 'delivery'] },
    delivery: { kind: 'documents', target: 'quickstart output' },
    initialStories: [
      { ...boundary('Initial A'), clientKey: 'a', required: true, dependsOnKeys: [] },
      { ...boundary('Initial B'), clientKey: 'b', required: true, dependsOnKeys: ['a'] },
    ] };
  const created = f.engine.execute({ action: 'create_requirement', requestId: 'quickstart-1', data }, leader);
  const r = f.engine.query({ view: 'requirement', requirementId: created.requirementId }).result.requirement;
  assert.equal(f.store.directory().total, before + 1);
  assert.equal(r.stories.length, 2);
  assert.equal(r.tasks.length, 0);
  assert.equal(r.initialStories, undefined);
  assert.ok(r.stories.every(story => r.stages.some(stage => stage.storyId === story.id)));
  assert.ok(r.relations.some(relation => relation.kind === 'depends_on' && relation.fromId === r.stories[1].id && relation.toId === r.stories[0].id));
});

test('initial Stories rollback on duplicate keys, unknown dependencies and cycles', t => {
  const f = setup(t);
  const before = f.store.directory().total;
  const base = { ...boundary('Quickstart'), policy: { mode: 'autonomous', checkpoints: [] },
    delivery: { kind: 'documents', target: 'quickstart output' } };
  assert.throws(() => f.engine.execute({ action: 'create_requirement', requestId: 'quickstart-duplicate', data: { ...base,
    initialStories: [{ ...boundary('A'), clientKey: 'same', dependsOnKeys: [] }, { ...boundary('B'), clientKey: 'same', dependsOnKeys: [] }] } }, leader), code('INVALID_INPUT'));
  assert.throws(() => f.engine.execute({ action: 'create_requirement', requestId: 'quickstart-unknown', data: { ...base,
    initialStories: [{ ...boundary('A'), clientKey: 'a', dependsOnKeys: ['missing'] }] } }, leader), code('INVALID_INPUT'));
  assert.throws(() => f.engine.execute({ action: 'create_requirement', requestId: 'quickstart-cycle', data: { ...base,
    initialStories: [{ ...boundary('A'), clientKey: 'a', dependsOnKeys: ['b'] }, { ...boundary('B'), clientKey: 'b', dependsOnKeys: ['a'] }] } }, leader), code('CYCLE'));
  assert.equal(f.store.directory().total, before);
});

test('semantic relations are first-class and implements coverage appears in trace', t => {
  const f = setup(t); const story = f.story('A'); f.shared();
  const criterion = f.r().criteria.find(item => item.ownerType === 'requirement' && item.kind === 'acceptance' && item.status === 'active');
  const relation = f.run('add_relation', { kind: 'implements', fromType: 'story', fromId: story.id,
    toType: 'criterion', toId: criterion.id, reason: 'Story delivers this requirement condition' }).result.entity;
  assert.equal(relation.kind, 'implements'); assert.equal(relation.status, 'active');
  assert.equal(f.r().relations.some(item => item.id === relation.id), true);
  const page = f.engine.query({ view: 'relations', requirementId: f.requirementId, kind: 'implements' }).result;
  assert.equal(page.total, 1); assert.equal(page.relations[0].from.id, story.id); assert.equal(page.relations[0].to.id, criterion.id);
  const row = f.engine.query({ view: 'trace', requirementId: f.requirementId }).result.trace.rows
    .find(item => item.criterionId === criterion.id);
  assert.deepEqual(row.coveredBy.map(item => item.id), [story.id]);
  assert.throws(() => f.run('add_relation', { kind: 'implements', fromType: 'story', fromId: story.id,
    toType: 'criterion', toId: criterion.id, reason: 'duplicate' }), code('INVALID_INPUT'));
  f.run('remove_relation', { relationId: relation.id, reason: 'Coverage moved' });
  const after = f.engine.query({ view: 'trace', requirementId: f.requirementId }).result.trace.rows
    .find(item => item.criterionId === criterion.id);
  assert.deepEqual(after.coveredBy, []);
});

test('read-only insight projection exposes graph, coverage, status and timeline without state changes', t => {
  const f = setup(t); const story = f.story('A'); f.shared();
  const criterion = f.r().criteria.find(item => item.ownerType === 'requirement' && item.kind === 'acceptance');
  f.run('add_relation', { kind: 'implements', fromType: 'story', fromId: story.id, toType: 'criterion',
    toId: criterion.id, reason: 'Story covers criterion' });
  const before = f.r().revision; const historyBefore = f.store.history(f.requirementId).total;
  const eventsBefore = f.store.events(f.requirementId).total;
  const insight = f.engine.query({ view: 'insight', requirementId: f.requirementId, limit: 2 }).result;
  assert.equal(insight.schemaVersion, 1); assert.equal(insight.requirementId, f.requirementId);
  assert.equal(insight.requirementRevision, before); assert.equal(typeof insight.generatedAt, 'string');
  assert.ok(insight.graph.nodes.some(item => item.id === story.id && item.type === 'story'));
  assert.ok(insight.graph.nodes.some(item => item.id === criterion.id && item.type === 'criterion'));
  assert.ok(insight.graph.edges.some(edge => edge.kind === 'implements' && edge.from === story.id && edge.to === criterion.id));
  assert.ok(insight.graph.edges.some(edge => edge.kind === 'contains'));
  const covered = insight.coverage.find(row => row.criterionId === criterion.id);
  assert.deepEqual(covered.coveredBy.map(item => item.id), [story.id]);
  assert.equal(insight.timeline.length, 2); assert.equal(insight.summary.events.returned, 2);
  assert.equal(insight.summary.events.hasMore, true); assert.equal(insight.summary.events.offset, 0);
  assert.equal(insight.summary.events.limit, 2); assert.equal(insight.timeline[0].payload, undefined);
  const next = f.engine.query({ view: 'insight', requirementId: f.requirementId, limit: 2, offset: 2 }).result;
  assert.equal(next.summary.events.offset, 2); assert.notDeepEqual(next.timeline.map(event => event.seq), insight.timeline.map(event => event.seq));
  assert.equal(insight.status.evidence.missing, insight.summary.criteria.total);
  assert.equal(f.r().revision, before); assert.equal(f.store.history(f.requirementId).total, historyBefore);
  assert.equal(f.store.events(f.requirementId).total, eventsBefore);
});

test('cancelled sources and removed criteria retire coverage relations', t => {
  const f = setup(t); const story = f.story('A'); f.shared(); const stage = f.stage('implementation', story.id); f.run('start_stage', { stageId: stage.id });
  const task = f.task(stage.id);
  const criterion = f.r().criteria.find(item => item.ownerType === 'requirement' && item.kind === 'acceptance' && item.status === 'active');
  const relation = f.run('add_relation', { kind: 'implements', fromType: 'task', fromId: task.id,
    toType: 'criterion', toId: criterion.id, reason: 'Task covers requirement condition' }).result.entity;
  f.run('cancel_task', { taskId: task.id, reason: 'Not needed' });
  assert.equal(f.r().relations.find(item => item.id === relation.id).status, 'removed');
  const row = f.engine.query({ view: 'trace', requirementId: f.requirementId }).result.trace.rows
    .find(item => item.criterionId === criterion.id);
  assert.deepEqual(row.coveredBy, []);
  const replacement = f.run('add_relation', { kind: 'implements', fromType: 'story', fromId: story.id,
    toType: 'criterion', toId: criterion.id, reason: 'Story covers requirement condition' }).result.entity;
  assert.equal(replacement.status, 'active');
  f.run('update_requirement', { acceptance: ['Replacement requirement'], reason: 'Criterion replaced' });
  assert.equal(f.r().relations.find(item => item.id === replacement.id).status, 'removed');
  assert.throws(() => f.run('add_relation', { kind: 'references', fromType: 'story', fromId: story.id,
    toType: 'story', toId: story.id, reason: 'Self reference' }), code('INVALID_INPUT'));
});

test('criterion evidence must match the target content version, not only the criterion revision', t => {
  const f = setup(t); const story = f.story('A'); f.shared();
  const proof = f.verify('story', story.id, 'A works');
  assert.equal(proof.targetVersion, 1);
  f.run('update_story', { storyId: story.id, goal: 'Same criteria, changed goal', reason: 'Goal-only baseline change' });
  assert.equal(f.r().stories.find(item => item.id === story.id).version, 2);
  f.finish('implementation', story.id); f.finish('validation', story.id);
  assert.throws(() => f.run('complete_story', { storyId: story.id, summary: 'Must not reuse v1 evidence' }), code('CHECK_FAILED'));
});

test('requirement baseline changes invalidate every started Story by default', t => {
  const f = setup(t); const a = f.story('A'), b = f.story('B'); f.shared();
  f.run('start_stage', { stageId: f.stage('implementation', a.id).id }); f.run('start_stage', { stageId: f.stage('implementation', b.id).id });
  const ta = f.task(f.stage('implementation', a.id).id), tb = f.task(f.stage('implementation', b.id).id);
  f.run('update_requirement', { shared: 'contract version two', reason: 'A contract correction' });
  const r = f.r();
  assert.equal(r.version, 2); assert.equal(r.shared.version, 2);
  assert.equal(r.tasks.find(t => t.id === ta.id).needsReassessment, true);
  assert.equal(r.tasks.find(t => t.id === tb.id).needsReassessment, true);
  assert.deepEqual(new Set(r.changes.at(-1).impactStoryIds), new Set([a.id, b.id]));
  assert.deepEqual(r.changes.at(-1).unaffected, []);
  assert.throws(() => f.reserve(ta.id), code('STAGE_BLOCKED'));
  f.run('acknowledge_task', { taskId: ta.id, reason: 'Updated task against effective contract' });
  assert.equal(f.r().changes.at(-1).previous.shared.content, 'contract version one');
});

test('cross-Story task dependencies participate in baseline invalidation and exemptions', t => {
  const build = () => {
    const f = setup(t); const a = f.story('A'), b = f.story('B'); f.shared();
    for (const story of [a, b]) f.run('start_stage', { stageId: f.stage('implementation', story.id).id });
    const taskA = f.task(f.stage('implementation', a.id).id);
    const taskB = f.task(f.stage('implementation', b.id).id, { dependencies: [taskA.id] });
    return { f, a, b, taskA, taskB };
  };
  const first = build();
  first.f.run('update_requirement', { shared: 'contract version two', reason: 'Task inputs changed' });
  assert.equal(first.f.r().tasks.find(task => task.id === first.taskB.id).needsReassessment, true);
  assert.deepEqual(new Set(first.f.r().changes.at(-1).impactStoryIds), new Set([first.a.id, first.b.id]));
  const second = build();
  assert.throws(() => second.f.run('update_requirement', { shared: 'contract version two', reason: 'Task dependency makes B affected',
    unaffected: [{ storyId: second.b.id, reason: 'Incorrectly claims independence' }] }), code('INVALID_INPUT'));
});

test('requirement-stage task closure cannot be exempted', t => {
  const build = () => {
    const f = setup(t); f.finish('scope');
    const design = f.stage('design'); f.run('start_stage', { stageId: design.id });
    const designTask = f.task(design.id);
    const story = f.story('A');
    const implementation = f.stage('implementation', story.id);
    const task = f.task(implementation.id, { dependencies: [designTask.id] });
    return { f, story, task };
  };
  const first = build();
  first.f.run('update_requirement', { shared: 'contract version two', reason: 'Design task changed' });
  assert.equal(first.f.r().tasks.find(task => task.id === first.task.id).needsReassessment, true);
  assert.ok(first.f.r().changes.at(-1).impactStoryIds.includes(first.story.id));
  const second = build();
  const revision = second.f.r().revision;
  assert.throws(() => second.f.run('update_requirement', { shared: 'contract version two', reason: 'Claim independence',
    unaffected: [{ storyId: second.story.id, reason: 'The design task does not affect this Story' }] }), code('INVALID_INPUT'));
  assert.equal(second.f.r().revision, revision);
  assert.equal(second.f.r().stories.find(story => story.id === second.story.id).needsReassessment, false);
});

test('story evidence alone counts as progress for baseline invalidation', t => {
  const f = setup(t); const story = f.story('A');
  f.verify('story', story.id, 'A works');
  assert.equal(f.r().stories[0].status, 'planned');
  f.run('update_requirement', { shared: 'contract version two', reason: 'Evidence must be reassessed' });
  assert.equal(f.r().stories[0].needsReassessment, true);
  assert.deepEqual(f.r().changes.at(-1).impactStoryIds, [story.id]);
});

test('explicit unaffected exemptions keep a Story baseline, but dependent Stories cannot be exempted', t => {
  const f = setup(t); const a = f.story('A'), b = f.story('B'), c = f.story('C'); f.shared();
  for (const story of [a, b, c]) f.run('start_stage', { stageId: f.stage('implementation', story.id).id });
  const ta = f.task(f.stage('implementation', a.id).id), tb = f.task(f.stage('implementation', b.id).id), tc = f.task(f.stage('implementation', c.id).id);
  f.run('add_dependency', { kind: 'story', fromId: c.id, toId: a.id, stageKey: 'implementation' });
  const oldB = f.stage('implementation', b.id);
  f.run('update_requirement', { shared: 'contract version two', reason: 'Only B is explicitly unaffected',
    unaffected: [{ storyId: b.id, reason: 'B reads only its unchanged local contract' }] });
  const r = f.r();
  assert.equal(r.tasks.find(t => t.id === ta.id).needsReassessment, true);
  assert.equal(r.tasks.find(t => t.id === tb.id).needsReassessment, false);
  assert.equal(r.tasks.find(t => t.id === tc.id).needsReassessment, true);
  assert.equal(f.stage('implementation', b.id).contentVersion, oldB.contentVersion);
  assert.deepEqual(new Set(r.changes.at(-1).impactStoryIds), new Set([a.id, c.id]));
  assert.deepEqual(r.changes.at(-1).unaffected, [{ storyId: b.id, reason: 'B reads only its unchanged local contract' }]);
  assert.throws(() => f.reserve(ta.id), code('STAGE_BLOCKED'));
  assert.throws(() => f.run('update_requirement', { shared: 'contract version three', reason: 'Invalid dependent exemption',
    unaffected: [{ storyId: c.id, reason: 'C cannot be exempt while A is invalidated' }] }), code('INVALID_INPUT'));
  const planned = f.story('Planned only');
  assert.throws(() => f.run('update_requirement', { shared: 'contract version four', reason: 'Nothing to exempt',
    unaffected: [{ storyId: planned.id, reason: 'No progress to preserve' }] }), code('INVALID_INPUT'));
  f.run('acknowledge_task', { taskId: ta.id, reason: 'Updated task against effective contract' });
  f.reserve(tb.id);
});

test('dispatch context carries full own and adjacent boundaries, global catalog, skills and frozen inputs', t => {
  const f = setup(t); const a = f.story('Approval'), b = f.story('Execution'); f.shared();
  const s = f.stage('implementation', a.id); f.run('start_stage', { stageId: s.id });
  const task = f.task(s.id, { skills: [{ name: 'local-method', version: '2' }] });
  const context = f.engine.query({ view: 'context', requirementId: f.requirementId, taskId: task.id }).result.context;
  assert.equal(context.story.scope, 'Approval responsibility');
  assert.deepEqual(context.story.nonGoals, ['No duplicate scheduler or UI']);
  assert.equal(context.task.outputs, 'Reviewable result');
  assert.ok(context.adjacentStories.some(s => s.id === b.id && s.scope === 'Execution responsibility' && s.nonGoals.length));
  assert.equal(context.storyDirectory.length, 2);
  assert.deepEqual(context.skills, [{ name: 'local-method', version: '2' }]);
  const attempt = f.reserve(task.id, { runtimeEpoch: 'host-pid:monotonic-origin' });
  assert.equal(attempt.runtimeEpoch, 'host-pid:monotonic-origin');
  assert.equal(attempt.requestId.startsWith('intent-'), true);
  assert.equal(attempt.inputContext.shared.content, 'contract version one');
  f.run('update_requirement', { shared: 'new contract', reason: 'Change input' });
  const saved = f.r().attempts[0];
  assert.equal(saved.inputContext.shared.content, 'contract version one');
  assert.deepEqual(saved.skills, [{ name: 'local-method', version: '2' }]);
});

test('unknown and cancelling attempts keep write responsibility; read-only work may run and retry needs confirmed end', t => {
  const f = setup(t); const story = f.story('A'); f.shared(); const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id });
  const a = f.task(s.id), b = f.task(s.id), read = f.task(s.id, { readOnly: true });
  const first = f.reserve(a.id);
  f.run('_attempt_status', { attemptId: first.id, status: 'unknown', reason: 'Native acknowledgement missing' }, runtime);
  assert.throws(() => f.reserve(a.id), code('STAGE_BLOCKED'));
  assert.throws(() => f.reserve(b.id), code('WORKSPACE_BUSY'));
  assert.throws(() => f.run('cancel_task', { taskId: a.id, reason: 'Cancel request does not prove stop' }), code('WORKSPACE_BUSY'));
  f.reserve(read.id);
  f.run('_attempt_status', { attemptId: first.id, status: 'running', messageId: 'accepted-message', actualCwd: '/project' }, runtime);
  f.run('_attempt_status', { attemptId: first.id, status: 'cancelling', reason: 'Stop requested' }, runtime);
  f.run('_attempt_status', { attemptId: first.id, status: 'running' }, runtime);
  assert.equal(f.r().attempts[0].status, 'cancelling');
  assert.equal(f.r().attempts[0].messageId, 'accepted-message');
  assert.throws(() => f.reserve(b.id), code('WORKSPACE_BUSY'));
  f.run('_settle_attempt', { attemptId: first.id, stopReason: 'interrupted', output: 'Confirmed terminal event' }, runtime);
  assert.equal(f.r().tasks.find(t => t.id === a.id).status, 'planned');
  const retry = f.reserve(a.id); assert.equal(retry.ordinal, 2);
});

test('attempt semantic event keys stay distinct; late old output cannot overwrite a newer running attempt', t => {
  const f = setup(t); const story = f.story('A'); f.shared(); const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id });
  const task = f.task(s.id); const old = f.reserve(task.id);
  f.run('_attempt_status', { attemptId: old.id, status: 'running' }, runtime, { requestId: `${old.id}:launch-running` });
  f.run('_attempt_status', { attemptId: old.id, status: 'unknown', reason: 'Observation one' }, runtime, { requestId: `${old.id}:reconcile-one` });
  f.run('_settle_attempt', { attemptId: old.id, stopReason: 'failed', output: 'Original failure' }, runtime, { requestId: `${old.id}:terminal` });
  const current = f.reserve(task.id);
  f.run('_settle_attempt', { attemptId: old.id, stopReason: 'completed', output: 'Late old result' }, runtime, { requestId: `${old.id}:late-observation` });
  assert.equal(f.r().tasks[0].status, 'running');
  assert.equal(f.r().attempts.find(a => a.id === old.id).status, 'failed');
  assert.equal(f.r().attempts.find(a => a.id === old.id).lateResults[0].output, 'Late old result');
  assert.equal(f.r().artifacts.at(-1).applicable, false);
  const terminal = f.request('_settle_attempt', { attemptId: current.id, stopReason: 'completed', output: 'New result', outputUri: 'file:///project/.keystone/outputs/result.json', outputMeta: { sha256: 'b'.repeat(64), originalBytes: 100000, truncated: true } }, { requestId: `${current.id}:terminal` });
  const receipt = f.engine.execute(terminal, runtime);
  assert.equal(f.r().tasks[0].status, 'submitted');
  assert.equal(receipt.result.entity.outputMeta.originalBytes, 100000);
  assert.equal(f.r().artifacts.at(-1).outputMeta.truncated, true);
  const count = f.r().artifacts.length;
  const replay = f.engine.execute({ ...terminal, expectedRevision: f.r().revision }, runtime);
  assert.deepEqual(replay, receipt); assert.equal(f.r().artifacts.length, count);
});

test('leader transfer rejects old planning and receipt replays but preserves old-parent terminal facts', t => {
  const f = setup(t); const story = f.story('A'); f.shared(); const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id });
  const request = f.request('add_task', { ...boundary('Task'), stageId: s.id, inputs: '', outputs: 'Result', assignee: 'specialist' });
  const task = f.engine.execute(request, leader).result.entity;
  const attempt = f.reserve(task.id);
  f.run('transfer_leader', { newSessionId: 'new-leader', reason: 'User transferred coordination' }, user);
  assert.throws(() => f.engine.execute({ ...request, expectedRevision: f.r().revision }, leader), code('NOT_LEADER'));
  assert.throws(() => f.run('add_story', boundary('Unauthorized')), code('NOT_LEADER'));
  f.run('_settle_attempt', { attemptId: attempt.id, stopReason: 'completed', output: 'Original native result retained' }, runtime);
  assert.equal(f.r().attempts[0].status, 'completed');
  assert.equal(f.r().tasks[0].status, 'submitted');
  assert.throws(() => f.run('_settle_attempt', { attemptId: attempt.id, stopReason: 'completed', output: 'Forged owner' }, { kind: 'runtime', sessionId: 'new-leader' }), code('FORBIDDEN'));
});

test('child tools may write only the latest bound task and cannot plan or approve', t => {
  const f = setup(t); const a = f.story('A'), b = f.story('B'); f.shared();
  const sa = f.stage('implementation', a.id); f.run('start_stage', { stageId: sa.id });
  const task = f.task(sa.id); const attempt = f.reserve(task.id); const child = { kind: 'agent', sessionId: attempt.childSessionId };
  const artifact = f.run('register_artifact', { stageId: sa.id, taskId: task.id, kind: 'document', title: 'Child result', uri: 'file:///result' }, child).result.entity;
  f.run('record_verification', { targetType: 'task', targetId: task.id, targetVersion: task.version, check: 'Task works', result: 'passed', basis: 'tool_run', evidence: 'Observed expected value' }, child);
  f.run('record_issue', { taskId: task.id, title: 'Adjacent contract', detail: 'Needs leader decision', severity: 'advisory', owner: 'leader' }, child);
  f.run('submit_task', { taskId: task.id, attemptId: attempt.id, summary: 'Submitted', artifactIds: [artifact.id] }, child);
  assert.throws(() => f.run('add_story', boundary('Forbidden'), child), code('NOT_LEADER'));
  assert.throws(() => f.run('register_artifact', { stageId: f.stage('implementation', b.id).id, taskId: task.id, kind: 'document', title: 'Cross boundary', uri: 'file:///bad' }, child), code('FORBIDDEN'));
  assert.throws(() => f.run('record_verification', { targetType: 'requirement', targetId: f.requirementId, targetVersion: 1, check: 'Requirement works', result: 'passed', basis: 'agent_report', evidence: 'Claim' }, child), code('NOT_LEADER'));
  assert.throws(() => f.run('review_task', { taskId: task.id, decision: 'accepted', summary: 'Self acceptance', checks: [] }, child), code('NOT_LEADER'));
});

test('running input changes cannot be silently overwritten; obsolete success is retained but not accepted', t => {
  const f = setup(t); const story = f.story('A'); f.shared(); const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id });
  const task = f.task(s.id), attempt = f.reserve(task.id);
  assert.throws(() => f.run('update_task', { taskId: task.id, goal: 'New input', reason: 'Would mutate live work' }), code('WORKSPACE_BUSY'));
  f.run('update_requirement', { shared: 'changed baseline', reason: 'New agreement' });
  f.run('_settle_attempt', { attemptId: attempt.id, stopReason: 'completed', output: 'Old input result' }, runtime);
  assert.equal(f.r().attempts[0].status, 'completed');
  assert.equal(f.r().tasks[0].status, 'planned'); assert.equal(f.r().tasks[0].needsReassessment, true);
  assert.equal(f.r().artifacts.at(-1).applicable, false);
  f.run('acknowledge_task', { taskId: task.id, reason: 'Explicitly reassessed inputs' });
  assert.equal(f.r().tasks[0].version, 2);
  assert.equal(f.r().tasks[0].needsReassessment, false);
});

test('blocking issues and coordinated resolution are retained and stale old reports', t => {
  const f = setup(t); const story = f.story('A'); f.shared(); const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id }); f.artifact(s.id); f.report(s.id);
  const issue = f.run('record_issue', { stageId: s.id, title: 'Contract conflict', detail: 'Two owners disagree', severity: 'blocking', owner: 'leader' }).result.entity;
  assert.throws(() => f.run('advance_stage', { stageId: s.id }), code('STAGE_BLOCKED'));
  f.run('resolve_issue', { issueId: issue.id, resolution: 'Explicit ownership selected using interface evidence', decision: 'A owns the state rule; B owns dispatch' });
  assert.equal(f.r().issues[0].status, 'resolved'); assert.equal(f.r().decisions[0].issueId, issue.id);
  assert.throws(() => f.run('advance_stage', { stageId: s.id }), code('STALE_REPORT'));
  f.report(s.id); f.run('advance_stage', { stageId: s.id }); assert.equal(f.stage('implementation', story.id).status, 'completed');
});

test('completed-stage content requires explicit reopen; reports and checkpoint history remain immutable', t => {
  const f = setup(t); f.finish('scope'); const original = f.r().reports[0];
  assert.throws(() => f.artifact(f.stage('scope').id), code('STAGE_BLOCKED'));
  f.run('reopen_stage', { stageId: f.stage('scope').id, reason: 'Rework with retained history' });
  assert.equal(f.stage('scope').iteration, 2); assert.equal(f.stage('scope').status, 'active');
  f.artifact(f.stage('scope').id); f.report(f.stage('scope').id); f.run('advance_stage', { stageId: f.stage('scope').id });
  assert.deepEqual(f.r().reports[0], original); assert.equal(f.r().reports[1].version, 2);
});

test('host facts are outside the public intent hash and authorized receipt replay precedes fresh Git observations', t => {
  const f = setup(t); const story = f.story('A');
  const request = f.request('bind_workspace', { storyId: story.id, path: '/project/worktree' });
  assert.throws(() => f.engine.execute(request, user), code('HOST_OPERATION_REQUIRED'));
  const workspace = { path: '/project/worktree', commonDir: '/project/.git', repository: '/project', branch: 'story-a', head: 'a'.repeat(40), verifiedAt: '2026-11-03T00:00:00Z' };
  const receipt = f.engine.execute(request, user, { workspace });
  const replay = f.engine.execute({ ...request, expectedRevision: f.r().revision }, { ...user, commandId: 'new-command' }, { workspace: { ...workspace, verifiedAt: '2026-11-04T00:00:00Z' } });
  assert.deepEqual(replay, receipt); assert.equal(f.r().workspaces.length, 1);
  assert.deepEqual(f.engine.execute({ ...request, expectedRevision: f.r().revision }, user), receipt);
  assert.throws(() => f.engine.execute({ ...request, data: { ...request.data, path: '/different' } }, user, { workspace }), code('IDEMPOTENCY_CONFLICT'));
});

test('workspace/baseline checks and parent/child write-directory overlap are enforced before reservation', t => {
  const f = setup(t); const a = f.story('A'), b = f.story('B'); f.shared();
  const workspace = { path: '/project/worktree', commonDir: '/project/.git', repository: '/project', branch: 'a', head: 'a'.repeat(40), verifiedAt: 'now' };
  f.run('_bind_workspace', { storyId: a.id, workspace }, runtime);
  f.run('_bind_workspace', { storyId: b.id, workspace: { ...workspace, path: '/project/worktree/nested', branch: 'b' } }, runtime);
  for (const story of [a, b]) f.run('start_stage', { stageId: f.stage('implementation', story.id).id });
  const ta = f.task(f.stage('implementation', a.id).id), tb = f.task(f.stage('implementation', b.id).id);
  assert.throws(() => f.reserve(ta.id, { cwd: '/wrong', baseline: workspace }), code('WORKSPACE_MISMATCH'));
  assert.throws(() => f.reserve(ta.id, { cwd: workspace.path, baseline: { ...workspace, head: 'b'.repeat(40) } }), code('BASELINE_CHANGED'));
  f.reserve(ta.id, { cwd: workspace.path, baseline: workspace });
  assert.throws(() => f.reserve(tb.id, { cwd: '/project/worktree/nested', baseline: { ...workspace, path: '/project/worktree/nested', branch: 'b' } }), code('WORKSPACE_BUSY'));
});

test('integration and overall delivery distinguish local verification, frozen target and stale baselines', t => {
  const f = setup(t, { delivery: { kind: 'integrated_branch', target: 'candidate' } }); const story = f.story('A'); f.shared();
  const workspace = { path: '/project/worktree', commonDir: '/project/.git', repository: '/project', branch: 'a', head: 'a'.repeat(40), verifiedAt: 'now' };
  f.run('_bind_workspace', { storyId: story.id, workspace }, runtime);
  f.finish('implementation', story.id); const local = f.verify('story', story.id, 'A works'); f.finish('validation', story.id, [local.id]);
  assert.throws(() => f.run('complete_story', { storyId: story.id, summary: 'Only locally validated' }), code('CHECK_FAILED'));
  const queueIntent = f.request('queue_integration', { storyId: story.id, sourceCommit: 'a'.repeat(40), targetBranch: 'candidate' });
  const queueReceipt = f.engine.execute(queueIntent, leader, { queue: { targetCommit: 'c'.repeat(40), targetTree: 'd'.repeat(40), verifiedAt: 'now' } });
  const queue = queueReceipt.result.entity;
  assert.equal(queue.status, 'queued');
  assert.deepEqual(f.engine.execute({ ...queueIntent, expectedRevision: f.r().revision }, leader, { queue: { targetCommit: 'e'.repeat(40), targetTree: 'f'.repeat(40), verifiedAt: 'new observation' } }), queueReceipt);
  const integrationCheck = f.verify('integration', queue.id, 'combination');
  const inapplicable = f.verify('integration', queue.id, 'nonexistent platform', 'not_applicable', 'This target has no implementation for that platform');
  assert.throws(() => f.run('_record_integration', { integrationId: queue.id, targetCommit: 'e'.repeat(40), targetTree: queue.targetTree, verificationIds: [integrationCheck.id], verifiedAt: 'now' }, runtime), code('BASELINE_CHANGED'));
  f.run('record_integration', { integrationId: queue.id, verificationIds: [integrationCheck.id, inapplicable.id] }, leader, {}, { integration: { targetCommit: queue.targetCommit, targetTree: queue.targetTree, verifiedAt: 'later' } });
  f.run('complete_story', { storyId: story.id, summary: 'Integrated and combination checked' });
  const overall = f.verify('requirement', f.requirementId, 'Requirement works'); f.finish('delivery', null, [integrationCheck.id, inapplicable.id, overall.id]);
  const final = f.r().artifacts.find(a => a.stageId === f.stage('delivery').id);
  f.run('deliver_requirement', { summary: 'Real target snapshot supplied by host', artifactIds: [final.id], verificationIds: [overall.id] });
  assert.equal(f.r().status, 'delivered');
  f.run('_stale_integration', { integrationId: queue.id, reason: 'Host observed a changed target' }, runtime);
  assert.equal(f.r().status, 'active'); assert.equal(f.r().integrations[0].status, 'stale');
  assert.throws(() => f.run('deliver_requirement', { summary: 'Cannot reuse old target', artifactIds: [final.id], verificationIds: [overall.id] }), code('DEPENDENCY_UNMET'));
});

test('query receipts, bounded pagination and precise detail views expose persisted facts without state changes', t => {
  const f = setup(t); f.finish('scope');
  const revision = f.r().revision;
  const contract = f.engine.query({ view: 'contract', action: 'submit_task' }); assert.equal(contract.result.action, 'submit_task');
  assert.equal(f.engine.query({ view: 'templates' }).result.templates[0].id, 'keystone-default');
  const overview = f.engine.query({ view: 'overview', limit: 1 }); assert.equal(overview.result.total, 1); assert.equal(overview.result.hasMore, false);
  const page = f.engine.query({ view: 'history', requirementId: f.requirementId, limit: 1 }); assert.equal(page.result.hasMore, true); assert.equal(page.result.history.length, 1);
  const artifact = f.r().artifacts[0];
  assert.equal(f.engine.query({ view: 'artifact', requirementId: f.requirementId, artifactId: artifact.id }).result.artifact.content, 'Verified result');
  const report = f.r().reports[0]; assert.equal(f.engine.query({ view: 'report', requirementId: f.requirementId, reportId: report.id }).result.report.id, report.id);
  assert.equal(f.r().revision, revision);
});

for (const stopReason of ['max-tokens', 'refusal']) test(`native terminal ${stopReason} releases responsibility as failed, not unknown`, t => {
  const f = setup(t); const story = f.story('A'); f.shared(); const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id });
  const task = f.task(s.id), attempt = f.reserve(task.id);
  f.run('_settle_attempt', { attemptId: attempt.id, stopReason, output: 'Native explicit terminal evidence' }, runtime);
  assert.equal(f.r().attempts[0].status, 'failed'); assert.equal(f.r().attempts[0].stopReason, stopReason);
  assert.equal(f.r().tasks[0].status, 'planned'); assert.equal(f.reserve(task.id).ordinal, 2);
});

test('a new failed check invalidates full-Story prerequisites but not unrelated or already-attained milestone dependencies', t => {
  const f = setup(t); const source = f.story('Source'), dependent = f.story('Dependent'), unrelated = f.story('Unrelated'), milestone = f.story('Milestone');
  f.run('add_dependency', { kind: 'story', fromId: dependent.id, toId: source.id });
  f.run('add_dependency', { kind: 'story', fromId: milestone.id, toId: source.id, stageKey: 'implementation' }); f.shared();
  const sourceImpl = f.stage('implementation', source.id); f.run('start_stage', { stageId: sourceImpl.id });
  const sourceTask = f.task(sourceImpl.id); const taskChecks = f.accept(sourceTask.id); f.finish('implementation', source.id, taskChecks);
  const sourceCheck = f.verify('story', source.id, 'Source works'); f.finish('validation', source.id, [sourceCheck.id]); f.run('complete_story', { storyId: source.id, summary: 'Completed on current evidence' });
  for (const story of [dependent, unrelated, milestone]) f.run('start_stage', { stageId: f.stage('implementation', story.id).id });
  const blocked = f.task(f.stage('implementation', dependent.id).id);
  const independentTask = f.task(f.stage('implementation', unrelated.id).id, { readOnly: true });
  const milestoneTask = f.task(f.stage('implementation', milestone.id).id, { readOnly: true });
  const oldContent = f.stage('validation', source.id).contentVersion;
  const failed = f.verify('story', source.id, 'Source works', 'not_run');
  assert.equal(failed.targetVersion, f.r().stories.find(s => s.id === source.id).version);
  assert.equal(f.stage('validation', source.id).contentVersion, oldContent);
  assert.throws(() => f.reserve(blocked.id), error => ['DEPENDENCY_UNMET', 'STAGE_BLOCKED'].includes(error.code));
  f.reserve(independentTask.id); f.reserve(milestoneTask.id);
});

test('a failed task check after Story completion blocks dependent Story dispatch', t => {
  const f = setup(t); const source = f.story('Source'), dependent = f.story('Dependent');
  f.run('add_dependency', { kind: 'story', fromId: dependent.id, toId: source.id }); f.shared();
  const stage = f.stage('implementation', source.id); f.run('start_stage', { stageId: stage.id });
  const task = f.task(stage.id); const checks = f.accept(task.id); f.finish('implementation', source.id, checks);
  const storyCheck = f.verify('story', source.id, 'Source works'); f.finish('validation', source.id, [storyCheck.id]); f.run('complete_story', { storyId: source.id, summary: 'Completed' });
  f.run('start_stage', { stageId: f.stage('implementation', dependent.id).id }); const dependentTask = f.task(f.stage('implementation', dependent.id).id);
  const contentVersion = f.stage('implementation', source.id).contentVersion;
  f.verify('task', task.id, 'Task works', 'failed');
  assert.equal(f.stage('implementation', source.id).contentVersion, contentVersion);
  assert.throws(() => f.reserve(dependentTask.id), error => ['DEPENDENCY_UNMET', 'STAGE_BLOCKED'].includes(error.code));
});

test('HEAD rebind invalidates only related Story proofs; first planning bind does not bump baseline versions', t => {
  const f = setup(t); const a = f.story('A'), b = f.story('B'); f.shared();
  const workspace = { path: '/project/a', repository: '/project', commonDir: '/project/.git', branch: 'a', head: 'a'.repeat(40), verifiedAt: 'now' };
  f.run('_bind_workspace', { storyId: a.id, workspace }, runtime);
  assert.equal(f.r().stories.find(s => s.id === a.id).version, 1);
  f.finish('implementation', a.id); const proof = f.verify('story', a.id, 'A works'); f.finish('validation', a.id, [proof.id]); f.run('complete_story', { storyId: a.id, summary: 'A baseline complete' });
  f.run('start_stage', { stageId: f.stage('implementation', b.id).id }); const unrelated = f.task(f.stage('implementation', b.id).id, { readOnly: true });
  const bVersion = f.stage('implementation', b.id).contentVersion;
  f.run('_bind_workspace', { storyId: a.id, workspace: { ...workspace, head: 'b'.repeat(40), verifiedAt: 'later' } }, runtime);
  assert.equal(f.r().stories.find(s => s.id === a.id).version, 2);
  assert.equal(f.r().stories.find(s => s.id === a.id).needsReassessment, true);
  assert.equal(f.stage('implementation', b.id).contentVersion, bVersion);
  assert.throws(() => f.run('complete_story', { storyId: a.id, summary: 'Must not reuse old HEAD proof' }), code('STAGE_BLOCKED'));
  f.reserve(unrelated.id);
});

test('host-facts public actions cannot mutate a delivered requirement before explicit reopen', t => {
  const f = setup(t); const optional = f.run('add_story', { ...boundary('Optional'), required: false }).result.entity;
  f.shared(); const overall = f.verify('requirement', f.requirementId, 'Requirement works'); f.finish('delivery', null, [overall.id]);
  const final = f.r().artifacts.find(a => a.stageId === f.stage('delivery').id); f.run('deliver_requirement', { summary: 'Delivered', artifactIds: [final.id], verificationIds: [overall.id] });
  const workspace = { path: '/project/a', repository: '/project', commonDir: '/project/.git', branch: 'a', head: 'a'.repeat(40), verifiedAt: 'now' };
  assert.throws(() => f.run('bind_workspace', { storyId: optional.id, path: workspace.path }, leader, {}, { workspace }), code('STAGE_BLOCKED'));
  assert.equal(f.r().status, 'delivered');
});

test('trusted user recovery can decide and take over from a different real session, but cannot plan before takeover', t => {
  const f = setup(t, { mode: 'every_stage' }); f.finish('scope', null, [], false);
  const newcomer = { kind: 'user', sessionId: 'recovery-session', commandId: 'recovery-command' };
  const cp = f.r().checkpoints[0];
  f.run('checkpoint_decide', { checkpointId: cp.id, reportId: cp.reportId, reportVersion: cp.reportVersion, decision: 'approved', reason: 'Real user reviewed the saved report' }, newcomer);
  assert.equal(f.stage('scope').status, 'completed');
  assert.throws(() => f.run('add_story', boundary('Not yet leader'), newcomer), code('NOT_LEADER'));
  f.run('transfer_leader', { newSessionId: newcomer.sessionId, reason: 'Explicit user recovery takeover' }, newcomer);
  f.run('add_story', boundary('Recovered'), { kind: 'agent', sessionId: newcomer.sessionId });
  assert.equal(f.r().leaderSessionId, newcomer.sessionId);
  assert.throws(() => f.run('add_story', boundary('Old leader')), code('NOT_LEADER'));
});

test('task dependency outputs are frozen in Attempt input and stale late results cannot be reused', t => {
  const f = setup(t); const a = f.story('A'), b = f.story('B'); f.shared();
  for (const story of [a, b]) f.run('start_stage', { stageId: f.stage('implementation', story.id).id });
  const source = f.task(f.stage('implementation', a.id).id); f.accept(source.id);
  const dependent = f.task(f.stage('implementation', b.id).id, { dependencies: [source.id] });
  const attempt = f.reserve(dependent.id);
  assert.equal(attempt.inputVersion.dependencyVersions[0].taskId, source.id);
  f.run('update_task', { taskId: source.id, goal: 'Corrected upstream result contract', reason: 'Explicit input change' });
  f.run('_settle_attempt', { attemptId: attempt.id, stopReason: 'completed', output: 'Result based on obsolete source' }, runtime);
  assert.equal(f.r().tasks.find(t => t.id === dependent.id).status, 'planned');
  assert.equal(f.r().tasks.find(t => t.id === dependent.id).needsReassessment, true);
  assert.equal(f.r().artifacts.at(-1).applicable, false);
});

test('task prerequisites cannot point into an activity that must wait for the blocked task activity', t => {
  const f = setup(t); const story = f.story('A'); f.shared();
  const early = f.task(f.stage('implementation', story.id).id), late = f.task(f.stage('validation', story.id).id);
  const revision = f.r().revision;
  assert.throws(() => f.run('add_dependency', { kind: 'task', fromId: early.id, toId: late.id }), code('DEPENDENCY_UNMET'));
  assert.equal(f.r().revision, revision);
});

test('same-store requirements share write ownership and a native child id cannot be reserved twice', t => {
  const first = setup(t), second = setup(t, { store: first.store });
  const a = first.story('A'), b = second.story('B'); first.shared(); second.shared();
  first.run('start_stage', { stageId: first.stage('implementation', a.id).id });
  second.run('start_stage', { stageId: second.stage('implementation', b.id).id });
  const writer = first.task(first.stage('implementation', a.id).id);
  const otherWriter = second.task(second.stage('implementation', b.id).id);
  const reader = second.task(second.stage('implementation', b.id).id, { readOnly: true });
  const active = first.reserve(writer.id);
  first.run('_attempt_status', { attemptId: active.id, status: 'unknown', reason: 'Uncertain native acknowledgement' }, runtime);
  assert.throws(() => second.reserve(otherWriter.id), code('WORKSPACE_BUSY'));
  assert.throws(() => second.reserve(reader.id, { childSessionId: active.childSessionId }), code('INVALID_INPUT'));
  second.reserve(reader.id);
});

test('an N/A request cannot acquire tasks without explicit reopen and retains the old user report', t => {
  const f = setup(t, { mode: 'every_stage' }); f.finish('scope');
  f.run('skip_stage', { stageId: f.stage('design').id, reason: 'Initially N/A' });
  const original = f.r().reports.at(-1);
  assert.throws(() => f.task(f.stage('design').id), code('STAGE_BLOCKED'));
  f.run('reopen_stage', { stageId: f.stage('design').id, reason: 'Design work is now applicable' });
  f.task(f.stage('design').id);
  assert.deepEqual(f.r().reports.find(r => r.id === original.id), original);
  assert.equal(f.stage('design').skipRequested, false);
});

test('dispatch refuses an oversized complete boundary catalog rather than silently losing other Story scopes', t => {
  const f = setup(t); const own = f.story('Own');
  for (let n = 0; n < 9; n++) f.run('add_story', { ...boundary(`Neighbor${n}`), scope: 'x'.repeat(60000) });
  f.shared(); const stage = f.stage('implementation', own.id); f.run('start_stage', { stageId: stage.id }); const task = f.task(stage.id);
  assert.throws(() => f.engine.query({ view: 'context', requirementId: f.requirementId, taskId: task.id }), code('INPUT_TOO_LARGE'));
  const revision = f.r().revision;
  assert.throws(() => f.reserve(task.id), code('INPUT_TOO_LARGE'));
  assert.equal(f.r().revision, revision); assert.equal(f.r().attempts.length, 0);
});

test('full Story prerequisites recursively recheck an already-completed Task-free intermediate Story', t => {
  const f = setup(t); const source = f.story('Source'), middle = f.story('Middle'), consumer = f.story('Consumer');
  f.run('add_dependency', { kind: 'story', fromId: middle.id, toId: source.id });
  f.run('add_dependency', { kind: 'story', fromId: consumer.id, toId: middle.id }); f.shared();
  for (const story of [source, middle]) {
    f.finish('implementation', story.id); const check = f.verify('story', story.id, `${story.title} works`);
    f.finish('validation', story.id, [check.id]); f.run('complete_story', { storyId: story.id, summary: 'Local and prerequisite proof valid' });
  }
  f.run('start_stage', { stageId: f.stage('implementation', consumer.id).id });
  const task = f.task(f.stage('implementation', consumer.id).id);
  f.verify('story', source.id, 'Source works', 'failed');
  assert.throws(() => f.reserve(task.id), code('DEPENDENCY_UNMET'));
});

test('new upstream output cannot be hidden by repeating completion of an old accepted dependent result', t => {
  const f = setup(t); const a = f.story('Source'), b = f.story('Consumer'); f.shared();
  for (const story of [a, b]) f.run('start_stage', { stageId: f.stage('implementation', story.id).id });
  const source = f.task(f.stage('implementation', a.id).id); f.accept(source.id);
  const dependent = f.task(f.stage('implementation', b.id).id, { dependencies: [source.id] }); const checks = f.accept(dependent.id);
  f.finish('implementation', b.id, checks); const storyCheck = f.verify('story', b.id, 'Consumer works'); f.finish('validation', b.id, [storyCheck.id]);
  f.run('complete_story', { storyId: b.id, summary: 'Initial completion was valid' });
  f.artifact(f.stage('implementation', a.id).id, source.id);
  assert.throws(() => f.run('complete_story', { storyId: b.id, summary: 'Must recheck actual task dependencies' }), error => ['DEPENDENCY_UNMET', 'STAGE_BLOCKED'].includes(error.code));
});

test('a real SQLite reopen preserves linked core entities, paused ownership and the exact frozen execution context', t => {
  const directory = mkdtempSync(join(tmpdir(), 'keystone-core-'));
  const filename = join(directory, 'facts.sqlite'); let store = new SqliteStore(filename);
  try {
    const f = setup(t, { store }); const story = f.story('Durable Story'); f.shared();
    const stage = f.stage('implementation', story.id); f.run('start_stage', { stageId: stage.id });
    const task = f.task(stage.id, { skills: [{ name: 'method', version: '3' }] });
    const attempt = f.reserve(task.id, { runtimeEpoch: 'pid:origin' });
    f.run('_attempt_status', { attemptId: attempt.id, status: 'unknown', reason: 'No conclusive native acknowledgement' }, runtime);
    const artifact = f.artifact(stage.id, task.id);
    const issue = f.run('record_issue', { taskId: task.id, title: 'Boundary question', detail: 'Needs coordination', severity: 'advisory', owner: 'leader' }).result.entity;
    f.run('record_decision', { title: 'Ownership clarified', reason: 'Examined actual contract', decision: 'Keep runtime outside this Story', storyIds: [story.id], taskIds: [task.id] });
    const cancelled = f.task(stage.id); f.run('cancel_task', { taskId: cancelled.id, reason: 'Responsibility merged into existing task' });
    f.run('set_paused', { paused: true, reason: 'Wait for necessary input, not a stop proof' });
    const before = f.r(); store.close(); store = new SqliteStore(filename);
    const engine = new KeystoneEngine(store);
    const after = engine.query({ view: 'requirement', requirementId: f.requirementId }).result.requirement;
    assert.deepEqual(after, before);
    assert.equal(after.status, 'paused'); assert.equal(after.attempts[0].status, 'unknown');
    assert.equal(after.attempts[0].runtimeEpoch, 'pid:origin');
    assert.equal(after.attempts[0].inputContext.story.scope, 'Durable Story responsibility');
    assert.deepEqual(after.attempts[0].skills, [{ name: 'method', version: '3' }]);
    assert.equal(after.issues[0].id, issue.id); assert.equal(after.decisions[0].taskIds[0], task.id);
    assert.equal(after.tasks.find(t => t.id === cancelled.id).status, 'cancelled');
    assert.equal(engine.query({ view: 'artifact', requirementId: f.requirementId, artifactId: artifact.id }).result.artifact.content, 'Verified result');
    assert.equal(engine.query({ view: 'attempt', requirementId: f.requirementId, attemptId: attempt.id }).result.attempt.inputVersion.taskVersion, 1);
    assert.ok(engine.query({ view: 'history', requirementId: f.requirementId }).result.total > 10);
  } finally {
    store.close();
    assert.equal(resolve(directory), directory); assert.ok(directory.startsWith(join(tmpdir(), 'keystone-core-')));
    rmSync(directory, { recursive: true, force: true });
  }
});

test('C1: old Task versions and non-submitted artifacts cannot cover a current result or human checkpoint', t => {
  const f = setup(t, { mode: 'every_stage' }); const story = f.story('A'); f.shared();
  const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id }); const task = f.task(s.id);
  f.accept(task.id); const old = f.r().artifacts.find(a => a.taskId === task.id);
  f.run('update_task', { taskId: task.id, goal: 'Version two result', reason: 'Corrected input boundary' });
  const current = f.artifact(s.id, task.id), unsubmitted = f.artifact(s.id, task.id);
  f.run('submit_task', { taskId: task.id, summary: 'Only this exact result is submitted', artifactIds: [current.id] });
  f.run('review_task', { taskId: task.id, decision: 'accepted', summary: 'Version two checked', checks: [{ criterion: 'Task works', result: 'passed', evidence: 'Current submitted artifact inspected' }] });
  const verifications = f.r().verifications.filter(v => v.targetId === task.id && v.targetVersion === 2).map(v => v.id);
  const report = artifactIds => f.run('report_stage', { stageId: s.id, summary: 'Exact current result', results: 'Version two', artifactIds, verificationIds: verifications, risks: [], nextSteps: 'User review' });
  assert.throws(() => report([old.id]), code('MISSING_ARTIFACT'));
  assert.throws(() => report([unsubmitted.id]), code('MISSING_ARTIFACT'));
  assert.throws(() => report([current.id, old.id]), code('MISSING_ARTIFACT'));
  report([current.id]); f.run('advance_stage', { stageId: s.id }); f.approve(s.id);
  assert.equal(f.stage('implementation', story.id).status, 'completed');
  assert.deepEqual(f.r().reports.at(-1).artifactIds, [current.id]);
  assert.ok(f.r().artifacts.some(a => a.id === old.id));
});

for (const stopReason of ['failed', 'interrupted']) test(`C1: ${stopReason} Attempt output cannot leak into a same-version retry submission`, t => {
  const f = setup(t); const story = f.story('A'); f.shared(); const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id });
  const task = f.task(s.id), first = f.reserve(task.id), firstChild = { kind: 'agent', sessionId: first.childSessionId };
  const old = f.run('register_artifact', { stageId: s.id, taskId: task.id, kind: 'document', title: 'Old partial file', uri: 'file:///old' }, firstChild).result.entity;
  f.run('submit_task', { taskId: task.id, attemptId: first.id, summary: 'Partial', artifactIds: [old.id] }, firstChild);
  f.run('_settle_attempt', { attemptId: first.id, stopReason, output: 'Old unsuccessful output' }, runtime);
  const oldOutput = f.r().artifacts.at(-1);
  const second = f.reserve(task.id), secondChild = { kind: 'agent', sessionId: second.childSessionId };
  const current = f.run('register_artifact', { stageId: s.id, taskId: task.id, kind: 'document', title: 'Current file', uri: 'file:///current' }, secondChild).result.entity;
  f.run('_settle_attempt', { attemptId: second.id, stopReason: 'completed', output: 'Current output' }, runtime);
  const currentOutput = f.r().artifacts.at(-1);
  const savedTask = f.r().tasks.find(t => t.id === task.id);
  assert.equal(savedTask.version, 1);
  assert.deepEqual(new Set(savedTask.submittedArtifactIds), new Set([current.id, currentOutput.id]));
  assert.equal(oldOutput.applicable, false);
  f.run('review_task', { taskId: task.id, decision: 'accepted', summary: 'Current retry checked', checks: [{ criterion: 'Task works', result: 'passed', evidence: 'Current files and output' }] });
  const verifications = f.r().verifications.filter(v => v.targetId === task.id).map(v => v.id);
  assert.throws(() => f.run('report_stage', { stageId: s.id, summary: 'Not current', results: 'Old output only', artifactIds: [old.id], verificationIds: verifications, risks: [], nextSteps: 'Cannot pass' }), code('MISSING_ARTIFACT'));
  f.run('report_stage', { stageId: s.id, summary: 'Current retry only', results: 'Expected output', artifactIds: [currentOutput.id], verificationIds: verifications, risks: [], nextSteps: 'Continue' });
  f.run('advance_stage', { stageId: s.id }); assert.equal(f.stage('implementation', story.id).status, 'completed');
});

test('C1: explicit reuse registers a new current reference and does not erase old Attempt history', t => {
  const f = setup(t); const story = f.story('A'); f.shared(); const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id });
  const task = f.task(s.id), attempt = f.reserve(task.id);
  const old = f.run('register_artifact', { stageId: s.id, taskId: task.id, kind: 'document', title: 'Partial', uri: 'file:///reused' }, { kind: 'agent', sessionId: attempt.childSessionId }).result.entity;
  f.run('_settle_attempt', { attemptId: attempt.id, stopReason: 'failed', output: 'Preserved failure' }, runtime);
  assert.throws(() => f.run('submit_task', { taskId: task.id, summary: 'Cannot silently reuse partial', artifactIds: [old.id] }), code('MISSING_ARTIFACT'));
  const fresh = f.run('register_artifact', { stageId: s.id, taskId: task.id, kind: 'document', title: 'Explicitly reassessed reference', uri: old.uri, content: 'Rechecked against current inputs' }).result.entity;
  f.run('submit_task', { taskId: task.id, summary: 'Reassessed manual result', artifactIds: [fresh.id] });
  f.run('review_task', { taskId: task.id, decision: 'accepted', summary: 'New reference inspected', checks: [{ criterion: 'Task works', result: 'passed', evidence: 'Explicit current reference' }] });
  assert.notEqual(fresh.id, old.id); assert.equal(f.r().artifacts.find(a => a.id === old.id).uri, old.uri);
  assert.deepEqual(f.r().tasks[0].submittedArtifactIds, [fresh.id]);
});

for (const field of ['goal', 'shared']) test(`C2: current shared Task must reassess changed ${field}, while historic shared results and unrelated Story continue`, t => {
  const f = setup(t); const optional = f.run('add_story', { ...boundary('Independent'), required: false }).result.entity;
  const scope = f.stage('scope'); f.run('start_stage', { stageId: scope.id }); const historic = f.task(scope.id); const historicChecks = f.accept(historic.id);
  f.finish('scope', null, historicChecks); f.run('skip_stage', { stageId: f.stage('design').id, reason: 'No extra design' });
  const independentStage = f.stage('implementation', optional.id); f.run('start_stage', { stageId: independentStage.id });
  const independent = f.task(independentStage.id, { readOnly: true, dependencies: [historic.id] }), independentAttempt = f.reserve(independent.id);
  const delivery = f.stage('delivery'); f.run('start_stage', { stageId: delivery.id }); const current = f.task(delivery.id, { readOnly: true }), attempt = f.reserve(current.id);
  const before = f.stage('scope'); const independentBefore = f.stage('implementation', optional.id);
  f.run('update_requirement', { [field]: `Updated ${field}`, reason: 'Current shared baseline changed',
    unaffected: [{ storyId: optional.id, reason: 'Independent Story does not use the changed shared field' }] });
  assert.equal(f.r().tasks.find(t => t.id === current.id).needsReassessment, true);
  assert.equal(f.r().tasks.find(t => t.id === historic.id).needsReassessment, false);
  assert.equal(f.stage('scope').contentVersion, before.contentVersion); assert.equal(f.stage('scope').status, 'completed');
  assert.equal(f.stage('implementation', optional.id).contentVersion, independentBefore.contentVersion);
  f.run('_settle_attempt', { attemptId: attempt.id, stopReason: 'completed', output: 'Shared old input result' }, runtime);
  assert.equal(f.r().artifacts.at(-1).applicable, false); assert.equal(f.r().tasks.find(t => t.id === current.id).status, 'planned');
  f.run('_settle_attempt', { attemptId: independentAttempt.id, stopReason: 'completed', output: 'Unrelated valid result' }, runtime);
  assert.equal(f.r().tasks.find(t => t.id === independent.id).status, 'submitted');
  f.run('review_task', { taskId: independent.id, decision: 'accepted', summary: 'Historic prerequisite still valid', checks: [{ criterion: 'Task works', result: 'passed', evidence: 'Unchanged Story boundary' }] });
});

test('C2: a task-free shared checkpoint is invalidated by a new overall baseline', t => {
  const f = setup(t, { mode: 'every_stage' });
  f.finish('scope', null, [], false);
  const before = f.stage('scope'), checkpoint = f.r().checkpoints.at(-1);
  f.run('update_requirement', { shared: 'Incompatible new shared input', reason: 'Current scope report must be reassessed' });
  assert.ok(f.stage('scope').contentVersion > before.contentVersion);
  assert.equal(f.stage('scope').status, 'active');
  assert.throws(() => f.run('checkpoint_decide', { checkpointId: checkpoint.id, reportId: checkpoint.reportId,
    reportVersion: checkpoint.reportVersion, decision: 'approved', reason: 'Old report cannot approve new input' }, user), code('STAGE_BLOCKED'));
  assert.equal(f.r().checkpoints.find(row => row.id === checkpoint.id).decision, 'pending');
});

test('C3: a shared intermediate review after Story implementation must not wait for whole Story completion', t => {
  const template = { id: 'interleaved', version: '1', stages: [
    { stageKey: 'scope', scope: 'requirement', title: 'Scope', requiredArtifacts: ['document'] },
    { stageKey: 'implementation', scope: 'story', title: 'Implementation', dependsOn: ['scope'] },
    { stageKey: 'review', scope: 'requirement', title: 'Shared review', dependsOn: ['implementation'], requiredArtifacts: ['document'] },
    { stageKey: 'validation', scope: 'story', title: 'Validation', dependsOn: ['review'] },
    { stageKey: 'delivery', scope: 'requirement', title: 'Delivery', dependsOn: ['validation'], requiredArtifacts: ['document'] },
  ] };
  const f = setup(t, { template }); const story = f.story('A'); f.finish('scope'); f.finish('implementation', story.id);
  assert.notEqual(f.r().stories[0].status, 'completed'); f.finish('review');
  const check = f.verify('story', story.id, 'A works'); f.finish('validation', story.id, [check.id]);
  f.run('complete_story', { storyId: story.id, summary: 'Local activities and shared review complete' });
  const overall = f.verify('requirement', f.requirementId, 'Requirement works'); f.finish('delivery', null, [overall.id]);
  const final = f.r().artifacts.find(a => a.stageId === f.stage('delivery').id);
  f.run('deliver_requirement', { summary: 'Interleaved workflow delivered', artifactIds: [final.id], verificationIds: [overall.id] });
  assert.equal(f.r().status, 'delivered');
});

test('C3: only explicit terminal policy waits for completed Stories, while overall delivery always requires them', t => {
  assert.deepEqual(DEFAULT_TEMPLATE.stages.filter(s => s.requiresStoriesCompleted).map(s => s.stageKey), ['delivery']);
  const template = { id: 'not-implicitly-terminal', version: '1', stages: [
    { stageKey: 'scope', scope: 'requirement', title: 'Scope', requiredArtifacts: ['document'] },
    { stageKey: 'build', scope: 'story', title: 'Build', dependsOn: ['scope'] },
    { stageKey: 'delivery', scope: 'requirement', title: 'Intermediate join despite its name', dependsOn: ['build'], requiredArtifacts: ['document'] },
  ] };
  const f = setup(t, { template }); const story = f.story('A'); f.finish('scope'); f.finish('build', story.id);
  f.run('start_stage', { stageId: f.stage('delivery').id }); assert.equal(f.stage('delivery').requiresStoriesCompleted, false);
  assert.throws(() => f.run('deliver_requirement', { summary: 'Whole Story is not complete', artifactIds: [], verificationIds: [] }), code('DEPENDENCY_UNMET'));
  const explicit = structuredClone(template); explicit.id = 'explicit-terminal'; explicit.stages.at(-1).requiresStoriesCompleted = true;
  const g = setup(t, { template: explicit }); const second = g.story('B'); g.finish('scope'); g.finish('build', second.id);
  assert.throws(() => g.run('start_stage', { stageId: g.stage('delivery').id }), code('DEPENDENCY_UNMET'));
});

test('C4: a 59-node double-diamond workflow completes add_story within a bounded child process', () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const script = `
    import {SqliteStore} from './src/store.js'; import {KeystoneEngine} from './src/engine.js';
    const store=new SqliteStore(':memory:'); const engine=new KeystoneEngine(store); const actor={kind:'agent',sessionId:'leader'};
    const base={title:'x',goal:'x',scope:'x',nonGoals:[],acceptance:['x'],qualityChecks:[]};
    const stages=[{stageKey:'root',scope:'requirement',title:'root',requiredArtifacts:['document']}]; let previous=['root'];
    for(let n=0;n<29;n++){const keys=['a'+n,'b'+n];for(const key of keys){const scope=n===28&&key===keys[1]?'story':'requirement';stages.push({stageKey:key,scope,title:key,dependsOn:previous,...(scope==='requirement'?{requiredArtifacts:['document']}:{})});}previous=keys;}
    const start=performance.now(); const created=engine.execute({action:'create_requirement',requestId:'create',data:{...base,policy:{mode:'autonomous',checkpoints:[]},delivery:{kind:'documents',target:'docs'},template:{id:'diamond',version:'1',stages}}},actor);
    const added=engine.execute({action:'add_story',requirementId:created.requirementId,expectedRevision:created.revision,requestId:'story',data:base},actor);
    console.log(JSON.stringify({revision:added.revision,stages:added.result.requirement.stages.length,elapsedMs:performance.now()-start}));store.close();
  `;
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd: root, timeout: 1500, encoding: 'utf8' });
  assert.equal(result.error?.code, undefined, `DAG processing exceeded budget: ${result.error?.message}`);
  assert.equal(result.status, 0, result.stderr); const resultData = JSON.parse(result.stdout.trim());
  assert.equal(resultData.revision, 2); assert.equal(resultData.stages, 59); assert.ok(resultData.elapsedMs < 1400);
});

test('C4: a 40-task accepted double-diamond graph stays bounded and rechecks changed evidence', () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const script = `
    import {SqliteStore} from './src/store.js'; import {KeystoneEngine} from './src/engine.js';
    const store=new SqliteStore(':memory:'); const engine=new KeystoneEngine(store); const actor={kind:'agent',sessionId:'leader'};
    const base={title:'x',goal:'x',scope:'x',nonGoals:[],acceptance:['x'],qualityChecks:[]};let serial=0;
    const created=engine.execute({action:'create_requirement',requestId:String(++serial),data:{...base,policy:{mode:'autonomous',checkpoints:[]},delivery:{kind:'documents',target:'docs'}}},actor);
    const requirementId=created.requirementId; const read=()=>engine.query({view:'requirement',requirementId}).result.requirement;
    const run=(action,data)=>engine.execute({action,data,requirementId,expectedRevision:read().revision,requestId:String(++serial)},actor);
    const stageId=read().stages.find(s=>s.stageKey==='scope').id;run('start_stage',{stageId});let previous=[],first;
    for(let layer=0;layer<20;layer++){const next=[];for(let column=0;column<2;column++){
      const task=run('add_task',{...base,stageId,inputs:'current',outputs:'result',assignee:'reviewer',readOnly:true,dependencies:previous}).result.entity;first??=task;
      const artifact=run('register_artifact',{stageId,taskId:task.id,kind:'document',title:'result',uri:'inline:result'}).result.entity;
      run('submit_task',{taskId:task.id,summary:'current',artifactIds:[artifact.id]});
      run('review_task',{taskId:task.id,decision:'accepted',summary:'checked',checks:[{criterion:'x',result:'passed',evidence:'actual result'}]});next.push(task.id);
    }previous=next;}
    if(read().tasks.length!==40)throw new Error('missing tasks');
    const consumer=run('add_task',{...base,stageId,inputs:'current',outputs:'result',assignee:'reviewer',readOnly:true,dependencies:previous}).result.entity;
    run('record_verification',{targetType:'task',targetId:first.id,targetVersion:1,check:'x',result:'failed',basis:'tool_run',evidence:'later failed check'});
    let blocked=false;try{engine.execute({action:'_reserve_attempt',requirementId,expectedRevision:read().revision,requestId:String(++serial),data:{taskId:consumer.id,childSessionId:'child',parentSessionId:'leader',provider:'spawn',projectRoot:'/project',cwd:'/project',baseline:{}}},{kind:'runtime',sessionId:'leader'});}catch(error){if(error.code!=='DEPENDENCY_UNMET')throw error;blocked=true;}
    if(!blocked)throw new Error('stale validation proof leaked across operations');store.close();console.log('bounded accepted task DAG');`;
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd: root, encoding: 'utf8', timeout: 2500 });
  assert.equal(result.error, undefined, `Task DAG processing exceeded budget: ${result.error?.message}`);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /bounded accepted task DAG/);
});

test('release delivery requires a current release record and an external-record verification', t => {
  const f = setup(t, { delivery: { kind: 'release', target: 'release-2026.11' } });
  f.finish('scope'); f.run('skip_stage', { stageId: f.stage('design').id, reason: 'No shared design' });
  const overall = f.verify('requirement', f.requirementId, 'Requirement works', 'passed', undefined, 'agent_report');
  const delivery = f.stage('delivery'); f.run('start_stage', { stageId: delivery.id });
  const record = f.artifact(delivery.id, null, 'release-record');
  f.finish('delivery', null, [overall.id]);
  const deliveryArtifact = f.r().artifacts.find(artifact => artifact.stageId === delivery.id && artifact.kind === 'delivery-record');
  assert.throws(() => f.run('deliver_requirement', { summary: 'Release delivered', artifactIds: [deliveryArtifact.id], verificationIds: [overall.id] }), code('MISSING_ARTIFACT'));
  assert.throws(() => f.run('deliver_requirement', { summary: 'Release delivered', artifactIds: [record.id], verificationIds: [overall.id] }), code('CHECK_FAILED'));
});

test('release delivery records the external fact without inventing a deployment state', t => {
  const f = setup(t, { delivery: { kind: 'release', target: 'release-2026.11' } });
  f.finish('scope'); f.run('skip_stage', { stageId: f.stage('design').id, reason: 'No shared design' });
  const overall = f.verify('requirement', f.requirementId, 'Requirement works');
  const external = f.verify('requirement', f.requirementId, 'Release release-2026.11', 'passed', undefined, 'external_record');
  const delivery = f.stage('delivery'); f.run('start_stage', { stageId: delivery.id });
  const record = f.artifact(delivery.id, null, 'release-record');
  f.finish('delivery', null, [overall.id, external.id]);
  f.run('deliver_requirement', { summary: 'Release 2026.11 published', artifactIds: [record.id], verificationIds: [overall.id, external.id] });
  assert.equal(f.r().status, 'delivered');
  assert.equal(f.r().delivery.kind, 'release');
  assert.equal(f.r().delivery.target, 'release-2026.11');
});

test('release rejects not_applicable and non-requirement release evidence', t => {
  const prepare = () => {
    const f = setup(t, { delivery: { kind: 'release', target: 'release-2026.11' } });
    f.finish('scope'); f.run('skip_stage', { stageId: f.stage('design').id, reason: 'No shared design' });
    const overall = f.verify('requirement', f.requirementId, 'Requirement works');
    const delivery = f.stage('delivery'); f.run('start_stage', { stageId: delivery.id });
    const record = f.artifact(delivery.id, null, 'release-record');
    const deliveryRecord = f.artifact(delivery.id, null, 'delivery-record');
    return { f, overall, delivery, record, deliveryRecord };
  };
  const na = prepare();
  const inapplicable = na.f.verify('requirement', na.f.requirementId, 'Release release-2026.11', 'not_applicable', 'External audit not run', 'external_record');
  na.f.finish('delivery', null, [na.overall.id, inapplicable.id]);
  assert.throws(() => na.f.run('deliver_requirement', { summary: 'Release delivered', artifactIds: [na.record.id], verificationIds: [na.overall.id, inapplicable.id] }), code('CHECK_FAILED'));
  const wrongTarget = prepare();
  const stageEvidence = wrongTarget.f.verify('stage', wrongTarget.delivery.id, 'Release release-2026.11', 'passed', undefined, 'external_record');
  wrongTarget.f.finish('delivery', null, [wrongTarget.overall.id, stageEvidence.id]);
  assert.throws(() => wrongTarget.f.run('deliver_requirement', { summary: 'Release delivered', artifactIds: [wrongTarget.record.id], verificationIds: [wrongTarget.overall.id] }), code('CHECK_FAILED'));
});

test('duplicate exemptions are rejected', t => {
  const f = setup(t); const story = f.story('A'); f.shared();
  f.run('start_stage', { stageId: f.stage('implementation', story.id).id }); f.task(f.stage('implementation', story.id).id);
  assert.throws(() => f.run('update_requirement', { shared: 'contract version two', reason: 'Duplicate exemption',
    unaffected: [{ storyId: story.id, reason: 'First claim' }, { storyId: story.id, reason: 'Second claim' }] }), code('INVALID_INPUT'));
});

test('trace truncates long checks and paginates consistently', t => {
  const f = setup(t); const long = 'x'.repeat(600);
  f.run('update_requirement', { acceptance: [long, 'second criterion'], reason: 'Long trace criteria' });
  const page = f.engine.query({ view: 'trace', requirementId: f.requirementId, limit: 1 }).result.trace;
  assert.equal(page.total, 2); assert.equal(page.rows.length, 1); assert.equal(page.rows[0].check.length, 512);
  assert.equal(page.rows[0].checkTruncated, true); assert.equal(page.hasMore, true); assert.equal(page.nextOffset, 1);
  const next = f.engine.query({ view: 'trace', requirementId: f.requirementId, limit: 1, offset: 1 }).result.trace;
  assert.equal(next.rows.length, 1); assert.equal(next.hasMore, false); assert.equal(next.nextOffset, null);
  const sum = value => value.summary.currentPassedChecks + value.summary.currentOther + value.summary.stale + value.summary.missing + value.summary.cancelled;
  assert.equal(sum(next), next.summary.total);
});

test('trace reports current, missing and stale acceptance evidence', t => {
  const f = setup(t); const story = f.story('A'); f.shared();
  const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id }); const task = f.task(s.id);
  f.verify('story', story.id, 'A works');
  const trace = () => f.engine.query({ view: 'trace', requirementId: f.requirementId }).result.trace;
  const row = (value, scope, targetId, check) => value.rows.find(item => item.scope === scope && item.targetId === targetId && item.check === check);
  let current = trace();
  assert.equal(row(current, 'story', story.id, 'A works').result, 'passed');
  assert.equal(row(current, 'story', story.id, 'A works').basis, 'tool_run');
  assert.equal(row(current, 'story', story.id, 'A works').current, true);
  assert.equal(row(current, 'requirement', f.requirementId, 'Requirement works').result, 'missing');
  assert.equal(row(current, 'task', task.id, 'Task works').result, 'missing');
  const cancelled = f.task(s.id); f.run('cancel_task', { taskId: cancelled.id, reason: 'Not needed' });
  current = trace();
  assert.equal(row(current, 'task', cancelled.id, 'Task works').targetStatus, 'cancelled');
  assert.equal(row(current, 'task', cancelled.id, 'Task works').current, false);
  assert.equal(current.summary.cancelled, 1);
  const sum = value => value.summary.currentPassedChecks + value.summary.currentOther + value.summary.stale + value.summary.missing + value.summary.cancelled;
  assert.equal(sum(current), current.summary.total);
  f.run('update_requirement', { shared: 'new contract', reason: 'Invalidate started Story' });
  current = trace();
  assert.equal(row(current, 'story', story.id, 'A works').current, false);
  assert.equal(current.summary.stale, 1);
  assert.equal(sum(current), current.summary.total);
});

test('C5: late-stage rework invalidates actual milestone/full-Story consumers, not an attained earlier milestone', t => {
  const f = setup(t); const source = f.story('Source'), early = f.story('Early'), late = f.story('Late'), full = f.story('Full'), independent = f.story('Independent');
  f.run('add_dependency', { kind: 'story', fromId: early.id, toId: source.id, stageKey: 'implementation' });
  f.run('add_dependency', { kind: 'story', fromId: late.id, toId: source.id, stageKey: 'validation' });
  f.run('add_dependency', { kind: 'story', fromId: full.id, toId: source.id }); f.shared();
  f.finish('implementation', source.id); const check = f.verify('story', source.id, 'Source works'); f.finish('validation', source.id, [check.id]);
  f.run('complete_story', { storyId: source.id, summary: 'Initial completion' });
  const tasks = new Map();
  for (const story of [early, late, full, independent]) { const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id }); tasks.set(story.id, f.task(s.id, { readOnly: true })); }
  const running = f.reserve(tasks.get(early.id).id); const before = f.stage('implementation', early.id), independentBefore = f.stage('implementation', independent.id);
  f.run('reopen_stage', { stageId: f.stage('validation', source.id).id, reason: 'Only later validation needs rework' });
  assert.equal(f.stage('implementation', early.id).contentVersion, before.contentVersion);
  assert.equal(f.r().tasks.find(t => t.id === tasks.get(early.id).id).needsReassessment, false);
  assert.equal(f.stage('implementation', independent.id).contentVersion, independentBefore.contentVersion);
  assert.equal(f.r().tasks.find(t => t.id === tasks.get(late.id).id).needsReassessment, true);
  assert.equal(f.r().tasks.find(t => t.id === tasks.get(full.id).id).needsReassessment, true);
  f.run('_settle_attempt', { attemptId: running.id, stopReason: 'completed', output: 'Early milestone still valid' }, runtime);
  assert.equal(f.r().tasks.find(t => t.id === tasks.get(early.id).id).status, 'submitted');
});

test('custom data templates work without upstream paths, fixed skill names or hardcoded stage keys', t => {
  const template = { id: 'custom', version: '7', stages: [
    { stageKey: 'plan', scope: 'requirement', title: 'Plan', requiredArtifacts: ['document'] },
    { stageKey: 'build', scope: 'story', title: 'Build', dependsOn: ['plan'], checks: ['build proof'] },
    { stageKey: 'finish', scope: 'requirement', title: 'Finish', dependsOn: ['build'], requiredArtifacts: ['document'] },
  ] };
  const f = setup(t, { template }); const story = f.story('Custom'); f.finish('plan');
  f.run('start_stage', { stageId: f.stage('build', story.id).id }); f.artifact(f.stage('build', story.id).id);
  f.report(f.stage('build', story.id).id);
  assert.throws(() => f.run('advance_stage', { stageId: f.stage('build', story.id).id }), code('CHECK_FAILED'));
  const stageCheck = f.verify('stage', f.stage('build', story.id).id, 'build proof');
  const storyCheck = f.verify('story', story.id, 'Custom works');
  f.report(f.stage('build', story.id).id, [stageCheck.id, storyCheck.id]); f.run('advance_stage', { stageId: f.stage('build', story.id).id });
  f.run('complete_story', { storyId: story.id, summary: 'Custom outcome met' });
  assert.equal(f.r().template.id, 'custom'); assert.equal(f.r().template.stages.length, 3);
  assert.deepEqual(DEFAULT_TEMPLATE.stages.map(s => s.stageKey), ['scope', 'design', 'implementation', 'validation', 'delivery']);
});

test('archive is limited to finished projects and preserves facts for cleanup', t => {
  const f = setup(t); const story = f.story('Story A'); f.shared();
  const implementation = f.stage('implementation', story.id); f.run('start_stage', { stageId: implementation.id });
  const task = f.task(implementation.id, { qualityChecks: ['quality check'] });
  const a = f.artifact(implementation.id, task.id);
  f.run('submit_task', { taskId: task.id, summary: 'Submitted', artifactIds: [a.id] });
  f.run('review_task', { taskId: task.id, decision: 'accepted', summary: 'Checked', checks: [
    { criterion: 'Task works', result: 'passed', evidence: 'Known expected result' },
    { criterion: 'quality check', result: 'not_applicable', evidence: '', reason: 'Document only' },
  ] });
  const taskVerifications = f.r().verifications.filter(v => v.targetId === task.id).map(v => v.id);
  f.finish('implementation', story.id, taskVerifications);
  const storyCheck = f.verify('story', story.id, story.acceptance[0]);
  f.finish('validation', story.id, [storyCheck.id]);
  f.run('complete_story', { storyId: story.id, summary: 'Delivered' });
  const overall = f.verify('requirement', f.requirementId, 'Requirement works');
  f.finish('delivery', null, [overall.id]);
  const deliveryArtifact = f.r().artifacts.find(a => a.stageId === f.stage('delivery').id);
  f.run('deliver_requirement', { summary: 'Delivered', artifactIds: [deliveryArtifact.id], verificationIds: [overall.id] });
  assert.equal(f.r().status, 'delivered');
  assert.equal(f.r().archive.archivedAt, null);
  const recoveryUser = { kind: 'user', sessionId: 'other-user-session', commandId: 'archive-command' };
  for (const actor of [{ kind: 'agent', sessionId: recoveryUser.sessionId, commandId: 'forged-command' },
    { kind: 'user', sessionId: recoveryUser.sessionId }]) {
    assert.throws(() => f.run('set_archived', { archived: true, reason: 'Cannot claim user command authority' }, actor), code('NOT_LEADER'));
  }
  f.run('set_archived', { archived: true, reason: 'Delivered and no further work is planned' }, recoveryUser);
  assert.equal(f.r().leaderSessionId, leader.sessionId);
  assert.equal(typeof f.r().archive.archivedAt, 'string');
  assert.equal(f.r().archive.reason, 'Delivered and no further work is planned');
  assert.throws(() => f.run('record_issue', { title: 'No writes', detail: 'Archived', severity: 'advisory', owner: 'leader' }), code('ARCHIVED'));
  assert.throws(() => f.run('set_archived', { archived: true, reason: 'Again' }), code('INVALID_INPUT'));
  f.run('_purge_archive', { reason: 'Retention elapsed' }, runtime);
  assert.equal(typeof f.r().archive.purgedAt, 'string');
  assert.ok(f.r().stages.length > 0);
  f.run('set_archived', { archived: false, reason: 'Review again' });
  assert.equal(f.r().archive.archivedAt, null);
  assert.equal(f.r().archive.purgedAt !== null, true);
  assert.equal(f.r().status, 'delivered');
  f.run('set_archived', { archived: true, reason: 'Re-archive after more output' });
  assert.equal(f.r().archive.purgedAt, null, 'a new archive cycle must not inherit an old cleanup marker');
  for (const actor of [{ kind: 'agent', sessionId: recoveryUser.sessionId, commandId: 'forged-command' },
    { kind: 'user', sessionId: recoveryUser.sessionId }]) {
    assert.throws(() => f.run('set_archived', { archived: false, reason: 'Cannot claim recovery authority' }, actor), code('NOT_LEADER'));
  }
  const recovered = f.run('set_archived', { archived: false, reason: 'Real user recovery' }, recoveryUser);
  assert.equal(recovered.result.entity.archive.archivedAt, null);
  assert.equal(f.r().leaderSessionId, leader.sessionId);
});

for (const status of ['delivered', 'cancelled']) for (const archived of [false, true]) {
  test(`user archive recovery refuses all active or uncertain attempts (${status}, archived=${archived})`, t => {
    const f = setup(t);
    const recoveryUser = { kind: 'user', sessionId: 'recovery-root', commandId: 'archive-command' };
    // Terminal projects with lingering attempts can only arise through historical/recovered state.
    // Seed that state through the real store, then exercise the public mutation and refusal.
    const seed = attemptStatus => f.store.transact(f.request('set_archived', { archived: !archived, reason: 'Seed recovered project state' }),
      leader, () => {}, r => {
        r.status = status;
        r.archive = { archivedAt: archived ? '2026-01-01T00:00:00Z' : null,
          archivedBy: archived ? leader.sessionId : null, reason: archived ? 'Recovered archive' : null, purgedAt: null };
        r.attempts = [{ id: 'recovered-attempt', status: attemptStatus }];
        return { requirement: r };
      });
    for (const attemptStatus of ['dispatching', 'running', 'cancelling', 'unknown']) {
      seed(attemptStatus);
      const before = f.r();
      assert.throws(() => f.run('set_archived', { archived: !archived, reason: 'Must first reconcile execution' }, recoveryUser), code('WORKSPACE_BUSY'));
      assert.deepEqual(f.r(), before, 'refusal leaves the aggregate unchanged');
    }
    seed('completed');
    const result = f.run('set_archived', { archived: !archived, reason: 'Execution is now terminal' }, recoveryUser);
    assert.equal(Boolean(result.result.entity.archive.archivedAt), !archived);
    assert.equal(result.result.entity.leaderSessionId, leader.sessionId);
  });
}

test('an active project cannot be archived', t => {
  const f = setup(t);
  assert.throws(() => f.run('set_archived', { archived: true, reason: 'Not finished' }), code('STAGE_BLOCKED'));
});

test('update_task accepts a reason-only reassessment without bumping the task', t => {
  const f = setup(t); const story = f.story('A'); f.shared(); const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id });
  const task = f.task(s.id, { acceptance: ['Task works'], qualityChecks: [] });
  const before = f.r().tasks.find(item => item.id === task.id).version;
  const eventsBefore = f.engine.query({ view: 'events', requirementId: f.requirementId, limit: 100 }).result.events.length;
  f.run('update_task', { taskId: task.id, reason: 'Reassessed without input change' });
  assert.equal(f.r().tasks.find(item => item.id === task.id).version, before);
  const events = f.engine.query({ view: 'events', requirementId: f.requirementId, limit: 100 }).result.events;
  assert.equal(events.length, eventsBefore + 1);
  assert.ok(events.some(event => event.type === 'task.updated'));
});

test('supersedes can replace the previous iteration artifact after reopen', t => {
  const f = setup(t); const story = f.story('A'); f.shared(); const s = f.stage('implementation', story.id);
  f.run('start_stage', { stageId: s.id });
  const task = f.task(s.id, { acceptance: ['Task works'], qualityChecks: [] });
  const artifact = f.artifact(s.id, task.id);
  f.run('submit_task', { taskId: task.id, summary: 'done', artifactIds: [artifact.id] });
  f.run('review_task', { taskId: task.id, decision: 'accepted', summary: 'ok', checks: [{ criterion: 'Task works', result: 'passed', evidence: 'checked' }] });
  const reviewIds = f.r().verifications.filter(item => item.targetType === 'task' && item.targetId === task.id).map(item => item.id);
  f.run('report_stage', { stageId: s.id, summary: 'done', results: 'done', artifactIds: [artifact.id], verificationIds: reviewIds, risks: [], nextSteps: 'next' });
  f.run('advance_stage', { stageId: s.id });
  f.run('reopen_stage', { stageId: s.id, reason: 'redo the result' });
  f.run('acknowledge_task', { taskId: task.id, reason: 'reassessed after reopen' });
  const replacement = f.run('register_artifact', { stageId: s.id, taskId: task.id, kind: 'document', title: 'v2',
    uri: 'file:///v2.txt', content: 'v2', supersedes: artifact.id }).result.entity;
  assert.equal(replacement.version, 2);
  assert.throws(() => f.run('register_artifact', { stageId: s.id, taskId: task.id, kind: 'document', title: 'v3',
    uri: 'file:///v3.txt', content: 'v3', supersedes: artifact.id }), code('INVALID_INPUT'));
  const current = f.r().artifacts.filter(item => item.stageId === s.id && item.taskId === task.id
    && !f.r().artifacts.some(other => other.supersedes === item.id));
  assert.deepEqual(current.map(item => item.id), [replacement.id]);
});

test('insight parts returns only requested sections and rejects unknown parts', t => {
  const f = setup(t); const story = f.story('A'); f.shared();
  const partial = f.engine.query({ view: 'insight', requirementId: f.requirementId, parts: ['summary', 'status'] }).result;
  assert.ok(partial.summary); assert.ok(partial.status);
  assert.equal(partial.graph, undefined); assert.equal(partial.coverage, undefined); assert.equal(partial.timeline, undefined);
  assert.throws(() => f.engine.query({ view: 'insight', requirementId: f.requirementId, parts: ['nope'] }), code('INVALID_INPUT'));
  const full = f.engine.query({ view: 'insight', requirementId: f.requirementId }).result;
  assert.ok(full.graph && full.coverage && full.timeline);
});

test('insight parts projection tolerates every subset and stays bounded', t => {
  const f = setup(t); f.story('A'); f.shared();
  const projection = value => {
    let definition;
    registerTools({ tools: { register(item) { definition = item; } } }, {});
    return definition.output.render({}, value)[0].text;
  };
  for (const parts of [['summary'], ['status'], ['summary', 'status'], ['summary', 'graph'], ['coverage'],
    ['summary', 'coverage'], ['timeline'], ['summary', 'status', 'graph', 'coverage', 'timeline']]) {
    const value = { ok: true, result: f.engine.query({ view: 'insight', requirementId: f.requirementId, parts }).result,
      requirementId: f.requirementId, revision: f.r().revision };
    const text = projection(value);
    assert.ok(Buffer.byteLength(text) <= 128 * 1024 + 4096, `${parts.join('+')} exceeds budget`);
    const parsed = JSON.parse(text);
    assert.equal(parsed.bounded, true);
    if (!parts.includes('timeline')) assert.equal(Object.hasOwn(parsed.result, 'timeline'), false);
    if (!parts.includes('graph')) assert.equal(Object.hasOwn(parsed.result, 'graph'), false);
  }
});

test('accepted task review reports story criteria that still need separate verification', t => {
  const f = setup(t); const story = f.story('A'); f.shared(); const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id });
  const task = f.task(s.id, { acceptance: ['Task works'], qualityChecks: [] });
  const artifact = f.artifact(s.id, task.id);
  f.run('submit_task', { taskId: task.id, summary: 'result', artifactIds: [artifact.id] });
  const out = f.run('review_task', { taskId: task.id, decision: 'accepted', summary: 'ok',
    checks: [{ criterion: 'Task works', result: 'passed', evidence: 'checked' }] });
  assert.ok(Array.isArray(out.result.storyCriteriaPending));
  assert.ok(out.result.storyCriteriaPending.some(item => item.text === 'A works'));
});

test('code-delivery stories require a bound workspace on start and reopen', t => {
  for (const kind of ['review_branch', 'pull_request', 'integrated_branch']) {
    const f = setup(t, { delivery: { kind, target: 'feat/x' } });
    const story = f.story('A'); f.shared();
    const s = f.stage('implementation', story.id);
    let error;
    try { f.run('start_stage', { stageId: s.id }); } catch (caught) { error = caught; }
    assert.equal(error?.code, 'WORKSPACE_MISMATCH');
    assert.equal(error.details.action, 'bind_workspace');
    assert.equal(error.details.storyId, story.id);
    assert.equal(error.details.stageId, s.id);
    const workspace = { path: '/project', commonDir: '/project/.git', repository: '/project',
      branch: 'feat/x', head: 'a'.repeat(40), verifiedAt: 'now' };
    f.run('_bind_workspace', { storyId: story.id, workspace }, runtime);
    f.run('start_stage', { stageId: s.id });
    assert.equal(f.r().stages.find(item => item.id === s.id).status, 'active');
  }
  const release = setup(t, { delivery: { kind: 'release', target: 'release-2026.11' } });
  const story = release.story('A'); release.shared();
  const stage = release.stage('implementation', story.id);
  release.run('start_stage', { stageId: stage.id });
  assert.equal(release.r().stages.find(item => item.id === stage.id).status, 'active');
});

// Compare persisted business rows as well as the error: a rejected prefix must not
// acquire a receipt, event, history entry, revision or partial state transition.
function businessRows(f) {
  return Object.fromEntries(['requirements', 'requests', 'history', 'events'].map(table =>
    [table, f.store.db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all()]));
}
function refusesWithoutWrite(f, action, data, expected, actor = leader) {
  const before = businessRows(f);
  assert.throws(() => f.run(action, data, actor), error => {
    assert.ok(error instanceof KeystoneError);
    assert.equal(error.code, expected.code);
    assert.equal(error.message, expected.message);
    assert.deepEqual(error.details, expected.details ?? {});
    return true;
  });
  assert.deepEqual(businessRows(f), before);
}
// Fault injection into the actual SQLite row, never a substitute engine/store.
// Tests immediately read the row back before exercising the original write path.
function injectStoredState(f, change) {
  const current = f.r();
  change(current);
  f.store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(current), current.id);
  return f.r();
}

test('P1: stage prefixes preserve active, prerequisite, state and workspace refusal order', t => {
  const f = setup(t, { delivery: { kind: 'review_branch', target: 'feat/x' } });
  const story = f.story('A'); const s = f.stage('implementation', story.id);
  refusesWithoutWrite(f, 'start_stage', { stageId: s.id }, { code: 'DEPENDENCY_UNMET',
    message: 'Activity prerequisite is incomplete or stale.',
    details: { stageId: s.id, prerequisiteStageId: f.stage('design').id, status: 'pending' } });
  refusesWithoutWrite(f, 'reopen_stage', { stageId: s.id, reason: 'Cannot reopen pending' }, {
    code: 'STAGE_BLOCKED', message: 'Only a completed, waiting, N/A or invalidated activity can be reopened.' });
  f.run('set_paused', { paused: true, reason: 'Paused before target lookup' });
  refusesWithoutWrite(f, 'start_stage', { stageId: 'missing-stage' }, { code: 'STAGE_BLOCKED',
    message: 'Requirement is not active.', details: { status: 'paused', reason: 'Paused before target lookup' } });
  f.run('set_paused', { paused: false, reason: 'Continue' }); f.shared();
  refusesWithoutWrite(f, 'start_stage', { stageId: s.id }, { code: 'WORKSPACE_MISMATCH',
    message: 'Bind the verified workspace before starting or reopening this Story activity.',
    details: { storyId: story.id, stageId: s.id, action: 'bind_workspace', delivery: 'review_branch' } });
});

test('P1: task prefixes keep unknown ownership before review/reassessment and allow running submission', t => {
  const f = setup(t); const story = f.story('A'); f.shared();
  const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id });
  const task = f.task(s.id); const attempt = f.reserve(task.id);
  f.run('_attempt_status', { attemptId: attempt.id, status: 'unknown' }, runtime);
  const busy = { code: 'WORKSPACE_BUSY',
    message: 'An execution still owns task responsibility; reconcile it before retrying or changing inputs.',
    details: { taskId: task.id, attemptIds: [attempt.id] } };
  refusesWithoutWrite(f, 'acknowledge_task', { taskId: task.id, reason: 'Not stale, but still owned' }, busy);
  refusesWithoutWrite(f, 'review_task', { taskId: task.id, decision: 'changes_requested', summary: 'Review', checks: [] }, busy);
  f.run('_attempt_status', { attemptId: attempt.id, status: 'running' }, runtime);
  const artifact = f.artifact(s.id, task.id);
  f.run('submit_task', { taskId: task.id, attemptId: attempt.id, summary: 'Executor submits before termination', artifactIds: [artifact.id] });
  assert.equal(f.r().tasks.find(item => item.id === task.id).status, 'submitted');
  assert.equal(f.r().attempts.find(item => item.id === attempt.id).status, 'running');
});

test('P1: review common prefix stops before checks and accepted-only issues', t => {
  const f = setup(t); const story = f.story('A'); f.shared();
  const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id });
  const task = f.task(s.id); const artifact = f.artifact(s.id, task.id);
  f.run('submit_task', { taskId: task.id, summary: 'Submitted', artifactIds: [artifact.id] });
  const issue = f.run('record_issue', { taskId: task.id, title: 'Blocking result issue', detail: 'Needs rework', severity: 'blocking', owner: 'leader' }).result.entity;
  refusesWithoutWrite(f, 'review_task', { taskId: task.id, decision: 'accepted', summary: 'Not enough checks', checks: [] }, {
    code: 'CHECK_FAILED', message: 'Review does not pass every acceptance/quality criterion.',
    details: { taskId: task.id, criterion: 'Task works', criterionId: f.r().criteria.find(item => item.ownerId === task.id).id } });
  refusesWithoutWrite(f, 'review_task', { taskId: task.id, decision: 'accepted', summary: 'Still blocked',
    checks: [{ criterion: 'Task works', result: 'passed', evidence: 'Checked result' }] }, {
    code: 'STAGE_BLOCKED', message: 'Unresolved blocking issues remain.', details: { issueIds: [issue.id] } });
  f.run('review_task', { taskId: task.id, decision: 'changes_requested', summary: 'Rework the blocking issue', checks: [] });
  assert.equal(f.r().tasks.find(item => item.id === task.id).status, 'planned');
  assert.equal(f.r().tasks.find(item => item.id === task.id).version, 2);
  assert.equal(f.r().issues.find(item => item.id === issue.id).status, 'open');
});

test('P1: advance reuses pending/deferred checkpoints from both admitted stage states', t => {
  const f = setup(t, { mode: 'every_stage' }); f.finish('scope', null, [], false);
  const s = f.stage('scope'); const checkpoint = f.r().checkpoints[0];
  for (const decision of ['pending', 'deferred']) {
    if (decision === 'deferred') f.run('checkpoint_decide', { checkpointId: checkpoint.id,
      reportId: checkpoint.reportId, reportVersion: checkpoint.reportVersion, decision, reason: 'Need more time' }, user);
    for (const status of ['waiting_confirmation', 'active']) {
      // Recovered active stage with the same frozen checkpoint is also admitted.
      const stored = injectStoredState(f, r => { r.stages.find(item => item.id === s.id).status = status; });
      assert.equal(stored.stages.find(item => item.id === s.id).status, status);
      const out = f.run('advance_stage', { stageId: s.id });
      assert.equal(out.result.entity.id, checkpoint.id);
      assert.equal(f.r().checkpoints.length, 1);
      assert.equal(f.r().checkpoints[0].decision, decision);
      assert.equal(f.stage('scope').status, 'waiting_confirmation');
    }
  }
});

for (const decision of ['approved', 'deferred', 'changes_requested']) {
  test(`P1: checkpoint ${decision} preserves its branch after the shared pending prefix`, t => {
    const f = setup(t, { mode: 'every_stage' }); f.finish('scope', null, [], false);
    const checkpoint = f.r().checkpoints[0]; const s = f.stage('scope');
    // A recovered row can have an unchanged report with a newly failing contract.
    const stored = injectStoredState(f, r => { r.stages.find(item => item.id === s.id).checks = ['Recovered missing check']; });
    assert.deepEqual(stored.stages.find(item => item.id === s.id).checks, ['Recovered missing check']);
    const data = { checkpointId: checkpoint.id, reportId: checkpoint.reportId, reportVersion: checkpoint.reportVersion,
      decision, reason: 'Real decision on the recorded report' };
    if (decision === 'approved') {
      refusesWithoutWrite(f, 'checkpoint_decide', data, { code: 'CHECK_FAILED',
        message: 'A required check has not passed for the current content version.',
        details: { targetType: 'stage', targetId: s.id, targetVersion: s.contentVersion, check: 'Recovered missing check', result: 'missing' } }, user);
    } else {
      f.run('checkpoint_decide', data, user);
      assert.equal(f.r().checkpoints[0].decision, decision);
      assert.equal(f.stage('scope').status, decision === 'deferred' ? 'waiting_confirmation' : 'active');
    }
  });
}

test('P1 V04: direct required-reference faults keep NOT_FOUND and no-report keeps STALE_REPORT', t => {
  const f = setup(t); const story = f.story('A'); f.shared();
  const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id });
  const task = f.task(s.id); const artifact = f.artifact(s.id, task.id);
  f.run('submit_task', { taskId: task.id, summary: 'Submitted', artifactIds: [artifact.id] });
  const fault = (type, identity) => ({ code: 'NOT_FOUND', message: `${type} does not exist in this requirement.`, details: { type, id: identity } });
  let stored = injectStoredState(f, r => { r.tasks.find(item => item.id === task.id).stageId = 'missing-stage'; });
  assert.equal(stored.tasks.find(item => item.id === task.id).stageId, 'missing-stage');
  refusesWithoutWrite(f, 'review_task', { taskId: task.id, decision: 'changes_requested', summary: 'Review', checks: [] }, fault('stage', 'missing-stage'));
  stored = injectStoredState(f, r => {
    r.tasks.find(item => item.id === task.id).stageId = s.id;
    r.artifacts.find(item => item.id === artifact.id).attemptId = 'missing-attempt';
  });
  assert.equal(stored.artifacts.find(item => item.id === artifact.id).attemptId, 'missing-attempt');
  refusesWithoutWrite(f, 'review_task', { taskId: task.id, decision: 'accepted', summary: 'Review',
    checks: [{ criterion: 'Task works', result: 'passed', evidence: 'Checked' }] }, fault('attempt', 'missing-attempt'));
  stored = injectStoredState(f, r => { r.stages.find(item => item.id === s.id).reportId = 'missing-report'; });
  assert.equal(stored.stages.find(item => item.id === s.id).reportId, 'missing-report');
  refusesWithoutWrite(f, 'advance_stage', { stageId: s.id }, fault('report', 'missing-report'));
  injectStoredState(f, r => { r.stages.find(item => item.id === s.id).reportId = null; });
  refusesWithoutWrite(f, 'advance_stage', { stageId: s.id }, { code: 'STALE_REPORT',
    message: 'Create a report for the current content and evidence versions before advancing.',
    details: { stageId: s.id, contentVersion: f.stage('implementation', story.id).contentVersion,
      evidenceVersion: f.stage('implementation', story.id).evidenceVersion, reportId: null,
      reportContentVersion: null, reportEvidenceVersion: null, reason: 'No report exists for this activity.' } });
});

test('P1 V04: boolean input compatibility still masks a deeper missing dependency stage', t => {
  const f = setup(t); const story = f.story('A'); f.shared();
  const s = f.stage('implementation', story.id); f.run('start_stage', { stageId: s.id });
  const upstream = f.task(s.id); f.accept(upstream.id);
  const downstream = f.task(s.id, { dependencies: [upstream.id] }); const artifact = f.artifact(s.id, downstream.id);
  f.run('submit_task', { taskId: downstream.id, summary: 'Submitted current dependency', artifactIds: [artifact.id] });
  const stored = injectStoredState(f, r => { r.tasks.find(item => item.id === upstream.id).stageId = 'missing-upstream-stage'; });
  assert.equal(stored.tasks.find(item => item.id === upstream.id).stageId, 'missing-upstream-stage');
  // P2 must precheck this closure before boolean evaluation. P1 preserves the old
  // write behavior rather than introducing a new global precheck/refusal order.
  refusesWithoutWrite(f, 'review_task', { taskId: downstream.id, decision: 'changes_requested', summary: 'Review', checks: [] }, {
    code: 'STAGE_BLOCKED', message: 'Only a current submitted result can be reviewed.' });
});

test('refresh_stage refreezes a completed activity after late passing evidence', t => {
  const f = setup(t); const story = f.story('A'); f.shared();
  const implementation = f.stage('implementation', story.id);
  f.run('start_stage', { stageId: implementation.id });
  const task = f.task(implementation.id);
  const taskVerifications = f.accept(task.id);
  f.finish('implementation', story.id, taskVerifications);
  const completed = f.stage('implementation', story.id);
  const previousReport = f.r().reports.find(item => item.id === completed.reportId);
  const before = { contentVersion: completed.contentVersion, evidenceVersion: completed.evidenceVersion, iteration: completed.iteration,
    reportId: completed.reportId, reportVersion: previousReport.version };

  // A fresh report cannot be refrozen: nothing is stale yet.
  assert.throws(() => f.run('refresh_stage', { stageId: implementation.id }), code('STALE_REPORT'));

  const late = f.verify('stage', implementation.id, 'Late stage check', 'passed');
  const stale = f.stage('implementation', story.id);
  assert.equal(stale.contentVersion, before.contentVersion);
  assert.notEqual(stale.evidenceVersion, before.evidenceVersion);

  const refreshed = f.run('refresh_stage', { stageId: implementation.id, reason: 'Backfilled the late check' }).result.entity;
  const stage = f.stage('implementation', story.id);
  assert.equal(stage.status, 'completed');
  assert.equal(stage.iteration, before.iteration);
  assert.equal(stage.contentVersion, before.contentVersion);
  assert.equal(stage.reportId, refreshed.id);
  assert.equal(refreshed.contentVersion, stage.contentVersion);
  assert.equal(refreshed.evidenceVersion, stage.evidenceVersion);
  assert.equal(refreshed.reason, 'Backfilled the late check');
  assert.deepEqual(refreshed.refreshedFrom, { reportId: before.reportId, version: before.reportVersion,
    contentVersion: before.contentVersion, evidenceVersion: before.evidenceVersion, iteration: before.iteration });
  assert.ok(refreshed.verificationIds.includes(late.id));
  // The previous report is retained for audit and refreezing never advances the activity.
  assert.equal(f.r().reports.filter(item => item.stageId === implementation.id).length, 2);
  assert.throws(() => f.run('advance_stage', { stageId: implementation.id }), code('STAGE_BLOCKED'));
  // A second refreeze needs new evidence again.
  assert.throws(() => f.run('refresh_stage', { stageId: implementation.id }), code('STALE_REPORT'));
});

test('refresh_stage refuses to launder a current failing stage verification', t => {
  const f = setup(t); const story = f.story('A'); f.shared();
  const implementation = f.stage('implementation', story.id);
  f.run('start_stage', { stageId: implementation.id });
  const taskVerifications = f.accept(f.task(implementation.id).id);
  f.finish('implementation', story.id, taskVerifications);

  f.verify('stage', implementation.id, 'Post-completion regression', 'not_run', 'Harness could not run the case');
  assert.equal(f.stage('implementation', story.id).needsReassessment, true);
  assert.throws(() => f.run('refresh_stage', { stageId: implementation.id }), code('CHECK_FAILED'));
  assert.equal(f.stage('implementation', story.id).needsReassessment, true);
  // Recording the same check as passed on the current evidence unblocks the refreeze.
  f.verify('stage', implementation.id, 'Post-completion regression', 'passed');
  f.run('refresh_stage', { stageId: implementation.id });
  assert.equal(f.stage('implementation', story.id).needsReassessment, false);
});

test('refresh_stage completes a Story once late evidence and the final stage are settled', t => {
  const f = setup(t); const story = f.story('A'); f.shared();
  const implementation = f.stage('implementation', story.id);
  f.run('start_stage', { stageId: implementation.id });
  const taskVerifications = f.accept(f.task(implementation.id).id);
  f.finish('implementation', story.id, taskVerifications);
  f.finish('validation', story.id);
  for (const criterion of story.acceptance) f.verify('story', story.id, criterion, 'passed');

  // Late Story-level evidence moves the final stage evidence version after completion.
  f.verify('story', story.id, 'Late story criterion', 'passed');
  assert.throws(() => f.run('complete_story', { storyId: story.id, summary: 'Story outcome delivered' }), code('STAGE_BLOCKED'));
  f.run('refresh_stage', { stageId: f.stage('validation', story.id).id });
  f.run('complete_story', { storyId: story.id, summary: 'Story outcome delivered' });
  assert.equal(f.r().stories.find(item => item.id === story.id).status, 'completed');
});

test('refresh_stage keeps every current submitted artifact, including the contract-required second kind', t => {
  const f = setup(t); const story = f.story('A'); f.shared();
  const implementation = f.stage('implementation', story.id);
  f.run('start_stage', { stageId: implementation.id });
  const implementationVerifications = f.accept(f.task(implementation.id).id);
  f.finish('implementation', story.id, implementationVerifications);

  // The validation contract requires `test-report`, delivered only as a task's second artifact.
  const validation = f.stage('validation', story.id);
  f.run('start_stage', { stageId: validation.id });
  const task = f.task(validation.id);
  const primary = f.artifact(validation.id, task.id, 'document');
  const required = f.artifact(validation.id, task.id, 'test-report');
  f.run('submit_task', { taskId: task.id, summary: 'Submitted both results', artifactIds: [primary.id, required.id] });
  const submitted = f.r().tasks.find(item => item.id === task.id);
  f.run('review_task', { taskId: task.id, decision: 'accepted', summary: 'Checked both current results',
    checks: [...submitted.acceptance, ...submitted.qualityChecks].map(criterion => ({ criterion, result: 'passed', evidence: 'Checked known expected output' })) });

  // A report that only cites the task's first artifact cannot satisfy the contract.
  const taskVerifications = f.r().verifications.filter(v => v.targetId === task.id).map(v => v.id);
  assert.throws(() => f.run('report_stage', { stageId: validation.id, summary: 'Only the first result', results: 'r',
    artifactIds: [primary.id], verificationIds: taskVerifications, risks: [], nextSteps: 'n' }), code('MISSING_ARTIFACT'));
  const stageCheckIds = f.stage('validation', story.id).checks.map(check => f.verify('stage', validation.id, check, 'passed').id);
  f.report(validation.id, [...taskVerifications, ...stageCheckIds]);
  f.run('advance_stage', { stageId: validation.id });
  assert.equal(f.stage('validation', story.id).status, 'completed');
  f.verify('stage', validation.id, 'Late validation check', 'passed');

  const refreshed = f.run('refresh_stage', { stageId: validation.id }).result.entity;
  for (const id of [primary.id, required.id]) assert.ok(refreshed.artifactIds.includes(id), `artifact ${id} kept`);
  const kinds = refreshed.artifactIds.map(id => f.r().artifacts.find(item => item.id === id).kind);
  assert.ok(kinds.includes('test-report'), 'the contract-required kind survives refreezing');
});

test('refresh_stage leaves the Story reassessment flag to complete_story', t => {
  const f = setup(t); const story = f.story('A'); f.shared();
  const implementation = f.stage('implementation', story.id);
  f.run('start_stage', { stageId: implementation.id });
  const taskVerifications = f.accept(f.task(implementation.id).id);
  f.finish('implementation', story.id, taskVerifications);
  f.verify('stage', implementation.id, 'Late stage check', 'passed');

  // An injected Story-level flag must not be cleared by a stage-only refreeze.
  injectStoredState(f, current => { current.stories.find(item => item.id === story.id).needsReassessment = true; });
  assert.equal(f.r().stories.find(item => item.id === story.id).needsReassessment, true);
  f.run('refresh_stage', { stageId: implementation.id });
  assert.equal(f.r().stories.find(item => item.id === story.id).needsReassessment, true);
});

test('refresh_stage refuses pending, active, skipped and stale-input activities', t => {
  const f = setup(t); const story = f.story('A'); f.shared();
  const implementation = f.stage('implementation', story.id);
  assert.throws(() => f.run('refresh_stage', { stageId: implementation.id }), code('STAGE_BLOCKED'));
  f.run('start_stage', { stageId: implementation.id });
  assert.throws(() => f.run('refresh_stage', { stageId: implementation.id }), code('STAGE_BLOCKED'));
  const settled = f.accept(f.task(implementation.id).id);
  f.finish('implementation', story.id, settled);
  // An N/A activity has no applicable results to refreeze.
  assert.throws(() => f.run('refresh_stage', { stageId: f.stage('design').id }), code('STAGE_BLOCKED'));
  // A task that lost its acceptance (for example after a rebind) blocks refreezing.
  f.verify('stage', implementation.id, 'Late stage check', 'passed');
  const staleTasks = injectStoredState(f, current => {
    for (const item of current.tasks.filter(task => task.stageId === implementation.id)) item.needsReassessment = true;
  });
  assert.ok(staleTasks.tasks.filter(task => task.stageId === implementation.id).every(task => task.needsReassessment));
  assert.throws(() => f.run('refresh_stage', { stageId: implementation.id }), code('DEPENDENCY_UNMET'));
});
