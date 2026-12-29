import { randomUUID } from 'node:crypto';
import { realpath } from 'node:fs/promises';
import { isAbsolute, resolve } from 'node:path';
import { SqliteStore } from './store.js';
import { ProjectStorage } from './storage.js';
import { configValue, defaultStorageRoot, archivePolicy, seatPolicy } from './config.js';
import { KeystoneEngine } from './engine.js';
import { KeystoneError, ensure } from './errors.js';
import { PUBLIC_ACTIONS, USER_ACTIONS, LIMITS, validateRunRequest, validateQuery, validateExecute } from './contracts.js';
export { validateRunRequest } from './contracts.js';
import { KeystoneRuntime, requirementOf } from './runtime.js';
import { KeystoneConductor } from './conductor.js';
import { runHostVerification } from './verifier.js';
import { assertDeliveryBaseline, bindWorkspace, canonicalDirectory, captureWorkspaceDiff, captureWorkspaceFileDiff, provisionWorkspace, queueIntegration, storyDiffBaseHead, verifyIntegration } from './git.js';
import { clipBytes, serializeReadinessText, serializeUiActionEnvelope } from './tools.js';

const HOST_ACTIONS = new Set(['bind_workspace', 'provision_workspace', 'queue_integration', 'record_integration']);
const CHILD_WRITES = new Set(['register_artifact', 'record_verification', 'submit_task', 'record_issue']);
const ACTIVE_ATTEMPTS = new Set(['dispatching', 'running', 'cancelling', 'unknown']);
const DAY = 24 * 60 * 60 * 1000;

function plainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && [Object.prototype, null].includes(Object.getPrototypeOf(value));
}

function publicError(cause) {
  if (cause instanceof KeystoneError) return { ok: false, error: { code: cause.code, message: cause.message, details: cause.details } };
  if (cause?.name === 'AbortError') return { ok: false, error: { code: 'CANCELLED', message: '操作已取消。', details: {} } };
  return { ok: false, error: { code: 'INFRASTRUCTURE_ERROR', message: 'Keystone 未能完成操作。', details: { reason: String(cause?.message || cause).slice(0, 4096) } } };
}

function scopeAdmission(reasonKey, ...args) {
  try { ensure(...args); }
  catch (cause) { Object.defineProperty(cause, 'admissionReasonKey', { value: `readiness.${reasonKey}` }); throw cause; }
}

function registeredWorkspaceDirectory(workspace, registry) {
  if (!workspace) return undefined;
  if (typeof workspace.path === 'string' && workspace.path.trim() !== '') return workspace.path;
  const environmentId = workspace.defaultEnvironmentId;
  if (typeof environmentId !== 'string' || environmentId.trim() === '') return undefined;
  try {
    const directory = registry?.environments?.mainDirectory?.(environmentId);
    return typeof directory === 'string' && directory.trim() !== '' ? directory : undefined;
  } catch {
    return undefined;
  }
}

/** Same pure binding gate for the original write and the known prefix of a read candidate. */
function assertChildScope(binding, requirement, request, partial = false) {
  scopeAdmission('child_requirement', request.requirementId === binding.requirementId, 'FORBIDDEN', '不能改写其他需求。');
  scopeAdmission('child_action', CHILD_WRITES.has(request.action), 'FORBIDDEN', '专家子会话没有整体计划或验收权限。');
  const task = requirement.tasks.find(item => item.id === binding.taskId);
  const latest = requirement.attempts.findLast(item => item.taskId === binding.taskId);
  scopeAdmission('child_binding_stale', task && latest?.id === binding.attemptId && latest.childSessionId,
    'FORBIDDEN', '该专家的任务责任已被新的执行尝试替代。');
  const known = key => !partial || Object.hasOwn(request.data, key);
  if (request.action === 'record_verification') {
    if (known('targetType')) scopeAdmission('child_verification_type', request.data.targetType === 'task', 'FORBIDDEN', '专家只能登记自己任务的验证。');
    if (known('targetId')) scopeAdmission('child_verification_target', request.data.targetId === task.id, 'FORBIDDEN', '专家只能登记自己任务的验证。');
  } else {
    if (known('taskId')) scopeAdmission('child_task', request.data.taskId === task.id, 'FORBIDDEN', '成果必须关联当前专家自己的任务。');
    if (request.data.stageId !== undefined) scopeAdmission('child_stage', request.data.stageId === task.stageId, 'FORBIDDEN', '成果阶段与当前任务不符。');
    if (request.data.storyId !== undefined) scopeAdmission('child_story', request.data.storyId === task.storyId, 'FORBIDDEN', '成果 Story 与当前任务不符。');
    if (request.action === 'submit_task' && request.data.attemptId !== undefined) scopeAdmission('child_submit_attempt', request.data.attemptId === binding.attemptId,
      'FORBIDDEN', '不能以另一次执行的身份提交。');
  }
}

function boundReadinessDisplay(result) {
  const reason = value => {
    if (!value) return value;
    const refs = value.refs;
    return { ...value, message: clipBytes(value.message, 512),
      params: Object.fromEntries(Object.entries(value.params).map(([key, item]) => [key,
        typeof item === 'string' && !/Id$|Key$|^status$|^action$/.test(key) ? clipBytes(item, 512) : item])),
      refs: refs.slice(0, 20).map(ref => ({ ...ref, title: clipBytes(ref.title, 256) })),
      total: refs.length, truncated: refs.length > 20 };
  };
  return { ...result, items: result.items.map(item => ({ ...item, title: clipBytes(item.title, 256),
    facts: { ...item.facts, ...(item.facts.acceptanceReason ? { acceptanceReason: reason(item.facts.acceptanceReason) } : {}) },
    actions: item.actions.map(action => ({ ...action, businessReason: reason(action.businessReason), authorityReason: reason(action.authorityReason) })) })) };
}

/** The only application entry: trusted caller identity and project routing are never read from JSON. */
export class KeystoneService {
  constructor(ctx, config = {}) {
    this.ctx = ctx;
    this.config = config;
    this.storage = new ProjectStorage(configValue(config.storageRoot, defaultStorageRoot()));
    this.store = null;
    this.engine = null;
    this.opening = null;
    this.sweeping = null;
    this.maintenance = null;
    this.entries = new Map();
    this.children = new Map();
    this.operations = new Set();
    this.closing = false;
    this.runtime = new KeystoneRuntime(ctx, {
      notify: (entry, id) => this.notify(entry, id),
      bindChild: (childId, entry, requirementId, taskId, attemptId) => {
        if (childId) this.children.set(childId, { entry, requirementId, taskId, attemptId });
      },
      getSeats: () => seatPolicy(this.config),
    });
    this.conductor = new KeystoneConductor(this);
  }

  entry(root) {
    if (!this.entries.has(root)) this.entries.set(root, {
      root, store: this.store, engine: this.engine, storage: this.storage, watchers: new Set(),
    });
    return this.entries.get(root);
  }

  restoreBindings(ids) {
    for (const id of ids) {
      const project = this.storage.project(this.store, id);
      const requirement = this.store.get(id);
      ensure(requirement, 'STORAGE_CORRUPT', '工程目录关联缺少业务记录。', { projectId: id });
      const entry = this.entry(project.workspaceRoot);
      for (const attempt of requirement.attempts) {
        ensure(attempt.projectRoot === project.workspaceRoot, 'WORKSPACE_MISMATCH', '保存的执行根与工程绑定不符，未重新指定执行位置。',
          { attemptId: attempt.id, expected: project.workspaceRoot, actual: attempt.projectRoot });
        if (attempt.childSessionId) this.children.set(attempt.childSessionId, { entry, requirementId: id, taskId: attempt.taskId, attemptId: attempt.id });
      }
    }
  }

  async initialize() {
    if (!this.opening) {
      const opening = (async () => {
        await this.storage.prepare();
        const store = new SqliteStore(this.storage.databasePath);
        this.store = store;
        this.engine = new KeystoneEngine(store);
        try {
          let count = 0;
          for (const binding of store.projectBindings()) { this.restoreBindings([binding.id]); count++; }
          ensure(count === store.directory({ limit: 1 }).total, 'STORAGE_CORRUPT', 'HOME 库存在缺少可信执行目录的工程，未从当前会话猜测绑定。');
          this.startArchiveMaintenance();
          return store;
        } catch (cause) {
          store.close();
          this.store = null;
          this.engine = null;
          this.entries.clear();
          this.children.clear();
          throw cause;
        }
      })();
      this.opening = opening;
      opening.catch(() => { if (this.opening === opening) this.opening = null; });
    }
    return this.opening;
  }

  archiveSettings() {
    return archivePolicy(this.config);
  }

  startArchiveMaintenance() {
    if (this.maintenance || this.closing) return;
    this.maintenance = setInterval(() => { void this.sweepArchive().catch(() => {}); }, 60_000);
    this.maintenance.unref?.();
    void this.sweepArchive().catch(() => {});
  }

  /** Soft cleanup: remove archived output files, then mark the archive as purged. */
  async sweepArchive(now = Date.now()) {
    if (this.closing || !this.store) return;
    const policy = this.archiveSettings();
    if (!policy.cleanup || policy.retentionDays <= 0) return;
    if (this.sweeping) return this.sweeping;
    this.sweeping = (async () => {
      try {
        const page = this.store.directory({ archive: 'only', limit: 10_000 });
        for (const row of page.requirements) {
          if (this.closing) break;
          if (!row.archivedAt || row.purgedAt) continue;
          const due = Date.parse(row.archivedAt) + policy.retentionDays * DAY;
          if (!Number.isFinite(due) || due > now) continue;
          const requirement = this.store.get(row.id);
          if (!requirement?.archive?.archivedAt || requirement.archive.purgedAt) continue;
          if (requirement.attempts.some(attempt => ACTIVE_ATTEMPTS.has(attempt.status))) continue;
          try {
            await this.storage.purgeOutputs(this.store, row.id);
            const project = this.storage.project(this.store, row.id);
            const entry = this.entry(project.workspaceRoot);
            this.engine.execute({ action: '_purge_archive', requirementId: row.id, expectedRevision: requirement.revision,
              requestId: `archive:${row.id}:${requirement.revision}`,
              data: { reason: `Archived outputs cleaned after ${policy.retentionDays} days.` } },
            { kind: 'runtime', sessionId: 'keystone-archive' });
            this.notify(entry, row.id);
          } catch (cause) {
            this.ctx.logger?.warn?.(`Keystone archive cleanup skipped ${row.id}: ${cause?.message || cause}`);
          }
        }
      } catch (cause) {
        this.ctx.logger?.warn?.(`Keystone archive cleanup pass failed: ${cause?.message || cause}`);
      }
    })();
    try { await this.sweeping; } finally { this.sweeping = null; }
  }

  async open(root) {
    ensure(!this.closing, 'RUNTIME_CLOSED', 'Keystone 正在卸载。');
    await this.initialize();
    return this.entry(root);
  }

  isRootAgent(agent) {
    if (!agent || this.ctx.agents.get(agent.id) !== agent) return false;
    if (agent.session?.header?.origin === 'subagent') return false;
    // Desktop 0.2.2-rc.1 builds predate AgentRegistry.roots(); durable origin and
    // exact live identity stay authoritative there. Newer runtimes keep the extra check.
    if (typeof this.ctx.agents.roots !== 'function') return true;
    return this.ctx.agents.roots().includes(agent);
  }

  assertRoot(agent) {
    ensure(this.isRootAgent(agent),
      'PROJECT_NOT_OPEN', '该子会话的原工程绑定尚未恢复，请先在主会话打开 Keystone。');
  }

  async entryFor(agent, requirementId) {
    const binding = this.children.get(agent.id);
    if (binding) return { entry: binding.entry, binding };
    this.assertRoot(agent);
    await this.initialize();
    if (requirementId) {
      ensure(this.store.get(requirementId), 'NOT_FOUND', '工程不存在。', { requirementId });
      const project = await this.storage.prepareProject(this.store, requirementId);
      return { entry: this.entry(project.workspaceRoot), binding: null };
    }
    const root = await canonicalDirectory(this.ctx.workingDirectory.get(agent.session));
    return { entry: this.entry(root), binding: null };
  }

  response(result, entry, actor, binding, request) {
    if (request?.projection === 'compact' && result?.result?.requirement) {
      const outcome = result.result;
      const requirement = outcome.requirement;
      const entity = outcome.entityType === 'requirement'
        ? { id: requirement.id, revision: requirement.revision, status: requirement.status, title: requirement.title }
        : outcome.entity;
      result = { ...result, result: { requirementId: requirement.id, revision: requirement.revision, entity,
        entityType: outcome.entityType, ...(outcome.storyCriteriaPending ? { storyCriteriaPending: outcome.storyCriteriaPending } : {}) } };
    }
    const id = result.requirementId ?? request.requirementId;
    const current = id ? this.store.get(id) : null;
    const project = id ? this.storage.project(this.store, id) : null;
    const policy = this.archiveSettings();
    if (result.result?.requirements) result = { ...result, result: { ...result.result,
      requirements: result.result.requirements.map(item => {
        const archivedAt = item.archivedAt ? Date.parse(item.archivedAt) : NaN;
        const expiresAt = Number.isFinite(archivedAt) && policy.cleanup && policy.retentionDays > 0
          ? new Date(archivedAt + policy.retentionDays * DAY).toISOString() : null;
        return { ...item, expiresAt, project: this.storage.project(this.store, item.id) };
      }),
    } };
    return { ...result, storage: this.storage.info(), archivePolicy: policy, ...(project ? { project } : {}),
      projectRoot: project?.workspaceRoot ?? entry.root, capabilities: this.capabilities(actor, binding, current) };
  }

  capabilities(actor, binding, requirement, nativeAvailable = this.runtime.available()) {
    const archived = Boolean(requirement?.archive?.archivedAt);
    const terminal = ['delivered', 'cancelled'].includes(requirement?.status);
    const busy = requirement?.attempts.some(attempt => ACTIVE_ATTEMPTS.has(attempt.status));
    return {
      projectOpen: true, nativeExecution: nativeAvailable, supportedProvider: 'spawn', archived,
      delegation: this.runtime.delegationCapabilities(this.ctx.agents.get(actor.sessionId)),
      canMutate: !archived && !binding && (!requirement || requirement.leaderSessionId === actor.sessionId),
      canAutopilot: !archived && !binding && requirement?.status === 'active' && requirement?.leaderSessionId === actor.sessionId,
      // UI affordances for real user commands, independent of the querying actor's kind.
      // They do not grant agents authority; command and child-write gates still apply.
      canDecide: !archived && !binding && !terminal,
      canPause: !archived && !binding && !terminal && Boolean(requirement),
      canCancel: !archived && !binding && !terminal && Boolean(requirement) && !busy,
      canTransfer: !binding && Boolean(requirement),
      canArchive: !binding && terminal && !archived && !busy,
      canUnarchive: !binding && terminal && archived && !busy,
      ...(archived ? { reason: '此工程已归档，当前只读；取消归档后才能继续修改。' }
        : binding ? { reason: '专家子会话仅能提交自己当前任务的成果，不能改写整体计划或人工决定。' }
          : requirement && requirement.leaderSessionId !== actor.sessionId
            ? { reason: '当前会话不是此需求的有效主会话；用户可显式移交。' } : {}),
    };
  }

  assertChildWrite(binding, requirement, request) {
    return assertChildScope(binding, requirement, request);
  }

  boundReadinessResponse(result, metadata) {
    const model = boundReadinessDisplay(result);
    const envelope = { ok: true, result: model, requirementId: model.requirementId,
      revision: model.requirementRevision, ...metadata };
    const budget = 128 * 1024;
    // Only this owner changes the row set. Both serializers are exactly the transport consumers.
    const fits = () => Buffer.byteLength(serializeReadinessText(envelope)) <= budget
      && Buffer.byteLength(serializeUiActionEnvelope(envelope)) <= budget;
    while (!fits() && model.items.length) {
      model.items.pop();
      model.hasMore = model.offset + model.items.length < model.total;
      model.nextOffset = model.hasMore ? model.offset + model.items.length : null;
    }
    ensure(fits() && (model.items.length > 0 || model.offset >= model.total), 'INPUT_TOO_LARGE',
      'readiness outer metadata or one complete row exceeds the common 128 KiB transport budget.',
      { requirementId: model.requirementId, offset: model.offset, total: model.total });
    return envelope;
  }

  readiness(entry, request, actor, binding, agent) {
    validateQuery(request);
    const r = this.store.get(request.requirementId);
    ensure(r, 'NOT_FOUND', 'Requirement does not exist.', { requirementId: request.requirementId });
    // No await or aggregate re-read from here through the final bounded response.
    let runFacts;
    const result = entry.engine.readiness(r, request, { actor, binding,
      readRunFacts: attemptIds => (runFacts = this.runtime.readRunFacts(attemptIds)),
      userCommandAvailable: !binding && this.isRootAgent(agent),
      assertChildScope: (action, seed) => {
        if (binding) assertChildScope(binding, r, { action, requirementId: r.id, data: seed }, true);
      },
      assertDispatchWorkspace: task => this.runtime.executionWorkspace(r, task),
    });
    const project = this.storage.project(this.store, r.id);
    const metadata = Object.freeze(structuredClone({ storage: this.storage.info(), archivePolicy: this.archiveSettings(), project,
      projectRoot: project.workspaceRoot, capabilities: this.capabilities(actor, binding, r, runFacts.nativeAvailable === true) }));
    return this.boundReadinessResponse(result, metadata);
  }

  notify(entry, requirementId) {
    for (const watcher of [...entry.watchers]) watcher(requirementId);
  }

  async wait(entry, requirementId, afterRevision, timeoutMs, signal) {
    ensure(!signal?.aborted, 'CANCELLED', '观察已取消。');
    let requirement = requirementOf(entry, requirementId);
    if (requirement.revision !== afterRevision || timeoutMs === 0) return {
      ok: true, requirementId, revision: requirement.revision,
      result: { requirement, changed: requirement.revision !== afterRevision },
    };
    await new Promise((resolve, reject) => {
      let timer;
      let done = false;
      const cleanup = () => { clearTimeout(timer); entry.watchers.delete(changed); signal?.removeEventListener('abort', aborted); };
      const finish = (error) => { if (done) return; done = true; cleanup(); if (error) reject(error); else resolve(); };
      const changed = id => {
        if (id === null) finish(new KeystoneError('RUNTIME_CLOSED', 'Keystone 已卸载。'));
        else if (id === requirementId && requirementOf(entry, requirementId).revision !== afterRevision) finish();
      };
      const aborted = () => finish(new KeystoneError('CANCELLED', '观察已取消。'));
      entry.watchers.add(changed);
      signal?.addEventListener('abort', aborted, { once: true });
      timer = setTimeout(() => finish(), timeoutMs);
      if (signal?.aborted) aborted();
      else if (requirementOf(entry, requirementId).revision !== afterRevision) finish();
    });
    requirement = requirementOf(entry, requirementId);
    return { ok: true, requirementId, revision: requirement.revision,
      result: { requirement, changed: requirement.revision !== afterRevision } };
  }

  async mutate(entry, request, actor, signal) {
    if (['transfer_leader', 'complete_story', 'deliver_requirement'].includes(request.action)) {
      const receipt = entry.engine.replay(request, actor);
      if (receipt) return receipt;
    }
    if (request.action === 'transfer_leader') {
      const target = this.ctx.agents.get(request.data.newSessionId);
      ensure(target, 'NOT_FOUND', '移交目标必须是当前有效的主会话。');
      ensure(this.isRootAgent(target),
        'FORBIDDEN', '不能把总负责人绑定到专家子会话。');
      const directory = this.ctx.workingDirectory.get(target.session);
      const root = await canonicalDirectory(directory);
      ensure(root === entry.root, 'WORKSPACE_MISMATCH', '移交目标必须打开同一个原工程。');
      ensure(this.ctx.workingDirectory.get(target.session) === directory && this.isRootAgent(target),
      'NOT_FOUND', '目录核对期间移交目标已变化，请重新选择真实主会话。');
    }
    if (['complete_story', 'deliver_requirement'].includes(request.action)) {
      const requirement = requirementOf(entry, request.requirementId);
      const scoped = request.action === 'complete_story'
        ? { ...requirement, stories: requirement.stories.filter(story => story.id === request.data.storyId) }
        : requirement;
      await assertDeliveryBaseline(entry.root, scoped, { signal });
    }
    if (request.action === 'create_requirement') return entry.engine.execute(request, actor, {
      projectBinding: { workspaceRoot: entry.root, projectsRoot: this.storage.projectsRoot },
    });
    if (!HOST_ACTIONS.has(request.action)) return entry.engine.execute(request, actor);
    try {
      // Receipt replay precedes observations. New Host operations stop here until verified facts are supplied.
      return entry.engine.execute(request, actor);
    } catch (cause) { if (cause.code !== 'HOST_OPERATION_REQUIRED') throw cause; }
    const requirement = requirementOf(entry, request.requirementId);
    let facts;
    if (request.action === 'bind_workspace') {
      facts = { workspace: await bindWorkspace(entry.root, request.data.path, request.data.expectedBranch, { signal }) };
    } else if (request.action === 'provision_workspace') {
      ensure(request.expectedRevision === undefined || request.expectedRevision === requirement.revision,
        'STALE_REVISION', '工程版本已变化，请刷新后重试。', { expectedRevision: request.expectedRevision, actualRevision: requirement.revision });
      const story = requirement.stories.find(item => item.id === request.data.storyId);
      ensure(story, 'NOT_FOUND', 'Story does not exist.', { storyId: request.data.storyId });
      ensure(story.status !== 'cancelled', 'STAGE_BLOCKED', 'Cancelled Story cannot bind a workspace.', { storyId: story.id });
      const storyTaskIds = new Set(requirement.tasks.filter(t => t.storyId === story.id).map(t => t.id));
      const busyAttempt = requirement.attempts.find(a => storyTaskIds.has(a.taskId) && ACTIVE_ATTEMPTS.has(a.status));
      ensure(!busyAttempt, 'WORKSPACE_BUSY', 'Story has an active execution attempt.', { storyId: story.id, attemptId: busyAttempt?.id });
      facts = { workspace: await provisionWorkspace(entry.root, {
        storyId: request.data.storyId,
        branch: request.data.branch,
        directory: request.data.path,
        baseRef: request.data.baseRef,
        signal,
      }) };
    } else if (request.action === 'queue_integration') {
      const story = requirement.stories.find(item => item.id === request.data.storyId);
      const workspace = requirement.workspaces.find(item => item.id === story?.workspaceId);
      ensure(workspace, 'WORKSPACE_MISMATCH', 'Story 尚未绑定实际工作区。');
      facts = { queue: await queueIntegration(entry.root, workspace, request.data.sourceCommit, request.data.targetBranch, { signal }) };
    } else {
      const integration = requirement.integrations.find(item => item.id === request.data.integrationId);
      ensure(integration, 'NOT_FOUND', '没有找到集成队列记录。');
      try { facts = { integration: await verifyIntegration(entry.root, integration, { signal }) }; }
      catch (cause) {
        if (cause.code === 'BASELINE_CHANGED') this.runtime.internal(entry, requirement.id, '_stale_integration', {
          integrationId: integration.id, reason: cause.message,
        }, `stale:${request.requestId}`, requirement.leaderSessionId);
        throw cause;
      }
    }
    return entry.engine.execute(request, actor, facts);
  }

  handle(agent, payload, source, options = {}) {
    if (this.closing) return Promise.resolve(publicError(new KeystoneError('RUNTIME_CLOSED', 'Keystone 正在卸载。')));
    const operation = this.handleAdmitted(agent, payload, source, options);
    this.operations.add(operation);
    return operation.finally(() => this.operations.delete(operation));
  }

  async handleAdmitted(agent, payload, source, { commandId, signal } = {}) {
    let entry;
    let binding;
    let actor;
    try {
      ensure(!this.closing, 'RUNTIME_CLOSED', 'Keystone 正在卸载。');
      ensure(['user', 'agent'].includes(source), 'FORBIDDEN', '无效的调用来源。');
      ensure(agent && this.ctx.agents.get(agent.id) === agent, 'FORBIDDEN', '调用会话不是当前有效的宿主实例。');
      ensure(plainObject(payload), 'INVALID_INPUT', 'Keystone 请求必须为 JSON 对象。');
      ensure(Buffer.byteLength(JSON.stringify(payload)) <= LIMITS.requestBytes, 'INPUT_TOO_LARGE', '请求超过 1 MiB。');
      ensure(!signal?.aborted, 'CANCELLED', '操作已取消。');
      actor = { kind: source, sessionId: agent.id, ...(source === 'user' && commandId ? { commandId } : {}) };
      const { type = payload.view ? 'query' : 'mutate', ...request } = payload;
      ensure(['query', 'mutate', 'run', 'storage', 'quickstart'].includes(type), 'INVALID_INPUT', '未知请求类型。');
      if (type === 'query' && (!this.children.has(agent.id) || request.view === 'readiness')) validateQuery(request);
      if (type === 'run') validateRunRequest(request);
      if (type === 'mutate') {
        ensure(PUBLIC_ACTIONS.includes(request.action) || USER_ACTIONS.includes(request.action), 'UNKNOWN_ACTION', '此动作不是公开 Keystone 操作。');
        ensure(source === 'user' || !USER_ACTIONS.includes(request.action), 'USER_ONLY', '该操作只能来自真实用户命令，Agent 无权代为决定。');
        validateExecute(request);
        if (request.action === 'create_requirement') {
          this.assertRoot(agent);
          await this.initialize();
          const receipt = this.engine.replay(request, actor);
          if (receipt) {
            const project = this.storage.project(this.store, receipt.requirementId);
            return this.response(receipt, this.entry(project.workspaceRoot), actor, null, request);
          }
        }
      }
      if (type === 'quickstart') {
        ensure(source === 'user', 'USER_ONLY', '只有真实用户可以从新建页启动 quickstart 会话。');
        ensure(Object.keys(request).every(key => ['raw', 'workspace'].includes(key)), 'INVALID_INPUT', 'quickstart 只接受 raw 和 workspace。');
        ensure(typeof request.raw === 'string' && request.raw.trim().length > 0
          && Buffer.byteLength(request.raw) <= LIMITS.textBytes, 'INVALID_INPUT', 'quickstart 需要一段有界原始需求。');
        ensure(request.workspace === undefined || typeof request.workspace === 'string', 'INVALID_INPUT', 'quickstart workspace 必须是路径。');
        this.assertRoot(agent);
        const result = await this.quickstart(agent, request);
        return result;
      }
      if (type === 'storage') {
        ensure(Object.keys(request).every(key => ['action', 'expectedFingerprint'].includes(key))
          && ['inspect', 'import'].includes(request.action), 'INVALID_INPUT', '未知的存储操作或参数。');
        ensure(request.action === 'import'
          ? typeof request.expectedFingerprint === 'string' && /^[a-f0-9]{64}$/.test(request.expectedFingerprint)
          : request.expectedFingerprint === undefined, 'INVALID_INPUT', '导入需使用检查返回的快照指纹；检查不接受指纹参数。');
        this.assertRoot(agent);
      }
      ({ entry, binding } = await this.entryFor(agent, request.requirementId));
      if (binding && !['contract', 'templates'].includes(request.view)) {
        if (type === 'query' && !request.requirementId) request.requirementId = binding.requirementId;
        ensure(request.requirementId === binding.requirementId, 'FORBIDDEN', '专家只能访问已绑定需求的工程上下文。');
      }
      if (binding && request.view === 'workspaces') ensure(false, 'FORBIDDEN', '专家子会话不能列出其他工作区。');
      let result;
      if (type === 'storage') {
        if (request.action === 'inspect') result = { ok: true,
          result: { legacy: await this.storage.inspectLegacy(this.store, entry.root) } };
        else {
          const imported = await this.storage.importLegacy(this.store, entry.root, request.expectedFingerprint);
          this.restoreBindings(imported.projectIds);
          result = { ok: true, result: imported };
        }
      } else if (type === 'query') {
        if (request.view === 'readiness') return this.readiness(entry, request, actor, binding, agent);
        if (request.view === 'overview') {
          const query = { ...request };
          if (binding) delete query.requirementId;
          validateQuery(query);
          const scope = request.scope ?? 'workspace';
          ensure(scope === 'all' || request.workspaceRoot === undefined || isAbsolute(request.workspaceRoot),
            'INVALID_INPUT', '工作区筛选必须是绝对路径。', { workspaceRoot: request.workspaceRoot });
          let workspaceRoot = scope === 'all' ? null : resolve(request.workspaceRoot ?? entry.root);
          if (workspaceRoot) { try { workspaceRoot = await realpath(workspaceRoot); } catch { /* A missing path simply yields no projects. */ } }
          const archive = request.archive ?? 'exclude';
          const status = request.status ?? null;
          result = { ok: true, result: { ...this.store.directory({ offset: request.offset, limit: request.limit,
            id: binding?.requirementId ?? null, workspaceRoot, archive, status }),
          filters: { scope, workspaceRoot, archive, status },
          templates: binding ? [] : entry.engine.query({ view: 'templates' }).result.templates } };
        } else if (request.view === 'workspaces') {
          result = { ok: true, result: { workspaces: await this.workspaces(entry.root) } };
        } else if (request.view === 'conductor') {
          const requirement = requirementOf(entry, request.requirementId);
          result = { ok: true, requirementId: requirement.id, revision: requirement.revision,
            result: { view: 'conductor', conductor: this.conductor.status(requirement.id) } };
        } else if (request.view === 'diff') {
          const requirement = requirementOf(entry, request.requirementId);
          let stories = request.storyId
            ? requirement.stories.filter(item => item.id === request.storyId)
            : requirement.stories.filter(item => item.status !== 'cancelled');
          if (request.storyId) ensure(stories.length === 1, 'NOT_FOUND', '没有找到目标 Story。', { storyId: request.storyId });
          if (request.workspaceId) {
            stories = stories.filter(item => item.workspaceId === request.workspaceId);
            ensure(stories.length > 0, 'NOT_FOUND', '没有找到目标工作区。', { workspaceId: request.workspaceId });
          }
          const diffs = [];
          let fileNotFound = null;
          for (const story of stories) {
            if (!story.workspaceId) continue;
            const workspace = requirement.workspaces.find(item => item.id === story.workspaceId);
            if (!workspace) continue;
            try {
              const baseHead = storyDiffBaseHead(requirement, story, workspace);
              const captured = request.path
                ? await captureWorkspaceFileDiff(workspace.path, baseHead, request.path, { signal })
                : await captureWorkspaceDiff(workspace.path, baseHead, { signal });
              diffs.push({ storyId: story.id, storyTitle: story.title, workspaceId: workspace.id, ...captured });
            } catch (error) {
              if (error?.code === 'CANCELLED' || signal?.aborted || error?.code === 'INVALID_INPUT') throw error;
              if (request.path && error?.code === 'NOT_FOUND') {
                fileNotFound = error;
                continue;
              }
              diffs.push({ storyId: story.id, storyTitle: story.title, workspaceId: workspace.id, error: error?.message || String(error) });
            }
          }
          if (request.path && diffs.length === 0) throw fileNotFound || new KeystoneError('NOT_FOUND', '目标文件不在当前变更列表中。', { path: request.path });
          result = { ok: true, requirementId: requirement.id, revision: requirement.revision,
            result: { view: 'diff', storyId: request.storyId ?? null, ...(request.path ? { path: request.path } : {}), diffs } };
        } else result = entry.engine.query(request);
      } else if (type === 'mutate') {
        if (binding) this.assertChildWrite(binding, requirementOf(entry, binding.requirementId), request);
        result = await this.mutate(entry, request, actor, signal);
        this.notify(entry, result.requirementId);
      } else {
        validateRunRequest(request);
        ensure(!binding, 'FORBIDDEN', '专家不能通过 Keystone 改写总分派计划。');
        const requirement = requirementOf(entry, request.requirementId);
        if (request.action === 'wait') result = await this.wait(entry, requirement.id,
          request.data.afterRevision, request.data.timeoutMs ?? 30_000, signal);
        else {
          ensure(requirement.leaderSessionId === actor.sessionId, 'NOT_LEADER', '只有当前有效主会话可以组织执行。');
          if (request.action === 'dispatch') result = await this.runtime.dispatch(entry, request, actor, agent, signal);
          else if (request.action === 'cancel') result = await this.runtime.cancel(entry, request, actor, agent);
          else if (request.action === 'reconcile') result = await this.runtime.reconcile(entry, request, signal, actor);
          else if (request.action === 'verify') {
            const verificationResult = await runHostVerification(entry, requirement.id, request.data, actor.sessionId, { signal });
            this.notify(entry, requirement.id);
            const updated = requirementOf(entry, requirement.id);
            result = { ok: true, requirementId: updated.id, revision: updated.revision,
              result: { requirement: updated, ...verificationResult } };
          } else if (request.action === 'autopilot') {
            const conductor = await this.conductor.start(entry, requirement.id, agent, actor, request.data, signal);
            const updated = requirementOf(entry, requirement.id);
            result = { ok: true, requirementId: updated.id, revision: updated.revision,
              result: { conductor, requirement: updated } };
          } else if (request.action === 'autopilot_stop') {
            const conductor = this.conductor.stop(requirement.id, request.data?.runId);
            result = { ok: true, requirementId: requirement.id, revision: requirement.revision,
              result: { conductor } };
          }
        }
      }
      return this.response(result, entry, actor, binding, request);
    } catch (cause) {
      return { ...publicError(cause), ...(entry ? { projectRoot: entry.root } : {}) };
    }
  }

  async workspaces(currentRoot) {
    const entries = new Map();
    const add = (path, title = '') => {
      const value = typeof path === 'string' ? path.trim() : '';
      if (!value) return;
      const name = typeof title === 'string' ? title.trim() : '';
      const existing = entries.get(value);
      if (existing) {
        if (!existing.title && name) existing.title = name;
        return;
      }
      entries.set(value, { path: value, title: name });
    };
    add(currentRoot);
    if (this.store) for (const binding of this.store.projectBindings()) add(binding.workspaceRoot);
    const registry = typeof this.ctx.get === 'function' ? this.ctx.get('workspaceRegistry') : undefined;
    if (registry && typeof registry.list === 'function') {
      try {
        for (const workspace of registry.list()) add(registeredWorkspaceDirectory(workspace, registry), workspace?.title);
      } catch {}
    }
    const result = [];
    for (const item of entries.values()) {
      let path = item.path;
      try { path = await realpath(path); } catch { /* Keep the supplied path when it does not resolve. */ }
      const existing = result.find(entry => entry.path === path);
      if (existing) { if (!existing.title && item.title) existing.title = item.title; continue; }
      result.push({ path, title: item.title, current: path === currentRoot });
    }
    return result.slice(0, 50);
  }

  async quickstart(agent, request) {
    const controller = typeof this.ctx.get === 'function' ? this.ctx.get('sessionController') : undefined;
    ensure(controller && typeof controller.create === 'function' && typeof controller.prompt === 'function',
      'QUICKSTART_UNAVAILABLE', '宿主没有提供会话控制器，无法启动 quickstart 会话。');
    const current = await canonicalDirectory(this.ctx.workingDirectory.get(agent.session));
    const workspace = request.workspace ? await canonicalDirectory(request.workspace) : current;
    ensure(isAbsolute(workspace), 'INVALID_INPUT', 'quickstart 工作区必须是绝对路径。');
    const registry = typeof this.ctx.get === 'function' ? this.ctx.get('workspaceRegistry') : undefined;
    let workspaceId = null;
    if (registry && typeof registry.resolveByPath === 'function') {
      try { workspaceId = String((await registry.resolveByPath(workspace))?.id ?? '') || null; }
      catch {}
    }
    const created = await controller.create(workspaceId ? { workspaceId } : { cwd: workspace });
    const sessionId = String(created?.sessionId ?? '');
    ensure(sessionId, 'QUICKSTART_FAILED', '宿主没有返回新会话身份。');
    const raw = request.raw.trim();
    const prompt = [
      '你正在执行 DSH Keystone 的 quickstart：从用户的原始需求生成工程草案，等待确认后再创建。',
      '不要先写工程。先读取当前工作区与 Keystone 合同，给出可读的工程草案。',
      '草案至少包含：标题、目标、范围、非目标、验收条件、质量检查、建议 Story（最多 10 个）、假设与未决问题。',
      '默认确认策略是 selected_stages，checkpoints 为 design 与 delivery；交付目标必须让用户确认，不能静默编造。',
      '不要创建 Task；不要生成 user_acceptance、checkpoint 决定或交付结论。',
      '用户确认后，调用 keystone_mutate create_requirement，使用 initialStories 原子创建选中的 Story。',
      '需要合同细节时先查 keystone_query view=contract action=create_requirement。',
      '',
      '用户的原始需求：',
      raw,
    ].join('\n');
    await controller.prompt({ requestId: randomUUID(), sessionId, mode: 'queue',
      content: [{ type: 'text', text: prompt }] }, new AbortController().signal);
    return { ok: true, result: { sessionId, workspace }, capabilities: { projectOpen: false } };
  }

  async hostCatalog() {
    const getService = name => (typeof this.ctx?.get === 'function' ? this.ctx.get(name) : undefined) ?? this.ctx?.[name];
    const llm = getService('llm');
    const providers = [];
    if (llm && typeof llm.listProviders === 'function' && typeof llm.listModels === 'function') {
      let rawProviders = [];
      try { rawProviders = llm.listProviders() ?? []; } catch { rawProviders = []; }
      for (const p of rawProviders) {
        if (!p || typeof p.id !== 'string' || !p.id) continue;
        let rawModels = [];
        try { rawModels = await llm.listModels(p.id) ?? []; } catch { rawModels = []; }
        const models = [];
        for (const m of rawModels) {
          if (!m || typeof m.id !== 'string' || !m.id) continue;
          let reasoning = null;
          if (typeof llm.resolveModelInfo === 'function') {
            try {
              const info = await llm.resolveModelInfo(p.id, m.id);
              if (Array.isArray(info?.reasoning?.efforts) && info.reasoning.efforts.length > 0) {
                reasoning = {
                  efforts: info.reasoning.efforts
                    .filter(e => e && typeof e.id === 'string' && e.id)
                    .map(e => ({ id: e.id, name: String(e.name || e.id), ...(e.description ? { description: String(e.description) } : {}) })),
                  ...(typeof info.reasoning.defaultEffort === 'string' && info.reasoning.defaultEffort
                    ? { defaultEffort: info.reasoning.defaultEffort } : {}),
                };
              }
            } catch { /* Optional model metadata resolution. */ }
          } else if (Array.isArray(m.reasoning?.efforts) && m.reasoning.efforts.length > 0) {
            reasoning = m.reasoning;
          }
          models.push({
            id: m.id,
            name: String(m.name || m.id),
            ...(m.description ? { description: String(m.description) } : {}),
            ...(m.badge ? { badge: String(m.badge) } : {}),
            ...(reasoning ? { reasoning } : {}),
          });
        }
        providers.push({ id: p.id, name: String(p.name || p.id), models });
      }
    }
    const presetSvc = getService('agentPresets');
    const presets = [];
    if (presetSvc && typeof presetSvc.list === 'function') {
      let rawPresets = [];
      try { rawPresets = await presetSvc.list() ?? []; } catch { rawPresets = []; }
      const defaultId = typeof presetSvc.defaultId === 'string' ? presetSvc.defaultId : null;
      for (const item of rawPresets) {
        if (!item || typeof item.id !== 'string' || !item.id || item.broken === true) continue;
        presets.push({
          id: item.id,
          name: String(item.name || item.id),
          ...(item.description ? { description: String(item.description) } : {}),
          isDefault: item.isDefault === true || (defaultId !== null && item.id === defaultId),
        });
      }
    }
    const defaultModelSvc = getService('agentDefaultModel');
    let defaultModel = null;
    if (defaultModelSvc && typeof defaultModelSvc.currentSelection === 'function') {
      try {
        const sel = defaultModelSvc.currentSelection();
        if (sel && typeof sel.provider === 'string' && typeof sel.model === 'string' && sel.provider && sel.model) {
          defaultModel = {
            provider: sel.provider,
            model: sel.model,
            ...(typeof sel.reasoningEffort === 'string' && sel.reasoningEffort ? { reasoningEffort: sel.reasoningEffort } : {}),
          };
        }
      } catch { defaultModel = null; }
    }
    return { providers, presets, defaultModel };
  }

  async command(invocation) {
    let payload;
    try { payload = invocation.rawInput.trim() ? JSON.parse(invocation.rawInput.trim()) : { type: 'query', view: 'overview' }; }
    catch { return { kind: 'error', text: 'Keystone 命令需要有效的 JSON 请求。' }; }
    const result = await this.handle(invocation.agent, payload, 'user', {
      commandId: invocation.commandId, signal: invocation.signal,
    });
    // Command transport completion is distinct from the business envelope's ok flag.
    return { kind: 'success', text: JSON.stringify(result) };
  }

  async close() {
    if (this.closing) return;
    this.closing = true;
    if (this.maintenance) { clearInterval(this.maintenance); this.maintenance = null; }
    if (this.opening) await this.opening.catch(() => {});
    if (this.sweeping) await this.sweeping.catch(() => {});
    for (const entry of this.entries.values()) this.notify(entry, null);
    await this.conductor.close();
    await this.runtime.close();
    await Promise.allSettled([...this.operations]);
    this.store?.close();
    this.children.clear();
    this.entries.clear();
  }
}
