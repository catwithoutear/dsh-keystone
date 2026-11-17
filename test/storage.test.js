import test from 'node:test';
import assert from 'node:assert/strict';
import fs, { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  realpathSync, renameSync, rmSync, symlinkSync, truncateSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { ProjectStorage } from '../src/storage.js';
import { SqliteStore } from '../src/store.js';
import { KeystoneError } from '../src/errors.js';

const code = expected => error => error instanceof KeystoneError && error.code === expected;
const actor = { kind: 'agent', sessionId: 'legacy-session' };
const hash = value => createHash('sha256').update(value).digest('hex');

function blank(id) {
  return { id, revision: 0, version: 1, title: `Project ${id}`, status: 'active',
    policy: { mode: 'autonomous', checkpoints: [] }, template: {}, leaderSessionId: actor.sessionId,
    stories: [], stages: [], tasks: [], attempts: [], artifacts: [], verifications: [], reports: [],
    checkpoints: [], issues: [], decisions: [], workspaces: [], integrations: [] };
}

function fixture(t) {
  const parent = realpathSync(tmpdir());
  const root = mkdtempSync(join(parent, 'keystone-storage-'));
  const identity = lstatSync(root), handles = [];
  const own = filename => {
    assert.equal(resolve(filename), filename);
    assert.ok(filename === root || filename.startsWith(root + '/'), `Not an owned fixture path: ${filename}`);
    return filename;
  };
  t.after(() => {
    for (const handle of handles) { try { handle.close(); } catch { /* Already closed by a scenario. */ } }
    assert.equal(dirname(root), parent);
    assert.ok(root.startsWith(join(parent, 'keystone-storage-')));
    assert.equal(lstatSync(root).ino, identity.ino);
    rmSync(own(root), { recursive: true, force: false });
  });
  return { root, own, handles };
}

function put(store, id, { sessionId = 'home-session', requestId = `create-${id}`, binding } = {}) {
  const request = { action: 'create_requirement', requestId, data: {} };
  const who = { kind: 'agent', sessionId };
  return store.transact(request, who, () => {}, () => ({ requirement: blank(id) }), { projectBinding: binding });
}

async function target(f, name = 'home') {
  const storage = new ProjectStorage(join(f.root, name, 'keystone'));
  await storage.prepare();
  const store = new SqliteStore(storage.databasePath);
  f.handles.push(store);
  return { storage, store };
}

function rows(db) {
  return {
    schemaVersion: 1,
    requirements: db.prepare('SELECT id, revision, data, updated_at FROM requirements ORDER BY id').all().map(row => ({ ...row })),
    history: db.prepare('SELECT seq, requirement_id, revision, data FROM history ORDER BY seq').all().map(row => ({ ...row })),
    requests: db.prepare('SELECT session_id, request_id, hash, response, requirement_id, created_at FROM requests ORDER BY session_id, request_id').all().map(row => ({ ...row })),
  };
}

// SCHEMA 1 FIXTURE: current Store produces real transaction facts/receipts, then only the
// schema-2 metadata tables are removed and user_version is set to 1. This does not run 0.1.1.
function legacy(f, { name = 'workspace', ids = ['r_old'], mutate = () => {}, shiftSeq = 0 } = {}) {
  const root = join(f.root, name);
  mkdirSync(root, { recursive: true, mode: 0o700 });
  const filename = join(root, '.keystone', 'keystone.sqlite');
  const current = new SqliteStore(filename);
  const createRequests = new Map();
  try {
    for (const id of ids) {
      const r = blank(id);
      mutate(r, root);
      const request = { action: 'create_requirement', requestId: `create-${id}`, data: {} };
      createRequests.set(id, request);
      current.transact(request, actor, () => {}, () => ({ requirement: r }));
      current.transact({ action: 'update_requirement', requirementId: id, requestId: `edit-${id}`,
        expectedRevision: 1, data: { reason: 'legacy fact' } }, actor, () => {}, value => {
        value.version = 7; value.title = 'Original legacy project'; return { requirement: value };
      });
    }
    // Whitespace is deliberate evidence that raw JSON strings survive import unchanged.
    current.db.exec(`UPDATE history SET data = char(10) || data || '  '; UPDATE requests SET response = ' ' || response || char(10);
      UPDATE requirements SET data = ' ' || data || char(10);
      DROP TABLE projects; DROP TABLE imports; DROP TABLE events; PRAGMA user_version = 1;`);
    if (shiftSeq) current.db.prepare('UPDATE history SET seq = seq + ?').run(shiftSeq);
  } finally { current.close(); }
  const db = new DatabaseSync(filename);
  db.exec('PRAGMA foreign_keys = ON');
  f.handles.push(db);
  return { root, filename, db, createRequests };
}

function output(root, { id = 'attempt_1', childSessionId = 'child_1', text = 'Native result', stopReason = 'completed' } = {}) {
  const directory = join(root, '.keystone', 'outputs');
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const raw = JSON.stringify({ attemptId: id, childSessionId, stopReason, output: [{ type: 'text', text }] }, null, 2) + '\n';
  const sha256 = hash(raw), filename = join(directory, `${id}-${sha256}.json`);
  writeFileSync(filename, raw, { flag: 'wx', mode: 0o600 });
  return { filename, raw, uri: pathToFileURL(filename).href,
    meta: { sha256, originalBytes: Buffer.byteLength(raw), truncated: false } };
}

function attempt(root, saved, extras = {}) {
  return { id: 'attempt_1', childSessionId: 'child_1', projectRoot: root, status: 'completed', lateResults: [],
    outputUri: saved.uri, outputMeta: saved.meta, ...extras };
}

function stageNames(storage) {
  const parent = join(storage.root, '.staging');
  return existsSync(parent) ? readdirSync(parent) : [];
}

async function inspected(storage, store, source) {
  const info = await storage.inspectLegacy(store, source.root);
  assert.equal(info.available, true);
  assert.match(info.fingerprint, /^[a-f0-9]{64}$/);
  return info;
}

function assertEmptyImport(store, storage) {
  assert.equal(store.list().total, 0);
  assert.equal(store.db.prepare('SELECT count(*) AS n FROM imports').get().n, 0);
  assert.deepEqual(readdirSync(storage.projectsRoot), []);
  assert.deepEqual(stageNames(storage), []);
}

test('HOME preparation is canonical, private, and creates no Store schema or workspace database', async t => {
  const f = fixture(t);
  assert.throws(() => new ProjectStorage('relative'), code('INVALID_INPUT'));
  const realParent = join(f.root, 'actual-home');
  mkdirSync(realParent);
  const alias = join(f.root, 'home-alias');
  symlinkSync(realParent, alias, 'dir');
  const storage = new ProjectStorage(join(alias, 'keystone'));
  await storage.prepare();
  const expectedRoot = join(realParent, 'keystone');
  assert.deepEqual(storage.info(), { mode: 'home', root: expectedRoot,
    databasePath: join(expectedRoot, 'keystone.sqlite'), projectsRoot: join(expectedRoot, 'projects') });
  assert.equal(lstatSync(storage.databasePath).isFile(), true);
  assert.equal(lstatSync(storage.databasePath).size, 0, 'prepare must not initialize any schema');
  for (const directory of [expectedRoot, storage.projectsRoot]) assert.equal(lstatSync(directory).mode & 0o777, 0o700);
  assert.equal(lstatSync(storage.databasePath).mode & 0o777, 0o600);
  assert.equal(existsSync(join(f.root, '.keystone')), false);
  await storage.prepare();
  assert.equal(lstatSync(storage.databasePath).size, 0);
});

test('HOME rejects final root/projects/database/sidecar symlinks without following them', async t => {
  for (const component of ['root', 'projects', 'keystone.sqlite', 'keystone.sqlite-wal', 'keystone.sqlite-shm']) {
    await t.test(component, async t => {
      const f = fixture(t), root = join(f.root, 'home');
      const protectedPath = join(f.root, component === 'root' || component === 'projects' ? 'protected-dir' : 'protected-file');
      if (component === 'root' || component === 'projects') mkdirSync(protectedPath);
      else writeFileSync(protectedPath, 'protected original');
      if (component !== 'root') mkdirSync(root);
      symlinkSync(protectedPath, component === 'root' ? root : join(root, component));
      await assert.rejects(new ProjectStorage(root).prepare(), code('WORKSPACE_MISMATCH'));
      if (component === 'root' || component === 'projects') assert.deepEqual(readdirSync(protectedPath), []);
      else assert.equal(readFileSync(protectedPath, 'utf8'), 'protected original');
    });
  }
});

test('project metadata requires the saved exact per-ID binding and prepares only that directory', async t => {
  const f = fixture(t), { storage, store } = await target(f);
  const workspaceRoot = join(f.root, 'code'); mkdirSync(workspaceRoot);
  put(store, 'r_bound', { binding: { workspaceRoot, projectsRoot: storage.projectsRoot } });
  const expected = { id: 'r_bound', workspaceRoot, dataPath: join(storage.projectsRoot, 'r_bound'),
    databasePath: storage.databasePath, mode: 'home' };
  assert.deepEqual(storage.project(store, 'r_bound'), expected);
  assert.equal(existsSync(expected.dataPath), false);
  assert.deepEqual(await storage.prepareProject(store, 'r_bound'), expected);
  assert.equal(lstatSync(expected.dataPath).mode & 0o777, 0o700);
  put(store, 'r_unbound');
  assert.throws(() => storage.project(store, 'r_unbound'), code('WORKSPACE_MISMATCH'));
  for (const id of ['../r_bound', '', 'x'.repeat(257)]) assert.throws(() => storage.project(store, id), code('WORKSPACE_MISMATCH'));
  store.db.prepare('UPDATE projects SET data_path = ? WHERE id = ?').run(join(f.root, 'elsewhere'), 'r_bound');
  assert.throws(() => storage.project(store, 'r_bound'), code('WORKSPACE_MISMATCH'));
  assert.equal(existsSync(join(f.root, 'elsewhere')), false);
});

test('prepareProject refuses a symlink in the project location', async t => {
  const f = fixture(t), { storage, store } = await target(f);
  put(store, 'r_bound', { binding: { workspaceRoot: f.root, projectsRoot: storage.projectsRoot } });
  const outside = join(f.root, 'outside'); mkdirSync(outside);
  symlinkSync(outside, join(storage.projectsRoot, 'r_bound'));
  await assert.rejects(storage.prepareProject(store, 'r_bound'), code('WORKSPACE_MISMATCH'));
  assert.deepEqual(readdirSync(outside), []);
});

test('purgeOutputs removes only the archived outputs and refuses symlinked targets', async t => {
  const f = fixture(t), { storage, store } = await target(f);
  const binding = { workspaceRoot: f.root, projectsRoot: storage.projectsRoot };
  put(store, 'r_keep', { binding });
  const project = await storage.prepareProject(store, 'r_keep');
  const outputs = join(project.dataPath, 'outputs');
  mkdirSync(outputs, { recursive: true });
  writeFileSync(join(outputs, 'result.json'), '{}');
  assert.deepEqual(await storage.purgeOutputs(store, 'r_keep'), { removed: 1, path: outputs });
  assert.equal(existsSync(outputs), false);
  assert.equal(lstatSync(project.dataPath).isDirectory(), true);
  assert.deepEqual(await storage.purgeOutputs(store, 'r_keep'), { removed: 0, path: outputs });

  mkdirSync(outputs, { recursive: true });
  const outside = join(f.root, 'outside-outputs'); mkdirSync(outside);
  writeFileSync(join(outside, 'keep.txt'), 'keep');
  rmSync(outputs, { recursive: true, force: true });
  symlinkSync(outside, outputs);
  await assert.rejects(storage.purgeOutputs(store, 'r_keep'), code('WORKSPACE_MISMATCH'));
  assert.deepEqual(readdirSync(outside), ['keep.txt']);
});

test('inspect of an absent current-workspace legacy source is read-only and returns the pure legacy shape', async t => {
  const f = fixture(t), { storage, store } = await target(f);
  const workspace = join(f.root, 'empty-workspace'); mkdirSync(workspace);
  assert.deepEqual(await storage.inspectLegacy(store, workspace), { available: false,
    sourceDatabase: join(workspace, '.keystone', 'keystone.sqlite'), fingerprint: null, count: 0,
    activeAttempts: 0, conflicts: 0, alreadyImported: false });
  assert.deepEqual(readdirSync(workspace), []);
  await assert.rejects(storage.importLegacy(store, workspace, '0'.repeat(64)), code('LEGACY_CHANGED'));
  assert.deepEqual(readdirSync(workspace), []);
  assertEmptyImport(store, storage);
});

test('schema1 import preserves IDs/version/revision/raw history/raw receipts and reassigns global history seq', async t => {
  const f = fixture(t), { storage, store } = await target(f);
  put(store, 'home_project');
  const source = legacy(f, { ids: ['z_old', 'a_old'], shiftSeq: 40 });
  const original = rows(source.db);
  const info = await inspected(storage, store, source);
  assert.equal(info.count, 2); assert.equal(info.activeAttempts, 0); assert.equal(info.conflicts, 0);
  assert.equal(info.fingerprint, hash(JSON.stringify(original)));
  const result = await storage.importLegacy(store, source.root, info.fingerprint);
  assert.deepEqual(result, { imported: 2, projectIds: ['a_old', 'z_old'], replayed: false });
  for (const row of original.requirements) {
    assert.equal(store.get(row.id).version, 7); assert.equal(store.get(row.id).revision, 2);
    const stored = store.db.prepare('SELECT * FROM requirements WHERE id = ?').get(row.id);
    const storedData = JSON.parse(stored.data); const sourceData = JSON.parse(row.data);
    assert.ok(Array.isArray(storedData.criteria));
    delete storedData.criteria; delete storedData.relations;
    for (const key of ['acceptance', 'qualityChecks']) if (!(key in sourceData)) delete storedData[key];
    assert.deepEqual(storedData, sourceData);
    assert.deepEqual({ id: stored.id, revision: stored.revision, updated_at: stored.updated_at }, { id: row.id, revision: row.revision, updated_at: row.updated_at });
    assert.deepEqual(storage.project(store, row.id), { id: row.id, workspaceRoot: source.root,
      dataPath: join(storage.projectsRoot, row.id), databasePath: storage.databasePath, mode: 'home' });
  }
  const importedHistory = store.db.prepare("SELECT seq, requirement_id, revision, data FROM history WHERE requirement_id <> 'home_project' ORDER BY seq").all();
  assert.deepEqual(importedHistory.map(row => row.seq), [2, 3, 4, 5]);
  assert.deepEqual(importedHistory.map(({ seq, ...row }) => ({ ...row })), original.history.map(({ seq, ...row }) => row));
  const importedEvents = store.db.prepare("SELECT requirement_id, revision, type, payload, actor, schema_version FROM events WHERE requirement_id <> 'home_project' ORDER BY seq").all();
  assert.equal(importedEvents.length, original.history.length);
  assert.ok(importedEvents.every(event => event.type === 'legacy.history' && event.schema_version === 0));
  assert.deepEqual(importedEvents.map(event => event.payload), original.history.map(row => row.data));
  assert.equal(store.events('a_old').total, 2);
  const importedRequests = store.db.prepare("SELECT session_id, request_id, hash, response, requirement_id, created_at FROM requests WHERE session_id = 'legacy-session' ORDER BY session_id, request_id").all();
  assert.deepEqual(importedRequests.map(row => ({ ...row })), original.requests);
  assert.deepEqual(store.importReceipt(source.root).data.historySeq, [[41, 2], [42, 3], [43, 4], [44, 5]]);
  const create = source.createRequests.get('a_old');
  const expectedReceipt = JSON.parse(original.requests.find(row => row.request_id === create.requestId).response);
  const replay = store.transact(create, actor, () => {}, () => { throw new Error('must not rerun original create'); });
  assert.deepEqual(replay, expectedReceipt);
  assert.equal(store.get('a_old').revision, 2);
  assert.deepEqual(rows(source.db), original, 'source SQL facts must remain untouched');
  assert.equal(source.db.prepare('PRAGMA user_version').get().user_version, 1);
  assert.deepEqual(stageNames(storage), []);
});

test('schema1 import links legacy text verification to the migrated criterion', async t => {
  const f = fixture(t), { storage, store } = await target(f);
  const source = legacy(f, { ids: ['r_legacy'] });
  const row = source.db.prepare("SELECT id, data FROM requirements WHERE id = 'r_legacy'").get();
  const data = JSON.parse(row.data); data.acceptance = ['Legacy works', 'Legacy works']; data.qualityChecks = [];
  data.verifications = [{ id: 'verification-legacy', targetType: 'requirement', targetId: data.id,
    targetVersion: 1, check: 'Legacy works', result: 'failed', basis: 'agent_report', evidence: 'legacy', author: actor, createdAt: '2026-01-01T00:00:00.000Z' }];
  source.db.prepare('UPDATE requirements SET data = ? WHERE id = ?').run(JSON.stringify(data), row.id);
  const info = await inspected(storage, store, source);
  await storage.importLegacy(store, source.root, info.fingerprint);
  const imported = store.get('r_legacy');
  assert.equal(imported.criteria.length, 2);
  assert.equal(imported.verifications[0].criterionId, imported.criteria[0].id);
  assert.deepEqual(imported.criteria.map(item => item.text), ['Legacy works', 'Legacy works']);
});

test('two nonconflicting schema1 sources share one global history sequence without changing event JSON', async t => {
  const f = fixture(t), { storage, store } = await target(f);
  const first = legacy(f, { name: 'first', ids: ['first'] });
  const second = legacy(f, { name: 'second', ids: ['second'] });
  for (const source of [first, second]) {
    const info = await inspected(storage, store, source);
    await storage.importLegacy(store, source.root, info.fingerprint);
  }
  assert.deepEqual(store.db.prepare('SELECT seq FROM history ORDER BY seq').all().map(row => row.seq), [1, 2, 3, 4]);
  assert.deepEqual(store.importReceipt(second.root).data.historySeq, [[1, 3], [2, 4]]);
  assert.deepEqual(store.db.prepare("SELECT data FROM history WHERE requirement_id = 'second' ORDER BY seq").all().map(row => row.data), rows(second.db).history.map(row => row.data));
});

test('same source+fingerprint replays its committed result without comparing evolved target facts or old files', async t => {
  const f = fixture(t), { storage, store } = await target(f);
  let saved;
  const source = legacy(f, { mutate(r, root) { saved = output(root); r.attempts = [attempt(root, saved)]; } });
  const info = await inspected(storage, store, source);
  await storage.importLegacy(store, source.root, info.fingerprint);
  const current = store.get('r_old');
  store.transact({ action: 'update_requirement', requirementId: 'r_old', requestId: 'new-home-intent',
    expectedRevision: current.revision, data: { reason: 'after import' } }, actor, () => {}, r => {
    r.version++; r.title = 'Evolved in HOME'; return { requirement: r };
  });
  // An immutable source file may later be absent. Receipt replay must not reopen/copy it.
  rmSync(f.own(saved.filename));
  const before = rows(store.db), file = fileURLToPath(store.get('r_old').attempts[0].outputUri);
  assert.equal(readFileSync(file, 'utf8'), saved.raw);
  assert.deepEqual(await storage.importLegacy(store, source.root, info.fingerprint), { imported: 1, projectIds: ['r_old'], replayed: true });
  assert.deepEqual(rows(store.db), before);
  assert.equal(store.get('r_old').title, 'Evolved in HOME');
  const afterInspect = await inspected(storage, store, source);
  assert.equal(afterInspect.alreadyImported, true); assert.equal(afterInspect.conflicts, 0);
});

test('concurrent same-snapshot imports publish once and replay the committed transaction on the other call', async t => {
  const f = fixture(t), { storage, store } = await target(f);
  const source = legacy(f, { mutate(r, root) { const saved = output(root); r.attempts = [attempt(root, saved)]; } });
  const info = await inspected(storage, store, source);
  const results = await Promise.all([
    storage.importLegacy(store, source.root, info.fingerprint),
    storage.importLegacy(store, source.root, info.fingerprint),
  ]);
  assert.deepEqual(results.map(result => result.replayed).sort(), [false, true]);
  assert.equal(store.list().total, 1);
  assert.equal(store.db.prepare('SELECT count(*) AS n FROM imports').get().n, 1);
  assert.equal(store.history('r_old').total, 2);
  assert.equal(readdirSync(join(storage.projectsRoot, 'r_old', 'outputs')).length, 1);
  assert.deepEqual(stageNames(storage), []);
});

test('fingerprint covers raw response strings and changed snapshots fail before writing any import facts', async t => {
  const f = fixture(t), { storage, store } = await target(f), source = legacy(f);
  const old = await inspected(storage, store, source);
  source.db.exec("UPDATE requests SET response = response || ' '");
  const changed = await inspected(storage, store, source);
  assert.notEqual(changed.fingerprint, old.fingerprint);
  await assert.rejects(storage.importLegacy(store, source.root, old.fingerprint), code('LEGACY_CHANGED'));
  assertEmptyImport(store, storage);
  await storage.importLegacy(store, source.root, changed.fingerprint);
  source.db.exec("UPDATE history SET data = data || ' '");
  const changedAgain = await inspected(storage, store, source);
  await assert.rejects(storage.importLegacy(store, source.root, changedAgain.fingerprint), code('IMPORT_CONFLICT'));
  assert.equal(store.get('r_old').revision, 2);
});

test('inspect counts every held state beyond its short sample and import refuses all active/uncertain execution', async t => {
  const f = fixture(t), { storage, store } = await target(f);
  const statuses = ['dispatching', 'running', 'cancelling', 'unknown'];
  const source = legacy(f, { mutate(r, root) {
    r.attempts = Array.from({ length: 28 }, (_, n) => ({ id: `attempt_${n}`, status: statuses[n % 4], projectRoot: root }));
  } });
  const info = await inspected(storage, store, source);
  assert.equal(info.activeAttempts, 28); assert.equal(info.activeAttemptIds.length, 20);
  await assert.rejects(storage.importLegacy(store, source.root, info.fingerprint), error => code('LEGACY_BUSY')(error) && error.details.activeAttempts === 28);
  assertEmptyImport(store, storage);
});

test('Attempt.projectRoot mismatch is never silently rebound to the currently selected source', async t => {
  const f = fixture(t), { storage, store } = await target(f);
  const source = legacy(f, { mutate(r) { r.attempts = [{ id: 'attempt_old', status: 'completed', projectRoot: '/different-workspace' }]; } });
  await assert.rejects(storage.inspectLegacy(store, source.root), code('WORKSPACE_MISMATCH'));
  assertEmptyImport(store, storage);
});

test('project ID collision rejects the entire batch and retains all original source rows', async t => {
  const f = fixture(t), { storage, store } = await target(f);
  put(store, 'r_collision');
  const source = legacy(f, { ids: ['r_collision', 'r_other'] }), original = rows(source.db);
  const info = await inspected(storage, store, source);
  assert.equal(info.conflicts, 1);
  await assert.rejects(storage.importLegacy(store, source.root, info.fingerprint), code('IMPORT_CONFLICT'));
  assert.equal(store.list().total, 1); assert.equal(store.get('r_other'), null);
  assert.deepEqual(rows(source.db), original);
  assert.deepEqual(readdirSync(storage.projectsRoot), []);
});

test('the global session/request primary key conflicts even when its hash and response match', async t => {
  const f = fixture(t), { storage, store } = await target(f);
  put(store, 'home_project', { sessionId: actor.sessionId, requestId: 'create-r_old' });
  const source = legacy(f);
  const existing = store.db.prepare('SELECT hash, response FROM requests WHERE request_id = ?').get('create-r_old');
  source.db.prepare('UPDATE requests SET hash = ?, response = ? WHERE request_id = ?').run(existing.hash, existing.response, 'create-r_old');
  const info = await inspected(storage, store, source);
  assert.equal(info.conflicts, 1);
  assert.deepEqual(info.conflictIds, ['legacy-session/create-r_old']);
  await assert.rejects(storage.importLegacy(store, source.root, info.fingerprint), code('IMPORT_CONFLICT'));
  assert.equal(store.list().total, 1); assert.equal(store.get('r_old'), null);
  assert.equal(store.db.prepare('SELECT count(*) AS n FROM imports').get().n, 0);
});

test('an empty schema1 source returns zero projects without creating an import receipt or stage', async t => {
  const f = fixture(t), { storage, store } = await target(f), source = legacy(f, { ids: [] });
  const info = await inspected(storage, store, source);
  assert.equal(info.count, 0);
  assert.equal(info.fingerprint, hash('{"schemaVersion":1,"requirements":[],"history":[],"requests":[]}'));
  assert.deepEqual(await storage.importLegacy(store, source.root, info.fingerprint), { imported: 0, projectIds: [], replayed: false });
  assertEmptyImport(store, storage);
});

test('legacy schemas, table columns, foreign keys, JSON and aggregate identity are checked fail-closed', async t => {
  const cases = [
    ['schema 0', db => db.exec('PRAGMA user_version = 0'), 'STORAGE_VERSION'],
    ['schema 2', db => db.exec('PRAGMA user_version = 2'), 'STORAGE_VERSION'],
    ['missing table', db => db.exec('DROP TABLE requests'), 'STORAGE_CORRUPT'],
    ['extra column', db => db.exec('ALTER TABLE requests ADD COLUMN extra TEXT'), 'STORAGE_CORRUPT'],
    ['foreign key violation', db => db.exec('PRAGMA foreign_keys = OFF; DELETE FROM requirements'), 'STORAGE_CORRUPT'],
    ['invalid history JSON', db => db.exec("UPDATE history SET data = '{bad'"), 'STORAGE_CORRUPT'],
    ['invalid response JSON', db => db.exec("UPDATE requests SET response = '{bad'"), 'STORAGE_CORRUPT'],
    ['aggregate revision mismatch', db => db.exec('UPDATE requirements SET revision = revision + 1'), 'STORAGE_CORRUPT'],
    ['aggregate policy corruption', db => db.exec("UPDATE requirements SET data = json_set(data, '$.policy.mode', 'future-policy')"), 'STORAGE_CORRUPT'],
  ];
  for (const [label, mutate, expected] of cases) await t.test(label, async t => {
    const f = fixture(t), { storage, store } = await target(f), source = legacy(f);
    mutate(source.db);
    await assert.rejects(storage.inspectLegacy(store, source.root), code(expected));
    assertEmptyImport(store, storage);
    assert.equal(existsSync(source.filename), true);
  });
});

test('non-SQLite source bytes are a typed failure and are not reinitialized', async t => {
  const f = fixture(t), { storage, store } = await target(f);
  const root = join(f.root, 'workspace'); mkdirSync(join(root, '.keystone'), { recursive: true });
  const filename = join(root, '.keystone', 'keystone.sqlite'); writeFileSync(filename, 'not a sqlite database');
  await assert.rejects(storage.inspectLegacy(store, root), code('STORAGE_CORRUPT'));
  assert.equal(readFileSync(filename, 'utf8'), 'not a sqlite database');
  assertEmptyImport(store, storage);
});

test('legacy directory/database/WAL/SHM symlinks are refused before SQLite follows them', async t => {
  for (const component of ['directory', 'database', '-wal', '-shm']) await t.test(component, async t => {
    const f = fixture(t), { storage, store } = await target(f), source = legacy(f);
    source.db.close();
    const original = rows(newReadOnly(f, source.filename));
    if (component === 'directory' || component === 'database') {
      const from = component === 'directory' ? dirname(source.filename) : source.filename;
      const to = component === 'directory' ? join(source.root, 'retained-source') : source.filename + '.retained';
      renameSync(f.own(from), f.own(to)); symlinkSync(to, from);
    } else {
      const protectedFile = join(f.root, 'protected-file'); writeFileSync(protectedFile, 'untouched');
      const sidecar = source.filename + component;
      if (existsSync(sidecar)) rmSync(f.own(sidecar));
      symlinkSync(protectedFile, sidecar);
    }
    await assert.rejects(storage.inspectLegacy(store, source.root), code('WORKSPACE_MISMATCH'));
    assertEmptyImport(store, storage);
    assert.equal(original.requirements.length, 1);
  });
});

function newReadOnly(f, filename) {
  const db = new DatabaseSync(filename, { readOnly: true }); f.handles.push(db); return db;
}

test('verified current and late native outputs copy per project and relocate only current known URIs', async t => {
  const f = fixture(t), { storage, store } = await target(f);
  let first, late, second;
  const externalUri = pathToFileURL(join(f.root, 'external-user-artifact.txt')).href;
  const source = legacy(f, { ids: ['r_first', 'r_second'], mutate(r, root) {
    if (r.id === 'r_first') {
      first = output(root); late = output(root, { text: 'Late immutable result' });
      r.attempts = [attempt(root, first, { inputContext: { previousUri: first.uri },
        lateResults: [{ attemptId: 'attempt_1', outputUri: late.uri, outputMeta: late.meta }] })];
      r.artifacts = [{ id: 'artifact_native', uri: first.uri }, { id: 'artifact_late', uri: late.uri },
        { id: 'artifact_external', uri: externalUri }];
    } else {
      second = output(root, { id: 'attempt_2', childSessionId: 'child_2', text: 'Second project' });
      r.attempts = [attempt(root, second, { id: 'attempt_2', childSessionId: 'child_2' })];
    }
  } });
  const before = rows(source.db), info = await inspected(storage, store, source);
  await storage.importLegacy(store, source.root, info.fingerprint);
  const imported = store.get('r_first'), native = imported.attempts[0];
  for (const [id, saved] of [['r_first', first], ['r_first', late], ['r_second', second]]) {
    const filename = join(storage.projectsRoot, id, 'outputs', saved.filename.split('/').at(-1));
    assert.equal(readFileSync(filename, 'utf8'), saved.raw);
    assert.equal(lstatSync(filename).mode & 0o777, 0o600);
    assert.equal(readFileSync(saved.filename, 'utf8'), saved.raw);
    assert.equal(store.importReceipt(source.root).data.outputUris.find(([uri]) => uri === saved.uri)[1], pathToFileURL(filename).href);
  }
  assert.notEqual(native.outputUri, first.uri);
  assert.deepEqual(native.outputMeta, first.meta);
  assert.equal(native.inputContext.previousUri, first.uri);
  assert.equal(imported.artifacts[0].uri, native.outputUri);
  assert.equal(imported.artifacts[1].uri, native.lateResults[0].outputUri);
  assert.equal(imported.artifacts[2].uri, externalUri);
  assert.deepEqual(rows(source.db), before);
  assert.deepEqual(store.db.prepare("SELECT data FROM history WHERE requirement_id = 'r_first' ORDER BY seq").all().map(row => row.data), before.history.filter(row => row.requirement_id === 'r_first').map(row => row.data));
  assert.deepEqual(stageNames(storage), []);
});

test('unsafe or corrupted native output references abort all SQL/filesystem import changes', async t => {
  const scenarios = [
    ['wrong SHA', (f, saved) => writeFileSync(saved.filename, saved.raw.replace('Native result', 'Broken result'))],
    ['wrong bytes', (f, saved, a) => { a.outputMeta = { ...saved.meta, originalBytes: saved.meta.originalBytes + 1 }; }],
    ['wrong name', (f, saved, a) => { const filename = join(dirname(saved.filename), 'other.json'); renameSync(f.own(saved.filename), f.own(filename)); a.outputUri = pathToFileURL(filename).href; }],
    ['outside outputs', (f, saved, a) => { const filename = join(f.root, saved.filename.split('/').at(-1)); renameSync(f.own(saved.filename), f.own(filename)); a.outputUri = pathToFileURL(filename).href; }],
    ['file symlink', (f, saved) => { const retained = saved.filename + '.retained'; renameSync(f.own(saved.filename), f.own(retained)); symlinkSync(retained, saved.filename); }],
    ['directory symlink', (f, saved) => { const folder = dirname(saved.filename), retained = folder + '-retained'; renameSync(f.own(folder), f.own(retained)); symlinkSync(retained, folder); }],
    ['non-file URI', (f, saved, a) => { a.outputUri = 'https://example.test/attempt.json'; }],
    ['missing metadata', (f, saved, a) => { delete a.outputMeta; }],
    ['metadata without URI', (f, saved, a) => { delete a.outputUri; }],
    ['JSON attempt identity', (f, saved, a) => rewriteOutput(f, saved, a, record => { record.attemptId = 'other_attempt'; })],
    ['JSON child identity', (f, saved, a) => rewriteOutput(f, saved, a, record => { record.childSessionId = 'other_child'; })],
    ['late output outside root', (f, saved, a) => { a.lateResults = [{ attemptId: a.id, outputUri: 'file:///tmp/external.json', outputMeta: saved.meta }]; }],
  ];
  for (const [label, perturb] of scenarios) await t.test(label, async t => {
    const f = fixture(t), { storage, store } = await target(f);
    const source = legacy(f, { mutate(r, root) { const saved = output(root), a = attempt(root, saved); perturb(f, saved, a); r.attempts = [a]; } });
    const info = await inspected(storage, store, source), original = rows(source.db);
    await assert.rejects(storage.importLegacy(store, source.root, info.fingerprint), error =>
      error instanceof KeystoneError && ['WORKSPACE_MISMATCH', 'STORAGE_CORRUPT'].includes(error.code));
    assertEmptyImport(store, storage);
    assert.deepEqual(rows(source.db), original);
  });
});

function rewriteOutput(f, saved, a, mutate) {
  const record = JSON.parse(saved.raw); mutate(record);
  const raw = JSON.stringify(record), sha256 = hash(raw);
  const filename = join(dirname(saved.filename), `${a.id}-${sha256}.json`);
  writeFileSync(filename, raw, { flag: 'wx', mode: 0o600 });
  a.outputUri = pathToFileURL(filename).href; a.outputMeta = { sha256, originalBytes: Buffer.byteLength(raw) };
}

test('an oversized snapshot fails with a declared row limit without truncating or importing facts', async t => {
  const f = fixture(t), { storage, store } = await target(f), source = legacy(f);
  source.db.exec('BEGIN');
  const insert = source.db.prepare('INSERT INTO history (requirement_id, revision, data) VALUES (?, ?, ?)');
  try {
    for (let n = 0; n < 100_000; n++) insert.run('r_old', 1, '{}');
    source.db.exec('COMMIT');
  } catch (cause) { source.db.exec('ROLLBACK'); throw cause; }
  assert.equal(source.db.prepare('SELECT count(*) AS n FROM history').get().n, 100_002);
  await assert.rejects(storage.inspectLegacy(store, source.root), error => code('INPUT_TOO_LARGE')(error)
    && error.details.maxRows === 100_000);
  assertEmptyImport(store, storage);
  assert.equal(source.db.prepare('SELECT count(*) AS n FROM history').get().n, 100_002);
});

test('an oversized output is explicitly refused rather than silently truncated', async t => {
  const f = fixture(t), { storage, store } = await target(f);
  const source = legacy(f, { mutate(r, root) {
    const saved = output(root); truncateSync(saved.filename, 64 * 1024 * 1024 + 1);
    const a = attempt(root, saved); a.outputMeta = { ...saved.meta, originalBytes: 64 * 1024 * 1024 + 1 };
    r.attempts = [a];
  } });
  const info = await inspected(storage, store, source);
  await assert.rejects(storage.importLegacy(store, source.root, info.fingerprint), code('INPUT_TOO_LARGE'));
  assertEmptyImport(store, storage);
});

test('identity lstat failure immediately after stage mkdir reports and retains the unverified directory across retry', async t => {
  const f = fixture(t), { storage, store } = await target(f);
  let saved;
  const source = legacy(f, { mutate(r, root) { saved = output(root); r.attempts = [attempt(root, saved)]; } });
  const originalSource = rows(source.db), info = await inspected(storage, store, source);
  const parent = join(storage.root, '.staging');
  const originalMkdir = fs.promises.mkdir, originalLstat = fs.promises.lstat, originalRm = fs.promises.rm;
  const originalImport = store.importSnapshot.bind(store);
  const removed = [];
  let createdStage, retainedStage, failure, injections = 0, imports = 0;
  store.importSnapshot = (...args) => { imports++; return originalImport(...args); };
  // Real mkdir finishes first; only the very next identity lstat gets an EIO.
  // Keep real SQL/FS and observe that no deletion occurs without a captured inode.
  fs.promises.mkdir = async (filename, ...args) => {
    const result = await originalMkdir(filename, ...args);
    if (dirname(filename) === parent) {
      f.own(filename);
      assert.equal(lstatSync(filename).isDirectory(), true);
      createdStage = filename;
    }
    return result;
  };
  fs.promises.lstat = async (filename, ...args) => {
    if (filename === createdStage && injections === 0) {
      retainedStage = filename; injections++;
      const error = new Error('injected identity lstat EIO after mkdir'); error.code = 'EIO'; throw error;
    }
    return originalLstat(filename, ...args);
  };
  fs.promises.rm = async (filename, ...args) => {
    removed.push(filename); return originalRm(filename, ...args);
  };
  syncBuiltinESMExports();
  try {
    await assert.rejects(storage.importLegacy(store, source.root, info.fingerprint), error => {
      failure = error;
      return code('IMPORT_CLEANUP_FAILED')(error);
    });
    assert.equal(injections, 1);
    assert.equal(failure.details.stagePath, retainedStage);
    assert.match(retainedStage.slice(parent.length + 1), /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
    assert.equal(failure.details.cause, 'injected identity lstat EIO after mkdir');
    assert.equal(failure.details.retained, true);
    assert.match(failure.message, /已保留/);
    assert.deepEqual(removed, [], 'no reliable inode was captured, so rm must never run');
    assert.equal(imports, 0, 'failure precedes the business transaction');
    for (const table of ['requirements', 'projects', 'history', 'requests', 'imports']) {
      assert.equal(store.db.prepare(`SELECT count(*) AS n FROM ${table}`).get().n, 0);
    }
    assert.deepEqual(readdirSync(storage.projectsRoot), []);
    assert.deepEqual(stageNames(storage), [retainedStage.slice(parent.length + 1)]);
    assert.deepEqual(readdirSync(retainedStage), []);
    assert.deepEqual(rows(source.db), originalSource);
    assert.equal(readFileSync(saved.filename, 'utf8'), saved.raw);
    const identity = lstatSync(retainedStage);
    writeFileSync(join(retainedStage, 'reported-diagnostic'), 'retain until explicitly inspected', { flag: 'wx', mode: 0o600 });

    const result = await storage.importLegacy(store, source.root, info.fingerprint);
    assert.deepEqual(result, { imported: 1, projectIds: ['r_old'], replayed: false });
    assert.equal(imports, 1);
    assert.notEqual(createdStage, retainedStage);
    assert.deepEqual(removed, [createdStage], 'retry cleans only the new, verified stage');
    assert.deepEqual(stageNames(storage), [retainedStage.slice(parent.length + 1)]);
    assert.equal(lstatSync(retainedStage).ino, identity.ino);
    assert.equal(readFileSync(join(retainedStage, 'reported-diagnostic'), 'utf8'), 'retain until explicitly inspected');
    assert.equal(readFileSync(fileURLToPath(store.get('r_old').attempts[0].outputUri), 'utf8'), saved.raw);
    assert.deepEqual(rows(source.db), originalSource);
    assert.equal(store.importReceipt(source.root).fingerprint, info.fingerprint);
  } finally {
    fs.promises.mkdir = originalMkdir; fs.promises.lstat = originalLstat; fs.promises.rm = originalRm;
    syncBuiltinESMExports();
  }
});

test('a preexisting target directory is retained byte-for-byte without publishing anything', async t => {
  const f = fixture(t), { storage, store } = await target(f), source = legacy(f);
  const directory = join(storage.projectsRoot, 'r_old'); mkdirSync(directory);
  const marker = join(directory, 'user-data'); writeFileSync(marker, 'do not cover');
  const info = await inspected(storage, store, source);
  await assert.rejects(storage.importLegacy(store, source.root, info.fingerprint), code('IMPORT_CONFLICT'));
  assert.equal(readFileSync(marker, 'utf8'), 'do not cover');
  assert.deepEqual(readdirSync(directory), ['user-data']);
  assert.equal(store.get('r_old'), null); assert.deepEqual(stageNames(storage), []);
});

test('publication rechecks an independently created target inside the Store transaction', async t => {
  const f = fixture(t), { storage, store } = await target(f), source = legacy(f);
  const originalImport = store.importSnapshot.bind(store);
  const directory = join(storage.projectsRoot, 'r_old');
  store.importSnapshot = (snapshot, options) => {
    mkdirSync(directory); writeFileSync(join(directory, 'independent'), 'preserve');
    return originalImport(snapshot, options);
  };
  const info = await inspected(storage, store, source);
  await assert.rejects(storage.importLegacy(store, source.root, info.fingerprint), code('IMPORT_CONFLICT'));
  assert.equal(store.get('r_old'), null);
  assert.equal(store.db.prepare('SELECT count(*) AS n FROM history').get().n, 0);
  assert.equal(readFileSync(join(directory, 'independent'), 'utf8'), 'preserve');
  assert.deepEqual(stageNames(storage), []);
});

test('a mid-publication rename failure undoes all earlier whole-directory moves', async t => {
  const f = fixture(t), { storage, store } = await target(f), source = legacy(f, { ids: ['r_a', 'r_b'] });
  const originalRename = fs.renameSync;
  let publications = 0;
  // Fault injection only at a filesystem error that is otherwise not deterministic locally.
  // All directories, SQLite transactions, the first rename and the undo are real.
  fs.renameSync = (from, to) => {
    f.own(from); f.own(to);
    if (dirname(to) === storage.projectsRoot && ++publications === 2) {
      const error = new Error('injected second rename failure'); error.code = 'EIO'; throw error;
    }
    return originalRename(from, to);
  };
  syncBuiltinESMExports();
  try {
    const info = await inspected(storage, store, source);
    await assert.rejects(storage.importLegacy(store, source.root, info.fingerprint), error => code('STORAGE_CORRUPT')(error)
      && error.details.cause.includes('injected second rename failure'));
    assert.equal(publications, 2);
    assertEmptyImport(store, storage);
  } finally { fs.renameSync = originalRename; syncBuiltinESMExports(); }
});

test('real SQLite deferred-FK COMMIT failure synchronously undoes published directories and rolls back every row', async t => {
  const f = fixture(t), { storage, store } = await target(f);
  const source = legacy(f, { ids: ['r_a', 'r_b'] }), original = rows(source.db);
  store.db.exec(`CREATE TABLE deferred_import_guard (requirement_id TEXT REFERENCES requirements(id) DEFERRABLE INITIALLY DEFERRED);
    CREATE TEMP TRIGGER fail_import_commit AFTER INSERT ON imports BEGIN
      INSERT INTO deferred_import_guard VALUES ('missing-requirement');
    END;`);
  const originalImport = store.importSnapshot.bind(store);
  let published = false, undone = false;
  store.importSnapshot = (snapshot, options) => originalImport(snapshot, { ...options, publish() {
    const undo = options.publish();
    published = snapshot.requirements.every(row => lstatSync(join(storage.projectsRoot, row.id)).isDirectory());
    return () => { undo(); undone = true; };
  } });
  const info = await inspected(storage, store, source);
  await assert.rejects(storage.importLegacy(store, source.root, info.fingerprint), error => code('STORAGE_CORRUPT')(error)
    && /FOREIGN KEY constraint failed/.test(error.details.cause));
  assert.equal(published, true, 'the real COMMIT failure must happen after directory publication');
  assert.equal(undone, true);
  assertEmptyImport(store, storage);
  for (const table of ['projects', 'history', 'requests', 'deferred_import_guard']) assert.equal(store.db.prepare(`SELECT count(*) AS n FROM ${table}`).get().n, 0);
  assert.deepEqual(rows(source.db), original);
});

test('a committed import remains successful when cleanup detects that its owned stage was replaced', async t => {
  const f = fixture(t), { storage, store } = await target(f), source = legacy(f);
  const protectedDir = join(f.root, 'protected-dir'); mkdirSync(protectedDir); writeFileSync(join(protectedDir, 'keep'), 'protected');
  const originalImport = store.importSnapshot.bind(store);
  let diagnosticPath;
  store.importSnapshot = (snapshot, options) => {
    const result = originalImport(snapshot, options);
    const parent = join(storage.root, '.staging'), [id] = readdirSync(parent);
    diagnosticPath = join(parent, id);
    const retained = diagnosticPath + '-retained';
    renameSync(f.own(diagnosticPath), f.own(retained));
    symlinkSync(protectedDir, diagnosticPath);
    return result;
  };
  const info = await inspected(storage, store, source);
  const result = await storage.importLegacy(store, source.root, info.fingerprint);
  assert.equal(result.imported, 1); assert.equal(result.replayed, false);
  assert.equal(result.warning.code, 'IMPORT_CLEANUP_FAILED'); assert.equal(result.warning.stagePath, diagnosticPath);
  assert.equal(store.get('r_old').revision, 2);
  assert.equal(store.importReceipt(source.root).fingerprint, info.fingerprint);
  assert.equal(readFileSync(join(protectedDir, 'keep'), 'utf8'), 'protected');
  assert.equal(lstatSync(diagnosticPath).isSymbolicLink(), true, 'cleanup must not delete an unowned replacement');
});
