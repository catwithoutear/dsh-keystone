import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SqliteStore } from '../src/store.js';
import { KeystoneError } from '../src/errors.js';

const actor = { kind: 'agent', sessionId: 'leader' };
const code = expected => error => error instanceof KeystoneError && error.code === expected;
function blank() {
  return { id: 'r', revision: 0, version: 1, status: 'active', policy: { mode: 'autonomous', checkpoints: [] }, template: {}, leaderSessionId: 'leader',
    stories: [], stages: [], tasks: [], attempts: [], artifacts: [], verifications: [], reports: [], checkpoints: [], issues: [], decisions: [], workspaces: [], integrations: [] };
}
function create(store) {
  return store.transact({ action: 'create_requirement', requestId: 'create', data: {} }, actor, () => {}, () => ({ requirement: blank() }));
}
function request(data = { reason: 'change' }, overrides = {}) { return { action: 'update_requirement', requirementId: 'r', requestId: 'change', expectedRevision: 1, data, ...overrides }; }
function fixture(t) {
  const directory = mkdtempSync(join(tmpdir(), 'keystone-store-'));
  t.after(() => {
    assert.equal(resolve(directory), directory);
    assert.ok(directory.startsWith(join(tmpdir(), 'keystone-store-')));
    rmSync(directory, { recursive: true, force: true });
  });
  return join(directory, 'facts.sqlite');
}

test('SQLite schema 2 facts, original receipts and append-only history survive close/reopen', t => {
  const filename = fixture(t);
  let store = new SqliteStore(filename);
  const created = create(store);
  assert.equal(created.revision, 1);
  const updated = store.transact(request(), actor, () => {}, r => { r.title = 'Saved'; return { requirement: r }; });
  assert.equal(updated.revision, 2);
  store.close();
  store = new SqliteStore(filename); t.after(() => store.close());
  assert.equal(store.get('r').title, 'Saved');
  assert.equal(store.history('r').total, 2);
  const replay = store.transact({ action: 'create_requirement', requestId: 'create', data: {} }, actor, () => {}, () => { throw new Error('must not repeat'); });
  assert.deepEqual(replay, created);
  assert.equal(store.get('r').revision, 2);
  assert.equal(store.db.prepare('PRAGMA user_version').get().user_version, 2);
  assert.equal(store.db.prepare('PRAGMA foreign_keys').get().foreign_keys, 1);
});

test('CAS rejects a second connection without silent overwrite or a failure receipt', t => {
  const filename = fixture(t);
  const a = new SqliteStore(filename), b = new SqliteStore(filename);
  t.after(() => { a.close(); b.close(); });
  create(a);
  a.transact(request({ title: 'First' }), actor, () => {}, r => { r.title = 'First'; return { requirement: r }; });
  assert.throws(() => b.transact(request({ title: 'Second' }, { requestId: 'second' }), actor, () => {}, r => { r.title = 'Second'; return { requirement: r }; }), error => error.code === 'STALE_REVISION' && error.details.currentRevision === 2);
  assert.equal(b.get('r').title, 'First');
  assert.equal(b.history('r').total, 2);
  assert.equal(b.db.prepare('SELECT count(*) AS n FROM requests').get().n, 2);
});

test('canonical intent ignores key order, refreshed revision and command id but not business data or actor kind', t => {
  const store = new SqliteStore(':memory:'); t.after(() => store.close()); create(store);
  const original = store.transact(request({ a: 1, b: 2 }), { kind: 'user', sessionId: 'leader', commandId: 'cmd1' }, () => {}, r => ({ requirement: r }));
  const replay = store.transact(request({ b: 2, a: 1 }, { expectedRevision: 99 }), { kind: 'user', sessionId: 'leader', commandId: 'cmd2' }, () => {}, () => { throw new Error('repeated'); });
  assert.deepEqual(replay, original);
  assert.throws(() => store.transact(request({ a: 2, b: 2 }), { kind: 'user', sessionId: 'leader', commandId: 'cmd3' }, () => {}, () => {}), code('IDEMPOTENCY_CONFLICT'));
  assert.throws(() => store.transact(request({ a: 1, b: 2 }), actor, () => {}, () => {}), code('IDEMPOTENCY_CONFLICT'));
  assert.equal(store.get('r').revision, 2);
});

test('authorization is checked against current facts before reading a successful receipt', t => {
  const store = new SqliteStore(':memory:'); t.after(() => store.close()); create(store);
  store.transact(request(), actor, () => {}, r => { r.leaderSessionId = 'new'; return { requirement: r }; });
  let authorizationCalls = 0;
  assert.throws(() => store.transact(request(), actor, r => { authorizationCalls++; assert.equal(r.leaderSessionId, 'new'); throw new KeystoneError('NOT_LEADER', 'Old leader'); }, () => {}), code('NOT_LEADER'));
  assert.equal(authorizationCalls, 1);
});

test('exceptions and asynchronous callbacks roll back facts, audit and receipts atomically', t => {
  const store = new SqliteStore(':memory:'); t.after(() => store.close()); create(store);
  assert.throws(() => store.transact(request(), actor, () => {}, r => { r.version++; throw new Error('refusal'); }), /refusal/);
  assert.equal(store.get('r').version, 1);
  assert.equal(store.history('r').total, 1);
  assert.throws(() => store.transact(request(), actor, () => {}, r => Promise.resolve({ requirement: r })), code('ASYNC_TRANSACTION'));
  assert.equal(store.get('r').revision, 1);
  const success = store.transact(request(), actor, () => {}, r => ({ requirement: r }));
  assert.equal(success.revision, 2);
});

test('aggregate size bound rejects a whole transaction without a partially saved fact', t => {
  const store = new SqliteStore(':memory:'); t.after(() => store.close()); create(store);
  assert.throws(() => store.transact(request(), actor, () => {}, r => { r.large = 'x'.repeat(16 * 1024 * 1024); return { requirement: r }; }), code('INPUT_TOO_LARGE'));
  assert.equal(store.get('r').large, undefined);
  assert.equal(store.history('r').total, 1);
});

test('overview and history pagination declare total, continuation and end of data', t => {
  const store = new SqliteStore(':memory:'); t.after(() => store.close()); create(store);
  for (let n = 1; n <= 4; n++) store.transact(request({ reason: String(n) }, { requestId: `change${n}`, expectedRevision: n }), actor, () => {}, r => ({ requirement: r }));
  const first = store.history('r', { limit: 2 });
  assert.equal(first.total, 5); assert.equal(first.hasMore, true); assert.equal(first.nextOffset, 2);
  const last = store.history('r', { offset: 4, limit: 2 });
  assert.equal(last.history.length, 1); assert.equal(last.hasMore, false); assert.equal(last.nextOffset, null);
  assert.equal(store.list().total, 1);
});

test('newer schemas, unversioned nonempty databases and malformed stored facts are never reset', t => {
  const filename = fixture(t);
  let db = new DatabaseSync(filename); db.exec('PRAGMA user_version=3'); db.close();
  assert.throws(() => new SqliteStore(filename), code('STORAGE_VERSION'));
  db = new DatabaseSync(filename); assert.equal(db.prepare('PRAGMA user_version').get().user_version, 3); db.exec('PRAGMA user_version=0; CREATE TABLE foreign_data(value TEXT)'); db.close();
  assert.throws(() => new SqliteStore(filename), code('STORAGE_CORRUPT'));
  const other = join(resolve(filename, '..'), 'invalid.sqlite');
  const store = new SqliteStore(other); create(store); store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run('{bad json', 'r'); store.close();
  assert.throws(() => new SqliteStore(other), code('STORAGE_CORRUPT'));
});

test('unknown persisted acceptance policies fail closed without rewriting history', t => {
  const filename = fixture(t); const store = new SqliteStore(filename); create(store);
  const requirement = store.get('r'); requirement.policy.mode = 'unknown-future-policy';
  store.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(requirement), 'r'); store.close();
  assert.throws(() => new SqliteStore(filename), code('STORAGE_CORRUPT'));
  const db = new DatabaseSync(filename);
  try { assert.equal(JSON.parse(db.prepare('SELECT data FROM requirements WHERE id = ?').get('r').data).policy.mode, 'unknown-future-policy'); }
  finally { db.close(); }
});

test('non-SQLite input is a typed storage failure and closed handles reject reuse', t => {
  const filename = fixture(t); writeFileSync(filename, 'not sqlite');
  assert.throws(() => new SqliteStore(filename), code('STORAGE_CORRUPT'));
  const store = new SqliteStore(':memory:'); store.close(); store.close();
  assert.throws(() => store.get('r'), code('STORAGE_CLOSED'));
});

test('automatic SQLite rollback preserves the original audit error and leaves no partial fact or receipt', t => {
  const store = new SqliteStore(':memory:'); t.after(() => store.close()); create(store);
  store.db.exec("CREATE TEMP TRIGGER fail_audit BEFORE INSERT ON history BEGIN SELECT RAISE(ROLLBACK, 'original audit insertion failure'); END;");
  assert.throws(() => store.transact(request(), actor, () => {}, r => {
    r.title = 'Must roll back'; return { requirement: r };
  }), /original audit insertion failure/);
  assert.equal(store.get('r').revision, 1);
  assert.equal(store.get('r').title, undefined);
  assert.equal(store.history('r').total, 1);
  assert.equal(store.db.prepare('SELECT count(*) AS n FROM requests').get().n, 1);
});
