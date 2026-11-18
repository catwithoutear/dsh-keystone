import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { SqliteStore } from '../src/store.js';
import { KeystoneEngine } from '../src/engine.js';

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
  assert.match(source, /activeAttempt\(attempt\) && h\(Button,[\s\S]*?run\('cancel'/);
  const attemptControls = source.slice(source.indexOf('    function Attempts('), source.indexOf('    function TaskCard('));
  assert.doesNotMatch(attemptControls, /nativeAvailable/);
});

// Exercise the actual production projection without loading React or emulating the GUI.
const boardSource = source.slice(source.indexOf('    /* KEYSTONE_BOARD_HELPERS_START */'), source.indexOf('    /* KEYSTONE_BOARD_HELPERS_END */'));
const { taskLane, projectCounts, taskAttentionReason, canCompactTaskSummary, storyScopeChoices, metadataLocation, stagePrerequisites, knownStageBlockers, nextStageInScope, entityReference, errorReferences, groupFields, displayStageTitle, recordInScope, issueInScope, decisionInScope, overviewFacts, boardLanes, artifactRecordContext } = runInNewContext(`${basic}\n${eligibility}\n${helpers}\n${boardSource}\n({taskLane, projectCounts, taskAttentionReason, canCompactTaskSummary, storyScopeChoices, metadataLocation, stagePrerequisites, knownStageBlockers, nextStageInScope, entityReference, errorReferences, groupFields, displayStageTitle, recordInScope, issueInScope, decisionInScope, overviewFacts, boardLanes, artifactRecordContext})`);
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
    stat: async (session, path, abort) => { calls.push({ method: 'stat', session, path, abort }); return { ok: true, value: fileMeta() }; },
    readBytes: async (session, path, options, abort) => { calls.push({ method: 'readBytes', session, path, options, abort }); return { ok: true, value: byteResult() }; },
  };
  const result = await files.readArtifactFile(remote, 'current-viewer', '/outside/result.txt', false, signal);
  assert.deepEqual(calls.map(call => call.method), ['stat', 'readBytes', 'stat']);
  for (const call of calls) { assert.equal(call.session, 'current-viewer'); assert.equal(call.path, '/outside/result.txt'); assert.equal(call.abort, signal); }
  assert.equal(Object.keys(calls[1].options).length, 0);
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
    { MESSAGES: messages, h: element, React: { useId: () => 'fixture-field' }, Button: 'Button', Status: 'Status', StoryName: 'StoryName', ActionButton: 'ActionButton', Values: 'Values', Note: 'Note', Empty: 'Empty', URL, Uint8Array, TextEncoder, TextDecoder, Blob,
      req: null, scope: '*', cap: { canDecide: false }, t: translate, onNavigate() {}, ...context });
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
    const navigation = { scope, tab: 'projectOverview', focus: '*' }, scopeWrites = [];
    const api = renderClient({ req, scope, setScope: value => { scopeWrites.push(value); navigation.scope = value; }, setTab: value => { navigation.tab = value; }, setFocus: value => { navigation.focus = value; } });
    const mountedArguments = api.panels.projectOverview();
    const tree = api.ProjectOverview(mountedArguments.props);
    nodes(tree).find(node => node.type === 'Button' && node.children.includes(translate(label))).props.onClick();
    assert.deepEqual(navigation, { scope, tab: 'tasks', focus: lane }); assert.equal(scopeWrites.length, 0);
  }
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
