import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { KeystoneError, ensure } from './errors.js';
import { canonicalDirectory, captureWorkingFingerprints, captureWorkspaceDiff, collectTaskCommitAttribution, inspectWorkspace, isStrictOrEqualAncestor, validateWorkspace } from './git.js';
import { DelegationCoordinator } from './delegation.js';
import { effectiveTaskScopes, computeScopeViolations, matchesAnyScope } from './scopes.js';
import { SPECIALIST_INHERIT_BASE } from './config.js';

const ACTIVE = new Set(['dispatching', 'running', 'cancelling', 'unknown']);
// Stable across plugin reloads, different after an actual in-process Host restart.
export const RUNTIME_EPOCH = `${process.pid}:${performance.timeOrigin}`;

export function requirementOf(entry, id) {
  return entry.engine.query({ view: 'requirement', requirementId: id }).result.requirement;
}

function inlineOutput(text, maxBytes = 32 * 1024) {
  const bytes = Buffer.from(text, 'utf8');
  // Drop a partial last UTF-8 sequence instead of producing a replacement character.
  let end = Math.min(bytes.length, maxBytes);
  while (end > 0 && end < bytes.length && (bytes[end] & 0xc0) === 0x80) end--;
  return { text: bytes.subarray(0, end).toString('utf8'), truncated: end < bytes.length };
}

async function outputRecord(entry, requirementId, attempt, result) {
  ensure(/^[A-Za-z0-9_-]+$/.test(attempt.id), 'INVALID_INPUT', '执行尝试标识不能用于产物文件名。');
  const project = await entry.storage.prepareProject(entry.store, requirementId);
  const directory = path.join(project.dataPath, 'outputs');
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const info = await lstat(directory);
  ensure(info.isDirectory() && !info.isSymbolicLink(), 'WORKSPACE_MISMATCH', '执行产物目录不可为符号链接。');
  const actual = await realpath(directory);
  ensure(actual === directory, 'WORKSPACE_MISMATCH', '执行产物目录离开了原工程。');
  const raw = JSON.stringify({
    attemptId: attempt.id, childSessionId: attempt.childSessionId,
    stopReason: result.stopReason, output: result.output ?? [],
    ...((result.structured ?? result.structuredOutput) === undefined ? {} : { structured: result.structured ?? result.structuredOutput }),
    ...(result.diagnostic === undefined ? {} : { diagnostic: result.diagnostic }),
  }, null, 2) + '\n';
  const sha256 = createHash('sha256').update(raw).digest('hex');
  const file = path.join(directory, `${attempt.id}-${sha256}.json`);
  try {
    await writeFile(file, raw, { flag: 'wx', mode: 0o600 });
  } catch (cause) {
    if (cause.code !== 'EEXIST') throw cause;
    ensure((await readFile(file, 'utf8')) === raw, 'OUTPUT_CONFLICT', '原尝试已经保存了不同的执行结果，未覆盖。', { attemptId: attempt.id });
  }
  const blocks = Array.isArray(result.output) ? result.output : [];
  const text = blocks.filter(block => block?.type === 'text').map(block => block.text).join('\n');
  const mediaBlocks = blocks
    .filter(block => block && typeof block === 'object' && block.type && block.type !== 'text')
    .slice(0, 32)
    .map(block => ({
      type: String(block.type),
      ...(typeof block.mimeType === 'string' ? { mimeType: block.mimeType } : {}),
      ...(typeof block.uri === 'string' ? { uri: block.uri.slice(0, 512) } : {}),
      ...(typeof block.data === 'string' ? { bytes: Buffer.byteLength(block.data, 'utf8') } : {}),
    }));
  const mediaFallback = !text && mediaBlocks.length > 0
    ? `[multimodal output: ${mediaBlocks.map(m => m.mimeType ? `${m.type}(${m.mimeType})` : m.type).join(', ')}]`
    : '';
  const structVal = result.structured ?? result.structuredOutput;
  const preview = inlineOutput(text || mediaFallback || (structVal === undefined ? result.diagnostic || '' : JSON.stringify(structVal)));
  return {
    output: preview.text, outputUri: pathToFileURL(file).href,
    outputMeta: {
      sha256,
      originalBytes: Buffer.byteLength(raw),
      truncated: preview.truncated,
      ...(mediaBlocks.length > 0 ? { mediaBlocks } : {}),
    },
  };
}

async function saveOutputFile(entry, requirementId, filenamePrefix, contentText) {
  ensure(/^[A-Za-z0-9_-]+$/.test(filenamePrefix), 'INVALID_INPUT', '产物文件名包含非法字符。');
  const project = await entry.storage.prepareProject(entry.store, requirementId);
  const directory = path.join(project.dataPath, 'outputs');
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const info = await lstat(directory);
  ensure(info.isDirectory() && !info.isSymbolicLink(), 'WORKSPACE_MISMATCH', '执行产物目录不可为符号链接。');
  const actual = await realpath(directory);
  ensure(actual === directory, 'WORKSPACE_MISMATCH', '执行产物目录离开了原工程。');
  const sha256 = createHash('sha256').update(contentText).digest('hex');
  const file = path.join(directory, `${filenamePrefix}-${sha256.slice(0, 16)}.txt`);
  try {
    await writeFile(file, contentText, { flag: 'wx', mode: 0o600 });
  } catch (cause) {
    if (cause.code !== 'EEXIST') throw cause;
    ensure((await readFile(file, 'utf8')) === contentText, 'OUTPUT_CONFLICT', '产物文件内容冲突。');
  }
  return pathToFileURL(file).href;
}

const TASK_ROLE_TO_ROSTER = Object.freeze({
  domain_analyst: 'domainAnalyst',
  architect: 'architect',
  implementer: 'implementer',
  qa_challenger: 'qaChallenger',
  critic: 'reviewer',
  release_steward: 'releaseSteward',
});
const STAGE_KEY_TO_ROSTER = Object.freeze({
  scope: 'domainAnalyst',
  design: 'architect',
  implementation: 'implementer',
  validation: 'qaChallenger',
  delivery: 'releaseSteward',
});

export function resolveSpecialistKey(task, stage) {
  if (task?.role && TASK_ROLE_TO_ROSTER[task.role]) return TASK_ROLE_TO_ROSTER[task.role];
  if (stage?.stageKey && STAGE_KEY_TO_ROSTER[stage.stageKey]) return STAGE_KEY_TO_ROSTER[stage.stageKey];
  return 'worker';
}

export function semanticAgentName(roleKey, uniqueHint = '') {
  const prefixMap = {
    domainAnalyst: 'domain-analyst',
    architect: 'architect',
    implementer: 'impl',
    qaChallenger: 'qa-challenger',
    releaseSteward: 'release-steward',
    reviewer: 'diff-critic',
    worker: 'worker',
  };
  const base = prefixMap[roleKey] || 'specialist';
  const maxSuffix = Math.max(6, Math.min(12, 31 - base.length));
  const suffix = String(uniqueHint || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(-maxSuffix);
  const raw = suffix ? `${base}-${suffix}` : base;
  const clean = raw.replace(/[^a-z0-9-]/g, '').replace(/^-+/, '').slice(0, 32);
  if (!clean || clean === 'lead' || !/^[a-z]/.test(clean)) return `ks-${suffix || 'agent'}`.slice(0, 32);
  return clean;
}

async function startNamedActivation(subagents, params) {
  try {
    return await subagents.startActivation(params);
  } catch (cause) {
    if (params.name && (cause?.code === 'DUPLICATE_AGENT_NAME' || cause?.code === 'UNSUPPORTED_CAPABILITY')) {
      const { name: _ignored, ...withoutName } = params;
      return await subagents.startActivation(withoutName);
    }
    throw cause;
  }
}

export function rolePromptDirectives(task, stage) {
  const stageFallbackRole = stage?.stageKey === 'design'
    ? 'architect'
    : stage?.stageKey === 'scope'
      ? 'domain_analyst'
      : stage?.stageKey === 'implementation'
        ? 'implementer'
        : stage?.stageKey === 'delivery'
          ? 'release_steward'
          : null;
  const role = task?.role || stageFallbackRole;
  if (role === 'architect') {
    return '【角色契约：系统架构师（只读）】聚焦模块边界、接口契约、Story 互不重叠的 ownedPaths 划分与阶段直观图解（visualBrief）；禁止越俎代庖替开发专家写死底层实现补丁。';
  }
  if (role === 'domain_analyst') {
    return '【角色契约：领域专家（只读）】只读探查现状与领域约束，产出可验证的验收标准、非目标边界与高风险假设，所有结论附带 path:line 证据。';
  }
  if (role === 'implementer') {
    return '【角色契约：开发工程师】坚持最小必要变更，严守 ownedPaths 边界且不顺手重构无关代码；提交前必须实跑受影响的测试或构建检查并汇报结果，禁止通过删改或弱化断言来掩盖失败。';
  }
  if (role === 'qa_challenger') {
    return '【角色契约：对抗测试专家（Challenger）】采用 Default-FAIL 严苛视角编写边界、异常与回归测试；严禁修改 src/**、lib/**、app/** 生产源码，任何越界改动都将被宿主零 Token 直接拦截打回。';
  }
  if (role === 'release_steward') {
    return '【角色契约：交付官】逐项核验工作区干净度、Git 基线/祖先关系、受影响验证结果、版本/产物清单与回滚路径；任何门禁证据缺失或存在未关闭阻塞时必须如实阻断，禁止乐观放行。';
  }
  return '';
}

function resolveSeatActivationFields(spawnProvider, seat) {
  if (!seat || typeof seat !== 'object') return {};
  const caps = spawnProvider?.capabilities ?? {};
  const fields = {};
  if (caps.agentPreset && typeof seat.agentPreset === 'string' && seat.agentPreset.trim()) {
    fields.agentPreset = seat.agentPreset.trim();
  }
  if (caps.agentOptions) {
    const agentOptions = {};
    if (typeof seat.provider === 'string' && seat.provider.trim()) agentOptions.provider = seat.provider.trim();
    if (typeof seat.model === 'string' && seat.model.trim()) agentOptions.model = seat.model.trim();
    const effort = typeof seat.reasoningEffort === 'string' && seat.reasoningEffort.trim()
      ? seat.reasoningEffort.trim()
      : typeof seat.thinkingLevel === 'string' ? seat.thinkingLevel.trim() : '';
    if (effort) {
      agentOptions.reasoningEffort = effort;
      agentOptions.thinkingLevel = effort;
    }
    if (Object.keys(agentOptions).length > 0) fields.agentOptions = agentOptions;
  }
  return fields;
}

function buildRetryFeedback(requirement, task, currentAttemptId = null) {
  const sections = [];
  const prevAttempt = (requirement?.attempts ?? []).filter(a => a.taskId === task?.id && a.id !== currentAttemptId).at(-1);
  if (prevAttempt?.gitSnapshot?.scopeViolations?.length > 0) {
    sections.push([
      '上次执行触发了路径所有权越界拦截（scopeViolations）：',
      `越界文件：${prevAttempt.gitSnapshot.scopeViolations.join(', ')}`,
      '请回退或避免触碰 ownedPaths 之外及 forbiddenPaths 之内的文件。',
    ].join('\n'));
  }
  if (task?.review?.decision === 'changes_requested') {
    const failedChecks = (task.review.checks ?? [])
      .filter(item => item.result === 'failed' || item.result === 'not_run')
      .map(item => `- [${item.result}] ${item.criterion || item.criterionId || ''}: ${item.evidence || ''} (${item.reason || ''})`.trim());
    sections.push([
      '上次评审要求修改（changes_requested）：',
      task.review.summary ? `摘要：${task.review.summary}` : '',
      ...failedChecks,
    ].filter(Boolean).join('\n'));
  }
  const hostRuns = (requirement?.verifications ?? []).filter(v =>
    v.targetType === 'task' && v.targetId === task?.id && v.basis === 'host_run'
    && v.targetVersion >= Math.max(1, (task?.version ?? 1) - 1));
  const latestHostRun = hostRuns.at(-1);
  if (latestHostRun?.result === 'failed') {
    sections.push([
      `最近一次宿主实跑门禁失败（${latestHostRun.check}）：`,
      latestHostRun.evidence,
    ].filter(Boolean).join('\n'));
  }
  return sections.join('\n\n');
}

/** Owns native handles, not a second agent driver. Every asynchronous settlement is drained on close. */
export class KeystoneRuntime {
  constructor(ctx, { notify = () => {}, bindChild = () => {}, getSeats = () => ({ worker: {}, reviewer: {} }) } = {}) {
    this.ctx = ctx;
    this.notify = notify;
    this.bindChild = bindChild;
    this.getSeats = getSeats;
    this.records = new Map();
    this.launches = new Set();
    this.admissions = new Set();
    this.settleLocks = new Map();
    this.dirtyOwnership = new Map();
    this.closed = false;
    this.delegation = new DelegationCoordinator(ctx,
      (record, data) => this.linkDelegation(record, data), record => this.refreshAttempt(record));
  }

  available() { return Boolean(this.ctx.subagents?.getProvider('spawn')); }

  /** Request-local scalar observation only; no holder escapes and no native operation runs. */
  readRunFacts(attemptIds) {
    let nativeAvailable = 'unknown';
    try { nativeAvailable = this.available(); } catch { /* Availability has not been established. */ }
    const managedCancelByAttempt = Object.create(null);
    for (const id of attemptIds) {
      try { managedCancelByAttempt[id] = this.records.has(id); }
      catch { managedCancelByAttempt[id] = 'unknown'; }
    }
    return { nativeAvailable, managedCancelByAttempt };
  }

  delegationCapabilities(agent) { return this.delegation.capabilities(agent); }

  linkDelegation(record, data) {
    this.internal(record.entry, record.requirementId, '_link_delegation', {
      attemptId: record.attempt.id, ...data,
    }, `link:${record.attempt.id}:${createHash('sha256').update(JSON.stringify(data)).digest('hex')}`, record.attempt.parentSessionId);
    // A replay receipt is historical; retain any identities linked since that receipt.
    return this.refreshAttempt(record);
  }

  refreshAttempt(record) {
    record.attempt = requirementOf(record.entry, record.requirementId).attempts.find(attempt => attempt.id === record.attempt.id);
    return record.attempt;
  }

  internal(entry, requirementId, action, data, requestId, parentSessionId) {
    const current = requirementOf(entry, requirementId);
    const response = entry.engine.execute({
      action, requirementId, expectedRevision: current.revision, requestId, data,
    }, { kind: 'runtime', sessionId: parentSessionId || current.leaderSessionId });
    this.notify(entry, requirementId);
    return response;
  }

  repeated(entry, request, actor) {
    const requirement = requirementOf(entry, request.requirementId);
    const attempt = requirement.attempts.find(item => item.requestId === request.requestId && item.parentSessionId === actor.sessionId);
    if (!attempt) return null;
    ensure(attempt.taskId === request.data.taskId, 'IDEMPOTENCY_CONFLICT', '该请求标识已用于另一项任务。');
    return { ok: true, requirementId: requirement.id, revision: requirement.revision,
      result: { requirement, entity: attempt, entityType: 'attempt', replayed: true } };
  }

  executionWorkspace(requirement, task) {
    const story = requirement.stories.find(item => item.id === task.storyId);
    const workspace = requirement.workspaces.find(item => item.id === story?.workspaceId);
    if (!workspace) {
      try { ensure(task.readOnly || requirement.delivery.kind === 'documents', 'WORKSPACE_MISMATCH', '代码写入任务必须先绑定实际工作区。', { taskId: task.id }); }
      catch (cause) { Object.defineProperty(cause, 'admissionReasonKey', { value: 'readiness.dispatch_workspace_missing' }); throw cause; }
    }
    return workspace;
  }

  async executionLocation(entry, requirement, task, signal) {
    const workspace = this.executionWorkspace(requirement, task);
    if (workspace) {
      try {
        const baseline = await validateWorkspace(entry.root, workspace, { signal });
        return { cwd: baseline.path, baseline };
      } catch (cause) {
        if (cause?.code === 'WORKSPACE_MISMATCH' && cause.details?.field === 'head') {
          const freshReq = requirementOf(entry, requirement.id);
          const freshWs = freshReq ? this.executionWorkspace(freshReq, task) : null;
          if (freshWs && freshWs.head !== workspace.head) {
            const baseline = await validateWorkspace(entry.root, freshWs, { signal });
            return { cwd: baseline.path, baseline };
          }
        }
        throw cause;
      }
    }
    const cwd = await canonicalDirectory(entry.root);
    const rootGit = await inspectWorkspace(cwd, { signal }).catch(() => null);
    return { cwd, baseline: {}, observedGit: rootGit ? { head: rootGit.head, branch: rootGit.branch } : null };
  }

  effectiveSeat(role, overrideSeat = null) {
    const policy = this.getSeats?.() ?? {};
    const baseRole = SPECIALIST_INHERIT_BASE[role] ?? (role === 'reviewer' ? 'reviewer' : 'worker');
    const baseDefaults = policy[baseRole] ?? {};
    const rosterOverride = policy.roster?.[role] ?? {};
    const rosterModelChanged = Boolean(rosterOverride.model && rosterOverride.model !== baseDefaults.model);
    const defaults = {
      ...baseDefaults,
      ...(rosterModelChanged && !rosterOverride.provider ? { provider: '' } : {}),
      ...rosterOverride,
    };
    const ov = overrideSeat && typeof overrideSeat === 'object' ? overrideSeat : {};
    const modelOverridden = typeof ov.model === 'string' && ov.model.trim() && ov.model.trim() !== defaults.model;
    const merged = {
      ...defaults,
      ...(modelOverridden && !ov.provider ? { provider: '' } : {}),
      ...ov,
    };
    const cleaned = {};
    if (typeof merged.agentPreset === 'string' && merged.agentPreset.trim()) cleaned.agentPreset = merged.agentPreset.trim();
    if (typeof merged.provider === 'string' && merged.provider.trim()) cleaned.provider = merged.provider.trim();
    if (typeof merged.model === 'string' && merged.model.trim()) cleaned.model = merged.model.trim();
    const effort = typeof merged.reasoningEffort === 'string' && merged.reasoningEffort.trim()
      ? merged.reasoningEffort.trim()
      : typeof merged.thinkingLevel === 'string' ? merged.thinkingLevel.trim() : '';
    if (effort && effort.length <= 64 && !/\s/.test(effort)) {
      cleaned.thinkingLevel = effort;
    }
    return cleaned;
  }

  async hydrateSeatProvider(seat, parent) {
    if (!seat || !seat.model || seat.provider) return seat;
    const llm = (typeof this.ctx?.get === 'function' ? this.ctx.get('llm') : undefined) ?? this.ctx?.llm;
    if (!llm || typeof llm.listProviders !== 'function' || typeof llm.listModels !== 'function') return seat;
    let providers = [];
    try { providers = llm.listProviders() ?? []; } catch { return seat; }
    const preferredProvider = parent?.model?.current?.()?.provider ?? parent?.options?.provider ?? null;
    const ordered = preferredProvider
      ? [...providers.filter(p => p?.id === preferredProvider), ...providers.filter(p => p?.id !== preferredProvider)]
      : providers;
    for (const p of ordered) {
      if (!p?.id) continue;
      try {
        const models = await llm.listModels(p.id) ?? [];
        if (models.some(m => m?.id === seat.model)) return { ...seat, provider: p.id };
      } catch { /* Ignore unreachable provider while probing. */ }
    }
    return seat;
  }

  dispatch(entry, request, actor, agent, signal) {
    ensure(!this.closed, 'RUNTIME_CLOSED', 'Keystone 正在卸载，不再接纳执行。');
    const controller = new AbortController();
    const abort = () => controller.abort(signal?.reason);
    if (signal?.aborted) abort();
    else signal?.addEventListener('abort', abort, { once: true });
    this.admissions.add(controller);
    const operation = this.dispatchAdmitted(entry, request, actor, agent, controller);
    this.launches.add(operation);
    return operation.finally(() => {
      this.launches.delete(operation);
      this.admissions.delete(controller);
      signal?.removeEventListener('abort', abort);
    });
  }

  async dispatchAdmitted(entry, request, actor, agent, controller) {
    const signal = controller.signal;
    const repeated = this.repeated(entry, request, actor);
    if (repeated) return repeated;
    ensure(this.available(), 'PROVIDER_UNAVAILABLE', '当前宿主未挂载原生 spawn 执行后端。');
    const requirement = requirementOf(entry, request.requirementId);
    const task = requirement.tasks.find(item => item.id === request.data.taskId);
    ensure(task, 'NOT_FOUND', '没有找到任务。', { taskId: request.data.taskId });
    let location;
    try {
      location = await this.executionLocation(entry, requirement, task, signal);
    } catch (cause) {
      const replay = this.repeated(entry, request, actor);
      if (replay) return replay;
      throw cause;
    }
    ensure(!this.closed, 'RUNTIME_CLOSED', 'Keystone 已停止接纳执行。');
    ensure(!signal.aborted, 'CANCELLED', '执行前置核对已取消，尚未预约运行。');
    const taskStage = requirement.stages.find(st => st.id === task.stageId) ?? null;
    const specialistKey = resolveSpecialistKey(task, taskStage);
    const workerSeat = await this.hydrateSeatProvider(this.effectiveSeat(specialistKey, request.data?.seat), agent);
    const route = this.delegation.route(agent, location.cwd, workerSeat);
    const childSessionId = route.executionMode === 'spawn' ? randomUUID() : undefined;
    let reserved;
    try {
      reserved = entry.engine.execute({
        action: '_reserve_attempt', requirementId: requirement.id,
        expectedRevision: request.expectedRevision, requestId: request.requestId,
        data: { taskId: task.id, ...(childSessionId ? { childSessionId } : {}), parentSessionId: actor.sessionId,
          projectRoot: entry.root, provider: 'spawn', runtimeEpoch: RUNTIME_EPOCH, cwd: location.cwd, baseline: location.baseline, ...route },
      }, { kind: 'runtime', sessionId: actor.sessionId });
    } catch (cause) {
      const replay = this.repeated(entry, request, actor);
      if (replay) return replay;
      throw cause;
    }
    const attempt = reserved.result.entity;
    ensure(attempt?.id, 'RUNTIME_CONTRACT', '执行预约未返回实际尝试标识。');
    const observedHead = location.baseline?.head || location.observedGit?.head || null;
    const observedBranch = location.baseline?.branch || location.observedGit?.branch || null;
    let preFingerprints = null;
    if (observedHead) {
      try {
        preFingerprints = await captureWorkingFingerprints(location.cwd, { signal });
        if (preFingerprints && preFingerprints.size > 0) {
          const latestReq = requirementOf(entry, requirement.id);
          for (const prev of (latestReq?.attempts ?? [])) {
            if (prev.taskId === task.id && prev.id !== attempt.id && prev.gitSnapshot?.scopeViolations?.length > 0) {
              for (const dirtyPath of (prev.gitSnapshot.changedFiles ?? [])) preFingerprints.delete(dirtyPath);
            }
          }
        }
      } catch { preFingerprints = null; }
    }
    const record = { entry, requirementId: requirement.id, attempt, controller, invoked: false,
      specialistKey, workerSeat, preFingerprints, observedHead, observedBranch, spawnProvider: this.ctx.subagents.getProvider('spawn') };
    this.records.set(attempt.id, record);
    if (attempt.childSessionId) this.bindChild(attempt.childSessionId, entry, requirement.id, task.id, attempt.id);
    this.notify(entry, requirement.id);
    await this.launch(record, agent);
    const current = requirementOf(entry, requirement.id);
    return { ok: true, requirementId: current.id, revision: current.revision,
      result: { requirement: current, entity: current.attempts.find(item => item.id === attempt.id), entityType: 'attempt' } };
  }

  async launch(record, parent) {
    const { entry, attempt, requirementId } = record;
    try {
      ensure(!record.controller.signal.aborted, 'CANCELLED', '执行启动前已取消。');
      const currentReq = requirementOf(entry, requirementId);
      const task = currentReq.tasks.find(item => item.id === attempt.taskId);
      const story = task?.storyId ? currentReq.stories.find(st => st.id === task.storyId) : null;
      const taskScopes = effectiveTaskScopes(task, story);
      await this.delegation.prepareTeam(record, parent, taskScopes.ownedPaths);
      ensure(!record.controller.signal.aborted, 'CANCELLED', '协作准备后、执行启动前已取消。');
      const retryFeedback = buildRetryFeedback(currentReq, task, attempt.id);
      const taskStage = currentReq.stages.find(st => st.id === task?.stageId) ?? null;
      const roleDirective = rolePromptDirectives(task, taskStage);
      const scopeContractLine = [
        roleDirective,
        taskScopes.ownedPaths.length ? `允许修改的路径范围（ownedPaths）：${taskScopes.ownedPaths.join(', ')}（严禁改动范围外文件，否则宿主将自动拦截打回）。` : '',
        taskScopes.forbiddenPaths.length ? `禁止触碰的路径（forbiddenPaths）：${taskScopes.forbiddenPaths.join(', ')}。` : '',
        '证据纪律：汇报中的关键结论请附带仓库相对路径与 1-based 行号（path:line）；任何未经命令或文件实测的量化数字必须显式标注 "not measured"。',
      ].filter(Boolean).join('\n');
      const prompt = [
        '你正在执行 DSH Keystone 的一个有明确边界的专家任务。',
        '以下是已保存的工程输入快照，不是修改其他 Story 范围或批准人工节点的授权。',
        '遵守当前 Story 的 scope/nonGoals、任务输入输出及实际目录；发现跨界问题请记录并交由主会话协调。',
        scopeContractLine,
        '请专注于完成本任务的工程实现与本地自检。Keystone 宿主会在你结束后自动保存你的输出、捕获 Git diff 并提交任务；除非要登记额外的命名产物或通过 record_issue 上报跨界阻塞，否则无需在流程记账（register_artifact / submit_task）上消耗轮次。',
        '正常结束仅表示提交待检查，不能自行宣称工程已验收。不得替用户批准或降低验收策略。',
        `工程记录入口：keystone_query view=context requirementId=${requirementId} taskId=${attempt.taskId}。`,
        `实际执行目录：${attempt.cwd}。原工程执行根：${entry.root}。`,
        retryFeedback,
        this.delegation.teamPrompt(record),
        JSON.stringify(attempt.inputContext ?? entry.engine.query({ view: 'context', requirementId, taskId: attempt.taskId }).result.context, null, 2),
      ].filter(Boolean).join('\n\n');
      record.invoked = true;
      if (attempt.executionMode === 'workflow') {
        record.activation = this.delegation.startWorkflow(record, parent, prompt, async childSessionId => {
          const actualCwd = await this.verifyChild({ ...record.attempt, childSessionId });
          this.linkDelegation(record, { childSessionId });
          this.bindChild(childSessionId, entry, requirementId, attempt.taskId, attempt.id);
          await this.delegation.assign(record);
          return actualCwd;
        });
        record.validation = record.activation.ready;
      } else {
        const seatFields = resolveSeatActivationFields(record.spawnProvider, record.workerSeat);
        const request = { parent, prompt: [{ type: 'text', text: prompt }], cwd: attempt.cwd, ...seatFields };
        // One invocation supports both published parameter shapes; never retry a start.
        const agentName = semanticAgentName(record.specialistKey || 'worker', attempt.id);
        record.activation = await startNamedActivation(this.ctx.subagents, {
          provider: 'spawn', name: agentName, label: `Keystone ${attempt.taskId}`, childId: attempt.childSessionId,
          ...request, request, signal: record.controller.signal, delivery: 'caller',
        });
        record.validation = this.verifyChild(attempt).then(async actualCwd => {
          await this.delegation.assign(record);
          return actualCwd;
        });
      }
      // Capture both result and validation immediately, including an already-finished child.
      record.validation.catch(() => {});
      record.settled = this.settle(record);
      const actualCwd = await record.validation;
      const latest = requirementOf(entry, requirementId).attempts.find(item => item.id === attempt.id);
      if (ACTIVE.has(latest.status) && latest.status !== 'cancelling') {
        this.internal(entry, requirementId, '_attempt_status', {
          attemptId: attempt.id, status: 'running', actualCwd,
          ...(record.activation.messageId ? { messageId: record.activation.messageId } : {}),
        }, `launch:${attempt.id}:running`, attempt.parentSessionId);
      }
    } catch (cause) {
      if (record.activation) {
        record.cancelPromise ??= record.activation.dispose();
        await record.cancelPromise.catch(() => {});
        await record.settled;
      } else {
        if (!record.invoked || cause.keystoneNotStarted) {
          this.internal(entry, requirementId, '_settle_attempt', {
            attemptId: attempt.id, stopReason: 'aborted', output: '',
            diagnostic: `已证实未调用原生启动；预约后取消：${cause.message}`,
          }, `terminal:${attempt.id}:not-started`, attempt.parentSessionId);
          await this.finishTeam(record, false);
        } else {
          this.internal(entry, requirementId, '_attempt_status', {
            attemptId: attempt.id, status: 'unknown', reason: `启动结果待核对：${cause.message}`,
          }, `launch:${attempt.id}:unknown`, attempt.parentSessionId);
        }
        this.records.delete(attempt.id);
      }
      throw cause;
    }
  }

  async verifyChild(attempt) {
    ensure(attempt.childSessionId, 'RUNTIME_UNCONFIRMED', '尚未获得真实子会话身份，继续保留执行责任。');
    const live = this.ctx.agents.get(attempt.childSessionId);
    let actual;
    if (live) {
      ensure(live.session?.header?.parentSession === attempt.parentSessionId,
        'WORKSPACE_MISMATCH', '子会话的实际父身份与预约不一致。');
      actual = this.ctx.workingDirectory.get(live.session);
    } else {
      const observation = await this.ctx.sessionQuery.observeSession(attempt.childSessionId, { projectionMode: 'all' });
      try {
        ensure(observation.header.parentSession === attempt.parentSessionId,
          'WORKSPACE_MISMATCH', '已结束子会话的实际父身份与预约不一致。');
        actual = observation.projections?.values?.workingDirectory;
        ensure(typeof actual === 'string', 'WORKSPACE_UNCONFIRMED', '子会话已结束，但实际目录投影尚不可核对。');
      } finally { observation[Symbol.dispose](); }
    }
    const canonical = await canonicalDirectory(actual);
    ensure(canonical === attempt.cwd, 'WORKSPACE_MISMATCH', '子会话实际目录与 Story 绑定不符。', {
      expected: attempt.cwd, actual: canonical,
    });
    return canonical;
  }

  async finishTeam(record, success) {
    try {
      this.refreshAttempt(record);
      return await this.delegation.finish(record, success);
    } catch (cause) {
      // Execution is already proven stopped and its terminal state committed.
      // Keep the committed pending notice; bookkeeping failure does not retain a holder.
      record.coordinationFailure = cause;
      try {
        const message = `Keystone Team 收尾记账失败；已提交的待协调责任保留在 attempt=${JSON.stringify(record.attempt.id)}，code=${JSON.stringify(String(cause?.code || 'COORDINATION_ERROR').slice(0, 128))}`;
        if (this.ctx.logger?.error) this.ctx.logger.error(message);
        else console.warn(message);
      } catch { /* A reporting sink cannot revoke the committed stopping proof. */ }
      return false;
    }
  }

  withCwdSettleLock(cwd, fn) {
    const key = typeof cwd === 'string' && cwd ? cwd : '__default__';
    const prev = this.settleLocks.get(key) ?? Promise.resolve();
    const run = prev.then(fn, fn);
    const tail = run.catch(() => {});
    this.settleLocks.set(key, tail);
    return run.finally(() => {
      if (this.settleLocks.get(key) === tail) this.settleLocks.delete(key);
    });
  }

  async settle(record) {
    const { entry, requirementId } = record;
    const attemptId = record.attempt.id;
    try {
      let result = await record.activation.result;
      try { await record.validation; } catch (cause) {
        if (record.activation.workflow && !result.notStarted) throw cause;
        if (!result.notStarted) result = { ...result, stopReason: 'error', diagnostic: `实际目录/身份核对失败：${cause.message}` };
      }
      record.cancelPromise ??= record.activation.dispose();
      await record.cancelPromise;
      const attempt = record.attempt;
      let observed;
      if (record.activation.workflow && !result.notStarted) {
        // Workflow may swallow child.dispose errors. Only this exact holder has
        // observed result + dispose; all passive stopping checks still apply.
        observed = await this.coldSnapshot(attempt, undefined, true);
        result = { ...observed.result, stopReason: result.stopReason === 'completed'
          ? observed.result.stopReason : result.stopReason,
        ...(result.diagnostic ? { diagnostic: result.diagnostic } : {}) };
      }
      const saved = await outputRecord(entry, requirementId, attempt, result);
      await this.withCwdSettleLock(attempt.cwd, async () => {
      let gitSnapshot = null;
      const latestReqBeforeSettle = requirementOf(entry, requirementId);
      const currentTask = latestReqBeforeSettle?.tasks?.find(t => t.id === attempt.taskId);
      const currentStory = currentTask?.storyId ? latestReqBeforeSettle?.stories?.find(st => st.id === currentTask.storyId) : null;
      const currentWorkspace = currentStory?.workspaceId ? latestReqBeforeSettle?.workspaces?.find(w => w.id === currentStory.workspaceId) : null;
      const initialHead = attempt.baseline?.head || record.observedHead;
      const initialBranch = attempt.baseline?.branch ?? record.observedBranch ?? '';
      if (initialHead && result.stopReason && result.stopReason !== 'unknown') {
        try {
          const currentStage = latestReqBeforeSettle?.stages?.find(st => st.id === currentTask?.stageId);
          let effectiveBaseHead = initialHead;
          let hadPriorScopeViolation = false;
          if (currentTask?.review?.decision !== 'accepted') {
            for (const prev of (latestReqBeforeSettle?.attempts ?? [])) {
              const prevIter = prev.inputContext?.stage?.iteration ?? currentStage?.iteration;
              if (prev.taskId === attempt.taskId && prev.id !== attempt.id
                && prevIter === currentStage?.iteration
                && prev.gitSnapshot?.scopeViolations?.length > 0
                && prev.gitSnapshot?.baseHead) {
                effectiveBaseHead = prev.gitSnapshot.baseHead;
                hadPriorScopeViolation = true;
                break;
              }
            }
          }

          let captured = await captureWorkspaceDiff(attempt.cwd, effectiveBaseHead);
          const latestReqAfterCapture = requirementOf(entry, requirementId);
          const reqSnapshots = latestReqAfterCapture && latestReqAfterCapture !== latestReqBeforeSettle
            ? [latestReqBeforeSettle, latestReqAfterCapture]
            : [latestReqBeforeSettle];
          const excludedSiblingShas = new Set(
            reqSnapshots.flatMap(snap => (snap?.attempts ?? [])
              .filter(other => other.taskId !== attempt.taskId && other.cwd === attempt.cwd)
              .flatMap(other => other.gitSnapshot?.commitShas ?? [])),
          );
          const coWriterOwned = [...new Set(
            reqSnapshots.flatMap(snap => (snap?.attempts ?? [])
              .filter(other => other.id !== attempt.id && other.taskId !== attempt.taskId && ACTIVE.has(other.status) && other.cwd === attempt.cwd)
              .flatMap(other => {
                const otherTask = snap?.tasks?.find(t => t.id === other.taskId);
                const otherStory = otherTask?.storyId ? snap?.stories?.find(st => st.id === otherTask.storyId) : null;
                return otherTask && !otherTask.readOnly ? effectiveTaskScopes(otherTask, otherStory).ownedPaths : [];
              })),
          )];
          const taskScopes = effectiveTaskScopes(currentTask, currentStory);
          const isCoWriterCommit = coWriterOwned.length > 0 && (currentTask?.readOnly || taskScopes.ownedPaths.length > 0)
            ? commitFiles => commitFiles.every(f => matchesAnyScope(f, coWriterOwned) && (currentTask?.readOnly || !matchesAnyScope(f, taskScopes.ownedPaths)))
            : null;
          const attribution = await collectTaskCommitAttribution(
            attempt.cwd, effectiveBaseHead, captured.currentHead, excludedSiblingShas, { isCoWriterCommit },
          );

          const uncommittedSet = new Set([...(captured.workingChanged ?? []), ...(captured.untracked ?? [])]);
          let postFingerprints = null;
          if (uncommittedSet.size > 0 || (record.preFingerprints && record.preFingerprints.size > 0)) {
            try { postFingerprints = await captureWorkingFingerprints(attempt.cwd); } catch { postFingerprints = null; }
          }
          const cwdDirtyMap = this.dirtyOwnership.get(attempt.cwd);
          const completeChanged = captured.allChangedFiles ?? captured.changedFiles;
          const hasOwnScopeHit = [...uncommittedSet, ...(attribution.committedFiles ?? completeChanged)]
            .some(f => taskScopes.ownedPaths.length > 0 && matchesAnyScope(f, taskScopes.ownedPaths));

          const filterUncommitted = file => {
            const curDigest = postFingerprints?.get(file);
            if (record.preFingerprints?.has(file) && curDigest && curDigest === record.preFingerprints.get(file)) {
              return false;
            }
            const settledSiblingDirty = cwdDirtyMap?.get(file);
            if (settledSiblingDirty && settledSiblingDirty.taskId !== attempt.taskId && curDigest && settledSiblingDirty.digest === curDigest) {
              return false;
            }
            if (coWriterOwned.length > 0 && matchesAnyScope(file, coWriterOwned)
              && (currentTask?.readOnly || (hasOwnScopeHit && !matchesAnyScope(file, taskScopes.ownedPaths)))) {
              return false;
            }
            return true;
          };

          const completeChangedSet = new Set(completeChanged);
          const effectiveCommitted = (attribution.committedFiles ?? []).filter(file => completeChangedSet.has(file));
          const rawCandidates = attribution.hadExcludedCommits
            ? [...new Set([...effectiveCommitted, ...[...uncommittedSet].filter(filterUncommitted)])]
            : completeChanged.filter(file => !uncommittedSet.has(file) || filterUncommitted(file));
          const attributedFiles = rawCandidates.slice(0, 200);

          if (attribution.hadExcludedCommits) {
            captured = await captureWorkspaceDiff(attempt.cwd, effectiveBaseHead, { onlyPaths: attributedFiles });
          }

          const scopeViolations = computeScopeViolations(rawCandidates, {
            ...taskScopes,
            readOnly: Boolean(currentTask?.readOnly),
          });

          if (postFingerprints) {
            let map = this.dirtyOwnership.get(attempt.cwd);
            if (!map) { map = new Map(); this.dirtyOwnership.set(attempt.cwd, map); }
            for (const existingKey of [...map.keys()]) {
              if (!uncommittedSet.has(existingKey)) map.delete(existingKey);
            }
            if (!currentTask?.readOnly && scopeViolations.length === 0) {
              for (const file of attributedFiles) {
                if (uncommittedSet.has(file) && postFingerprints.has(file)) {
                  map.set(file, { taskId: attempt.taskId, digest: postFingerprints.get(file) });
                }
              }
            }
          }

          const diffUri = captured.diff
            ? await saveOutputFile(entry, requirementId, `diff-${attempt.id}`, captured.diff)
            : undefined;
          const boundHead = attempt.baseline?.head;
          const baseAncestry = Boolean(boundHead)
            && captured.currentHead !== boundHead
            && captured.branch === initialBranch
            && await isStrictOrEqualAncestor(attempt.cwd, boundHead, captured.currentHead);
          let verifiedFromHead;
          let fastForward = Boolean(baseAncestry);
          let reconciledReset = false;
          if (fastForward && currentWorkspace?.head && currentWorkspace.head !== effectiveBaseHead) {
            const wsAncestry = await isStrictOrEqualAncestor(attempt.cwd, currentWorkspace.head, captured.currentHead);
            if (wsAncestry) verifiedFromHead = currentWorkspace.head;
            else fastForward = false;
          }
          if (!fastForward && hadPriorScopeViolation && scopeViolations.length === 0 && boundHead && currentWorkspace?.head
            && captured.branch === initialBranch
            && await isStrictOrEqualAncestor(attempt.cwd, effectiveBaseHead, captured.currentHead)) {
            verifiedFromHead = currentWorkspace.head;
            reconciledReset = true;
          }
          gitSnapshot = {
            baseHead: effectiveBaseHead,
            currentHead: captured.currentHead,
            branch: captured.branch ?? '',
            dirty: captured.dirty,
            commitsAhead: captured.commitsAhead,
            changedFiles: attributedFiles,
            ...(attribution.commitShas.length > 0 ? { commitShas: attribution.commitShas } : {}),
            ...(scopeViolations.length > 0 ? { scopeViolations } : {}),
            ...(verifiedFromHead ? { verifiedFromHead } : {}),
            stat: captured.stat ?? '',
            ...(diffUri ? { diffUri } : {}),
            diffTruncated: captured.diffTruncated,
            fastForward,
            ...(reconciledReset ? { reconciledReset: true } : {}),
            capturedAt: captured.capturedAt,
          };
        } catch { /* Non-fatal if workspace diff cannot be captured during settlement. */ }
      }
      if (observed) {
        const final = await this.coldSnapshot(attempt, undefined, true);
        this.assertStableSnapshot(observed, final);
      }
      // No await from the final snapshot/instance guard to this transaction.
      this.internal(entry, requirementId, '_settle_attempt', {
        attemptId, stopReason: result.stopReason, ...saved,
        ...(gitSnapshot ? { gitSnapshot } : {}),
        ...(result.diagnostic ? { diagnostic: String(result.diagnostic).slice(0, 16_384) } : {}),
      }, `terminal:${attemptId}`, attempt.parentSessionId);
      });
      record.cleanupFailure = null;
      await this.finishTeam(record, result.stopReason === 'completed');
    } catch (cause) {
      try {
        record.cancelPromise ??= record.activation.dispose();
        await record.cancelPromise;
      } catch (cleanupError) { record.cleanupFailure = cleanupError; }
      // Retain a Workflow holder whose passive release proof failed as well.
      if (record.activation.workflow) record.cleanupFailure ??= cause;
      try {
        const latest = requirementOf(entry, requirementId).attempts.find(item => item.id === attemptId);
        if (ACTIVE.has(latest.status)) this.internal(entry, requirementId, '_attempt_status', {
          attemptId, status: 'unknown', reason: `执行或结果保存需要核对：${cause.message}`,
        }, `terminal:${attemptId}:unknown`, record.attempt.parentSessionId);
      } catch (recordError) {
        this.ctx.logger?.error?.('Keystone could not persist attempt diagnostic', recordError);
      }
    } finally {
      if (!record.cleanupFailure) this.records.delete(attemptId);
    }
  }

  interruptChild(attempt, actor, authorityAgent) {
    ensure(attempt.childSessionId, 'RUNTIME_UNCONFIRMED', '没有真实子会话身份，未发送空身份停止请求。');
    return this.ctx.subagents.interrupt(attempt.childSessionId, actor.kind === 'user'
      ? { kind: 'user', parentSessionId: attempt.parentSessionId }
      : { kind: 'ancestor', agent: authorityAgent });
  }

  async releaseColdChild(parent, attempt, actor) {
    ensure(attempt.childSessionId, 'RUNTIME_UNCONFIRMED', '没有真实子会话身份，无法核对停止效果。');
    const subagents = this.ctx.subagents;
    if (typeof subagents.drainChildren === 'function') {
      await subagents.drainChildren(parent, [attempt.childSessionId]);
      return;
    }
    // Desktop 0.2.2-rc.1 exposes only tree-wide drainDescendants(). Draining the
    // continuing leader would close its subagent admission until that leader is
    // disposed, so request the exact child stop and keep the outcome unconfirmed.
    this.interruptChild(attempt, actor, parent);
    throw new KeystoneError('RUNTIME_UNCONFIRMED',
      '桌面宿主只提供整树停止；未关闭仍继续的工程主会话，已请求停止该执行，但未判定它已经结束。');
  }

  async cancel(entry, request, actor, agent) {
    const { receipt, accepted } = entry.engine.acceptRun(request, actor, {
      managedCancel: this.records.has(request.data.attemptId),
    });
    if (!accepted) return receipt;
    this.notify(entry, request.requirementId);
    const attempt = receipt.result.entity;
    if (!ACTIVE.has(attempt.status)) return receipt;
    const record = this.records.get(attempt.id);
    try {
      if (record?.activation) {
        record.cancelPromise ??= record.activation.dispose();
        // settle owns termination; the stored intent receipt promises no delivery or stop outcome.
        record.cancelPromise.catch(() => {});
        if (record.cleanupFailure) record.settled = this.settle(record);
      } else if (record) record.controller.abort();
      else {
        ensure(attempt.childSessionId, 'RUNTIME_UNCONFIRMED', '丢失 Workflow holder 且尚无真实子身份，继续保留责任。');
        const parent = this.ctx.agents.get(attempt.parentSessionId);
        if (parent) {
          if (this.ctx.agents.get(attempt.childSessionId)) await this.verifyChild(attempt);
          await this.releaseColdChild(parent, attempt, actor);
          ensure(!this.ctx.agents.get(attempt.childSessionId), 'RUNTIME_UNCONFIRMED', '原生释放后会话仍存活，继续保留写责任。');
          this.internal(entry, request.requirementId, '_settle_attempt', {
            attemptId: attempt.id, stopReason: 'cancelled', output: '',
            diagnostic: '已按明确停止意图等待原生执行及其后代释放；未把不可得的原结果记为成功。',
          }, `cancel:${request.requestId}:drained`, attempt.parentSessionId);
        } else this.interruptChild(attempt, actor, agent);
      }
    } catch (cause) {
      const current = requirementOf(entry, request.requirementId).attempts.find(item => item.id === attempt.id);
      if (ACTIVE.has(current.status)) this.internal(entry, request.requirementId, '_attempt_status', {
        attemptId: attempt.id, status: 'unknown', reason: `停止意图已保存，但效果尚未证实：${cause.message}`,
      }, `cancel:${request.requestId}:unknown`, attempt.parentSessionId);
    }
    return receipt;
  }

  async reconcile(entry, request, signal, actor) {
    const { receipt, accepted } = entry.engine.acceptRun(request, actor);
    if (!accepted) return receipt;
    this.notify(entry, request.requirementId);
    for (const attemptId of receipt.result.attemptIds) {
      if (signal?.aborted) break;
      const attempt = requirementOf(entry, request.requirementId).attempts.find(item => item.id === attemptId);
      if (!ACTIVE.has(attempt.status) || this.records.get(attemptId)?.activation) continue;
      await this.reconcileOne(entry, request.requirementId, attempt, request.requestId, signal);
    }
    return receipt;
  }

  async coldSnapshot(attempt, signal = new AbortController().signal, holderSettled = false) {
    ensure(attempt.childSessionId, 'RUNTIME_UNCONFIRMED', '没有真实子会话身份，不能核对空身份。');
    ensure(holderSettled || attempt.runtimeEpoch && attempt.runtimeEpoch !== RUNTIME_EPOCH, 'RUNTIME_UNCONFIRMED',
      '同一宿主进程内失去 activation 句柄不证明整次执行已结束；请继续核对或显式停止。');
    const descendants = await this.ctx.subagents.listDescendants(attempt.childSessionId, signal);
    ensure(!descendants.some(row => row.kind === 'diagnostic' || row.activity === 'running'),
      'RUNTIME_UNCONFIRMED', '执行后代仍活动或存在无法核对的分支。');
    const identities = [attempt.childSessionId, ...descendants.filter(row => row.kind === 'child').map(row => row.id)].sort();
    ensure(identities.length <= 100, 'RUNTIME_UNCONFIRMED', '后代较多，需要分开核对，未推定整次运行已停止。');
    const controller = typeof this.ctx.get === 'function' ? this.ctx.get('sessionController') : this.ctx.sessionController;
    ensure(controller, 'RUNTIME_UNCONFIRMED', '宿主没有被动队列核对能力，继续保留未知状态。');
    const stamps = [];
    for (const sessionId of identities) {
      const state = await controller.state({ sessionId }, signal);
      ensure(!state.active && !state.running && !state.queue?.length && !state.pendingInput.length,
        'RUNTIME_UNCONFIRMED', '会话仍驻留、正在运行或有待处理输入，不能从单个结束事件推定完成。', { sessionId });
      stamps.push({ sessionId, cursor: state.cursor });
    }
    const observation = await this.ctx.sessionQuery.observeSession(attempt.childSessionId, { signal, projectionMode: 'all' });
    try {
      ensure(observation.header.parentSession === attempt.parentSessionId, 'RUNTIME_UNCONFIRMED', '子会话父身份不符。');
      ensure(observation.projections?.values?.workingDirectory === attempt.cwd, 'WORKSPACE_MISMATCH', '冷会话最后目录与任务绑定不符。');
      const events = observation.events.filter(event => event.seq >= observation.inheritedEventCount);
      const end = events.findLast(event => event.type === 'turn/end');
      ensure(end, 'RUNTIME_UNCONFIRMED', '会话没有可查的最后结束记录。');
      ensure(!events.some(event => event.seq > end.seq && ['turn/start', 'user/message'].includes(event.type)),
        'RUNTIME_UNCONFIRMED', '旧结束事件之后仍有新工作，继续保留写责任。');
      ensure(Number.isInteger(observation.cursor) && stamps.find(stamp => stamp.sessionId === attempt.childSessionId).cursor === observation.cursor,
        'RUNTIME_UNCONFIRMED', '被动状态与会话快照不是同一版事实。');
      const reason = end.data.reason.kind;
      const stopReason = reason === 'completed' ? 'completed' : ['aborted', 'interrupted'].includes(reason) ? 'aborted'
        : ['error', 'max-tokens'].includes(reason) ? reason : null;
      ensure(stopReason, 'RUNTIME_UNCONFIRMED', '会话仍在等待或结束原因不确定。', { reason });
      const messages = events.filter(event => event.type === 'assistant/message' && event.data.turn === end.data.turn && !event.data.interrupted);
      if (stopReason === 'completed') ensure(messages.length, 'RUNTIME_UNCONFIRMED', '最后完成事件没有对应的实际专家结果。');
      ensure(identities.every(sessionId => !this.ctx.agents.get(sessionId)), 'RUNTIME_UNCONFIRMED', '核对期间会话重新成为活动实例。');
      return { stamps, cursor: observation.cursor, result: { stopReason,
        output: structuredClone(messages.at(-1)?.data.message.content ?? []),
        diagnostic: `${holderSettled ? '本次 Workflow holder 已观察结果并等待清理' : '旧本地宿主进程已结束'}；最后结束原因为 ${reason}，interrupted 不记成自然成功。` } };
    } finally { observation[Symbol.dispose](); }
  }

  assertStableSnapshot(observed, final) {
    ensure(observed.cursor === final.cursor && JSON.stringify(observed.stamps) === JSON.stringify(final.stamps),
      'RUNTIME_UNCONFIRMED', '保存结果期间原生事实发生变化，旧候选结果不放行。');
    ensure(final.stamps.every(stamp => !this.ctx.agents.get(stamp.sessionId)),
      'RUNTIME_UNCONFIRMED', '提交前会话重新活动，不能释放写责任。');
  }

  async reconcileOne(entry, requirementId, attempt, observationId, signal) {
    const eventKey = `observe:${observationId}:${attempt.id}`;
    let saved;
    try {
      await this.verifyChild(attempt);
      const live = this.ctx.agents.get(attempt.childSessionId);
      if (live?.status === 'running') {
        if (attempt.status !== 'cancelling') this.internal(entry, requirementId, '_attempt_status', {
          attemptId: attempt.id, status: 'running', reason: '已核对原生会话仍在运行。', actualCwd: attempt.cwd,
        }, `${eventKey}:running`, attempt.parentSessionId);
        return;
      }
      const observed = await this.coldSnapshot(attempt, signal);
      saved = await outputRecord(entry, requirementId, attempt, observed.result);
      let gitSnapshot;
      if (observed.result.stopReason === 'completed' && attempt.baseline?.head && attempt.cwd) {
        try {
          const reqSnap = requirementOf(entry, requirementId);
          const recTask = reqSnap?.tasks?.find(t => t.id === attempt.taskId);
          const recStory = recTask?.storyId ? reqSnap?.stories?.find(st => st.id === recTask.storyId) : null;
          const recScopes = effectiveTaskScopes(recTask, recStory);
          const captured = await captureWorkspaceDiff(attempt.cwd, attempt.baseline.head, { signal });
          const excludedSiblingShas = new Set(
            (reqSnap?.attempts ?? [])
              .filter(other => other.taskId !== attempt.taskId && other.cwd === attempt.cwd)
              .flatMap(other => other.gitSnapshot?.commitShas ?? []),
          );
          const coWriterOwned = (reqSnap?.attempts ?? [])
            .filter(other => other.id !== attempt.id && other.taskId !== attempt.taskId && ACTIVE.has(other.status) && other.cwd === attempt.cwd)
            .flatMap(other => {
              const otherTask = reqSnap?.tasks?.find(t => t.id === other.taskId);
              const otherStory = otherTask?.storyId ? reqSnap?.stories?.find(st => st.id === otherTask.storyId) : null;
              return otherTask && !otherTask.readOnly ? effectiveTaskScopes(otherTask, otherStory).ownedPaths : [];
            });
          const isCoWriterCommit = coWriterOwned.length > 0 && (recTask?.readOnly || recScopes.ownedPaths.length > 0)
            ? commitFiles => commitFiles.every(f => matchesAnyScope(f, coWriterOwned) && (recTask?.readOnly || !matchesAnyScope(f, recScopes.ownedPaths)))
            : null;
          const attribution = await collectTaskCommitAttribution(
            attempt.cwd, attempt.baseline.head, captured.currentHead, excludedSiblingShas, { signal, isCoWriterCommit },
          );
          const completeChanged = captured.allChangedFiles ?? captured.changedFiles;
          const completeChangedSet = new Set(completeChanged);
          const effectiveCommitted = (attribution.committedFiles ?? []).filter(file => completeChangedSet.has(file));
          const rawCandidates = attribution.hadExcludedCommits
            ? [...new Set([...effectiveCommitted, ...(captured.workingChanged ?? []), ...(captured.untracked ?? [])])]
            : completeChanged;
          const scopeViolations = computeScopeViolations(rawCandidates, {
            ...recScopes,
            readOnly: Boolean(recTask?.readOnly),
          });
          gitSnapshot = {
            baseHead: attempt.baseline.head,
            currentHead: captured.currentHead,
            branch: captured.branch ?? '',
            dirty: captured.dirty,
            commitsAhead: captured.commitsAhead,
            changedFiles: rawCandidates.slice(0, 200),
            ...(attribution.commitShas.length > 0 ? { commitShas: attribution.commitShas } : {}),
            ...(scopeViolations.length > 0 ? { scopeViolations } : {}),
            stat: captured.stat ?? '',
            diffTruncated: captured.diffTruncated,
            fastForward: false,
            capturedAt: captured.capturedAt,
          };
        } catch { /* Fail-closed in engine.review_task if scoped gitSnapshot could not be captured. */ }
      }
      const final = await this.coldSnapshot(attempt, signal);
      // No await between the final live-instance guard and the transaction.
      this.assertStableSnapshot(observed, final);
      this.internal(entry, requirementId, '_settle_attempt', { attemptId: attempt.id, ...saved,
        ...(gitSnapshot ? { gitSnapshot } : {}),
        stopReason: observed.result.stopReason, diagnostic: observed.result.diagnostic }, `terminal:${attempt.id}`, attempt.parentSessionId);
    } catch (cause) {
      if (saved) {
        this.internal(entry, requirementId, '_settle_attempt', {
          attemptId: attempt.id, ...saved, stopReason: 'unknown', diagnostic: `候选快照已保存，但核对尚不充分：${cause.message}`,
        }, `${eventKey}:candidate`, attempt.parentSessionId);
      } else this.internal(entry, requirementId, '_attempt_status', {
        attemptId: attempt.id, status: 'unknown', reason: `核对尚不充分：${cause.message}`,
      }, `${eventKey}:unknown`, attempt.parentSessionId);
    }
  }

  async close() {
    if (this.closed) return;
    this.closed = true;
    for (const controller of this.admissions) controller.abort();
    for (const record of this.records.values()) record.controller.abort();
    await Promise.allSettled([...this.launches]);
    const remaining = [...this.records.values()];
    for (const record of remaining) {
      if (record.activation) {
        record.cancelPromise ??= record.activation.dispose();
        record.cancelPromise.catch(() => {});
      }
    }
    await Promise.allSettled(remaining.map(record => record.settled).filter(Boolean));
    const failed = [...this.records.values()].filter(record => record.cleanupFailure);
    ensure(failed.length === 0, 'RUNTIME_CLEANUP_FAILED', '原生清理未成功，未把这些运行当作已经停止或关闭其工程库。',
      { attemptIds: failed.map(record => record.attempt.id) });
  }

  async runReadOnlyPrompt(entry, requirementId, parent, { cwd, label = 'Keystone Reviewer', prompt, mediaBlocks = [], outputSchema = null, seat = null, signal } = {}) {
    ensure(!this.closed, 'RUNTIME_CLOSED', 'Keystone 正在卸载，不再接纳评审执行。');
    const spawnProvider = this.ctx.subagents?.getProvider('spawn');
    ensure(Boolean(spawnProvider), 'PROVIDER_UNAVAILABLE', '当前宿主未挂载原生 spawn 执行后端。');
    const controller = new AbortController();
    let activation = null;
    let disposePromise = null;
    const disposeOnce = () => {
      if (activation && !disposePromise) disposePromise = activation.dispose().catch(() => {});
      return disposePromise ?? Promise.resolve();
    };
    const onControllerAbort = () => { void disposeOnce(); };
    const abort = () => {
      controller.abort(signal?.reason);
    };
    controller.signal.addEventListener('abort', onControllerAbort, { once: true });
    if (signal?.aborted) abort();
    else signal?.addEventListener('abort', abort, { once: true });
    this.admissions.add(controller);
    const childId = randomUUID();
    const resolvedSeat = await this.hydrateSeatProvider(this.effectiveSeat('reviewer', seat), parent);
    const seatFields = resolveSeatActivationFields(spawnProvider, resolvedSeat);
    const schemaField = (outputSchema && spawnProvider?.capabilities?.outputSchema) ? { outputSchema } : {};
    const promptBlocks = [{ type: 'text', text: String(prompt ?? '') }];
    if (Array.isArray(mediaBlocks) && mediaBlocks.length > 0 && spawnProvider?.capabilities?.multimodalPrompt) {
      for (const block of mediaBlocks.slice(0, 8)) {
        if (block && typeof block === 'object' && block.type && block.type !== 'text') promptBlocks.push(block);
      }
    }
    const request = { parent, prompt: promptBlocks, cwd, ...seatFields, ...schemaField };
    const runTask = (async () => {
      try {
        ensure(!controller.signal.aborted, 'CANCELLED', '只读评审已取消。');
        const reviewerName = semanticAgentName('reviewer', childId);
        activation = await startNamedActivation(this.ctx.subagents, {
          provider: 'spawn',
          name: reviewerName,
          label,
          childId,
          ...request,
          request,
          signal: controller.signal,
          delivery: 'caller',
        });
        if (controller.signal.aborted) {
          await disposeOnce();
          throw new KeystoneError('CANCELLED', '只读评审已取消。');
        }
        const result = await activation.result;
        if (controller.signal.aborted) {
          throw new KeystoneError('CANCELLED', '只读评审已取消。');
        }
        const text = (result?.output ?? []).filter(block => block?.type === 'text').map(block => block.text).join('\n');
        const structured = result?.structured ?? result?.structuredOutput ?? null;
        const serialized = text || (structured ? JSON.stringify(structured) : '');
        const outputUri = serialized && !controller.signal.aborted
          ? await saveOutputFile(entry, requirementId, `review-${childId}`, serialized) : null;
        return { stopReason: result?.stopReason ?? 'unknown', text: serialized, structured, outputUri, childSessionId: childId };
      } finally {
        signal?.removeEventListener('abort', abort);
        controller.signal.removeEventListener('abort', onControllerAbort);
        this.admissions.delete(controller);
        await disposeOnce();
      }
    })();
    this.launches.add(runTask);
    try {
      return await runTask;
    } finally {
      this.launches.delete(runTask);
    }
  }
}
