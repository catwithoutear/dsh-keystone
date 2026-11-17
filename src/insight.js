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
    timeline: events.events.map(event => ({ seq: event.seq, eventId: event.eventId, type: event.type,
      action: event.payload?.action ?? null,
      revision: event.revision, occurredAt: event.occurredAt, recordedAt: event.recordedAt,
      actor: { kind: event.actor?.kind, sessionId: event.actor?.sessionId },
      entityType: event.payload?.entityType ?? null, entityId: event.payload?.entityId ?? null,
      reason: event.payload?.reason ?? null })),
  };
}
