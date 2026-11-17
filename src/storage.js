import { createHash, randomUUID } from 'node:crypto';
import { constants, lstatSync, realpathSync, renameSync } from 'node:fs';
import { lstat, mkdir, open, realpath, rm, writeFile, chmod } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ensure, KeystoneError } from './errors.js';
import { checkRequirement } from './store.js';

const ID = /^[A-Za-z0-9_-]{1,256}$/;
const SHA256 = /^[a-f0-9]{64}$/i;
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const ACTIVE = new Set(['dispatching', 'running', 'cancelling', 'unknown']);
// Refuse oversized snapshots/files explicitly; none of these limits truncate imported facts.
const MAX_ROWS = 100_000;
const MAX_SNAPSHOT_BYTES = 128 * 1024 * 1024;
const MAX_OUTPUT_BYTES = 64 * 1024 * 1024;
const MAX_TOTAL_OUTPUT_BYTES = 512 * 1024 * 1024;
const MAX_OUTPUT_FILES = 10_000;
const SAMPLE_IDS = 20;
const COLUMNS = {
  requirements: ['id', 'revision', 'data', 'updated_at'],
  history: ['seq', 'requirement_id', 'revision', 'data'],
  requests: ['session_id', 'request_id', 'hash', 'response', 'requirement_id', 'created_at'],
};

function storageError(cause, message = 'Keystone 存储操作失败。') {
  if (cause instanceof KeystoneError) return cause;
  const busy = [5, 6].includes(cause.errcode) || /database (?:is )?(?:locked|busy)/i.test(cause.message);
  return new KeystoneError(busy ? 'LEGACY_BUSY' : 'STORAGE_CORRUPT', message, { cause: cause.message });
}

async function optionalStat(filename) {
  try { return await lstat(filename); } catch (cause) {
    if (cause.code === 'ENOENT') return null;
    throw cause;
  }
}

function optionalStatSync(filename) {
  try { return lstatSync(filename); } catch (cause) {
    if (cause.code === 'ENOENT') return null;
    throw cause;
  }
}

function ordinary(info, kind, filename) {
  ensure(info && !info.isSymbolicLink() && (kind === 'directory' ? info.isDirectory() : info.isFile()),
    'WORKSPACE_MISMATCH', 'Keystone 路径必须是普通文件或真实目录，不能是符号链接。', { path: filename, kind });
}

async function checkedDirectory(directory, { create = false } = {}) {
  let info = await optionalStat(directory);
  if (!info && create) {
    await mkdir(directory, { recursive: true, mode: 0o700 });
    info = await lstat(directory);
  }
  ordinary(info, 'directory', directory);
  const actual = await realpath(directory);
  ensure(actual === directory, 'WORKSPACE_MISMATCH', 'Keystone 目录离开了已核定位置。', { path: directory, actual });
  return info;
}

function checkedDirectorySync(directory) {
  const info = lstatSync(directory);
  ordinary(info, 'directory', directory);
  ensure(realpathSync(directory) === directory, 'WORKSPACE_MISMATCH', 'Keystone 目录离开了已核定位置。', { path: directory });
  return info;
}

function sameFile(a, b) { return a.dev === b.dev && a.ino === b.ino; }
function validJson(text, label) {
  try { return JSON.parse(text); } catch (cause) {
    throw new KeystoneError('STORAGE_CORRUPT', `旧库的 ${label} 不是有效 JSON。`, { cause: cause.message });
  }
}

async function sourceLocation(workspaceRoot) {
  ensure(typeof workspaceRoot === 'string' && isAbsolute(workspaceRoot), 'WORKSPACE_MISMATCH', '旧库来源必须是调用者的绝对工作区。');
  const sourceRoot = await realpath(workspaceRoot);
  await checkedDirectory(sourceRoot);
  const sourceDirectory = join(sourceRoot, '.keystone');
  const sourceDatabase = join(sourceDirectory, 'keystone.sqlite');
  const directory = await optionalStat(sourceDirectory);
  if (!directory) return { sourceRoot, sourceDirectory, sourceDatabase, available: false };
  ordinary(directory, 'directory', sourceDirectory);
  await checkedDirectory(sourceDirectory);
  const database = await optionalStat(sourceDatabase);
  // Even an absent database must not make an unsafe sidecar look like a clean empty source.
  await checkSidecars(sourceDatabase);
  if (!database) return { sourceRoot, sourceDirectory, sourceDatabase, available: false };
  ordinary(database, 'file', sourceDatabase);
  ensure(await realpath(sourceDatabase) === sourceDatabase, 'WORKSPACE_MISMATCH', '旧库路径离开了来源目录。');
  return { sourceRoot, sourceDirectory, sourceDatabase, database, available: true };
}

async function checkSidecars(database) {
  for (const suffix of ['-wal', '-shm']) {
    const filename = database + suffix;
    const info = await optionalStat(filename);
    if (info) ordinary(info, 'file', filename);
  }
}

function checkSchema(db) {
  const version = db.prepare('PRAGMA user_version').get().user_version;
  ensure(version === 1, 'STORAGE_VERSION', '显式旧库导入仅支持 0.1.1 的 schema 1。', { version, supportedVersion: 1 });
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all();
  ensure(tables.length === 3 && tables.every(row => Object.hasOwn(COLUMNS, row.name)),
    'STORAGE_CORRUPT', '旧库必须包含 schema 1 的三个业务表。');
  for (const [table, expected] of Object.entries(COLUMNS)) {
    const actual = db.prepare(`PRAGMA table_info(${table})`).all();
    ensure(actual.length === expected.length && expected.every(column => actual.some(row => row.name === column
      && row.type.toUpperCase() === (['revision', 'seq'].includes(column) ? 'INTEGER' : 'TEXT'))),
    'STORAGE_CORRUPT', '旧库表列不符合 schema 1。', { table });
    const primary = actual.filter(row => row.pk).sort((a, b) => a.pk - b.pk).map(row => row.name);
    const expectedPrimary = table === 'requests' ? ['session_id', 'request_id'] : [table === 'history' ? 'seq' : 'id'];
    ensure(JSON.stringify(primary) === JSON.stringify(expectedPrimary), 'STORAGE_CORRUPT', '旧库主键不符合 schema 1。', { table });
    if (table !== 'requirements') {
      const foreign = db.prepare(`PRAGMA foreign_key_list(${table})`).all();
      ensure(foreign.some(row => row.table === 'requirements' && row.from === 'requirement_id' && row.to === 'id'),
        'STORAGE_CORRUPT', '旧库缺少工程外键约束。', { table });
    }
  }
  for (const row of db.prepare('PRAGMA quick_check').iterate()) {
    ensure(row.quick_check === 'ok', 'STORAGE_CORRUPT', '旧库完整性检查失败。');
  }
  ensure(!db.prepare('PRAGMA foreign_key_check').get(), 'STORAGE_CORRUPT', '旧库包含损坏的外键引用。');
}

async function readSnapshot(workspaceRoot) {
  let db;
  try {
    const location = await sourceLocation(workspaceRoot);
    if (!location.available) return location;
    db = new DatabaseSync(location.sourceDatabase, { readOnly: true });
    db.exec('PRAGMA query_only = ON; PRAGMA trusted_schema = OFF; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; BEGIN;');
    checkSchema(db);
    const snapshot = { schemaVersion: 1, requirements: [], history: [], requests: [] };
    let rows = 0, bytes = Buffer.byteLength(JSON.stringify(snapshot));
    const orders = { requirements: 'id', history: 'seq', requests: 'session_id, request_id' };
    for (const [table, columns] of Object.entries(COLUMNS)) {
      for (const row of db.prepare(`SELECT ${columns.join(', ')} FROM ${table} ORDER BY ${orders[table]}`).iterate()) {
        rows++;
        bytes += Buffer.byteLength(JSON.stringify(row)) + 1;
        ensure(rows <= MAX_ROWS && bytes <= MAX_SNAPSHOT_BYTES, 'INPUT_TOO_LARGE',
          '旧库快照超过导入上限；未截断或导入任何行。', { maxRows: MAX_ROWS, maxBytes: MAX_SNAPSHOT_BYTES });
        for (const column of columns) {
          const integer = ['revision', 'seq'].includes(column);
          ensure(integer ? Number.isSafeInteger(row[column]) && row[column] > 0 : typeof row[column] === 'string',
            'STORAGE_CORRUPT', '旧库行包含无效列值。', { table, column });
        }
        snapshot[table].push(row);
      }
    }
    let activeAttempts = 0;
    const activeAttemptIds = [];
    for (const row of snapshot.requirements) {
      ensure(ID.test(row.id), 'STORAGE_CORRUPT', '旧库工程 ID 不能用于工程目录。', { projectId: row.id });
      const requirement = checkRequirement(row);
      for (const attempt of requirement.attempts) {
        ensure(attempt.projectRoot === location.sourceRoot, 'WORKSPACE_MISMATCH', '旧执行记录属于其他来源工作区，未静默重绑定。',
          { attemptId: attempt.id, expected: location.sourceRoot, actual: attempt.projectRoot });
        ensure(attempt.lateResults === undefined || Array.isArray(attempt.lateResults), 'STORAGE_CORRUPT', '旧执行的 lateResults 不是数组。', { attemptId: attempt.id });
        if (ACTIVE.has(attempt.status)) {
          activeAttempts++;
          if (activeAttemptIds.length < SAMPLE_IDS) activeAttemptIds.push(attempt.id);
        }
      }
    }
    for (const row of snapshot.history) validJson(row.data, 'history.data');
    for (const row of snapshot.requests) validJson(row.response, 'requests.response');
    // Preserve the original data/response strings and the specified property/column order.
    const serialized = JSON.stringify(snapshot);
    ensure(Buffer.byteLength(serialized) <= MAX_SNAPSHOT_BYTES, 'INPUT_TOO_LARGE', '旧库逻辑快照超过字节上限。', { maxBytes: MAX_SNAPSHOT_BYTES });
    const fingerprint = createHash('sha256').update(serialized).digest('hex');
    db.exec('COMMIT');
    await checkedDirectory(location.sourceDirectory);
    const observed = await lstat(location.sourceDatabase);
    ordinary(observed, 'file', location.sourceDatabase);
    ensure(sameFile(observed, location.database), 'LEGACY_CHANGED', '读取期间旧库文件已被替换，请重新检查。');
    await checkSidecars(location.sourceDatabase);
    return { ...location, snapshot, fingerprint, activeAttempts, activeAttemptIds };
  } catch (cause) {
    throw storageError(cause, '无法只读检查旧 Keystone 数据库。');
  } finally {
    if (db) {
      try { db.exec('ROLLBACK'); } catch { /* COMMIT or SQLite may already have ended the read transaction. */ }
      db.close();
    }
  }
}

async function readOutput(filename, meta, attempt) {
  const observed = await lstat(filename);
  ordinary(observed, 'file', filename);
  ensure(observed.size <= MAX_OUTPUT_BYTES, 'INPUT_TOO_LARGE', '旧执行输出超过单文件导入上限。', { path: filename, maxBytes: MAX_OUTPUT_BYTES });
  ensure(observed.size === meta.originalBytes, 'STORAGE_CORRUPT', '旧执行输出字节数与 metadata 不符。', { path: filename });
  const handle = await open(filename, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const before = await handle.stat();
    ordinary(before, 'file', filename);
    ensure(sameFile(before, observed), 'LEGACY_CHANGED', '打开期间旧输出文件已被替换。', { path: filename });
    const chunks = [], hash = createHash('sha256');
    let size = 0;
    for (;;) {
      const chunk = Buffer.allocUnsafe(64 * 1024);
      const { bytesRead } = await handle.read(chunk, 0, chunk.length, null);
      if (!bytesRead) break;
      size += bytesRead;
      ensure(size <= MAX_OUTPUT_BYTES, 'INPUT_TOO_LARGE', '读取期间旧执行输出超过单文件上限。', { path: filename, maxBytes: MAX_OUTPUT_BYTES });
      ensure(size <= meta.originalBytes, 'STORAGE_CORRUPT', '读取期间旧执行输出字节数超过 metadata。', { path: filename });
      const part = chunk.subarray(0, bytesRead);
      chunks.push(part); hash.update(part);
    }
    const after = await handle.stat();
    ensure(sameFile(before, after) && before.size === after.size && before.mtimeMs === after.mtimeMs && before.ctimeMs === after.ctimeMs,
      'LEGACY_CHANGED', '读取期间旧输出文件发生变化。', { path: filename });
    ensure(size === meta.originalBytes && hash.digest('hex') === meta.sha256.toLowerCase(),
      'STORAGE_CORRUPT', '旧执行输出的 SHA-256 或字节数不匹配。', { path: filename });
    const bytes = Buffer.concat(chunks, size);
    const record = validJson(bytes.toString('utf8'), 'output JSON');
    ensure(record && record.attemptId === attempt.id && typeof attempt.childSessionId === 'string'
      && record.childSessionId === attempt.childSessionId, 'STORAGE_CORRUPT', '旧执行输出的 Attempt/子会话身份不匹配。', { path: filename, attemptId: attempt.id });
    return bytes;
  } finally { await handle.close(); }
}

/** Filesystem ownership only; SqliteStore remains the sole business transaction authority. */
export class ProjectStorage {
  #prepared = false;
  #stages = new Set();

  constructor(root) {
    ensure(typeof root === 'string' && isAbsolute(root), 'INVALID_INPUT', 'HOME 存储根必须是绝对路径。');
    this.root = resolve(root);
    ensure(dirname(this.root) !== this.root, 'WORKSPACE_MISMATCH', '文件系统根目录不能作为 Keystone HOME。');
    this.databasePath = join(this.root, 'keystone.sqlite');
    this.projectsRoot = join(this.root, 'projects');
  }

  async prepare() {
    try {
      const existing = await optionalStat(this.root);
      if (existing) ordinary(existing, 'directory', this.root);
      else await mkdir(this.root, { recursive: true, mode: 0o700 });
      ordinary(await lstat(this.root), 'directory', this.root);
      this.root = await realpath(this.root);
      await chmod(this.root, 0o700);
      this.databasePath = join(this.root, 'keystone.sqlite');
      this.projectsRoot = join(this.root, 'projects');
      await checkedDirectory(this.projectsRoot, { create: true });
      await chmod(this.projectsRoot, 0o700);
      const database = await optionalStat(this.databasePath);
      if (database) ordinary(database, 'file', this.databasePath);
      await checkSidecars(this.databasePath);
      const handle = await open(this.databasePath, constants.O_CREAT | constants.O_RDWR | constants.O_NOFOLLOW, 0o600);
      try {
        ordinary(await handle.stat(), 'file', this.databasePath);
        await handle.chmod(0o600);
      } finally { await handle.close(); }
      ensure(await realpath(this.databasePath) === this.databasePath, 'WORKSPACE_MISMATCH', 'HOME 数据库路径不规范。');
      this.#prepared = true;
      return this.info();
    } catch (cause) { throw storageError(cause); }
  }

  info() {
    ensure(this.#prepared, 'STORAGE_CORRUPT', 'HOME 存储尚未准备。');
    return { mode: 'home', root: this.root, databasePath: this.databasePath, projectsRoot: this.projectsRoot };
  }

  project(store, id) {
    this.info();
    ensure(typeof id === 'string' && ID.test(id), 'WORKSPACE_MISMATCH', '工程 ID 不能用于工程目录。', { projectId: id });
    const binding = store.project(id);
    ensure(binding && binding.id === id && binding.mode === 'home' && binding.dataPath === join(this.projectsRoot, id)
      && typeof binding.workspaceRoot === 'string' && isAbsolute(binding.workspaceRoot) && resolve(binding.workspaceRoot) === binding.workspaceRoot,
    'WORKSPACE_MISMATCH', '工程缺少有效的 HOME 目录绑定；不能使用当前工作区推导。', { projectId: id });
    return { id, workspaceRoot: binding.workspaceRoot, dataPath: binding.dataPath, databasePath: this.databasePath, mode: 'home' };
  }

  async prepareProject(store, id) {
    const project = this.project(store, id);
    try {
      await this.#checkHome();
      await checkedDirectory(project.dataPath, { create: true });
      await chmod(project.dataPath, 0o700);
      return project;
    } catch (cause) { throw storageError(cause); }
  }

  /** Remove only the archived project's outputs; the project directory and database facts stay. */
  async purgeOutputs(store, id) {
    const project = this.project(store, id);
    try {
      await this.#checkHome();
      ensure(project.dataPath === join(this.projectsRoot, id), 'WORKSPACE_MISMATCH', '工程数据目录离开了 HOME 工程根。', { projectId: id });
      const dataInfo = await optionalStat(project.dataPath);
      if (!dataInfo) return { removed: 0, path: null };
      ordinary(dataInfo, 'directory', project.dataPath);
      ensure(await realpath(project.dataPath) === project.dataPath, 'WORKSPACE_MISMATCH', '工程数据目录离开了已核定位置。', { path: project.dataPath });
      const outputs = join(project.dataPath, 'outputs');
      const info = await optionalStat(outputs);
      if (!info) return { removed: 0, path: outputs };
      ordinary(info, 'directory', outputs);
      ensure(await realpath(outputs) === outputs, 'WORKSPACE_MISMATCH', '工程输出目录离开了已核定位置。', { path: outputs });
      await rm(outputs, { recursive: true, force: false });
      return { removed: 1, path: outputs };
    } catch (cause) { throw storageError(cause, '无法清理已归档工程的输出文件。'); }
  }

  async inspectLegacy(store, workspaceRoot) {
    this.info();
    const source = await readSnapshot(workspaceRoot);
    const empty = { available: false, sourceDatabase: source.sourceDatabase, fingerprint: null, count: 0,
      activeAttempts: 0, conflicts: 0, alreadyImported: false };
    if (!source.available) return empty;
    const prior = store.importReceipt(source.sourceRoot);
    const conflicts = prior?.fingerprint === source.fingerprint ? [] : store.importConflicts(source.snapshot);
    return { available: true, sourceDatabase: source.sourceDatabase, fingerprint: source.fingerprint,
      count: source.snapshot.requirements.length, activeAttempts: source.activeAttempts, conflicts: conflicts.length,
      alreadyImported: Boolean(prior), activeAttemptIds: source.activeAttemptIds,
      conflictIds: conflicts.slice(0, SAMPLE_IDS).map(conflict => conflict.type === 'project' ? conflict.id : `${conflict.sessionId}/${conflict.requestId}`) };
  }

  async importLegacy(store, workspaceRoot, expectedFingerprint) {
    this.info();
    ensure(typeof expectedFingerprint === 'string' && SHA256.test(expectedFingerprint), 'INVALID_INPUT', '导入需要检查时返回的 64 位 SHA-256 指纹。');
    let stage;
    try {
      const source = await readSnapshot(workspaceRoot);
      ensure(source.available && source.fingerprint === expectedFingerprint.toLowerCase(), 'LEGACY_CHANGED', '旧库快照已变化或不存在，请重新检查后导入。');
      const prior = store.importReceipt(source.sourceRoot);
      if (prior) {
        ensure(prior.fingerprint === source.fingerprint, 'IMPORT_CONFLICT', '此来源已经导入且后来发生变化，未覆盖 HOME 工程。');
        return { ...prior.data.result, replayed: true };
      }
      ensure(source.activeAttempts === 0, 'LEGACY_BUSY', '旧库仍有受管或未知执行；请先在原版本结束或核对。',
        { activeAttempts: source.activeAttempts, activeAttemptIds: source.activeAttemptIds });
      const conflicts = store.importConflicts(source.snapshot);
      ensure(conflicts.length === 0, 'IMPORT_CONFLICT', '旧工程 ID 或全局请求标识与 HOME 数据冲突，整批未导入。',
        { conflicts: conflicts.length, conflictIds: conflicts.slice(0, SAMPLE_IDS) });
      if (source.snapshot.requirements.length === 0) return { imported: 0, projectIds: [], replayed: false };
      await this.#checkHome();
      for (const row of source.snapshot.requirements) await this.#absentProject(row.id);
      stage = await this.#createStage();
      await mkdir(stage.projectsPath, { mode: 0o700 });
      const outputUris = await this.#stageProjects(source, stage);
      const result = store.importSnapshot(source.snapshot, { sourceRoot: source.sourceRoot, fingerprint: source.fingerprint,
        projectsRoot: this.projectsRoot, outputUris, publish: () => this.#publish(source.snapshot, stage) });
      try { await this.#cleanup(stage); } catch (cause) {
        // COMMIT already succeeded. A cleanup warning must never invite a second business import.
        return { ...result, warning: { code: 'IMPORT_CLEANUP_FAILED', message: '导入已提交；暂存目录清理失败。',
          stagePath: stage.path, cause: cause.message } };
      }
      return result;
    } catch (cause) {
      if (stage) {
        if (cause.code === 'IMPORT_CLEANUP_FAILED') {
          throw new KeystoneError('IMPORT_CLEANUP_FAILED', cause.message, { ...cause.details, stagePath: stage.path });
        }
        try { await this.#cleanup(stage); } catch (cleanup) {
          throw new KeystoneError('IMPORT_CLEANUP_FAILED', '导入未提交；本次暂存目录清理失败，源数据仍保留。',
            { stagePath: stage.path, cause: cause.message, cleanup: cleanup.message });
        }
      }
      throw storageError(cause, '旧 Keystone 数据未导入。');
    }
  }

  async #checkHome() {
    await checkedDirectory(this.root);
    await checkedDirectory(this.projectsRoot);
  }

  async #absentProject(id) {
    const path = join(this.projectsRoot, id);
    ensure(!(await optionalStat(path)), 'IMPORT_CONFLICT', '目标工程目录已存在，未覆盖任何已有目录。', { projectId: id, path });
  }

  async #createStage() {
    const parent = join(this.root, '.staging');
    await checkedDirectory(parent, { create: true });
    const id = randomUUID(), path = join(parent, id);
    const stage = { id, path, identity: null, projectsPath: join(path, 'projects') };
    await mkdir(path, { mode: 0o700 });
    // Register the successful mkdir before any fallible identity I/O or return to the caller.
    this.#stages.add(stage);
    try {
      const identity = await lstat(path);
      ordinary(identity, 'directory', path);
      stage.identity = identity;
      return stage;
    } catch (cause) {
      // A later stat cannot prove that this is still the directory we just created.
      throw new KeystoneError('IMPORT_CLEANUP_FAILED', '新暂存目录身份无法确认，已保留该目录；未提交导入。',
        { stagePath: path, cause: cause.message, retained: true });
    }
  }

  #checkStage(stage) {
    ensure(this.#stages.has(stage) && UUID.test(stage.id) && isAbsolute(stage.path)
      && stage.path === join(this.root, '.staging', stage.id), 'IMPORT_CLEANUP_FAILED', '暂存目录不属于本次导入，拒绝移动或清理。');
    checkedDirectorySync(this.root);
    checkedDirectorySync(join(this.root, '.staging'));
    const identity = checkedDirectorySync(stage.path);
    ensure(stage.identity && sameFile(identity, stage.identity), 'IMPORT_CLEANUP_FAILED', '暂存目录身份未确认或已被替换，拒绝移动或清理。', { stagePath: stage.path });
  }

  async #cleanup(stage) {
    this.#checkStage(stage);
    await rm(stage.path, { recursive: true, force: false });
    this.#stages.delete(stage);
  }

  async #stageProjects(source, stage) {
    const outputUris = new Map(), verified = new Map();
    const outputsRoot = join(source.sourceDirectory, 'outputs');
    let totalBytes = 0, files = 0;
    for (const row of source.snapshot.requirements) {
      const requirement = checkRequirement(row);
      const targetRoot = join(this.projectsRoot, row.id, 'outputs');
      const stagedProject = join(stage.projectsPath, row.id);
      await mkdir(stagedProject, { mode: 0o700 });
      const stagedOutputs = join(stagedProject, 'outputs');
      await mkdir(stagedOutputs, { mode: 0o700 });
      for (const attempt of requirement.attempts) {
        for (const result of [attempt, ...(attempt.lateResults ?? [])]) {
          if (result.outputUri === undefined || result.outputUri === null) {
            ensure(result.outputMeta === undefined || result.outputMeta === null, 'STORAGE_CORRUPT', '旧输出 metadata 缺少对应文件 URI。', { attemptId: attempt.id });
            continue;
          }
          ensure(ID.test(attempt.id) && typeof result.outputUri === 'string' && result.outputMeta
            && typeof result.outputMeta.sha256 === 'string' && SHA256.test(result.outputMeta.sha256)
            && Number.isSafeInteger(result.outputMeta.originalBytes) && result.outputMeta.originalBytes >= 0,
          'STORAGE_CORRUPT', '旧执行输出 URI 或 metadata 不完整。', { attemptId: attempt.id });
          ensure(result.attemptId === undefined || result.attemptId === attempt.id, 'STORAGE_CORRUPT', '旧 late result 的 Attempt 标识不匹配。', { attemptId: attempt.id });
          const meta = result.outputMeta;
          let filename;
          try {
            const url = new URL(result.outputUri);
            ensure(url.protocol === 'file:' && !url.search && !url.hash, 'WORKSPACE_MISMATCH', '旧原生输出必须是本地文件 URI。');
            filename = fileURLToPath(url);
          } catch (cause) { throw cause instanceof KeystoneError ? cause : new KeystoneError('WORKSPACE_MISMATCH', '旧原生输出 URI 无效。', { attemptId: attempt.id }); }
          ensure(dirname(filename) === outputsRoot && pathToFileURL(filename).href === result.outputUri,
            'WORKSPACE_MISMATCH', '旧执行输出必须直接属于来源 outputs 目录。', { attemptId: attempt.id, uri: result.outputUri });
          ensure(basename(filename) === `${attempt.id}-${meta.sha256.toLowerCase()}.json`, 'STORAGE_CORRUPT', '旧执行输出文件名与 Attempt/SHA-256 不匹配。', { attemptId: attempt.id });
          const targetUri = pathToFileURL(join(targetRoot, basename(filename))).href;
          const previous = verified.get(result.outputUri);
          if (previous) {
            ensure(previous.targetUri === targetUri, 'IMPORT_CONFLICT', '同一旧输出不能静默分配给不同工程目录。', { uri: result.outputUri });
            ensure(previous.sha256 === meta.sha256.toLowerCase() && previous.originalBytes === meta.originalBytes
              && previous.childSessionId === attempt.childSessionId && previous.attemptId === attempt.id,
            'STORAGE_CORRUPT', '同一旧输出存在不一致的 metadata 或身份。', { uri: result.outputUri });
            continue;
          }
          await checkedDirectory(source.sourceDirectory);
          await checkedDirectory(outputsRoot);
          files++; totalBytes += meta.originalBytes;
          ensure(meta.originalBytes <= MAX_OUTPUT_BYTES && files <= MAX_OUTPUT_FILES && totalBytes <= MAX_TOTAL_OUTPUT_BYTES,
            'INPUT_TOO_LARGE', '旧输出超过导入上限，未截断或提交部分输出。',
            { maxFileBytes: MAX_OUTPUT_BYTES, maxTotalBytes: MAX_TOTAL_OUTPUT_BYTES, maxFiles: MAX_OUTPUT_FILES });
          const bytes = await readOutput(filename, meta, attempt);
          await writeFile(join(stagedOutputs, basename(filename)), bytes, { flag: 'wx', mode: 0o600 });
          outputUris.set(result.outputUri, targetUri);
          verified.set(result.outputUri, { targetUri, sha256: meta.sha256.toLowerCase(), originalBytes: meta.originalBytes,
            attemptId: attempt.id, childSessionId: attempt.childSessionId });
        }
      }
    }
    return outputUris;
  }

  #publish(snapshot, stage) {
    this.#checkStage(stage);
    checkedDirectorySync(this.projectsRoot);
    checkedDirectorySync(stage.projectsPath);
    const moves = snapshot.requirements.map(row => {
      const from = join(stage.projectsPath, row.id), to = join(this.projectsRoot, row.id);
      const identity = checkedDirectorySync(from);
      ensure(!optionalStatSync(to), 'IMPORT_CONFLICT', '目标工程目录已存在，事务未覆盖已有目录。', { projectId: row.id, path: to });
      return { from, to, identity };
    });
    const moved = [];
    const undo = () => {
      this.#checkStage(stage);
      checkedDirectorySync(this.projectsRoot);
      checkedDirectorySync(stage.projectsPath);
      const errors = [];
      for (const move of [...moved].reverse()) {
        try {
          ensure(sameFile(checkedDirectorySync(move.to), move.identity) && !optionalStatSync(move.from),
            'IMPORT_CLEANUP_FAILED', '发布目录身份变化或回滚位置被占用，未覆盖。', { path: move.to });
          renameSync(move.to, move.from);
          moved.splice(moved.indexOf(move), 1);
        } catch (cause) { errors.push(cause.message); }
      }
      ensure(errors.length === 0, 'IMPORT_CLEANUP_FAILED', '本次导入目录回滚失败。', { stagePath: stage.path, errors });
    };
    try {
      for (const move of moves) {
        // No await, hashing or copying while SqliteStore holds BEGIN IMMEDIATE.
        ensure(!optionalStatSync(move.to), 'IMPORT_CONFLICT', '发布前目标工程目录已存在，未覆盖。', { path: move.to });
        renameSync(move.from, move.to);
        moved.push(move);
      }
      return undo;
    } catch (cause) {
      try { undo(); } catch (cleanup) {
        throw new KeystoneError('IMPORT_CLEANUP_FAILED', '目录发布失败且回滚未完成。',
          { stagePath: stage.path, cause: cause.message, cleanup: cleanup.message });
      }
      throw cause;
    }
  }
}
