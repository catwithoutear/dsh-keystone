export const EVENT_SCHEMA_VERSION = 1;
export const LEGACY_EVENT_SCHEMA_VERSION = 0;

const TYPES = Object.freeze({
  create_requirement: 'requirement.created',
  update_requirement: 'requirement.updated',
  add_story: 'story.added',
  update_story: 'story.updated',
  add_dependency: 'dependency.added',
  add_relation: 'relation.added',
  remove_relation: 'relation.removed',
  add_task: 'task.added',
  update_task: 'task.updated',
  scaffold_audit: 'stage.audit_scaffolded',
  acknowledge_task: 'task.reassessed',
  start_stage: 'stage.started',
  skip_stage: 'stage.skipped',
  reopen_stage: 'stage.reopened',
  refresh_stage: 'report.refreshed',
  register_artifact: 'artifact.registered',
  review_design: 'design.reviewed',
  record_verification: 'verification.recorded',
  submit_task: 'task.submitted',
  review_task: 'task.reviewed',
  report_stage: 'report.recorded',
  conclude_stage: 'stage.concluded',
  advance_stage: 'stage.advanced',
  checkpoint_decide: 'gate.decided',
  record_issue: 'issue.recorded',
  resolve_issue: 'issue.resolved',
  record_decision: 'decision.recorded',
  bind_workspace: 'workspace.bound',
  provision_workspace: 'workspace.provisioned',
  queue_integration: 'integration.queued',
  record_integration: 'integration.recorded',
  complete_story: 'story.completed',
  deliver_requirement: 'requirement.delivered',
  cancel_requirement: 'requirement.cancelled',
  cancel_task: 'task.cancelled',
  transfer_leader: 'leader.transferred',
  cancel: 'attempt.cancellation_requested',
  reconcile: 'attempt.reconciliation_requested',
  _reserve_attempt: 'attempt.reserved',
  _link_delegation: 'attempt.delegation_linked',
  _attempt_status: 'attempt.status_changed',
  _settle_attempt: 'attempt.settled',
  _record_host_verification: 'verification.host_recorded',
  _stale_integration: 'integration.staled',
  _purge_archive: 'archive.purged',
});

export function eventType(action, data = {}) {
  if (action === 'set_paused') return data.paused ? 'requirement.paused' : 'requirement.resumed';
  if (action === 'set_archived') return data.archived ? 'requirement.archived' : 'requirement.unarchived';
  if (action === 'cancel_requirement') return data.archive ? 'requirement.cancelled_and_archived' : 'requirement.cancelled';
  return TYPES[action] ?? `action.${action}`;
}

export function eventPayload(request, entityType, entity, before) {
  return {
    action: request.action,
    entityType,
    entityId: entity.id,
    before,
    after: entity,
    reason: request.data?.reason ?? request.data?.summary ?? null,
  };
}
