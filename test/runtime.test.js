import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { fixture, scopeData } from './host-fixtures.js';

// The native LLM is substituted; engine, Service, SQLite, artifact writes and callbacks are real.
test('dispatch carries global responsibility boundaries and only submits a successful result', async t => {
  const f = await fixture(t);
  const { task, stories } = await f.readyTask();
  const dispatched = await f.run('dispatch', { taskId: task.id });
  assert.equal(dispatched.ok, true, JSON.stringify(dispatched));
  assert.equal(f.controls.length, 1);
  const spec = f.controls[0].spec;
  assert.equal(spec.provider, 'spawn');
  assert.equal(spec.request.cwd, f.root);
  assert.equal(spec.request.parent, f.leader);
  assert.equal(spec.delivery, 'caller');
  assert.equal(spec.request.agentOptions, undefined);
  assert.equal(spec.request.agentPreset, undefined);
  assert.match(spec.request.prompt[0].text, /不得重复实现专家调度器/);
  assert.match(spec.request.prompt[0].text, /负责专家运行、结果和核对/);
  assert.ok(spec.request.prompt[0].text.includes(stories[1].id));
  const attempt = dispatched.result.entity;
  const waiting = f.run('wait', { afterRevision: dispatched.revision, timeoutMs: 30000 });
  f.controls[0].finish({ stopReason: 'completed', output: [{ type: 'text', text: '结果已生成，测试未运行' }] });
  const changed = await waiting;
  assert.equal(changed.ok, true, JSON.stringify(changed));
  assert.equal(changed.result.changed, true);
  const requirement = await f.read();
  assert.equal(requirement.attempts.find(item => item.id === attempt.id).status, 'completed');
  assert.equal(requirement.tasks.find(item => item.id === task.id).status, 'submitted');
  assert.equal(requirement.tasks.find(item => item.id === task.id).review, null);
  assert.equal(requirement.stages.find(item => item.id === task.stageId).status, 'active');
});

test('replaying a dispatch never starts a second native child, including concurrent acceptance', async t => {
  const f = await fixture(t);
  const { task } = await f.readyTask();
  const requirement = await f.read();
  const payload = { type: 'run', action: 'dispatch', requirementId: requirement.id,
    expectedRevision: requirement.revision, requestId: randomUUID(), data: { taskId: task.id } };
  const [first, second] = await Promise.all([f.raw(payload), f.raw(payload)]);
  assert.equal(first.ok, true, JSON.stringify(first));
  assert.equal(second.ok, true, JSON.stringify(second));
  assert.equal(first.result.entity.id, second.result.entity.id);
  assert.equal(f.controls.length, 1);
  const replay = await f.raw({ ...payload, expectedRevision: (await f.read()).revision });
  assert.equal(replay.ok, true);
  assert.equal(replay.result.entity.id, first.result.entity.id);
  assert.equal((await f.read()).attempts.length, 1);
});

test('full output is retained with digest while the inline result remains byte-bounded', async t => {
  const f = await fixture(t);
  const { task } = await f.readyTask();
  const dispatched = await f.run('dispatch', { taskId: task.id });
  assert.equal(dispatched.ok, true, JSON.stringify(dispatched));
  const waiting = f.run('wait', { afterRevision: dispatched.revision, timeoutMs: 30000 });
  const full = '真实中文结果'.repeat(12000);
  f.controls[0].finish({ stopReason: 'completed', output: [{ type: 'text', text: full }] });
  await waiting;
  const attempt = (await f.read()).attempts[0];
  assert.equal(attempt.status, 'completed');
  assert.equal(attempt.outputMeta.truncated, true);
  assert.ok(Buffer.byteLength(attempt.output) <= 32 * 1024);
  assert.ok(!attempt.output.endsWith('\ufffd'));
  const raw = await readFile(fileURLToPath(attempt.outputUri), 'utf8');
  assert.equal(JSON.parse(raw).output[0].text, full);
  assert.equal(attempt.outputMeta.originalBytes, Buffer.byteLength(raw));
  assert.equal(attempt.outputMeta.sha256, createHash('sha256').update(raw).digest('hex'));
});

test('uncertain publication is kept unknown and is not silently re-dispatched', async t => {
  const f = await fixture(t, { startError: new Error('publication timeout; outcome unknown') });
  const { task } = await f.readyTask({ readOnly: false });
  const before = await f.read();
  const payload = { type: 'run', action: 'dispatch', requirementId: before.id, expectedRevision: before.revision,
    requestId: randomUUID(), data: { taskId: task.id } };
  const response = await f.raw(payload);
  assert.equal(response.ok, false);
  const current = await f.read();
  assert.equal(current.attempts[0].status, 'unknown');
  const replay = await f.raw({ ...payload, expectedRevision: current.revision });
  assert.equal(replay.ok, true);
  assert.equal(replay.result.entity.status, 'unknown');
  assert.equal((await f.read()).attempts.length, 1);
  const fresh = await f.run('dispatch', { taskId: task.id });
  assert.equal(fresh.ok, false);
  assert.ok(['STAGE_BLOCKED', 'WORKSPACE_BUSY'].includes(fresh.error.code));
});

test('cancel acknowledgement is not accepted task completion', async t => {
  const f = await fixture(t);
  const { task } = await f.readyTask({ readOnly: false });
  const dispatched = await f.run('dispatch', { taskId: task.id });
  assert.equal(dispatched.ok, true, JSON.stringify(dispatched));
  const cancelled = await f.run('cancel', { attemptId: dispatched.result.entity.id });
  assert.equal(cancelled.ok, true, JSON.stringify(cancelled));
  assert.equal(cancelled.result.entity.status, 'cancelling');
  await f.run('wait', { afterRevision: cancelled.revision, timeoutMs: 30000 });
  const requirement = await f.read();
  assert.equal(requirement.attempts[0].status, 'interrupted');
  assert.equal(requirement.tasks[0].status, 'planned');
});

test('a child finishing before the start receipt is verified through cold cwd evidence', async t => {
  let disposed = 0;
  const f = await fixture(t, { onDispose: () => disposed++, onStart(control, ctx) {
    control.finish({ stopReason: 'completed', output: [{ type: 'text', text: '快速结果' }] });
    ctx.agents.get(control.child.id).status = 'idle';
    f.agents.delete(control.child.id);
  } });
  const { task } = await f.readyTask();
  const response = await f.run('dispatch', { taskId: task.id });
  assert.equal(response.ok, true, JSON.stringify(response));
  if (response.result.entity.status !== 'completed') await f.run('wait', { afterRevision: response.revision, timeoutMs: 30000 });
  assert.equal((await f.read()).attempts[0].status, 'completed');
  assert.ok(disposed >= 1);
});

test('an actual child directory mismatch stops the handle and never submits a successful task', async t => {
  const f = await fixture(t, { onStart(control) { control.child.session.cwd = '/'; } });
  const { task } = await f.readyTask();
  const response = await f.run('dispatch', { taskId: task.id });
  assert.equal(response.ok, false);
  assert.equal(response.error.code, 'WORKSPACE_MISMATCH');
  const requirement = await f.read();
  assert.equal(requirement.attempts[0].status, 'failed');
  assert.notEqual(requirement.tasks[0].status, 'submitted');
  assert.ok(f.controls[0].disposed >= 1);
});

test('an active managed writer prevents a second writer from taking the same directory', async t => {
  const f = await fixture(t);
  const { task, stage } = await f.readyTask({ readOnly: false });
  const other = (await f.mutate('add_task', { ...scopeData('第二写任务'), stageId: stage.id,
    inputs: '相同目录', outputs: '明确结果', assignee: '另一专家', readOnly: false })).result.entity;
  const first = await f.run('dispatch', { taskId: task.id });
  assert.equal(first.ok, true, JSON.stringify(first));
  const denied = await f.run('dispatch', { taskId: other.id });
  assert.equal(denied.ok, false);
  assert.equal(denied.error.code, 'WORKSPACE_BUSY');
  assert.equal(f.controls.length, 1);
});

test('unload during dispatch preflight cannot reserve or publish an unowned child', async t => {
  const f = await fixture(t);
  const { task } = await f.readyTask();
  let entered;
  let release;
  const reached = new Promise(resolve => { entered = resolve; });
  const gate = new Promise(resolve => { release = resolve; });
  const original = f.service.runtime.executionLocation.bind(f.service.runtime);
  f.service.runtime.executionLocation = async (...args) => {
    const location = await original(...args);
    entered();
    await gate;
    return location;
  };
  const dispatching = f.run('dispatch', { taskId: task.id });
  await reached;
  const closing = f.service.runtime.close();
  release();
  try {
    await closing;
    const response = await dispatching;
    assert.equal(response.ok, false, 'a closed runtime must not admit the reserved child');
    assert.equal(response.error.code, 'RUNTIME_CLOSED');
    assert.equal(f.controls.length, 0, 'no native publication after admission closes');
    assert.equal((await f.read()).attempts.length, 0, 'no durable reservation after admission closes');
  } finally {
    // Own any child produced by the deliberately failing baseline as well.
    for (const control of f.controls) control.finish({ stopReason: 'aborted', output: [] });
    await Promise.allSettled([...f.service.runtime.records.values()].map(record => record.settled).filter(Boolean));
  }
});

test('known cancellation after reservation but before native invocation releases the task for a real retry', async t => {
  const f = await fixture(t);
  const { task } = await f.readyTask({ readOnly: false });
  const abort = new AbortController();
  const bind = f.service.runtime.bindChild;
  f.service.runtime.bindChild = (...args) => { bind(...args); abort.abort(); };
  const requirement = await f.read();
  const response = await f.raw({ type: 'run', action: 'dispatch', requirementId: requirement.id,
    expectedRevision: requirement.revision, requestId: randomUUID(), data: { taskId: task.id } },
  'agent', f.leader, { signal: abort.signal });
  assert.equal(response.ok, false);
  assert.equal(response.error.code, 'CANCELLED');
  assert.equal(f.controls.length, 0);
  assert.equal((await f.read()).attempts[0].status, 'interrupted');
  f.service.runtime.bindChild = bind;
  const retry = await f.run('dispatch', { taskId: task.id });
  assert.equal(retry.ok, true, JSON.stringify(retry));
  assert.equal(f.controls.length, 1);
});

async function coldAttempt(f, task) {
  const entry = (await f.service.entryFor(f.leader)).entry;
  const requirement = await f.read();
  const childId = randomUUID();
  const reserved = entry.engine.execute({ action: '_reserve_attempt', requirementId: requirement.id,
    expectedRevision: requirement.revision, requestId: randomUUID(), data: { taskId: task.id,
      childSessionId: childId, parentSessionId: f.leader.id, projectRoot: f.root, provider: 'spawn',
      runtimeEpoch: 'previous-host-process:1', cwd: f.root, baseline: {} } },
  { kind: 'runtime', sessionId: f.leader.id });
  f.observations.set(childId, { source: 'prepared', header: { id: childId, parentSession: f.leader.id, cwd: f.root },
    inheritedEventCount: 0, projections: { values: { workingDirectory: f.root } }, events: [
      { seq: 0, type: 'turn/start', data: { turn: 1 } },
      { seq: 1, type: 'assistant/message', data: { turn: 1, step: 1, message: { content: [{ type: 'text', text: '旧进程已保存的结果' }] } } },
      { seq: 2, type: 'turn/end', data: { turn: 1, reason: { kind: 'completed' } } },
    ] });
  return { childId, attempt: reserved.result.entity };
}

test('reconciliation cannot release write responsibility when a new turn starts during observation', async t => {
  const f = await fixture(t);
  const { task } = await f.readyTask({ readOnly: false });
  const { childId, attempt } = await coldAttempt(f, task);
  f.ctx.subagents.listDescendants = async () => {
    const header = f.observations.get(childId).header;
    f.agents.set(childId, { id: childId, status: 'running', session: { header, cwd: f.root } });
    const events = f.observations.get(childId).events;
    if (events.at(-1).seq === 2) events.push({ seq: 3, type: 'turn/start', data: { turn: 2 } });
    return [];
  };
  const observed = await f.run('reconcile', { attemptId: attempt.id });
  assert.equal(observed.ok, true, JSON.stringify(observed));
  assert.equal((await f.read()).attempts[0].status, 'unknown');
  assert.equal((await f.read()).tasks[0].status, 'running');
  assert.equal(f.agents.get(childId).status, 'running');
  f.agents.delete(childId);
});

test('a changed post-output snapshot is retained as unknown evidence and can later be reconciled without overwriting it', async t => {
  const f = await fixture(t);
  const { task } = await f.readyTask();
  const { childId, attempt } = await coldAttempt(f, task);
  let reads = 0;
  f.ctx.subagents.listDescendants = async () => {
    if (++reads === 2) {
      const observation = f.observations.get(childId);
      observation.events.push({ seq: 3, type: 'turn/start', data: { turn: 2 } });
      f.agents.set(childId, { id: childId, status: 'running', session: { header: observation.header, cwd: f.root } });
    }
    return [];
  };
  const observed = await f.run('reconcile', { attemptId: attempt.id });
  assert.equal(observed.ok, true, JSON.stringify(observed));
  const persisted = await f.read();
  const candidate = persisted.attempts[0];
  assert.equal(candidate.status, 'unknown');
  assert.equal(persisted.artifacts.at(-1).applicable, false);
  assert.ok(candidate.outputUri);
  const firstFile = await readFile(fileURLToPath(candidate.outputUri), 'utf8');
  f.agents.delete(childId);
  f.observations.get(childId).events.push(
    { seq: 4, type: 'assistant/message', data: { turn: 2, step: 1, message: { content: [{ type: 'text', text: '最后完整结果' }] } } },
    { seq: 5, type: 'turn/end', data: { turn: 2, reason: { kind: 'completed' } } });
  const final = await f.run('reconcile', { attemptId: attempt.id });
  assert.equal(final.ok, true, JSON.stringify(final));
  const completed = (await f.read()).attempts[0];
  assert.equal(completed.status, 'completed');
  assert.equal(completed.output, '最后完整结果');
  assert.notEqual(completed.outputUri, candidate.outputUri);
  assert.equal(await readFile(fileURLToPath(candidate.outputUri), 'utf8'), firstFile);
});

test('a rejected native result still disposes its exact handle and explicit stop can release unknown responsibility', async t => {
  const f = await fixture(t);
  const { task } = await f.readyTask({ readOnly: false });
  const dispatched = await f.run('dispatch', { taskId: task.id });
  assert.equal(dispatched.ok, true, JSON.stringify(dispatched));
  const waiting = f.run('wait', { afterRevision: dispatched.revision, timeoutMs: 30000 });
  f.controls[0].rejectResult(new Error('native result could not be read'));
  await waiting;
  const unknown = await f.read();
  assert.equal(unknown.attempts[0].status, 'unknown');
  assert.equal(f.agents.has(dispatched.result.entity.childSessionId), false);
  assert.ok(f.controls[0].disposed >= 1);
  const cancelled = await f.run('cancel', { attemptId: dispatched.result.entity.id });
  assert.equal(cancelled.ok, true, JSON.stringify(cancelled));
  assert.equal(cancelled.result.entity.status, 'cancelling');
  assert.equal((await f.read()).attempts[0].status, 'interrupted');
  assert.equal((await f.read()).tasks[0].status, 'planned');
  assert.equal(f.controls.length, 1);
});

test('existing attempts remain replayable and stoppable after the start provider is removed', async t => {
  const options = {}, f = await fixture(t, options);
  const { task } = await f.readyTask();
  const requestId = randomUUID();
  const first = await f.run('dispatch', { taskId: task.id }, { requestId });
  assert.equal(first.ok, true, JSON.stringify(first));
  options.available = false;
  const overview = await f.raw({ type: 'query', view: 'requirement', requirementId: f.requirementId });
  assert.equal(overview.capabilities.nativeExecution, false);
  const replay = await f.run('dispatch', { taskId: task.id }, { requestId });
  assert.equal(replay.ok, true, JSON.stringify(replay));
  assert.equal(replay.result.entity.id, first.result.entity.id);
  assert.equal(f.controls.length, 1);
  const stopped = await f.run('cancel', { attemptId: first.result.entity.id });
  assert.equal(stopped.ok, true, JSON.stringify(stopped));
  assert.ok(f.controls[0].disposed >= 1);
  const newDispatch = await f.run('dispatch', { taskId: task.id });
  assert.equal(newDispatch.error.code, 'PROVIDER_UNAVAILABLE');
});

test('two declared read-only tasks can execute concurrently without sharing acceptance state', async t => {
  const f = await fixture(t);
  const { task, stage } = await f.readyTask({ readOnly: true });
  const other = (await f.mutate('add_task', { ...scopeData('独立只读评审'), stageId: stage.id,
    inputs: '相同工程目录', outputs: '自己的可查结果', assignee: '评审专家', readOnly: true })).result.entity;
  const first = await f.run('dispatch', { taskId: task.id });
  const second = await f.run('dispatch', { taskId: other.id });
  assert.equal(first.ok, true, JSON.stringify(first));
  assert.equal(second.ok, true, JSON.stringify(second));
  assert.equal(f.controls.length, 2);
  assert.equal((await f.read()).tasks.every(item => item.status === 'running'), true);
});

test('desktop subagent API without targeted drain never tears down the continuing leader', async t => {
  const f = await fixture(t);
  const { task } = await f.readyTask({ readOnly: false });
  const { childId, attempt } = await coldAttempt(f, task);
  delete f.ctx.subagents.drainChildren;
  let drained = 0;
  f.ctx.subagents.drainDescendants = async () => { drained++; };
  const cancelled = await f.run('cancel', { attemptId: attempt.id });
  assert.equal(cancelled.ok, true, JSON.stringify(cancelled));
  assert.equal(drained, 0);
  assert.equal(f.interrupts.length, 1);
  assert.equal(f.interrupts[0].childId, childId);
  assert.equal(f.interrupts[0].authority.kind, 'ancestor');
  assert.equal(f.interrupts[0].authority.agent, f.leader);
  assert.equal((await f.read()).attempts[0].status, 'unknown');
});

test('targeted child drain still completes a cold cancel when the host exposes it', async t => {
  const f = await fixture(t);
  const { task } = await f.readyTask({ readOnly: false });
  const { childId, attempt } = await coldAttempt(f, task);
  const cancelled = await f.run('cancel', { attemptId: attempt.id });
  assert.equal(cancelled.ok, true, JSON.stringify(cancelled));
  assert.deepEqual(f.drains, [[f.leader.id, childId]]);
  assert.equal(f.interrupts.length, 0);
  assert.equal((await f.read()).attempts[0].status, 'interrupted');
});
