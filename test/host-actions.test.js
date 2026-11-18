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

async function routeFixture(t) {
  const f = await fixture(t);
  let route;
  const disposers = [];
  const ctx = {
    ...f.ctx,
    settings: { configure() {} },
    commands: { register() { return () => {}; } },
    tools: { register() { return () => {}; } },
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
  return { f, post };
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
