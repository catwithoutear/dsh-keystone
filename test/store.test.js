import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SqliteStore } from '../src/store.js';
import { KeystoneEngine } from '../src/engine.js';
import { KeystoneError } from '../src/errors.js';

const actor = { kind: 'agent', sessionId: 'leader' };
const code = expected => error => error instanceof KeystoneError && error.code === expected;
function blank() {
  return { id: 'r', revision: 0, version: 1, status: 'active', policy: { mode: 'autonomous', checkpoints: [] }, template: {}, leaderSessionId: 'leader', acceptance: ['baseline'], qualityChecks: [],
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

test('SQLite schema 5 facts, original receipts, history and events survive close/reopen', t => {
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
  assert.equal(store.db.prepare('PRAGMA user_version').get().user_version, 5);
  assert.equal(store.db.prepare('PRAGMA foreign_keys').get().foreign_keys, 1);
});

test('domain events capture revision, actor, correlation and payload without replay duplication', t => {
  const filename = fixture(t);
  let store = new SqliteStore(filename);
  const created = create(store);
  const updated = store.transact(request({ reason: 'Saved intentionally' }), actor, () => {}, r => { r.title = 'Saved'; return { requirement: r }; });
  const page = store.events('r');
  assert.equal(page.total, 2); assert.equal(page.events.length, 2); assert.equal(page.hasMore, false);
  const first = page.events[0], second = page.events[1];
  assert.equal(first.type, 'requirement.created'); assert.equal(first.revision, created.revision);
  assert.equal(first.payload.entityType, 'requirement'); assert.equal(first.payload.before, null);
  assert.equal(first.payload.after.id, 'r'); assert.equal(first.correlationId, 'leader:create');
  assert.equal(first.idempotencyKey, 'leader:create'); assert.equal(first.schemaVersion, 1);
  assert.deepEqual(first.actor, actor); assert.equal(typeof first.occurredAt, 'string'); assert.equal(typeof first.recordedAt, 'string');
  assert.equal(second.type, 'requirement.updated'); assert.equal(second.revision, updated.revision);
  assert.equal(second.payload.reason, 'Saved intentionally'); assert.equal(second.payload.after.title, 'Saved');
  const replay = store.transact({ action: 'create_requirement', requestId: 'create', data: {} }, actor, () => {}, () => { throw new Error('must not repeat'); });
  assert.deepEqual(replay, created); assert.equal(store.events('r').total, 2);
  store.close();
  store = new SqliteStore(filename); t.after(() => store.close());
  assert.equal(store.events('r').total, 2); assert.equal(store.events('r', { limit: 1 }).hasMore, true);
});

test('schema 2 migrates history into legacy events without losing raw history', t => {
  const filename = fixture(t);
  let store = new SqliteStore(filename);
  create(store);
  store.transact(request(), actor, () => {}, r => ({ requirement: r }));
  const originalHistory = store.history('r').history;
  store.close();
  let raw = new DatabaseSync(filename);
  raw.exec('DROP TABLE events; PRAGMA user_version = 2;');
  raw.close();
  store = new SqliteStore(filename); t.after(() => store.close());
  const page = store.events('r');
  assert.equal(store.history('r').total, 2); assert.equal(page.total, 2);
  assert.ok(page.events.every(event => event.type === 'legacy.history' && event.schemaVersion === 0));
  assert.equal(page.events[0].payload.action, 'create_requirement');
  assert.deepEqual(page.events.map(event => event.payload), originalHistory.map(({ seq, ...event }) => event));
  assert.deepEqual(page.events.map(event => event.occurredAt), originalHistory.map(event => event.at));
  assert.deepEqual(page.events[0].actor, actor);
  assert.equal(store.db.prepare('PRAGMA user_version').get().user_version, 5);
  store.close(); store = new SqliteStore(filename); t.after(() => store.close());
  assert.equal(store.events('r').total, 2, 'reopening does not duplicate legacy events');
  assert.throws(() => store.db.exec("UPDATE events SET type = 'changed'"), /append-only/);
  assert.throws(() => store.db.exec('DELETE FROM events'), /append-only/);
});

test('event insertion failure rolls back aggregate, history and receipt atomically', t => {
  const store = new SqliteStore(':memory:'); t.after(() => store.close()); create(store);
  store.db.exec("CREATE TEMP TRIGGER fail_event BEFORE INSERT ON events BEGIN SELECT RAISE(ROLLBACK, 'event insertion failed'); END;");
  assert.throws(() => store.transact(request(), actor, () => {}, r => ({ requirement: r })), /event insertion failed/);
  assert.equal(store.get('r').revision, 1); assert.equal(store.history('r').total, 1);
  assert.equal(store.events('r').total, 1); assert.equal(store.db.prepare('SELECT count(*) AS n FROM requests').get().n, 1);
});

test('replay, CAS and probeOnly never append events', t => {
  const store = new SqliteStore(':memory:'); t.after(() => store.close()); create(store);
  store.transact(request(), actor, () => {}, r => ({ requirement: r }));
  const replay = store.transact({ action: 'create_requirement', requestId: 'create', data: {} }, actor, () => {}, () => { throw new Error('must not repeat'); });
  assert.equal(replay.revision, 1); assert.equal(store.events('r').total, 2);
  assert.throws(() => store.transact(request({}, { expectedRevision: 1, requestId: 'stale' }), actor, () => {}, r => ({ requirement: r })), code('STALE_REVISION'));
  assert.equal(store.events('r').total, 2);
  assert.equal(store.transact(request({}, { requestId: 'probe', expectedRevision: 2 }), actor, () => {}, () => {}, { probeOnly: true }), null);
  assert.equal(store.events('r').total, 2);
});

test('a null legacy history row migrates with the legacy actor fallback', t => {
  const filename = fixture(t);
  let store = new SqliteStore(filename); create(store); store.close();
  let raw = new DatabaseSync(filename);
  raw.exec("UPDATE history SET data = 'null' WHERE seq = 1; DROP TABLE events; PRAGMA user_version = 2;");
  raw.close();
  store = new SqliteStore(filename); t.after(() => store.close());
  assert.equal(store.events('r').total, 1);
  assert.deepEqual(store.events('r').events[0].actor, { kind: 'runtime', sessionId: 'legacy' });
});

test('schema 3 aggregates gain stable criteria when schema 5 migrates', t => {
  const filename = fixture(t);
  let store = new SqliteStore(filename); create(store); store.close();
  let raw = new DatabaseSync(filename);
  raw.exec('PRAGMA user_version = 3;');
  raw.close();
  store = new SqliteStore(filename); t.after(() => store.close());
  const requirement = store.get('r');
  assert.equal(requirement.criteria.length, 1);
  assert.equal(requirement.criteria[0].text, 'baseline');
  assert.equal(requirement.criteria[0].ownerType, 'requirement');
  assert.equal(store.db.prepare('PRAGMA user_version').get().user_version, 5);
});

test('schema 3 migration backfills criteria and StageRun metadata from engine-created facts', t => {
  const filename = fixture(t);
  let store = new SqliteStore(filename);
  const engine = new KeystoneEngine(store);
  engine.execute({ action: 'create_requirement', requestId: 'create-migrated', data: { title: 'Migrated', goal: 'Goal',
    scope: 'Scope', nonGoals: [], acceptance: ['Migrated works'], qualityChecks: [],
    policy: { mode: 'autonomous', checkpoints: [] }, delivery: { kind: 'documents', target: 'Migrated' } } }, actor);
  store.close();
  let raw = new DatabaseSync(filename);
  const row = raw.prepare('SELECT id, data FROM requirements').get();
  const requirement = JSON.parse(row.data); delete requirement.criteria;
  requirement.verifications.push({ id: 'verification-legacy', targetType: 'requirement', targetId: requirement.id,
    targetVersion: requirement.version, check: 'Migrated works', result: 'failed', basis: 'agent_report',
    evidence: 'legacy text-only', author: actor, createdAt: new Date().toISOString() });
  for (const stage of requirement.stages) { delete stage.definitionKey; delete stage.templateId; delete stage.templateVersion; delete stage.checkDefinitions; }
  raw.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(requirement), row.id);
  raw.exec('PRAGMA user_version = 3;'); raw.close();
  store = new SqliteStore(filename); t.after(() => store.close());
  const migrated = store.get(row.id);
  assert.equal(migrated.criteria.length, 1);
  assert.equal(migrated.verifications[0].criterionId, migrated.criteria[0].id);
  assert.ok(migrated.stages.every(stage => stage.definitionKey === stage.stageKey && stage.templateVersion === migrated.template.version
    && Array.isArray(stage.checkDefinitions)));
});

test('schema 4 dependency projections migrate into first-class relations', t => {
  const filename = fixture(t);
  let store = new SqliteStore(filename);
  const engine = new KeystoneEngine(store);
  const created = engine.execute({ action: 'create_requirement', requestId: 'create-rel', data: { title: 'Relations', goal: 'Goal',
    scope: 'Scope', nonGoals: [], acceptance: ['Relations work'], qualityChecks: [],
    policy: { mode: 'autonomous', checkpoints: [] }, delivery: { kind: 'documents', target: 'Relations' } } }, actor);
  const story = (title, requestId) => engine.execute({ action: 'add_story', requirementId: created.requirementId, requestId,
    expectedRevision: engine.query({ view: 'requirement', requirementId: created.requirementId }).result.requirement.revision,
    data: { title, goal: 'Goal', scope: 'Scope', nonGoals: [], acceptance: [`${title} works`], qualityChecks: [], required: true } }, actor).result.entity;
  const a = story('A', 'story-a'), b = story('B', 'story-b');
  engine.execute({ action: 'add_dependency', requirementId: created.requirementId, requestId: 'dep',
    expectedRevision: engine.query({ view: 'requirement', requirementId: created.requirementId }).result.requirement.revision,
    data: { kind: 'story', fromId: b.id, toId: a.id } }, actor);
  store.close();
  let raw = new DatabaseSync(filename);
  const row = raw.prepare('SELECT data FROM requirements WHERE id = ?').get(created.requirementId);
  const requirement = JSON.parse(row.data); delete requirement.relations;
  raw.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(requirement), created.requirementId);
  raw.exec('PRAGMA user_version = 4;'); raw.close();
  store = new SqliteStore(filename); t.after(() => store.close());
  const migrated = store.get(created.requirementId);
  assert.equal(migrated.relations.length, 1);
  assert.equal(migrated.relations[0].kind, 'depends_on'); assert.equal(migrated.relations[0].fromId, b.id);
  assert.equal(migrated.relations[0].toId, a.id); assert.equal(store.db.prepare('PRAGMA user_version').get().user_version, 5);
});

test('schema 3 duplicate legacy criterion text migrates without bricking the database', t => {
  const filename = fixture(t);
  let store = new SqliteStore(filename);
  store.transact({ action: 'create_requirement', requestId: 'create-dup', data: {} }, actor, () => {}, () => ({
    requirement: { ...blank(), acceptance: ['duplicate', 'duplicate'], qualityChecks: [] } }));
  store.close();
  let raw = new DatabaseSync(filename);
  const row = raw.prepare('SELECT id, data FROM requirements').get();
  const data = JSON.parse(row.data);
  data.verifications.push({ id: 'verification-legacy', targetType: 'requirement', targetId: row.id,
    targetVersion: 1, check: 'duplicate', result: 'failed', basis: 'agent_report', evidence: 'legacy',
    author: actor, createdAt: new Date().toISOString() });
  raw.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(data), row.id);
  raw.exec('PRAGMA user_version = 3;'); raw.close();
  store = new SqliteStore(filename); t.after(() => store.close());
  const criteria = store.get('r').criteria.filter(item => item.ownerType === 'requirement' && item.kind === 'acceptance');
  assert.equal(criteria.length, 2); assert.deepEqual(criteria.map(item => item.text), ['duplicate', 'duplicate']);
  assert.equal(store.get('r').verifications[0].criterionId, criteria[0].id);
  assert.equal(store.db.prepare('PRAGMA user_version').get().user_version, 5);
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

test('directory filters by workspace, archive state and status while keeping an unfiltered total', t => {
  const store = new SqliteStore(':memory:'); t.after(() => store.close());
  const one = join(tmpdir(), 'keystone-workspace-one');
  const two = join(tmpdir(), 'keystone-workspace-two');
  const make = (id, workspaceRoot) => {
    const receipt = store.transact({ action: 'create_requirement', requestId: `create-${id}`, data: {} }, actor,
      () => {}, () => ({ requirement: { ...blank(), id } }));
    store.bindProject(id, { workspaceRoot, projectsRoot: join(tmpdir(), 'keystone-projects') });
    return receipt;
  };
  make('one', one);
  make('two', two);
  store.transact({ action: 'update_requirement', requirementId: 'one', requestId: 'archive-one', expectedRevision: 1,
    data: { reason: 'archive' } }, actor, () => {}, r => {
    r.status = 'delivered';
    r.archive = { archivedAt: '2026-01-01T00:00:00.000Z', archivedBy: 'leader', reason: 'done', purgedAt: null };
    return { requirement: r };
  });
  assert.deepEqual(store.directory({ workspaceRoot: one }).requirements.map(row => row.id), ['one']);
  assert.equal(store.directory({ workspaceRoot: one }).allTotal, 2);
  assert.equal(store.directory({ workspaceRoot: one }).total, 1);
  assert.deepEqual(store.directory({ workspaceRoot: one, archive: 'exclude' }).requirements, []);
  assert.deepEqual(store.directory({ workspaceRoot: one, archive: 'only' }).requirements.map(row => row.id), ['one']);
  assert.deepEqual(store.directory({ archive: 'include' }).requirements.map(row => row.id).sort(), ['one', 'two']);
  assert.deepEqual(store.directory({ status: 'delivered' }).requirements.map(row => row.id), ['one']);
  assert.equal(store.directory({ workspaceRoot: one, archive: 'only' }).requirements[0].archivedAt, '2026-01-01T00:00:00.000Z');
  assert.throws(() => store.directory({ archive: 'future' }), code('INVALID_INPUT'));
});

test('newer schemas, unversioned nonempty databases and malformed stored facts are never reset', t => {
  const filename = fixture(t);
  let db = new DatabaseSync(filename); db.exec('PRAGMA user_version=6'); db.close();
  assert.throws(() => new SqliteStore(filename), code('STORAGE_VERSION'));
  db = new DatabaseSync(filename); assert.equal(db.prepare('PRAGMA user_version').get().user_version, 6); db.exec('PRAGMA user_version=0; CREATE TABLE foreign_data(value TEXT)'); db.close();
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
