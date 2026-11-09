import { randomUUID } from 'node:crypto';
import { ensure } from './errors.js';

const now = () => new Date().toISOString();
const OWNERS = new Set(['requirement', 'story', 'task']);

export function activeCriteria(r, ownerType, ownerId) {
  return (r.criteria ?? []).filter(criterion => criterion.ownerType === ownerType && criterion.ownerId === ownerId
    && criterion.status === 'active').sort((a, b) => a.position - b.position || a.kind.localeCompare(b.kind)
    || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}

export function criterionById(r, id) {
  return (r.criteria ?? []).find(criterion => criterion.id === id) ?? null;
}

export function syncOwnerCriteria(r, ownerType, owner, kind, ids = []) {
  ensure(OWNERS.has(ownerType), 'INVALID_INPUT', 'Unknown criterion owner type.', { ownerType });
  const texts = owner[kind] ?? [];
  ensure(Array.isArray(texts), 'INVALID_INPUT', 'Criteria must be an array.', { ownerType, kind });
  ensure(ids.length === 0 || ids.length === texts.length, 'INVALID_INPUT', 'Criterion ids must align with criterion text.', { ownerType, ownerId: owner.id, kind });
  r.criteria ??= [];
  const existing = activeCriteria(r, ownerType, owner.id).filter(criterion => criterion.kind === kind);
  const used = new Set();
  let position = 0;
  for (const [index, text] of texts.entries()) {
    const id = ids[index];
    const matched = id ? existing.find(criterion => !used.has(criterion.id) && criterion.id === id)
      : existing.find(criterion => !used.has(criterion.id) && criterion.text === text);
    ensure(!id || matched, 'NOT_FOUND', 'Criterion id does not belong to this owner or is removed.', { ownerType, ownerId: owner.id, kind, criterionId: id });
    if (matched) {
      used.add(matched.id); matched.position = position++; matched.updatedAt = now();
      if (matched.text !== text) { matched.text = text; matched.revision++; }
    } else {
      r.criteria.push({ id: randomUUID(), ownerType, ownerId: owner.id, kind, text, revision: 1,
        status: 'active', position: position++, createdAt: now(), updatedAt: now() });
    }
  }
  for (const criterion of existing) {
    if (used.has(criterion.id)) continue;
    criterion.status = 'removed'; criterion.revision++; criterion.updatedAt = now();
    for (const relation of r.relations ?? []) {
      if (relation.kind === 'implements' && relation.toType === 'criterion' && relation.toId === criterion.id
        && relation.status === 'active') {
        relation.status = 'removed'; relation.revision++; relation.updatedAt = now(); relation.removedReason = 'Criterion removed';
      }
    }
  }
}

export function syncOwner(r, ownerType, owner, ids = {}) {
  syncOwnerCriteria(r, ownerType, owner, 'acceptance', ids.acceptance ?? []);
  syncOwnerCriteria(r, ownerType, owner, 'qualityChecks', ids.quality ?? []);
}

export function normalizeAggregateCriteria(r) {
  if (Array.isArray(r.criteria)) return false;
  r.acceptance ??= []; r.qualityChecks ??= [];
  for (const story of r.stories ?? []) { story.acceptance ??= []; story.qualityChecks ??= []; }
  for (const task of r.tasks ?? []) { task.acceptance ??= []; task.qualityChecks ??= []; }
  r.criteria = [];
  syncOwner(r, 'requirement', r);
  for (const story of r.stories ?? []) syncOwner(r, 'story', story);
  for (const task of r.tasks ?? []) syncOwner(r, 'task', task);
  return true;
}


export function normalizeStageMetadata(r) {
  let changed = false;
  for (const stage of r.stages ?? []) {
    if (stage.definitionKey === undefined) { stage.definitionKey = stage.stageKey; changed = true; }
    if (stage.templateId === undefined) { stage.templateId = r.template.id; changed = true; }
    if (stage.templateVersion === undefined) { stage.templateVersion = r.template.version; changed = true; }
    if (!Array.isArray(stage.checkDefinitions)) {
      stage.checkDefinitions = (stage.checks ?? []).map((text, position) => ({ id: `${r.template.id}:${r.template.version}:${stage.stageKey}:${position}`, text, position }));
      changed = true;
    }
  }
  return changed;
}


export function normalizeAggregateVerifications(r) {
  let changed = false;
  for (const verification of r.verifications ?? []) {
    if (verification.criterionId || !['requirement', 'story', 'task'].includes(verification.targetType)) continue;
    const matches = activeCriteria(r, verification.targetType, verification.targetId)
      .filter(criterion => criterion.text === verification.check);
    if (matches.length === 0) continue;
    // A text-only legacy verification cannot distinguish duplicate criterion text.
    // Attach it to the first active criterion so later explicit evidence can supersede it.
    verification.criterionId = matches[0].id;
    verification.criterionRevision = matches[0].revision;
    changed = true;
  }
  return changed;
}
