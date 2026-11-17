import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { ensure, KeystoneError } from './errors.js';
import { LIMITS } from './contracts.js';
import { EVENT_SCHEMA_VERSION, LEGACY_EVENT_SCHEMA_VERSION, eventPayload, eventType } from './events.js';
import { normalizeAggregateCriteria, normalizeAggregateVerifications, normalizeStageMetadata } from './criteria.js';
import { RELATION_KINDS, normalizeAggregateRelations } from './relations.js';

const SCHEMA_VERSION = 5;
const collections = { story: 'stories', stage: 'stages', task: 'tasks', attempt: 'attempts',
  artifact: 'artifacts', verification: 'verifications', report: 'reports', checkpoint: 'checkpoints',
  issue: 'issues', decision: 'decisions', workspace: 'workspaces', integration: 'integrations' };
const entityStates = { status: ['active', 'paused', 'delivered', 'cancelled'],
  stories: ['planned', 'active', 'ready_for_integration', 'completed', 'cancelled'],
  stages: ['pending', 'active', 'waiting_confirmation', 'completed', 'skipped'],
  tasks: ['planned', 'running', 'submitted', 'accepted', 'cancelled'],
  attempts: ['dispatching', 'running', 'cancelling', 'completed', 'failed', 'interrupted', 'unknown'] };

function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map(k => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
  return JSON.stringify(value);
}

function parse(json, label) {
  try { return JSON.parse(json); } catch (cause) {
    throw new KeystoneError('STORAGE_CORRUPT', `Invalid stored ${label}.`, { cause: cause.message });
  }
}

export function checkRequirement(row) {
  if (!row) return null;
  const r = parse(row.data, 'requirement');
  ensure(r && r.id === row.id && r.revision === row.revision && Number.isSafeInteger(r.version) && r.version > 0,
    'STORAGE_CORRUPT', 'Stored requirement identity or version is inconsistent.', { requirementId: row.id });
  ensure(entityStates.status.includes(r.status) && r.policy && r.template && typeof r.leaderSessionId === 'string',
    'STORAGE_CORRUPT', 'Stored requirement metadata is incomplete.', { requirementId: row.id });
  ensure(['every_stage', 'selected_stages', 'autonomous'].includes(r.policy.mode) && Array.isArray(r.policy.checkpoints)
    && r.policy.checkpoints.every(key => typeof key === 'string')
    && (r.policy.mode === 'selected_stages' ? r.policy.checkpoints.length > 0 : r.policy.checkpoints.length === 0),
  'STORAGE_CORRUPT', 'Stored acceptance policy is unknown or incomplete.', { requirementId: row.id });
  for (const key of Object.values(collections)) {
    ensure(Array.isArray(r[key]), 'STORAGE_CORRUPT', 'Stored aggregate is missing a collection.', { requirementId: row.id, collection: key });
    const ids = r[key].map(e => e?.id);
    ensure(ids.every(id => typeof id === 'string') && new Set(ids).size === ids.length,
      'STORAGE_CORRUPT', 'Stored entity identities are invalid.', { requirementId: row.id, collection: key });
    if (entityStates[key]) ensure(r[key].every(e => entityStates[key].includes(e.status)),
      'STORAGE_CORRUPT', 'Stored entity has an unknown state.', { requirementId: row.id, collection: key });
  }
  if (r.criteria !== undefined) {
    ensure(Array.isArray(r.criteria), 'STORAGE_CORRUPT', 'Stored criteria are not an array.', { requirementId: row.id });
    const owners = new Set([`requirement:${r.id}`, ...r.stories.map(story => `story:${story.id}`), ...r.tasks.map(task => `task:${task.id}`)]);
    ensure(new Set(r.criteria.map(criterion => criterion?.id)).size === r.criteria.length
      && r.criteria.every(criterion => typeof criterion.id === 'string' && ['active', 'removed'].includes(criterion.status)
        && ['requirement', 'story', 'task'].includes(criterion.ownerType) && typeof criterion.ownerId === 'string'
        && owners.has(`${criterion.ownerType}:${criterion.ownerId}`)
        && ['acceptance', 'qualityChecks'].includes(criterion.kind) && typeof criterion.text === 'string'
        && Number.isSafeInteger(criterion.revision) && criterion.revision >= 1
        && Number.isSafeInteger(criterion.position) && criterion.position >= 0),
    'STORAGE_CORRUPT', 'Stored criteria are invalid.', { requirementId: row.id });
  }
  if (r.relations !== undefined) {
    ensure(Array.isArray(r.relations) && new Set(r.relations.map(relation => relation?.id)).size === r.relations.length
      && r.relations.every(relation => typeof relation.id === 'string' && ['active', 'removed'].includes(relation.status)
        && RELATION_KINDS.includes(relation.kind)
        && ['requirement', 'story', 'task', 'criterion', 'verification'].includes(relation.fromType)
        && typeof relation.fromId === 'string'
        && ['requirement', 'story', 'task', 'criterion', 'verification'].includes(relation.toType)
        && typeof relation.toId === 'string'
        && Number.isSafeInteger(relation.revision) && relation.revision >= 1),
    'STORAGE_CORRUPT', 'Stored relations are invalid.', { requirementId: row.id });
  }
  if (r.archive !== undefined) {
    ensure(r.archive !== null && typeof r.archive === 'object' && !Array.isArray(r.archive)
      && [r.archive.archivedAt, r.archive.archivedBy, r.archive.reason, r.archive.purgedAt]
        .every(value => value === null || typeof value === 'string'),
    'STORAGE_CORRUPT', 'Stored archive metadata is invalid.', { requirementId: row.id });
  }
  return r;
}

function findEntity(r, type, id) {
  return !r ? null : type === 'requirement' ? r : type === 'relation' ? (r.relations ?? []).find(e => e.id === id) ?? null
    : r[collections[type]]?.find(e => e.id === id) ?? null;
}

/** One synchronous SQLite authority; ordinary mutations contain no I/O or await. */
export class SqliteStore {
  constructor(filename) {
    ensure(typeof filename === 'string' && filename.length > 0, 'INVALID_INPUT', 'A database filename is required.');
    this.closed = false;
    try {
      if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true });
      this.db = new DatabaseSync(filename);
      this.db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
      const version = this.db.prepare('PRAGMA user_version').get().user_version;
      ensure(version <= SCHEMA_VERSION, 'STORAGE_VERSION', 'Database schema is newer than this Keystone version.', { version, supportedVersion: SCHEMA_VERSION });
      const tables = this.db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
      if (version === 0) {
        ensure(tables.length === 0, 'STORAGE_CORRUPT', 'An unversioned nonempty database cannot be initialized.');
        this.db.exec(`BEGIN IMMEDIATE;
          CREATE TABLE requirements (id TEXT PRIMARY KEY, revision INTEGER NOT NULL, data TEXT NOT NULL, updated_at TEXT NOT NULL);
          CREATE TABLE requests (session_id TEXT NOT NULL, request_id TEXT NOT NULL, hash TEXT NOT NULL,
            response TEXT NOT NULL, requirement_id TEXT NOT NULL REFERENCES requirements(id), created_at TEXT NOT NULL,
            PRIMARY KEY(session_id, request_id));
          CREATE TABLE history (seq INTEGER PRIMARY KEY AUTOINCREMENT, requirement_id TEXT NOT NULL REFERENCES requirements(id),
            revision INTEGER NOT NULL, data TEXT NOT NULL);
          CREATE INDEX history_requirement ON history(requirement_id, seq);
          PRAGMA user_version = 1;
          COMMIT;`);
      }
      const expected = { requirements: ['id', 'revision', 'data', 'updated_at'],
        requests: ['session_id', 'request_id', 'hash', 'response', 'requirement_id', 'created_at'],
        history: ['seq', 'requirement_id', 'revision', 'data'] };
      for (const [table, columns] of Object.entries(expected)) {
        const actual = this.db.prepare(`PRAGMA table_info(${table})`).all().map(c => c.name);
        ensure(columns.length === actual.length && columns.every(c => actual.includes(c)), 'STORAGE_CORRUPT', 'Database tables do not match schema 1.', { table });
      }
      const check = this.db.prepare('PRAGMA quick_check').get();
      ensure(check.quick_check === 'ok', 'STORAGE_CORRUPT', 'Database integrity check failed.', { check });
      // Validate before schema migration, one aggregate at a time.
      for (const row of this.db.prepare('SELECT id, revision, data FROM requirements').iterate()) checkRequirement(row);
      if (version < 2) this.db.exec(`BEGIN IMMEDIATE;
        CREATE TABLE projects (id TEXT PRIMARY KEY REFERENCES requirements(id), workspace_root TEXT NOT NULL,
          data_path TEXT NOT NULL, mode TEXT NOT NULL CHECK(mode = 'home'));
        CREATE TABLE imports (source_root TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, data TEXT NOT NULL);
        PRAGMA user_version = 2;
        COMMIT;`);
      for (const [table, columns] of Object.entries({ projects: ['id', 'workspace_root', 'data_path', 'mode'],
        imports: ['source_root', 'fingerprint', 'data'] })) {
        const actual = this.db.prepare(`PRAGMA table_info(${table})`).all().map(c => c.name);
        ensure(columns.length === actual.length && columns.every(c => actual.includes(c)), 'STORAGE_CORRUPT', 'Database tables do not match schema 2.', { table });
      }
      if (version < 3) {
        this.db.exec(`BEGIN IMMEDIATE;
          CREATE TABLE events (seq INTEGER PRIMARY KEY AUTOINCREMENT, event_id TEXT NOT NULL UNIQUE,
            requirement_id TEXT NOT NULL REFERENCES requirements(id), revision INTEGER NOT NULL,
            type TEXT NOT NULL, payload TEXT NOT NULL, actor TEXT NOT NULL,
            occurred_at TEXT NOT NULL, recorded_at TEXT NOT NULL,
            correlation_id TEXT, causation_id TEXT, idempotency_key TEXT, schema_version INTEGER NOT NULL);
          CREATE INDEX events_requirement ON events(requirement_id, seq);
          CREATE INDEX events_type ON events(type);
          CREATE TRIGGER events_no_update BEFORE UPDATE ON events BEGIN SELECT RAISE(ABORT, 'events are append-only'); END;
          CREATE TRIGGER events_no_delete BEFORE DELETE ON events BEGIN SELECT RAISE(ABORT, 'events are append-only'); END;`);
        try {
          const insert = this.db.prepare(`INSERT INTO events (event_id, requirement_id, revision, type, payload, actor,
            occurred_at, recorded_at, correlation_id, causation_id, idempotency_key, schema_version)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
          const recordedAt = new Date().toISOString();
          for (const row of this.db.prepare('SELECT requirement_id, revision, data FROM history ORDER BY seq').iterate()) {
            const data = parse(row.data, 'history event');
            const history = data && typeof data === 'object' ? data : {};
            insert.run(randomUUID(), row.requirement_id, row.revision, 'legacy.history', row.data,
              JSON.stringify(history.actor ?? { kind: 'runtime', sessionId: 'legacy' }),
              typeof history.at === 'string' ? history.at : recordedAt, recordedAt, null, null, null, LEGACY_EVENT_SCHEMA_VERSION);
          }
          this.db.exec('PRAGMA user_version = 3; COMMIT;');
        } catch (cause) {
          try { this.db.exec('ROLLBACK'); } catch { /* Preserve the migration failure. */ }
          throw cause;
        }
      }
      for (const [table, columns] of Object.entries({ events: ['seq', 'event_id', 'requirement_id', 'revision', 'type',
        'payload', 'actor', 'occurred_at', 'recorded_at', 'correlation_id', 'causation_id', 'idempotency_key', 'schema_version'] })) {
        const actual = this.db.prepare(`PRAGMA table_info(${table})`).all().map(c => c.name);
        ensure(columns.length === actual.length && columns.every(c => actual.includes(c)), 'STORAGE_CORRUPT', 'Database tables do not match schema 3.', { table });
      }
      this.db.exec(`CREATE TRIGGER IF NOT EXISTS events_no_update BEFORE UPDATE ON events BEGIN SELECT RAISE(ABORT, 'events are append-only'); END;
        CREATE TRIGGER IF NOT EXISTS events_no_delete BEFORE DELETE ON events BEGIN SELECT RAISE(ABORT, 'events are append-only'); END;`);
      if (version < 4) {
        this.db.exec('BEGIN IMMEDIATE;');
        try {
          const update = this.db.prepare('UPDATE requirements SET data = ? WHERE id = ? AND revision = ?');
          for (const row of this.db.prepare('SELECT id, revision, data FROM requirements ORDER BY id').iterate()) {
            const requirement = parse(row.data, 'requirement');
            const criteriaChanged = normalizeAggregateCriteria(requirement);
            const verificationChanged = normalizeAggregateVerifications(requirement);
            if (normalizeStageMetadata(requirement) || criteriaChanged || verificationChanged) update.run(JSON.stringify(requirement), row.id, row.revision);
          }
          this.db.exec('PRAGMA user_version = 4; COMMIT;');
        } catch (cause) {
          try { this.db.exec('ROLLBACK'); } catch { /* Preserve the migration failure. */ }
          throw cause;
        }
      }
      if (version < 5) {
        this.db.exec('BEGIN IMMEDIATE;');
        try {
          const update = this.db.prepare('UPDATE requirements SET data = ? WHERE id = ? AND revision = ?');
          for (const row of this.db.prepare('SELECT id, revision, data FROM requirements ORDER BY id').iterate()) {
            const requirement = parse(row.data, 'requirement');
            if (normalizeAggregateRelations(requirement)) update.run(JSON.stringify(requirement), row.id, row.revision);
          }
          this.db.exec('PRAGMA user_version = 5; COMMIT;');
        } catch (cause) {
          try { this.db.exec('ROLLBACK'); } catch { /* Preserve the migration failure. */ }
          throw cause;
        }
      }
      this.db.exec('PRAGMA journal_mode = WAL;');
    } catch (cause) {
      try { this.db?.close(); } catch { /* The original failure remains authoritative. */ }
      this.closed = true;
      if (cause instanceof KeystoneError) throw cause;
      throw new KeystoneError('STORAGE_CORRUPT', 'Could not open Keystone database.', { cause: cause.message });
    }
  }

  assertOpen() { ensure(!this.closed, 'STORAGE_CLOSED', 'Keystone database is closed.'); }
  close() { if (!this.closed) { this.db.close(); this.closed = true; } }

  get(id) {
    this.assertOpen();
    return checkRequirement(this.db.prepare('SELECT id, revision, data FROM requirements WHERE id = ?').get(id));
  }

  project(id) {
    this.assertOpen();
    const row = this.db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
    if (!row) return null;
    ensure(row.mode === 'home' && [row.workspace_root, row.data_path].every(value =>
      typeof value === 'string' && isAbsolute(value) && resolve(value) === value),
    'STORAGE_CORRUPT', 'Stored project paths are invalid.', { projectId: id });
    return { id: row.id, workspaceRoot: row.workspace_root, dataPath: row.data_path, mode: row.mode };
  }

  *projectBindings() {
    this.assertOpen();
    for (const row of this.db.prepare('SELECT id FROM projects ORDER BY id').iterate()) yield this.project(row.id);
  }

  bindProject(id, binding) {
    ensure(/^[A-Za-z0-9_-]{1,256}$/.test(id) && binding
      && [binding.workspaceRoot, binding.projectsRoot].every(value => typeof value === 'string'
        && isAbsolute(value) && resolve(value) === value), 'INVALID_INPUT', 'Trusted project binding is invalid.');
    this.db.prepare('INSERT INTO projects (id, workspace_root, data_path, mode) VALUES (?, ?, ?, ?)')
      .run(id, binding.workspaceRoot, join(binding.projectsRoot, id), 'home');
  }

  /** Directory projection, separate from the complete aggregates used by business validation. */
  directory({ offset = 0, limit = 50, id = null, workspaceRoot = null, archive = 'include', status = null } = {}) {
    this.assertOpen();
    ensure(['include', 'exclude', 'only'].includes(archive), 'INVALID_INPUT', 'Unknown archive filter.', { archive });
    ensure(workspaceRoot === null || (typeof workspaceRoot === 'string' && isAbsolute(workspaceRoot)),
      'INVALID_INPUT', 'Workspace filter must be an absolute path.', { workspaceRoot });
    const conditions = [];
    const params = [];
    if (id !== null) { conditions.push('r.id = ?'); params.push(id); }
    if (workspaceRoot !== null) { conditions.push('p.workspace_root = ?'); params.push(workspaceRoot); }
    if (status !== null) { conditions.push("json_extract(r.data, '$.status') = ?"); params.push(status); }
    if (archive === 'exclude') conditions.push("json_extract(r.data, '$.archive.archivedAt') IS NULL");
    else if (archive === 'only') conditions.push("json_extract(r.data, '$.archive.archivedAt') IS NOT NULL");
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const total = this.db.prepare(`SELECT count(*) AS count FROM requirements r
      LEFT JOIN projects p ON p.id = r.id ${where}`).get(...params).count;
    const allTotal = this.db.prepare('SELECT count(*) AS count FROM requirements').get().count;
    const rows = this.db.prepare(`SELECT r.id, r.revision, r.updated_at,
      json_extract(r.data, '$.title') AS title, substr(json_extract(r.data, '$.goal'), 1, 1024) AS goal,
      length(json_extract(r.data, '$.goal')) > 1024 AS goal_truncated,
      json_extract(r.data, '$.status') AS status, json_extract(r.data, '$.version') AS version,
      json_extract(r.data, '$.leaderSessionId') AS leader,
      json_extract(r.data, '$.archive.archivedAt') AS archived_at,
      json_extract(r.data, '$.archive.reason') AS archive_reason,
      json_extract(r.data, '$.archive.purgedAt') AS archived_purged_at,
      (SELECT count(*) FROM json_each(r.data, '$.stories') s WHERE json_extract(s.value, '$.status') <> 'cancelled') AS stories,
      (SELECT count(*) FROM json_each(r.data, '$.tasks') t WHERE json_extract(t.value, '$.status') <> 'cancelled') AS tasks,
      (SELECT count(*) FROM json_each(r.data, '$.tasks') t WHERE json_extract(t.value, '$.status') = 'accepted'
        AND NOT coalesce(json_extract(t.value, '$.needsReassessment'), 0)) AS accepted,
      (SELECT count(*) FROM json_each(r.data, '$.tasks') t WHERE json_extract(t.value, '$.status') = 'submitted'
        AND NOT coalesce(json_extract(t.value, '$.needsReassessment'), 0)
        AND NOT EXISTS (SELECT 1 FROM json_each(r.data, '$.attempts') a
          WHERE json_extract(a.value, '$.taskId') = json_extract(t.value, '$.id')
          AND json_extract(a.value, '$.status') IN ('dispatching','running','cancelling','unknown'))) AS submitted,
      (SELECT count(*) FROM json_each(r.data, '$.attempts') a
        WHERE json_extract(a.value, '$.status') IN ('dispatching','running')) AS active,
      (SELECT count(*) FROM json_each(r.data, '$.attempts') a
        WHERE json_extract(a.value, '$.status') IN ('cancelling','unknown')) AS uncertain,
      (SELECT count(*) FROM json_each(r.data, '$.stages') s
        WHERE json_extract(s.value, '$.status') = 'waiting_confirmation') AS waiting,
      (SELECT count(*) FROM json_each(r.data, '$.tasks') t WHERE json_extract(t.value, '$.status') <> 'cancelled'
        AND coalesce(json_extract(t.value, '$.needsReassessment'), 0)) AS reassessment
      FROM requirements r LEFT JOIN projects p ON p.id = r.id ${where}
      ORDER BY r.updated_at DESC, r.id LIMIT ? OFFSET ?`).all(...params, limit, offset);
    const requirements = rows.map(row => ({ id: row.id, title: row.title, goal: row.goal,
      goalTruncated: Boolean(row.goal_truncated), status: row.status, version: row.version,
      revision: row.revision, leaderSessionId: row.leader, updatedAt: row.updated_at,
      archivedAt: row.archived_at ?? null, archiveReason: row.archive_reason ?? null, purgedAt: row.archived_purged_at ?? null,
      counts: { stories: row.stories, tasks: row.tasks, acceptedTasks: row.accepted, submittedTasks: row.submitted,
        activeAttempts: row.active, uncertainAttempts: row.uncertain, waitingConfirmations: row.waiting,
        reassessmentTasks: row.reassessment } }));
    const hasMore = offset + requirements.length < total;
    return { requirements, total, allTotal, hasMore, nextOffset: hasMore ? offset + requirements.length : null };
  }

  importReceipt(sourceRoot) {
    this.assertOpen();
    const row = this.db.prepare('SELECT fingerprint, data FROM imports WHERE source_root = ?').get(sourceRoot);
    return row ? { fingerprint: row.fingerprint, data: parse(row.data, 'import record') } : null;
  }

  importConflicts(snapshot) {
    this.assertOpen();
    const conflicts = [];
    for (const row of snapshot.requirements) if (this.get(row.id)) conflicts.push({ type: 'project', id: row.id });
    const find = this.db.prepare('SELECT 1 FROM requests WHERE session_id = ? AND request_id = ?');
    for (const row of snapshot.requests) if (find.get(row.session_id, row.request_id)) {
      conflicts.push({ type: 'request', sessionId: row.session_id, requestId: row.request_id });
    }
    return conflicts;
  }

  /** Import all SQL facts atomically; publish only prevalidated staged directories synchronously. */
  importSnapshot(snapshot, { sourceRoot, fingerprint, projectsRoot, outputUris, publish }) {
    this.assertOpen();
    this.db.exec('BEGIN IMMEDIATE');
    let undo;
    try {
      const prior = this.importReceipt(sourceRoot);
      if (prior) {
        ensure(prior.fingerprint === fingerprint, 'IMPORT_CONFLICT', '旧来源已导入且后来发生变化，未覆盖 HOME 工程。');
        this.db.exec('COMMIT');
        return { ...prior.data.result, replayed: true };
      }
      ensure(this.importConflicts(snapshot).length === 0, 'IMPORT_CONFLICT', '工程 ID 或全局请求标识与 HOME 数据冲突，未导入。');
      const put = this.db.prepare('INSERT INTO requirements (id, revision, data, updated_at) VALUES (?, ?, ?, ?)');
      for (const row of snapshot.requirements) {
        const requirement = checkRequirement(row);
        let changed = false;
        const relocate = (entity, field) => {
          if (outputUris.has(entity[field])) { entity[field] = outputUris.get(entity[field]); changed = true; }
        };
        for (const attempt of requirement.attempts) {
          relocate(attempt, 'outputUri');
          for (const late of attempt.lateResults ?? []) relocate(late, 'outputUri');
        }
        for (const artifact of requirement.artifacts) {
          relocate(artifact, 'uri');
          relocate(artifact, 'outputUri');
        }
        if (normalizeAggregateCriteria(requirement)) changed = true;
        if (normalizeAggregateVerifications(requirement)) changed = true;
        if (normalizeStageMetadata(requirement)) changed = true;
        if (normalizeAggregateRelations(requirement)) changed = true;
        put.run(row.id, row.revision, changed ? JSON.stringify(requirement) : row.data, row.updated_at);
        this.bindProject(row.id, { workspaceRoot: sourceRoot, projectsRoot });
      }
      const historySeq = [];
      const history = this.db.prepare('INSERT INTO history (requirement_id, revision, data) VALUES (?, ?, ?)');
      const legacyEvent = this.db.prepare(`INSERT INTO events (event_id, requirement_id, revision, type, payload, actor,
        occurred_at, recorded_at, correlation_id, causation_id, idempotency_key, schema_version)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
      const importedAt = new Date().toISOString();
      for (const row of snapshot.history) {
        const result = history.run(row.requirement_id, row.revision, row.data);
        historySeq.push([row.seq, Number(result.lastInsertRowid)]);
        const data = parse(row.data, 'history event');
        const historyData = data && typeof data === 'object' ? data : {};
        legacyEvent.run(randomUUID(), row.requirement_id, row.revision, 'legacy.history', row.data,
          JSON.stringify(historyData.actor ?? { kind: 'runtime', sessionId: 'legacy' }),
          typeof historyData.at === 'string' ? historyData.at : importedAt, importedAt, null, null, null, LEGACY_EVENT_SCHEMA_VERSION);
      }
      const request = this.db.prepare('INSERT INTO requests (session_id, request_id, hash, response, requirement_id, created_at) VALUES (?, ?, ?, ?, ?, ?)');
      for (const row of snapshot.requests) request.run(row.session_id, row.request_id, row.hash, row.response, row.requirement_id, row.created_at);
      const result = { imported: snapshot.requirements.length, projectIds: snapshot.requirements.map(row => row.id), replayed: false };
      const record = { sourceRoot, fingerprint, importedAt: new Date().toISOString(), result,
        historySeq, outputUris: [...outputUris] };
      this.db.prepare('INSERT INTO imports (source_root, fingerprint, data) VALUES (?, ?, ?)')
        .run(sourceRoot, fingerprint, JSON.stringify(record));
      undo = publish();
      ensure(typeof undo === 'function', 'ASYNC_TRANSACTION', 'Import publication must return a synchronous rollback.');
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      let rollbackError;
      try { undo?.(); } catch (cause) { rollbackError = cause; }
      try { this.db.exec('ROLLBACK'); } catch { /* Preserve the original import/SQLite failure. */ }
      if (rollbackError) throw new KeystoneError('IMPORT_CLEANUP_FAILED', '导入未提交，目录回滚需处理；源数据保持原样。',
        { cause: error.message, cleanup: rollbackError.message });
      throw error;
    }
  }

  list({ offset = 0, limit = 50 } = {}) {
    this.assertOpen();
    const total = this.db.prepare('SELECT count(*) AS count FROM requirements').get().count;
    const requirements = this.db.prepare('SELECT id, revision, data FROM requirements ORDER BY updated_at DESC, id LIMIT ? OFFSET ?')
      .all(limit, offset).map(checkRequirement);
    const hasMore = offset + requirements.length < total;
    return { requirements, total, hasMore, nextOffset: hasMore ? offset + requirements.length : null };
  }

  history(requirementId, { offset = 0, limit = 50 } = {}) {
    this.assertOpen();
    const total = this.db.prepare('SELECT count(*) AS count FROM history WHERE requirement_id = ?').get(requirementId).count;
    const history = this.db.prepare('SELECT seq, data FROM history WHERE requirement_id = ? ORDER BY seq LIMIT ? OFFSET ?')
      .all(requirementId, limit, offset).map(row => ({ ...parse(row.data, 'history event'), seq: row.seq }));
    const hasMore = offset + history.length < total;
    return { history, total, hasMore, nextOffset: hasMore ? offset + history.length : null };
  }

  events(requirementId, { offset = 0, limit = 50 } = {}) {
    this.assertOpen();
    const total = this.db.prepare('SELECT count(*) AS count FROM events WHERE requirement_id = ?').get(requirementId).count;
    const events = this.db.prepare(`SELECT seq, event_id, revision, type, payload, actor, occurred_at, recorded_at,
      correlation_id, causation_id, idempotency_key, schema_version FROM events WHERE requirement_id = ? ORDER BY seq LIMIT ? OFFSET ?`)
      .all(requirementId, limit, offset).map(row => ({ seq: row.seq, eventId: row.event_id, requirementId,
        revision: row.revision, type: row.type, payload: parse(row.payload, 'event payload'),
        actor: parse(row.actor, 'event actor'), occurredAt: row.occurred_at, recordedAt: row.recorded_at,
        correlationId: row.correlation_id, causationId: row.causation_id, idempotencyKey: row.idempotency_key,
        schemaVersion: row.schema_version }));
    const hasMore = offset + events.length < total;
    return { events, total, offset, limit, hasMore, nextOffset: hasMore ? offset + events.length : null };
  }

  /** Authorization always runs on CURRENT facts, including for a replay. */
  transact(request, actor, authorize, apply, { probeOnly = false, projectBinding } = {}) {
    this.assertOpen();
    const hash = createHash('sha256').update(canonical({ action: request.action,
      requirementId: request.requirementId ?? null, data: request.data,
      actor: { kind: actor.kind, sessionId: actor.sessionId } })).digest('hex');
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const current = request.requirementId ? this.get(request.requirementId) : null;
      if (request.requirementId) ensure(current, 'NOT_FOUND', 'Requirement does not exist.', { requirementId: request.requirementId });
      authorize(current);
      const prior = this.db.prepare('SELECT hash, response FROM requests WHERE session_id = ? AND request_id = ?').get(actor.sessionId, request.requestId);
      if (prior) {
        ensure(prior.hash === hash, 'IDEMPOTENCY_CONFLICT', 'The request id already names a different intent.', { requestId: request.requestId });
        const receipt = parse(prior.response, 'request receipt');
        ensure(receipt?.ok === true && receipt.result?.requirement, 'STORAGE_CORRUPT', 'Stored receipt is invalid.');
        this.db.exec('COMMIT');
        return receipt;
      }
      if (current) ensure(current.revision === request.expectedRevision, 'STALE_REVISION', 'Requirement changed; read the latest revision.', { currentRevision: current.revision });
      if (probeOnly) { this.db.exec('COMMIT'); return null; }
      const before = current ? structuredClone(current) : null;
      const outcome = apply(current);
      ensure(outcome && typeof outcome.then !== 'function', 'ASYNC_TRANSACTION', 'Mutation callbacks must be synchronous.');
      const r = outcome.requirement;
      ensure(r && typeof r.id === 'string' && (!before || r.id === before.id), 'STORAGE_CORRUPT', 'Mutation returned an inconsistent aggregate.');
      r.revision = (before?.revision ?? 0) + 1;
      r.updatedAt = new Date().toISOString();
      const serialized = JSON.stringify(r);
      ensure(Buffer.byteLength(serialized) <= LIMITS.aggregateBytes, 'INPUT_TOO_LARGE', 'Requirement aggregate exceeds 16 MiB.');
      if (!before) {
        this.db.prepare('INSERT INTO requirements (id, revision, data, updated_at) VALUES (?, ?, ?, ?)').run(r.id, r.revision, serialized, r.updatedAt);
        if (projectBinding) this.bindProject(r.id, projectBinding);
      } else {
        const update = this.db.prepare('UPDATE requirements SET revision = ?, data = ?, updated_at = ? WHERE id = ? AND revision = ?')
          .run(r.revision, serialized, r.updatedAt, r.id, before.revision);
        ensure(update.changes === 1, 'STALE_REVISION', 'Concurrent requirement update was rejected.', { currentRevision: this.get(r.id)?.revision });
      }
      const receipt = { ok: true, result: outcome, requirementId: r.id, revision: r.revision };
      const entityType = outcome.entityType ?? 'requirement';
      const entity = outcome.entity ?? r;
      const event = { id: randomUUID(), requirementId: r.id, revision: r.revision, action: request.action,
        actor: structuredClone(actor), at: r.updatedAt, reason: request.data.reason ?? request.data.summary ?? null,
        entityType, entityId: entity.id, before: findEntity(before, entityType, entity.id), after: entity };
      this.db.prepare('INSERT INTO history (requirement_id, revision, data) VALUES (?, ?, ?)').run(r.id, r.revision, JSON.stringify(event));
      const payload = eventPayload(request, entityType, entity, event.before);
      this.db.prepare(`INSERT INTO events (event_id, requirement_id, revision, type, payload, actor,
        occurred_at, recorded_at, correlation_id, causation_id, idempotency_key, schema_version)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(randomUUID(), r.id, r.revision, eventType(request.action, request.data),
        JSON.stringify(payload), JSON.stringify(actor), r.updatedAt, new Date().toISOString(),
        `${actor.sessionId}:${request.requestId}`, null, `${actor.sessionId}:${request.requestId}`, EVENT_SCHEMA_VERSION);
      const response = JSON.stringify(receipt);
      this.db.prepare('INSERT INTO requests (session_id, request_id, hash, response, requirement_id, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        .run(actor.sessionId, request.requestId, hash, response, r.id, r.updatedAt);
      this.db.exec('COMMIT');
      return parse(response, 'request receipt');
    } catch (error) {
      try { this.db.exec('ROLLBACK'); } catch { /* SQLite may already have rolled back; preserve the original failure. */ }
      throw error;
    }
  }
}
