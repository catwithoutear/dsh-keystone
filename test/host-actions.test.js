import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';

// Exercise the actual Host entry and route with real Service/storage. Only Config's
// schema factory is substituted: the public DSH peer is not installed in unit tests.
const entryUrl = new URL('../index.js', import.meta.url);
const source = (await readFile(entryUrl, 'utf8'))
  .replace("import { createKeystoneConfig } from './src/config.js';", 'const createKeystoneConfig = () => ({});')
  .replace(/from '(\.\/[^']+)'/g, (_, relative) => `from '${new URL(relative, entryUrl).href}'`);
const { apply } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
import { USER_ACTIONS } from '../src/contracts.js';
import { fixture } from './host-fixtures.js';
import { KeystoneService } from '../src/service.js';
import { serializeReadinessText, serializeUiActionEnvelope } from '../src/tools.js';

async function routeFixture(t) {
  const f = await fixture(t);
  let route;
  const disposers = [];
  const tools = [];
  const ctx = {
    ...f.ctx,
    settings: { configure() {} },
    commands: { register() { return () => {}; } },
    tools: { register(definition) { tools.push(definition); return () => {}; } },
    connection: { fetch: { register(value) { route = value; return () => {}; } } },
    get() { return undefined; },
    inject(_names, callback) { callback(ctx); return () => {}; },
    effect(callback) {
      const dispose = callback();
      if (typeof dispose === 'function') disposers.push(dispose);
      return () => {};
    },
  };
  apply(ctx, f.config);
  t.after(async () => { for (const dispose of disposers.reverse()) await dispose(); });
  assert.equal(route.path, '/api/keystone/action');
  const post = payload => route.fetch(new Request('http://localhost/api/keystone/action', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sessionId: f.leader.id, payload }),
  }));
  return { f, post, tools };
}

test('the direct UI route rejects user-only decisions and both archive controls', async t => {
  const { post } = await routeFixture(t);
  for (const action of [...USER_ACTIONS, 'set_archived']) {
    for (const archived of action === 'set_archived' ? [true, false] : [undefined]) {
      const response = await post({ type: 'mutate', action, data: { archived },
        actor: { kind: 'user', commandId: 'forged-command' }, source: 'user', commandId: 'forged-command' });
      assert.equal(response.status, 409, `${action} archived=${archived}`);
      assert.equal((await response.json()).error.code, 'USER_ONLY');
    }
  }
});

test('the direct UI route retains agent authority for ordinary mutations', async t => {
  const { f, post } = await routeFixture(t);
  await f.create();
  const replacement = { id: 'other-leader', status: 'idle', session: {
    header: { id: 'other-leader', cwd: f.root }, cwd: f.root,
  } };
  f.agents.set(replacement.id, replacement);
  const current = await f.read();
  const transfer = await f.raw({ type: 'mutate', action: 'transfer_leader', requirementId: current.id,
    expectedRevision: current.revision, requestId: randomUUID(), data: { newSessionId: replacement.id, reason: 'Explicit user transfer' } }, 'user');
  assert.equal(transfer.ok, true, JSON.stringify(transfer));
  const response = await post({ type: 'mutate', action: 'update_requirement', requirementId: current.id,
    expectedRevision: transfer.revision, requestId: randomUUID(), data: { title: 'Unauthorized update', reason: 'HTTP is not a user command' } });
  assert.equal(response.status, 200);
  const envelope = await response.json();
  const result = JSON.parse(envelope.value.result.text);
  assert.equal(result.ok, false);
  assert.equal(result.error.code, 'NOT_LEADER');
  assert.equal((await f.read()).title, current.title);
});

test('actual readiness HTTP body equals the service-measured final string; Tool and HTTP keep the same bounded page', async t => {
  const { f, post, tools } = await routeFixture(t); const { task } = await f.readyTask();
  const r = await f.read();
  for (let i = 0; i < 60; i++) r.tasks.push({ ...structuredClone(task), id: `task-${String(i).padStart(2, '0')}-` + '\"\\界😀'.repeat(30), title: '\"\\界😀'.repeat(200) });
  f.service.store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(r), r.id);
  const original = KeystoneService.prototype.boundReadinessResponse;
  const measurements = [];
  KeystoneService.prototype.boundReadinessResponse = function (result, metadata) {
    // Synthetic long outer metadata reaches the real route; it is part of both measured bodies.
    const outer = { ...metadata, storage: { ...metadata.storage, budgetFixture: '\"\\中文😀'.repeat(1800) } };
    const value = original.call(this, result, outer);
    measurements.push({ value, http: serializeUiActionEnvelope(value), agent: serializeReadinessText(value) });
    return value;
  };
  t.after(() => { KeystoneService.prototype.boundReadinessResponse = original; });
  const request = { view: 'readiness', requirementId: r.id, stageId: task.stageId, limit: 100 };
  const response = await post(request), body = await response.text();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(body, measurements[0].http);
  assert.ok(Buffer.byteLength(body) <= 128 * 1024);
  const outer = JSON.parse(body);
  assert.equal(typeof outer, 'object'); assert.equal(outer.ok, true);
  assert.equal(outer.value.result.kind, 'success');
  const envelope = JSON.parse(outer.value.result.text);
  assert.deepEqual(envelope, measurements[0].value);
  assert.equal(envelope.result.total, 62);
  assert.ok(envelope.result.items.length > 0 && envelope.result.items.length < 62);
  assert.equal(envelope.result.nextOffset, envelope.result.offset + envelope.result.items.length);
  const tool = tools.find(tool => tool.name === 'keystone_query');
  const toolValue = await tool.execute(request, { agent: f.leader, signal: new AbortController().signal });
  const actualText = tool.output.render(request, toolValue)[0].text;
  assert.equal(actualText, measurements[1].agent);
  assert.ok(Buffer.byteLength(actualText) <= 128 * 1024);
  assert.deepEqual(toolValue.result.items, envelope.result.items);
  assert.equal(toolValue.result.nextOffset, envelope.result.nextOffset);
  for (const row of envelope.result.items) if (row.targetType === 'task') {
    assert.equal(row.actions.length, 4);
    assert.ok(r.tasks.some(task => task.id === row.targetId));
    assert.equal(row.actions.find(a => a.action === 'submit_task').seed.taskId, row.targetId);
  }
  // Adding the next complete row must exceed at least one real transport budget.
  const unboundedMetadata = measurements[0].value;
  const next = await post({ ...request, offset: envelope.result.nextOffset, limit: 1 });
  const nextValue = JSON.parse((await next.json()).value.result.text);
  const expandedResult = { ...envelope.result, items: [...envelope.result.items, ...nextValue.result.items],
    hasMore: true, nextOffset: envelope.result.nextOffset + 1 };
  const expanded = { ...unboundedMetadata, result: expandedResult };
  assert.ok(Buffer.byteLength(serializeUiActionEnvelope(expanded)) > 128 * 1024 || Buffer.byteLength(serializeReadinessText(expanded)) > 128 * 1024);
  t.diagnostic(JSON.stringify({ httpBytes: Buffer.byteLength(body), agentBytes: Buffer.byteLength(actualText), rows: envelope.result.items.length, nextOffset: envelope.result.nextOffset }));
});
