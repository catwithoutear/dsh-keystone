import { randomUUID } from 'node:crypto';
import { isAbsolute, relative, resolve } from 'node:path';
import { ensure, KeystoneError } from './errors.js';
import { activeCriteria, criterionById, syncOwner } from './criteria.js';
import { activeRelations, relationRecord, storyDependencies as storedStoryDependencies, taskDependencies as storedTaskDependencies } from './relations.js';
import { buildInsight } from './insight.js';
import { PUBLIC_ACTIONS, USER_ACTIONS, INTERNAL_ACTIONS, getContract, getRunContract, validateExecute, validateActor, validateQuery, validateRunRequest, teamFinalizationNotice, mergeCoordinationError, LIMITS } from './contracts.js';
import { normalizeTemplate, getTemplates } from './templates.js';
import { normalizeScopeList, effectiveTaskScopes, canCoWriteSameCwd, computeScopeViolations } from './scopes.js';
import { resolveReportVisualBrief, synthesizeStageVisualBrief } from './visual-brief.js';
import { synthesizeLearningProposal } from './learning.js';

const id = type => `${type}-${randomUUID()}`;
const now = () => new Date().toISOString();
const activeAttempt = a => ['dispatching', 'running', 'cancelling', 'unknown'].includes(a.status);
const archived = r => Boolean(r?.archive?.archivedAt);
const terminalStage = s => ['completed', 'skipped'].includes(s.status);
const collections = { story: 'stories', stage: 'stages', task: 'tasks', attempt: 'attempts', artifact: 'artifacts',
  verification: 'verifications', report: 'reports', checkpoint: 'checkpoints', issue: 'issues', decision: 'decisions',
  workspace: 'workspaces', integration: 'integrations' };
const baselineFields = ['title', 'goal', 'scope', 'nonGoals', 'acceptance', 'qualityChecks', 'verifyCommands', 'ownedPaths', 'forbiddenPaths'];
const taskFields = [...baselineFields, 'inputs', 'outputs', 'assignee', 'readOnly', 'role', 'skills'];

function assertVisualBriefAnchors(r, brief) {
  if (!brief) return;
  const verifyRef = ref => {
    if (!ref || ref.type === 'file') return;
    entity(r, ref.type, ref.id);
  };
  for (const node of brief.nodes ?? []) verifyRef(node.ref);
  for (const item of brief.spine ?? []) {
    for (const anchor of item.anchors ?? []) verifyRef(anchor);
  }
}
// The tag is diagnostic only: old code/message/details and serialized errors stay identical.
function admission(reasonKey, ...args) {
  try { ensure(...args); }
  catch (cause) {
    Object.defineProperty(cause, 'admissionReasonKey', { value: reasonKey });
    throw cause;
  }
}
const READINESS_INDEX = Symbol('readiness request index');
const childActions = ['submit_task', 'register_artifact', 'record_verification', 'record_issue'];
const hostActions = ['bind_workspace', 'provision_workspace', 'queue_integration', 'record_integration'];

function entity(r, type, identity) {
  const value = r[READINESS_INDEX] ? r[READINESS_INDEX].entities.get(type)?.get(identity)
    : type === 'requirement' ? (r.id === identity ? r : null)
    : type === 'criterion' ? criterionById(r, identity)
    : type === 'relation' ? (r.relations ?? []).find(relation => relation.id === identity) ?? null
    : r[collections[type]]?.find(e => e.id === identity);
  ensure(value, 'NOT_FOUND', `${type} does not exist in this requirement.`, { type, id: identity });
  return value;
}
function stageOf(r, task) { return entity(r, 'stage', task.stageId); }
function storyOf(r, task) { return task.storyId ? entity(r, 'story', task.storyId) : null; }
function outcome(r, value = r, type = 'requirement') { return { requirement: r, entity: value, entityType: type }; }
function assignFields(target, data, fields) { for (const key of fields) if (Object.hasOwn(data, key)) target[key] = structuredClone(data[key]); }
function requireActive(r) { admission('readiness.requirement_inactive', r.status === 'active', 'STAGE_BLOCKED', 'Requirement is not active.', { status: r.status, reason: r.pauseReason }); }
const CODE_DELIVERY_KINDS = ['review_branch', 'pull_request', 'integrated_branch'];
function assertStoryWorkspaceReady(r, s) {
  if (!s.storyId || !CODE_DELIVERY_KINDS.includes(r.delivery.kind)) return;
  const story = entity(r, 'story', s.storyId);
  admission('readiness.story_workspace_missing', story.workspaceId, 'WORKSPACE_MISMATCH', 'Bind the verified workspace before starting or reopening this Story activity.',
    { storyId: story.id, stageId: s.id, action: 'bind_workspace', delivery: r.delivery.kind });
}
function editableStage(s, active = false) {
  admission('readiness.stage_not_applicable', !s.skipRequested, 'STAGE_BLOCKED', 'Reopen the N/A activity before introducing applicable work.', { stageId: s.id });
  admission('readiness.stage_terminal', !terminalStage(s), 'STAGE_BLOCKED', 'Reopen the completed activity before changing its content.', { stageId: s.id });
  if (active) admission('readiness.stage_not_started', ['active', 'waiting_confirmation'].includes(s.status), 'STAGE_BLOCKED', 'Activity must be started first.', { stageId: s.id, status: s.status });
}
function touchContent(s) { s.contentVersion++; if (s.status === 'waiting_confirmation') s.status = 'active'; }
function taskAttempts(r, t) { return r.attempts.filter(a => a.taskId === t.id); }
function noActiveAttempt(r, t) {
  const attempts = taskAttempts(r, t).filter(activeAttempt);
  admission('readiness.task_execution_active', attempts.length === 0, 'WORKSPACE_BUSY', 'An execution still owns task responsibility; reconcile it before retrying or changing inputs.', { taskId: t.id, attemptIds: attempts.map(a => a.id) });
}
function* storedAttempts(store) {
  let offset = 0;
  do {
    const page = store.list({ offset, limit: 100 });
    for (const aggregate of page.requirements) for (const attempt of aggregate.attempts) yield { aggregate, attempt };
    if (!page.hasMore) return;
    offset = page.nextOffset;
  } while (true);
}
function dependencyVersions(r, t) {
  return taskDependencies(r, t).map(key => {
    const dependency = entity(r, 'task', key);
    return { taskId: key, version: dependency.version,
      artifactIds: dependency.artifactIds.filter(key => currentArtifact(r, entity(r, 'artifact', key))).sort() };
  });
}
function storyDependencyVersions(r, t) {
  return storyDependencies(r, storyOf(r, t)).map(dependency => {
    const source = entity(r, 'story', dependency.storyId);
    const stages = stagesForScope(r, source.id).filter(s => !dependency.stageKey || s.stageKey === dependency.stageKey);
    return { storyId: source.id, version: source.version, stageKey: dependency.stageKey ?? null,
      reports: stages.map(s => ({ stageId: s.id, contentVersion: s.contentVersion, evidenceVersion: s.evidenceVersion, reportId: s.reportId })) };
  });
}
function inputVersion(r, t) {
  return { requirementVersion: r.version, sharedVersion: r.shared.version, storyVersion: storyOf(r, t)?.version ?? null,
    taskVersion: t.version, dependencyVersions: dependencyVersions(r, t), storyDependencyVersions: storyDependencyVersions(r, t) };
}
function taskDependencies(r, task) { return r[READINESS_INDEX]?.taskDependencies.get(task.id) ?? storedTaskDependencies(r, task); }
function storyDependencies(r, story) { return story ? r[READINESS_INDEX]?.storyDependencies.get(story.id) ?? storedStoryDependencies(r, story) : []; }
function validationPass() { return { tasks: new Set(), stories: new Map() }; }
function currentTaskInput(r, t, input, checked = r[READINESS_INDEX]?.checked ?? validationPass()) {
  // Only an explicitly unaffected Story may reuse its previous overall baseline.
  if (!input || t.needsReassessment || input.taskVersion !== t.version || input.storyVersion !== (storyOf(r, t)?.version ?? null)) return false;
  if (!t.storyId && !terminalStage(stageOf(r, t))
    && (input.requirementVersion !== r.version || input.sharedVersion !== r.shared.version)) return false;
  if (JSON.stringify(input.dependencyVersions) !== JSON.stringify(dependencyVersions(r, t))
    || JSON.stringify(input.storyDependencyVersions) !== JSON.stringify(storyDependencyVersions(r, t))) return false;
  try {
    for (const key of taskDependencies(r, t)) assertTaskAccepted(r, entity(r, 'task', key), checked);
    assertStoryDependencies(r, storyOf(r, t), checked);
    return true;
  } catch (error) {
    if (error instanceof KeystoneError) return false;
    throw error;
  }
}
function stableVersion(type, value) { return type === 'stage' ? value.contentVersion : value.version; }
function currentArtifact(r, artifact) {
  if (artifact.applicable === false || r.artifacts.some(a => a.supersedes === artifact.id && a.applicable !== false)) return false;
  const stage = entity(r, 'stage', artifact.stageId);
  if (artifact.iteration !== stage.iteration) return false;
  if (!artifact.taskId) return true;
  const task = entity(r, 'task', artifact.taskId);
  if (artifact.attemptId && !['running', 'dispatching', 'completed'].includes(entity(r, 'attempt', artifact.attemptId).status)) return false;
  return task.status !== 'cancelled' && artifact.taskVersion === task.version
    && (artifact.attemptOrdinal ?? 0) === task.attemptIds.length;
}
function submittedArtifact(r, task, artifact) {
  return artifact.taskId === task.id && (task.submittedArtifactIds ?? []).includes(artifact.id) && currentArtifact(r, artifact);
}
function stageReport(r, s) { return s.reportId ? entity(r, 'report', s.reportId) : null; }
function freshReport(r, s) {
  const report = stageReport(r, s);
  return report && report.contentVersion === s.contentVersion && report.evidenceVersion === s.evidenceVersion && report.iteration === s.iteration;
}
function stageSatisfied(r, s) { return terminalStage(s) && !s.needsReassessment && !!freshReport(r, s); }

function stagesForScope(r, storyId) { return r.stages.filter(s => s.storyId === (storyId ?? null)); }
function templateDependsOn(r, fromKey, toKey) {
  const byKey = new Map(r.template.stages.map(stage => [stage.stageKey, stage]));
  const pending = [...byKey.get(fromKey).dependsOn];
  const seen = new Set();
  while (pending.length) {
    const key = pending.pop();
    if (key === toKey) return true;
    if (seen.has(key)) continue;
    seen.add(key);
    pending.push(...byKey.get(key).dependsOn);
  }
  return false;
}
function finalStages(r, storyId) {
  const stages = stagesForScope(r, storyId);
  return stages.filter(s => !stages.some(other => other.id !== s.id && templateDependsOn(r, other.stageKey, s.stageKey)));
}
function evidenceStages(r, type, target) {
  if (type === 'stage') return [target];
  if (type === 'task') return [stageOf(r, target)];
  if (type === 'story') return finalStages(r, target.id);
  return finalStages(r, null); // Requirement and integration evidence belong to delivery, not every prior activity.
}
function touchEvidence(r, type, target) { for (const s of evidenceStages(r, type, target)) s.evidenceVersion++; }
function latestVerifications(r, predicate) {
  const latest = new Map();
  for (const v of r.verifications) {
    if (predicate(v)) latest.set(v.criterionId ? `${v.targetType}:${v.targetId}:criterion:${v.criterionId}:${v.criterionRevision}` : `${v.targetType}:${v.targetId}:check:${v.check}`, v);
  }
  return [...latest.values()];
}
function latestCriterionVerification(r, type, target, criterion, exact = true) {
  return r.verifications.filter(v => v.targetType === type && v.targetId === target.id && v.criterionId === criterion.id
    && (!exact || (v.criterionRevision === criterion.revision && v.targetVersion === stableVersion(type, target)))).at(-1) ?? null;
}
function verificationsFor(r, type, target) {
  return latestVerifications(r, v => v.targetType === type && v.targetId === target.id && v.targetVersion === stableVersion(type, target));
}
function verificationsForStage(r, s) {
  if (r[READINESS_INDEX]) return latestVerifications(r, v => r[READINESS_INDEX].stageVerifications.get(s.id)?.has(v.id));
  return latestVerifications(r, v => {
    const target = entity(r, v.targetType, v.targetId);
    return v.targetVersion === stableVersion(v.targetType, target) && evidenceStages(r, v.targetType, target).some(stage => stage.id === s.id);
  });
}
const criterionIdsFor = data => ({ acceptance: Object.hasOwn(data, 'acceptance') ? data.acceptanceIds : undefined,
  quality: Object.hasOwn(data, 'qualityChecks') ? data.qualityCheckIds : undefined });
function passing(v, acceptance = false) { return v?.result === 'passed' || (!acceptance && v?.result === 'not_applicable' && !!v.reason?.trim()); }
function assertRequiredArtifacts(r, s, artifactIds) {
  for (const kind of s.requiredArtifacts) admission('readiness.required_artifact_missing', artifactIds.some(key => {
    const artifact = entity(r, 'artifact', key);
    return artifact.kind === kind && currentArtifact(r, artifact);
  }), 'MISSING_ARTIFACT', 'Required artifact kind is missing from the report.', { stageId: s.id, kind });
}
function reportableArtifact(r, s, artifact) {
  return artifact.stageId === s.id && currentArtifact(r, artifact)
    && (!artifact.taskId || submittedArtifact(r, entity(r, 'task', artifact.taskId), artifact));
}
function currentStageArtifacts(r, s) {
  return r.artifacts.filter(artifact => reportableArtifact(r, s, artifact)).map(artifact => artifact.id);
}

function assertCriteria(r, type, target, acceptance = target.acceptance ?? [], quality = target.qualityChecks ?? []) {
  const verifications = verificationsFor(r, type, target);
  const criteria = ['requirement', 'story', 'task'].includes(type) ? activeCriteria(r, type, target.id) : [];
  if (criteria.length > 0) {
    for (const criterion of criteria) {
      const verification = latestCriterionVerification(r, type, target, criterion);
      admission('readiness.criterion_not_passed', passing(verification, criterion.kind === 'acceptance'), 'CHECK_FAILED', 'A required criterion has not passed for the current content version.',
        { targetType: type, targetId: target.id, targetVersion: stableVersion(type, target), criterionId: criterion.id, check: criterion.text, result: verification?.result ?? 'missing' });
    }
    const active = new Map(criteria.map(criterion => [criterion.id, criterion]));
    const latest = new Map();
    for (const verification of r.verifications) {
      if (verification.targetType !== type || verification.targetId !== target.id || verification.targetVersion !== stableVersion(type, target)) continue;
      if (verification.criterionId) {
        const criterion = active.get(verification.criterionId);
        if (!criterion || verification.criterionRevision !== criterion.revision) continue;
        latest.set(`criterion:${criterion.id}`, verification);
      } else {
        latest.set(`check:${verification.check}`, verification);
      }
    }
    const failed = [...latest.values()].filter(verification => !passing(verification));
    admission('readiness.current_checks_not_passed', failed.length === 0, 'CHECK_FAILED', 'Current failed or unrun checks block completion.', { verificationIds: failed.map(v => v.id) });
    return verifications;
  }
  for (const check of [...acceptance, ...quality]) {
    const v = verifications.find(v => v.check === check);
    admission('readiness.check_not_passed', passing(v, acceptance.includes(check)), 'CHECK_FAILED', 'A required check has not passed for the current content version.', { targetType: type, targetId: target.id, targetVersion: stableVersion(type, target), check, result: v?.result ?? 'missing' });
  }
  const failed = verifications.filter(v => !passing(v));
  admission('readiness.current_checks_not_passed', failed.length === 0, 'CHECK_FAILED', 'Current failed or unrun checks block completion.', { verificationIds: failed.map(v => v.id) });
  return verifications;
}
function issueApplies(r, issue, { stage, task, story } = {}) {
  if (!issue.storyId && !issue.stageId && !issue.taskId) return true;
  if (task && issue.taskId === task.id) return true;
  if (stage && (issue.stageId === stage.id || (issue.taskId && entity(r, 'task', issue.taskId).stageId === stage.id))) return true;
  const storyId = story?.id ?? stage?.storyId ?? task?.storyId;
  if (storyId && (issue.storyId === storyId || (issue.stageId && entity(r, 'stage', issue.stageId).storyId === storyId) || (issue.taskId && entity(r, 'task', issue.taskId).storyId === storyId))) return true;
  return !stage && !task && !story;
}
function assertIssues(r, context = {}) {
  const issues = r.issues.filter(i => i.status === 'open' && i.severity === 'blocking' && issueApplies(r, i, context));
  admission('readiness.blocking_issues', issues.length === 0, 'STAGE_BLOCKED', 'Unresolved blocking issues remain.', { issueIds: issues.map(i => i.id) });
}
function assertTaskAccepted(r, t, checked = r[READINESS_INDEX]?.checked ?? validationPass()) {
  if (checked.tasks.has(t.id)) return;
  admission('readiness.task_acceptance_not_current', t.status === 'accepted' && !t.needsReassessment && currentTaskInput(r, t, t.submittedInputVersion, checked), 'DEPENDENCY_UNMET', 'Task has not been accepted on current inputs.', { taskId: t.id, status: t.status, needsReassessment: t.needsReassessment });
  admission('readiness.task_submitted_artifact_missing', (t.submittedArtifactIds ?? []).some(key => submittedArtifact(r, t, entity(r, 'artifact', key))), 'MISSING_ARTIFACT', 'Accepted task has no applicable submitted result artifact.', { taskId: t.id });
  assertCriteria(r, 'task', t);
  assertIssues(r, { task: t, stage: stageOf(r, t) });
  checked.tasks.add(t.id);
}
function assertStoryLocalResults(r, story, checked = r[READINESS_INDEX]?.checked ?? validationPass()) {
  for (const s of stagesForScope(r, story.id)) admission('readiness.story_activities_incomplete', stageSatisfied(r, s), 'STAGE_BLOCKED', 'Story local activities or confirmations are incomplete/stale.', { stageId: s.id, status: s.status });
  for (const task of r.tasks.filter(t => t.storyId === story.id)) {
    noActiveAttempt(r, task);
    if (task.status !== 'cancelled') assertTaskAccepted(r, task, checked);
  }
  assertCriteria(r, 'story', story);
  assertIssues(r, { story });
}
function validStoryCompletion(r, story, checked = r[READINESS_INDEX]?.checked ?? validationPass()) {
  if (checked.stories.has(story.id)) return checked.stories.get(story.id);
  if (story.status !== 'completed' || story.needsReassessment) return false;
  try {
    assertStoryDependencies(r, story, checked);
    assertStoryLocalResults(r, story, checked);
    if (r.delivery.kind === 'integrated_branch') {
      const integration = r.integrations.findLast(i => i.storyId === story.id && i.status !== 'superseded');
      if (integration?.status !== 'integrated' || integration.storyVersion !== story.version) return false;
      assertCriteria(r, 'integration', integration, [], []);
    }
    checked.stories.set(story.id, true);
    return true;
  } catch (error) {
    if (error instanceof KeystoneError) { checked.stories.set(story.id, false); return false; }
    throw error;
  }
}
function assertStoryDependencies(r, story, checked = r[READINESS_INDEX]?.checked ?? validationPass()) {
  for (const dependency of storyDependencies(r, story)) {
    const source = entity(r, 'story', dependency.storyId);
    const satisfied = dependency.stageKey
      ? r.stages.some(s => s.storyId === source.id && s.stageKey === dependency.stageKey && stageSatisfied(r, s))
      : validStoryCompletion(r, source, checked);
    admission('readiness.story_dependency_unmet', satisfied, 'DEPENDENCY_UNMET', 'Story prerequisite is not satisfied.', { storyId: story.id, prerequisiteStoryId: source.id, stageKey: dependency.stageKey ?? null });
  }
}
function prerequisiteStages(r, s) {
  const seen = new Set();
  function instances(key) {
    if (seen.has(key)) return [];
    seen.add(key);
    const definition = r.template.stages.find(stage => stage.stageKey === key);
    if (definition.scope === 'requirement') return r.stages.filter(stage => stage.storyId === null && stage.stageKey === key);
    if (s.storyId) return r.stages.filter(stage => stage.storyId === s.storyId && stage.stageKey === key);
    const requiredIds = new Set(r.stories.filter(story => story.required && story.status !== 'cancelled').map(story => story.id));
    const existing = r.stages.filter(stage => requiredIds.has(stage.storyId) && stage.stageKey === key);
    // An empty Story set is not permission to bypass a shared ancestor checkpoint.
    return existing.length ? existing : definition.dependsOn.flatMap(instances);
  }
  return [...new Map(s.dependsOn.flatMap(instances).map(stage => [stage.id, stage])).values()];
}
function assertStagePrerequisites(r, s) {
  for (const previous of prerequisiteStages(r, s)) admission('readiness.stage_dependency_unmet', stageSatisfied(r, previous), 'DEPENDENCY_UNMET', 'Activity prerequisite is incomplete or stale.', { stageId: s.id, prerequisiteStageId: previous.id, status: previous.status });
  if (s.storyId) assertStoryDependencies(r, entity(r, 'story', s.storyId));
  if (s.requiresStoriesCompleted) {
    const unfinished = r.stories.filter(story => story.required && !validStoryCompletion(r, story));
    admission('readiness.stage_required_stories_incomplete', unfinished.length === 0, 'DEPENDENCY_UNMET', 'Shared delivery waits only for its required Stories.', { storyIds: unfinished.map(story => story.id) });
  }
}
function assertTaskReady(r, t) {
  requireActive(r);
  const s = stageOf(r, t);
  admission('readiness.task_stage_inactive', s.status === 'active' && !s.needsReassessment, 'STAGE_BLOCKED', 'Task activity is not active on a valid baseline.', { stageId: s.id, status: s.status });
  assertStagePrerequisites(r, s);
  admission('readiness.task_not_planned', t.status === 'planned' && !t.needsReassessment, 'STAGE_BLOCKED', 'Task is not ready for a new execution.', { taskId: t.id, status: t.status, needsReassessment: t.needsReassessment });
  noActiveAttempt(r, t);
  for (const key of taskDependencies(r, t)) assertTaskAccepted(r, entity(r, 'task', key));
  assertIssues(r, { task: t, stage: s });
}
function assertAcyclic(nodes, edges, root) {
  const visited = new Set();
  const visiting = new Set();
  function visit(key, path) {
    ensure(!visiting.has(key), 'CYCLE', 'Dependencies contain a cycle.', { path: [...path, key] });
    if (visited.has(key)) return;
    ensure(nodes.some(n => n.id === key), 'NOT_FOUND', 'Dependency object does not exist.', { id: key });
    visiting.add(key);
    for (const next of edges(key)) visit(next, [...path, key]);
    visiting.delete(key);
    visited.add(key);
  }
  visit(root, []);
}
function assertTaskGraph(r, task) {
  assertAcyclic(r.tasks, key => taskDependencies(r, entity(r, 'task', key)), task.id);
  const blockedStage = stageOf(r, task);
  function prerequisites(s, seen = new Set()) {
    if (seen.has(s.id)) return false;
    seen.add(s.id);
    const story = s.storyId ? entity(r, 'story', s.storyId) : null;
    const milestones = storyDependencies(r, story).flatMap(dependency => stagesForScope(r, dependency.storyId)
      .filter(stage => !dependency.stageKey || stage.stageKey === dependency.stageKey));
    return [...prerequisiteStages(r, s), ...milestones].some(previous => previous.id === blockedStage.id || prerequisites(previous, seen));
  }
  for (const key of taskDependencies(r, task)) {
    const target = stageOf(r, entity(r, 'task', key));
    ensure(target.id === blockedStage.id || !prerequisites(target), 'DEPENDENCY_UNMET', 'Task prerequisite is in an activity that itself waits for the blocked activity.', { taskId: task.id, prerequisiteTaskId: key, stageId: blockedStage.id, prerequisiteStageId: target.id });
  }
}
function invalidateTaskDependents(r, identities) {
  const affected = new Set(identities);
  const stages = new Set();
  let changed;
  do {
    changed = false;
    for (const task of r.tasks) if (!affected.has(task.id) && task.status !== 'cancelled' && taskDependencies(r, task).some(key => affected.has(key))) {
      affected.add(task.id); changed = true; task.needsReassessment = true;
      const s = stageOf(r, task);
      if (!stages.has(s.id)) { touchContent(s); s.needsReassessment = terminalStage(s); stages.add(s.id); }
      if (task.storyId) {
        const story = entity(r, 'story', task.storyId); story.needsReassessment = true;
        if (['completed', 'ready_for_integration'].includes(story.status)) story.status = 'active';
      }
    }
  } while (changed);
}
function storyHasProgress(r, story) {
  return story.status !== 'planned' || story.workspaceId
    || r.tasks.some(task => task.storyId === story.id && task.status !== 'cancelled')
    || r.artifacts.some(artifact => artifact.storyId === story.id)
    || r.verifications.some(verification => (verification.targetType === 'story' && verification.targetId === story.id)
      || (verification.targetType === 'stage' && entity(r, 'stage', verification.targetId).storyId === story.id)
      || (verification.targetType === 'task' && entity(r, 'task', verification.targetId).storyId === story.id))
    || stagesForScope(r, story.id).some(terminalStage);
}
function invalidatableStories(r) {
  return r.stories.filter(story => story.status !== 'cancelled' && storyHasProgress(r, story));
}
function affectedStories(r, identities) {
  const affected = new Set(identities);
  for (const key of identities) entity(r, 'story', key);
  let changed;
  do {
    changed = false;
    for (const story of r.stories) if (!affected.has(story.id) && storyDependencies(r, story).some(d => affected.has(d.storyId))) { affected.add(story.id); changed = true; }
  } while (changed);
  return affected;
}
function invalidateStages(r, stages) {
  for (const s of stages) {
    touchContent(s);
    s.needsReassessment = terminalStage(s);
    for (const t of r.tasks.filter(t => t.stageId === s.id && t.status !== 'cancelled')) t.needsReassessment = true;
    if (s.storyId) {
      const story = entity(r, 'story', s.storyId);
      story.needsReassessment = true;
      if (['completed', 'ready_for_integration'].includes(story.status)) story.status = 'active';
      for (const integration of r.integrations.filter(i => i.storyId === story.id && i.status !== 'superseded')) integration.status = 'stale';
    }
  }
  invalidateTaskDependents(r, r.tasks.filter(t => stages.some(s => s.id === t.stageId)).map(t => t.id));
}
function invalidateStories(r, identities) {
  const affected = affectedStories(r, identities);
  invalidateStages(r, r.stages.filter(s => affected.has(s.storyId)));
  // A new overall baseline must be reflected in the final report, not every independent Story's progress.
  for (const s of finalStages(r, null)) touchContent(s);
  return [...affected];
}
function createStages(r, storyId) {
  for (const definition of r.template.stages.filter(s => s.scope === (storyId ? 'story' : 'requirement'))) r.stages.push({
    ...structuredClone(definition), id: id('stage'), storyId: storyId ?? null, status: 'pending',
    definitionKey: definition.stageKey, templateId: r.template.id, templateVersion: r.template.version,
    checkDefinitions: (definition.checks ?? []).map((text, position) => ({ id: `${r.template.id}:${r.template.version}:${definition.stageKey}:${position}`, text, position })),
    contentVersion: 1, evidenceVersion: 1, iteration: 1, reportId: null, completionBasis: null, needsReassessment: false,
  });
}
function needsHuman(r, s) { return r.policy.mode === 'every_stage' || (r.policy.mode === 'selected_stages' && r.policy.checkpoints.includes(s.stageKey)); }
function pathsOverlap(a, b) {
  const inside = (parent, child) => { const rel = relative(parent, child); return rel === '' || (!rel.startsWith(`..${process.platform === 'win32' ? '\\' : '/'}`) && rel !== '..' && !isAbsolute(rel)); };
  return inside(a, b) || inside(b, a);
}
function appendVerification(r, data, actor) {
  ensure(data.basis, 'INVALID_INPUT', 'Verification needs an explicit evidence basis.');
  const target = entity(r, data.targetType, data.targetId);
  ensure(data.targetVersion === stableVersion(data.targetType, target), 'STALE_EVIDENCE', 'Verification targets a different content version.', { targetType: data.targetType, targetId: data.targetId, currentVersion: stableVersion(data.targetType, target) });
  ensure(data.result !== 'not_applicable' || data.reason?.trim(), 'INVALID_INPUT', 'N/A needs a reason.');
  ensure(data.basis !== 'user_acceptance' || (actor.kind === 'user' && actor.commandId), 'USER_ONLY', 'User acceptance must come from a real user command.');
  ensure(data.basis !== 'host_run' || actor.kind === 'runtime', 'FORBIDDEN', 'Host verification proof can only be recorded by Keystone Host execution.');
  if (['tool_run', 'ci_run', 'external_record', 'host_run'].includes(data.basis)) ensure(data.evidence?.trim(), 'INVALID_INPUT', 'This evidence basis needs a concrete reference in evidence.');
  let check = data.check;
  let criterionId = data.criterionId ?? null;
  let criterionRevision = null;
  if (['requirement', 'story', 'task'].includes(data.targetType)) {
    const criteria = activeCriteria(r, data.targetType, data.targetId);
    const candidates = criterionId ? criteria.filter(item => item.id === criterionId) : criteria.filter(item => item.text === check);
    ensure(!criterionId || candidates.length === 1, 'NOT_FOUND', 'Criterion does not belong to this target or is removed.', { criterionId });
    ensure(criterionId || candidates.length <= 1, 'INVALID_INPUT', 'Criterion text is ambiguous; pass criterionId.', { targetType: data.targetType, targetId: data.targetId, check });
    const criterion = candidates[0] ?? null;
    if (criterion) { check = criterion.text; criterionId = criterion.id; criterionRevision = criterion.revision; }
  } else {
    ensure(!criterionId, 'INVALID_INPUT', 'Only acceptance or quality criteria take criterionId.', { targetType: data.targetType });
  }
  const v = { ...structuredClone(data), check, ...(criterionId ? { criterionId, criterionRevision } : {}),
    id: id('verification'), author: structuredClone(actor), createdAt: now() };
  r.verifications.push(v);
  touchEvidence(r, data.targetType, target);
  return v;
}

// Shared pure prefixes stop at the first unknown form selection or Host boundary.
// Write methods keep their remaining checks and effects in their original order.
function assertMutableRequirement(r, action, data) {
  if (r) {
    const maintenance = ['set_archived', '_purge_archive', 'transfer_leader'];
    const delegationDiagnostic = action === '_link_delegation' && Object.hasOwn(data, 'coordinationError')
      && !['workflowRunId', 'teamTaskId', 'childSessionId'].some(key => Object.hasOwn(data, key));
    if (archived(r)) admission('readiness.requirement_archived', maintenance.includes(action) || delegationDiagnostic, 'ARCHIVED', 'Archived projects are read-only; unarchive before changing them.', { requirementId: r.id });
    admission('readiness.requirement_cancelled', r.status !== 'cancelled' || maintenance.includes(action), 'STAGE_BLOCKED', 'Cancelled requirements cannot be changed.');
    if (r.status === 'delivered') admission('readiness.requirement_delivered', delegationDiagnostic || ['update_requirement', 'reopen_stage', 'record_verification', '_record_host_verification', 'record_issue', '_stale_integration', '_settle_attempt', '_attempt_status', 'transfer_leader', 'set_archived', '_purge_archive'].includes(action), 'STAGE_BLOCKED', 'Reopen or change the delivered baseline before planning more work.');
  }
}

function assertTaskAcknowledgement(r, taskId) {
  const task = entity(r, 'task', taskId);
  editableStage(stageOf(r, task));
  noActiveAttempt(r, task);
  admission('readiness.task_reassessment_not_needed', task.needsReassessment, 'INVALID_INPUT', 'Task does not require input reassessment.');
  admission('readiness.task_cancelled', task.status !== 'cancelled', 'STAGE_BLOCKED', 'Cancelled task cannot be reassessed.');
  return task;
}

function assertStageStart(r, stageId) {
  requireActive(r);
  const s = entity(r, 'stage', stageId);
  admission('readiness.stage_not_fresh_pending', s.status === 'pending' && !s.needsReassessment, 'STAGE_BLOCKED', 'Activity is not a fresh pending activity.', { stageId: s.id, status: s.status });
  assertStagePrerequisites(r, s);
  assertStoryWorkspaceReady(r, s);
  return s;
}

function assertStageReopen(r, stageId) {
  const s = entity(r, 'stage', stageId);
  admission('readiness.stage_not_reopenable', terminalStage(s) || s.status === 'waiting_confirmation' || s.needsReassessment || s.skipRequested, 'STAGE_BLOCKED', 'Only a completed, waiting, N/A or invalidated activity can be reopened.');
  assertStoryWorkspaceReady(r, s);
  for (const task of r.tasks.filter(t => t.stageId === s.id)) noActiveAttempt(r, task);
  return s;
}

function assertTaskSubmission(r, taskId) {
  const task = entity(r, 'task', taskId);
  editableStage(stageOf(r, task), true);
  admission('readiness.task_not_submittable', ['planned', 'running', 'submitted'].includes(task.status) && !task.needsReassessment, 'STAGE_BLOCKED', 'Task cannot submit on cancelled, accepted or stale inputs.');
  return task;
}

function assertTaskReview(r, taskId) {
  const task = entity(r, 'task', taskId);
  editableStage(stageOf(r, task), true);
  noActiveAttempt(r, task);
  admission('readiness.task_submission_not_current', task.status === 'submitted' && currentTaskInput(r, task, task.submittedInputVersion), 'STAGE_BLOCKED', 'Only a current submitted result can be reviewed.');
  return task;
}

function assertStageReport(r, stageId) {
  const s = entity(r, 'stage', stageId);
  editableStage(s, true);
  return s;
}

function assertStageAdvance(r, stageId) {
  requireActive(r);
  const s = entity(r, 'stage', stageId);
  admission('readiness.stage_not_advanceable', ['active', 'waiting_confirmation'].includes(s.status) && !s.needsReassessment, 'STAGE_BLOCKED', 'Only an active, reassessed activity can advance.', { stageId: s.id, status: s.status });
  return s;
}

function assertStageRefresh(r, stageId) {
  requireActive(r);
  const s = entity(r, 'stage', stageId);
  admission('readiness.stage_not_refreshable', s.status === 'completed' && !s.skipRequested, 'STAGE_BLOCKED',
    'Only a completed, applicable activity can be refrozen.', { stageId: s.id, status: s.status });
  admission('readiness.stage_report_fresh', !freshReport(r, s), 'STALE_REPORT',
    'The completed activity report already matches its content and evidence versions.',
    { stageId: s.id, reportId: s.reportId });
  for (const task of r.tasks.filter(t => t.stageId === s.id && t.status !== 'cancelled')) {
    noActiveAttempt(r, task);
    admission('readiness.refresh_task_not_accepted', task.status === 'accepted' && !task.needsReassessment, 'DEPENDENCY_UNMET',
      'Refreeze requires every non-cancelled task of the activity to stay accepted on current inputs.', { taskId: task.id, status: task.status });
  }
  // Refreezing must not launder a current failure: the stage checks and every current
  // verification have to pass exactly as assertStageExit would require.
  assertCriteria(r, 'stage', s, s.checks, []);
  for (const verification of verificationsForStage(r, s)) {
    admission('readiness.stage_verification_not_passed', passing(verification), 'CHECK_FAILED',
      'A current failed/unrun verification blocks activity exit.', { verificationId: verification.id, result: verification.result });
  }
  return s;
}

function assertCheckpointPending(r, checkpointId) {
  requireActive(r);
  const checkpoint = entity(r, 'checkpoint', checkpointId);
  const s = entity(r, 'stage', checkpoint.stageId);
  admission('readiness.checkpoint_not_pending', s.status === 'waiting_confirmation' && ['pending', 'deferred'].includes(checkpoint.decision), 'STAGE_BLOCKED', 'Checkpoint is not awaiting a decision.');
  return { checkpoint, stage: s };
}

function assertIntegrationQueue(r, storyId) {
  const story = entity(r, 'story', storyId);
  admission('readiness.integration_workspace_missing', story.workspaceId, 'WORKSPACE_MISMATCH', 'Integration needs a verified source worktree.');
  assertStoryDependencies(r, story);
  assertStoryLocalResults(r, story);
  return story;
}

function assertIntegrationRecord(r, integrationId) {
  const integration = entity(r, 'integration', integrationId);
  const story = entity(r, 'story', integration.storyId);
  admission('readiness.integration_queue_stale', integration.status === 'queued' && integration.storyVersion === story.version, 'BASELINE_CHANGED', 'Integration queue entry is stale or superseded.');
  return integration;
}

function assertStoryCompletion(r, storyId) {
  requireActive(r);
  const story = entity(r, 'story', storyId);
  admission('readiness.story_cancelled', story.status !== 'cancelled', 'STAGE_BLOCKED', 'Cancelled Story is not complete.');
  assertStoryDependencies(r, story);
  assertStoryLocalResults(r, story);
  if (r.delivery.kind === 'integrated_branch') {
    const integration = r.integrations.findLast(i => i.storyId === story.id && i.status !== 'superseded');
    admission('readiness.story_integration_missing', integration?.status === 'integrated' && integration.storyVersion === story.version, 'CHECK_FAILED', 'Story requires current integration evidence.');
    assertCriteria(r, 'integration', integration, [], []);
  }
  return story;
}

function assertRequirementDelivery(r) {
  requireActive(r);
  const unfinished = r.stories.filter(story => story.required && !validStoryCompletion(r, story));
  admission('readiness.required_stories_incomplete', unfinished.length === 0, 'DEPENDENCY_UNMET', 'Required Stories are not delivered.', { storyIds: unfinished.map(story => story.id) });
  for (const s of stagesForScope(r, null)) admission('readiness.requirement_activities_incomplete', stageSatisfied(r, s), 'STAGE_BLOCKED', 'Requirement activities or confirmations are incomplete/stale.', { stageId: s.id });
  assertIssues(r);
  return assertCriteria(r, 'requirement', r);
}

function assertRunLeader(r, actor) {
  admission('readiness.run_not_leader', actor.kind !== 'runtime' && r.leaderSessionId === actor.sessionId, 'NOT_LEADER', 'Only the current leader can organize execution.');
}
function assertCancellationAuthority(attempt, actor, managedCancel) {
  admission('readiness.cancel_not_parent_or_managed', managedCancel || actor.kind === 'user' || actor.sessionId === attempt.parentSessionId,
    'FORBIDDEN', 'A new leader cannot impersonate the original parent; request an explicit user stop.');
}

function readinessTargets(r, query) {
  const story = query.storyId ? entity(r, 'story', query.storyId) : null;
  const stage = query.stageId ? entity(r, 'stage', query.stageId) : null;
  const task = query.taskId ? entity(r, 'task', query.taskId) : null;
  ensure(!story || (!stage && !task) || (stage ?? task).storyId === story.id,
    'INVALID_INPUT', 'readiness target does not belong to the requested Story.');
  const rows = task ? [['task', task]] : stage ? [['stage', stage], ...r.tasks.filter(t => t.stageId === stage.id).map(t => ['task', t])]
    : story ? [['story', story], ...stagesForScope(r, story.id).map(s => ['stage', s]), ...r.tasks.filter(t => t.storyId === story.id).map(t => ['task', t])]
      : [['requirement', r], ...r.stories.map(s => ['story', s]), ...stagesForScope(r, null).map(s => ['stage', s])];
  const order = ['requirement', 'story', 'stage', 'task'];
  return rows.sort(([a, x], [b, y]) => order.indexOf(a) - order.indexOf(b) || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));
}

/** Strict read-only closure, before any legacy Boolean wrapper can swallow a broken reference.
 * The shallow request view borrows arrays; only its private indexes/filtered diagnostics are new.
 * It is never installed on the stored aggregate, nor shared with another request.
 */
function readinessPass(original, query, binding) {
  const index = { entities: new Map(), taskDependencies: new Map(), storyDependencies: new Map(),
    stageVerifications: new Map(), checked: validationPass() };
  const r = { ...original, [READINESS_INDEX]: index };
  index.entities.set('requirement', new Map([[r.id, r]]));
  for (const [type, name] of Object.entries({ ...collections, criterion: 'criteria', relation: 'relations' })) {
    index.entities.set(type, new Map((r[name] ?? []).map(value => [value.id, value])));
  }
  for (const task of r.tasks) index.taskDependencies.set(task.id, storedTaskDependencies(r, task));
  for (const story of r.stories) index.storyDependencies.set(story.id, storedStoryDependencies(r, story));
  const targets = readinessTargets(r, query);
  const positive = (value, fields, type) => ensure(value && fields.every(key => Number.isSafeInteger(value[key]) && value[key] > 0),
    'STORAGE_CORRUPT', 'Required readiness version metadata is invalid.', { type, id: value?.id, fields });
  positive(r.shared, ['version'], 'shared');
  const seen = new Set(), visiting = new Set(), relatedStories = new Set(), relatedStages = new Set(), relatedTasks = new Set();
  const at = (type, id, path) => {
    try { return entity(r, type, id); }
    catch (cause) {
      if (cause instanceof KeystoneError && cause.code === 'NOT_FOUND') cause.details.referencePath = path;
      throw cause;
    }
  };
  const visit = (key, work) => {
    ensure(!visiting.has(key), 'CYCLE', 'Required readiness references contain a cycle.', { id: key });
    if (seen.has(key)) return;
    visiting.add(key); work(); visiting.delete(key); seen.add(key);
  };
  const definitions = new Map(r.template.stages.map(s => [s.stageKey, s]));
  function template(key) {
    visit(`template:${key}`, () => {
      const definition = definitions.get(key);
      ensure(definition, 'STORAGE_CORRUPT', 'Required activity template definition is missing.', { stageKey: key });
      for (const dependency of definition.dependsOn) template(dependency);
    });
  }
  function stageInstance(storyId, key, path) {
    const instance = r.stages.find(s => s.storyId === storyId && s.stageKey === key);
    ensure(instance, 'STORAGE_CORRUPT', 'Required activity template instance is missing.', { storyId, stageKey: key, referencePath: path });
    return instance;
  }
  function prerequisiteInstances(storyId, key, path) {
    template(key);
    visit(`prerequisite:${storyId}:${key}`, () => {
      const definition = definitions.get(key);
      if (definition.scope === 'requirement') stageInstance(null, key, path);
      else {
        const owners = storyId ? [storyId] : r.stories.filter(s => s.required && s.status !== 'cancelled').map(s => s.id);
        if (owners.length) for (const owner of owners) stageInstance(owner, key, path);
        // With no required Stories, the existing prerequisite rule falls back through template ancestors.
        else for (const dependency of definition.dependsOn) prerequisiteInstances(null, dependency, path);
      }
    });
  }
  function verification(v) {
    visit(`verification:${v.id}`, () => {
      at(v.targetType, v.targetId, `verification:${v.id}.targetId`);
      if (v.criterionId) {
        const c = at('criterion', v.criterionId, `verification:${v.id}.criterionId`);
        ensure(c.ownerType === v.targetType && c.ownerId === v.targetId, 'STORAGE_CORRUPT', 'Verification criterion owner is inconsistent.', { verificationId: v.id, criterionId: c.id });
      }
    });
  }
  function artifact(a) {
    visit(`artifact:${a.id}`, () => {
      if (a.applicable === false || r.artifacts.some(newer => newer.supersedes === a.id && newer.applicable !== false)) return;
      at('stage', a.stageId, `artifact:${a.id}.stageId`);
      if (a.taskId) {
        const task = at('task', a.taskId, `artifact:${a.id}.taskId`);
        ensure(task.stageId === a.stageId, 'STORAGE_CORRUPT', 'Artifact and task activity ownership is inconsistent.', { artifactId: a.id, taskId: task.id });
      }
      if (a.attemptId) {
        const attempt = at('attempt', a.attemptId, `artifact:${a.id}.attemptId`);
        ensure(attempt.taskId === a.taskId, 'STORAGE_CORRUPT', 'Artifact and attempt ownership is inconsistent.', { artifactId: a.id, attemptId: attempt.id });
      }
    });
  }
  function report(value) {
    visit(`report:${value.id}`, () => {
      positive(value, ['version', 'contentVersion', 'evidenceVersion', 'iteration'], 'report');
      at('stage', value.stageId, `report:${value.id}.stageId`);
      for (const key of value.artifactIds) artifact(at('artifact', key, `report:${value.id}.artifactIds`));
      for (const key of value.verificationIds) verification(at('verification', key, `report:${value.id}.verificationIds`));
    });
  }
  function input(value, path) {
    if (!value) return; // No previous input/report is a normal business state.
    for (const dep of value.dependencyVersions ?? []) {
      at('task', dep.taskId, `${path}.dependencyVersions`);
      for (const key of dep.artifactIds) artifact(at('artifact', key, `${path}.dependencyVersions.artifactIds`));
    }
    for (const dep of value.storyDependencyVersions ?? []) {
      at('story', dep.storyId, `${path}.storyDependencyVersions`);
      if (dep.stageKey) template(dep.stageKey);
      for (const item of dep.reports) {
        const owner = at('stage', item.stageId, `${path}.storyDependencyVersions.reports`);
        ensure(owner.storyId === dep.storyId, 'STORAGE_CORRUPT', 'Input milestone belongs to another Story.', { storyId: dep.storyId, stageId: item.stageId });
        if (item.reportId) {
          const saved = at('report', item.reportId, `${path}.storyDependencyVersions.reportId`);
          ensure(saved.stageId === item.stageId, 'STORAGE_CORRUPT', 'Input milestone report belongs to another activity.', { stageId: item.stageId, reportId: item.reportId });
          report(saved);
        }
      }
    }
  }
  function criteria(type, value) {
    for (const v of r.verifications) if (v.targetType === type && v.targetId === value.id && v.targetVersion === stableVersion(type, value)) verification(v);
  }
  function story(value, full = false) {
    visit(`story:${value.id}:${full}`, () => {
      positive(value, ['version'], 'story');
      relatedStories.add(value.id);
      if (value.workspaceId) {
        const workspace = at('workspace', value.workspaceId, `story:${value.id}.workspaceId`);
        ensure(workspace.storyId === value.id, 'STORAGE_CORRUPT', 'Workspace belongs to another Story.', { storyId: value.id, workspaceId: workspace.id });
      }
      for (const dep of storyDependencies(r, value)) {
        const source = at('story', dep.storyId, `story:${value.id}.dependency`);
        if (dep.stageKey) {
          template(dep.stageKey);
          story(source);
          stage(stageInstance(source.id, dep.stageKey, `story:${value.id}.dependency.stageKey`));
        } else story(source, true);
      }
      if (full) {
        for (const definition of r.template.stages.filter(s => s.scope === 'story')) stageInstance(value.id, definition.stageKey, `story:${value.id}.activities`);
        for (const s of stagesForScope(r, value.id)) stage(s, true);
        for (const t of r.tasks.filter(t => t.storyId === value.id)) task(t);
        criteria('story', value);
        for (const i of r.integrations.filter(i => i.storyId === value.id && i.status !== 'superseded')) {
          at('story', i.storyId, `integration:${i.id}.storyId`);
          for (const key of i.verificationIds) verification(at('verification', key, `integration:${i.id}.verificationIds`));
          criteria('integration', i);
        }
      }
    });
  }
  function stage(value, full = false) {
    visit(`stage:${value.id}:${full}`, () => {
      positive(value, ['contentVersion', 'evidenceVersion', 'iteration'], 'stage');
      relatedStages.add(value.id);
      template(value.stageKey);
      if (value.definitionKey) template(value.definitionKey);
      for (const key of value.dependsOn) prerequisiteInstances(value.storyId, key, `stage:${value.id}.dependsOn`);
      if (value.storyId) story(at('story', value.storyId, `stage:${value.id}.storyId`));
      if (value.reportId) {
        const current = at('report', value.reportId, `stage:${value.id}.reportId`);
        ensure(current.stageId === value.id, 'STORAGE_CORRUPT', 'Current report belongs to another activity.', { stageId: value.id, reportId: current.id });
        report(current);
      }
      for (const previous of prerequisiteStages(r, value)) stage(previous);
      if (value.requiresStoriesCompleted) for (const s of r.stories.filter(s => s.required)) story(s, true);
      for (const cp of r.checkpoints.filter(cp => cp.stageId === value.id && ['pending', 'deferred'].includes(cp.decision))) {
        at('stage', cp.stageId, `checkpoint:${cp.id}.stageId`);
        const checkpointReport = at('report', cp.reportId, `checkpoint:${cp.id}.reportId`);
        ensure(checkpointReport.stageId === cp.stageId, 'STORAGE_CORRUPT', 'Checkpoint report belongs to another activity.', { checkpointId: cp.id, reportId: cp.reportId });
        report(checkpointReport);
      }
      if (full) for (const t of r.tasks.filter(t => t.stageId === value.id)) task(t);
    });
  }
  function task(value) {
    visit(`task:${value.id}`, () => {
      positive(value, ['version'], 'task');
      relatedTasks.add(value.id);
      const owner = at('stage', value.stageId, `task:${value.id}.stageId`);
      ensure((value.storyId ?? null) === owner.storyId, 'STORAGE_CORRUPT', 'Task and activity responsibility are inconsistent.', { taskId: value.id, stageId: owner.id });
      stage(owner);
      if (value.storyId) story(at('story', value.storyId, `task:${value.id}.storyId`));
      for (const key of taskDependencies(r, value)) task(at('task', key, `task:${value.id}.dependency`));
      for (const key of value.attemptIds) {
        const a = at('attempt', key, `task:${value.id}.attemptIds`);
        ensure(a.taskId === value.id, 'STORAGE_CORRUPT', 'Attempt task ownership is inconsistent.', { taskId: value.id, attemptId: a.id });
        if (key === value.attemptIds.at(-1)) input(a.inputVersion, `attempt:${a.id}.inputVersion`);
      }
      for (const key of new Set([...value.artifactIds, ...(value.submittedArtifactIds ?? [])])) artifact(at('artifact', key, `task:${value.id}.artifactIds`));
      input(value.submittedInputVersion, `task:${value.id}.submittedInputVersion`);
      criteria('task', value);
    });
  }
  for (const [type, target] of targets) {
    if (type === 'task') task(target);
    else if (type === 'stage') stage(target, true);
    else if (type === 'story') story(target, true);
    else {
      for (const s of r.stories.filter(s => s.required)) story(s, true);
      for (const definition of r.template.stages.filter(s => s.scope === 'requirement')) stageInstance(null, definition.stageKey, 'requirement.activities');
      for (const s of stagesForScope(r, null)) stage(s, true);
      criteria('requirement', r);
    }
  }
  if (binding) task(at('task', binding.taskId, 'binding.taskId'));
  index.attemptIds = r.attempts.filter(attempt => relatedTasks.has(attempt.taskId)).map(attempt => attempt.id);
  // Only current blocking diagnostics participating in this closure are mandatory.
  r.issues = r.issues.filter(issue => {
    if (issue.status !== 'open' || issue.severity !== 'blocking') return false;
    const anchored = issue.storyId || issue.stageId || issue.taskId;
    const hasKnownAnchor = ['story', 'stage', 'task'].some(type => index.entities.get(type).has(issue[`${type}Id`]));
    const relevant = !anchored || relatedStories.has(issue.storyId) || relatedStages.has(issue.stageId) || relatedTasks.has(issue.taskId) || !hasKnownAnchor;
    if (relevant) for (const type of ['story', 'stage', 'task']) if (issue[`${type}Id`]) at(type, issue[`${type}Id`], `issue:${issue.id}.${type}Id`);
    return relevant;
  });
  for (const stageId of relatedStages) {
    const ids = new Set();
    const s = entity(r, 'stage', stageId);
    for (const v of r.verifications) {
      const owner = index.entities.get(v.targetType)?.get(v.targetId);
      // Historical optional targets outside the closure do not poison a narrow read.
      if (!owner || v.targetVersion !== stableVersion(v.targetType, owner)) continue;
      if (v.targetType === 'stage' ? owner.id !== stageId
        : v.targetType === 'task' ? owner.stageId !== stageId
          : v.targetType === 'story' ? owner.id !== s.storyId || !evidenceStages(r, v.targetType, owner).some(candidate => candidate.id === stageId)
            : s.storyId !== null || !evidenceStages(r, v.targetType, owner).some(candidate => candidate.id === stageId)) continue;
      verification(v);
      ids.add(v.id);
    }
    index.stageVerifications.set(s.id, ids);
  }
  return { r, targets, index };
}

function readinessReason(r, cause, targetType, targetId) {
  // Only explicitly marked guard branches are representable as a business refusal.
  if (!(cause instanceof KeystoneError) || !cause.admissionReasonKey) throw cause;
  const refs = new Map();
  const add = (type, id) => {
    if (typeof id !== 'string') return;
    const value = entity(r, type, id);
    refs.set(`${type}:${id}`, { type, id, title: value.title ?? value.text ?? null });
  };
  add(targetType, targetId);
  const fields = { taskId: 'task', taskIds: 'task', stageId: 'stage', prerequisiteStageId: 'stage', storyId: 'story',
    storyIds: 'story', prerequisiteStoryId: 'story', artifactId: 'artifact', attemptId: 'attempt', attemptIds: 'attempt', criterionId: 'criterion',
    issueIds: 'issue', verificationId: 'verification', verificationIds: 'verification', reportId: 'report' };
  for (const [key, type] of Object.entries(fields)) {
    const value = cause.details[key];
    for (const id of Array.isArray(value) ? value : [value]) if (id != null) add(type, id);
  }
  return { code: cause.code, reasonKey: cause.admissionReasonKey, message: cause.message,
    params: Object.fromEntries(Object.entries(cause.details).filter(([, value]) => value === null || ['string', 'number', 'boolean'].includes(typeof value))),
    refs: [...refs.values()], detailQuery: { view: 'readiness', requirementId: r.id,
      ...(targetType === 'requirement' ? {} : { [`${targetType}Id`]: targetId }) } };
}

/** The only owner of business completion rules. All methods and transactions are synchronous. */
export class KeystoneEngine {
  constructor(store) { this.store = store; }

  query(request) {
    validateQuery(request);
    const { view, requirementId, offset = 0, limit = 50, kind, fromType, toType } = request;
    if (view === 'overview') return { ok: true, result: { ...this.store.list({ offset, limit }), templates: getTemplates() } };
    if (view === 'templates') return { ok: true, result: { templates: getTemplates() } };
    if (view === 'contract') return { ok: true, result: request.action ? getContract(request.action) : { contracts: [...PUBLIC_ACTIONS, ...USER_ACTIONS].map(getContract) } };
    const r = this.store.get(requirementId);
    ensure(r, 'NOT_FOUND', 'Requirement does not exist.', { requirementId });
    let result;
    ensure(!['readiness', 'conductor', 'diff'].includes(view), 'FORBIDDEN', `${view} requires the trusted Service observation context.`);
    if (view === 'learning_proposal') result = { proposal: synthesizeLearningProposal(r) };
    else if (view === 'history') result = this.store.history(requirementId, { offset, limit });
    else if (view === 'events') result = this.store.events(requirementId, { offset, limit });
    else if (view === 'relations') result = this.relations(this.store.get(requirementId), { offset, limit, kind, fromType, toType });
    else if (view === 'insight') {
      const requirement = this.store.get(requirementId);
      const events = this.store.events(requirementId, { offset, limit });
      const model = buildInsight({ requirement, events, trace: this.trace(requirement, { offset: 0, limit: 100000 }),
        relations: this.relations(requirement, { offset: 0, limit: 100000 }) });
      if (request.parts) {
        const allowed = ['summary', 'status', 'graph', 'coverage', 'timeline'];
        ensure(Array.isArray(request.parts) && request.parts.length > 0, 'INVALID_INPUT', 'insight parts must be a non-empty array.');
        for (const part of request.parts) ensure(allowed.includes(part), 'INVALID_INPUT', 'Unknown insight part.', { part, allowed });
        result = Object.fromEntries(Object.entries(model).filter(([key]) => key === 'schemaVersion' || key === 'requirementId'
          || key === 'requirementRevision' || key === 'generatedAt' || request.parts.includes(key)));
      } else result = model;
    }
    else if (view === 'context') result = { context: this.context(r, request.taskId, request.storyId) };
    else if (view === 'trace') result = { trace: this.trace(r, { offset, limit }) };
    else if (['artifact', 'attempt', 'report'].includes(view)) result = { [view]: entity(r, view, request[`${view}Id`]) };
    else result = { requirement: r };
    return { ok: true, result, requirementId: r.id, revision: r.revision };
  }

  /** Internal trusted seam. Public queries cannot provide actorScope or arbitrary action data. */
  readiness(original, query, actorScope) {
    validateQuery(query);
    const { actor, binding = null } = actorScope;
    const { r, targets, index } = readinessPass(original, query, binding);
    const runFacts = actorScope.readRunFacts ? actorScope.readRunFacts(index.attemptIds) : actorScope.runFacts ?? {};
    const assess = (work, type, id) => {
      try { work(); return null; }
      catch (cause) { return readinessReason(r, cause, type, id); }
    };
    const current = new Map();
    const taskCurrent = task => {
      if (!current.has(task.id)) current.set(task.id, assess(() => {
        noActiveAttempt(r, task); assertTaskAccepted(r, task, index.checked);
      }, 'task', task.id));
      return current.get(task.id);
    };
    const candidate = (type, action, targetType, targetId, seed, prefix, hostChecks = []) => {
      const requiredFields = (type === 'run' ? getRunContract(action) : getContract(action)).schema.required.filter(key => !Object.hasOwn(seed, key));
      let authorityReason = null;
      const authority = () => {
        if (type === 'mutate') {
          // The source gate is before binding, just as it is in handleAdmitted.
          admission('readiness.user_source_required', actor.kind === 'user' || !USER_ACTIONS.includes(action),
            'USER_ONLY', '该操作只能来自真实用户命令，Agent 无权代为决定。');
          actorScope.assertChildScope?.(action, seed);
          this.authorize({ action, data: seed }, actor, r);
        } else {
          admission('readiness.child_run_forbidden', !binding, 'FORBIDDEN', '专家不能通过 Keystone 改写总分派计划。');
          assertRunLeader(r, actor);
          if (action === 'cancel') {
            const attempt = entity(r, 'attempt', seed.attemptId);
            if (activeAttempt(attempt)) {
              const managed = runFacts.managedCancelByAttempt?.[attempt.id];
              admission('readiness.cancel_authority_unconfirmed', typeof managed === 'boolean' || actor.kind === 'user' || actor.sessionId === attempt.parentSessionId,
                'RUNTIME_UNCONFIRMED', '停止权限的受管运行事实尚未核对。', { attemptId: attempt.id });
              assertCancellationAuthority(attempt, actor, managed === true);
            }
          }
        }
      };
      authorityReason = assess(authority, targetType, targetId);
      const businessReason = assess(() => {
        if (type === 'mutate' || action === 'dispatch') assertMutableRequirement(r, action, seed);
        if (action === 'dispatch') {
          admission('readiness.provider_unavailable', runFacts.nativeAvailable !== false, 'PROVIDER_UNAVAILABLE', '当前宿主未挂载原生 spawn 执行后端。');
        }
        prefix();
      }, targetType, targetId);
      let userCommandAvailable = false;
      if (USER_ACTIONS.includes(action)) userCommandAvailable = Boolean(actorScope.userCommandAvailable && !binding);
      if (action === 'cancel') userCommandAvailable = Boolean(actorScope.userCommandAvailable && !binding && r.leaderSessionId === actor.sessionId);
      return { type, action, targetType, targetId, business: businessReason ? 'blocked' : requiredFields.length ? 'needs_input'
        : hostChecks.length ? 'needs_host_check' : 'eligible', actorAllowed: !authorityReason, userCommandAvailable,
        firstOnly: true, businessReason, authorityReason, requiredFields, hostChecks: [...hostChecks], seed: { ...seed } };
    };
    const items = targets.map(([type, target]) => {
      const actions = [], facts = {};
      const mutate = (action, seed, prefix, hostChecks = []) => actions.push(candidate('mutate', action, type, target.id, seed, prefix, hostChecks));
      if (type === 'requirement') {
        mutate('deliver_requirement', {}, () => assertRequirementDelivery(r), r.delivery.kind !== 'documents' ? ['delivery_git_baseline'] : []);
      } else if (type === 'story') {
        const tasks = r.tasks.filter(t => t.storyId === target.id && t.status !== 'cancelled');
        facts.totalNonCancelled = tasks.length;
        facts.acceptedCurrent = tasks.filter(t => !taskCurrent(t)).length;
        mutate('queue_integration', { storyId: target.id }, () => assertIntegrationQueue(r, target.id), ['source_and_target_git']);
        for (const integration of r.integrations.filter(i => i.storyId === target.id && i.status !== 'superseded').sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)) {
          mutate('record_integration', { integrationId: integration.id }, () => assertIntegrationRecord(r, integration.id), ['integration_ancestry_and_frozen_target']);
        }
        mutate('complete_story', { storyId: target.id }, () => assertStoryCompletion(r, target.id), r.delivery.kind !== 'documents' ? ['delivery_git_baseline'] : []);
      } else if (type === 'stage') {
        facts.reportId = target.reportId;
        facts.reportCurrent = Boolean(freshReport(r, target));
        facts.requiresUserConfirmation = needsHuman(r, target);
        const report = stageReport(r, target);
        facts.matchingCheckpointId = report ? r.checkpoints.find(cp => cp.stageId === target.id && cp.reportId === report.id
          && cp.contentVersion === target.contentVersion && cp.evidenceVersion === target.evidenceVersion && ['pending', 'deferred'].includes(cp.decision))?.id ?? null : null;
        mutate('start_stage', { stageId: target.id }, () => assertStageStart(r, target.id));
        mutate('reopen_stage', { stageId: target.id }, () => assertStageReopen(r, target.id));
        mutate('refresh_stage', { stageId: target.id }, () => assertStageRefresh(r, target.id));
        mutate('report_stage', { stageId: target.id }, () => assertStageReport(r, target.id));
        mutate('advance_stage', { stageId: target.id }, () => this.assertStageExit(r, assertStageAdvance(r, target.id)));
        for (const cp of r.checkpoints.filter(cp => cp.stageId === target.id && ['pending', 'deferred'].includes(cp.decision)).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)) {
          // reportId/reportVersion are intentionally not guessed as submitted form choices.
          mutate('checkpoint_decide', { checkpointId: cp.id }, () => assertCheckpointPending(r, cp.id));
        }
      } else {
        facts.acceptedCurrent = !taskCurrent(target);
        facts.acceptanceReason = current.get(target.id);
        const hostChecks = ['execution_directory_and_git', 'cross_project_writer_lock', 'native_route'];
        if (runFacts.nativeAvailable !== true && runFacts.nativeAvailable !== false) hostChecks.unshift('native_availability_unconfirmed');
        actions.push(candidate('run', 'dispatch', type, target.id, { taskId: target.id }, () => {
          actorScope.assertDispatchWorkspace?.(target);
          assertTaskReady(r, target);
        }, hostChecks));
        mutate('acknowledge_task', { taskId: target.id }, () => assertTaskAcknowledgement(r, target.id));
        mutate('submit_task', { taskId: target.id }, () => assertTaskSubmission(r, target.id));
        mutate('review_task', { taskId: target.id }, () => assertTaskReview(r, target.id));
        for (const attempt of taskAttempts(r, target).filter(activeAttempt).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)) {
          actions.push(candidate('run', 'cancel', type, target.id, { attemptId: attempt.id }, () => {}, ['native_stop_delivery_and_release']));
          actions.push(candidate('run', 'reconcile', type, target.id, { attemptId: attempt.id }, () => {}, ['native_execution_observation']));
        }
      }
      return { targetType: type, targetId: target.id, storyId: type === 'story' ? target.id : target.storyId ?? null,
        title: target.title, status: target.status, version: type === 'stage' ? target.contentVersion : target.version,
        needsReassessment: Boolean(target.needsReassessment), ...(type === 'stage' ? { contentVersion: target.contentVersion,
          evidenceVersion: target.evidenceVersion, iteration: target.iteration } : {}), facts, actions };
    });
    const { offset = 0, limit = 50 } = query;
    const page = items.slice(offset, offset + limit);
    return { view: 'readiness', schemaVersion: 1, requirementId: r.id, requirementRevision: r.revision,
      generatedAt: now(), audience: { kind: actor.kind, sessionId: actor.sessionId,
        isLeader: r.leaderSessionId === actor.sessionId, boundTaskId: binding?.taskId ?? null },
      items: page, total: items.length, offset, limit, hasMore: offset + page.length < items.length,
      nextOffset: offset + page.length < items.length ? offset + page.length : null };
  }

  relations(r, { offset = 0, limit = 50, kind, fromType, toType } = {}) {
    const all = (r.relations ?? []).filter(relation => (!kind || relation.kind === kind)
      && (!fromType || relation.fromType === fromType) && (!toType || relation.toType === toType));
    const page = all.slice(offset, offset + limit).map(relation => {
      const from = entity(r, relation.fromType, relation.fromId);
      const to = entity(r, relation.toType, relation.toId);
      return { ...relation, from: { type: relation.fromType, id: relation.fromId, title: from?.title ?? null },
        to: { type: relation.toType, id: relation.toId, title: to?.title ?? to?.text ?? null } };
    });
    return { relations: page, total: all.length, offset, limit, hasMore: offset + page.length < all.length,
      nextOffset: offset + page.length < all.length ? offset + page.length : null };
  }

  trace(r, { offset = 0, limit = 50 } = {}) {
    const rows = [];
    const collect = (scope, target, storyId, taskId) => {
      const currentVersion = stableVersion(scope, target);
      const cancelled = target.status === 'cancelled';
      const verifications = verificationsFor(r, scope, target);
      const criteria = activeCriteria(r, scope, target.id);
      if (criteria.length > 0) {
        for (const criterion of criteria) {
          const exact = latestCriterionVerification(r, scope, target, criterion);
          const latest = exact ?? latestCriterionVerification(r, scope, target, criterion, false);
          rows.push({ scope, targetId: target.id, storyId, taskId, targetStatus: target.status ?? null,
            criterionId: criterion.id, criterionRevision: criterion.revision,
            check: criterion.text.slice(0, 512), checkTruncated: criterion.text.length > 512,
            result: latest?.result ?? 'missing', basis: latest?.basis ?? null, verificationId: latest?.id ?? null,
            verifiedVersion: latest?.targetVersion ?? null, currentVersion,
            coveredBy: activeRelations(r, { kind: 'implements', toType: 'criterion', toId: criterion.id }).flatMap(relation => {
              const source = entity(r, relation.fromType, relation.fromId);
              return source && source.status !== 'cancelled' ? [{ type: relation.fromType, id: source.id, title: source.title ?? null, status: source.status ?? null }] : [];
            }),
            current: Boolean(exact) && !cancelled && exact.targetVersion === currentVersion && !target.needsReassessment });
        }
        return;
      }
      for (const check of [...new Set([...target.acceptance, ...target.qualityChecks])]) {
        const latest = latestVerifications(r, v => v.targetType === scope && v.targetId === target.id && v.check === check)[0];
        rows.push({ scope, targetId: target.id, storyId, taskId, targetStatus: target.status ?? null, check: check.slice(0, 512), checkTruncated: check.length > 512,
          result: latest?.result ?? 'missing', basis: latest?.basis ?? null, verificationId: latest?.id ?? null,
          verifiedVersion: latest?.targetVersion ?? null, currentVersion,
          current: Boolean(latest) && !cancelled && latest.targetVersion === currentVersion && !target.needsReassessment });
      }
    };
    collect('requirement', r, null, null);
    for (const story of r.stories) collect('story', story, story.id, null);
    for (const task of r.tasks) collect('task', task, task.storyId ?? null, task.id);
    const summary = { total: rows.length, currentPassedChecks: 0, currentOther: 0, stale: 0, missing: 0, cancelled: 0 };
    for (const row of rows) {
      if (row.targetStatus === 'cancelled') summary.cancelled++;
      else if (row.current && row.result === 'passed') summary.currentPassedChecks++;
      else if (row.current) summary.currentOther++;
      else if (row.result === 'missing') summary.missing++;
      else summary.stale++;
    }
    const page = rows.slice(offset, offset + limit);
    return { rows: page, summary, total: rows.length, offset, limit,
      hasMore: offset + limit < rows.length, nextOffset: offset + limit < rows.length ? offset + limit : null };
  }

  context(r, taskId, storyId) {
    const task = taskId ? entity(r, 'task', taskId) : null;
    const story = task?.storyId ? entity(r, 'story', task.storyId) : storyId ? entity(r, 'story', storyId) : null;
    if (storyId && task) ensure(story?.id === storyId, 'INVALID_INPUT', 'Task and Story context do not match.');
    const storyDirectory = r.stories.map(s => ({ id: s.id, title: s.title, goal: s.goal, scope: s.scope,
      nonGoals: s.nonGoals, acceptance: s.acceptance, qualityChecks: s.qualityChecks, version: s.version,
      status: s.status, required: s.required, dependencies: s.dependencies, workspaceId: s.workspaceId,
      needsReassessment: s.needsReassessment }));
    const context = {
      requirement: { id: r.id, title: r.title, goal: r.goal, scope: r.scope, nonGoals: r.nonGoals,
        acceptance: r.acceptance, qualityChecks: r.qualityChecks, version: r.version, revision: r.revision,
        policy: r.policy, delivery: r.delivery, leaderSessionId: r.leaderSessionId },
      shared: r.shared, story, task, stage: task ? stageOf(r, task) : null,
      storyDirectory, adjacentStories: storyDirectory.filter(s => s.id !== story?.id),
      inputVersion: task ? inputVersion(r, task) : { requirementVersion: r.version, sharedVersion: r.shared.version, storyVersion: story?.version ?? null },
      workspace: story?.workspaceId ? entity(r, 'workspace', story.workspaceId) : null,
      allowedScope: task?.scope ?? story?.scope ?? r.scope, nonGoals: task?.nonGoals ?? story?.nonGoals ?? r.nonGoals,
      skills: task?.skills ?? [],
      queryReference: { view: 'context', requirementId: r.id, ...(task ? { taskId: task.id } : story ? { storyId: story.id } : {}) },
    };
    ensure(Buffer.byteLength(JSON.stringify(context)) <= LIMITS.contextBytes, 'INPUT_TOO_LARGE', 'Dispatch context exceeds 1 MiB; simplify boundaries instead of silently omitting Stories.');
    return structuredClone(context);
  }

  authorize(request, actor, r) {
    const { action, data } = request;
    if (INTERNAL_ACTIONS.includes(action)) {
      ensure(actor.kind === 'runtime', 'FORBIDDEN', 'Internal actions require the trusted runtime.');
      if (['_attempt_status', '_settle_attempt', '_link_delegation'].includes(action)) {
        const attempt = entity(r, 'attempt', data.attemptId);
        ensure(attempt.parentSessionId === actor.sessionId, 'FORBIDDEN', 'Runtime identity does not own this attempt.');
      } else if (action !== '_purge_archive') ensure(r?.leaderSessionId === actor.sessionId, 'NOT_LEADER', 'Only the current leader can initiate this host operation.');
      return;
    }
    admission('readiness.runtime_not_actor', actor.kind !== 'runtime', 'FORBIDDEN', 'Runtime facts cannot masquerade as user or leader planning.');
    if (['set_archived', 'set_paused', 'cancel_requirement'].includes(action) && actor.kind === 'user' && actor.commandId) return;
    if (USER_ACTIONS.includes(action)) {
      admission('readiness.user_command_required', actor.kind === 'user' && actor.commandId, 'USER_ONLY', 'This decision requires a trusted user command.');
      return; // The host verifies this real user's canonical project, including explicit recovery takeover.
    }
    if (!r || actor.sessionId === r.leaderSessionId) return;
    if (actor.kind === 'agent' && childActions.includes(action)) {
      const taskId = action === 'record_verification' && data.targetType === 'task' ? data.targetId : data.taskId;
      if (taskId) {
        const task = entity(r, 'task', taskId);
        const latest = r.attempts.find(a => a.id === task.attemptIds.at(-1));
        if (latest?.childSessionId === actor.sessionId && currentTaskInput(r, task, latest.inputVersion)) {
          if (action === 'register_artifact') admission('readiness.child_artifact_stage', data.stageId === task.stageId, 'FORBIDDEN', 'Child artifact must belong to its bound task activity.');
          if (action === 'record_issue') admission('readiness.child_issue_scope', (!data.stageId || data.stageId === task.stageId) && (!data.storyId || data.storyId === task.storyId), 'FORBIDDEN', 'Child issue cannot target another responsibility.');
          return;
        }
      }
    }
    admission('readiness.not_leader', false, 'NOT_LEADER', 'This session is neither the effective leader nor the bound task executor.', { leaderSessionId: r.leaderSessionId });
  }

  acceptRun(request, actor, { managedCancel = false } = {}) {
    validateActor(actor);
    validateRunRequest(request);
    ensure(['cancel', 'reconcile'].includes(request.action), 'UNKNOWN_ACTION', 'Only stop and observation intents use this acceptance path.');
    let accepted = false;
    const receipt = this.store.transact(request, actor, r => {
      assertRunLeader(r, actor);
    }, r => {
      const attempt = request.data.attemptId ? entity(r, 'attempt', request.data.attemptId) : null;
      accepted = true;
      if (request.action === 'cancel') {
        if (activeAttempt(attempt)) {
          assertCancellationAuthority(attempt, actor, managedCancel);
          this._attempt_status(r, { attemptId: attempt.id, status: 'cancelling',
            reason: '停止意图已保存；尚未证明原生请求送达或执行结束。' });
        }
        return { ...outcome(r, attempt, 'attempt'), intentAccepted: true };
      }
      return { ...outcome(r), intentAccepted: true, attemptIds: r.attempts.filter(candidate => activeAttempt(candidate)
        && (!attempt || candidate.id === attempt.id)).map(candidate => candidate.id) };
    });
    return { receipt, accepted };
  }

  replay(request, actor) {
    validateActor(actor);
    validateExecute(request);
    return this.store.transact(request, actor, r => this.authorize(request, actor, r), null, { probeOnly: true });
  }

  execute(request, actor, hostFacts) {
    validateActor(actor);
    validateExecute(request);
    return this.store.transact(request, actor, r => this.authorize(request, actor, r), r => {
      assertMutableRequirement(r, request.action, request.data);
      if (hostActions.includes(request.action)) {
        ensure(hostFacts, 'HOST_OPERATION_REQUIRED', 'This action requires trusted host/Git facts.', { action: request.action });
        let action, data;
        if (['bind_workspace', 'provision_workspace'].includes(request.action)) {
          action = '_bind_workspace';
          data = { storyId: request.data.storyId, workspace: hostFacts.workspace };
        } else if (request.action === 'queue_integration') {
          action = '_queue_integration';
          const facts = hostFacts.queue ?? {};
          data = { ...request.data, targetCommit: facts.targetCommit, targetTree: facts.targetTree, verifiedAt: facts.verifiedAt };
        } else {
          action = '_record_integration';
          const facts = hostFacts.integration ?? {};
          data = { ...request.data, targetCommit: facts.targetCommit, targetTree: facts.targetTree, verifiedAt: facts.verifiedAt };
        }
        validateExecute({ ...request, action, data });
        return this[action](r, data, actor, request);
      }
      return this[request.action](r, request.data, actor, request);
    }, { projectBinding: hostFacts?.projectBinding });
  }

  create_requirement(_r, data, actor) {
    ensure(!data.acceptanceIds?.length && !data.qualityCheckIds?.length, 'INVALID_INPUT', 'Criterion ids are only accepted on updates.');
    const template = normalizeTemplate(data.template);
    const keys = new Set(template.stages.map(s => s.stageKey));
    for (const key of data.policy.checkpoints) ensure(keys.has(key), 'INVALID_INPUT', 'Unknown checkpoint stage key.', { stageKey: key });
    ensure(data.policy.mode === 'selected_stages' ? data.policy.checkpoints.length > 0 : data.policy.checkpoints.length === 0, 'INVALID_INPUT', 'Only selected_stages takes an explicit nonempty checkpoint list.');
    const { initialStories = [], ...requirementData } = data;
    const storyKeys = new Set();
    for (const draft of initialStories) {
      ensure(!storyKeys.has(draft.clientKey), 'INVALID_INPUT', 'Initial Story client keys must be unique.', { clientKey: draft.clientKey });
      storyKeys.add(draft.clientKey);
    }
    for (const draft of initialStories) for (const dependency of draft.dependsOnKeys ?? []) {
      ensure(storyKeys.has(dependency), 'INVALID_INPUT', 'Initial Story depends on an unknown draft key.', { clientKey: draft.clientKey, dependency });
      ensure(dependency !== draft.clientKey, 'CYCLE', 'An initial Story cannot depend on itself.', { clientKey: draft.clientKey });
    }
    const r = { ...structuredClone(requirementData), id: id('requirement'), revision: 0, version: 1, status: 'active', pauseReason: null,
      leaderSessionId: actor.sessionId, template, shared: { version: 1, content: data.shared ?? '' },
      createdAt: now(), updatedAt: now(), changes: [] };
    for (const key of Object.values(collections)) r[key] = [];
    r.relations = [];
    r.archive = { archivedAt: null, archivedBy: null, reason: null, purgedAt: null };
    syncOwner(r, 'requirement', r, { acceptance: data.acceptanceIds, quality: data.qualityCheckIds });
    delete r.acceptanceIds; delete r.qualityCheckIds;
    createStages(r, null);
    const byKey = new Map();
    for (const draft of initialStories) {
      const story = { ...structuredClone(draft), id: id('story'), version: 1, status: 'planned',
        ownedPaths: normalizeScopeList(draft.ownedPaths, '$.ownedPaths'),
        forbiddenPaths: normalizeScopeList(draft.forbiddenPaths, '$.forbiddenPaths'),
        required: draft.required ?? true, dependencies: [], workspaceId: null, needsReassessment: false, createdAt: now() };
      delete story.clientKey; delete story.dependsOnKeys;
      r.stories.push(story);
      syncOwner(r, 'story', story, { acceptance: draft.acceptanceIds, quality: draft.qualityCheckIds });
      delete story.acceptanceIds; delete story.qualityCheckIds;
      createStages(r, story.id);
      byKey.set(draft.clientKey, story);
    }
    for (const draft of initialStories) for (const dependency of draft.dependsOnKeys ?? []) {
      this.add_dependency(r, { kind: 'story', fromId: byKey.get(draft.clientKey).id, toId: byKey.get(dependency).id });
    }
    for (const stage of finalStages(r, null)) touchContent(stage);
    return outcome(r);
  }

  update_requirement(r, data) {
    ensure([...baselineFields, 'shared'].some(key => Object.hasOwn(data, key)), 'INVALID_INPUT', 'A baseline change is required.');
    const previous = { version: r.version, shared: structuredClone(r.shared) };
    for (const key of baselineFields) previous[key] = structuredClone(r[key]);
    assignFields(r, data, baselineFields);
    if (Object.hasOwn(data, 'acceptance') || Object.hasOwn(data, 'qualityChecks')) syncOwner(r, 'requirement', r, criterionIdsFor(data));
    if (Object.hasOwn(data, 'shared')) r.shared = { version: r.shared.version + 1, content: data.shared };
    r.version++;
    if (r.status === 'delivered') r.status = 'active';
    const beforeStory = new Map(r.stories.map(story => [story.id, { status: story.status, reassessment: story.needsReassessment }]));
    const beforeStage = new Map(r.stages.map(stage => [stage.id, stage.contentVersion]));
    invalidateStages(r, r.stages.filter(s => s.storyId === null && !terminalStage(s)));
    const candidates = invalidatableStories(r);
    const exemptions = structuredClone(data.unaffected ?? []);
    const exempt = new Set();
    for (const item of exemptions) {
      const story = entity(r, 'story', item.storyId);
      ensure(candidates.some(candidate => candidate.id === story.id), 'INVALID_INPUT', 'Only a Story with current progress can be exempted from a requirement baseline change.', { storyId: story.id });
      ensure(!exempt.has(story.id), 'INVALID_INPUT', 'A Story can be exempted only once.', { storyId: story.id });
      exempt.add(story.id);
    }
    const invalidated = candidates.filter(story => !exempt.has(story.id)).map(story => story.id);
    invalidateStories(r, invalidated);
    const touched = new Set();
    for (const story of r.stories) {
      const before = beforeStory.get(story.id);
      const stageChanged = r.stages.some(stage => stage.storyId === story.id && stage.contentVersion !== beforeStage.get(stage.id));
      if (stageChanged || story.status !== before.status || story.needsReassessment !== before.reassessment) touched.add(story.id);
    }
    for (const storyId of exempt) ensure(!touched.has(storyId), 'INVALID_INPUT', 'A Story touched through task or dependency closure cannot be exempted.', { storyId });
    const impactStoryIds = r.stories.filter(story => touched.has(story.id)).map(story => story.id);
    r.changes.push({ id: id('change'), action: 'update_requirement', reason: data.reason, impactStoryIds, unaffected: exemptions, previous, createdAt: now() });
    return outcome(r);
  }

  add_story(r, data) {
    ensure(!data.acceptanceIds?.length && !data.qualityCheckIds?.length, 'INVALID_INPUT', 'Criterion ids are only accepted on updates.');
    const story = { ...structuredClone(data), id: id('story'), version: 1, status: 'planned', required: data.required ?? true,
      ownedPaths: normalizeScopeList(data.ownedPaths, '$.data.ownedPaths'),
      forbiddenPaths: normalizeScopeList(data.forbiddenPaths, '$.data.forbiddenPaths'),
      dependencies: [], workspaceId: null, needsReassessment: false, createdAt: now() };
    r.stories.push(story);
    syncOwner(r, 'story', story, { acceptance: data.acceptanceIds, quality: data.qualityCheckIds });
    delete story.acceptanceIds; delete story.qualityCheckIds;
    createStages(r, story.id);
    for (const s of finalStages(r, null)) touchContent(s);
    return outcome(r, story, 'story');
  }

  update_story(r, data) {
    const story = entity(r, 'story', data.storyId);
    ensure(story.status !== 'cancelled', 'STAGE_BLOCKED', 'Cancelled Story cannot be changed.');
    ensure([...baselineFields, 'required'].some(key => Object.hasOwn(data, key)), 'INVALID_INPUT', 'A Story change is required.');
    assignFields(story, data, [...baselineFields, 'required']);
    if (Object.hasOwn(data, 'ownedPaths')) story.ownedPaths = normalizeScopeList(data.ownedPaths, '$.data.ownedPaths');
    if (Object.hasOwn(data, 'forbiddenPaths')) story.forbiddenPaths = normalizeScopeList(data.forbiddenPaths, '$.data.forbiddenPaths');
    if (Object.hasOwn(data, 'acceptance') || Object.hasOwn(data, 'qualityChecks')) syncOwner(r, 'story', story, criterionIdsFor(data));
    story.version++;
    const impactStoryIds = invalidateStories(r, [story.id, ...(data.impactStoryIds ?? [])]);
    r.changes.push({ id: id('change'), action: 'update_story', reason: data.reason, impactStoryIds, createdAt: now() });
    return outcome(r, story, 'story');
  }

  add_dependency(r, data) {
    const { kind, fromId, toId, stageKey } = data;
    ensure(fromId !== toId, 'CYCLE', 'An object cannot depend on itself.', { id: fromId });
    if (kind === 'story') {
      const from = entity(r, 'story', fromId);
      entity(r, 'story', toId);
      if (stageKey) ensure(r.template.stages.some(s => s.stageKey === stageKey && s.scope === 'story'), 'INVALID_INPUT', 'Story milestone must name a Story activity.', { stageKey });
      ensure(!activeRelations(r, { kind: 'depends_on', fromType: 'story', fromId, toType: 'story', toId })
        .some(relation => (relation.condition?.stageKey ?? null) === (stageKey ?? null)), 'INVALID_INPUT', 'Dependency already exists.');
      r.relations.push(relationRecord({ kind: 'depends_on', fromType: 'story', fromId, toType: 'story', toId,
        condition: stageKey ? { stageKey } : null, reason: 'Story dependency' }));
      from.dependencies.push({ storyId: toId, ...(stageKey ? { stageKey } : {}) });
      assertAcyclic(r.stories, key => storyDependencies(r, entity(r, 'story', key)).map(d => d.storyId), fromId);
      for (const task of r.tasks) assertTaskGraph(r, task);
      from.version++;
      invalidateStories(r, [fromId]);
      return outcome(r, from, 'story');
    }
    ensure(!stageKey, 'INVALID_INPUT', 'Task dependency cannot name a Story milestone.');
    const from = entity(r, 'task', fromId);
    entity(r, 'task', toId);
    editableStage(stageOf(r, from));
    noActiveAttempt(r, from);
    ensure(!activeRelations(r, { kind: 'depends_on', fromType: 'task', fromId, toType: 'task', toId }).length,
      'INVALID_INPUT', 'Dependency already exists.');
    r.relations.push(relationRecord({ kind: 'depends_on', fromType: 'task', fromId, toType: 'task', toId, reason: 'Task dependency' }));
    from.dependencies.push(toId);
    assertTaskGraph(r, from);
    this.resetTask(r, from);
    touchContent(stageOf(r, from));
    return outcome(r, from, 'task');
  }

  add_relation(r, data) {
    const from = entity(r, data.fromType, data.fromId);
    const to = entity(r, data.toType, data.toId);
    ensure(data.kind !== 'depends_on', 'INVALID_INPUT', 'Use add_dependency for depends_on.');
    if (data.kind === 'implements') {
      ensure(['story', 'task'].includes(data.fromType) && data.toType === 'criterion', 'INVALID_INPUT',
        'Coverage implements relations go from a Story or Task to a criterion.');
      ensure(to.status === 'active' && to.ownerType === 'requirement', 'INVALID_INPUT', 'Coverage criterion must be active on the requirement.');
      ensure(from.status !== 'cancelled', 'STAGE_BLOCKED', 'Cancelled source cannot cover a criterion.');
    }
    if (data.kind === 'contract_with') {
      ensure(['story', 'task'].includes(data.fromType) && ['story', 'task'].includes(data.toType), 'INVALID_INPUT',
        'contract_with links two Story/Task objects.');
    }
    ensure(data.fromId !== data.toId, 'INVALID_INPUT', 'A relation cannot point to itself.');
    ensure(!activeRelations(r, { kind: data.kind, fromType: data.fromType, fromId: data.fromId, toType: data.toType, toId: data.toId }).length,
      'INVALID_INPUT', 'Relation already exists.');
    const relation = relationRecord(data);
    r.relations.push(relation);
    return outcome(r, relation, 'relation');
  }

  remove_relation(r, data) {
    const relation = entity(r, 'relation', data.relationId);
    ensure(relation.kind !== 'depends_on', 'INVALID_INPUT', 'Structural depends_on relations are changed through Story/Task dependencies.');
    ensure(relation.status === 'active', 'INVALID_INPUT', 'Relation is already removed.');
    relation.status = 'removed'; relation.revision++; relation.updatedAt = now(); relation.removedReason = 'Task dependency removed'; relation.removedReason = data.reason;
    return outcome(r, relation, 'relation');
  }

  add_task(r, data) {
    ensure(!data.acceptanceIds?.length && !data.qualityCheckIds?.length, 'INVALID_INPUT', 'Criterion ids are only accepted on updates.');
    const s = entity(r, 'stage', data.stageId);
    editableStage(s);
    if (data.storyId) ensure(data.storyId === s.storyId, 'INVALID_INPUT', 'Task Story does not match its activity.');
    const task = { ...structuredClone(data), id: id('task'), storyId: s.storyId, version: 1, status: 'planned',
      ownedPaths: normalizeScopeList(data.ownedPaths, '$.data.ownedPaths'),
      forbiddenPaths: normalizeScopeList(data.forbiddenPaths, '$.data.forbiddenPaths'),
      readOnly: data.readOnly ?? ['domain_analyst', 'architect', 'critic'].includes(data.role),
      ...(data.role ? { role: data.role } : {}),
      skills: data.skills ?? [], dependencies: data.dependencies ?? [],
      needsReassessment: false, attemptIds: [], artifactIds: [], review: null, submittedInputVersion: null, createdAt: now() };
    ensure(new Set(task.dependencies).size === task.dependencies.length, 'INVALID_INPUT', 'Task dependencies must be unique.');
    for (const key of task.dependencies) entity(r, 'task', key);
    r.tasks.push(task);
    for (const key of task.dependencies) r.relations.push(relationRecord({ kind: 'depends_on', fromType: 'task', fromId: task.id, toType: 'task', toId: key, reason: 'Task dependency' }));
    syncOwner(r, 'task', task, { acceptance: data.acceptanceIds, quality: data.qualityCheckIds });
    delete task.acceptanceIds; delete task.qualityCheckIds;
    assertTaskGraph(r, task);
    touchContent(s);
    return outcome(r, task, 'task');
  }

  resetTask(r, task) {
    task.version++;
    task.status = 'planned';
    task.needsReassessment = false;
    task.review = null;
    task.submittedInputVersion = null;
    invalidateTaskDependents(r, [task.id]);
  }

  update_task(r, data) {
    const task = entity(r, 'task', data.taskId);
    editableStage(stageOf(r, task));
    noActiveAttempt(r, task);
    ensure(task.status !== 'cancelled', 'STAGE_BLOCKED', 'Cancelled task cannot be silently revived.');
    const changed = [...taskFields, 'dependencies', 'acceptanceIds', 'qualityCheckIds'].some(key => Object.hasOwn(data, key));
    ensure(changed || (typeof data.reason === 'string' && data.reason.trim()), 'INVALID_INPUT', 'A task change or a reason is required.');
    if (!changed) return outcome(r, task, 'task');
    assignFields(task, data, taskFields);
    if (Object.hasOwn(data, 'ownedPaths')) task.ownedPaths = normalizeScopeList(data.ownedPaths, '$.data.ownedPaths');
    if (Object.hasOwn(data, 'forbiddenPaths')) task.forbiddenPaths = normalizeScopeList(data.forbiddenPaths, '$.data.forbiddenPaths');
    if (Object.hasOwn(data, 'acceptance') || Object.hasOwn(data, 'qualityChecks')) syncOwner(r, 'task', task, criterionIdsFor(data));
    if (data.dependencies) {
      ensure(new Set(data.dependencies).size === data.dependencies.length, 'INVALID_INPUT', 'Task dependencies must be unique.');
      const desired = new Set(data.dependencies);
      const existing = new Map(activeRelations(r, { kind: 'depends_on', fromType: 'task', fromId: task.id })
        .map(relation => [relation.toId, relation]));
      for (const key of desired) {
        entity(r, 'task', key);
        if (existing.has(key)) continue;
        r.relations.push(relationRecord({ kind: 'depends_on', fromType: 'task', fromId: task.id, toType: 'task', toId: key, reason: 'Task dependency' }));
      }
      for (const [key, relation] of existing) {
        if (desired.has(key)) continue;
        relation.status = 'removed'; relation.revision++; relation.updatedAt = now(); relation.removedReason = 'Task dependency removed';
      }
      task.dependencies = [...data.dependencies];
      assertTaskGraph(r, task);
    }
    this.resetTask(r, task);
    touchContent(stageOf(r, task));
    return outcome(r, task, 'task');
  }

  acknowledge_task(r, data) {
    const task = assertTaskAcknowledgement(r, data.taskId);
    this.resetTask(r, task);
    task.reassessmentReason = data.reason;
    touchContent(stageOf(r, task));
    return outcome(r, task, 'task');
  }

  scaffold_audit(r, data) {
    const s = entity(r, 'stage', data.stageId);
    editableStage(s);
    const existingAudit = r.tasks.filter(t => t.stageId === s.id && t.status !== 'cancelled' && t.auditTrack === true);
    ensure(existingAudit.length === 0, 'INVALID_INPUT', 'Audit tracks are already scaffolded in this activity.', { stageId: s.id, taskIds: existingAudit.map(t => t.id) });
    const story = s.storyId ? entity(r, 'story', s.storyId) : null;
    const defaultTracks = [
      {
        title: '代码拓扑与核心入口摸底',
        focus: '梳理模块职责、入口接缝与依赖拓扑，输出不超过 15 行的结构地图并标注真实 path:line。',
        targetPaths: story?.ownedPaths?.length ? story.ownedPaths : ['src/**', 'index.js', 'package.json'],
      },
      {
        title: '高风险文件与边界冲突盘点',
        focus: '定位耦合最紧或易越界的 3 个高风险文件，识别并发写冲突面与必须纳入 forbiddenPaths 的共享契约，每项结论必须附带 1-based path:line。',
        targetPaths: story?.ownedPaths?.length ? story.ownedPaths : ['src/**', 'scripts/**'],
      },
      {
        title: '可执行验证命令与测试覆盖核查',
        focus: '实盘核查仓库真实可用的静态检查、单测与门禁命令，列出建议写入 verifyCommands 与 ownedPaths 的精确拆分建议；未实测项必须标注 not measured。',
        targetPaths: ['package.json', 'scripts/**', 'test/**'],
      },
    ];
    const tracks = data.tracks ?? defaultTracks;
    const assignee = data.assignee ?? 'audit-swarm';
    const created = [];
    for (const [idx, spec] of tracks.entries()) {
      const targetPaths = normalizeScopeList(spec.targetPaths, `$.data.tracks[${idx}].targetPaths`);
      const res = this.add_task(r, {
        stageId: s.id,
        ...(s.storyId ? { storyId: s.storyId } : {}),
        title: spec.title,
        goal: spec.focus,
        scope: targetPaths.length ? `只读摸底范围：${targetPaths.join(', ')}` : '只读摸底当前工作区',
        nonGoals: ['严禁修改任何工作区文件（readOnly=true）', '严禁无 path:line 出处或伪造未测指标'],
        acceptance: [
          '所有关键发现均附带仓库相对路径与 1-based 行号（path:line）',
          '任何未经命令或文件核实的量化指标均显式标注 not measured',
        ],
        qualityChecks: ['输出结构化边界建议（ownedPaths / forbiddenPaths / verifyCommands）'],
        inputs: targetPaths.length ? targetPaths.join(', ') : (story ? story.scope : r.scope),
        outputs: `${spec.title}核验摘要（含 path:line 与边界建议）`,
        assignee,
        readOnly: true,
        ...(targetPaths.length ? { ownedPaths: targetPaths } : {}),
      });
      res.entity.auditTrack = true;
      created.push(res.entity);
    }
    return { ...outcome(r, s, 'stage'), tasks: created };
  }

  start_stage(r, data) {
    const s = assertStageStart(r, data.stageId);
    s.status = 'active';
    if (s.storyId) entity(r, 'story', s.storyId).status = 'active';
    return outcome(r, s, 'stage');
  }

  reopen_stage(r, data) {
    const s = assertStageReopen(r, data.stageId);
    const affected = new Set([s.id]);
    let changed;
    do {
      changed = false;
      for (const candidate of r.stages) {
        if (affected.has(candidate.id)) continue;
        const dependencies = candidate.storyId ? storyDependencies(r, entity(r, 'story', candidate.storyId)) : [];
        const milestoneChanged = dependencies.some(dependency => r.stages.some(source => affected.has(source.id)
          && source.storyId === dependency.storyId && (!dependency.stageKey || source.stageKey === dependency.stageKey)));
        const taskInputChanged = r.tasks.some(task => task.stageId === candidate.id && task.status !== 'cancelled'
          && taskDependencies(r, task).some(key => affected.has(entity(r, 'task', key).stageId)));
        if (milestoneChanged || taskInputChanged || prerequisiteStages(r, candidate).some(previous => affected.has(previous.id))) {
          affected.add(candidate.id); changed = true;
        }
      }
    } while (changed);
    invalidateStages(r, r.stages.filter(other => affected.has(other.id)));
    s.status = 'active';
    s.iteration++;
    s.needsReassessment = false;
    s.skipRequested = false;
    s.completionBasis = null;
    s.reopenReason = data.reason;
    if (r.status === 'delivered') r.status = 'active';
    return outcome(r, s, 'stage');
  }

  skip_stage(r, data) {
    requireActive(r);
    const s = entity(r, 'stage', data.stageId);
    editableStage(s);
    ensure(s.optional, 'STAGE_BLOCKED', 'A required activity cannot be skipped.', { stageId: s.id });
    assertStagePrerequisites(r, s);
    const tasks = r.tasks.filter(t => t.stageId === s.id);
    for (const task of tasks) noActiveAttempt(r, task);
    ensure(tasks.every(t => t.status === 'cancelled'), 'STAGE_BLOCKED', 'An activity with required tasks cannot be declared N/A.', { taskIds: tasks.filter(t => t.status !== 'cancelled').map(t => t.id) });
    assertIssues(r, { stage: s });
    s.skipRequested = true;
    s.skipReason = data.reason;
    s.status = 'active';
    s.evidenceVersion++;
    this.saveReport(r, s, { summary: data.reason, results: `Not applicable: ${data.reason}`, artifactIds: [],
      verificationIds: [], risks: [], nextSteps: 'Continue according to the selected acceptance policy.',
      notApplicable: { reason: data.reason, artifacts: s.requiredArtifacts, checks: s.checks } });
    return this.advance_stage(r, { stageId: s.id });
  }

  register_artifact(r, data, actor) {
    const s = entity(r, 'stage', data.stageId);
    editableStage(s, true);
    const task = data.taskId ? entity(r, 'task', data.taskId) : null;
    if (task) ensure(task.stageId === s.id && task.status !== 'cancelled' && !task.needsReassessment, 'STAGE_BLOCKED', 'Artifact task is cancelled, stale or belongs to another activity.');
    const previous = data.supersedes ? entity(r, 'artifact', data.supersedes) : null;
    if (previous) ensure(previous.stageId === s.id && previous.taskId === data.taskId
      && (currentArtifact(r, previous) || previous.iteration === s.iteration - 1)
      && !r.artifacts.some(item => item.supersedes === previous.id && item.applicable !== false),
      'INVALID_INPUT', 'Superseded artifact must be the unsuperseded head of the previous or current iteration of the same owner.');
    const designKind = ['design', 'design-render'].includes(data.kind);
    const designFields = data.designFormat || data.designSource || data.designRenderOf;
    if (designFields || data.kind === 'design-render') {
      ensure(designKind, 'INVALID_INPUT', 'Design metadata is only for design or design-render artifacts.');
      ensure(data.designFormat, 'INVALID_INPUT', 'A design artifact needs a format.');
      if (data.kind === 'design') {
        ensure(!data.designRenderOf, 'INVALID_INPUT', 'A design source cannot name a render source.');
        ensure(data.designSource?.trim() || data.content?.trim(), 'INVALID_INPUT', 'A design source needs source text.');
      } else {
        ensure(!data.designSource, 'INVALID_INPUT', 'A design render cannot carry source text.');
        ensure(data.designRenderOf, 'INVALID_INPUT', 'A design render needs its source artifact.');
        const source = entity(r, 'artifact', data.designRenderOf);
        ensure(source.stageId === s.id && source.taskId === data.taskId && currentArtifact(r, source)
          && source.kind === 'design', 'INVALID_INPUT', 'Design render must reference the current design source of the same owner.');
      }
    }
    const producingAttempt = task ? taskAttempts(r, task).findLast(activeAttempt) : null;
    if (data.visualBrief) assertVisualBriefAnchors(r, data.visualBrief);
    const version = Math.max(0, ...r.artifacts.filter(item => item.stageId === s.id && (item.taskId ?? null) === (data.taskId ?? null))
      .map(item => item.version ?? 0)) + 1;
    const artifact = { ...structuredClone(data), ...(data.visualBrief ? { visualBrief: { ...structuredClone(data.visualBrief), source: 'agent' } } : {}),
      id: id('artifact'), storyId: s.storyId, version,
      taskVersion: task?.version ?? null, attemptOrdinal: task?.attemptIds.length ?? null,
      ...(producingAttempt ? { attemptId: producingAttempt.id } : {}),
      iteration: s.iteration, author: structuredClone(actor), createdAt: now(), applicable: true };
    r.artifacts.push(artifact);
    if (task) {
      task.artifactIds.push(artifact.id);
      if (task.status === 'accepted') {
        task.status = 'submitted'; task.review = null; task.submittedInputVersion = inputVersion(r, task);
        invalidateTaskDependents(r, [task.id]);
      }
    }
    touchContent(s);
    return outcome(r, artifact, 'artifact');
  }

  review_design(r, data, actor) {
    const artifact = entity(r, 'artifact', data.artifactId);
    ensure(['design', 'design-render'].includes(artifact.kind) && currentArtifact(r, artifact), 'INVALID_INPUT', 'Only a current design artifact can be reviewed.');
    const review = { decision: data.decision, notes: data.notes, author: structuredClone(actor), createdAt: now() };
    artifact.designReviews = [...(artifact.designReviews ?? []), review];
    artifact.designReview = review;
    return outcome(r, artifact, 'artifact');
  }

  record_verification(r, data, actor) {
    const verification = appendVerification(r, data, actor);
    const target = entity(r, data.targetType, data.targetId);
    const negative = ['failed', 'not_run'].includes(data.result);
    if (negative && data.targetType === 'task' && target.status === 'accepted') target.needsReassessment = true;
    if (negative) for (const stage of evidenceStages(r, data.targetType, target)) if (terminalStage(stage)) stage.needsReassessment = true;
    const storyId = data.targetType === 'story' ? target.id : ['task', 'stage', 'integration'].includes(data.targetType) ? target.storyId : null;
    if (storyId && (negative || data.targetType !== 'integration')) {
      const story = entity(r, 'story', storyId);
      if (story.status === 'completed') { story.status = 'active'; story.needsReassessment = true; }
    }
    if (r.status === 'delivered') r.status = 'active';
    return outcome(r, verification, 'verification');
  }

  _record_host_verification(r, data, actor) {
    ensure(actor.kind === 'runtime', 'FORBIDDEN', 'Host verification proof can only be recorded by Keystone Host execution.');
    return this.record_verification(r, { ...data, basis: 'host_run' }, actor);
  }

  submit_task(r, data, actor) {
    const task = assertTaskSubmission(r, data.taskId);
    let attempt;
    if (data.attemptId) {
      attempt = entity(r, 'attempt', data.attemptId);
      ensure(attempt.taskId === task.id && task.attemptIds.at(-1) === attempt.id && currentTaskInput(r, task, attempt.inputVersion), 'STALE_EVIDENCE', 'Submission belongs to an obsolete attempt.');
      if (actor.sessionId !== r.leaderSessionId) ensure(attempt.childSessionId === actor.sessionId, 'FORBIDDEN', 'Cannot submit another executor attempt.');
    }
    ensure(data.artifactIds.length > 0, 'MISSING_ARTIFACT', 'Task submission needs an applicable result artifact.');
    for (const key of data.artifactIds) {
      const artifact = entity(r, 'artifact', key);
      ensure(artifact.taskId === task.id && artifact.taskVersion === task.version && currentArtifact(r, artifact), 'MISSING_ARTIFACT', 'Result artifact does not belong to the current task result.', { artifactId: key });
    }
    task.status = 'submitted';
    task.summary = data.summary;
    task.submittedArtifactIds = [...data.artifactIds];
    task.submittedInputVersion = attempt?.inputVersion ?? inputVersion(r, task);
    task.review = null;
    stageOf(r, task).evidenceVersion++;
    return outcome(r, task, 'task');
  }

  reviewCandidates(criteria, text) {
    const normalize = value => String(value ?? '').toLowerCase().replace(/[`\s]+/g, '');
    const grams = value => {
      const source = normalize(value); const out = new Set();
      for (let index = 0; index < source.length - 1; index++) out.add(source.slice(index, index + 2));
      return out;
    };
    const target = normalize(text); const targetGrams = grams(text);
    return criteria.map(criterion => {
      const candidate = normalize(criterion.text);
      let score = 0;
      if (target && candidate === target) score = 1;
      else if (target && (candidate.includes(target) || target.includes(candidate))) score = 0.8;
      else {
        const other = grams(criterion.text); let shared = 0;
        for (const gram of targetGrams) if (other.has(gram)) shared++;
        score = targetGrams.size ? shared / Math.max(targetGrams.size, other.size) : 0;
      }
      return { criterionId: criterion.id, text: criterion.text, score };
    }).sort((left, right) => right.score - left.score).slice(0, 5)
      .map(({ criterionId, text }) => ({ criterionId, text }));
  }

  review_task(r, data, actor) {
    const task = assertTaskReview(r, data.taskId);
    const criteria = activeCriteria(r, 'task', task.id);
    const resolved = data.checks.map(check => {
      ensure(check.criterion || check.criterionId, 'INVALID_INPUT', 'Review check needs criterion text or criterionId.');
      const candidates = check.criterionId ? criteria.filter(item => item.id === check.criterionId)
        : criteria.filter(item => item.text === check.criterion);
      ensure(candidates.length === 1, 'INVALID_INPUT', 'Review check must uniquely name a current task criterion.', { criterion: check.criterion, criterionId: check.criterionId,
        ...(check.criterion ? { candidates: this.reviewCandidates(criteria, check.criterion) } : {}) });
      return { check, criterion: candidates[0] };
    });
    ensure(new Set(resolved.map(item => item.criterion.id)).size === resolved.length, 'INVALID_INPUT', 'Review checks must uniquely name declared criteria.');
    if (data.decision === 'accepted') {
      ensure((task.submittedArtifactIds ?? []).some(key => submittedArtifact(r, task, entity(r, 'artifact', key))), 'MISSING_ARTIFACT', 'Review requires a current submitted task artifact.');
      const latestAttempt = taskAttempts(r, task).at(-1);
      const taskStory = task.storyId ? r.stories.find(st => st.id === task.storyId) : null;
      const taskScopes = effectiveTaskScopes(task, taskStory);
      const hasScopeFence = Boolean(task.readOnly || taskScopes.ownedPaths.length > 0 || taskScopes.forbiddenPaths.length > 0);
      if (hasScopeFence && latestAttempt?.baseline?.head && !latestAttempt.gitSnapshot) {
        ensure(false, 'CHECK_FAILED', 'Scoped execution attempt is missing Git scope inspection evidence.', {
          taskId: task.id, attemptId: latestAttempt.id,
        });
      }
      const violations = latestAttempt?.gitSnapshot?.scopeViolations ?? [];
      ensure(violations.length === 0, 'CHECK_FAILED', 'Task modified files outside ownedPaths or inside forbiddenPaths.', {
        taskId: task.id, attemptId: latestAttempt?.id ?? null, scopeViolations: violations,
      });
      for (const criterion of criteria) {
        const item = resolved.find(entry => entry.criterion.id === criterion.id);
        ensure(passing(item?.check, criterion.kind === 'acceptance'), 'CHECK_FAILED', 'Review does not pass every acceptance/quality criterion.', { taskId: task.id, criterion: criterion.text, criterionId: criterion.id });
      }
      assertIssues(r, { task, stage: stageOf(r, task) });
    }
    for (const { check, criterion } of resolved) appendVerification(r, { targetType: 'task', targetId: task.id, targetVersion: task.version,
      check: criterion.text, criterionId: criterion.id, result: check.result, basis: 'review', evidence: check.evidence, ...(check.reason ? { reason: check.reason } : {}) }, actor);
    task.review = { ...structuredClone(data), author: structuredClone(actor), createdAt: now(), inputVersion: structuredClone(task.submittedInputVersion) };
    task.status = data.decision === 'accepted' ? 'accepted' : 'planned';
    if (data.decision === 'accepted') assertCriteria(r, 'task', task);
    else { task.version++; task.submittedInputVersion = null; touchContent(stageOf(r, task)); invalidateTaskDependents(r, [task.id]); }
    stageOf(r, task).evidenceVersion++;
    const storyPending = data.decision === 'accepted' ? activeCriteria(r, 'story', task.storyId).filter(criterion =>
      !verificationsFor(r, 'story', entity(r, 'story', task.storyId)).some(verification => verification.criterionId === criterion.id && passing(verification, true)))
      .map(criterion => ({ criterionId: criterion.id, text: criterion.text })) : [];
    return { ...outcome(r, task, 'task'), ...(storyPending.length ? { storyCriteriaPending: storyPending } : {}) };
  }

  saveReport(r, s, data) {
    const report = { ...structuredClone(data), id: id('report'), stageId: s.id, storyId: s.storyId,
      version: r.reports.filter(report => report.stageId === s.id).length + 1,
      contentVersion: s.contentVersion, evidenceVersion: s.evidenceVersion, iteration: s.iteration, createdAt: now() };
    r.reports.push(report);
    s.reportId = report.id;
    return report;
  }

  report_stage(r, data) {
    const s = assertStageReport(r, data.stageId);
    const artifactIds = data.artifactIds !== undefined ? data.artifactIds : currentStageArtifacts(r, s);
    ensure(artifactIds.length > 0, 'MISSING_ARTIFACT', 'A stage report needs a discoverable result artifact.');
    for (const key of artifactIds) {
      ensure(reportableArtifact(r, s, entity(r, 'artifact', key)),
        'MISSING_ARTIFACT', 'Report artifact is not a current submitted result of this activity.', { artifactId: key });
    }
    assertRequiredArtifacts(r, s, artifactIds);
    if (data.visualBrief) assertVisualBriefAnchors(r, data.visualBrief);
    const applicable = verificationsForStage(r, s);
    const verificationIds = data.verificationIds !== undefined ? data.verificationIds : applicable.map(v => v.id);
    for (const key of verificationIds) ensure(applicable.some(v => v.id === key), 'STALE_EVIDENCE', 'Report verification is stale or belongs to another activity.', { verificationId: key });
    const visualBrief = resolveReportVisualBrief(r, s, data, artifactIds, verificationIds);
    const report = this.saveReport(r, s, {
      ...data,
      artifactIds,
      verificationIds,
      risks: data.risks ?? [],
      nextSteps: data.nextSteps ?? '',
      visualBrief,
    });
    if (s.status === 'waiting_confirmation') {
      for (const cp of r.checkpoints) {
        if (cp.stageId === s.id && ['pending', 'deferred'].includes(cp.decision)) {
          cp.reportId = report.id;
          cp.reportVersion = report.version;
          cp.updatedAt = now();
        }
      }
    }
    return outcome(r, report, 'report');
  }

  conclude_stage(r, data, actor) {
    const s = assertStageReport(r, data.stageId);
    if (data.artifact) {
      this.register_artifact(r, { ...data.artifact, stageId: s.id }, actor);
    }
    const reportResult = this.report_stage(r, {
      stageId: s.id,
      summary: data.summary,
      results: data.results ?? data.summary,
      risks: data.risks ?? [],
      nextSteps: data.nextSteps ?? '',
      ...(data.visualBrief ? { visualBrief: data.visualBrief } : {}),
    });
    const advanced = this.advance_stage(r, { stageId: s.id });
    return { ...advanced, report: reportResult.entity };
  }

  refresh_stage(r, data) {
    const s = assertStageRefresh(r, data.stageId);
    const previous = stageReport(r, s);
    const artifactIds = currentStageArtifacts(r, s);
    ensure(artifactIds.length > 0, 'MISSING_ARTIFACT', 'A refrozen report needs at least one current result artifact.', { stageId: s.id });
    assertRequiredArtifacts(r, s, artifactIds);
    const verificationIds = verificationsForStage(r, s).map(v => v.id);
    const refreshedVisualBrief = previous?.visualBrief?.source === 'agent'
      ? structuredClone(previous.visualBrief)
      : synthesizeStageVisualBrief(r, s, {
        artifactIds,
        verificationIds,
        summary: previous?.summary ?? '',
        risks: previous?.risks ?? [],
      });
    const report = this.saveReport(r, s, {
      summary: previous?.summary ?? 'Refrozen activity report.',
      results: previous?.results ?? 'Refrozen against the current content and evidence versions without changing results.',
      artifactIds,
      verificationIds,
      risks: previous?.risks ?? [], nextSteps: previous?.nextSteps ?? '',
      visualBrief: refreshedVisualBrief,
      ...(data.reason ? { reason: data.reason } : {}),
    });
    if (previous) report.refreshedFrom = { reportId: previous.id, version: previous.version,
      contentVersion: previous.contentVersion, evidenceVersion: previous.evidenceVersion, iteration: previous.iteration };
    s.needsReassessment = false;
    return outcome(r, report, 'report');
  }

  assertStageExit(r, s) {
    assertStagePrerequisites(r, s);
    assertIssues(r, { stage: s });
    const currentReport = stageReport(r, s);
    admission('readiness.stage_report_stale', freshReport(r, s), 'STALE_REPORT', 'Create a report for the current content and evidence versions before advancing.',
      { stageId: s.id, contentVersion: s.contentVersion, evidenceVersion: s.evidenceVersion,
        reportId: currentReport?.id ?? null, reportContentVersion: currentReport?.contentVersion ?? null,
        reportEvidenceVersion: currentReport?.evidenceVersion ?? null,
        reason: currentReport ? 'The report was created for an older content or evidence version.' : 'No report exists for this activity.' });
    const report = stageReport(r, s);
    if (s.skipRequested) {
      admission('readiness.stage_not_applicable_stale', s.optional && s.skipReason && r.tasks.filter(t => t.stageId === s.id).every(t => t.status === 'cancelled'), 'STAGE_BLOCKED', 'N/A no longer satisfies the optional-activity constraints.');
      return;
    }
    const tasks = r.tasks.filter(t => t.stageId === s.id && t.status !== 'cancelled');
    for (const task of tasks) {
      noActiveAttempt(r, task);
      assertTaskAccepted(r, task);
      admission('readiness.report_task_result_missing', report.artifactIds.some(key => submittedArtifact(r, task, entity(r, 'artifact', key))), 'MISSING_ARTIFACT', 'Report omits a required current submitted task result.', { taskId: task.id });
    }
    assertRequiredArtifacts(r, s, report.artifactIds);
    for (const key of report.artifactIds) admission('readiness.report_artifact_stale', currentArtifact(r, entity(r, 'artifact', key)), 'STALE_REPORT', 'Report references a superseded artifact.', { artifactId: key });
    // Stage checks are contract gates: N/A applies to the whole optional activity via skip_stage, not to a named check.
    assertCriteria(r, 'stage', s, s.checks, []);
    const missingEvidence = [];
    for (const verification of verificationsForStage(r, s)) {
      admission('readiness.stage_verification_not_passed', passing(verification), 'CHECK_FAILED', 'A current failed/unrun verification blocks activity exit.', { verificationId: verification.id, result: verification.result });
      if (!report.verificationIds.includes(verification.id)) missingEvidence.push({ verificationId: verification.id,
        target: verification.targetType, targetId: verification.targetId, check: verification.check });
    }
    admission('readiness.report_verification_missing', missingEvidence.length === 0, 'STALE_REPORT', 'Report omits current applicable verification evidence; add every listed verificationId to report_stage.verificationIds.',
      { stageId: s.id, verificationIds: missingEvidence.map(item => item.verificationId), missing: missingEvidence });
  }

  advance_stage(r, data) {
    const s = assertStageAdvance(r, data.stageId);
    this.assertStageExit(r, s);
    if (needsHuman(r, s)) {
      const report = stageReport(r, s);
      let checkpoint = r.checkpoints.find(cp => cp.stageId === s.id && cp.reportId === report.id && cp.contentVersion === s.contentVersion && cp.evidenceVersion === s.evidenceVersion && ['pending', 'deferred'].includes(cp.decision));
      if (!checkpoint) {
        checkpoint = { id: id('checkpoint'), stageId: s.id, storyId: s.storyId, reportId: report.id, reportVersion: report.version,
          contentVersion: s.contentVersion, evidenceVersion: s.evidenceVersion, decision: 'pending', reason: null,
          source: null, createdAt: now(), decidedAt: null, decisionHistory: [] };
        r.checkpoints.push(checkpoint);
      }
      s.status = 'waiting_confirmation';
      return outcome(r, checkpoint, 'checkpoint');
    }
    s.status = s.skipRequested ? 'skipped' : 'completed';
    s.completionBasis = { kind: 'policy', mode: r.policy.mode, reason: 'The selected policy permits continuation without user approval.' };
    return outcome(r, s, 'stage');
  }

  checkpoint_decide(r, data, actor) {
    const { checkpoint, stage: s } = assertCheckpointPending(r, data.checkpointId);
    ensure(checkpoint.reportId === data.reportId && checkpoint.reportVersion === data.reportVersion && s.reportId === data.reportId && freshReport(r, s)
      && checkpoint.contentVersion === s.contentVersion && checkpoint.evidenceVersion === s.evidenceVersion,
    'STALE_REPORT', 'User decision must name the exact current report and evidence versions.');
    if (data.decision === 'approved') this.assertStageExit(r, s);
    const annotations = Array.isArray(data.annotations) && data.annotations.length > 0 ? structuredClone(data.annotations) : undefined;
    checkpoint.decision = data.decision;
    checkpoint.reason = data.reason;
    if (annotations) checkpoint.annotations = annotations;
    checkpoint.source = { sessionId: actor.sessionId, commandId: actor.commandId };
    checkpoint.decidedAt = now();
    checkpoint.decisionHistory.push({
      decision: data.decision, reason: data.reason,
      ...(annotations ? { annotations } : {}),
      source: checkpoint.source, decidedAt: checkpoint.decidedAt,
    });
    if (data.decision === 'approved') {
      s.status = s.skipRequested ? 'skipped' : 'completed';
      s.completionBasis = { kind: 'user', checkpointId: checkpoint.id, source: checkpoint.source };
    } else if (data.decision === 'changes_requested') {
      assertStoryWorkspaceReady(r, s);
      s.status = 'active';
      s.skipRequested = false;
      touchContent(s);
      for (const task of r.tasks.filter(t => t.stageId === s.id && t.status !== 'cancelled')) task.needsReassessment = true;
    }
    return outcome(r, checkpoint, 'checkpoint');
  }

  record_issue(r, data, actor) {
    let task, stage, story;
    if (data.taskId) { task = entity(r, 'task', data.taskId); stage = stageOf(r, task); }
    if (data.stageId) { const named = entity(r, 'stage', data.stageId); ensure(!stage || stage.id === named.id, 'INVALID_INPUT', 'Issue task and activity do not match.'); stage = named; }
    if (data.storyId) { story = entity(r, 'story', data.storyId); ensure(!stage || stage.storyId === story.id, 'INVALID_INPUT', 'Issue Story and activity do not match.'); }
    const issue = { ...structuredClone(data), ...(task ? { taskId: task.id } : {}), ...(stage ? { stageId: stage.id } : {}),
      ...(story || stage?.storyId ? { storyId: story?.id ?? stage.storyId } : {}),
      id: id('issue'), status: 'open', author: structuredClone(actor), createdAt: now(), resolution: null };
    r.issues.push(issue);
    const stages = stage ? [stage] : story ? stagesForScope(r, story.id) : r.stages;
    for (const s of stages) s.evidenceVersion++;
    if (r.status === 'delivered' && data.severity === 'blocking') r.status = 'active';
    return outcome(r, issue, 'issue');
  }

  resolve_issue(r, data, actor) {
    const issue = entity(r, 'issue', data.issueId);
    ensure(issue.status === 'open', 'INVALID_INPUT', 'Issue is already resolved.');
    issue.status = 'resolved';
    issue.resolution = data.resolution;
    issue.resolvedBy = structuredClone(actor);
    issue.resolvedAt = now();
    if (data.decision) {
      const decision = { id: id('decision'), title: issue.title, reason: data.resolution, decision: data.decision,
        issueId: issue.id, storyIds: issue.storyId ? [issue.storyId] : [], taskIds: issue.taskId ? [issue.taskId] : [],
        author: structuredClone(actor), createdAt: now() };
      r.decisions.push(decision); issue.decisionId = decision.id;
    }
    const stages = issue.stageId ? [entity(r, 'stage', issue.stageId)] : issue.storyId ? stagesForScope(r, issue.storyId) : r.stages;
    for (const s of stages) s.evidenceVersion++;
    return outcome(r, issue, 'issue');
  }

  record_decision(r, data, actor) {
    for (const key of data.storyIds) entity(r, 'story', key);
    for (const key of data.taskIds ?? []) entity(r, 'task', key);
    const decision = { ...structuredClone(data), id: id('decision'), author: structuredClone(actor), createdAt: now() };
    r.decisions.push(decision);
    return outcome(r, decision, 'decision');
  }

  _bind_workspace(r, data) {
    const story = entity(r, 'story', data.storyId);
    for (const task of r.tasks.filter(t => t.storyId === story.id)) noActiveAttempt(r, task);
    ensure(isAbsolute(data.workspace.path) && resolve(data.workspace.path) === data.workspace.path, 'WORKSPACE_MISMATCH', 'Workspace path must be canonical and absolute.');
    const previous = story.workspaceId ? entity(r, 'workspace', story.workspaceId) : null;
    const hasResults = r.artifacts.some(a => a.storyId === story.id) || r.attempts.some(a => entity(r, 'task', a.taskId).storyId === story.id)
      || stagesForScope(r, story.id).some(terminalStage);
    const changed = previous ? ['path', 'commonDir', 'repository', 'branch', 'head'].some(key => previous[key] !== data.workspace[key]) : hasResults;
    const workspace = { ...structuredClone(data.workspace), baseHead: data.workspace.head, id: id('workspace'), storyId: story.id, createdAt: now() };
    r.workspaces.push(workspace);
    story.workspaceId = workspace.id;
    if (changed) {
      story.version++;
      const impactStoryIds = invalidateStories(r, [story.id]);
      r.changes.push({ id: id('change'), action: 'bind_workspace', reason: 'Verified execution baseline changed.',
        impactStoryIds, previousWorkspaceId: previous?.id ?? null, workspaceId: workspace.id, createdAt: now() });
    }
    return outcome(r, workspace, 'workspace');
  }

  _reserve_attempt(r, data, actor, request) {
    ensure(actor.sessionId === r.leaderSessionId && data.parentSessionId === actor.sessionId, 'NOT_LEADER', 'Reservation must be made by the current real parent leader.');
    const task = entity(r, 'task', data.taskId);
    assertTaskReady(r, task);
    ensure(isAbsolute(data.cwd) && resolve(data.cwd) === data.cwd && isAbsolute(data.projectRoot), 'WORKSPACE_MISMATCH', 'Execution paths must be absolute canonical paths.');
    const story = storyOf(r, task);
    const workspace = story?.workspaceId ? entity(r, 'workspace', story.workspaceId) : null;
    if (workspace) {
      ensure(data.cwd === workspace.path, 'WORKSPACE_MISMATCH', 'Execution directory is not the bound worktree.');
      for (const key of ['path', 'commonDir', 'repository', 'branch', 'head']) ensure(data.baseline[key] === workspace[key], 'BASELINE_CHANGED', 'Execution Git baseline changed; refresh the verified binding.', { key, expected: workspace[key], actual: data.baseline[key] });
    } else ensure(data.cwd === data.projectRoot && Object.keys(data.baseline).length === 0, 'WORKSPACE_MISMATCH', 'Unbound tasks must execute at their project root without invented Git facts.');
    for (const { aggregate, attempt } of storedAttempts(this.store)) {
      if (data.childSessionId) ensure(attempt.childSessionId !== data.childSessionId, 'INVALID_INPUT', 'Native child id is already reserved in another attempt.', { attemptId: attempt.id });
      if (!task.readOnly && activeAttempt(attempt)) {
        const owner = entity(aggregate, 'task', attempt.taskId);
        if (!owner.readOnly && pathsOverlap(attempt.cwd, data.cwd)) {
          const sameExactWorktree = Boolean(workspace) && aggregate.id === r.id && attempt.cwd === data.cwd && attempt.status !== 'unknown';
          const coWritable = sameExactWorktree && canCoWriteSameCwd(task, owner, story, storyOf(aggregate, owner));
          ensure(coWritable, 'WORKSPACE_BUSY', 'Another active or unknown writer owns this directory or overlapping path scopes.', {
            attemptId: attempt.id, taskId: owner.id, cwd: attempt.cwd,
          });
        }
      }
    }
    const baseContext = this.context(r, task.id);
    const effectiveScopes = effectiveTaskScopes(task, story);
    const inputContext = {
      ...baseContext,
      ...(effectiveScopes.ownedPaths.length ? { ownedPaths: effectiveScopes.ownedPaths } : {}),
      ...(effectiveScopes.forbiddenPaths.length ? { forbiddenPaths: effectiveScopes.forbiddenPaths } : {}),
    };
    const attempt = { ...structuredClone(data), executionMode: data.executionMode ?? 'spawn', childSessionId: data.childSessionId ?? null,
      id: id('attempt'), ordinal: task.attemptIds.length + 1,
      requestId: request.requestId, inputVersion: inputVersion(r, task), inputContext, skills: structuredClone(task.skills),
      status: 'dispatching', startedAt: now(), endedAt: null, output: null, stopReason: null, diagnostic: null, lateResults: [] };
    r.attempts.push(attempt);
    task.attemptIds.push(attempt.id);
    task.status = 'running';
    return outcome(r, attempt, 'attempt');
  }

  _link_delegation(r, data) {
    const attempt = entity(r, 'attempt', data.attemptId);
    const identities = ['workflowRunId', 'teamTaskId', 'childSessionId'];
    ensure([...identities, 'coordinationError'].some(key => Object.hasOwn(data, key)), 'INVALID_INPUT', 'A delegation identity or diagnostic is required.');
    if (identities.some(key => Object.hasOwn(data, key))) ensure(activeAttempt(attempt), 'STAGE_BLOCKED', 'A terminal attempt can only receive coordination diagnostics.');
    for (const key of identities) {
      if (data[key]) ensure(!attempt[key] || attempt[key] === data[key], 'INVALID_INPUT', 'Delegation identity cannot change.', { attemptId: attempt.id, field: key });
    }
    if (data.childSessionId && !attempt.childSessionId) {
      ensure(attempt.executionMode === 'workflow', 'INVALID_INPUT', 'Only a workflow reservation may acquire a child id after reservation.');
      ensure(attempt.workflowRunId || data.workflowRunId, 'INVALID_INPUT', 'A workflow run must be linked before its child id.');
      for (const { attempt: other } of storedAttempts(this.store)) {
        ensure(other.childSessionId !== data.childSessionId, 'INVALID_INPUT', 'Native child id is already reserved in another attempt.', { attemptId: other.id });
      }
    }
    assignFields(attempt, data, [...identities, 'coordinationError']);
    return outcome(r, attempt, 'attempt');
  }

  _attempt_status(r, data) {
    const attempt = entity(r, 'attempt', data.attemptId);
    ensure(activeAttempt(attempt), 'STAGE_BLOCKED', 'A terminal attempt cannot become running again.');
    if (data.actualCwd) ensure(data.actualCwd === attempt.cwd, 'WORKSPACE_MISMATCH', 'Native child directory does not match its reservation.', { expected: attempt.cwd, actual: data.actualCwd });
    if (data.messageId) ensure(!attempt.messageId || attempt.messageId === data.messageId, 'INVALID_INPUT', 'Accepted initial message identity cannot change.');
    if (data.messageId) attempt.messageId = data.messageId;
    attempt.observations ??= [];
    attempt.observations.push({ status: data.status, reason: data.reason ?? null, actualCwd: data.actualCwd ?? null, messageId: data.messageId ?? null, at: now() });
    attempt.status = attempt.status === 'cancelling' && data.status === 'running' ? 'cancelling' : data.status;
    if (data.reason) attempt.diagnostic = data.reason;
    if (data.actualCwd) attempt.actualCwd = data.actualCwd;
    return outcome(r, attempt, 'attempt');
  }

  _settle_attempt(r, data, actor) {
    const attempt = entity(r, 'attempt', data.attemptId);
    const task = entity(r, 'task', attempt.taskId);
    const s = stageOf(r, task);
    const status = data.stopReason === 'completed' ? 'completed' : ['failed', 'error', 'max-tokens', 'refusal'].includes(data.stopReason) ? 'failed'
      : ['interrupted', 'cancelled', 'aborted'].includes(data.stopReason) ? 'interrupted' : 'unknown';
    if (data.outputMeta?.truncated) ensure(data.outputUri, 'INVALID_INPUT', 'Truncated summaries require a full output URI.');
    const late = !activeAttempt(attempt);
    if (late) {
      if (attempt.stopReason === data.stopReason && attempt.output === data.output && attempt.outputUri === data.outputUri) return outcome(r, attempt, 'attempt');
      attempt.lateResults.push({ ...structuredClone(data), receivedAt: now() });
    } else {
      attempt.status = status;
      attempt.stopReason = data.stopReason;
      attempt.output = data.output;
      if (data.outputUri) attempt.outputUri = data.outputUri;
      if (data.outputMeta) attempt.outputMeta = structuredClone(data.outputMeta);
      if (data.gitSnapshot) {
        const snap = structuredClone(data.gitSnapshot);
        if (snap.scopeViolations === undefined) {
          const scopes = effectiveTaskScopes(task, task.storyId ? entity(r, 'story', task.storyId) : null);
          const computed = computeScopeViolations(snap.changedFiles, { ...scopes, readOnly: Boolean(task.readOnly) });
          if (computed.length) snap.scopeViolations = computed;
        }
        attempt.gitSnapshot = snap;
      }
      if (data.diagnostic) attempt.diagnostic = data.diagnostic;
      attempt.endedAt = status === 'unknown' ? null : now();
      if (status !== 'unknown' && attempt.teamTaskId) {
        attempt.coordinationError = mergeCoordinationError(attempt, teamFinalizationNotice(attempt));
      }
    }
    const current = !late && status !== 'unknown' && task.attemptIds.at(-1) === attempt.id && currentTaskInput(r, task, attempt.inputVersion)
      && !terminalStage(s) && !s.needsReassessment && task.status !== 'cancelled';
    const applicable = current && status === 'completed';
    const artifact = { id: id('artifact'), stageId: s.id, storyId: task.storyId, taskId: task.id, attemptId: attempt.id,
      kind: 'execution_result', title: `${task.title}: execution result`, uri: data.outputUri ?? `keystone:attempt/${attempt.id}`,
      content: data.output, ...(data.outputUri ? { outputUri: data.outputUri } : {}), version: 1,
      taskVersion: attempt.inputVersion.taskVersion, attemptOrdinal: attempt.ordinal, iteration: s.iteration,
      author: structuredClone(actor), createdAt: now(), applicable,
      ...(data.outputMeta ? { outputMeta: structuredClone(data.outputMeta) } : {}),
      ...(attempt.gitSnapshot ? { gitSnapshot: structuredClone(attempt.gitSnapshot) } : data.gitSnapshot ? { gitSnapshot: structuredClone(data.gitSnapshot) } : {}) };
    r.artifacts.push(artifact);
    attempt.artifactIds ??= [];
    attempt.artifactIds.push(artifact.id);
    if (current) {
      if (applicable) task.artifactIds.push(artifact.id);
      if (status === 'completed') {
        task.status = 'submitted'; task.summary = data.output || 'Execution completed; result requires review.';
        task.submittedInputVersion = structuredClone(attempt.inputVersion);
        task.submittedArtifactIds = task.artifactIds.filter(key => currentArtifact(r, entity(r, 'artifact', key)));
        task.review = null;
        const story = task.storyId ? entity(r, 'story', task.storyId) : null;
        const settledSnap = attempt.gitSnapshot ?? data.gitSnapshot;
        if (!task.readOnly && (settledSnap?.fastForward || settledSnap?.reconciledReset) && story?.workspaceId) {
          const workspace = entity(r, 'workspace', story.workspaceId);
          const expectedHeadMatch = workspace.head === settledSnap.baseHead
            || (settledSnap.verifiedFromHead && workspace.head === settledSnap.verifiedFromHead);
          if (expectedHeadMatch && workspace.branch === settledSnap.branch
            && settledSnap.currentHead !== workspace.head) {
            workspace.baseHead ??= workspace.head;
            workspace.head = settledSnap.currentHead;
            workspace.verifiedAt = settledSnap.capturedAt;
          }
        }
      } else { task.status = 'planned'; task.submittedArtifactIds = []; task.submittedInputVersion = null; }
      touchContent(s);
      s.evidenceVersion++;
    } else if (!late && status !== 'unknown' && task.attemptIds.at(-1) === attempt.id && ['running', 'submitted'].includes(task.status)) {
      task.status = 'planned'; task.needsReassessment = true;
    }
    return outcome(r, attempt, 'attempt');
  }

  _queue_integration(r, data) {
    const story = assertIntegrationQueue(r, data.storyId);
    const previous = r.integrations.filter(i => i.storyId === story.id);
    for (const integration of previous) if (integration.status !== 'superseded') integration.status = 'superseded';
    const integration = { ...structuredClone(data), id: id('integration'), version: Math.max(0, ...previous.map(i => i.version)) + 1,
      storyVersion: story.version, status: 'queued', verificationIds: [], createdAt: now() };
    r.integrations.push(integration);
    story.status = 'ready_for_integration';
    for (const s of finalStages(r, null)) s.evidenceVersion++;
    return outcome(r, integration, 'integration');
  }

  _record_integration(r, data) {
    const integration = assertIntegrationRecord(r, data.integrationId);
    ensure(data.targetCommit === integration.targetCommit && data.targetTree === integration.targetTree, 'BASELINE_CHANGED', 'Combination verification must bind the frozen target commit and tree.');
    const current = assertCriteria(r, 'integration', integration, [], []);
    ensure(data.verificationIds.length > 0 && current.some(v => v.result === 'passed'), 'CHECK_FAILED', 'Integration needs passed combination verification.');
    for (const key of data.verificationIds) ensure(current.some(v => v.id === key && passing(v)), 'CHECK_FAILED', 'Integration verification is stale, failing or targets another queue entry.', { verificationId: key });
    for (const verification of current) ensure(data.verificationIds.includes(verification.id), 'CHECK_FAILED', 'Integration omits an applicable combination check.', { verificationId: verification.id });
    integration.status = 'integrated';
    integration.verificationIds = [...data.verificationIds];
    integration.verifiedAt = data.verifiedAt;
    for (const s of finalStages(r, null)) s.evidenceVersion++;
    return outcome(r, integration, 'integration');
  }

  _stale_integration(r, data) {
    const integration = entity(r, 'integration', data.integrationId);
    integration.status = 'stale';
    integration.staleReason = data.reason;
    const story = entity(r, 'story', integration.storyId);
    if (story.status === 'completed') story.status = 'ready_for_integration';
    for (const s of finalStages(r, null)) s.evidenceVersion++;
    if (r.status === 'delivered') r.status = 'active';
    return outcome(r, integration, 'integration');
  }

  complete_story(r, data) {
    const story = assertStoryCompletion(r, data.storyId);
    story.status = 'completed'; story.summary = data.summary; story.needsReassessment = false; story.completedAt = now();
    return outcome(r, story, 'story');
  }

  deliver_requirement(r, data) {
    const checks = assertRequirementDelivery(r);
    for (const v of checks) ensure(data.verificationIds.includes(v.id), 'CHECK_FAILED', 'Delivery omits applicable overall verification.', { verificationId: v.id });
    for (const key of data.verificationIds) ensure(checks.some(v => v.id === key), 'STALE_EVIDENCE', 'Delivery check is stale or belongs to another object.', { verificationId: key });
    ensure(data.artifactIds.length > 0, 'MISSING_ARTIFACT', 'Delivery needs a discoverable result.');
    for (const key of data.artifactIds) ensure(currentArtifact(r, entity(r, 'artifact', key)), 'MISSING_ARTIFACT', 'Delivery references a superseded result.', { artifactId: key });
    if (!['documents', 'release'].includes(r.delivery.kind)) ensure(r.workspaces.length > 0, 'WORKSPACE_MISMATCH', 'Code delivery needs verified Git workspace facts.');
    if (r.delivery.kind === 'release') {
      const final = finalStages(r, null);
      const releaseCheck = `Release ${r.delivery.target}`;
      ensure(data.artifactIds.some(key => {
        const artifact = entity(r, 'artifact', key);
        if (!(artifact.kind === 'release-record' && artifact.storyId === null && currentArtifact(r, artifact))) return false;
        const stage = entity(r, 'stage', artifact.stageId);
        if (!final.some(candidate => candidate.id === stage.id)) return false;
        const report = stageReport(r, stage);
        return Boolean(report) && report.artifactIds.includes(artifact.id);
      }), 'MISSING_ARTIFACT', 'Release delivery needs a current release-record artifact in the final delivery report.');
      const releaseEvidence = verificationsFor(r, 'requirement', r).filter(verification => verification.check === releaseCheck
        && verification.basis === 'external_record' && passing(verification, true));
      ensure(releaseEvidence.length > 0, 'CHECK_FAILED', 'Release delivery needs a passed external-record verification for the exact release target.', { check: releaseCheck });
    }
    if (r.delivery.kind === 'integrated_branch') for (const story of r.stories.filter(s => s.required)) {
      const integration = r.integrations.findLast(i => i.storyId === story.id && i.status !== 'superseded');
      ensure(integration?.status === 'integrated' && integration.storyVersion === story.version, 'BASELINE_CHANGED', 'Delivery integration evidence is stale.', { storyId: story.id });
      assertCriteria(r, 'integration', integration, [], []);
    }
    r.status = 'delivered'; r.deliveredAt = now();
    r.deliveryResult = { ...structuredClone(data), version: r.version, deliveredAt: r.deliveredAt };
    return outcome(r);
  }

  set_paused(r, data) {
    ensure(['active', 'paused'].includes(r.status), 'STAGE_BLOCKED', 'Only an active requirement can be paused/resumed.');
    r.status = data.paused ? 'paused' : 'active'; r.pauseReason = data.paused ? data.reason : null;
    return outcome(r);
  }

  set_archived(r, data, actor) {
    ensure(['delivered', 'cancelled'].includes(r.status), 'STAGE_BLOCKED', 'Only delivered or cancelled projects can be archived.', { status: r.status });
    const active = r.attempts.filter(activeAttempt);
    ensure(active.length === 0, 'WORKSPACE_BUSY', 'An execution still owns this project; reconcile it before archiving.', { attemptIds: active.map(attempt => attempt.id) });
    ensure(archived(r) !== data.archived, 'INVALID_INPUT', data.archived ? 'Project is already archived.' : 'Project is not archived.');
    if (data.archived) r.archive = { archivedAt: now(), archivedBy: actor.sessionId, reason: data.reason, purgedAt: null };
    else r.archive = { ...(r.archive ?? {}), archivedAt: null, archivedBy: null, reason: null };
    return outcome(r);
  }

  cancel_requirement(r, data, actor) {
    ensure(['active', 'paused'].includes(r.status), 'STAGE_BLOCKED', 'Only active or paused projects can be cancelled.', { status: r.status });
    const active = r.attempts.filter(activeAttempt);
    ensure(active.length === 0, 'WORKSPACE_BUSY', 'An execution still owns this project; reconcile or stop it before cancelling.', { attemptIds: active.map(attempt => attempt.id) });
    r.status = 'cancelled';
    r.cancelReason = data.reason;
    r.cancelledAt = now();
    if (data.archive === true) {
      r.archive = { archivedAt: now(), archivedBy: actor.sessionId, reason: data.reason, purgedAt: null };
    }
    return outcome(r);
  }

  _purge_archive(r, data) {
    ensure(archived(r), 'INVALID_INPUT', 'Only archived projects can be cleaned.');
    ensure(!r.archive.purgedAt, 'INVALID_INPUT', 'Archived outputs are already cleaned.');
    r.archive.purgedAt = now();
    return outcome(r);
  }

  cancel_task(r, data) {
    const task = entity(r, 'task', data.taskId);
    editableStage(stageOf(r, task));
    noActiveAttempt(r, task);
    task.status = 'cancelled'; task.cancelReason = data.reason; task.cancelledAt = now();
    for (const relation of activeRelations(r, { kind: 'implements', fromType: 'task', fromId: task.id })) {
      relation.status = 'removed'; relation.revision++; relation.updatedAt = now(); relation.removedReason = 'Task dependency removed'; relation.removedReason = 'Source task cancelled';
    }
    invalidateTaskDependents(r, [task.id]);
    touchContent(stageOf(r, task));
    return outcome(r, task, 'task');
  }

  transfer_leader(r, data) {
    ensure(data.newSessionId !== r.leaderSessionId, 'INVALID_INPUT', 'New leader must be a different real session.');
    r.leaderSessionId = data.newSessionId;
    return outcome(r);
  }
}
