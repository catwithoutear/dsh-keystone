import { PUBLIC_ACTIONS, USER_ACTIONS, INTERNAL_ACTIONS } from './contracts.js';
import { eventType } from './events.js';

// Shared byte clipping keeps Host descriptions and their Tool presentation aligned.
export function clipBytes(text, maxBytes) {
  if (text == null) return null;
  const value = String(text);
  if (Buffer.byteLength(value) <= maxBytes) return value;
  let low = 0, high = value.length;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (Buffer.byteLength(value.slice(0, middle)) <= maxBytes) low = middle;
    else high = middle - 1;
  }
  if (low > 0 && value.charCodeAt(low - 1) >= 0xD800 && value.charCodeAt(low - 1) <= 0xDBFF) low--;
  return value.slice(0, low);
}

const EVENT_TYPES = new Set([...PUBLIC_ACTIONS, ...USER_ACTIONS, ...INTERNAL_ACTIONS, 'cancel', 'reconcile']
  .flatMap(action => [eventType(action, { paused: true, archived: true }), eventType(action, { paused: false, archived: false })]));
const REF_COLLECTIONS = { requirement: null, story: 'stories', stage: 'stages', task: 'tasks', artifact: 'artifacts',
  attempt: 'attempts', report: 'reports', checkpoint: 'checkpoints', issue: 'issues', decision: 'decisions',
  criterion: 'criteria', verification: 'verifications', integration: 'integrations', workspace: 'workspaces', relation: 'relations' };
const STATES = new Set(['planned', 'pending', 'active', 'paused', 'submitted', 'accepted', 'cancelled', 'completed', 'skipped',
  'waiting_confirmation', 'ready_for_integration', 'dispatching', 'running', 'cancelling', 'unknown', 'failed',
  'interrupted', 'queued', 'integrated', 'superseded', 'stale', 'delivered', 'removed', 'open', 'resolved']);
const oneOf = (value, values) => values.includes(value) ? value : null;
const historicalText = value => typeof value === 'string' ? value : null;
const array = value => Array.isArray(value) ? value : [];
const textMetadata = (original, clipped) => ({ totalBytes: original == null ? 0 : Buffer.byteLength(original),
  truncated: original !== clipped });

function eventIndex(requirement) {
  return new Map(Object.entries(REF_COLLECTIONS).map(([type, collection]) => [type,
    new Map((collection ? requirement[collection] ?? [] : [requirement]).map(value => [value.id, value]))]));
}

function buildEventDescription(event, index, detailQuery) {
  const payload = event.payload ?? {};
  // Only an exact, nonempty string identity can own historical attributes or links.
  const hasEntityId = typeof payload.entityId === 'string' && payload.entityId.length > 0;
  const after = hasEntityId && payload.after?.id === payload.entityId ? payload.after : null;
  const before = hasEntityId && payload.before?.id === payload.entityId ? payload.before : null;
  const title = historicalText(after?.title);
  // reason is the producer's explicit request reason/summary. task.summary may
  // describe an earlier submission, notably on review/cancel/reassessment events.
  const ownSummary = payload.action === 'review_task' ? after?.review?.summary
    : payload.action === 'review_design' ? after?.designReview?.notes
      : payload.action === 'resolve_issue' ? after?.resolution
        : ['submit_task', 'report_stage', 'complete_story'].includes(payload.action) ? after?.summary : null;
  const summary = historicalText(payload.reason) ?? historicalText(ownSummary);
  const decision = payload.action === 'review_task' ? after?.review?.decision
    : payload.action === 'review_design' ? after?.designReview?.decision : after?.decision;
  const titleAtEvent = clipBytes(title, 256);
  const summaryAtEvent = clipBytes(summary, 512);
  const description = { reasonKey: event.schemaVersion === 0 || event.type === 'legacy.history' ? 'event.legacy'
    : EVENT_TYPES.has(event.type) ? 'event.recorded' : 'event.unknown',
    params: { statusBefore: STATES.has(before?.status) ? before.status : null,
      statusAtEvent: STATES.has(after?.status) ? after.status : null,
      versionBefore: Number.isSafeInteger(before?.version) ? before.version : null,
      versionAtEvent: Number.isSafeInteger(after?.version) ? after.version : null,
      decision: oneOf(decision, ['pending', 'deferred', 'approved', 'changes_requested', 'accepted']),
      result: oneOf(after?.result, ['passed', 'failed', 'not_run', 'not_applicable']),
      basis: oneOf(after?.basis, ['agent_report', 'tool_run', 'ci_run', 'review', 'user_acceptance', 'external_record', 'host_run']) },
    titleAtEvent, summaryAtEvent };
  const refs = new Map();
  const add = (type, id) => {
    if (typeof type !== 'string' || !Object.hasOwn(REF_COLLECTIONS, type) || typeof id !== 'string' || !id) return;
    const key = `${type}:${id}`;
    if (refs.has(key)) return;
    const current = index.get(type).get(id);
    const original = historicalText(current?.title ?? current?.text);
    const title = clipBytes(original, 256);
    refs.set(key, { type, id, title, available: Boolean(current), titleBytes: original == null ? 0 : Buffer.byteLength(original),
      titleTruncated: original !== title });
  };
  const extract = value => {
    if (!value || typeof value !== 'object') return;
    for (const type of Object.keys(REF_COLLECTIONS)) {
      add(type, value[`${type}Id`]);
      for (const id of array(value[`${type}Ids`])) add(type, id);
    }
    for (const prefix of ['target', 'from', 'to', 'owner']) add(value[`${prefix}Type`], value[`${prefix}Id`]);
  };
  add(payload.entityType, payload.entityId);
  add('requirement', event.requirementId);
  // Only explicit links on the event's entity are used. In particular, do not
  // traverse requirement.attempts or attempt.inputContext to guess a selected target.
  for (const value of [after, before]) {
    extract(value);
    if (payload.entityType === 'artifact') { add('artifact', value?.supersedes); add('artifact', value?.designRenderOf); }
    if (payload.entityType === 'task') {
      for (const id of array(value?.submittedArtifactIds)) add('artifact', id);
      for (const id of array(value?.dependencies)) add('task', id);
      if (payload.action === 'review_task') {
        extract(value?.review);
        for (const check of array(value?.review?.checks)) add('criterion', check?.criterionId);
      }
    }
    if (payload.entityType === 'story') for (const dependency of array(value?.dependencies)) add('story', dependency?.storyId);
    if (payload.entityType === 'stage') extract(value?.completionBasis);
    if (payload.entityType === 'requirement' && payload.action === 'deliver_requirement') extract(value?.deliveryResult);
  }
  return { description, descriptionTruncation: { titleAtEvent: textMetadata(title, titleAtEvent),
    summaryAtEvent: textMetadata(summary, summaryAtEvent) },
    refs: { items: [...refs.values()].slice(0, 20), total: refs.size, truncated: refs.size > 20, detailQuery } };
}

const countBy = (items, key) => items.reduce((counts, item) => {
  const value = typeof key === 'function' ? key(item) : item[key];
  counts[value] = (counts[value] ?? 0) + 1;
  return counts;
}, {});

function node(type, value, parentId = null) {
  return { id: value.id, type, title: value.title ?? value.text ?? value.summary ?? null,
    status: value.status ?? null, version: value.version ?? value.revision ?? null, parentId };
}

export function buildInsight({ requirement, events, trace, relations, generatedAt = new Date().toISOString() }) {
  const index = eventIndex(requirement);
  const criteria = trace.rows;
  const activeRelations = relations.relations.filter(relation => relation.status === 'active');
  const nodes = [node('requirement', requirement)];
  for (const story of requirement.stories) nodes.push(node('story', story, requirement.id));
  for (const stage of requirement.stages) nodes.push(node('stage', stage, stage.storyId ?? requirement.id));
  for (const task of requirement.tasks) nodes.push(node('task', task, task.stageId));
  for (const criterion of (requirement.criteria ?? []).filter(item => item.status === 'active')) {
    nodes.push({ id: criterion.id, type: 'criterion', title: criterion.text, status: criterion.status,
      version: criterion.revision, parentId: criterion.ownerId, ownerType: criterion.ownerType,
      kind: criterion.kind });
  }
  const nodeById = new Map(nodes.map(item => [item.id, item]));
  const edges = activeRelations.map(relation => ({ id: relation.id, kind: relation.kind,
    from: relation.fromId, to: relation.toId, status: relation.status, condition: relation.condition,
    reason: relation.reason ?? null, revision: relation.revision, derived: false,
    fromType: relation.fromType, toType: relation.toType }));
  for (const story of requirement.stories) edges.push({ id: `contains:${requirement.id}:${story.id}`,
    kind: 'contains', from: requirement.id, to: story.id, status: 'active', condition: null, reason: null,
    revision: null, fromType: 'requirement', toType: 'story', derived: true });
  for (const stage of requirement.stages) edges.push({ id: `contains:${stage.storyId ?? requirement.id}:${stage.id}`,
    kind: 'contains', from: stage.storyId ?? requirement.id, to: stage.id, status: 'active', condition: null,
    reason: null, revision: null, fromType: stage.storyId ? 'story' : 'requirement', toType: 'stage', derived: true });
  for (const task of requirement.tasks) edges.push({ id: `contains:${task.stageId}:${task.id}`,
    kind: 'contains', from: task.stageId, to: task.id, status: 'active', condition: null, reason: null,
    revision: null, fromType: 'stage', toType: 'task', derived: true });
  for (const criterion of (requirement.criteria ?? []).filter(item => item.status === 'active')) {
    edges.push({ id: `contains:${criterion.ownerId}:${criterion.id}`, kind: 'contains',
      from: criterion.ownerId, to: criterion.id, status: 'active', condition: null, reason: null,
      revision: null, fromType: criterion.ownerType, toType: 'criterion', derived: true });
  }

  const evidence = {
    currentPassedChecks: 0, currentOther: 0, stale: 0, missing: 0, cancelled: 0,
  };
  for (const row of criteria) {
    if (row.targetStatus === 'cancelled') evidence.cancelled++;
    else if (row.current && row.result === 'passed') evidence.currentPassedChecks++;
    else if (row.current) evidence.currentOther++;
    else if (row.result === 'missing') evidence.missing++;
    else evidence.stale++;
  }
  const openIssues = requirement.issues.filter(issue => issue.status === 'open');
  const activeAttempts = requirement.attempts.filter(attempt => ['dispatching', 'running', 'cancelling', 'unknown'].includes(attempt.status));
  const activeRelationsByKind = countBy(activeRelations, 'kind');
  return {
    schemaVersion: 1,
    requirementId: requirement.id,
    requirementRevision: requirement.revision,
    generatedAt,
    summary: {
      stories: countBy(requirement.stories, 'status'),
      stages: countBy(requirement.stages, 'status'),
      tasks: countBy(requirement.tasks, 'status'),
      criteria: { total: criteria.length, ...evidence },
      relations: { total: activeRelations.length, byKind: activeRelationsByKind },
      events: { total: events.total, returned: events.events.length, hasMore: events.hasMore,
        nextOffset: events.nextOffset, offset: events.offset ?? 0, limit: events.limit ?? events.events.length },
      issues: { openBlocking: openIssues.filter(issue => issue.severity === 'blocking').length,
        openAdvisory: openIssues.filter(issue => issue.severity !== 'blocking').length },
    },
    status: {
      lifecycle: { requirement: requirement.status, stories: countBy(requirement.stories, 'status'),
        stages: countBy(requirement.stages, 'status'), tasks: countBy(requirement.tasks, 'status') },
      execution: { activeAttempts: activeAttempts.length, activeTasks: requirement.tasks.filter(task => task.status === 'running').length },
      evidence,
      integration: countBy(requirement.integrations, 'status'),
      delivery: { kind: requirement.delivery?.kind ?? null, target: requirement.delivery?.target ?? null,
        status: requirement.deliveryResult ? 'recorded' : 'not_recorded' },
      risk: { openBlocking: openIssues.filter(issue => issue.severity === 'blocking').length,
        openAdvisory: openIssues.filter(issue => issue.severity !== 'blocking').length },
    },
    graph: { nodes, edges: edges.filter(edge => nodeById.has(edge.from) && nodeById.has(edge.to)) },
    coverage: criteria.map(row => ({ criterionId: row.criterionId ?? null, criterionRevision: row.criterionRevision ?? null,
      scope: row.scope, targetId: row.targetId, storyId: row.storyId, taskId: row.taskId,
      check: row.check, checkTruncated: row.checkTruncated ?? false, result: row.result, current: row.current,
      basis: row.basis, verificationId: row.verificationId, verifiedVersion: row.verifiedVersion ?? null,
      currentVersion: row.currentVersion, targetStatus: row.targetStatus ?? null,
      coveredBy: row.coveredBy ?? [] })),
    timeline: events.events.map((event, position) => ({ seq: event.seq, eventId: event.eventId, type: event.type,
      action: event.payload?.action ?? null,
      revision: event.revision, occurredAt: event.occurredAt, recordedAt: event.recordedAt,
      actor: { kind: event.actor?.kind, sessionId: event.actor?.sessionId },
      entityType: event.payload?.entityType ?? null, entityId: event.payload?.entityId ?? null,
      reason: event.payload?.reason ?? null,
      ...buildEventDescription(event, index, { view: 'events', requirementId: requirement.id,
        offset: (events.offset ?? 0) + position, limit: 1 }) })),
  };
}
