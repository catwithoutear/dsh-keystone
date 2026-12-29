import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { SqliteStore } from '../src/store.js';
import { KeystoneEngine } from '../src/engine.js';
import { fixture as hostFixture, scopeData } from './host-fixtures.js';
import { buildInsight } from '../src/insight.js';

// Execute actual client data helpers; consumer cases below also use real Engine state.
// This does not mount React, load the Client DI container or emulate the GUI.
const source = await readFile(new URL('../client.src.js', import.meta.url), 'utf8');
const basic = source.slice(source.indexOf('    const arr ='), source.indexOf('    const pretty ='));
const helpers = source.slice(source.indexOf('    function versionsFor('), source.indexOf('    function choicesFor('));
const deepCopy = source.match(/    function deepCopy[^\n]+/)[0];
const eligibility = source.match(/    const activeAttempt =[^\n]+/)[0];
const { rebaseActionDraft, activeAttempt } = runInNewContext(`${basic}\n${deepCopy}\n${eligibility}\n${helpers}\n({rebaseActionDraft, activeAttempt})`);
const snapshot = () => ({ id: 'requirement', revision: 4, stages: [{ id: 'stage', contentVersion: 2 }], tasks: [], stories: [] });

test('explicit rebase refreshes the target version and candidates while preserving entered evidence', () => {
  const previous = snapshot();
  const current = structuredClone(previous); current.revision++; current.stages[0].contentVersion++;
  current.stages.push({ id: 'new-stage', contentVersion: 1 });
  const draft = { targetType: 'stage', targetId: 'stage', targetVersion: 2, check: 'Criterion', evidence: 'Unsaved evidence\nwith line breaks', result: 'passed' };
  const rebased = rebaseActionDraft({ action: 'record_verification', draft, snapshot: previous, current });
  assert.equal(rebased.ok, true);
  assert.equal(rebased.draft.targetVersion, 3);
  assert.equal(rebased.draft.evidence, draft.evidence);
  assert.equal(rebased.snapshot.stages.length, 2);
  assert.equal(rebased.targetVersionChange.before, 2);
  assert.equal(rebased.targetVersionChange.after, 3);
  assert.equal(draft.targetVersion, 2);
  assert.equal(previous.revision, 4);
});

test('rebase preserves a manually edited version by refusing an automatic conflict resolution', () => {
  const previous = snapshot(), current = structuredClone(previous); current.stages[0].contentVersion++;
  const draft = { targetType: 'stage', targetId: 'stage', targetVersion: 99, evidence: 'Keep this draft' };
  const result = rebaseActionDraft({ action: 'record_verification', draft, snapshot: previous, current });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'rebaseTargetVersionConflict');
  assert.equal(draft.targetVersion, 99);
});

test('a missing target is explicit and does not keep an automatically derived stale version', () => {
  const previous = snapshot(), current = { ...snapshot(), stages: [] };
  const result = rebaseActionDraft({ action: 'record_verification', draft: { targetType: 'stage', targetId: 'stage', targetVersion: 2 }, snapshot: previous, current });
  assert.equal(result.ok, true);
  assert.equal(result.targetMissing, true);
  assert.equal(result.draft.targetVersion, undefined);
});

test('a checkpoint can rebase only an unrelated revision and never retarget a new report', () => {
  const previous = snapshot();
  Object.assign(previous.stages[0], { status: 'waiting_confirmation', reportId: 'report', evidenceVersion: 3, iteration: 1 });
  previous.reports = [{ id: 'report', version: 1, stageId: 'stage', contentVersion: 2, evidenceVersion: 3, iteration: 1 }];
  previous.checkpoints = [{ id: 'checkpoint', stageId: 'stage', reportId: 'report', reportVersion: 1, decision: 'pending', contentVersion: 2, evidenceVersion: 3 }];
  const draft = { checkpointId: 'checkpoint', reportId: 'report', reportVersion: 1, decision: 'approved', reason: 'Reviewed this result' };
  const current = structuredClone(previous); current.revision++;
  const unchanged = rebaseActionDraft({ action: 'checkpoint_decide', draft, snapshot: previous, current });
  assert.equal(unchanged.ok, true);
  assert.equal(unchanged.draft.reportId, 'report');
  current.stages[0].reportId = 'new-report';
  const changed = rebaseActionDraft({ action: 'checkpoint_decide', draft, snapshot: previous, current });
  assert.equal(changed.ok, false);
  assert.equal(changed.reason, 'checkpointReopenRequired');
  assert.equal(draft.reportId, 'report');
});

test('stop eligibility includes unknown and cancelling responsibility and excludes terminal attempts', () => {
  for (const status of ['dispatching', 'running', 'unknown', 'cancelling']) assert.equal(activeAttempt({ status }), true);
  for (const status of ['completed', 'failed', 'interrupted']) assert.equal(activeAttempt({ status }), false);
  assert.match(source, /activeAttempt\(attempt\) && h\(ProjectedButton, \{ action: 'cancel', seed: \{ attemptId: attempt.id \}/);
  const attemptControls = source.slice(source.indexOf('    function Attempts('), source.indexOf('    function TaskCard('));
  assert.doesNotMatch(attemptControls, /nativeAvailable/);
});

// Exercise the actual production projection without loading React or emulating the GUI.
const boardSource = source.slice(source.indexOf('    /* KEYSTONE_BOARD_HELPERS_START */'), source.indexOf('    /* KEYSTONE_BOARD_HELPERS_END */'));
const { taskLane, projectCounts, taskAttentionReason, canCompactTaskSummary, storyScopeChoices, metadataLocation, stagePrerequisites, knownStageBlockers, nextStageInScope, entityReference, errorReferences, groupFields, displayStageTitle, recordInScope, issueInScope, decisionInScope, overviewFacts, boardLanes, artifactRecordContext, storyReadingFacts } = runInNewContext(`${basic}\n${eligibility}\n${helpers}\n${boardSource}\n({taskLane, projectCounts, taskAttentionReason, canCompactTaskSummary, storyScopeChoices, metadataLocation, stagePrerequisites, knownStageBlockers, nextStageInScope, entityReference, errorReferences, groupFields, displayStageTitle, recordInScope, issueInScope, decisionInScope, overviewFacts, boardLanes, artifactRecordContext, storyReadingFacts})`);
const insightSource = source.slice(source.indexOf('    /* KEYSTONE_INSIGHT_HELPERS_START */'), source.indexOf('    /* KEYSTONE_INSIGHT_HELPERS_END */'));
const { graphChildren, defaultExpanded, visibleGraphNodes, visibleGraphEdges, ancestorIds, timelineGroups, eventFamily } = runInNewContext(`${basic}\n${insightSource}\n({graphChildren, defaultExpanded, visibleGraphNodes, visibleGraphEdges, ancestorIds, timelineGroups, eventFamily})`);
const graphModel = {
  requirementId: 'r',
  graph: {
    nodes: [
      { id: 'r', type: 'requirement', parentId: null },
      { id: 's', type: 'story', parentId: 'r' },
      { id: 'st', type: 'stage', parentId: 's' },
      { id: 't', type: 'task', parentId: 'st' },
      { id: 'c', type: 'criterion', parentId: 's' },
    ],
    edges: [
      { id: 'e1', from: 'r', to: 's' }, { id: 'e2', from: 's', to: 'st' },
      { id: 'e3', from: 'st', to: 't' }, { id: 'e4', from: 's', to: 'c' },
    ],
  },
};

test('dependency graph defaults expand requirement and Story, then reveal ancestors on search', () => {
  const expanded = defaultExpanded(graphModel);
  assert.deepEqual([...expanded].sort(), ['r', 's']);
  const visible = Array.from(visibleGraphNodes(graphModel, expanded), node => node.id);
  assert.deepEqual(visible, ['r', 's', 'st', 'c']);
  const ids = new Set(visible);
  assert.deepEqual(Array.from(visibleGraphEdges(graphModel, ids), edge => edge.id), ['e1', 'e2', 'e4']);
  assert.deepEqual(Array.from(ancestorIds(graphModel, 't')), ['st', 's', 'r']);
  const all = new Set(graphModel.graph.nodes.map(node => node.id));
  assert.equal(visibleGraphNodes(graphModel, all).length, 5);
  assert.equal(visibleGraphEdges(graphModel, all).length, 4);
});

test('timeline groups events by day and keeps chronological order inside a day', () => {
  const events = [
    { seq: 3, occurredAt: '2026-11-10T09:00:00.000Z', type: 'task.updated' },
    { seq: 1, occurredAt: '2026-11-09T08:00:00.000Z', type: 'requirement.created' },
    { seq: 2, occurredAt: '2026-11-10T08:00:00.000Z', type: 'story.added' },
    { seq: 4, occurredAt: '', type: 'legacy.history' },
  ];
  const groups = timelineGroups(events);
  assert.deepEqual(Array.from(groups, group => group.day), ['2026-11-09', '2026-11-10', 'unknown']);
  assert.deepEqual(Array.from(groups[1].events, event => event.seq), [2, 3]);
  assert.equal(eventFamily(events[0]), 'task');
  assert.equal(eventFamily({ type: '' }), 'other');
});

const boardTask = (changes = {}) => ({ id: 'task', version: 2, status: 'planned', attemptIds: ['attempt'], ...changes });
const boardAttempt = (changes = {}) => ({ id: 'attempt', taskId: 'task', status: 'completed', inputVersion: { taskVersion: 2 }, ...changes });

test('held execution outranks manual submission and invalidated inputs', () => {
  for (const status of ['dispatching', 'running', 'unknown', 'cancelling']) {
    const task = boardTask({ status: 'submitted', needsReassessment: true });
    const req = { attempts: [boardAttempt({ status })] };
    assert.equal(taskLane(req, task), ['unknown', 'cancelling'].includes(status) ? 'attention' : 'running');
  }
});

test('historical failed execution cannot hide later submitted or accepted results', () => {
  for (const status of ['failed', 'interrupted']) {
    const req = { attempts: [boardAttempt({ status })] };
    assert.equal(taskLane(req, boardTask()), 'attention');
    assert.equal(taskLane(req, boardTask({ status: 'submitted' })), 'submitted');
    assert.equal(taskLane(req, boardTask({ status: 'accepted' })), 'accepted');
  }
});

test('only the latest attempt on current task inputs supplies a failed-work reason', () => {
  const old = boardAttempt({ status: 'failed', inputVersion: { taskVersion: 1 } });
  assert.equal(taskLane({ attempts: [old] }, boardTask()), 'planned');
  const recent = boardAttempt({ id: 'latest', status: 'completed' });
  assert.equal(taskLane({ attempts: [boardAttempt({ status: 'failed' }), recent] }, boardTask({ attemptIds: ['attempt', 'latest'] })), 'planned');
  assert.equal(taskLane({ attempts: [] }, boardTask({ review: { decision: 'changes_requested' } })), 'attention');
  assert.equal(taskLane({ attempts: [] }, boardTask({ status: 'accepted', needsReassessment: true })), 'attention');
});

test('cancelled records stay separate and ended failures do not claim directory ownership', () => {
  const req = { attempts: [boardAttempt({ status: 'failed' })] };
  assert.equal(taskLane(req, boardTask({ status: 'cancelled', needsReassessment: true })), 'cancelled');
  assert.equal(taskAttentionReason(req, boardTask()), 'reason.failed');
  assert.equal(taskAttentionReason({ attempts: [boardAttempt({ status: 'unknown' })] }, boardTask()), 'reason.unknown');
  assert.equal(taskAttentionReason({ attempts: [boardAttempt({ status: 'cancelling' })] }, boardTask()), 'reason.cancelling');
  assert.equal(taskAttentionReason({ attempts: [boardAttempt({ status: 'running' })] }, boardTask({ status: 'submitted' })), 'reason.submittedHeld');
});

test('ordinary planned summaries can compact without inheriting another task’s held execution', () => {
  assert.equal(canCompactTaskSummary({ attempts: [] }, boardTask()), true);
  assert.equal(canCompactTaskSummary({ attempts: [boardAttempt()] }, boardTask()), true);
  assert.equal(canCompactTaskSummary({ attempts: [boardAttempt({ taskId: 'another-task', status: 'unknown' })] }, boardTask()), true);
});

test('planned summaries remain visible for every held state, including attention combinations', () => {
  for (const status of ['dispatching', 'running', 'unknown', 'cancelling']) {
    const req = { attempts: [boardAttempt({ status })] };
    assert.equal(canCompactTaskSummary(req, boardTask()), false, status);
    assert.equal(canCompactTaskSummary(req, boardTask({ needsReassessment: true, review: { decision: 'changes_requested' } })), false, status + ' with rework');
  }
});

test('review, accepted, reassessment and current failed-result summaries do not compact away', () => {
  for (const status of ['submitted', 'accepted', 'cancelled']) assert.equal(canCompactTaskSummary({ attempts: [] }, boardTask({ status })), false, status);
  assert.equal(canCompactTaskSummary({ attempts: [] }, boardTask({ needsReassessment: true })), false);
  assert.equal(canCompactTaskSummary({ attempts: [] }, boardTask({ review: { decision: 'changes_requested' } })), false);
  for (const status of ['failed', 'interrupted']) assert.equal(canCompactTaskSummary({ attempts: [boardAttempt({ status })] }, boardTask()), false, status);
});

test('scope choices keep and label the selected cancelled Story without changing the scope or normal choices', () => {
  const stories = [{ id: 'current', title: 'Current deliverable', status: 'active' },
    { id: 'history', title: 'Historical deliverable', status: 'cancelled' }, { id: 'other-history', title: 'Other history', status: 'cancelled' }];
  const original = structuredClone(stories);
  const messages = JSON.parse(source.match(/\/\* KEYSTONE_MESSAGES_START \*\/\s*([\s\S]*?)\s*\/\* KEYSTONE_MESSAGES_END \*\//)[1]);
  for (const language of [0, 1]) {
    const t = key => messages[key][language];
    const options = storyScopeChoices({ stories }, 'history', t);
    assert.deepEqual(Array.from(options, item => item.value), ['current', 'history']);
    assert.equal(options[1].label, 'Historical deliverable · ' + messages['status.cancelled'][language]);
    assert.equal(options[0].label, 'Current deliverable');
    for (const scope of ['*', '', 'current']) assert.deepEqual(Array.from(storyScopeChoices({ stories }, scope, t), item => item.value), ['current']);
  }
  assert.deepEqual(stories, original);
});

test('overview consumes Host counts without complete aggregates and does not invent a zero', () => {
  const counts = { tasks: 9, acceptedTasks: 4, submittedTasks: 2 };
  assert.equal(projectCounts({ counts }), counts);
  assert.equal(projectCounts({ id: 'project' }), null);
});

test('selected-project counts obey the shared acceptance and responsibility contract', () => {
  const tasks = [
    boardTask({ id: 'accepted', status: 'accepted' }),
    boardTask({ id: 'stale', status: 'accepted', needsReassessment: true }),
    boardTask({ id: 'submitted', status: 'submitted' }),
    boardTask({ id: 'held', status: 'submitted' }),
    boardTask({ id: 'uncertain', status: 'running' }),
    boardTask({ id: 'cancelled', status: 'cancelled', needsReassessment: true }),
  ];
  const counts = projectCounts({ tasks, stories: [{ status: 'active' }, { status: 'cancelled' }],
    stages: [{ status: 'waiting_confirmation' }, { status: 'active' }],
    attempts: [boardAttempt({ taskId: 'held', status: 'running' }), boardAttempt({ taskId: 'uncertain', status: 'unknown' })] });
  for (const [key, value] of Object.entries({ tasks: 5, stories: 1, acceptedTasks: 1, submittedTasks: 1, activeAttempts: 1, uncertainAttempts: 1, waitingConfirmations: 1, reassessmentTasks: 1 })) assert.equal(counts[key], value, key);
});

test('HOME metadata permits another execution root without resetting selection', () => {
  const previous = { projectRoot: '/workspace/one', storage: { root: '/dsh/keystone' }, project: { id: 'one', workspaceRoot: '/workspace/one' } };
  const next = metadataLocation(previous, { projectRoot: '/workspace/two', storage: { root: '/dsh/keystone' }, project: { id: 'two', workspaceRoot: '/workspace/two' } }, 'two', 'two', '/workspace/one');
  assert.equal(next.switched, false);
  assert.equal(next.obsolete, false);
  assert.equal(next.root, '/workspace/two');
  assert.equal(next.project.id, 'two');
});

test('background HOME overview cannot replace selected project metadata with caller CWD', () => {
  const previous = { projectRoot: '/workspace/selected', storage: { root: '/dsh/keystone' }, project: { id: 'selected', workspaceRoot: '/workspace/selected' } };
  const envelope = { projectRoot: '/workspace/caller', storage: { root: '/dsh/keystone' } };
  const selected = metadataLocation(previous, envelope, 'overview', 'selected', '/workspace/selected');
  assert.equal(selected.root, '/workspace/selected');
  assert.equal(selected.project, previous.project);
  const home = metadataLocation(previous, envelope, 'overview', null, '/workspace/selected');
  assert.equal(home.root, '/workspace/caller');
  assert.equal(home.project, null);
});

test('metadata detects another HOME owner and rejects stale legacy workspace responses', () => {
  assert.equal(metadataLocation({ storage: { root: '/home/one' }, projectRoot: '/workspace' }, { storage: { root: '/home/two' }, projectRoot: '/workspace' }, 'overview', null, '/workspace').switched, true);
  assert.equal(metadataLocation({ projectRoot: '/workspace/current' }, { projectRoot: '/workspace/old' }, 'overview', null, '/workspace/old').obsolete, true);
});

const prerequisiteFixture = () => ({
  id: 'project', title: 'Project',
  template: { stages: [
    { stageKey: 'scope', scope: 'requirement', dependsOn: [], requiredArtifacts: ['document'] },
    { stageKey: 'design', scope: 'requirement', dependsOn: ['scope'], requiredArtifacts: ['document'] },
    { stageKey: 'build', scope: 'story', dependsOn: ['design'] },
    { stageKey: 'check', scope: 'story', dependsOn: ['build'] },
    { stageKey: 'deliver', scope: 'requirement', dependsOn: ['check'], requiredArtifacts: ['document'] },
  ] },
  stories: [{ id: 'one', title: 'First', required: true, status: 'planned' }, { id: 'two', title: 'Second', required: true, status: 'planned' },
    { id: 'optional', required: false, status: 'planned' }, { id: 'cancelled', required: true, status: 'cancelled' }],
  stages: [
    { id: 'shared-scope', title: 'Scope', storyId: null, stageKey: 'scope', dependsOn: [], status: 'active' },
    { id: 'shared-design', title: 'Design', storyId: null, stageKey: 'design', dependsOn: ['scope'], status: 'pending' },
    ...['one', 'two', 'optional', 'cancelled'].flatMap(storyId => [
      { id: storyId + '-build', title: 'Build', storyId, stageKey: 'build', dependsOn: ['design'], status: 'pending' },
      { id: storyId + '-check', title: 'Check', storyId, stageKey: 'check', dependsOn: ['build'], status: 'pending' },
    ]),
    { id: 'shared-deliver', title: 'Delivery', storyId: null, stageKey: 'deliver', dependsOn: ['check'], status: 'pending' },
  ],
});
const dependencyIds = result => Array.from(result.stages, stage => stage.id);

test('stage keys resolve shared and current-Story instances, rather than entity IDs', () => {
  const req = prerequisiteFixture();
  assert.deepEqual(dependencyIds(stagePrerequisites(req, req.stages.find(s => s.id === 'one-build'))), ['shared-design']);
  assert.deepEqual(dependencyIds(stagePrerequisites(req, req.stages.find(s => s.id === 'two-check'))), ['two-build']);
  assert.equal(knownStageBlockers(req, req.stages.find(s => s.id === 'one-build'))[0].title, 'Design');
});

test('shared delivery resolves only required non-cancelled Story instances', () => {
  const req = prerequisiteFixture();
  assert.deepEqual(dependencyIds(stagePrerequisites(req, req.stages.at(-1))), ['one-check', 'two-check']);
});

test('without required Story instances shared delivery still resolves its shared ancestor', () => {
  const req = prerequisiteFixture(); req.stories = [];
  assert.deepEqual(dependencyIds(stagePrerequisites(req, req.stages.at(-1))), ['shared-design']);
  req.stories = [{ id: 'one', required: true, status: 'planned' }];
  req.stages = req.stages.filter(s => s.storyId !== 'one');
  assert.deepEqual(dependencyIds(stagePrerequisites(req, req.stages.at(-1))), ['shared-design']);
});

test('repeated dependency paths are deduplicated and a malformed fallback cycle terminates', () => {
  const req = prerequisiteFixture(); req.stories = [];
  const target = req.stages.at(-1); target.dependsOn = ['build', 'check', 'design'];
  assert.deepEqual(dependencyIds(stagePrerequisites(req, target)), ['shared-design']);
  req.template.stages.find(s => s.stageKey === 'build').dependsOn = ['check'];
  assert.deepEqual(dependencyIds(stagePrerequisites(req, { dependsOn: ['build'] })), []);
});

test('projection reports missing keys and treats terminal records only as absence of an obvious blocker', () => {
  const req = prerequisiteFixture(); const target = req.stages.find(s => s.id === 'one-build');
  const design = req.stages.find(s => s.id === 'shared-design');
  for (const status of ['pending', 'active', 'waiting_confirmation']) { design.status = status; assert.equal(knownStageBlockers(req, target).length, 1); }
  for (const status of ['completed', 'skipped']) { design.status = status; assert.equal(knownStageBlockers(req, target).length, 0); }
  design.needsReassessment = true; assert.equal(knownStageBlockers(req, target).length, 1);
  assert.deepEqual(Array.from(stagePrerequisites(req, { dependsOn: ['absent-key'] }).unresolved), ['absent-key']);
  assert.equal(stagePrerequisites(req, target).ready, undefined, 'no client promise of fresh reports or business acceptance');
});

test('new-project guidance identifies the actual shared initial stage and Story guidance keeps its scope', () => {
  const req = prerequisiteFixture();
  assert.equal(nextStageInScope(req, '*').id, 'shared-scope');
  assert.equal(nextStageInScope(req, 'one').id, 'one-build');
  assert.equal(nextStageInScope(req, 'missing'), null);
});

test('readable references retain truthful IDs and error recovery identifies the direct prerequisite', () => {
  const req = prerequisiteFixture();
  const ref = entityReference(req, 'stage', 'one-build');
  assert.equal(ref.title, 'Build'); assert.equal(ref.storyId, 'one'); assert.equal(ref.id, 'one-build');
  assert.equal(entityReference(req, 'stage', 'unknown-stage'), null);
  const refs = errorReferences(req, { prerequisiteStageId: 'shared-design', stageId: 'one-build', taskId: 'not-present' });
  assert.deepEqual(Array.from(refs, item => item.title), ['Design', 'Build']);
});

test('form groups account for each contract property exactly once including future required fields', () => {
  const entries = ['stageId', 'title', 'goal', 'scope', 'acceptance', 'qualityChecks', 'assignee', 'policy', 'futureRequired'].map(name => [name, { type: 'string' }]);
  const groups = groupFields(entries);
  const names = Array.from(groups).flatMap(group => Array.from(group.entries, ([name]) => name));
  assert.deepEqual([...names].sort(), entries.map(([name]) => name).sort());
  assert.equal(new Set(names).size, entries.length);
  assert.equal(groups.find(group => group.key === 'other').entries[0][0], 'futureRequired');
});

test('business stage names apply only to unchanged builtin titles and never mutate the records', () => {
  const req = { template: { id: 'keystone-default', version: '1' } }, stage = { stageKey: 'scope', title: 'Scope' };
  const before = structuredClone({ req, stage });
  const t = key => 'readable:' + key;
  assert.equal(displayStageTitle(req, stage, t), 'readable:stageName.scope');
  assert.equal(displayStageTitle(req, { ...stage, title: 'Our discovery' }, t), 'Our discovery');
  assert.equal(displayStageTitle({ template: { id: 'custom', version: '1' } }, stage, t), 'Scope');
  assert.equal(displayStageTitle({ template: { id: 'keystone-default', version: '2' } }, stage, t), 'readable:stageName.scope');
  assert.equal(displayStageTitle({ template: { id: 'custom', version: '2' } }, stage, t), 'Scope');
  assert.equal(displayStageTitle(req, null, t), 'readable:stageNotRecorded');
  assert.deepEqual({ req, stage }, before);
});

test('record scope follows known ownership without confusing shared and Story work', () => {
  const req = { stages: [{ id: 'shared', storyId: null }, { id: 'stage', storyId: 'story' }], tasks: [{ id: 'task', storyId: 'story' }], integrations: [] };
  assert.equal(recordInScope(req, { stageId: 'shared' }, ''), true);
  assert.equal(recordInScope(req, { stageId: 'shared' }, 'story'), false);
  for (const row of [{ stageId: 'stage' }, { taskId: 'task' }, { targetType: 'story', targetId: 'story' }, { targetType: 'task', targetId: 'task' }]) {
    assert.equal(recordInScope(req, row, 'story'), true);
    assert.equal(recordInScope(req, row, ''), false);
  }
});

test('overview exposes multiple active stages, held responsibility and only current confirmation bindings', () => {
  const req = { status: 'active', stages: [{ id: 'active', storyId: null, status: 'active' },
    { id: 'stage', storyId: 'story', status: 'waiting_confirmation', reportId: 'report', iteration: 1, contentVersion: 2, evidenceVersion: 3 }],
    tasks: [boardTask({ id: 'held', status: 'submitted', storyId: 'story' }), boardTask({ id: 'review', status: 'submitted' }), boardTask({ id: 'accepted', status: 'accepted' })],
    attempts: [boardAttempt({ taskId: 'held', status: 'unknown' })],
    checkpoints: [{ id: 'current', stageId: 'stage', decision: 'pending', reportId: 'report', reportVersion: 4, contentVersion: 2, evidenceVersion: 3 },
      { id: 'old', stageId: 'stage', decision: 'pending', reportId: 'report', reportVersion: 3, contentVersion: 2, evidenceVersion: 3 }],
    reports: [{ id: 'report', stageId: 'stage', version: 4, contentVersion: 2, evidenceVersion: 3, iteration: 1 }],
    issues: [{ id: 'open', status: 'open' }, { id: 'resolved', status: 'resolved' }], artifacts: [] };
  const before = structuredClone(req), facts = overviewFacts(req);
  assert.deepEqual(Array.from(facts.activeStages, row => row.id), ['active', 'stage']);
  assert.deepEqual(Array.from(facts.heldTasks, row => row.id), ['held']);
  assert.deepEqual(Array.from(facts.attentionTasks, row => row.id), ['held']);
  assert.deepEqual(Array.from(facts.submittedTasks, row => row.id), ['review']);
  assert.deepEqual(Array.from(facts.checkpoints, row => row.id), ['current']);
  assert.deepEqual(Array.from(facts.issues, row => row.id), ['open']);
  assert.deepEqual(Array.from(overviewFacts(req, 'story').tasks, row => row.id), ['held']);
  assert.deepEqual(req, before);
});

test('all accepted tasks do not turn an active stage into completion or invent overall health', () => {
  const req = { status: 'active', stages: [{ id: 'stage', status: 'active' }], tasks: [boardTask({ status: 'accepted' })], artifacts: [] };
  const facts = overviewFacts(req);
  assert.equal(facts.activeStages[0].status, 'active');
  assert.equal(req.status, 'active');
  assert.equal(Object.hasOwn(facts, 'percent'), false);
  assert.equal(Object.hasOwn(facts, 'healthy'), false);
  assert.equal(facts.recentArtifacts.length, 0);
});

function storyReadingFixture() {
  return {
    id: 'requirement', revision: 7, status: 'active',
    stories: [{ id: 'story-a', title: 'Story A', goal: 'A goal', scope: 'A scope', status: 'active', version: 1, required: true },
      { id: 'story-b', title: 'Story B', goal: 'B goal', scope: 'B scope', status: 'active', version: 1, required: false }],
    stages: [
      { id: 'stage-waiting', storyId: 'story-a', stageKey: 'validation', title: 'Validation', status: 'waiting_confirmation', reportId: 'report-a', contentVersion: 2, evidenceVersion: 3, iteration: 1 },
      { id: 'stage-active', storyId: 'story-a', stageKey: 'implementation', title: 'Implementation', status: 'active', contentVersion: 1, evidenceVersion: 1, iteration: 1 },
      { id: 'stage-done', storyId: 'story-a', stageKey: 'scope', title: 'Scope', status: 'completed', contentVersion: 1, evidenceVersion: 1, iteration: 1 },
      { id: 'stage-reassess', storyId: 'story-b', stageKey: 'design', title: 'Design', status: 'completed', needsReassessment: true, contentVersion: 1, evidenceVersion: 1, iteration: 1 },
      { id: 'stage-shared', storyId: null, stageKey: 'validation', title: 'Shared validation', status: 'active', contentVersion: 1, evidenceVersion: 1, iteration: 1 },
    ],
    tasks: [
      boardTask({ id: 'task-accepted', storyId: 'story-a', stageId: 'stage-done', status: 'accepted', attemptIds: [] }),
      boardTask({ id: 'task-review', storyId: 'story-a', stageId: 'stage-active', status: 'submitted', attemptIds: [] }),
      boardTask({ id: 'task-attention', storyId: 'story-a', stageId: 'stage-active', needsReassessment: true, attemptIds: [] }),
      boardTask({ id: 'task-unknown', storyId: 'story-a', stageId: 'stage-active', attemptIds: ['attempt-unknown'] }),
    ],
    attempts: [{ id: 'attempt-unknown', taskId: 'task-unknown', status: 'unknown' }],
    reports: [{ id: 'report-a', stageId: 'stage-waiting', version: 4, contentVersion: 2, evidenceVersion: 3, iteration: 1 }],
    checkpoints: [{ id: 'checkpoint-a', stageId: 'stage-waiting', decision: 'pending', reportId: 'report-a', reportVersion: 4, contentVersion: 2, evidenceVersion: 3 }],
    issues: [{ id: 'issue-a', storyId: 'story-a', status: 'open', severity: 'blocking' }],
    artifacts: [
      { id: 'artifact-old', storyId: 'story-a', stageId: 'stage-active', title: 'Old result', kind: 'document', applicable: true, createdAt: '2026-11-18T00:00:00Z' },
      { id: 'artifact-new', storyId: 'story-a', stageId: 'stage-active', title: 'New result', kind: 'document', applicable: true, createdAt: '2026-11-20T00:00:00Z' },
    ],
  };
}
const storyReadiness = () => ({ status: 'ready', facts: [
  { targetType: 'story', targetId: 'story-a', facts: { acceptedCurrent: 1, totalNonCancelled: 4 }, observation: { revision: 7 } },
  { targetType: 'story', targetId: 'story-b', facts: { acceptedCurrent: 0, totalNonCancelled: 0 }, observation: { revision: 7 } },
], observations: [] });

test('Story reading keeps acceptance, submission, reassessment, unknown execution and confirmation separate', () => {
  const req = storyReadingFixture(), readiness = storyReadiness();
  const row = storyReadingFacts(req, req.stories[0], readiness);
  assert.deepEqual({ ...row.counts }, { accepted: 1, total: 4 }, 'Host story n/m is consumed verbatim');
  assert.deepEqual(Array.from(row.current, stage => stage.id), ['stage-waiting', 'stage-active']);
  assert.equal(row.artifacts[0].id, 'artifact-new', 'latest result by recorded time');
  assert.deepEqual(Array.from(row.open, checkpoint => checkpoint.id), ['checkpoint-a']);
  assert.deepEqual(Array.from(row.submitted, task => task.id), ['task-review']);
  assert.deepEqual(Array.from(row.attention, task => task.id), ['task-attention']);
  assert.deepEqual(Array.from(row.unknown, task => task.id), ['task-unknown']);
  assert.deepEqual(Array.from(row.reassessment, stage => stage.id), []);
  assert.deepEqual(Array.from(row.issues, issue => issue.id), ['issue-a']);
  assert.equal(row.stages.every(stage => stage.storyId === 'story-a'), true, 'shared stages never join a Story row');
  assert.equal(Object.hasOwn(row, 'percent'), false);
  assert.equal(Object.hasOwn(row, 'weight'), false);
  const stale = storyReadingFacts(req, req.stories[0], { facts: [{ targetType: 'story', targetId: 'story-a',
    facts: { acceptedCurrent: 1, totalNonCancelled: 4 }, observation: { revision: 6 } }] });
  assert.equal(stale.counts, null, 'another revision never supplies the current count');
  const empty = storyReadingFacts(req, req.stories[1], readiness);
  assert.deepEqual({ ...empty.counts }, { accepted: 0, total: 0 });
  assert.equal(empty.tasks.length, 0);
  assert.deepEqual(Array.from(empty.reassessment, stage => stage.id), ['stage-reassess']);
  assert.equal(empty.artifacts.length, 0);
});

test('Story reading excludes project-level unowned issues while overview scope still sees them', () => {
  const base = storyReadingFixture();
  const projectIssue = { id: 'issue-project', status: 'open', severity: 'advisory', title: 'Project level' };
  const req = { ...base, issues: [...base.issues, projectIssue] };
  const row = storyReadingFacts(req, req.stories[0], storyReadiness());
  assert.deepEqual(Array.from(row.issues, issue => issue.id), ['issue-a'], 'an unowned issue must not be counted inside every Story');
  assert.equal(issueInScope(req, projectIssue, 'story-a'), true, 'overview scope still lists project-level issues');
  assert.deepEqual(Array.from(overviewFacts(req, '*').issues, issue => issue.id).sort(), ['issue-a', 'issue-project']);
  const other = storyReadingFacts(req, req.stories[1], storyReadiness());
  assert.deepEqual(Array.from(other.issues, issue => issue.id), [], 'a Story never inherits another Story issue');
});

test('overview Story rows show stage, latest result, pending reasons and result entry without fake progress', () => {
  const api = renderClient(), req = storyReadingFixture(), readiness = storyReadiness();
  const navigation = [], toggled = [];
  const tree = api.ProjectOverview({ req, scope: '*', onNavigate: (...args) => navigation.push(args), onTasks() {}, canDecide: false, t: translate,
    readiness, acceptedCounts: { accepted: 1, total: 4 }, expandedStories: ['story-a', 'story-b'], storyReads: {}, toggleStory: () => {}, reloadStory() {},
    onToggleStory: id => toggled.push(id) });
  const text = treeText(tree);
  assert.ok(text.includes('Story A')); assert.ok(text.includes('Story B'));
  assert.ok(text.includes(translate('overview.storyAcceptedCount', { accepted: 1, total: 4 })));
  assert.ok(text.includes(translate('overview.storyNoTasks')), 'Story B shows no fake zero tasks');
  assert.ok(text.includes(translate('overview.storyNoResults')), 'Story B shows no fake result');
  assert.ok(text.includes(translate('overview.storyPendingConfirm', { count: 1 })));
  assert.ok(text.includes(translate('overview.storyPendingReview', { count: 1 })));
  assert.ok(text.includes(translate('overview.storyPendingAttention', { count: 1 })));
  assert.ok(text.includes(translate('overview.storyPendingUnknown', { count: 1 })));
  assert.ok(text.includes(translate('overview.storyPendingIssues', { count: 1 })));
  assert.ok(text.includes(translate('overview.storyPendingReassessment', { count: 1 })));
  assert.ok(!text.includes(translate('overview.storyNoPending')), 'a pending Story never claims nothing is pending');
  assert.ok(text.includes(translate('overview.storyNoActiveStage')));
  assert.ok(!/\b0\s?%|\b100\s?%/.test(text), 'no invented percentage');
  assert.ok(!text.includes('0 / 0'), 'an empty Story never renders a zero fraction');
  const buttons = nodes(tree).filter(node => node.type === 'Button' && node.props);
  assert.equal(buttons.filter(node => node.props['data-ks-story-shared-stage'] === 'stage-shared').length, 1, 'shared stage appears once');
  assert.equal(buttons.filter(node => node.props['data-ks-story-stage'] === 'stage-shared').length, 0, 'shared stage never repeats inside a Story');
  assert.equal(nodes(tree).filter(node => node.props?.id === 'ks-story-toggle-story-a')[0].props['aria-expanded'], true);
  nodes(tree).find(node => node.props?.id === 'ks-story-toggle-story-b').props.onClick();
  assert.deepEqual(toggled, ['story-b']);
  nodes(tree).find(node => node.type === 'Button' && node.props['data-ks-story-result'] === 'artifact-new').props.onClick();
  assert.deepEqual(JSON.parse(JSON.stringify(navigation.at(-1))), ['evidence', 'story-a', { type: 'artifact', id: 'artifact-new' }], 'result entry targets the exact artifact');
  assert.ok(text.includes(translate('overview.storyReadingLoading')), 'an expanded Story without facts never invents them');
});

test('Story reading copy stays bilingual with matching placeholders', async () => {
  const [en, zh] = await Promise.all(['en', 'zh'].map(async language => JSON.parse(await readFile(new URL(`../locale/${language}.json`, import.meta.url), 'utf8'))));
  const keys = Object.keys(en).filter(key => key.startsWith('overview.story') || key === 'overview.sharedStagesOnce' || key === 'overview.stageAcceptedCount');
  assert.ok(keys.length >= 30, `Story reading copy present (${keys.length})`);
  for (const key of keys) {
    assert.equal(typeof zh[key], 'string', key);
    const placeholders = value => [...value.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();
    assert.deepEqual(placeholders(zh[key]), placeholders(en[key]), key);
  }
});

test('board uses occupied lanes in attention-first order while preserving explicit empty-state browsing', () => {
  const tasks = [boardTask({ id: 'normal' }), boardTask({ id: 'uncertain' }), boardTask({ id: 'accepted', status: 'accepted' })];
  const req = { attempts: [boardAttempt({ taskId: 'uncertain', status: 'cancelling' })] };
  assert.deepEqual(Array.from(boardLanes(req, tasks).visible), ['attention', 'planned', 'accepted']);
  assert.deepEqual(Array.from(boardLanes(req, tasks).empty), ['submitted', 'running']);
  assert.deepEqual(Array.from(boardLanes(req, tasks, 'submitted').visible), ['submitted']);
  assert.equal(boardLanes(req, tasks, '*', true).visible.length, 5);
});

test('historical artifact identity cannot inherit acceptance from a newer task version', () => {
  const task = boardTask({ status: 'accepted', version: 3, attemptIds: ['one', 'two'] });
  const req = { tasks: [task], stages: [{ id: 'stage', iteration: 2 }], attempts: [], artifacts: [] };
  const record = { id: 'record', taskId: 'task', stageId: 'stage', taskVersion: 2, iteration: 2, attemptOrdinal: 2, applicable: true };
  assert.equal(artifactRecordContext(req, record).history, 'result.previousVersion');
  assert.equal(artifactRecordContext(req, record).task.status, 'accepted');
  assert.equal(artifactRecordContext(req, { ...record, applicable: false }).history, 'result.notApplicable');
  assert.equal(artifactRecordContext(req, { ...record, taskVersion: 3, iteration: 1 }).history, 'result.previousIteration');
  assert.equal(artifactRecordContext(req, { ...record, taskVersion: 3, attemptOrdinal: 1 }).history, 'result.previousAttempt');
  req.artifacts.push({ supersedes: 'record', applicable: true });
  assert.equal(artifactRecordContext(req, record).history, 'result.superseded');
});

const fileSource = source.slice(source.indexOf('    /* KEYSTONE_FILE_HELPERS_START */'), source.indexOf('    /* KEYSTONE_FILE_HELPERS_END */'));
const files = runInNewContext(`${basic}\n${fileSource}\n({artifactLocation,safeFileName,unwrapFileResult,checkFileStat,validateFileBytes,readArtifactFile,artifactPreview,inlineArtifactText,fileErrorMessage,artifactReadKey,fileReadCurrent,artifactDownloadBlob})`,
  { URL, Uint8Array, TextEncoder, TextDecoder, Blob });
const fileMeta = (bytes = 3) => ({ absolutePath: '/outside/result.txt', version: 'opaque-file-version', bytes });
const byteResult = (data = new TextEncoder().encode('ok\n')) => ({ ...fileMeta(data.byteLength), data, offset: 0, eof: true });

test('registered file locations preserve local paths and reject unsafe or ambiguous schemes', () => {
  assert.equal(files.artifactLocation('file:///outside/a%20b.txt').path, '/outside/a b.txt');
  assert.equal(files.artifactLocation('/outside/result.txt').path, '/outside/result.txt');
  assert.equal(files.artifactLocation('/outside/trailing space ').path, '/outside/trailing space ');
  assert.equal(files.artifactLocation('https://example.com/result').kind, 'external');
  assert.equal(files.artifactLocation('keystone:attempt/one').kind, 'inline');
  assert.equal(files.artifactLocation(undefined).kind, 'inline');
  for (const uri of ['javascript:alert(1)', 'data:text/html,hello', 'file://other-host/file', 'file:///outside/%GG', 'file:///outside/result#part']) assert.throws(() => files.artifactLocation(uri), { code: 'artifact-file/invalid-uri' });
});

test('file names cannot retain path traversal, control characters or an empty hidden name', () => {
  assert.equal(files.safeFileName('/outside/../report.txt'), 'report.txt');
  assert.doesNotMatch(files.safeFileName('/outside/a\u202eb\n.txt'), /[\u0000-\u001f\u202e/\\]/);
  assert.equal(files.safeFileName('/outside/..'), 'keystone-result');
});

test('complete byte validation preserves the exact native subview and its final newline', async () => {
  const encoded = new TextEncoder().encode('ok\n'), backing = new Uint8Array([99, ...encoded, 98]);
  const view = new Uint8Array(backing.buffer, 1, encoded.length), value = byteResult(view);
  assert.equal(files.validateFileBytes(fileMeta(), value, fileMeta()).data, view);
  const blob = files.artifactDownloadBlob(view);
  assert.deepEqual(new Uint8Array(await blob.arrayBuffer()), encoded);
  assert.equal(await blob.text(), 'ok\n');
});

test('unknown sizes, changed path/version/size and partial byte responses never become a download', () => {
  assert.throws(() => files.checkFileStat({ ...fileMeta(), bytes: undefined }), { code: 'artifact-file/unknown-size' });
  for (const change of [{ version: 'another' }, { absolutePath: '/other' }, { bytes: 4 }]) assert.throws(() => files.validateFileBytes(fileMeta(), byteResult(), { ...fileMeta(), ...change }), { code: 'artifact-file/changed' });
  for (const change of [{ eof: false }, { offset: 1 }, { data: new Uint8Array(2) }, { data: [1, 2, 3] }]) assert.throws(() => files.validateFileBytes(fileMeta(), { ...byteResult(), ...change }, fileMeta()), { code: 'artifact-file/incomplete' });
});

test('bounded preview is explicitly partial and UTF-8 boundary bytes are not replaced or executed', () => {
  const result = { ...fileMeta(300000), data: new Uint8Array(256 * 1024).fill(65), offset: 0, eof: false };
  files.validateFileBytes(fileMeta(300000), result, fileMeta(300000), true);
  assert.throws(() => files.validateFileBytes(fileMeta(300000), result, fileMeta(300000)), { code: 'artifact-file/incomplete' });
  const incomplete = { data: new Uint8Array([65, 0xe4, 0xb8]), eof: false };
  assert.equal(files.artifactPreview({}, incomplete).text, 'A');
  assert.equal(files.artifactPreview({}, incomplete).partial, true);
  assert.throws(() => files.artifactPreview({}, { ...incomplete, eof: true }), { code: 'artifact-file/not-text' });
  const html = '<script>doNotExecute()</script>';
  assert.equal(files.artifactPreview({}, { data: new TextEncoder().encode(html), eof: true }).text, html);
  assert.throws(() => files.artifactPreview({}, { data: new Uint8Array([1, 0, 2]), eof: true }), { code: 'artifact-file/not-text' });
});

test('native output text requires matching format and attempt identity and does not infer success', () => {
  const record = { attemptId: 'attempt', childSessionId: 'child', stopReason: 'failed', output: [{ type: 'reasoning', text: 'not the result' }, { type: 'text', text: 'Recorded failure text' }] };
  const value = { data: new TextEncoder().encode(JSON.stringify(record) + '\n'), eof: true };
  const artifact = { kind: 'execution_result', attemptId: 'attempt' };
  const preview = files.artifactPreview(artifact, value, { childSessionId: 'child' });
  assert.equal(preview.native, true); assert.equal(preview.text, 'Recorded failure text');
  assert.equal(files.artifactPreview({ ...artifact, attemptId: 'another' }, value).native, false);
  assert.equal(files.artifactPreview(artifact, value, { childSessionId: 'another' }).native, false);
  assert.equal(files.inlineArtifactText({ content: '{"success":true}' }), null);
  const malformed = { ...record, output: [{ type: 'text', text: { success: true } }] };
  assert.equal(files.artifactPreview(artifact, { data: new TextEncoder().encode(JSON.stringify(malformed)), eof: true }).native, false);
});

test('current UI actor and raw-byte full options survive the stat-read-stat sequence', async () => {
  const calls = [], signal = new AbortController().signal;
  const remote = {
    stat: async (session, path, abort) => {
      if (typeof path !== 'string') throw Object.assign(new Error('legacy string path required'), { code: 'gateway/input-invalid' });
      calls.push({ method: 'stat', session, path, abort });
      return { ok: true, value: fileMeta() };
    },
    readBytes: async (session, path, options, abort) => {
      if (typeof path !== 'string') throw Object.assign(new Error('legacy string path required'), { code: 'gateway/input-invalid' });
      calls.push({ method: 'readBytes', session, path, options, abort });
      return { ok: true, value: byteResult() };
    },
  };
  const result = await files.readArtifactFile(remote, 'current-viewer', '/outside/result.txt', false, signal);
  assert.deepEqual(calls.map(call => call.method), ['stat', 'readBytes', 'stat']);
  for (const call of calls) { assert.equal(call.session, 'current-viewer'); assert.equal(call.path, '/outside/result.txt'); assert.equal(call.abort, signal); }
  assert.equal(Object.keys(calls[1].options).length, 0);
  assert.equal(new TextDecoder().decode(result.data), 'ok\n');
});

test('DSH 0.4 location arguments are preferred when the host accepts them', async () => {
  const calls = [], signal = new AbortController().signal;
  const remote = {
    stat: async (session, location, abort) => {
      if (typeof location !== 'object' || typeof location.path !== 'string') throw Object.assign(new Error('location required'), { code: 'gateway/input-invalid' });
      calls.push({ method: 'stat', session, location, abort });
      return { ok: true, value: fileMeta() };
    },
    readBytes: async (session, location, options, abort) => {
      if (typeof location !== 'object' || typeof location.path !== 'string') throw Object.assign(new Error('location required'), { code: 'gateway/input-invalid' });
      calls.push({ method: 'readBytes', session, location, options, abort });
      return { ok: true, value: byteResult() };
    },
  };
  const result = await files.readArtifactFile(remote, 'current-viewer', '/outside/result.txt', false, signal);
  assert.deepEqual(calls.map(call => call.method), ['stat', 'readBytes', 'stat']);
  for (const call of calls) {
    assert.equal(call.session, 'current-viewer');
    assert.equal(typeof call.location, 'object');
    assert.equal(call.location.path, '/outside/result.txt');
    assert.equal(Object.keys(call.location).length, 1);
    assert.equal(call.abort, signal);
  }
  assert.equal(new TextDecoder().decode(result.data), 'ok\n');
});

test('empty preview uses complete options instead of an invalid zero-length byte window', async () => {
  let options;
  const remote = { stat: async () => ({ ok: true, value: fileMeta(0) }), readBytes: async (_session, _path, value) => { options = value; return { ok: true, value: byteResult(new Uint8Array(0)) }; } };
  const result = await files.readArtifactFile(remote, 'viewer', '/outside/result.txt', true, new AbortController().signal);
  assert.equal(Object.keys(options).length, 0); assert.equal(result.data.byteLength, 0); assert.equal(result.eof, true);
});

test('server refusals and transport failures keep their own cause and do not trigger a range bypass', async () => {
  const refusal = { code: 'workspace-file/too-large', message: 'deployed cap', details: { limit: 1024 } };
  assert.throws(() => files.unwrapFileResult({ ok: false, error: refusal }), error => error.code === refusal.code && error.details === refusal);
  const transport = new Error('transport stopped');
  await assert.rejects(files.readArtifactFile({ stat: async () => { throw transport; }, readBytes() {} }, 'viewer', '/file', false, new AbortController().signal), error => error === transport);
  let reads = 0;
  await assert.rejects(files.readArtifactFile({ stat: async () => ({ ok: true, value: fileMeta(33 * 1024 * 1024) }), readBytes: async () => { reads++; } }, 'viewer', '/file', false, new AbortController().signal), { code: 'artifact-file/too-large' });
  assert.equal(reads, 0);
  assert.notEqual(files.fileErrorMessage({ code: 'EACCES' }, key => key), files.fileErrorMessage({ code: 'workspace-file/not-found' }, key => key));
});

test('late or cancelled file work cannot remain current after session/project/artifact/URI changes', async () => {
  const artifact = { id: 'artifact', version: 1, uri: '/file' }, signal = new AbortController().signal;
  const key = files.artifactReadKey('viewer', 'project', artifact);
  assert.equal(files.fileReadCurrent(key, key, 1, 1, signal), true);
  for (const changed of [files.artifactReadKey('other', 'project', artifact), files.artifactReadKey('viewer', 'other', artifact), files.artifactReadKey('viewer', 'project', { ...artifact, id: 'other' }), files.artifactReadKey('viewer', 'project', { ...artifact, uri: '/other' }), files.artifactReadKey('viewer', 'project', { ...artifact, version: 2 })]) assert.equal(files.fileReadCurrent(key, changed, 1, 1, signal), false);
  assert.equal(files.fileReadCurrent(key, key, 1, 2, signal), false);
  let settle, reads = 0;
  const controller = new AbortController();
  const pending = files.readArtifactFile({ stat: () => new Promise(resolve => { settle = resolve; }), readBytes: () => { reads++; } }, 'viewer', '/file', false, controller.signal);
  controller.abort(); settle({ ok: true, value: fileMeta() });
  await assert.rejects(pending, { code: 'gateway/cancelled' });
  assert.equal(reads, 0); assert.equal(files.fileReadCurrent(key, key, 1, 1, controller.signal), false);
});

// Actual field/panel consumers, using element arguments only: no React mount, Client DI or GUI claim.
const messages = JSON.parse(source.match(/\/\* KEYSTONE_MESSAGES_START \*\/\s*([\s\S]*?)\s*\/\* KEYSTONE_MESSAGES_END \*\//)[1]);
const translate = (key, values = {}) => String(messages[key]?.[1] ?? key).replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(values, name) ? String(values[name]) : match);
const part = (first, last) => source.slice(source.indexOf(first), source.indexOf(last, source.indexOf(first)));
const labelSource = part('    function referenceLabel(', '    function sessionLabel(');
const choiceSource = source.match(/    function objectName[^\n]+/)[0] + '\n' + part('    function choicesFor(', '    function TextLines(');
const fieldSource = source.match(/    const LONG_FIELDS = [^\n]+/)[0] + '\n' + source.match(/    const ID_LISTS = [^\n]+/)[0] + '\n' + part('    const FIELD_ORDER =', '    function fieldLabel(') + '\n' + source.match(/    function fieldLabel[^\n]+/)[0] + '\n' + source.match(/    function enumLabel[^\n]+/)[0] + '\n' + part('    function SchemaField(', '    function checkPresence(');
const reportHelpersSource = part('    function uiLocale(', '    function EvidenceView(');
const reportsViewSource = part('    function ReportsView(', '    function IntegrationView(');
const presenceSource = part('    function checkPresence(', '    function formSeed(');
const deliverySource = part('    function deliveryLabel(', '    function LeaderContinue(');
const overviewSource = part('    function ProjectOverview(', '    function LeaderContinue(');
const panelSource = part('      const panels = {', '      const listed = ');
const element = (type, props, ...children) => ({ type, props: props || {}, children });
const nodes = value => !value || typeof value !== 'object' ? [] : Array.isArray(value) ? value.flatMap(nodes) : [value, ...nodes(value.children)];
const treeText = value => value == null || typeof value === 'boolean' ? '' : typeof value !== 'object' ? String(value) : Array.isArray(value) ? value.map(treeText).join('\n') : treeText(value.children);
function renderClient(context = {}) {
  return runInNewContext(`${basic}\n${eligibility}\n${helpers}\n${boardSource}\n${fileSource}\n${labelSource}\n${choiceSource}\n${fieldSource}\n${reportHelpersSource}\n${reportsViewSource}\n${presenceSource}\n${deliverySource}\n${overviewSource}\n${panelSource}\n({referenceChoices,referenceLabel,entityReference,choicesFor,SchemaField,FormFields,overviewFacts,stageAttentionReason,checkpointBindingCurrent,ProjectOverview,panels,ReportsView,when,localizedErrorText,historyActionLabel,actorLabel,historyEntityLabel,checkPresence,DeliveryRecord})`,
    { MESSAGES: messages, h: element, React: { useId: () => 'fixture-field' }, Button: 'Button', ProjectedButton: 'ProjectedButton', ReadinessPanel: 'ReadinessPanel', Status: 'Status', StoryName: 'StoryName', ActionButton: 'ActionButton', Values: 'Values', Note: 'Note', Empty: 'Empty', Glyph: 'Glyph', URL, Uint8Array, TextEncoder, TextDecoder, Blob,
      req: null, scope: '*', cap: { canDecide: false }, t: translate, onNavigate() {}, readiness: null, acceptedCounts: null, expandedStories: [], storyReads: {}, toggleStory() {}, reloadStory() {}, ...context });
}
const fixtureBoundary = title => ({ title, goal: 'Observable fixture result', scope: 'Client regression fixture', nonGoals: ['No external operations'], acceptance: ['Result recorded'], qualityChecks: [] });
function clientEngine(t) {
  const store = new SqliteStore(':memory:'); t.after(() => store.close());
  const engine = new KeystoneEngine(store), actor = { kind: 'agent', sessionId: 'client-fixture-leader' };
  let serial = 0;
  const created = engine.execute({ action: 'create_requirement', requestId: `client-${++serial}`, data: { ...fixtureBoundary('Client fixture'), policy: { mode: 'every_stage', checkpoints: [] }, delivery: { kind: 'documents', target: 'Fixture result' } } }, actor);
  const requirementId = created.requirementId;
  const current = () => engine.query({ view: 'requirement', requirementId }).result.requirement;
  const run = (action, data, acting = actor) => engine.execute({ action, requirementId, expectedRevision: current().revision, requestId: `client-${++serial}`, data }, acting);
  const user = { kind: 'user', sessionId: actor.sessionId, commandId: 'client-fixture-user' };
  return { current, run, actor, user };
}
function waitingFixture(f) {
  const stageId = f.current().stages.find(row => row.stageKey === 'scope').id;
  f.run('start_stage', { stageId });
  const artifact = f.run('register_artifact', { stageId, kind: 'scope-brief', title: 'Fixture result', uri: 'file:///fixture.txt', content: 'Recorded result' }).result.entity;
  const report = () => f.run('report_stage', { stageId, summary: 'Fixture outcome', results: 'Result recorded', artifactIds: [artifact.id], verificationIds: f.current().verifications.map(row => row.id), risks: [], nextSteps: 'Review this report' });
  report();
  const checkpoint = f.run('advance_stage', { stageId }).result.entity;
  return { stageId, checkpoint, report };
}
const binding = checkpoint => ({ checkpointId: checkpoint.id, reportId: checkpoint.reportId, reportVersion: checkpoint.reportVersion });

test('legal same-name Story, Task and Stage candidates remain visibly distinct and submit exact IDs', t => {
  const f = clientEngine(t);
  f.run('add_story', fixtureBoundary('同名交付')); f.run('add_story', fixtureBoundary('同名交付'));
  const stageId = f.current().stages.find(row => row.stageKey === 'scope').id;
  f.run('start_stage', { stageId });
  for (let index = 0; index < 2; index++) f.run('add_task', { ...fixtureBoundary('同名任务'), stageId, inputs: 'Fixture inputs', outputs: 'Fixture output', assignee: f.actor.sessionId, readOnly: true });
  const req = f.current(), before = structuredClone(req), api = renderClient();
  for (const name of ['storyId', 'taskId', 'stageId']) {
    let changed;
    const expected = Array.from(api.choicesFor(name, {}, req, [], translate), row => row.value);
    const tree = api.SchemaField({ name, schema: { type: 'string' }, value: expected[0], path: [name], required: true, draft: {}, req, templates: [], action: 'add_task', locked: [],
      onChange: (path, value) => { changed = { path, value }; }, disabled: false, sessionId: f.actor.sessionId, t: translate });
    const options = nodes(tree).filter(node => node.type === 'option' && node.props.value);
    assert.deepEqual(options.map(node => node.props.value), expected);
    assert.equal(new Set(options.map(treeText)).size, options.length, name);
    const select = nodes(tree).find(node => node.type === 'select');
    select.props.onChange({ target: { value: expected[1] } });
    assert.deepEqual(changed, { path: [name], value: expected[1] });
  }
  assert.deepEqual(req, before);
});

test('candidate context appears only for visible conflicts and full IDs resolve abbreviated-ID collisions', () => {
  const api = renderClient(), req = { stories: [{ id: 'story-first-record', title: 'Same', goal: 'Collect questions', status: 'planned' }, { id: 'story-second-record', title: 'Same', goal: 'Collect decisions', status: 'planned' }] };
  const options = api.choicesFor('storyId', {}, req, [], translate), before = JSON.stringify(options);
  const labels = Array.from(api.referenceChoices(options, 'story', req, translate), row => row.label);
  assert.notEqual(labels[0], labels[1]); assert.ok(labels[0].includes('Collect questions')); assert.ok(labels[1].includes('Collect decisions'));
  assert.ok(!labels[0].includes(req.stories[0].id)); assert.equal(JSON.stringify(options), before);
  const single = api.referenceChoices([options[0]], 'story', req, translate)[0];
  assert.equal(single.label, api.referenceLabel(api.entityReference(req, 'story', single.value), req, translate));
  req.stories = ['aaa', 'bbb'].map(part => ({ id: 'story-0123456789-' + part + '-123456', title: 'Same', goal: 'Same goal', status: 'planned' }));
  const collided = Array.from(api.referenceChoices(api.choicesFor('storyId', {}, req, [], translate), 'story', req, translate));
  assert.equal(new Set(collided.map(row => row.label)).size, 2);
  for (const row of collided) assert.ok(row.label.endsWith(row.value));
});

test('real Engine business goals containing other candidate IDs cannot collide after final disambiguation', t => {
  const f = clientEngine(t), api = renderClient();
  for (let index = 0; index < 4; index++) f.run('add_story', { ...fixtureBoundary('Same'), goal: 'g' });
  const stories = f.current().stories, first = stories[0].id;
  const short = first.slice(0, 14) + '…' + first.slice(-6);
  f.run('update_story', { storyId: stories[2].id, goal: 'g · ' + short, reason: 'Reproduce the short-ID business-label collision' });
  f.run('update_story', { storyId: stories[3].id, goal: 'g · ' + first, reason: 'Reproduce the subsequent full-ID business-label collision' });
  const req = f.current(), before = structuredClone(req), expected = req.stories.map(row => row.id);
  for (const language of [0, 1]) {
    let submitted;
    const t = (key, values = {}) => String(messages[key]?.[language] ?? key).replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(values, name) ? String(values[name]) : match);
    const tree = api.SchemaField({ name: 'storyId', schema: { type: 'string' }, value: undefined, path: ['storyId'], required: true, draft: {}, req, templates: [], action: 'add_task', locked: [],
      onChange: (path, value) => { submitted = { path, value }; }, disabled: false, sessionId: f.actor.sessionId, t });
    const options = nodes(tree).filter(node => node.type === 'option' && node.props.value);
    assert.equal(new Set(options.map(treeText)).size, 4);
    assert.deepEqual(options.map(node => node.props.value), expected);
    assert.deepEqual(options.map(node => node.props.title), expected);
    for (const [index, node] of options.entries()) assert.ok(treeText(node).startsWith((index + 1) + '. '));
    nodes(tree).find(node => node.type === 'select').props.onChange({ target: { value: expected[3] } });
    assert.deepEqual(submitted, { path: ['storyId'], value: expected[3] });
  }
  assert.deepEqual(req, before);
});

test('real Engine evidence changes keep stale waiting stages actionable while refusing their old decision', t => {
  const f = clientEngine(t), api = renderClient(), fixture = waitingFixture(f);
  assert.equal(api.overviewFacts(f.current()).checkpoints.length, 1);
  assert.equal(api.overviewFacts(f.current()).attentionStages.length, 0);
  f.run('record_verification', { targetType: 'stage', targetId: fixture.stageId, targetVersion: f.current().stages.find(row => row.id === fixture.stageId).contentVersion, check: 'Additional check', result: 'passed', basis: 'tool_run', evidence: 'New evidence after the report' });
  const current = f.current(), facts = api.overviewFacts(current), navigation = [];
  assert.equal(current.stages.find(row => row.id === fixture.stageId).status, 'waiting_confirmation');
  assert.equal(facts.checkpoints.length, 0); assert.equal(facts.attentionStages[0].id, fixture.stageId);
  const tree = api.ProjectOverview({ req: current, scope: '*', onNavigate: (...args) => navigation.push(args), onTasks() {}, canDecide: true, t: translate });
  assert.ok(!treeText(tree).includes(translate('overview.noRecordedActions')));
  nodes(tree).find(node => node.type === 'Button' && node.children.includes(translate('overview.updateReport'))).props.onClick();
  assert.deepEqual(navigation, [['reports', '']]);
  assert.throws(() => f.run('checkpoint_decide', { ...binding(fixture.checkpoint), decision: 'approved', reason: 'Old report' }, f.user), { code: 'STALE_REPORT' });
  fixture.report();
  const fresh = f.run('advance_stage', { stageId: fixture.stageId }).result.entity;
  assert.equal(api.checkpointBindingCurrent(f.current(), binding(fixture.checkpoint)), false);
  assert.equal(api.checkpointBindingCurrent(f.current(), binding(fresh)), true);
  assert.equal(api.overviewFacts(f.current()).attentionStages.length, 0);
  f.run('checkpoint_decide', { ...binding(fresh), decision: 'approved', reason: 'Current report' }, f.user);
  assert.equal(f.current().stages.find(row => row.id === fixture.stageId).status, 'completed');
});

for (const terminal of ['completed', 'skipped']) test(`real Engine ${terminal} stages needing reassessment remain visible in overview attention`, t => {
  const f = clientEngine(t), api = renderClient(), fixture = waitingFixture(f);
  f.run('checkpoint_decide', { ...binding(fixture.checkpoint), decision: 'approved', reason: 'Current report' }, f.user);
  let stageId = fixture.stageId;
  if (terminal === 'skipped') {
    stageId = f.current().stages.find(row => row.stageKey === 'design').id;
    const checkpoint = f.run('skip_stage', { stageId, reason: 'No separate design is needed' }).result.entity;
    f.run('checkpoint_decide', { ...binding(checkpoint), decision: 'approved', reason: 'Reviewed optional scope' }, f.user);
  }
  assert.equal(f.current().stages.find(row => row.id === stageId).status, terminal);
  f.run('record_verification', { targetType: 'stage', targetId: stageId, targetVersion: f.current().stages.find(row => row.id === stageId).contentVersion, check: 'New negative check', result: 'failed', basis: 'tool_run', evidence: 'A recorded counterexample' });
  const req = f.current(), facts = api.overviewFacts(req), navigation = [];
  assert.equal(req.stages.find(row => row.id === stageId).needsReassessment, true);
  assert.equal(facts.activeStages.some(row => row.id === stageId), false);
  assert.equal(facts.attentionStages.some(row => row.id === stageId), true);
  const tree = api.ProjectOverview({ req, scope: '*', onNavigate: (...args) => navigation.push(args), onTasks() {}, canDecide: true, t: translate });
  assert.ok(treeText(tree).includes(translate('overview.stageReassessment')));
  nodes(tree).find(node => node.type === 'Button' && node.children.includes(translate('overview.viewStages'))).props.onClick();
  assert.deepEqual(navigation[0], ['stages', '']);
});

test('actual panels-to-overview button wiring preserves Story/shared/all scope without rewriting it', () => {
  const req = { id: 'project', stories: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }], stages: [], attempts: [], checkpoints: [], reports: [], issues: [], artifacts: [], tasks: [] };
  for (const storyId of [null, 'a', 'b']) req.tasks.push(boardTask({ id: 'attention-' + storyId, title: 'Attention', storyId, needsReassessment: true }), boardTask({ id: 'review-' + storyId, title: 'Review', storyId, status: 'submitted' }));
  for (const scope of ['a', '', '*']) for (const [label, lane] of [['overview.checkAttention', 'attention'], ['overview.reviewTasks', 'submitted'], ['overview.viewTasks', '*']]) {
    const navigation = { scope, tab: 'projectOverview', focus: '*' }, scopeWrites = []; let invalidations = 0;
    const api = renderClient({ req, scope, clearNavigation: () => { invalidations++; }, setScope: value => { scopeWrites.push(value); navigation.scope = value; }, setTab: value => { navigation.tab = value; }, setFocus: value => { navigation.focus = value; } });
    const mountedArguments = api.panels.projectOverview();
    const tree = api.ProjectOverview(mountedArguments.props);
    nodes(tree).find(node => node.type === 'Button' && node.children.includes(translate(label))).props.onClick();
    assert.deepEqual(navigation, { scope, tab: 'tasks', focus: lane }); assert.equal(scopeWrites.length, 0);
    assert.equal(invalidations, 1);
  }
});

test('a not-started stage never asks the user to update a report that does not exist', () => {
  const stage = { id: 'stage-pending', storyId: 'story-a', stageKey: 'validation', status: 'pending', contentVersion: 1, iteration: 1 };
  const req = { id: 'req', revision: 3, stories: [{ id: 'story-a', title: 'Story A' }], stages: [stage], tasks: [], criteria: [],
    issues: [], attempts: [], artifacts: [], checkpoints: [], reports: [], integrations: [], verifications: [], relations: [] };
  const readiness = { status: 'ready', facts: [{ targetType: 'stage', targetId: stage.id,
    facts: { reportCurrent: false, requiresUserConfirmation: false }, observation: { revision: 3 } }], observations: [] };
  const args = { req, scope: '*', readiness, acceptedCounts: { accepted: 0, total: 0 }, expandedStories: ['story-a'],
    storyReads: { 'story-a': { status: 'ready', facts: readiness.facts } }, onToggleStory() {}, onNavigate() {}, onTasks() {}, canDecide: false, t: translate };
  const api = renderClient();
  const pending = treeText(api.ProjectOverview(args));
  assert.doesNotMatch(pending, /请先更新说明|Update it before confirming/);
  const active = { ...args, req: { ...req, stages: [{ ...stage, status: 'active' }] } };
  assert.match(treeText(api.ProjectOverview(active)), /请先更新说明/);
});

test('a project with no execution tasks never renders an invented 0 / 0 acceptance fraction', () => {
  const req = { id: 'empty', revision: 1, stories: [{ id: 's', title: 'Empty story' }], stages: [], tasks: [], criteria: [],
    issues: [], attempts: [], artifacts: [], checkpoints: [], reports: [], integrations: [], verifications: [], relations: [] };
  const readiness = { status: 'ready', facts: [{ targetType: 'story', targetId: 's',
    facts: { acceptedCurrent: 0, totalNonCancelled: 0 }, observation: { revision: 1 } }], observations: [] };
  const api = renderClient({ req, scope: '*', readiness });
  const tree = api.ProjectOverview({ req, scope: '*', readiness, acceptedCounts: { accepted: 0, total: 0 },
    onNavigate() {}, onTasks() {}, canDecide: false, t: translate });
  const text = treeText(tree);
  assert.doesNotMatch(text, /0\s*\/\s*0/, 'an empty project must not show a zero fraction');
  assert.match(text, /尚无执行任务/);

  const liveTree = api.ProjectOverview({ req, scope: '*', readiness, acceptedCounts: { accepted: 0, total: 0 },
    onNavigate() {}, onTasks() {}, canDecide: false, ctx: {}, sessionId: 'leader', canAutopilot: true, t: translate });
  assert.ok(nodes(liveTree).some(node => typeof node.type === 'function' && node.type.name === 'AutopilotBar'));
});

test('unanchored relative artifact paths are rejected before any current-viewer file call', async () => {
  const calls = [], remote = { stat: async (...args) => { calls.push(['stat', ...args]); return { ok: true, value: fileMeta() }; }, readBytes: async (...args) => { calls.push(['readBytes', ...args]); return { ok: true, value: byteResult() }; } };
  for (const path of ['reports/result.txt', './result.txt', '../result.txt', 'C:result.txt', 'file:reports/result.txt']) {
    assert.throws(() => files.artifactLocation(path), { code: 'artifact-file/relative-path' });
    for (const actor of ['viewer-in-workspace-a', 'viewer-in-workspace-b']) await assert.rejects(files.readArtifactFile(remote, actor, path, false, new AbortController().signal), { code: 'artifact-file/relative-path' });
  }
  assert.equal(calls.length, 0);
  assert.equal(files.fileErrorMessage({ code: 'artifact-file/relative-path' }, translate), translate('file.error.relative'));
  assert.equal(files.artifactLocation('file:///outside/result.txt').path, '/outside/result.txt');
});

test('artifact candidates exclude failed, superseded, stale-version and stale-attempt results', () => {
  const api = renderClient();
  const base = { stageId: 'stage', storyId: 'story', taskId: 'task', taskVersion: 2, attemptOrdinal: 1, iteration: 1, applicable: true, title: 'Result' };
  const req = {
    stages: [{ id: 'stage', iteration: 1 }], tasks: [{ id: 'task', version: 2, attemptIds: ['attempt-1'] }], attempts: [],
    artifacts: [
      { ...base, id: 'current' },
      { ...base, id: 'failed', applicable: false },
      { ...base, id: 'old-version', taskVersion: 1 },
      { ...base, id: 'old-attempt', attemptOrdinal: 0 },
      { ...base, id: 'old-iteration', iteration: 0 },
      { ...base, id: 'superseded' },
      { ...base, id: 'replacement', supersedes: 'superseded' },
    ],
  };
  const values = api.choicesFor('artifactIds', { taskId: 'task', stageId: 'stage' }, req, [], translate).map(option => option.value);
  assert.deepEqual(values, ['current', 'replacement']);
});

test('project-wide issues and decisions stay visible under a Story scope', () => {
  const req = { stages: [{ id: 'stage-a', storyId: 'story-a' }], tasks: [{ id: 'task-a', storyId: null }] };
  assert.equal(issueInScope(req, { id: 'issue-project', title: 'Project issue' }, 'story-a'), true);
  assert.equal(issueInScope(req, { id: 'issue-a', storyId: 'story-a' }, 'story-a'), true);
  assert.equal(issueInScope(req, { id: 'issue-b', storyId: 'story-b' }, 'story-a'), false);
  assert.equal(issueInScope(req, { id: 'issue-stage', stageId: 'stage-a' }, 'story-a'), true);
  assert.equal(decisionInScope({ storyIds: [] }, 'story-a'), true);
  assert.equal(decisionInScope({ storyIds: ['story-a'] }, 'story-a'), true);
  assert.equal(decisionInScope({ storyIds: ['story-b'] }, 'story-a'), false);
  assert.equal(decisionInScope({ storyIds: ['story-b'] }, '*'), true);
});

test('selected_stages renders stage-key choices and other policy modes hide them', () => {
  const api = renderClient();
  const schema = { type: 'object', properties: {
    mode: { type: 'string', enum: ['every_stage', 'selected_stages', 'autonomous'] },
    checkpoints: { type: 'array', items: { type: 'string' }, minItems: 1 },
  }, required: ['mode', 'checkpoints'] };
  const req = { template: { stages: [{ stageKey: 'scope', title: 'Scope' }, { stageKey: 'design', title: 'Design' }] }, stories: [], stages: [], tasks: [] };
  const render = mode => api.FormFields({ schema, value: { mode, checkpoints: [] }, base: ['policy'], draft: { policy: { mode } }, req,
    templates: [req.template], action: 'create_requirement', locked: [], onChange() {}, disabled: false, sessionId: 'session', t: translate });
  const showsCheckpoints = mode => nodes(render(mode)).some(node => node.props?.name === 'checkpoints');
  assert.equal(showsCheckpoints('selected_stages'), true);
  assert.equal(showsCheckpoints('every_stage'), false);
  const field = api.SchemaField({ name: 'checkpoints', schema: schema.properties.checkpoints, value: [], path: ['policy', 'checkpoints'], required: true,
    draft: { policy: { mode: 'selected_stages' } }, req, templates: [req.template], action: 'create_requirement', locked: [], onChange() {}, disabled: false, sessionId: 'session', t: translate });
  assert.ok(nodes(field).filter(node => node.type === 'input' && node.props?.type === 'checkbox').length >= 2);
});

test('real Engine issue and decision writes are visible in the ReportsView after refresh', t => {
  const f = clientEngine(t), api = renderClient();
  f.run('record_issue', { title: 'Recorded issue', detail: 'Observed detail', severity: 'advisory', owner: f.actor.sessionId });
  f.run('record_decision', { title: 'Recorded decision', reason: 'Observed reason', decision: 'Keep it', storyIds: [] });
  const req = f.current();
  assert.equal(req.issues.length, 1);
  assert.equal(req.decisions.length, 1);
  for (const scope of ['*', '']) {
    const tree = api.ReportsView({ req, scope, open() {}, disabled: false, canDecide: true, canMutate: true, onNavigate() {}, t: translate });
    const text = treeText(tree);
    assert.ok(text.includes('Recorded issue'));
    assert.ok(text.includes('Recorded decision'));
    assert.ok(text.includes(translate('issues') + ' · 1'));
    assert.ok(text.includes(translate('decisions') + ' · 1'));
  }
});

test('UI dates use a stable local YYYY-MM-DD HH:mm shape', () => {
  const api = renderClient();
  assert.match(api.when('2026-11-05T08:30:52Z'), /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
  assert.equal(api.when('not-a-date'), 'not-a-date');
});

test('known business errors and history labels are localized without object literals', () => {
  const api = renderClient();
  assert.equal(api.localizedErrorText({ message: 'Result artifact does not belong to the current task result.' }, translate), translate('errmsg.artifactNotCurrent'));
  assert.equal(api.historyActionLabel('_reserve_attempt', translate), translate('actionLabel.reserveAttempt'));
  const actor = api.actorLabel({ kind: 'user', sessionId: 'session-1234567890abc' }, translate);
  assert.ok(actor.includes(translate('history.actorUser')));
  assert.ok(!actor.includes('[object Object]'));
  assert.equal(api.historyEntityLabel({ after: { title: 'Business object' } }, translate), 'Business object');
});

test('modal layering, native-validation suppression and selected-state styles stay wired', () => {
  assert.match(source, /noValidate: true/);
  assert.match(source, /ks-modal ks-modal-top/);
  assert.match(source, /detailKeyDown/);
  assert.match(source, /\[aria-pressed=true\]/);
  assert.match(source, /function DeliveryRecord\(/);
});

test('presence validation rejects an empty required enum but allows an omitted optional enum', () => {
  const api = renderClient();
  const schema = { type: 'object', properties: {
    delivery: { type: 'object', properties: { kind: { type: 'string', enum: ['documents', 'review_branch'] } }, required: ['kind'] },
    note: { type: 'string', enum: ['a', 'b'] },
  }, required: ['delivery'] };
  assert.equal(api.checkPresence(schema, { delivery: { kind: '' } }), 'delivery.kind');
  assert.equal(api.checkPresence(schema, { delivery: { kind: 'documents' } }), null);
  assert.equal(api.checkPresence(schema, { delivery: { kind: 'documents' }, note: 'b' }), null);
});

test('delivery record renders human-readable facts without a stray zero', () => {
  const api = renderClient();
  const req = {
    id: 'req', status: 'delivered', version: 3,
    delivery: { kind: 'documents', target: 'Delivery target' },
    deliveryResult: { summary: 'Delivered summary', artifactIds: ['artifact-a'], verificationIds: [], version: 3, deliveredAt: '2026-11-05T08:00:00Z' },
    artifacts: [{ id: 'artifact-a', title: 'Result A' }],
  };
  const tree = api.DeliveryRecord({ req, t: translate });
  const text = treeText(tree);
  assert.ok(text.includes('Delivered summary'));
  assert.ok(text.includes('Result A'));
  assert.ok(!/(^|\n)0($|\n)/.test(text));
});

test('supersedes candidates do not cross task ownership', () => {
  const api = renderClient();
  const base = { stageId: 'stage', storyId: 'story', iteration: 1, taskVersion: 1, attemptOrdinal: 0, applicable: true, title: 'Result' };
  const req = { stages: [{ id: 'stage', iteration: 1 }], tasks: [{ id: 'task', version: 1, attemptIds: [] }], attempts: [], artifacts: [
    { ...base, id: 'stage-owned' }, { ...base, id: 'task-owned', taskId: 'task' },
  ] };
  assert.deepEqual(api.choicesFor('supersedes', { stageId: 'stage' }, req, [], translate).map(item => item.value), ['stage-owned']);
});

test('contract validator messages are localized too', () => {
  const api = renderClient();
  assert.equal(api.localizedErrorText({ message: 'Value is not in the allowed enumeration.' }, translate), translate('errmsg.invalidEnum'));
  assert.equal(api.localizedErrorText({ message: 'Accepted task has no applicable submitted result artifact.' }, translate), translate('errmsg.acceptedNoResult'));
});

// Readiness runs the production page reader/identity/channel helpers against real Service/Engine/SQLite.
// Transport perturbations below are controlled inputs, not another business model or a React mount.
const readinessSource = part('    /* KEYSTONE_READINESS_HELPERS_START */', '    /* KEYSTONE_READINESS_HELPERS_END */');
const rpcSource = part('    function uiError(', '    const ICON_PATHS =');
const prettySource = source.match(/    const pretty =[^\n]+/)[0];
const readinessApi = (fetch = async () => { throw new Error('No HTTP'); }) => runInNewContext(
  `${basic}\n${prettySource}\n${rpcSource}\n${readinessSource}\n({rpc, assertOK, checkReadiness, readReadinessFacts, readinessCurrent, readinessChannel, readinessIntent, readinessCounts, readinessScope, resolveObjectLocation})`,
  { fetch, Error, URL, AbortController, Date, Set, Map, JSON });
const readinessQuery = (f, query, source = 'agent') => f.service.handle(f.leader, JSON.parse(JSON.stringify(query)), source, source === 'user' ? { commandId: 'read-only-test' } : {});
const canonical = value => JSON.parse(JSON.stringify(value));

test('readiness pages retain single-owner business facts, actual nextOffset and per-response observations without cached actions', async t => {
  const f = await hostFixture(t); const { task } = await f.readyTask();
  for (let i = 0; i < 101; i++) await f.mutate('add_task', { ...scopeData('Page task ' + i), stageId: task.stageId, storyId: task.storyId, inputs: 'Input', outputs: 'Result', assignee: 'fixture' });
  const req = await f.read(), api = readinessApi(), calls = [], pages = [], ac = new AbortController();
  const before = JSON.stringify(req);
  const result = await api.readReadinessFacts(async query => { calls.push(canonical(query)); const value = await readinessQuery(f, query); pages.push(value.result); return value; }, req, f.leader.id, '*', ac.signal);
  assert.ok(calls.some(query => query.storyId === task.storyId && query.offset > 0));
  for (let i = 0; i < calls.length - 1; i++) if (pages[i].hasMore) assert.equal(calls[i + 1].offset, pages[i].nextOffset);
  assert.ok(calls.every(query => query.view === 'readiness' && query.scope === undefined && query.limit === 100));
  assert.equal(new Set(result.facts.map(row => row.targetType + ':' + row.targetId)).size, result.facts.length);
  assert.equal(result.facts.filter(row => row.targetType === 'task').length, req.tasks.length);
  assert.ok(result.facts.every(row => !Object.hasOwn(row, 'actions')));
  assert.ok(result.observations.every(row => row.generatedAt && row.audience.kind === 'agent' && row.sessionId === f.leader.id));
  const story = result.facts.find(row => row.targetType === 'story' && row.targetId === task.storyId);
  assert.deepEqual(canonical(story.observation.scope), {}); // Root wins intentionally duplicated Story summaries.
  assert.deepEqual(canonical(api.readinessCounts({ status: 'ready', ...result }, req, '*')), { accepted: 0, total: req.tasks.length });
  assert.equal(JSON.stringify(await f.read()), before);
});

test('Story/shared reads use legal scopes and missing rows never establish current acceptance', async t => {
  const f = await hostFixture(t); const { task } = await f.readyTask(); const req = await f.read(), api = readinessApi();
  for (const scope of [task.storyId, '']) {
    const queries = [];
    const result = await api.readReadinessFacts(query => { queries.push(canonical(query)); return readinessQuery(f, query); }, req, f.leader.id, scope, new AbortController().signal);
    assert.ok(queries.every(query => query.scope === undefined && query.storyId !== 'shared' && query.storyId !== '*'));
    if (scope) assert.ok(result.facts.some(row => row.targetType === 'task' && row.targetId === task.id));
    else assert.ok(result.facts.filter(row => row.targetType === 'task').every(row => row.storyId == null));
  }
  assert.equal(api.readinessCounts({ facts: [] }, req, '*'), null);
  assert.equal(api.readinessCounts({ facts: [{ observation: { revision: req.revision - 1 } }] }, req, '*'), null);
});

test('real readiness DTO identity, row membership, pagination and authority fields are checked before consumption', async t => {
  const f = await hostFixture(t); const { task } = await f.readyTask(); const req = await f.read(), api = readinessApi();
  const query = { type: 'query', view: 'readiness', requirementId: req.id, taskId: task.id, offset: 0, limit: 1 };
  const original = await readinessQuery(f, query);
  assert.equal(api.checkReadiness(original, req, f.leader.id, { taskId: task.id }, 0, 1).items[0].targetId, task.id);
  for (const change of [
    e => e.result.schemaVersion++, e => e.result.view = 'insight', e => e.requirementId = 'other', e => e.result.audience.sessionId = 'other',
    e => e.result.audience.kind = 'runtime', e => e.result.generatedAt = 'not a date', e => e.result.items[0].targetId = 'foreign',
    e => e.result.items[0].storyId = 'foreign', e => e.result.items[0].actions[0].actorAllowed = 'true',
    e => e.result.items[0].actions[0].firstOnly = false, e => e.result.items[0].actions[0].seed.decision = 'approved',
    e => e.result.nextOffset = 0, e => e.result.items = [], e => e.result.items.push(e.result.items[0]),
  ]) {
    const value = structuredClone(original); change(value);
    assert.throws(() => api.checkReadiness(value, req, f.leader.id, { taskId: task.id }, 0, 1));
  }
  const value = structuredClone(original); value.revision++; value.result.requirementRevision++;
  assert.throws(() => api.checkReadiness(value, req, f.leader.id, { taskId: task.id }, 0, 1), { code: 'READINESS_REVISION_CHANGED' });
});

test('mixed-revision reads, cancellation and late replies reject the whole fact read', async t => {
  const f = await hostFixture(t); await f.readyTask(); const req = await f.read(), api = readinessApi(); let calls = 0;
  await assert.rejects(api.readReadinessFacts(async query => {
    if (calls++) await f.mutate('record_issue', { title: 'New revision', detail: 'Observed change', severity: 'advisory', owner: 'fixture' });
    return readinessQuery(f, query);
  }, req, f.leader.id, '*', new AbortController().signal), { code: 'READINESS_REVISION_CHANGED' });
  const current = await f.read(), ac = new AbortController(); let settle;
  const pending = api.readReadinessFacts(() => new Promise(resolve => { settle = resolve; }), current, f.leader.id, '*', ac.signal);
  const envelope = await readinessQuery(f, { type: 'query', view: 'readiness', requirementId: current.id, offset: 0, limit: 100 });
  ac.abort(); settle(envelope);
  await assert.rejects(pending, { code: 'CANCELLED' });
  const signal = new AbortController().signal;
  assert.equal(api.readinessCurrent('session/req/scope', 'session/req/scope', 1, 1, signal), true);
  assert.equal(api.readinessCurrent('old-session/req/scope', 'new-session/req/scope', 1, 1, signal), false);
  assert.equal(api.readinessCurrent('same', 'same', 1, 2, signal), false);
  assert.equal(api.readinessCurrent('same', 'same', 1, 1, ac.signal), false);
});

test('same-revision caller observations choose their own trusted channel and retain exact seed/CAS identity', async t => {
  const f = await hostFixture(t); const { task } = await f.readyTask(); const req = await f.read(), api = readinessApi();
  const query = { type: 'query', view: 'readiness', requirementId: req.id, taskId: task.id, offset: 0, limit: 1 };
  const agent = api.checkReadiness(await readinessQuery(f, query), req, f.leader.id, { taskId: task.id }, 0, 1);
  const user = api.checkReadiness(await readinessQuery(f, query, 'user'), req, f.leader.id, { taskId: task.id }, 0, 1);
  const a = agent.items[0].actions.find(row => row.action === 'dispatch'), u = user.items[0].actions.find(row => row.action === 'dispatch');
  assert.equal(agent.requirementRevision, user.requirementRevision);
  assert.equal(api.readinessChannel(a, agent.audience), 'agent');
  assert.equal(api.readinessChannel(u, user.audience), 'user');
  assert.equal(api.readinessIntent(agent, a, { taskId: task.id }, req, f.leader.id), true);
  assert.equal(api.readinessIntent(agent, a, { taskId: 'another' }, req, f.leader.id), false);
  assert.equal(api.readinessIntent(agent, a, { taskId: task.id }, { ...req, revision: req.revision + 1 }, f.leader.id), false);
  assert.equal(api.readinessIntent(agent, a, { taskId: task.id }, req, 'another-session'), false);
  assert.equal(api.readinessChannel({ actorAllowed: false, userCommandAvailable: true, action: 'cancel' }, agent.audience), 'user');
  assert.equal(api.readinessChannel({ actorAllowed: false, userCommandAvailable: true, action: 'checkpoint_decide' }, agent.audience), 'user');
  assert.equal(api.readinessChannel({ actorAllowed: false, userCommandAvailable: true, action: 'dispatch' }, agent.audience), null);
});

test('explicit Agent writes never fall back to user commands and readiness fallback audiences match transport', async t => {
  const f = await hostFixture(t); const { task } = await f.readyTask(); const req = await f.read(); let commands = 0;
  const ctx = { remote: { commands: { async execute(session, command, options, signal) {
    commands++; assert.equal(session, f.leader.id); assert.ok(command.startsWith('/keystone ')); assert.equal(signal.aborted, false);
    return { ok: true, value: { result: { kind: 'success', text: JSON.stringify(await readinessQuery(f, JSON.parse(command.slice('/keystone '.length)), 'user')) } } };
  } } } };
  const query = { type: 'query', view: 'readiness', requirementId: req.id, taskId: task.id, offset: 0, limit: 1 };
  const write = { type: 'run', action: 'dispatch', requirementId: req.id, expectedRevision: req.revision, requestId: 'unchanged-intent', data: { taskId: task.id } };
  const api = readinessApi(); const envelope = await api.rpc(ctx, f.leader.id, query, new AbortController().signal);
  assert.equal(envelope.result.audience.kind, 'user'); assert.equal(commands, 1);
  await assert.rejects(api.rpc(ctx, f.leader.id, write, new AbortController().signal, 'agent'), error => error.code === 'RPC_FAILED' && error.uncertain === true);
  assert.equal(commands, 1);
  const agentEnvelope = await readinessQuery(f, query);
  const http = readinessApi(async () => ({ ok: true, json: async () => ({ ok: true, value: { result: { kind: 'success', text: JSON.stringify(agentEnvelope) } } }) }));
  assert.equal((await http.rpc(ctx, f.leader.id, query, new AbortController().signal)).result.audience.kind, 'agent');
  const mismatch = readinessApi(async () => ({ ok: true, json: async () => ({ ok: true, value: { result: { kind: 'success', text: JSON.stringify(envelope) } } }) }));
  await assert.rejects(mismatch.rpc(ctx, f.leader.id, query, new AbortController().signal), { code: 'READINESS_CHANNEL_MISMATCH' });
});

test('fixed Agent rejects malformed HTTP wrappers, preserves abort and keeps default query compatibility', async () => {
  const write = { type: 'run', action: 'dispatch', requestId: 'fixed-agent', expectedRevision: 7, data: { taskId: 'task' } };
  let commands = 0;
  const envelope = { ok: true, result: { audience: { kind: 'user' } } };
  const ctx = { remote: { commands: { execute: async () => { commands++; return { ok: true, value: { result: { kind: 'success', text: JSON.stringify(envelope) } } }; } } } };
  for (const value of [null, false, 0, true, [], {}, 'invalid']) {
    const api = readinessApi(async () => ({ ok: true, json: async () => value }));
    await assert.rejects(api.rpc(ctx, 'session', write, new AbortController().signal, 'agent'), error => error.uncertain === true);
  }
  assert.equal(commands, 0);
  const fallback = readinessApi(async () => ({ ok: true, json: async () => null }));
  assert.equal((await fallback.rpc(ctx, 'session', { type: 'query', view: 'overview' }, new AbortController().signal)).ok, true);
  assert.equal(commands, 1);
  const ac = new AbortController();
  const abort = readinessApi(async () => { ac.abort(); throw Object.assign(new Error('Aborted'), { name: 'AbortError' }); });
  await assert.rejects(abort.rpc(ctx, 'session', write, ac.signal, 'agent'), { name: 'AbortError' });
  assert.equal(commands, 1);
});

for (const [label, fetchFailure, channels] of [
  ['HTTP 503', async () => ({ ok: false, status: 503 }), [null, 'agent']],
  ...[404, 405].map(status => [`fixed Agent HTTP ${status}`, async () => ({ ok: false, status }), ['agent']]),
  ['fixed Agent network rejection', async () => { throw new Error('Network rejected'); }, ['agent']],
]) test(`${label} keeps read-only waits definite and real writes uncertain`, async () => {
  let fetches = 0, commands = 0;
  const ac = new AbortController();
  const wait = { type: 'run', action: 'wait', requirementId: 'requirement', data: { afterRevision: 7, timeoutMs: 30000 } };
  const ctx = { remote: { commands: { execute: async () => { commands++; assert.fail('No user-command fallback'); } } } };
  for (const channel of channels) {
    let sent;
    const api = readinessApi(async (url, options) => {
      fetches++; assert.equal(url, '/api/keystone/action'); assert.equal(options.signal, ac.signal);
      sent = JSON.parse(options.body); return fetchFailure();
    });
    let failure;
    try { await api.rpc(ctx, 'session', wait, ac.signal, channel); } catch (error) { failure = error; }
    assert.equal(failure?.layer, 'rpc'); assert.equal(failure?.code, 'RPC_FAILED');
    assert.equal(failure.uncertain, false);
    assert.deepEqual(sent, { sessionId: 'session', payload: wait });
    for (const [payload, uncertain] of [
      [{ type: 'query', view: 'overview' }, false],
      [{ type: 'mutate', action: 'record_issue', requestId: 'original-mutate', expectedRevision: 7, data: { title: 'Issue' } }, true],
      [{ type: 'run', action: 'dispatch', requestId: 'original-dispatch', expectedRevision: 7, data: { taskId: 'task' } }, true],
    ]) {
      const original = structuredClone(payload);
      await assert.rejects(api.rpc(ctx, 'session', payload, ac.signal, channel), error => {
        assert.equal(error.layer, 'rpc'); assert.equal(error.code, 'RPC_FAILED'); assert.equal(error.uncertain, uncertain);
        return true;
      });
      assert.deepEqual(sent, { sessionId: 'session', payload: original });
      assert.deepEqual(payload, original);
    }
  }
  assert.equal(fetches, channels.length * 4); assert.equal(commands, 0);
});

test('default wait retains network and HTTP compatibility fallback, command failures and abort identity', async () => {
  const payload = { type: 'run', action: 'wait', requirementId: 'requirement', data: { afterRevision: 7, timeoutMs: 30000 } };
  const envelope = { ok: true, result: { changed: false, requirement: { id: 'requirement', revision: 7 } } };
  for (const fetchFailure of [async () => { throw new Error('Network rejected'); }, ...[404, 405].map(status => async () => ({ ok: false, status }))]) {
    for (const commandFails of [false, true]) {
      let fetches = 0, commands = 0;
      const ac = new AbortController();
      const api = readinessApi(async () => { fetches++; return fetchFailure(); });
      const ctx = { remote: { commands: { execute: async (session, line, attachments, signal) => {
        commands++; assert.equal(session, 'session'); assert.deepEqual(JSON.parse(line.slice('/keystone '.length)), payload);
        assert.equal(line, '/keystone ' + JSON.stringify(payload)); assert.equal(attachments.length, 0); assert.equal(signal, ac.signal);
        if (commandFails) throw new Error('Command rejected');
        return { ok: true, value: { result: { kind: 'success', text: JSON.stringify(envelope) } } };
      } } } };
      if (commandFails) await assert.rejects(api.rpc(ctx, 'session', payload, ac.signal), error => {
        assert.equal(error.code, 'RPC_FAILED'); assert.equal(error.message, 'Command rejected'); assert.equal(error.uncertain, false); return true;
      });
      else assert.deepEqual(canonical(await api.rpc(ctx, 'session', payload, ac.signal)), envelope);
      assert.equal(fetches, 1); assert.equal(commands, 1);
    }
  }
  for (const channel of [null, 'agent']) {
    const ac = new AbortController(), original = Object.assign(new Error('Aborted'), { name: 'AbortError' });
    let commands = 0;
    const api = readinessApi(async () => { ac.abort(); throw original; });
    const ctx = { remote: { commands: { execute: async () => { commands++; } } } };
    await assert.rejects(api.rpc(ctx, 'session', payload, ac.signal, channel), error => error === original);
    assert.equal(commands, 0);
  }
});

test('incomplete successful command wrappers retain write uncertainty but keep query and wait failures definite', async t => {
  const wrappers = [
    ['missing value', { ok: true }], ['null value', { ok: true, value: null }],
    ['false value', { ok: true, value: false }], ['numeric value', { ok: true, value: 0 }],
    ['string value', { ok: true, value: 'invalid' }], ['array value', { ok: true, value: [] }],
    ['missing result', { ok: true, value: {} }], ['null result', { ok: true, value: { result: null } }],
    ['false result', { ok: true, value: { result: false } }], ['numeric result', { ok: true, value: { result: 0 } }],
    ['string result', { ok: true, value: { result: 'invalid' } }], ['array result', { ok: true, value: { result: [] } }],
  ];
  for (const [label, wrapper] of wrappers) await t.test(label, async () => {
    let commands = 0;
    const api = readinessApi(async () => ({ ok: true, json: async () => wrapper }));
    const ctx = { remote: { commands: { execute: async () => { commands++; return wrapper; } } } };
    for (const channel of ['agent', 'user']) for (const [payload, uncertain] of [
      [{ type: 'mutate', action: 'record_issue' }, true], [{ type: 'run', action: 'dispatch' }, true],
      [{ type: 'query', view: 'overview' }, false], [{ type: 'run', action: 'wait' }, false],
    ]) {
      await assert.rejects(api.rpc(ctx, 'session', payload, new AbortController().signal, channel), error =>
        error.layer === 'command' && error.code === 'COMMAND_UNAVAILABLE' && error.uncertain === uncertain,
      `${label}: ${channel} ${payload.action || payload.view}`);
      if (channel === 'agent') assert.equal(commands, 0, 'No user-command fallback for an Agent intent');
    }
    assert.equal(commands, 4);
  });
});

test('normal RPC envelopes preserve real query/wait results and definite Host refusals', async t => {
  const f = await hostFixture(t); const { task } = await f.readyTask(); const req = await f.read();
  let commands = 0;
  const ctx = { remote: { commands: { execute: async () => { commands++; assert.fail('Agent must stay on HTTP'); } } } };
  const api = readinessApi(async (_url, options) => ({ ok: true, json: async () => ({ ok: true, value: { result: {
    kind: 'success', text: JSON.stringify(await f.raw(JSON.parse(options.body).payload)),
  } } }) }));
  for (const payload of [
    { type: 'query', view: 'requirement', requirementId: req.id },
    { type: 'run', action: 'wait', requirementId: req.id, data: { afterRevision: req.revision, timeoutMs: 0 } },
  ]) {
    const envelope = await api.rpc(ctx, f.leader.id, payload, new AbortController().signal, 'agent');
    assert.equal(api.assertOK(envelope).requirement.id, req.id);
    assert.equal(envelope.revision, req.revision);
    if (payload.action === 'wait') assert.equal(envelope.result.changed, false);
  }
  for (const [code, payload] of [
    ['STALE_REVISION', { type: 'run', action: 'dispatch', requirementId: req.id, requestId: 'stale-wrapper-control',
      expectedRevision: req.revision - 1, data: { taskId: task.id } }],
    ['USER_ONLY', { type: 'mutate', action: 'record_verification', requirementId: req.id, requestId: 'user-only-wrapper-control',
      expectedRevision: req.revision, data: { targetType: 'requirement', targetId: req.id, targetVersion: req.version,
        check: req.acceptance[0], result: 'passed', basis: 'user_acceptance', evidence: 'Agent has no user authority' } }],
  ]) {
    const envelope = await api.rpc(ctx, f.leader.id, payload, new AbortController().signal, 'agent');
    assert.equal(envelope.ok, false); assert.equal(envelope.error.code, code);
    assert.throws(() => api.assertOK(envelope), error => error.layer === 'business' && error.code === code && error.uncertain === false);
  }
  assert.equal(commands, 0); assert.equal(f.controls.length, 0); assert.equal((await f.read()).revision, req.revision);
});

test('explicit Agent channel rejects empty HTTP JSON before user-acceptance verification can cross authority', async t => {
  for (const value of [null, false, 0]) await t.test(JSON.stringify(value), async t => {
    const f = await hostFixture(t); await f.create();
    const req = await f.read();
    // record_verification uses HTTP; its user_acceptance basis is enforced by the Engine.
    // checkpoint_decide would choose command transport before HTTP and cannot reproduce this defect.
    const payload = { type: 'mutate', action: 'record_verification', requirementId: req.id, expectedRevision: req.revision,
      requestId: 'empty-http-' + String(value), data: { targetType: 'requirement', targetId: req.id, targetVersion: req.version,
        check: req.acceptance[0], result: 'passed', basis: 'user_acceptance', evidence: 'Must require a real user command' } };
    assert.equal((await f.raw(payload)).error.code, 'USER_ONLY');
    let commands = 0;
    const ctx = { remote: { commands: { execute: async (_session, line, _attachments, signal) => {
      commands++;
      return { ok: true, value: { result: await f.service.command({ agent: f.leader, commandId: 'real-user-command', signal, rawInput: line.slice('/keystone '.length) }) } };
    } } } };
    let fetches = 0;
    const api = readinessApi(async () => { fetches++; return { ok: true, json: async () => value }; });
    let failure;
    try { await api.rpc(ctx, f.leader.id, payload, new AbortController().signal, 'agent'); } catch (error) { failure = error; }
    const after = await f.read();
    t.diagnostic(JSON.stringify({ value, fetches, commands, revisionDelta: after.revision - req.revision, userAcceptanceSaved: after.verifications.some(row => row.basis === 'user_acceptance') }));
    assert.equal(fetches, 1); assert.equal(commands, 0);
    assert.equal(failure?.code, 'RPC_FAILED'); assert.equal(failure?.uncertain, true);
    assert.equal(after.revision, req.revision);
    assert.equal(after.verifications.some(row => row.basis === 'user_acceptance'), false);
  });
});

test('an Agent write saved before an empty HTTP reply retains its actor and key for replay', async t => {
  const f = await hostFixture(t); await f.create(); const req = await f.read();
  const payload = { type: 'mutate', action: 'record_issue', requirementId: req.id, expectedRevision: req.revision,
    requestId: 'saved-before-empty-reply', data: { title: 'Saved once', detail: 'Temporary fixture only', severity: 'advisory', owner: 'fixture' } };
  let commands = 0, calls = 0;
  const ctx = { remote: { commands: { execute: async (_session, line, _attachments, signal) => {
    commands++;
    return { ok: true, value: { result: await f.service.command({ agent: f.leader, commandId: 'different-actor', signal, rawInput: line.slice('/keystone '.length) }) } };
  } } } };
  const api = readinessApi(async (_url, options) => {
    assert.deepEqual(JSON.parse(options.body).payload, payload);
    const saved = await f.raw(JSON.parse(options.body).payload);
    assert.equal(saved.ok, true, JSON.stringify(saved));
    return { ok: true, json: async () => calls++ === 0 ? null : { ok: true, value: { result: { kind: 'success', text: JSON.stringify(saved) } } } };
  });
  await assert.rejects(api.rpc(ctx, f.leader.id, payload, new AbortController().signal, 'agent'), error => error.uncertain === true);
  assert.equal(commands, 0);
  assert.equal((await f.read()).revision, req.revision + 1); // The first write really committed.
  assert.equal((await api.rpc(ctx, f.leader.id, payload, new AbortController().signal, 'agent')).ok, true);
  assert.equal(commands, 0); assert.equal((await f.read()).revision, req.revision + 1);
  assert.equal((await f.read()).issues.filter(row => row.title === 'Saved once').length, 1);
});

test('exact navigation follows real object IDs and ownership, never a guessed detail endpoint or same title', async t => {
  const f = await hostFixture(t); const { task } = await f.readyTask(); const req = await f.read(), api = readinessApi();
  for (const [type, row, view] of [['requirement', req, 'projectOverview'], ['story', req.stories[0], 'stories'], ['stage', req.stages[0], 'stages'], ['task', task, 'tasks'], ['artifact', req.artifacts[0], 'evidence'], ['report', req.reports[0], 'reports'], ['criterion', req.criteria[0], 'traceability']]) {
    const location = api.resolveObjectLocation({ type, id: row.id, title: 'Untrusted different title' }, req);
    assert.equal(location.view, view); assert.equal(location.row.id, row.id); assert.equal(location.missing, undefined);
  }
  assert.equal(api.resolveObjectLocation({ type: 'task', id: task.id }, req).taskId, task.id);
  for (const type of ['artifact', 'attempt', 'report']) assert.equal(api.resolveObjectLocation({ type, id: 'missing' }, req).detail, type);
  for (const type of ['task', 'criterion', 'verification', 'unknown']) {
    const location = api.resolveObjectLocation({ type, id: 'missing' }, req);
    assert.equal(location.missing, true); assert.equal(location.detail, null); assert.equal(location.view, 'projectOverview');
  }
});

test('production projected controls keep business, user command and local busy constraints separate', async t => {
  const f = await hostFixture(t); await f.create({ policy: { mode: 'every_stage', checkpoints: [] } });
  let req = await f.read(); const stage = req.stages.find(row => row.stageKey === 'scope');
  await f.mutate('start_stage', { stageId: stage.id }); await f.report(stage.id); req = await f.read();
  const checkpoint = req.checkpoints.find(row => row.stageId === stage.id);
  const envelope = await readinessQuery(f, { type: 'query', view: 'readiness', requirementId: req.id, stageId: stage.id, offset: 0, limit: 1 });
  const api = readinessApi(), observation = api.checkReadiness(envelope, req, f.leader.id, { stageId: stage.id }, 0, 1);
  const cpAction = observation.items[0].actions.find(row => row.action === 'checkpoint_decide');
  assert.equal(cpAction.actorAllowed, false); assert.equal(cpAction.userCommandAvailable, true);
  let opened, checks = 0, isCurrent = true;
  const context = { req, cap: { canMutate: false, canDecide: false }, busy: false, current: value => isCurrent && value === observation,
    state: { status: 'ready', observation, observe: target => { checks++; assert.equal(target.id, stage.id); } },
    open: (...args) => { opened = args; }, run: () => assert.fail('Checkpoint must open a form') };
  const component = runInNewContext(`${basic}\n${readinessSource}\n${part('    function ReadinessReason(', '    function useWorkbench(')}\n({ProjectedButton})`,
    { h: element, React: { useContext: () => context }, ReadinessContext: {}, Button: 'Button', MESSAGES: messages, window: { confirm: () => true } }).ProjectedButton;
  const render = () => component({ action: 'checkpoint_decide', seed: binding(checkpoint), t: translate });
  let tree = render(), button = nodes(tree).find(row => row.type === 'Button');
  assert.equal(button.props.disabled, false); button.props.onClick();
  assert.equal(opened[0], 'checkpoint_decide'); assert.equal(opened[1].checkpointId, checkpoint.id);
  assert.equal(opened[1].reportId, checkpoint.reportId); assert.equal(opened[1].reportVersion, checkpoint.reportVersion);
  assert.equal(opened[1].decision, undefined); assert.equal(opened[2].projection.observation, observation);
  opened = null; context.busy = true; button = nodes(render()).find(row => row.type === 'Button');
  assert.equal(button.props.disabled, true); button.props.onClick(); assert.equal(opened, null);
  context.busy = false; cpAction.business = 'blocked'; button = nodes(render()).find(row => row.type === 'Button');
  assert.equal(button.props.disabled, true); button.props.onClick(); assert.equal(opened, null);
  cpAction.business = 'needs_input'; cpAction.userCommandAvailable = false; button = nodes(render()).find(row => row.type === 'Button');
  assert.equal(button.props.disabled, true);
  isCurrent = false; tree = render(); button = nodes(tree).find(row => row.type === 'Button'); button.props.onClick();
  assert.equal(checks, 1); assert.equal(opened, null); // A stale action can only request another observation.
});

const eventApi = runInNewContext(`${basic}\n${prettySource}\n${source.match(/    const text =[^\n]+/)[0]}\n${insightSource}\n${part('    function internalActionLabel(', '    function actorLabel(')}\n({eventPresentation, eventFocusId})`, { MESSAGES: messages });
const eventTranslate = language => (key, values = {}) => String(messages[key]?.[language] ?? key).replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(values, name) ? String(values[name]) : match);

test('event localization consumes the real immutable description after rename, cancellation and supersession', async t => {
  const f = await hostFixture(t), { task, stage } = await f.readyTask();
  const artifact = (await f.mutate('register_artifact', { stageId: stage.id, taskId: task.id, title: '原成果', kind: 'analysis', uri: 'inline:old-event' })).result.entity;
  const criterion = (await f.read()).criteria.find(row => row.ownerId === task.id);
  await f.mutate('record_verification', { targetType: 'task', targetId: task.id, targetVersion: task.version, criterionId: criterion.id, check: criterion.text, result: 'passed', basis: 'tool_run', evidence: 'fixture task check' });
  await f.mutate('submit_task', { taskId: task.id, artifactIds: [artifact.id], summary: '当时提交' });
  await f.mutate('review_task', { taskId: task.id, decision: 'accepted', summary: '当时评审', checks: [{ criterionId: criterion.id, result: 'passed', evidence: 'fixture review' }] });
  await f.mutate('register_artifact', { stageId: stage.id, taskId: task.id, title: '替代成果', kind: 'analysis', uri: 'inline:new-event', supersedes: artifact.id });
  await f.mutate('update_task', { taskId: task.id, title: '当前已改名任务', reason: 'future rename' });
  await f.mutate('cancel_task', { taskId: task.id, reason: 'later cancellation' });
  const envelope = await f.raw({ type: 'query', view: 'insight', requirementId: f.requirementId, offset: 0, limit: 100 });
  assert.equal(envelope.ok, true);
  const event = envelope.result.timeline.find(row => row.action === 'review_task'), original = JSON.stringify(event);
  assert.equal(event.refs.items.find(ref => ref.id === task.id).title, '当前已改名任务');
  assert.equal(event.description.params.statusAtEvent, 'accepted');
  for (const [language, expected] of [[0, { heading: task.title + ' · Review and accept results', kind: 'Recorded at the time', summary: '当时评审', facts: ['Status at the time: Awaiting acceptance → Accepted', 'Version at the time: 1 → 1', 'Decision recorded at the time: Accepted'] }],
    [1, { heading: task.title + ' · 任务验收', kind: '事件当时的记录', summary: '当时评审', facts: ['当时状态：待验收 → 任务已验收', '当时版本：1 → 1', '当时记录的决定：任务已验收'] }]]) {
    assert.deepEqual(canonical(eventApi.eventPresentation(event, eventTranslate(language))), expected);
  }
  assert.equal(JSON.stringify(event), original); assert.equal((await f.read()).tasks.find(row => row.id === task.id).status, 'cancelled');
});

test('fixed Host DTO budgets, unavailable refs and legacy unknown missing values have explicit localized fallbacks', () => {
  const requirement = { id: 'r', revision: 3, stories: [], stages: [], tasks: [], criteria: [], issues: [], attempts: [], integrations: [] };
  const row = buildInsight({ requirement, trace: { rows: [] }, relations: { relations: [] }, events: { events: [
    { seq: 8, eventId: 'unicode 😀', schemaVersion: 1, type: 'task.submitted', payload: { entityType: 'task', entityId: 'old-task', action: 'submit_task', after: { id: 'old-task', title: '中😀'.repeat(80), summary: '😀'.repeat(200), dependencies: Array.from({ length: 25 }, (_, index) => 'missing-' + index) } } },
  ], offset: 9, limit: 1, total: 10, hasMore: false, nextOffset: null } }).timeline[0];
  assert.equal(row.refs.total, 26); assert.equal(row.refs.items.length, 20); assert.equal(row.refs.truncated, true);
  assert.ok(row.refs.items.every(ref => ref.available === false)); assert.equal(row.descriptionTruncation.titleAtEvent.truncated, true); assert.equal(row.descriptionTruncation.summaryAtEvent.totalBytes, 800);
  assert.deepEqual(row.refs.detailQuery, { view: 'events', requirementId: 'r', offset: 9, limit: 1 });
  for (const language of [0, 1]) {
    const presentation = eventApi.eventPresentation(row, eventTranslate(language));
    assert.ok(presentation.heading.startsWith(row.description.titleAtEvent)); assert.equal(presentation.summary, row.description.summaryAtEvent); assert.deepEqual([...presentation.facts], []);
  }
  for (const [event, expected] of [[{ type: 'future.type', entityType: { toString: 'task' }, action: {}, description: { reasonKey: 'event.unknown', params: {} } }, '未识别的事件；下方保留原始标识'], [{ type: 'legacy.history' }, '旧版记录；缺少的事实未记录']]) {
    const result = eventApi.eventPresentation(event, eventTranslate(1));
    assert.equal(result.kind, expected); assert.equal(result.heading, '对象未记录 · 动作未识别，详见事件详情'); assert.deepEqual([...result.facts], []); assert.equal(result.summary, null);
  }
  assert.equal(eventApi.eventFocusId({ eventId: 'unicode 😀' }), 'ks-event-unicode%20%F0%9F%98%80-summary');
  const resolver = readinessApi().resolveObjectLocation, req = { id: 'r', decisions: [{ id: 'decision', title: 'same' }], relations: [{ id: 'relation', fromId: 'original-from', toId: 'original-to' }] };
  assert.equal(resolver({ type: 'decision', id: 'decision' }, req).view, 'reports'); assert.equal(resolver({ type: 'relation', id: 'relation' }, req).view, 'dependencies');
  for (const ref of [{ type: {}, id: 'decision' }, { type: 'decision', id: 'same' }, { type: 'relation', id: 'missing' }]) assert.equal(resolver(ref, req).missing, true);
});

test('all current Host reason keys have two explicit localizations and unknown diagnostics stay generic', async () => {
  const files = await Promise.all(['engine', 'service', 'runtime'].map(name => readFile(new URL('../src/' + name + '.js', import.meta.url), 'utf8')));
  const keys = new Set(files.flatMap(text => [...text.matchAll(/['"](readiness\.[a-z_]+)['"]/g)].map(match => match[1])));
  for (const match of files[1].matchAll(/scopeAdmission\('([^']+)'/g)) keys.add('readiness.' + match[1]);
  const missing = [...keys].filter(key => !messages[key]?.[0] || !messages[key]?.[1]);
  assert.deepEqual(missing, []);
  assert.match(part('    function ReadinessReason(', '    function ReadinessPanel('), /own\(MESSAGES, reason.reasonKey\) \? reason.reasonKey : 'readiness.reasonUnknown'/);
});

const cockpitSource = source.slice(source.indexOf('    /* KEYSTONE_COCKPIT_HELPERS_START */'), source.indexOf('    /* KEYSTONE_COCKPIT_HELPERS_END */'));
const { autopilotPipelineSteps, classifyDiffLines, sortVerificationsForDisplay } = runInNewContext(
  `${basic}\n${eligibility}\n${helpers}\n${boardSource}\n${cockpitSource}\n({autopilotPipelineSteps, classifyDiffLines, sortVerificationsForDisplay})`,
);

test('autopilotPipelineSteps derives 5 truthful phases from conductor and requirement facts', () => {
  const stepMap = steps => Object.fromEntries(steps.map(row => [row.key, row.state]));

  assert.deepEqual(stepMap(autopilotPipelineSteps(null, { status: 'active', stories: [], stages: [], tasks: [] }, '*')), {
    provision: 'idle', dispatch: 'idle', verify: 'idle', review: 'idle', checkpoint: 'idle',
  });

  assert.deepEqual(stepMap(autopilotPipelineSteps({ status: 'running', trace: [] }, { status: 'active', stories: [], stages: [], tasks: [] }, '*')), {
    provision: 'active', dispatch: 'idle', verify: 'idle', review: 'idle', checkpoint: 'idle',
  });

  assert.deepEqual(stepMap(autopilotPipelineSteps(
    { status: 'running', trace: [{ kind: 'workspace_provisioned' }, { kind: 'stage_started' }, { kind: 'task_dispatched' }] },
    { status: 'active', stories: [{ id: 's1', status: 'active', workspaceId: 'ws1' }], stages: [{ id: 'st1', storyId: 's1', stageKey: 'implementation', status: 'active' }],
      tasks: [{ id: 't1', storyId: 's1', stageId: 'st1', status: 'running' }], attempts: [{ id: 'a1', taskId: 't1', status: 'running' }] },
    's1',
  )), {
    provision: 'done', dispatch: 'active', verify: 'idle', review: 'idle', checkpoint: 'idle',
  });

  assert.deepEqual(stepMap(autopilotPipelineSteps(
    { status: 'stopped', stopReason: 'verification_failed', trace: [{ kind: 'task_dispatched' }, { kind: 'host_verify_failed' }] },
    { status: 'active', stories: [{ id: 's1', status: 'active', workspaceId: 'ws1' }], stages: [{ id: 'st1', storyId: 's1', stageKey: 'implementation', status: 'active' }],
      tasks: [{ id: 't1', storyId: 's1', stageId: 'st1', status: 'submitted' }], verifications: [{ id: 'v1', targetType: 'task', targetId: 't1', basis: 'host_run', result: 'failed' }] },
    '*',
  )), {
    provision: 'done', dispatch: 'done', verify: 'failed', review: 'waiting', checkpoint: 'idle',
  });

  assert.deepEqual(stepMap(autopilotPipelineSteps(
    { status: 'stopped', stopReason: 'waiting_checkpoint', trace: [{ kind: 'host_verify_passed' }, { kind: 'task_accepted' }, { kind: 'stage_concluded' }] },
    { status: 'active', stories: [{ id: 's1', status: 'active', workspaceId: 'ws1' }], stages: [{ id: 'st1', storyId: 's1', stageKey: 'implementation', status: 'waiting_confirmation' }],
      tasks: [{ id: 't1', storyId: 's1', stageId: 'st1', status: 'accepted' }], verifications: [{ id: 'v1', targetType: 'task', targetId: 't1', basis: 'host_run', result: 'passed' }] },
    '*',
  )), {
    provision: 'done', dispatch: 'done', verify: 'done', review: 'done', checkpoint: 'waiting',
  });

  assert.deepEqual(stepMap(autopilotPipelineSteps(
    { status: 'stopped', stopReason: 'delivered', trace: [] },
    { status: 'delivered', stories: [{ id: 's1', status: 'completed', workspaceId: 'ws1' }], stages: [{ id: 'st1', storyId: 's1', stageKey: 'delivery', status: 'completed' }],
      tasks: [{ id: 't1', storyId: 's1', stageId: 'st1', status: 'accepted' }], verifications: [{ id: 'v1', targetType: 'stage', targetId: 'st1', basis: 'host_run', result: 'passed' }] },
    '*',
  )), {
    provision: 'done', dispatch: 'done', verify: 'done', review: 'done', checkpoint: 'done',
  });

  // Scoped view for s2 must ignore workspaces, conductor failures/traces, and verification failures on s1.
  assert.deepEqual(stepMap(autopilotPipelineSteps(
    { status: 'stopped', storyId: 's1', stopReason: 'verification_failed', trace: [{ kind: 'task_dispatched' }, { kind: 'host_verify_failed' }] },
    { status: 'active',
      workspaces: [{ id: 'ws1', storyId: 's1' }],
      stories: [{ id: 's1', status: 'active', workspaceId: 'ws1' }, { id: 's2', status: 'active' }, { id: 's-cancel', status: 'cancelled', workspaceId: 'ws-c' }],
      stages: [
        { id: 'st1', storyId: 's1', stageKey: 'implementation', status: 'waiting_confirmation' },
        { id: 'st2', storyId: 's2', stageKey: 'implementation', status: 'skipped' },
        { id: 'st-cancel', storyId: 's-cancel', stageKey: 'implementation', status: 'active' },
      ],
      tasks: [
        { id: 't1', storyId: 's1', stageId: 'st1', status: 'submitted', version: 1 },
        { id: 't-cancel', storyId: 's-cancel', stageId: 'st-cancel', status: 'submitted', version: 1 },
      ],
      verifications: [{ id: 'v1', targetType: 'task', targetId: 't1', targetVersion: 1, basis: 'host_run', result: 'failed' }] },
    's2',
  )), {
    provision: 'idle', dispatch: 'idle', verify: 'idle', review: 'idle', checkpoint: 'idle',
  });

  // Scope '' selects shared project work, excludes cancelled stories, and honors newer current host_run pass over obsolete failed versions/traces.
  assert.deepEqual(stepMap(autopilotPipelineSteps(
    { status: 'stopped', stopReason: 'verification_failed', trace: [{ kind: 'host_verify_failed' }] },
    { status: 'active',
      workspaces: [{ id: 'ws1', storyId: 's1' }],
      stories: [{ id: 's1', status: 'cancelled', workspaceId: 'ws1' }],
      stages: [
        { id: 'st-shared', storyId: null, stageKey: 'validation', status: 'active', contentVersion: 2 },
        { id: 'st-c', storyId: 's1', stageKey: 'implementation', status: 'waiting_confirmation', contentVersion: 1 },
      ],
      tasks: [{ id: 't-c', storyId: 's1', stageId: 'st-c', status: 'submitted', version: 1 }],
      verifications: [
        { id: 'v-old-fail', targetType: 'stage', targetId: 'st-shared', targetVersion: 1, basis: 'host_run', result: 'failed' },
        { id: 'v-cur-pass', targetType: 'stage', targetId: 'st-shared', targetVersion: 2, basis: 'host_run', result: 'passed' },
      ] },
    '',
  )), {
    provision: 'done', dispatch: 'idle', verify: 'done', review: 'idle', checkpoint: 'idle',
  });
});

test('classifyDiffLines classifies unified diff lines and caps output cleanly', () => {
  assert.deepEqual(canonical(classifyDiffLines('')), { lines: [], totalLines: 0, truncated: false });
  const sample = [
    'diff --git a/app.js b/app.js',
    'index 1111111..2222222 100644',
    '--- a/app.js',
    '+++ b/app.js',
    '@@ -1,4 +1,4 @@',
    ' const a = 1;',
    '--- deleted SQL/YAML divider',
    '+++ added marker in hunk',
    '-const b = 2;',
    '+const b = 3;',
    'diff --git a/note.md b/note.md',
    '--- a/note.md',
    '+++ b/note.md',
    '@@ -1 +1 @@',
    '-old',
    '+new',
    '',
  ].join('\r\n');
  const full = classifyDiffLines(sample);
  assert.equal(full.totalLines, 16);
  assert.equal(full.truncated, false);
  assert.deepEqual(Array.from(full.lines, item => item.kind), [
    'meta', 'meta', 'meta', 'meta', 'hunk', 'ctx', 'del', 'add', 'del', 'add',
    'meta', 'meta', 'meta', 'hunk', 'del', 'add',
  ]);

  const capped = classifyDiffLines(sample, 5);
  assert.equal(capped.totalLines, 16);
  assert.equal(capped.truncated, true);
  assert.equal(capped.lines.length, 5);

  const zeroCapped = classifyDiffLines(sample, 0);
  assert.equal(zeroCapped.totalLines, 16);
  assert.equal(zeroCapped.truncated, true);
  assert.equal(zeroCapped.lines.length, 0);
});

test('sortVerificationsForDisplay places host_run and hostProof first with stable invalid-date fallback without mutating input', () => {
  const input = [
    { id: 'v-agent-new', basis: 'agent_report', createdAt: '2026-12-01T10:00:00Z' },
    { id: 'v-hostproof-nodate-1', hostProof: { exitCode: 0 } },
    { id: 'v-host-old', basis: 'host_run', createdAt: '2026-12-01T08:00:00Z' },
    { id: 'v-tool-invalid', basis: 'tool_run', createdAt: 'not-a-date' },
    { id: 'v-hostproof-nodate-2', basis: 'host_run', createdAt: 'invalid' },
    { id: 'v-host-new', basis: 'host_run', createdAt: '2026-12-01T11:00:00Z' },
  ];
  const sorted = sortVerificationsForDisplay(input);
  assert.deepEqual(Array.from(sorted, row => row.id), [
    'v-host-new', 'v-host-old', 'v-hostproof-nodate-1', 'v-hostproof-nodate-2', 'v-agent-new', 'v-tool-invalid',
  ]);
  assert.deepEqual(input.map(row => row.id), [
    'v-agent-new', 'v-hostproof-nodate-1', 'v-host-old', 'v-tool-invalid', 'v-hostproof-nodate-2', 'v-host-new',
  ]);
});

test('ReportsView renders Approve checkpoint and Request changes quick triggers with locked exact binding', t => {
  const f = clientEngine(t), api = renderClient(), { checkpoint } = waitingFixture(f);
  const req = f.current();
  const opened = [];
  const tree = api.ReportsView({
    req, scope: '*',
    open: (action, seed, options) => opened.push({ action, seed, options }),
    disabled: false, canDecide: true, canMutate: true, onNavigate() {}, t: translate,
  });
  const buttons = nodes(tree).filter(node => node.type === 'Button');
  const approve = buttons.find(node => node.children.includes(translate('checkpoint.quickApprove')));
  const reject = buttons.find(node => node.children.includes(translate('checkpoint.quickRequestChanges')));
  assert.ok(approve);
  assert.ok(reject);
  assert.equal(approve.props.primary, true);
  assert.equal(approve.props.disabled, false);
  assert.equal(reject.props.disabled, false);

  approve.props.onClick();
  reject.props.onClick();
  assert.equal(opened.length, 2);
  assert.deepEqual(canonical(opened[0]), {
    action: 'checkpoint_decide',
    seed: { checkpointId: checkpoint.id, reportId: checkpoint.reportId, reportVersion: checkpoint.reportVersion, decision: 'approved' },
    options: { locked: ['checkpointId', 'reportId', 'reportVersion'] },
  });
  assert.deepEqual(canonical(opened[1]), {
    action: 'checkpoint_decide',
    seed: { checkpointId: checkpoint.id, reportId: checkpoint.reportId, reportVersion: checkpoint.reportVersion, decision: 'changes_requested' },
    options: { locked: ['checkpointId', 'reportId', 'reportVersion'] },
  });

  // Disabled when !canDecide, archived, delivered, or cancelled
  for (const [label, patch, canDecide] of [
    ['non-user', {}, false],
    ['archived', { archive: { archivedAt: '2026-12-01T00:00:00Z' } }, true],
    ['delivered', { status: 'delivered' }, true],
    ['cancelled', { status: 'cancelled' }, true],
  ]) {
    const gated = api.ReportsView({ req: { ...req, ...patch }, scope: '*', open() {}, disabled: false, canDecide, canMutate: false, onNavigate() {}, t: translate });
    const gatedButtons = nodes(gated).filter(node => node.type === 'Button');
    const gatedApprove = gatedButtons.find(node => node.children.includes(translate('checkpoint.quickApprove')));
    const gatedReject = gatedButtons.find(node => node.children.includes(translate('checkpoint.quickRequestChanges')));
    assert.equal(gatedApprove.props.disabled, true, label + ' approve');
    assert.equal(gatedReject.props.disabled, true, label + ' reject');
  }

  // Multi-item ReadinessContext observation still finds the checkpoint_decide projection
  const multiObs = {
    items: [
      { targetType: 'story', targetId: 's1', actions: [] },
      { targetType: 'stage', targetId: checkpoint.stageId, actions: [{ action: 'checkpoint_decide', seed: { checkpointId: checkpoint.id } }] },
    ],
  };
  const projOpened = [];
  const projApi = renderClient({
    ReadinessContext: { state: { observation: multiObs }, current: obs => obs === multiObs },
    React: { useId: () => 'fixture-field', useContext: ctx => ctx },
  });
  const projTree = projApi.ReportsView({
    req, scope: '*',
    open: (action, seed, options) => projOpened.push({ action, seed, options }),
    disabled: false, canDecide: true, canMutate: true, onNavigate() {}, t: translate,
  });
  nodes(projTree).find(node => node.type === 'Button' && node.children.includes(translate('checkpoint.quickApprove'))).props.onClick();
  assert.equal(projOpened[0].options.projection.observation, multiObs);
  assert.equal(projOpened[0].options.projection.action.seed.checkpointId, checkpoint.id);
});

const cockpitVm = runInNewContext(
  `${basic}\n${eligibility}\n${helpers}\n${boardSource}\n${source.slice(source.indexOf('    /* KEYSTONE_COCKPIT_HELPERS_START */'), source.indexOf('    /* KEYSTONE_COCKPIT_HELPERS_END */'))}\n({unquoteGitPath, parseUnifiedHeaderPath, parseUnifiedDiff, computeWordDiff, pairSideBySideRows, highlightCodeLine})`,
  { Uint8Array, TextEncoder, TextDecoder },
);
const fileVm = runInNewContext(
  `${basic}\n${source.slice(source.indexOf('    /* KEYSTONE_FILE_HELPERS_START */'), source.indexOf('    /* KEYSTONE_FILE_HELPERS_END */'))}\n({detectVisualAsset, sanitizeSvgMarkup, computeDiagramFitZoom})`,
  { URL, Uint8Array, TextEncoder, TextDecoder, Blob },
);
const insightHelpersSource = source.slice(source.indexOf('    /* KEYSTONE_INSIGHT_HELPERS_START */'), source.indexOf('    /* KEYSTONE_INSIGHT_HELPERS_END */'));
const insightVm = runInNewContext(
  `${basic}\n${insightHelpersSource}\n({layoutInsightGraph, traceDependencyChain, computeSwimlaneModel, coverageRowState, filterCoverageRows})`,
  { MESSAGES: messages, internalActionLabel: (action, t, fallback) => fallback || action },
);

test('parseUnifiedDiff, computeWordDiff, pairSideBySideRows and highlightCodeLine parse and annotate diffs', () => {
  assert.deepEqual(Array.from(cockpitVm.parseUnifiedDiff('')), []);
  const diff = [
    'diff --git a/src/app.js b/src/app.js',
    'index 111..222 100644',
    '--- a/src/app.js',
    '+++ b/src/app.js',
    '@@ -10,3 +10,3 @@',
    ' const keep = true;',
    '-const count = 1;',
    '+const count = 2;',
    '@@ -30,1 +30,2 @@',
    ' return count;',
    '+// done',
    'diff --git a/assets/logo.png b/assets/logo.png',
    'Binary files a/assets/logo.png and b/assets/logo.png differ',
  ].join('\n');
  const parsed = cockpitVm.parseUnifiedDiff(diff);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].path, 'src/app.js');
  assert.equal(parsed[0].additions, 2);
  assert.equal(parsed[0].deletions, 1);
  assert.equal(parsed[0].hunks.length, 2);
  assert.deepEqual(canonical(parsed[0].hunks[0].rows), [
    { kind: 'ctx', oldLine: 10, newLine: 10, text: 'const keep = true;' },
    { kind: 'del', oldLine: 11, newLine: null, text: 'const count = 1;' },
    { kind: 'add', oldLine: null, newLine: 11, text: 'const count = 2;' },
  ]);
  assert.equal(parsed[0].hunks[1].rows[1].newLine, 31);
  assert.equal(parsed[1].path, 'assets/logo.png');
  assert.equal(parsed[1].binary, true);

  const wd = cockpitVm.computeWordDiff('const count = 1;', 'const count = 2;');
  assert.ok(wd.oldSpans.some(s => s.changed && s.text.includes('1')));
  assert.ok(wd.newSpans.some(s => s.changed && s.text.includes('2')));
  const sameWd = cockpitVm.computeWordDiff('same line', 'same line');
  assert.ok(sameWd.oldSpans.every(s => !s.changed));

  const paired = cockpitVm.pairSideBySideRows([
    { kind: 'ctx', oldLine: 1, newLine: 1, text: 'a' },
    { kind: 'del', oldLine: 2, newLine: null, text: 'old1' },
    { kind: 'del', oldLine: 3, newLine: null, text: 'old2' },
    { kind: 'add', oldLine: null, newLine: 2, text: 'new1' },
  ]);
  assert.equal(paired.length, 3);
  assert.equal(paired[0].type, 'ctx');
  assert.equal(paired[1].type, 'change');
  assert.ok(paired[1].wordDiff);
  assert.equal(paired[2].right, null);
  assert.equal(paired[2].left.text, 'old2');

  const jsTokens = Array.from(cockpitVm.highlightCodeLine('const x = "hi"; // note', 'src/app.js'));
  assert.ok(jsTokens.some(t => t.type === 'kw' && t.text === 'const'));
  assert.ok(jsTokens.some(t => t.type === 'str' && t.text === '"hi"'));
  assert.ok(jsTokens.some(t => t.type === 'com' && t.text.includes('// note')));
  const emptyTokens = Array.from(cockpitVm.highlightCodeLine('', 'src/unknown.bin'));
  assert.deepEqual(canonical(emptyTokens), [{ type: 'plain', text: '' }]);
  const unsupportedTokens = Array.from(cockpitVm.highlightCodeLine('const x = 1', 'src/unknown.bin'));
  assert.deepEqual(canonical(unsupportedTokens), [{ type: 'plain', text: 'const x = 1' }]);
});

test('detectVisualAsset and sanitizeSvgMarkup enforce strict visual and SVG security boundaries', () => {
  assert.equal(fileVm.detectVisualAsset({}, { data: new Uint8Array([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0]) }), 'image/png');
  assert.equal(fileVm.detectVisualAsset({}, { data: new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0]) }), 'image/jpeg');
  assert.equal(fileVm.detectVisualAsset({}, { data: new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]) }), 'image/gif');
  assert.equal(fileVm.detectVisualAsset({}, { data: new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]) }), 'image/webp');
  assert.equal(fileVm.detectVisualAsset({}, { data: new TextEncoder().encode('<svg viewBox="0 0 10 10"></svg>') }), 'image/svg+xml');
  assert.equal(fileVm.detectVisualAsset({ designFormat: 'svg' }, null, 'diagram.svg'), 'image/svg+xml');
  assert.equal(fileVm.detectVisualAsset({}, { data: new TextEncoder().encode('plain text notes') }, 'notes.txt'), null);

  const dirtySvg = [
    '<?xml version="1.0"?>',
    '<svg viewBox="0 0 100 100" onload="alert(1)">',
    '  <script>alert("xss")</script>',
    '  <foreignObject><div xmlns="http://www.w3.org/1999/xhtml">bad</div></foreignObject>',
    '  <iframe src="https://evil.example"></iframe>',
    '  <object data="x"></object><embed src="x" /><link href="x" /><meta charset="utf-8" /><base href="/" />',
    '  <animate attributeName="href" to="javascript:alert(1)" />',
    '  <set attributeName="onbegin" to="alert(1)" />',
    '  <style>@import url(https://evil.example/x.css); rect { fill: url(https://evil.example/a); }</style>',
    '  <use href="https://evil.example/sprite.svg#a" />',
    '  <rect id="safe-box" x="4" y="4" width="40" height="40" onclick="evil()" style="background: expression(alert(1)); fill: url(#grad1)" />',
    '  <path d="M0 0 L10 10" />',
    '  <text x="10" y="20">OK</text>',
    '</svg>',
  ].join('\n');
  const cleaned = fileVm.sanitizeSvgMarkup(dirtySvg);
  assert.doesNotMatch(cleaned, /<(?:script|foreignObject|iframe|object|embed|link|meta|base|animate|set)\b/i);
  assert.doesNotMatch(cleaned, /\bon(?:load|click|begin)\s*=/i);
  assert.doesNotMatch(cleaned, /https:\/\/evil\.example|javascript:|expression\(|@import/i);
  assert.match(cleaned, /<rect\b[^>]*id="safe-box"/);
  assert.match(cleaned, /url\(#grad1\)/);
  assert.match(cleaned, /<path\b[^>]*d="M0 0 L10 10"/);
  assert.match(cleaned, /<text\b[^>]*>OK<\/text>/);
  assert.throws(() => fileVm.sanitizeSvgMarkup('<html><body>not svg</body></html>'), { code: 'artifact-file/unsafe-svg' });
});

test('layoutInsightGraph, traceDependencyChain, computeSwimlaneModel and filterCoverageRows operate deterministically', () => {
  assert.equal(insightVm.layoutInsightGraph([], []).nodes.length, 0);

  const nodes = [
    { id: 'req-1', type: 'requirement', title: 'Req 1', status: 'active' },
    { id: 'st-1', type: 'story', parentId: 'req-1', title: 'Story 1', status: 'active' },
    { id: 'sg-1', type: 'stage', parentId: 'st-1', title: 'Impl', status: 'active' },
    { id: 't-1', type: 'task', parentId: 'sg-1', title: 'Task 1', status: 'accepted' },
    { id: 't-2', type: 'task', parentId: 'sg-1', title: 'Task 2', status: 'planned' },
  ];
  const edges = [
    { id: 'c1', kind: 'contains', from: 'req-1', to: 'st-1' },
    { id: 'c2', kind: 'contains', from: 'st-1', to: 'sg-1' },
    { id: 'c3', kind: 'contains', from: 'sg-1', to: 't-1' },
    { id: 'c4', kind: 'contains', from: 'sg-1', to: 't-2' },
    // Include a cyclic dependency and a blocks edge to verify cycle-safety & chain tracing
    { id: 'e1', kind: 'depends_on', from: 't-2', to: 't-1' },
    { id: 'e2', kind: 'blocks', from: 't-1', to: 't-2' },
    { id: 'e3', kind: 'depends_on', from: 't-1', to: 't-2' },
  ];
  const laidOut = insightVm.layoutInsightGraph(nodes, edges);
  assert.equal(laidOut.nodes.length, 5);
  for (const n of laidOut.nodes) {
    assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y) && Number.isFinite(n.width) && Number.isFinite(n.height));
  }
  assert.equal(laidOut.combos.length, 1);
  assert.equal(laidOut.combos[0].id, 'st-1');
  assert.ok(laidOut.edges.every(e => typeof e.path === 'string' && e.path.startsWith('M ')));

  const chain = insightVm.traceDependencyChain(nodes, edges, 't-2');
  assert.equal(chain.upstreamIds.has('t-1'), true);
  assert.equal(chain.blockingEdgeIds.has('e2'), true);
  assert.equal(chain.highlightedNodeIds.has('t-2'), true);

  const isolatedChain = insightVm.traceDependencyChain(nodes, edges.slice(0, 4), 'sg-1');
  assert.equal(isolatedChain.highlightedNodeIds.has('t-1'), true);
  assert.equal(isolatedChain.highlightedNodeIds.has('st-1'), true);

  const nowMs = Date.parse('2026-12-01T12:00:00Z');
  const laneModel = insightVm.computeSwimlaneModel({
    stories: [{ id: 's1', title: 'S1', status: 'active' }, { id: 's2', title: 'S2', status: 'cancelled' }],
    stages: [{ id: 'sg1', storyId: 's1', title: 'Impl' }, { id: 'sg2', storyId: 's2', title: 'Cancelled' }],
    tasks: [{ id: 't1', storyId: 's1', title: 'Run tests' }, { id: 't2', storyId: 's2', title: 'Skip' }],
    attempts: [
      { id: 'a1', taskId: 't1', status: 'completed', startedAt: '2026-12-01T10:00:00Z', endedAt: '2026-12-01T10:30:00Z' },
      { id: 'a2', taskId: 't1', status: 'running', startedAt: '2026-12-01T11:00:00Z' },
      { id: 'a3', taskId: 't2', status: 'failed', startedAt: '2026-12-01T09:00:00Z', endedAt: '2026-12-01T09:10:00Z' },
    ],
    checkpoints: [{ id: 'cp1', stageId: 'sg1', decision: 'pending', createdAt: '2026-12-01T11:30:00Z' }],
  }, '*', nowMs);
  assert.equal(laneModel.hasOpenEnded, true);
  assert.equal(laneModel.lanes.length, 2);
  const taskLane = laneModel.lanes.find(l => l.id === 'task:t1');
  assert.equal(taskLane.bars[0].openEnded, false);
  assert.equal(taskLane.bars[1].openEnded, true);

  const rows = [
    { current: true, result: 'passed', check: 'Lint', scope: 'req' },
    { current: false, result: 'missing', check: 'E2E', scope: 'story-1' },
    { current: false, result: 'passed', check: 'Old test', scope: 'story-1' },
    { current: true, result: 'failed', check: 'Unit', scope: 'story-2' },
    { targetStatus: 'cancelled', current: false, result: 'missing', check: 'Dropped', scope: 'story-3' },
  ];
  assert.equal(insightVm.coverageRowState(rows[0]), 'passed');
  assert.equal(insightVm.coverageRowState(rows[1]), 'missing');
  assert.equal(insightVm.coverageRowState(rows[2]), 'stale');
  assert.equal(insightVm.coverageRowState(rows[3]), 'other');
  assert.equal(insightVm.coverageRowState(rows[4]), 'cancelled');
  assert.equal(insightVm.filterCoverageRows(rows, 'attention').length, 3);
  assert.equal(insightVm.filterCoverageRows(rows, 'passed', 'lint').length, 1);
  assert.equal(insightVm.filterCoverageRows(rows, 'missing').length, 1);
});

let linkedomDomParser = null;
try {
  const linkedomMod = await import('linkedom');
  if (typeof linkedomMod.DOMParser === 'function') linkedomDomParser = linkedomMod.DOMParser;
} catch (error) {
  if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
}

test('unquoteGitPath and parseUnifiedDiff decode quoted UTF-8 paths and names containing " b/"', () => {
  assert.equal(cockpitVm.unquoteGitPath('"src/\\344\\270\\255\\346\\226\\207.js"'), 'src/中文.js');
  const quotedDiff = [
    'diff --git "a/src/\\344\\270\\255\\346\\226\\207.js" "b/src/\\344\\270\\255\\346\\226\\207.js"',
    '--- "a/src/\\344\\270\\255\\346\\226\\207.js"',
    '+++ "b/src/\\344\\270\\255\\346\\226\\207.js"',
    '@@ -1 +1 @@',
    '-1',
    '+2',
    'diff --git a/dir b/file.js b/dir b/file.js',
    'Binary files a/dir b/file.js and b/dir b/file.js differ',
  ].join('\n');
  const parsed = cockpitVm.parseUnifiedDiff(quotedDiff);
  assert.equal(parsed[0].path, 'src/中文.js');
  assert.equal(parsed[1].path, 'dir b/file.js');
  assert.equal(parsed[1].binary, true);

  assert.equal(cockpitVm.parseUnifiedHeaderPath('a/has space.js\t2026-12-01'), 'a/has space.js');
  assert.equal(cockpitVm.parseUnifiedHeaderPath('b/trailing \t'), 'b/trailing ');
  assert.equal(cockpitVm.parseUnifiedHeaderPath('"b/has\\ttab.js"\t2026-12-01'), 'b/has\ttab.js');

  const spaceTabDiff = [
    'diff --git a/has space.js b/has space.js',
    'index 7898192..6178079 100644',
    '--- a/has space.js\t',
    '+++ b/has space.js\t',
    '@@ -1 +1 @@',
    '-a',
    '+b',
    'diff --git a/trailing  b/trailing ',
    '--- a/trailing \t',
    '+++ b/trailing \t',
    '@@ -1 +1 @@',
    '-x',
    '+y',
  ].join('\n');
  const parsedSpace = cockpitVm.parseUnifiedDiff(spaceTabDiff);
  assert.equal(parsedSpace.length, 2);
  assert.equal(parsedSpace[0].path, 'has space.js');
  assert.equal(parsedSpace[0].oldPath, 'has space.js');
  assert.equal(parsedSpace[0].newPath, 'has space.js');
  assert.equal(parsedSpace[1].path, 'trailing ');

  const headerlessDiff = [
    '--- a/has space.js\t2026-12-01',
    '+++ b/has space.js\t2026-12-01',
    '@@ -1 +1 @@',
    '-old',
    '+new',
  ].join('\n');
  const parsedHeaderless = cockpitVm.parseUnifiedDiff(headerlessDiff);
  assert.equal(parsedHeaderless.length, 1);
  assert.equal(parsedHeaderless[0].path, 'has space.js');
  assert.equal(parsedHeaderless[0].oldPath, 'has space.js');
  assert.equal(parsedHeaderless[0].newPath, 'has space.js');
});

test('computeDiagramFitZoom scales large diagrams to fit the viewport and keeps small ones at 100%', () => {
  assert.equal(fileVm.computeDiagramFitZoom(1600, 900, 760, 360), 0.37);
  assert.equal(fileVm.computeDiagramFitZoom(4000, 3000, 760, 360), 0.11);
  assert.equal(fileVm.computeDiagramFitZoom(10000, 10000, 760, 360), 0.1);
  assert.equal(fileVm.computeDiagramFitZoom(200, 120, 760, 360), 1);
  assert.equal(fileVm.computeDiagramFitZoom(0, 120, 760, 360), 1);
  assert.equal(fileVm.computeDiagramFitZoom(1600, 900, 0, 360), 1);
});

test('sanitizeSvgMarkup blocks advanced bypass vectors under both fallback regex and real DOMParser', { skip: !linkedomDomParser && 'Requires optional linkedom DOMParser' }, () => {
  const domFileVm = runInNewContext(
    `${basic}\n${source.slice(source.indexOf('    /* KEYSTONE_FILE_HELPERS_START */'), source.indexOf('    /* KEYSTONE_FILE_HELPERS_END */'))}\n({sanitizeSvgMarkup})`,
    {
      URL, Uint8Array, TextEncoder, TextDecoder, Blob,
      DOMParser: linkedomDomParser,
      XMLSerializer: class { serializeToString(el) { return el.outerHTML ?? el.toString(); } },
    },
  );
  const hostile = [
    '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xl="http://www.w3.org/1999/xlink" viewBox="0 0 80 80">',
    '  <use xl:href="data:image/svg+xml;base64,PHN2Zz4=" />',
    '  <a xl:href="data:text/html,<script>alert(1)</script>"><rect x="1" y="1" width="10" height="10" /></a>',
    '  <rect id="paint-trap" x="2" y="2" width="10" height="10" fill="url(https://evil.example/leak#a)" filter="url(//evil.example/f)" style="fill: url/*bypass*/(https://evil.example/s); stroke: \\75rl(https://evil.example/esc)" />',
    '  <rect id="bad-frag" x="3" y="3" width="4" height="4" fill="url(\'https://evil.example/#a\')" stroke="url( //evil.example/x )" mask="url(#)" />',
    '  <circle id="safe" cx="10" cy="10" r="4" fill="url(#localGrad)" />',
    '  <rect id="safe-quoted" x="1" y="1" width="8" height="8" fill="url(\'#gradient\')" filter="url( #blur )" style="clip-path: url( \'#clip-1\' ); mask: url(\'#m1\')" />',
    '</svg>',
  ].join('\n');
  for (const runner of [fileVm, domFileVm]) {
    const cleaned = runner.sanitizeSvgMarkup(hostile);
    assert.doesNotMatch(cleaned, /evil\.example|data:text\/html|data:image\/svg\+xml|xl:href|javascript:/i);
    assert.match(cleaned, /id="safe"/);
    assert.match(cleaned, /url\(#localGrad\)/);
    assert.match(cleaned, /url\(#gradient\)/);
    assert.match(cleaned, /url\(#blur\)/);
    assert.match(cleaned, /url\(#clip-1\)/);
    assert.match(cleaned, /url\(#m1\)/);
    assert.match(cleaned, /id="bad-frag"[^>]*none/);
    assert.throws(() => runner.sanitizeSvgMarkup('<!DOCTYPE svg [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><svg><text>&xxe;</text></svg>'), { code: 'artifact-file/unsafe-svg' });
  }
});

test('layoutInsightGraph, traceDependencyChain contract_with, and computeSwimlaneModel edge semantics hold', () => {
  const nodes = [
    { id: 'req', type: 'requirement', title: 'Req' },
    { id: 'crit', type: 'criterion', parentId: 'req', title: 'AC1' },
    { id: 'st', type: 'story', parentId: 'req', title: 'Story A' },
    { id: 'st2', type: 'story', parentId: 'req', title: 'Story B' },
  ];
  const edges = [
    { id: 'c1', kind: 'contains', from: 'req', to: 'crit' },
    { id: 'c2', kind: 'contains', from: 'req', to: 'st' },
    { id: 'c3', kind: 'contains', from: 'req', to: 'st2' },
    { id: 'imp', kind: 'implements', from: 'st', to: 'crit' },
    { id: 'ctr', kind: 'contract_with', from: 'st', to: 'st2' },
  ];
  const laid = insightVm.layoutInsightGraph(nodes, edges);
  const stNode = laid.nodes.find(n => n.id === 'st');
  assert.equal(stNode.rank, 1, 'implements edge from story to criterion must not push story below rank 1');

  const chain = insightVm.traceDependencyChain(nodes, edges, 'st');
  assert.equal(chain.relatedIds.has('st2'), true);
  assert.equal(chain.upstreamIds.has('st2'), false);
  assert.equal(chain.downstreamIds.has('st2'), false);
  assert.equal(chain.highlightedNodeIds.has('st2'), true);

  const lane = insightVm.computeSwimlaneModel({
    stories: [{ id: 's1', status: 'active' }],
    stages: [{ id: 'sg1', storyId: 's1' }],
    tasks: [{ id: 't1', storyId: 's1', title: 'Instant' }],
    attempts: [{ id: 'a1', taskId: 't1', status: 'completed', startedAt: '2026-12-01T10:00:00Z', endedAt: '2026-12-01T10:00:00Z' }],
  });
  assert.equal(lane.maxMs, lane.minMs);

  const deferredLane = insightVm.computeSwimlaneModel({
    stories: [{ id: 's1', status: 'active' }],
    stages: [{ id: 'sg1', storyId: 's1', title: 'Review stage' }],
    tasks: [],
    attempts: [],
    checkpoints: [{ id: 'cp1', stageId: 'sg1', decision: 'deferred', createdAt: '2026-12-01T10:00:00Z', decidedAt: '2026-12-01T10:05:00Z' }],
  }, '*', Date.parse('2026-12-01T10:20:00Z'));
  assert.equal(deferredLane.hasOpenEnded, true);
  assert.equal(deferredLane.lanes[0].bars[0].status, 'deferred');
  assert.equal(deferredLane.lanes[0].bars[0].openEnded, true);
  assert.equal(deferredLane.lanes[0].bars[0].endMs, Date.parse('2026-12-01T10:20:00Z'));

  const approvedLane = insightVm.computeSwimlaneModel({
    stories: [{ id: 's1', status: 'active' }],
    stages: [{ id: 'sg1', storyId: 's1', title: 'Review stage' }],
    tasks: [],
    attempts: [],
    checkpoints: [{ id: 'cp2', stageId: 'sg1', decision: 'approved', createdAt: '2026-12-01T10:00:00Z', decidedAt: '2026-12-01T10:05:00Z' }],
  }, '*', Date.parse('2026-12-01T10:20:00Z'));
  assert.equal(approvedLane.hasOpenEnded, false);
  assert.equal(approvedLane.lanes[0].bars[0].openEnded, false);
  assert.equal(approvedLane.lanes[0].bars[0].endMs, Date.parse('2026-12-01T10:05:00Z'));

  const supersededCompleted = insightVm.computeSwimlaneModel({
    stories: [{ id: 's1', status: 'active' }],
    stages: [{ id: 'sg1', storyId: 's1', title: 'Review stage', status: 'completed', reportId: 'rep-2', contentVersion: 1, evidenceVersion: 1 }],
    tasks: [],
    attempts: [],
    reports: [
      { id: 'rep-1', stageId: 'sg1', createdAt: '2026-12-01T10:00:00Z' },
      { id: 'rep-2', stageId: 'sg1', createdAt: '2026-12-01T10:10:00Z' },
    ],
    checkpoints: [
      { id: 'cp1', stageId: 'sg1', reportId: 'rep-1', contentVersion: 1, evidenceVersion: 1, decision: 'pending', createdAt: '2026-12-01T10:02:00Z', decidedAt: null },
      { id: 'cp2', stageId: 'sg1', reportId: 'rep-2', contentVersion: 1, evidenceVersion: 1, decision: 'approved', createdAt: '2026-12-01T10:11:00Z', decidedAt: '2026-12-01T10:15:00Z' },
    ],
  }, '*', Date.parse('2026-12-01T10:30:00Z'));
  assert.equal(supersededCompleted.hasOpenEnded, false);
  assert.equal(supersededCompleted.lanes[0].bars[0].status, 'superseded');
  assert.equal(supersededCompleted.lanes[0].bars[0].openEnded, false);
  assert.equal(supersededCompleted.lanes[0].bars[0].endMs, Date.parse('2026-12-01T10:10:00Z'));
  assert.equal(supersededCompleted.lanes[0].bars[1].status, 'approved');
  assert.equal(supersededCompleted.lanes[0].bars[1].openEnded, false);
  assert.equal(supersededCompleted.maxMs, Date.parse('2026-12-01T10:15:00Z'));

  const supersededWaiting = insightVm.computeSwimlaneModel({
    stories: [{ id: 's1', status: 'active' }],
    stages: [{ id: 'sg1', storyId: 's1', title: 'Review stage', status: 'waiting_confirmation', reportId: 'rep-2', contentVersion: 1, evidenceVersion: 1 }],
    tasks: [],
    attempts: [],
    reports: [
      { id: 'rep-1', stageId: 'sg1', createdAt: '2026-12-01T10:00:00Z' },
      { id: 'rep-2', stageId: 'sg1', createdAt: '2026-12-01T10:10:00Z' },
    ],
    checkpoints: [
      { id: 'cp1', stageId: 'sg1', reportId: 'rep-1', contentVersion: 1, evidenceVersion: 1, decision: 'pending', createdAt: '2026-12-01T10:02:00Z', decidedAt: null },
      { id: 'cp2', stageId: 'sg1', reportId: 'rep-2', contentVersion: 1, evidenceVersion: 1, decision: 'pending', createdAt: '2026-12-01T10:11:00Z', decidedAt: null },
    ],
  }, '*', Date.parse('2026-12-01T10:30:00Z'));
  assert.equal(supersededWaiting.hasOpenEnded, true);
  assert.equal(supersededWaiting.lanes[0].bars[0].status, 'superseded');
  assert.equal(supersededWaiting.lanes[0].bars[0].openEnded, false);
  assert.equal(supersededWaiting.lanes[0].bars[1].status, 'pending');
  assert.equal(supersededWaiting.lanes[0].bars[1].openEnded, true);
});

test('v0.10.3: dependency graph node dimensions reserve enough height for top row, 2-line title, and status footer', () => {
  const sample = [
    { id: 'r1', type: 'requirement', title: '完整需求标题示例' },
    { id: 's1', type: 'story', parentId: 'r1', title: '真实模型成功派发与取消核对' },
    { id: 'st1', type: 'stage', parentId: 's1', title: 'Implementation' },
    { id: 't1', type: 'task', parentId: 'st1', title: '补齐依赖图节点高度与文本防裁剪' },
    { id: 'c1', type: 'criterion', parentId: 's1', title: '每个节点完整展示标题与状态' },
  ];
  const laid = insightVm.layoutInsightGraph(sample, []);
  assert.equal(laid.nodes.length, 5);
  for (const node of laid.nodes) {
    assert.ok(node.height >= 92, `node ${node.type} height (${node.height}) must fit 2-line title without vertical clipping`);
    assert.ok(node.width >= 220, `node ${node.type} width (${node.width}) must be wide enough for readable titles`);
  }
});

test('v0.10.4: InsightDependencies pan handler never reads dragRef.current inside async setVp updater and docks inspector in canvas', async () => {
  const clientSrc = await readFile(new URL('../client.src.js', import.meta.url), 'utf8');
  const start = clientSrc.indexOf('function InsightDependencies(');
  const end = clientSrc.indexOf('function InsightTraceability(', start);
  assert.ok(start > 0 && end > start, 'InsightDependencies block located');
  const block = clientSrc.slice(start, end);
  assert.equal(/setVp\s*\([^)]*=>[^;]*dragRef\.current/.test(block), false, 'setVp updater must never dereference dragRef.current (prevents React 18 pointerup white-screen crash)');
  assert.ok(block.includes('ks-graph-inspector'), 'selected node detail card is docked inside the graph viewport as a floating inspector');
  assert.ok(block.includes('onDoubleClick'), 'graph nodes support double-click navigation');
});

test('v0.10.5: layoutInsightGraph isolates multi-Story subtrees into non-overlapping horizontal combo lanes', () => {
  const sample = [
    { id: 'req-1', type: 'requirement', title: '总需求' },
    { id: 's1', type: 'story', parentId: 'req-1', title: 'Story 1' },
    { id: 's2', type: 'story', parentId: 'req-1', title: 'Story 2' },
    { id: 'st1', type: 'stage', parentId: 's1', title: 'Scope' },
    { id: 'st2', type: 'stage', parentId: 's1', title: 'Design' },
    { id: 'st3', type: 'stage', parentId: 's1', title: 'Implementation' },
    { id: 'st4', type: 'stage', parentId: 's1', title: 'Validation' },
    { id: 'st5', type: 'stage', parentId: 's2', title: 'Scope' },
    { id: 'st6', type: 'stage', parentId: 's2', title: 'Implementation' },
    { id: 'st7', type: 'stage', parentId: 's2', title: 'Validation' },
  ];
  const laid = insightVm.layoutInsightGraph(sample, []);
  assert.equal(laid.combos.length, 2);
  const [c1, c2] = laid.combos.slice().sort((a, b) => a.x - b.x);
  assert.ok(c1.x + c1.width < c2.x, `Story combos must not overlap: c1=[${c1.x},${c1.x + c1.width}] c2=[${c2.x},${c2.x + c2.width}]`);
});
