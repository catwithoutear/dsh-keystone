import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { fixture } from './host-fixtures.js';

// An idempotent fact receipt is historical; a live holder must retain newer links.
test('replayed coordination diagnostics do not erase a later child binding in the live holder', async t => {
  const f = await fixture(t);
  const { task } = await f.readyTask();
  const requirement = await f.read();
  const entry = f.service.entry(f.root);
  const reserved = entry.engine.execute({
    action: '_reserve_attempt', requirementId: requirement.id,
    expectedRevision: requirement.revision, requestId: randomUUID(),
    data: { taskId: task.id, parentSessionId: f.leader.id, projectRoot: f.root,
      provider: 'spawn', executionMode: 'workflow', cwd: f.root, baseline: {} },
  }, { kind: 'runtime', sessionId: f.leader.id });
  const record = { entry, requirementId: requirement.id, attempt: reserved.result.entity };
  const runtime = f.service.runtime;
  const diagnostic = { coordinationError: 'TEAM_TASK_CHANGED: coordination could not be applied' };
  runtime.linkDelegation(record, diagnostic);
  runtime.linkDelegation(record, { workflowRunId: 'native-workflow', childSessionId: 'native-child' });
  const before = await f.read();
  runtime.linkDelegation(record, diagnostic);
  const after = await f.read();
  assert.equal(after.revision, before.revision, 'replaying the same fact adds no transaction');
  assert.equal(after.attempts[0].childSessionId, 'native-child');
  assert.equal(record.attempt.childSessionId, 'native-child', 'the holder must keep the current child identity');
  assert.equal(record.attempt.workflowRunId, 'native-workflow');
});
