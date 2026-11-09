import { randomUUID } from 'node:crypto';

const now = () => new Date().toISOString();
export const RELATION_KINDS = Object.freeze(['depends_on', 'implements', 'references', 'contract_with', 'blocks', 'supersedes']);
const ACTIVE = 'active';

export function activeRelations(r, { kind, fromType, fromId, toType, toId } = {}) {
  return (r.relations ?? []).filter(relation => relation.status === ACTIVE
    && (!kind || relation.kind === kind) && (!fromType || relation.fromType === fromType)
    && (!fromId || relation.fromId === fromId) && (!toType || relation.toType === toType)
    && (!toId || relation.toId === toId));
}

export function storyDependencies(r, story) {
  if (!story) return [];
  if (!Array.isArray(r.relations)) return story.dependencies ?? [];
  return activeRelations(r, { kind: 'depends_on', fromType: 'story', fromId: story.id })
    .map(relation => ({ storyId: relation.toId, ...(relation.condition?.stageKey ? { stageKey: relation.condition.stageKey } : {}) }));
}

export function taskDependencies(r, task) {
  if (!Array.isArray(r.relations)) return task.dependencies ?? [];
  return activeRelations(r, { kind: 'depends_on', fromType: 'task', fromId: task.id }).map(relation => relation.toId);
}

export function relationRecord({ kind, fromType, fromId, toType, toId, condition = null, reason = null }) {
  return { id: `relation-${randomUUID()}`, kind, fromType, fromId, toType, toId,
    condition, status: ACTIVE, reason, revision: 1, createdAt: now(), updatedAt: now() };
}

export function normalizeAggregateRelations(r) {
  if (Array.isArray(r.relations)) return false;
  r.relations = [];
  for (const story of r.stories ?? []) {
    for (const dependency of story.dependencies ?? []) {
      r.relations.push(relationRecord({ kind: 'depends_on', fromType: 'story', fromId: story.id,
        toType: 'story', toId: dependency.storyId, condition: dependency.stageKey ? { stageKey: dependency.stageKey } : null,
        reason: 'Migrated structural dependency' }));
    }
  }
  for (const task of r.tasks ?? []) {
    for (const dependency of task.dependencies ?? []) {
      r.relations.push(relationRecord({ kind: 'depends_on', fromType: 'task', fromId: task.id,
        toType: 'task', toId: dependency, condition: null, reason: 'Migrated structural dependency' }));
    }
  }
  return true;
}

