import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './host-fixtures.js';
import { LIMITS, teamFinalizationNotice } from '../src/contracts.js';

for (const [name, original] of [
  ['ASCII', 'E'.repeat(LIMITS.textBytes)],
  ['multibyte UTF-8', '界'.repeat(Math.floor(LIMITS.textBytes / 3)) + 'x'],
]) test(`full ${name} coordination diagnostics retain history without blocking stopped-holder cleanup`, async t => {
  const options = { workflow: true, team: true };
  const f = await fixture(t, options);
  const { task } = await f.readyTask();
  const dispatched = await f.run('dispatch', { taskId: task.id });
  assert.equal(dispatched.ok, true, JSON.stringify(dispatched));
  const attemptId = dispatched.result.entity.id;
  const runtime = f.service.runtime;
  const record = runtime.records.get(attemptId);
  runtime.linkDelegation(record, { coordinationError: original });
  let committed;
  options.beforeTeamUpdate = async request => {
    if (request.action === 'complete') committed = (await f.read()).attempts.find(item => item.id === attemptId);
  };
  options.teamUpdateError = Object.assign(new Error('原生 Team flush 尚未确认 ' + '界'.repeat(9000)), {
    code: 'TEAM_TASK_PERSISTENCE_UNCONFIRMED',
  });
  try {
    f.controls[0].finish();
    await record.settled;
    const requirement = await f.read();
    const attempt = requirement.attempts.find(item => item.id === attemptId);
    assert.equal(attempt.status, 'completed');
    assert.ok(committed && Buffer.byteLength(committed.coordinationError) <= LIMITS.textBytes,
      'the terminal transaction itself must bound its first pending notice');
    assert.ok(committed.coordinationError.split('\n').includes(teamFinalizationNotice(committed)));
    assert.equal(requirement.tasks.find(item => item.id === task.id).status, 'submitted');
    assert.match(attempt.coordinationError, /TEAM_TASK_PERSISTENCE_UNCONFIRMED:/);
    assert.ok(attempt.coordinationError.split('\n').includes(teamFinalizationNotice(attempt)));
    assert.match(attempt.coordinationError, /COORDINATION_HISTORY_TRUNCATED:/);
    assert.ok(Buffer.byteLength(attempt.coordinationError) <= LIMITS.textBytes);
    assert.ok(!attempt.coordinationError.includes('\ufffd'), 'valid UTF-8 must not be split');
    assert.ok(!record.cleanupFailure, 'coordination accounting must not become runtime teardown failure');
    assert.equal(runtime.records.has(attemptId), false);
    const history = await f.raw({ type: 'query', view: 'history', requirementId: f.requirementId, offset: 0, limit: 100 });
    assert.equal(history.ok, true);
    assert.ok(JSON.stringify(history).includes(original), 'existing immutable history retains the complete old diagnostic');
    await f.service.close();
  } finally {
    // A failing pre-fix implementation retained this already stopped fixture holder.
    // The controlled native boundary owns no processes; still assert its refusal.
    options.expectedCleanupFailure = Boolean(record.cleanupFailure);
  }
});

test('a post-terminal coordination sink failure keeps pending responsibility without retaining the stopped holder', async t => {
  const f = await fixture(t, { workflow: true, team: true });
  const { task } = await f.readyTask();
  const dispatched = await f.run('dispatch', { taskId: task.id });
  assert.equal(dispatched.ok, true, JSON.stringify(dispatched));
  const runtime = f.service.runtime;
  const record = runtime.records.get(dispatched.result.entity.id);
  const reports = [];
  f.ctx.logger = { error: message => reports.push(message) };
  runtime.linkDelegation = () => { throw Object.assign(new Error('coordination sink unavailable'), { code: 'COORDINATION_SINK_FAILED' }); };
  f.controls[0].finish();
  await record.settled;
  const attempt = (await f.read()).attempts[0];
  assert.equal(attempt.status, 'completed');
  assert.ok(attempt.coordinationError.split('\n').includes(teamFinalizationNotice(attempt)));
  assert.equal(f.teamTasks.get(attempt.teamTaskId).status, 'completed');
  assert.equal(record.coordinationFailure.code, 'COORDINATION_SINK_FAILED');
  assert.ok(!record.cleanupFailure);
  assert.equal(runtime.records.size, 0);
  assert.ok(reports.some(message => message.includes(attempt.id) && message.includes('COORDINATION_SINK_FAILED')));
  await f.service.close();
});
