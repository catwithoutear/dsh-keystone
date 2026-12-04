import { ensure, KeystoneError } from './errors.js';
import { normalizeScopeList } from './scopes.js';

export const LIMITS = Object.freeze({ requestBytes: 1024 * 1024, textBytes: 64 * 1024,
  aggregateBytes: 16 * 1024 * 1024, contextBytes: 1024 * 1024, outputBytes: 32 * 1024 });

export function teamFinalizationNotice(attempt) {
  return `TEAM_TASK_FINALIZATION_PENDING: Team task=${JSON.stringify(attempt.teamTaskId)}; attempt=${JSON.stringify(attempt.id)}; parent=${JSON.stringify(attempt.parentSessionId)}。当前负责人请协调用户回原 parent 检查 Team task 的 owner 和人工变更，再确认完成或清理；冷恢复不自动 CAS。`;
}

function truncateUtf8(value, bytes) {
  const encoded = Buffer.from(value);
  if (encoded.length <= bytes) return value;
  let end = Math.max(0, bytes);
  while (end > 0 && (encoded[end] & 0xc0) === 0x80) end--;
  return encoded.subarray(0, end).toString('utf8');
}

// The current field is bounded; prior complete values remain in immutable history.
export function mergeCoordinationError(attempt, diagnostic) {
  const notice = teamFinalizationNotice(attempt);
  const history = `COORDINATION_HISTORY_TRUNCATED: attempt=${JSON.stringify(attempt.id)}; 较早诊断全文见此 attempt 此前 history/events/回执中的 coordinationError（before/after 原始记录，工具摘要可能省略）。`;
  const lines = String(attempt.coordinationError || '').split('\n');
  const pending = diagnostic === notice || lines.includes(notice);
  const previous = lines.filter(line => line !== notice && line !== history).join('\n');
  const tail = ' [truncated]';
  const messageLimit = 16 * 1024 - Buffer.byteLength(tail);
  const message = diagnostic === notice ? '' : truncateUtf8(String(diagnostic), messageLimit)
    + (Buffer.byteLength(String(diagnostic)) > messageLimit ? tail : '');
  const suffix = [message, ...(pending ? [notice] : [])].filter(Boolean);
  const combine = (old, mark) => [old, ...(mark ? [history] : []), ...suffix].filter(Boolean).join('\n');
  const value = combine(previous, lines.includes(history));
  if (Buffer.byteLength(value) <= LIMITS.textBytes) return value;
  const fixed = combine('', true);
  return combine(truncateUtf8(previous, LIMITS.textBytes - Buffer.byteLength(fixed) - 1), true);
}

const text = { type: 'string', minLength: 1, maxLength: 65536 };
const optionalText = { type: 'string', maxLength: 65536 };
const id = { type: 'string', minLength: 1, maxLength: 256 };
const integer = { type: 'integer', minimum: 1 };
const boolean = { type: 'boolean' };
const array = (items, minItems = 0) => ({ type: 'array', items, minItems });
const texts = array(text);
const ids = { ...array(id), uniqueItems: true };
const enumeration = (...values) => ({ type: 'string', enum: values });
const relationKinds = enumeration('implements', 'references', 'contract_with', 'blocks', 'supersedes');
const relationTypes = enumeration('requirement', 'story', 'task', 'criterion', 'verification');
const relationQueryKinds = enumeration('depends_on', 'implements', 'references', 'contract_with', 'blocks', 'supersedes');
const object = (properties, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
const result = enumeration('passed', 'failed', 'not_run', 'not_applicable');
const basis = enumeration('agent_report', 'tool_run', 'ci_run', 'review', 'user_acceptance', 'external_record', 'host_run');
const verifyCommand = object({
  label: text,
  command: text,
  args: texts,
  criterionId: id,
  check: text,
  timeoutMs: { type: 'integer', minimum: 1000, maximum: 600000 },
}, ['command']);
const verifyCommands = array(verifyCommand);
const scopePaths = { ownedPaths: { ...array(text), maxItems: 64 }, forbiddenPaths: { ...array(text), maxItems: 64 } };
const scopeCore = { title: text, goal: text, scope: text, nonGoals: texts, acceptance: array(text, 1), qualityChecks: texts, verifyCommands };
const scope = { ...scopeCore, acceptanceIds: ids, qualityCheckIds: ids };
const scopeRequired = ['title', 'goal', 'scope', 'nonGoals', 'acceptance', 'qualityChecks'];
const initialStory = object({ clientKey: id, ...scopeCore, ...scopePaths, required: boolean, dependsOnKeys: ids },
  ['clientKey', ...scopeRequired]);

const briefMode = enumeration('architecture', 'causal', 'flow');
const briefNodeKind = enumeration('entry', 'module', 'store', 'gate', 'risk', 'outcome');
const briefEdgeKind = enumeration('flow', 'causes', 'guards', 'depends');
const briefNodeStatus = enumeration('planned', 'active', 'passed', 'warning', 'blocked', 'done');
const briefAnchorType = enumeration(
  'requirement', 'story', 'stage', 'task', 'artifact',
  'criterion', 'verification', 'issue', 'decision', 'integration', 'file',
);
const visualBriefAnchor = object({
  type: briefAnchorType,
  id: { type: 'string', minLength: 1, maxLength: 256 },
  label: { type: 'string', minLength: 1, maxLength: 120 },
}, ['type', 'id']);
const visualBriefNode = object({
  id,
  label: { type: 'string', minLength: 1, maxLength: 80 },
  subtitle: { type: 'string', maxLength: 140 },
  lane: { type: 'string', minLength: 1, maxLength: 64 },
  layer: { type: 'integer', minimum: 0, maximum: 12 },
  kind: briefNodeKind,
  status: briefNodeStatus,
  ref: visualBriefAnchor,
}, ['id', 'label', 'kind']);
const visualBriefEdge = object({
  from: id,
  to: id,
  label: { type: 'string', maxLength: 64 },
  kind: briefEdgeKind,
}, ['from', 'to', 'kind']);
const visualBriefCausalLink = object({
  why: { type: 'string', minLength: 1, maxLength: 600 },
  decision: { type: 'string', minLength: 1, maxLength: 600 },
  tradeoff: { type: 'string', minLength: 1, maxLength: 600 },
  nodeIds: { ...array(id), maxItems: 8, uniqueItems: true },
}, ['why', 'decision', 'tradeoff']);
const visualBriefSpineStep = object({
  step: { type: 'string', minLength: 1, maxLength: 120 },
  detail: { type: 'string', maxLength: 320 },
  nodeId: id,
  anchors: { type: 'array', items: visualBriefAnchor, minItems: 0, maxItems: 6 },
}, ['step']);
export const visualBriefSchema = object({
  headline: { type: 'string', minLength: 1, maxLength: 280 },
  mode: briefMode,
  nodes: { type: 'array', items: visualBriefNode, minItems: 1, maxItems: 24 },
  edges: { type: 'array', items: visualBriefEdge, minItems: 0, maxItems: 48 },
  causalLinks: { type: 'array', items: visualBriefCausalLink, minItems: 0, maxItems: 8 },
  spine: { type: 'array', items: visualBriefSpineStep, minItems: 0, maxItems: 10 },
}, ['headline', 'mode', 'nodes']);

export const seatSpecSchema = object({
  agentPreset: { type: 'string', minLength: 0, maxLength: 128 },
  provider: { type: 'string', minLength: 0, maxLength: 128 },
  model: { type: 'string', minLength: 0, maxLength: 128 },
  thinkingLevel: { type: 'string', minLength: 0, maxLength: 64 },
  reasoningEffort: { type: 'string', minLength: 0, maxLength: 64 },
}, []);

const policy = object({ mode: enumeration('every_stage', 'selected_stages', 'autonomous'), checkpoints: ids }, ['mode', 'checkpoints']);
const delivery = object({ kind: enumeration('documents', 'review_branch', 'pull_request', 'integrated_branch', 'release'), target: text }, ['kind', 'target']);
const template = object({ id, version: { oneOf: [id, integer] }, title: text,
  stages: array(object({ stageKey: id, scope: enumeration('requirement', 'story'), title: text,
    optional: boolean, requiresStoriesCompleted: boolean, dependsOn: ids, requiredArtifacts: texts, checks: texts }, ['stageKey', 'scope', 'title']), 1) }, ['id', 'version', 'stages']);
const skill = object({ name: id, version: id }, ['name', 'version']);
const taskRole = enumeration('domain_analyst', 'architect', 'implementer', 'qa_challenger', 'critic', 'release_steward');
const checkpointAnnotation = object({
  targetType: enumeration('node', 'causal', 'spine', 'file', 'general'),
  targetId: { type: 'string', minLength: 1, maxLength: 160 },
  targetLabel: { type: 'string', maxLength: 160 },
  comment: { type: 'string', minLength: 1, maxLength: 1000 },
}, ['targetType', 'targetId', 'comment']);
const taskFieldsCore = { ...scopeCore, ...scopePaths, inputs: optionalText, outputs: text, assignee: id, readOnly: boolean,
  role: taskRole, dependencies: ids, skills: array(skill) };
const taskFields = { ...scope, ...taskFieldsCore };
const gitFacts = { path: text, commonDir: text, repository: text, branch: text, head: text, verifiedAt: text };
const workspace = object(gitFacts, Object.keys(gitFacts));
const checks = array(object({ criterion: optionalText, criterionId: id, result, evidence: optionalText, reason: text }, ['result', 'evidence']));
const definitions = {};
function define(action, description, properties, required = []) {
  definitions[action] = { action, description, schema: object(properties, required) };
}

define('create_requirement', 'Create a requirement with an explicitly chosen acceptance policy; optional initial Stories are created atomically.', {
  ...scopeCore, policy, delivery, shared: optionalText, template: { oneOf: [enumeration('keystone-default'), template] },
  initialStories: { type: 'array', items: initialStory, minItems: 0, maxItems: 10 },
}, [...scopeRequired, 'policy', 'delivery']);
define('update_requirement', 'Version the requirement baseline; started Stories are invalidated unless explicitly exempted with a reason.', {
  ...scope, shared: optionalText, reason: text,
  unaffected: array(object({ storyId: id, reason: text }, ['storyId', 'reason'])),
}, ['reason']);
define('add_story', 'Add an independently scoped Story and instantiate its workflow activities.', { ...scopeCore, ...scopePaths, required: boolean }, scopeRequired);
define('update_story', 'Change a Story baseline with a reason; actual dependents are reassessed.', {
  ...scope, ...scopePaths, storyId: id, required: boolean, reason: text, impactStoryIds: ids,
}, ['storyId', 'reason']);
define('add_dependency', 'Add an acyclic Story milestone or accepted-task prerequisite.', {
  kind: enumeration('story', 'task'), fromId: id, toId: id, stageKey: id,
}, ['kind', 'fromId', 'toId']);
define('add_relation', 'Add a typed semantic relation; coverage uses implements from Story/Task to a requirement criterion.', {
  kind: relationKinds, fromType: relationTypes, fromId: id, toType: relationTypes, toId: id, reason: text,
}, ['kind', 'fromType', 'fromId', 'toType', 'toId', 'reason']);
define('remove_relation', 'Retire a semantic relation without deleting its record.', { relationId: id, reason: text }, ['relationId', 'reason']);
define('add_task', 'Plan a single-owner task with explicit inputs, outputs and boundaries.', {
  ...taskFieldsCore, stageId: id, storyId: id,
}, [...scopeRequired, 'stageId', 'inputs', 'outputs', 'assignee']);
define('update_task', 'Change non-running task inputs without overwriting previous attempts; a reason may be recorded alone without bumping the task (an event is still recorded); otherwise at least one field must be present.', {
  ...taskFields, taskId: id, reason: text,
}, ['taskId', 'reason']);
const auditTrackSpec = object({
  title: text,
  focus: text,
  targetPaths: { ...array(text), maxItems: 32 },
}, ['title', 'focus']);
define('scaffold_audit', 'Populate an editable activity with 2 to 4 parallel read-only repository discovery tracks (topology, risk hotspots, verification & path ownership) for zero-write onboarding.', {
  stageId: id,
  assignee: id,
  tracks: { type: 'array', items: auditTrackSpec, minItems: 2, maxItems: 4 },
}, ['stageId']);
define('acknowledge_task', 'Reassess stale task inputs against the current baseline, not its old result.', { taskId: id, reason: text }, ['taskId', 'reason']);
define('start_stage', 'Start an activity only after its real prerequisites are satisfied. Code-delivery Story activities require a verified bound workspace; the remedy is bind_workspace.', { stageId: id }, ['stageId']);
define('skip_stage', 'Request N/A for an optional activity; selected human checkpoints still apply.', { stageId: id, reason: text }, ['stageId', 'reason']);
define('reopen_stage', 'Reopen an activity while retaining old reports, decisions and evidence.', { stageId: id, reason: text }, ['stageId', 'reason']);
define('refresh_stage', 'Refreeze a completed activity report against its current content and evidence versions without reopening it, bumping its iteration or invalidating existing results. Only a stale report qualifies, every current verification and stage check must still pass, and every non-cancelled task must stay accepted; it never advances the activity.', { stageId: id, reason: text }, ['stageId']);
define('register_artifact', 'Register an immutable artifact version in an open activity; design sources/renders use the design fields.', {
  stageId: id, taskId: id, kind: id, title: text, uri: text, content: optionalText, supersedes: id,
  designFormat: enumeration('mermaid', 'plantuml', 'c4', 'uml', 'bpmn', 'svg', 'png', 'image', 'other'),
  designSource: optionalText, designRenderOf: id, visualBrief: visualBriefSchema,
}, ['stageId', 'kind', 'title', 'uri']);
define('review_design', 'Record a review of a current design artifact.', {
  artifactId: id, decision: enumeration('approved', 'changes_requested'), notes: text,
}, ['artifactId', 'decision', 'notes']);
define('record_verification', 'Record a check against a stable content version with its evidence basis; N/A needs a reason. Story-level checks also touch the Story final stage evidenceVersion, so record them before the final stage report; if that was missed, refresh_stage refreezes the completed report without reopening it.', {
  targetType: enumeration('task', 'stage', 'story', 'requirement', 'integration'), targetId: id,
  targetVersion: integer, check: text, criterionId: id, result, basis, evidence: optionalText, reason: text,
}, ['targetType', 'targetId', 'targetVersion', 'check', 'result', 'basis', 'evidence']);
define('submit_task', 'Submit current task results; submission is not acceptance.', {
  taskId: id, summary: text, artifactIds: ids, attemptId: id,
}, ['taskId', 'summary', 'artifactIds']);
define('review_task', 'Accept or request changes with explicit acceptance and quality-check evidence. checks must match task criteria verbatim (including backticks) or pass criterionId; a mismatch returns INVALID_INPUT with up to five candidate criterionId/text pairs.', {
  taskId: id, decision: enumeration('accepted', 'changes_requested'), summary: text, checks,
}, ['taskId', 'decision', 'summary', 'checks']);
define('report_stage', 'Freeze a report of the current content and evidence versions. verificationIds defaults to every current verification of the stage when omitted.', {
  stageId: id, summary: text, results: text, artifactIds: ids, verificationIds: ids, risks: texts, nextSteps: text, visualBrief: visualBriefSchema,
}, ['stageId', 'summary', 'results']);
define('conclude_stage', 'Atomically register optional stage artifact, freeze report with auto-collected current artifacts/verifications, and advance stage.', {
  stageId: id, summary: text, results: optionalText, risks: texts, nextSteps: optionalText, visualBrief: visualBriefSchema,
  artifact: object({
    kind: id, title: text, uri: text, content: optionalText,
    designFormat: enumeration('mermaid', 'plantuml', 'c4', 'uml', 'bpmn', 'svg', 'png', 'image', 'other'),
    designSource: optionalText, designRenderOf: id, visualBrief: visualBriefSchema,
  }, ['kind', 'title', 'uri']),
}, ['stageId', 'summary']);
define('advance_stage', 'Run shared exit guards and apply the frozen human acceptance policy.', { stageId: id }, ['stageId']);
define('checkpoint_decide', 'Record a real user decision for the exact current report, with optional inline artifact annotations.', {
  checkpointId: id, reportId: id, reportVersion: integer,
  decision: enumeration('approved', 'changes_requested', 'deferred'), reason: text,
  annotations: { type: 'array', items: checkpointAnnotation, minItems: 0, maxItems: 20 },
}, ['checkpointId', 'reportId', 'reportVersion', 'decision', 'reason']);
define('record_issue', 'Record a scoped review problem or responsibility conflict.', {
  storyId: id, stageId: id, taskId: id, title: text, detail: text,
  severity: enumeration('blocking', 'advisory'), owner: id,
}, ['title', 'detail', 'severity', 'owner']);
define('resolve_issue', 'Resolve a problem with an explicit retained rationale.', { issueId: id, resolution: text, decision: text }, ['issueId', 'resolution']);
define('record_decision', 'Retain the leader coordination decision and its affected objects.', {
  title: text, reason: text, decision: text, storyIds: ids, taskIds: ids,
}, ['title', 'reason', 'decision', 'storyIds']);
define('bind_workspace', 'Host operation: verify an existing Git worktree before binding.', { storyId: id, path: text, expectedBranch: text }, ['storyId', 'path']);
define('provision_workspace', 'Host operation: create or reuse a Story Git worktree and bind it.', {
  storyId: id, branch: text, path: text, baseRef: text,
}, ['storyId']);
define('queue_integration', 'Host operation: freeze actual source and target Git versions.', { storyId: id, sourceCommit: text, targetBranch: text }, ['storyId', 'sourceCommit', 'targetBranch']);
define('record_integration', 'Host operation: verify ancestry and checks for the frozen target.', { integrationId: id, verificationIds: ids }, ['integrationId', 'verificationIds']);
define('complete_story', 'Complete a Story only after its own activities, criteria and delivery are satisfied; summary is required and the Story workspace must be bound first (documents Stories included).', { storyId: id, summary: text }, ['storyId', 'summary']);
define('deliver_requirement', 'Deliver the configured result, not an implicit release or production merge.', {
  summary: text, artifactIds: ids, verificationIds: ids,
}, ['summary', 'artifactIds', 'verificationIds']);
define('set_paused', 'Pause/resume planning without releasing active execution responsibility.', { paused: boolean, reason: text }, ['paused', 'reason']);
define('set_archived', 'Archive a delivered or cancelled project so the default catalog hides it; unarchive restores visibility. Archiving never deletes facts.', { archived: boolean, reason: text }, ['archived', 'reason']);
define('cancel_requirement', 'Cancel an active or paused project without deleting facts, optionally archiving it immediately.', { reason: text, archive: boolean }, ['reason']);
define('cancel_task', 'Cancel a non-running task; an unknown execution must first be reconciled.', { taskId: id, reason: text }, ['taskId', 'reason']);
define('transfer_leader', 'User-only transfer of the effective leader; old execution facts remain recordable.', { newSessionId: id, reason: text }, ['newSessionId', 'reason']);

define('_bind_workspace', 'Trusted verified workspace snapshot.', { storyId: id, workspace }, ['storyId', 'workspace']);
define('_reserve_attempt', 'Atomically reserve frozen inputs and write responsibility, with a child id when already known.', {
  taskId: id, childSessionId: id, parentSessionId: id, projectRoot: text, provider: id, cwd: text, runtimeEpoch: id,
  executionMode: enumeration('spawn', 'workflow'), delegationReason: text, baseline: object(gitFacts),
}, ['taskId', 'parentSessionId', 'projectRoot', 'provider', 'cwd', 'baseline']);
define('_link_delegation', 'Record immutable native delegation identities and coordination diagnostics on the original attempt.', {
  attemptId: id, workflowRunId: id, teamTaskId: id, childSessionId: id, coordinationError: optionalText,
}, ['attemptId']);
define('_attempt_status', 'Record a particular runtime observation without releasing responsibility.', {
  attemptId: id, status: enumeration('running', 'cancelling', 'unknown'), reason: text, actualCwd: text, messageId: id,
}, ['attemptId', 'status']);
const mediaBlockMeta = object({
  type: text,
  mimeType: optionalText,
  uri: optionalText,
  bytes: { type: 'integer', minimum: 0 },
}, ['type']);
const gitSnapshot = object({
  baseHead: text, currentHead: text, branch: optionalText, dirty: boolean,
  commitsAhead: { type: 'integer', minimum: 0 }, changedFiles: texts, commitShas: texts,
  scopeViolations: texts, verifiedFromHead: optionalText,
  stat: optionalText, diffUri: text, diffTruncated: boolean, fastForward: boolean, reconciledReset: boolean, capturedAt: text,
}, ['baseHead', 'currentHead', 'dirty', 'changedFiles', 'capturedAt']);
define('_settle_attempt', 'Record a trusted terminal event on its original attempt, never a newer result.', {
  attemptId: id, stopReason: id, output: optionalText, outputUri: text, diagnostic: optionalText,
  outputMeta: object({ sha256: { type: 'string', pattern: '^[a-fA-F0-9]{64}$' },
    originalBytes: { type: 'integer', minimum: 0 }, truncated: boolean,
    mediaBlocks: { type: 'array', items: mediaBlockMeta, minItems: 0, maxItems: 32 } }, ['sha256', 'originalBytes', 'truncated']),
  gitSnapshot,
}, ['attemptId', 'stopReason', 'output']);
define('_record_host_verification', 'Trusted host-executed command verification anchored to actual workspace Git state and output digest.', {
  targetType: enumeration('task', 'stage', 'story', 'requirement', 'integration'), targetId: id,
  targetVersion: integer, check: text, criterionId: id, result: enumeration('passed', 'failed'),
  evidence: text,
  hostProof: object({
    command: text, args: texts, cwd: text,
    exitCode: { type: 'integer', minimum: -1, maximum: 65535 },
    timedOut: boolean, durationMs: { type: 'integer', minimum: 0 },
    gitHead: optionalText, gitBranch: optionalText, gitDirty: boolean,
    outputSha256: { type: 'string', pattern: '^[a-fA-F0-9]{64}$' },
    outputUri: text, truncated: boolean,
  }, ['command', 'cwd', 'exitCode', 'timedOut', 'durationMs', 'gitDirty', 'outputSha256', 'outputUri', 'truncated']),
}, ['targetType', 'targetId', 'targetVersion', 'check', 'result', 'evidence', 'hostProof']);
define('_queue_integration', 'Trusted Git snapshot of the integration queue entry.', {
  storyId: id, sourceCommit: text, targetBranch: text, targetCommit: text, targetTree: text, verifiedAt: text,
}, ['storyId', 'sourceCommit', 'targetBranch', 'targetCommit', 'targetTree', 'verifiedAt']);
define('_record_integration', 'Trusted matched target and ancestry result with combination verification ids.', {
  integrationId: id, targetCommit: text, targetTree: text, verificationIds: ids, verifiedAt: text,
}, ['integrationId', 'targetCommit', 'targetTree', 'verificationIds', 'verifiedAt']);
define('_stale_integration', 'Keep integration evidence but invalidate its applicability.', { integrationId: id, reason: text }, ['integrationId', 'reason']);
define('_purge_archive', 'Trusted archive cleanup marker after outputs were removed; records and events stay intact.', { reason: text }, ['reason']);

export const USER_ACTIONS = Object.freeze(['checkpoint_decide', 'transfer_leader']);
export const INTERNAL_ACTIONS = Object.freeze(Object.keys(definitions).filter(a => a.startsWith('_')));
export const PUBLIC_ACTIONS = Object.freeze(Object.keys(definitions).filter(a => !a.startsWith('_') && !USER_ACTIONS.includes(a)));

export function getContract(action) {
  ensure(Object.hasOwn(definitions, action), 'UNKNOWN_ACTION', 'Unknown Keystone action.', { action });
  return structuredClone(definitions[action]);
}

/** Deliberately implements only the JSON-schema vocabulary owned above, not a general schema framework. */
function validate(value, schema, path) {
  if (schema.oneOf) {
    const matches = schema.oneOf.filter(candidate => {
      try { validate(value, candidate, path); return true; } catch (error) {
        if (error instanceof KeystoneError) return false;
        throw error;
      }
    });
    ensure(matches.length === 1, 'INVALID_INPUT', 'Value does not match the contract.', { path });
    return;
  }
  const validType = schema.type === 'object' ? value !== null && typeof value === 'object' && !Array.isArray(value)
    : schema.type === 'array' ? Array.isArray(value)
      : schema.type === 'integer' ? Number.isSafeInteger(value) : typeof value === schema.type;
  ensure(validType, 'INVALID_INPUT', `Expected ${schema.type}.`, { path });
  if (schema.enum) ensure(schema.enum.includes(value), 'INVALID_INPUT', 'Value is not in the allowed enumeration.', { path, allowed: schema.enum });
  if (schema.type === 'string') {
    ensure(value.length >= (schema.minLength ?? 0) && (schema.minLength !== 1 || value.trim().length > 0), 'INVALID_INPUT', 'Text cannot be empty.', { path });
    ensure(value.length <= (schema.maxLength ?? Infinity), 'INPUT_TOO_LARGE', 'Text exceeds the field limit.', { path });
    if (schema.pattern) ensure(new RegExp(schema.pattern).test(value), 'INVALID_INPUT', 'Text does not match the required format.', { path });
  } else if (schema.type === 'integer') {
    ensure(value >= (schema.minimum ?? -Infinity) && value <= (schema.maximum ?? Infinity), 'INVALID_INPUT', 'Integer is out of range.', { path });
  } else if (schema.type === 'array') {
    ensure(value.length >= (schema.minItems ?? 0), 'INVALID_INPUT', 'Array has too few items.', { path });
    ensure(value.length <= (schema.maxItems ?? Infinity), 'INVALID_INPUT', 'Array exceeds the item limit.', { path });
    if (schema.uniqueItems) ensure(new Set(value.map(v => JSON.stringify(v))).size === value.length, 'INVALID_INPUT', 'Array items must be unique.', { path });
    for (const [i, item] of value.entries()) validate(item, schema.items, `${path}[${i}]`);
  } else if (schema.type === 'object') {
    ensure(Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null, 'INVALID_INPUT', 'Expected a plain JSON object.', { path });
    for (const key of schema.required ?? []) ensure(Object.hasOwn(value, key), 'INVALID_INPUT', 'Required field is missing.', { path: `${path}.${key}` });
    for (const [key, item] of Object.entries(value)) {
      ensure(Object.hasOwn(schema.properties, key), 'INVALID_INPUT', 'Unknown field.', { path: `${path}.${key}` });
      validate(item, schema.properties[key], `${path}.${key}`);
    }
  }
}

function checkJson(value) {
  const seen = new Set();
  function visit(current, path, depth = 0) {
    ensure(depth <= 64, 'INVALID_INPUT', 'Input nesting exceeds the supported contract depth.', { path });
    if (typeof current === 'string') ensure(Buffer.byteLength(current) <= LIMITS.textBytes, 'INPUT_TOO_LARGE', 'Text exceeds 64 KiB.', { path });
    else if (current !== null && typeof current === 'object') {
      ensure(!seen.has(current), 'INVALID_INPUT', 'Cyclic input is not JSON.', { path });
      seen.add(current);
      for (const [key, item] of Object.entries(current)) visit(item, `${path}.${key}`, depth + 1);
      seen.delete(current);
    } else ensure(current === null || typeof current === 'boolean' || (typeof current === 'number' && Number.isFinite(current)), 'INVALID_INPUT', 'Input must be JSON.', { path });
  }
  visit(value, '$');
  ensure(Buffer.byteLength(JSON.stringify(value)) <= LIMITS.requestBytes, 'INPUT_TOO_LARGE', 'Request exceeds 1 MiB.');
}

// Envelope and action data are checked separately so no unrestricted object can sneak through the data schema.
export function validateExecute(request) {
  checkJson(request);
  const envelope = { ...request, data: {} };
  validate(envelope, object({ action: id, requirementId: id, expectedRevision: integer, requestId: id,
    projection: enumeration('full', 'compact'), data: object({}) }, ['action', 'requestId', 'data']), '$');
  validate(request.data, getContract(request.action).schema, '$.data');
  if (request.action === 'create_requirement') {
    ensure(request.requirementId === undefined && request.expectedRevision === undefined, 'INVALID_INPUT', 'Creation does not take a requirement id or revision.');
  } else {
    ensure(request.requirementId && request.expectedRevision !== undefined, 'INVALID_INPUT', 'Mutation requires requirementId and expectedRevision.');
  }
  if (request.action === 'record_verification' && request.data.result === 'not_applicable') ensure(request.data.reason?.trim(), 'INVALID_INPUT', 'N/A verification needs a reason.');
  if (request.action === '_reserve_attempt' && request.data.executionMode !== 'workflow') ensure(request.data.childSessionId, 'INVALID_INPUT', 'Spawn reservations require a native child id.');
  if (request.action === '_settle_attempt') ensure(Buffer.byteLength(request.data.output) <= LIMITS.outputBytes, 'INPUT_TOO_LARGE', 'Inline execution output exceeds 32 KiB; save the full output first.');
  if (request.data.ownedPaths !== undefined) normalizeScopeList(request.data.ownedPaths, '$.data.ownedPaths');
  if (request.data.forbiddenPaths !== undefined) normalizeScopeList(request.data.forbiddenPaths, '$.data.forbiddenPaths');
  if (Array.isArray(request.data.initialStories)) {
    request.data.initialStories.forEach((st, idx) => {
      if (st.ownedPaths !== undefined) normalizeScopeList(st.ownedPaths, `$.data.initialStories[${idx}].ownedPaths`);
      if (st.forbiddenPaths !== undefined) normalizeScopeList(st.forbiddenPaths, `$.data.initialStories[${idx}].forbiddenPaths`);
    });
  }
  if (Array.isArray(request.data.tracks)) {
    request.data.tracks.forEach((tr, idx) => {
      if (tr.targetPaths !== undefined) normalizeScopeList(tr.targetPaths, `$.data.tracks[${idx}].targetPaths`);
    });
  }
  validateVisualBriefSemantics(request.data.visualBrief, '$.data.visualBrief');
  if (request.data.artifact?.visualBrief) validateVisualBriefSemantics(request.data.artifact.visualBrief, '$.data.artifact.visualBrief');
  return request;
}

export function validateVisualBriefSemantics(brief, pathPrefix = '$.data.visualBrief') {
  if (!brief) return;
  const nodeIds = new Set();
  for (const [idx, node] of brief.nodes.entries()) {
    ensure(!nodeIds.has(node.id), 'INVALID_INPUT', 'Visual brief node ids must be unique.', { path: `${pathPrefix}.nodes[${idx}].id`, id: node.id });
    nodeIds.add(node.id);
    if (node.ref?.type === 'file') {
      ensure(!node.ref.id.includes('\0') && !node.ref.id.includes('\\') && !node.ref.id.startsWith('/') && !node.ref.id.startsWith('~') && !/^[a-zA-Z]:/.test(node.ref.id) && !node.ref.id.split('/').includes('..'),
        'INVALID_INPUT', 'Visual brief file anchor must be a safe workspace-relative path.', { path: `${pathPrefix}.nodes[${idx}].ref.id` });
    }
  }
  const seenEdges = new Set();
  for (const [idx, edge] of (brief.edges ?? []).entries()) {
    ensure(nodeIds.has(edge.from), 'INVALID_INPUT', 'Visual brief edge.from does not match any node id.', { path: `${pathPrefix}.edges[${idx}].from`, from: edge.from });
    ensure(nodeIds.has(edge.to), 'INVALID_INPUT', 'Visual brief edge.to does not match any node id.', { path: `${pathPrefix}.edges[${idx}].to`, to: edge.to });
    ensure(edge.from !== edge.to, 'INVALID_INPUT', 'Visual brief edge cannot point to itself.', { path: `${pathPrefix}.edges[${idx}]`, id: edge.from });
    const edgeKey = `${edge.from}->${edge.to}:${edge.kind}`;
    ensure(!seenEdges.has(edgeKey), 'INVALID_INPUT', 'Duplicate visual brief edge.', { path: `${pathPrefix}.edges[${idx}]` });
    seenEdges.add(edgeKey);
  }
  for (const [idx, link] of (brief.causalLinks ?? []).entries()) {
    for (const refId of link.nodeIds ?? []) {
      ensure(nodeIds.has(refId), 'INVALID_INPUT', 'Causal link nodeId does not match any node id.', { path: `${pathPrefix}.causalLinks[${idx}].nodeIds`, id: refId });
    }
  }
  for (const [idx, item] of (brief.spine ?? []).entries()) {
    if (item.nodeId !== undefined) {
      ensure(nodeIds.has(item.nodeId), 'INVALID_INPUT', 'Spine step nodeId does not match any node id.', { path: `${pathPrefix}.spine[${idx}].nodeId`, id: item.nodeId });
    }
    for (const [aIdx, anchor] of (item.anchors ?? []).entries()) {
      if (anchor.type === 'file') {
        ensure(!anchor.id.includes('\0') && !anchor.id.includes('\\') && !anchor.id.startsWith('/') && !anchor.id.startsWith('~') && !/^[a-zA-Z]:/.test(anchor.id) && !anchor.id.split('/').includes('..'),
          'INVALID_INPUT', 'Visual brief file anchor must be a safe workspace-relative path.', { path: `${pathPrefix}.spine[${idx}].anchors[${aIdx}].id` });
      }
    }
  }
}

export function validateActor(actor) {
  validate(actor, object({ kind: enumeration('user', 'agent', 'runtime'), sessionId: id, commandId: id }, ['kind', 'sessionId']), '$.actor');
  return actor;
}

export function getRunContract(action) {
  ensure(['dispatch', 'cancel', 'reconcile', 'wait', 'verify', 'autopilot', 'autopilot_stop'].includes(action), 'UNKNOWN_ACTION', 'Unknown Keystone run action.');
  const schema = action === 'wait' ? object({ afterRevision: { type: 'integer', minimum: 0 },
    timeoutMs: { type: 'integer', minimum: 0, maximum: 30000 } }, ['afterRevision'])
    : action === 'dispatch' ? object({ taskId: id, seat: seatSpecSchema }, ['taskId'])
      : action === 'verify' ? object({
        targetType: enumeration('task', 'stage', 'story', 'requirement', 'integration'),
        targetId: id, check: text, criterionId: id, command: text, args: texts,
        timeoutMs: { type: 'integer', minimum: 1000, maximum: 600000 },
      }, ['targetType', 'targetId'])
        : action === 'autopilot' ? object({
          storyId: id, mode: enumeration('step', 'until_checkpoint'),
          maxSteps: { type: 'integer', minimum: 1, maximum: 50 },
          maxRetries: { type: 'integer', minimum: 0, maximum: 5 },
          autoProvisionWorktree: boolean, autoReview: boolean,
          verifyCommand: text, verifyTimeoutMs: { type: 'integer', minimum: 1000, maximum: 600000 },
          complexityTier: enumeration('fast', 'standard', 'teamwork'),
          workerSeat: seatSpecSchema, reviewerSeat: seatSpecSchema,
        }, [])
          : action === 'autopilot_stop' ? object({ runId: id }, [])
            : object({ attemptId: id }, action === 'cancel' ? ['attemptId'] : []);
  return { action, schema: structuredClone(schema) };
}

export function validateRunRequest(request) {
  const action = request?.action;
  const data = getRunContract(action).schema;
  const envelopeOptional = ['wait', 'verify', 'autopilot', 'autopilot_stop'].includes(action);
  validate(request, object({ action: enumeration('dispatch', 'cancel', 'reconcile', 'wait', 'verify', 'autopilot', 'autopilot_stop'), requirementId: id,
    requestId: id, expectedRevision: integer, data }, ['action', 'requirementId', 'data',
    ...(envelopeOptional ? [] : ['requestId', 'expectedRevision'])]), '$');
  return request;
}

export function validateQuery(request) {
  validate(request, object({ view: enumeration('overview', 'requirement', 'context', 'history', 'events', 'relations', 'insight', 'readiness', 'workspaces', 'contract', 'templates', 'trace', 'artifact', 'attempt', 'report', 'conductor', 'diff', 'learning_proposal'),
    requirementId: id, storyId: id, stageId: id, taskId: id, artifactId: id, attemptId: id, reportId: id, action: id,
    workspaceId: id, path: text,
    kind: relationQueryKinds, fromType: relationTypes, toType: relationTypes,
    workspaceRoot: text, scope: enumeration('workspace', 'all'), archive: enumeration('exclude', 'include', 'only'),
    status: enumeration('active', 'paused', 'delivered', 'cancelled'),
    offset: { type: 'integer', minimum: 0 }, limit: { type: 'integer', minimum: 1, maximum: 100 },
    parts: { type: 'array', items: enumeration('summary', 'status', 'graph', 'coverage', 'timeline'), minItems: 1, uniqueItems: true } }, ['view']), '$');
  if (request.view === 'readiness') {
    const allowed = ['view', 'requirementId', 'storyId', 'stageId', 'taskId', 'offset', 'limit'];
    for (const key of Object.keys(request)) ensure(allowed.includes(key), 'INVALID_INPUT', 'Field does not apply to readiness.', { field: key });
    ensure(!(request.stageId && request.taskId), 'INVALID_INPUT', 'readiness stageId and taskId are mutually exclusive.');
  }
  if (request.view !== 'readiness') ensure(request.stageId === undefined, 'INVALID_INPUT', 'stageId only applies to readiness.');
  if (request.view !== 'diff') {
    ensure(request.path === undefined, 'INVALID_INPUT', 'path only applies to diff.');
    ensure(request.workspaceId === undefined, 'INVALID_INPUT', 'workspaceId only applies to diff.');
  }
  if (['requirement', 'context', 'history', 'events', 'relations', 'insight', 'readiness', 'trace', 'artifact', 'attempt', 'report', 'conductor', 'diff'].includes(request.view)) ensure(request.requirementId, 'INVALID_INPUT', 'Query requires requirementId.');
  if (['artifact', 'attempt', 'report'].includes(request.view)) ensure(request[`${request.view}Id`], 'INVALID_INPUT', 'Detail query requires the exact object id.');
  if (request.view === 'workspaces') ensure(!request.requirementId, 'INVALID_INPUT', 'Workspace discovery does not take a requirementId.');
  if (request.view !== 'overview') for (const key of ['workspaceRoot', 'scope', 'archive', 'status']) {
    ensure(request[key] === undefined, 'INVALID_INPUT', 'Workspace and archive filters only apply to the overview.', { field: key });
  }
  if (request.scope === 'all' && request.workspaceRoot !== undefined) ensure(false, 'INVALID_INPUT', 'scope=all cannot be combined with workspaceRoot.');
  return request;
}
