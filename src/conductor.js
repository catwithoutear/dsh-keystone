import { realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { KeystoneError, ensure } from './errors.js';
import { clipUtf8, captureWorkspaceDiff, storyDiffBaseHead } from './git.js';
import { activeCriteria } from './criteria.js';
import { storyDependencies, taskDependencies } from './relations.js';
import { runHostVerification } from './verifier.js';
import { canCoWriteSameCwd, effectiveTaskScopes, findOverlappingOwnedPaths } from './scopes.js';
import { synthesizeStageVisualBrief } from './visual-brief.js';

const REVIEW_OUTPUT_SCHEMA = Object.freeze({
  type: 'object',
  additionalProperties: false,
  required: ['decision', 'summary', 'checks'],
  properties: {
    decision: { type: 'string', enum: ['accepted', 'changes_requested'] },
    summary: { type: 'string' },
    checks: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['criterionId', 'result', 'evidence', 'reason'],
        properties: {
          criterionId: { type: 'string' },
          result: { type: 'string', enum: ['passed', 'failed', 'not_run'] },
          evidence: { type: 'string' },
          reason: { type: 'string' },
        },
      },
    },
  },
});

const ACTIVE_ATTEMPTS = new Set(['dispatching', 'running', 'cancelling', 'unknown']);
const TRACE_LIMIT = 30;

function now() {
  return new Date().toISOString();
}

function stageReport(req, stage) {
  return stage?.reportId ? (req.reports ?? []).find(r => r.id === stage.reportId) ?? null : null;
}

function stageSatisfied(req, stage) {
  if (!stage || stage.needsReassessment) return false;
  if (stage.status === 'skipped') return true;
  if (stage.status !== 'completed') return false;
  const report = stageReport(req, stage);
  return Boolean(report
    && report.contentVersion === stage.contentVersion
    && report.evidenceVersion === stage.evidenceVersion
    && report.iteration === stage.iteration);
}

function storySatisfied(req, story) {
  if (!story || story.status !== 'completed' || story.needsReassessment) return false;
  const stages = (req.stages ?? []).filter(s => s.storyId === story.id);
  return stages.length > 0 && stages.every(s => stageSatisfied(req, s));
}

function parseReviewerJson(text) {
  const raw = String(text ?? '').trim();
  if (!raw) return null;
  const jsonFences = [];
  const otherFences = [];
  const fenceRegex = /```([a-z0-9_-]*)\s*\n?([\s\S]*?)```/gi;
  for (const match of raw.matchAll(fenceRegex)) {
    const lang = (match[1] || '').toLowerCase();
    const body = (match[2] || '').trim();
    if (!body) continue;
    if (lang === 'json') jsonFences.push(body);
    else otherFences.push(body);
  }
  const candidates = [
    ...jsonFences.reverse(),
    ...otherFences.reverse(),
    raw,
  ];
  const firstBrace = raw.indexOf('{');
  const lastBrace = raw.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) candidates.push(raw.slice(firstBrace, lastBrace + 1));

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    } catch { /* Try next candidate. */ }
  }
  return null;
}

function buildReviewPrompt(requirement, story, task, attempt, hostVerifications, diffInfo) {
  const criteria = activeCriteria(requirement, 'task', task.id).map(c => ({
    criterionId: c.id,
    kind: c.kind,
    text: c.text,
  }));
  const hostFacts = hostVerifications.map(v => ({
    id: v.id,
    check: v.check,
    result: v.result,
    evidence: v.evidence,
    hostProof: v.hostProof ?? null,
  }));
  const taskScopes = effectiveTaskScopes(task, story);
  const needsFileReadback = Boolean(diffInfo?.diffTruncated || task.readOnly || !diffInfo?.diff);
  const designArtifacts = (requirement.artifacts ?? [])
    .filter(a => a.taskId === task.id && a.applicable !== false && ['design', 'design-render'].includes(a.kind))
    .map(a => ({ id: a.id, kind: a.kind, title: a.title, uri: a.uri, designFormat: a.designFormat ?? null }));
  return [
    '你是一个独立、隔离、只读的代码与交付验收评审员（Diff Reviewer）。你没有参与开发过程，只根据客观证据逐项核对任务是否真正达到验收标准。',
    '严禁放水：任何未达到要求、测试未通过或偏离 scope/nonGoals/ownedPaths/forbiddenPaths 的情况，必须返回 changes_requested 并写明具体文件与行号证据（绝不可空泛写 looks good）。',
    '反证核查纪律：(1) 逐一核实专家输出中引用的仓库相对路径与 1-based 行号（path:line），路径或行号失真即打回；(2) 任何没有真实命令输出或文件依据的量化数字（且未声明 not measured）一律打回；'
      + (needsFileReadback ? '(3) 当前 Diff 已截断或属于只读/无 Diff 任务，请务必在工作区直接读取 changedFiles 与被引用源文件核对真实内容，切勿仅凭摘要放行。' : '(3) 对照真实 Git Diff 核对每处改动是否落入允许边界。'),
    '',
    '工程与 Story 边界：',
    JSON.stringify({
      requirementTitle: requirement.title,
      requirementGoal: requirement.goal,
      story: story ? { id: story.id, title: story.title, goal: story.goal, scope: story.scope, nonGoals: story.nonGoals } : null,
      task: {
        id: task.id, title: task.title, goal: task.goal, scope: task.scope, nonGoals: task.nonGoals,
        inputs: task.inputs, outputs: task.outputs, readOnly: Boolean(task.readOnly),
        ...(taskScopes.ownedPaths.length ? { ownedPaths: taskScopes.ownedPaths } : {}),
        ...(taskScopes.forbiddenPaths.length ? { forbiddenPaths: taskScopes.forbiddenPaths } : {}),
      },
      ...(designArtifacts.length ? { visualArtifacts: designArtifacts } : {}),
    }, null, 2),
    '',
    '必须逐条检查的验收与质量条件（请保留精确 criterionId）：',
    JSON.stringify(criteria, null, 2),
    '',
    '专家提交摘要与输出：',
    JSON.stringify({
      submittedSummary: task.summary,
      attemptOutput: attempt?.output ?? null,
      gitSnapshot: attempt?.gitSnapshot ?? null,
    }, null, 2),
    '',
    '宿主实跑验真（host_run）证据：',
    JSON.stringify(hostFacts, null, 2),
    '',
    diffInfo ? `工作区真实 Git Diff（${diffInfo.branch || 'detached'} @ ${diffInfo.currentHead?.slice(0, 12) || 'unknown'}）：\n${diffInfo.stat || ''}\n\n${diffInfo.diff || '(no diff)'}` : '（无 Git Diff 信息）',
    '',
    '请仅输出一个合法的 JSON 对象（可用 ```json 包裹），格式如下：',
    JSON.stringify({
      decision: 'accepted',
      summary: '简明客观评审结论',
      checks: criteria.map(c => ({
        criterionId: c.criterionId,
        result: 'passed',
        evidence: '引用的真实测试/diff/输出依据',
        reason: '判定理由',
      })),
    }, null, 2),
  ].join('\n');
}

function validateReviewPayload(parsed, criteria) {
  if (!parsed || !['accepted', 'changes_requested'].includes(parsed.decision)) return null;
  if (typeof parsed.summary !== 'string' || !parsed.summary.trim()) return null;
  if (!Array.isArray(parsed.checks)) return null;
  const byId = new Map();
  for (const item of parsed.checks) {
    if (!item || typeof item !== 'object') return null;
    if (typeof item.criterionId !== 'string' || !item.criterionId) return null;
    if (!['passed', 'failed', 'not_run'].includes(item.result)) return null;
    if (typeof item.evidence !== 'string' || !item.evidence.trim()) return null;
    byId.set(item.criterionId, {
      criterionId: item.criterionId,
      result: item.result,
      evidence: item.evidence.trim(),
      reason: typeof item.reason === 'string' && item.reason.trim() ? item.reason.trim() : item.evidence.trim(),
    });
  }
  const checks = [];
  for (const criterion of criteria) {
    const matched = byId.get(criterion.id);
    if (!matched) return null;
    checks.push(matched);
  }
  const allPassed = checks.every(c => c.result === 'passed');
  const decision = parsed.decision === 'accepted' && !allPassed ? 'changes_requested' : parsed.decision;
  return {
    decision,
    summary: parsed.summary.trim(),
    checks,
  };
}

async function resolveSafeDesignRenderBlock(artifact, allowedDirs) {
  const rawUri = typeof artifact?.uri === 'string' ? artifact.uri.trim() : '';
  if (!rawUri || rawUri.includes('\0')) return null;
  let candidatePath = null;
  if (rawUri.startsWith('file://')) {
    try { candidatePath = fileURLToPath(rawUri); } catch { return null; }
  } else if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(rawUri) && !path.isAbsolute(rawUri) && !rawUri.startsWith('~')) {
    candidatePath = path.resolve(allowedDirs[0], rawUri);
  } else {
    return null;
  }
  try {
    const canonicalFile = await realpath(candidatePath);
    const info = await stat(canonicalFile);
    if (!info.isFile() || info.size > 4 * 1024 * 1024) return null;
    const insideAllowed = allowedDirs.some(dir => dir && (canonicalFile === dir || canonicalFile.startsWith(dir + path.sep)));
    if (!insideAllowed) return null;
    return {
      type: 'resource_link',
      mimeType: artifact.designFormat === 'svg' ? 'image/svg+xml' : 'image/png',
      uri: pathToFileURL(canonicalFile).href,
      title: artifact.title,
    };
  } catch {
    return null;
  }
}

export class KeystoneConductor {
  constructor(service) {
    this.service = service;
    this.runs = new Map();
    this.closing = false;
  }

  status(requirementId) {
    const record = this.runs.get(requirementId);
    if (!record) {
      return {
        requirementId,
        runId: null,
        status: 'idle',
        mode: null,
        storyId: null,
        startedAt: null,
        updatedAt: null,
        finishedAt: null,
        stepsCompleted: 0,
        maxSteps: 0,
        stopReason: null,
        message: '尚未启动自动推进。',
        trace: [],
        checkpointPacket: null,
      };
    }
    let packet = record.checkpointPacket;
    if (packet) {
      const liveReq = this.service.store?.get(requirementId);
      const liveStage = liveReq?.stages?.find(st => st.id === packet.stageId);
      if (liveReq && (!liveStage || liveStage.status !== 'waiting_confirmation')) {
        packet = null;
      } else if (liveReq && liveStage?.reportId && liveStage.reportId !== packet.reportId) {
        const liveReport = liveReq.reports.find(r => r.id === liveStage.reportId);
        const liveCp = liveReq.checkpoints.findLast(cp => cp.stageId === liveStage.id && ['pending', 'deferred'].includes(cp.decision));
        if (liveReport) {
          packet = {
            ...packet,
            checkpointId: liveCp?.id ?? packet.checkpointId,
            reportId: liveReport.id,
            reportVersion: liveReport.version,
            reportSummary: liveReport.summary ?? null,
            visualBrief: liveReport.visualBrief ?? synthesizeStageVisualBrief(liveReq, liveStage, liveReport),
          };
        }
      }
    }
    return structuredClone({
      requirementId: record.requirementId,
      runId: record.runId,
      status: record.status,
      mode: record.mode,
      storyId: record.storyId,
      startedAt: record.startedAt,
      updatedAt: record.updatedAt,
      finishedAt: record.finishedAt,
      stepsCompleted: record.stepsCompleted,
      maxSteps: record.maxSteps,
      stopReason: record.stopReason,
      message: record.message,
      trace: record.trace.slice(-TRACE_LIMIT),
      checkpointPacket: packet,
    });
  }

  stop(requirementId, runId) {
    const record = this.runs.get(requirementId);
    if (runId && record && record.runId !== runId) {
      throw new KeystoneError('NOT_FOUND', '指定的自动推进运行已结束或已替换。', {
        runId, currentRunId: record.runId,
      });
    }
    if (record && record.status === 'running') {
      record.cancelRequested = true;
      record.updatedAt = now();
      record.trace.push({ at: record.updatedAt, kind: 'stop_requested', detail: '收到停止自动推进请求。' });
      record.controller.abort(new KeystoneError('CANCELLED', '自动推进已停止。'));
    }
    return this.status(requirementId);
  }

  async close() {
    if (this.closing) return;
    this.closing = true;
    const pending = [];
    for (const record of this.runs.values()) {
      if (record.status === 'running') {
        record.cancelRequested = true;
        record.controller.abort(new KeystoneError('RUNTIME_CLOSED', 'Keystone 正在卸载。'));
      }
      if (record.promise) pending.push(record.promise);
    }
    await Promise.allSettled(pending);
  }

  recordTrace(_entry, record, kind, detail, extra = {}) {
    record.updatedAt = now();
    record.trace.push({ at: record.updatedAt, kind, detail, ...extra });
    if (record.trace.length > 100) record.trace.splice(0, record.trace.length - 100);
  }

  async buildCheckpointPacket(entry, requirement, stage, signal) {
    const checkpoint = requirement.checkpoints.findLast(cp =>
      cp.stageId === stage.id && ['pending', 'deferred'].includes(cp.decision));
    const report = stage.reportId ? requirement.reports.find(r => r.id === stage.reportId) : null;
    const targetStories = stage.storyId
      ? requirement.stories.filter(s => s.id === stage.storyId)
      : requirement.stories.filter(s => s.status !== 'cancelled');

    const diffs = [];
    for (const story of targetStories) {
      if (!story.workspaceId) continue;
      const ws = requirement.workspaces.find(w => w.id === story.workspaceId);
      if (!ws) continue;
      try {
        const diff = await captureWorkspaceDiff(ws.path, storyDiffBaseHead(requirement, story, ws), { signal, maxBytes: 16 * 1024 });
        diffs.push({
          storyId: story.id,
          storyTitle: story.title,
          workspaceId: ws.id,
          ...diff,
        });
      } catch (error) {
        if (error?.code === 'CANCELLED' || signal?.aborted) throw error;
        diffs.push({
          storyId: story.id,
          storyTitle: story.title,
          workspaceId: ws.id,
          error: error?.message || String(error),
        });
      }
    }

    const stageTaskById = new Map(requirement.tasks.filter(t => t.stageId === stage.id).map(t => [t.id, t]));
    const stageStory = stage.storyId ? requirement.stories.find(s => s.id === stage.storyId) : null;
    const hostVerifications = requirement.verifications
      .filter(v => v.basis === 'host_run' && (
        (v.targetType === 'stage' && v.targetId === stage.id && v.targetVersion === stage.contentVersion)
        || (v.targetType === 'task' && stageTaskById.get(v.targetId)?.version === v.targetVersion)
        || (v.targetType === 'story' && stageStory && v.targetId === stageStory.id && v.targetVersion === stageStory.version)
        || (v.targetType === 'requirement' && !stage.storyId && v.targetId === requirement.id && v.targetVersion === requirement.version)
      ))
      .map(v => ({
        id: v.id,
        targetType: v.targetType,
        targetId: v.targetId,
        check: v.check,
        result: v.result,
        evidence: v.evidence,
        hostProof: v.hostProof ?? null,
      }));

    const taskReviews = requirement.tasks
      .filter(t => t.stageId === stage.id && t.review)
      .map(t => ({
        taskId: t.id,
        title: t.title,
        decision: t.review.decision,
        summary: t.review.summary,
      }));

    const visualBrief = report?.visualBrief ?? synthesizeStageVisualBrief(requirement, stage, {
      artifactIds: report?.artifactIds ?? [],
      verificationIds: report?.verificationIds ?? [],
      summary: report?.summary ?? '',
      risks: report?.risks ?? [],
    });

    return {
      stageId: stage.id,
      stageKey: stage.stageKey,
      stageTitle: stage.title,
      storyId: stage.storyId ?? null,
      checkpointId: checkpoint?.id ?? null,
      reportId: checkpoint?.reportId ?? report?.id ?? null,
      reportVersion: checkpoint?.reportVersion ?? report?.version ?? null,
      reportSummary: report?.summary ?? null,
      visualBrief,
      diffs,
      hostVerifications,
      taskReviews,
      capturedAt: now(),
    };
  }

  async waitForWakeup(entry, requirementId, seenRevision, timeoutMs, signal) {
    if (signal?.aborted || this.closing) return;
    const current = this.service.store.get(requirementId);
    if (!current || current.revision !== seenRevision) return;
    await new Promise(resolvePromise => {
      let timer = null;
      let done = false;
      const cleanup = () => {
        if (timer) clearTimeout(timer);
        entry.watchers.delete(onChanged);
        signal?.removeEventListener('abort', finish);
      };
      const finish = () => {
        if (done) return;
        done = true;
        cleanup();
        resolvePromise();
      };
      const onChanged = id => { if (id === requirementId || id === null) finish(); };
      entry.watchers.add(onChanged);
      signal?.addEventListener('abort', finish, { once: true });
      timer = setTimeout(finish, timeoutMs);
      timer.unref?.();
      if (signal?.aborted || this.closing || this.service.store.get(requirementId)?.revision !== seenRevision) {
        finish();
      }
    });
  }

  async start(entry, requirementId, agent, actor, options = {}, callerSignal) {
    ensure(!this.closing, 'RUNTIME_CLOSED', 'Keystone 正在卸载。');
    const existing = this.runs.get(requirementId);
    ensure(!existing || existing.status !== 'running', 'WORKSPACE_BUSY', '该工程已有正在运行的自动推进任务。', {
      runId: existing?.runId,
    });
    const initialReq = this.service.store.get(requirementId);
    ensure(initialReq, 'NOT_FOUND', '工程不存在。', { requirementId });
    ensure(initialReq.leaderSessionId === actor.sessionId, 'NOT_LEADER', '只有当前有效主会话可以启动自动推进。');
    ensure(!initialReq.archive?.archivedAt, 'ARCHIVED', '已归档工程为只读。');
    if (options.storyId) {
      ensure(initialReq.stories.some(s => s.id === options.storyId), 'NOT_FOUND', '没有找到目标 Story。', { storyId: options.storyId });
    }

    const controller = new AbortController();
    const onCallerAbort = () => controller.abort(callerSignal?.reason);
    if (callerSignal?.aborted) onCallerAbort();
    else callerSignal?.addEventListener('abort', onCallerAbort, { once: true });

    const runId = `cond-${randomUUID()}`;
    const record = {
      requirementId,
      runId,
      status: 'running',
      mode: options.mode ?? 'until_checkpoint',
      storyId: options.storyId ?? null,
      startedAt: now(),
      updatedAt: now(),
      finishedAt: null,
      stepsCompleted: 0,
      maxSteps: options.maxSteps ?? 20,
      maxRetries: options.maxRetries ?? 2,
      complexityTier: options.complexityTier ?? 'standard',
      autoProvisionWorktree: options.autoProvisionWorktree ?? true,
      autoReview: options.autoReview ?? ((options.complexityTier ?? 'standard') !== 'fast'),
      verifyCommand: options.verifyCommand ?? null,
      verifyTimeoutMs: options.verifyTimeoutMs ?? 120_000,
      workerSeat: options.workerSeat ?? null,
      reviewerSeat: options.reviewerSeat ?? null,
      stopReason: null,
      message: '正在自动推进工程…',
      trace: [{ at: now(), kind: 'started', detail: `启动自动推进（mode=${options.mode ?? 'until_checkpoint'}, tier=${options.complexityTier ?? 'standard'}）` }],
      checkpointPacket: null,
      controller,
      cancelRequested: false,
      verifiedAttempts: new Set(),
      verifiedStages: new Set(),
      failureSignatures: new Map(),
      promise: null,
    };
    this.runs.set(requirementId, record);

    const finish = (stopReason, message, checkpointPacket = null) => {
      record.status = stopReason === 'cancelled' ? 'cancelled' : 'stopped';
      record.stopReason = stopReason;
      record.message = message;
      record.finishedAt = now();
      record.updatedAt = record.finishedAt;
      if (checkpointPacket) record.checkpointPacket = checkpointPacket;
      record.trace.push({ at: record.finishedAt, kind: 'stopped', detail: `${stopReason}: ${message}` });
    };

    const runPromise = (async () => {
      let staleRetries = 0;
      try {
        while (true) {
          if (controller.signal.aborted || this.closing || record.cancelRequested) {
            finish('cancelled', '自动推进已停止。');
            break;
          }
          if (record.stepsCompleted >= record.maxSteps) {
            finish('max_steps', `已达到单轮最大推进步数上限（${record.maxSteps}）。`);
            break;
          }

          const req = this.service.store.get(requirementId);
          if (!req || req.archive?.archivedAt || req.status !== 'active') {
            finish(req?.status === 'delivered' ? 'delivered' : 'inactive',
              req?.status === 'delivered' ? '工程已登记交付。' : '工程当前不是 active 状态。');
            break;
          }
          if (req.leaderSessionId !== actor.sessionId) {
            finish('not_leader', '当前会话已不再是该工程的有效负责人。');
            break;
          }

          const storyInScope = id => !record.storyId || id === record.storyId;
          const stageInScope = s => !record.storyId || !s.storyId || s.storyId === record.storyId;

          const uncertainAttempt = req.attempts.find(a => {
            if (!['unknown', 'cancelling'].includes(a.status)) return false;
            const task = req.tasks.find(t => t.id === a.taskId);
            return task && storyInScope(task.storyId);
          });
          if (uncertainAttempt) {
            finish('needs_reconcile', `存在未确认结束或停止中的执行尝试（${uncertainAttempt.id}），请先核对。`);
            break;
          }

          const waitingStage = req.stages.find(s => stageInScope(s) && s.status === 'waiting_confirmation');
          if (waitingStage) {
            const packet = await this.buildCheckpointPacket(entry, req, waitingStage, controller.signal);
            finish('waiting_checkpoint', `阶段「${waitingStage.title}」已准备好，等待用户人工确认。`, packet);
            break;
          }

          let didProgress = false;
          let pendingManualStage = null;
          try {
            // 1. Start ready pending stages (provisioning Story worktrees if needed).
            const readyPending = req.stages.filter(s => {
              if (!stageInScope(s) || s.status !== 'pending' || s.needsReassessment) return false;
              const depsMet = (s.dependsOn ?? []).every(depKey => {
                const matching = req.stages.filter(other => {
                  if (other.stageKey !== depKey) return false;
                  if (s.storyId) return !other.storyId || other.storyId === s.storyId;
                  if (!other.storyId) return true;
                  const ownerStory = req.stories.find(st => st.id === other.storyId);
                  return ownerStory && ownerStory.required !== false && ownerStory.status !== 'cancelled';
                });
                return matching.length > 0 && matching.every(dep => stageSatisfied(req, dep));
              });
              if (!depsMet) return false;
              if (s.storyId) {
                const story = req.stories.find(st => st.id === s.storyId);
                if (!story || story.status === 'cancelled') return false;
                const storyDepsMet = storyDependencies(req, story).every(dep => {
                  const source = req.stories.find(st => st.id === dep.storyId);
                  if (!source) return false;
                  if (dep.stageKey) {
                    const depStage = req.stages.find(other => other.storyId === source.id && other.stageKey === dep.stageKey);
                    return stageSatisfied(req, depStage);
                  }
                  return storySatisfied(req, source);
                });
                if (!storyDepsMet) return false;
              }
              if (s.requiresStoriesCompleted) {
                const allDone = req.stories.filter(st => st.required !== false && st.status !== 'cancelled').every(st => storySatisfied(req, st));
                if (!allDone) return false;
              }
              const hasTasks = req.tasks.some(t => t.stageId === s.id && t.status !== 'cancelled');
              const story = s.storyId ? req.stories.find(st => st.id === s.storyId) : null;
              const hasStoryVerify = s.stageKey === 'validation' && Boolean(story?.verifyCommands?.length);
              return hasTasks || hasStoryVerify;
            });

            for (const stage of readyPending) {
              if (controller.signal.aborted || record.stepsCompleted >= record.maxSteps) break;
              let currentReq = this.service.store.get(requirementId);
              if (stage.storyId && ['review_branch', 'pull_request', 'integrated_branch'].includes(currentReq.delivery.kind)) {
                const story = currentReq.stories.find(st => st.id === stage.storyId);
                if (story && !story.workspaceId) {
                  if (!record.autoProvisionWorktree) {
                    finish('needs_workspace', `Story「${story.title}」尚未绑定代码工作区。`);
                    return this.status(requirementId);
                  }
                  await this.service.mutate(entry, {
                    action: 'provision_workspace',
                    requirementId,
                    expectedRevision: currentReq.revision,
                    requestId: `cond-prov:${runId}:${story.id}:${currentReq.revision}`,
                    data: { storyId: story.id },
                  }, actor, controller.signal);
                  this.recordTrace(entry, record, 'workspace_provisioned', `自动创建并绑定 Story「${story.title}」worktree`);
                  currentReq = this.service.store.get(requirementId);
                }
              }
              await this.service.mutate(entry, {
                action: 'start_stage',
                requirementId,
                expectedRevision: currentReq.revision,
                requestId: `cond-start:${runId}:${stage.id}:${currentReq.revision}`,
                data: { stageId: stage.id },
              }, actor, controller.signal);
              record.stepsCompleted++;
              didProgress = true;
              staleRetries = 0;
              this.recordTrace(entry, record, 'stage_started', `开始阶段「${stage.title}」`, { stageId: stage.id });
              if (record.mode === 'step') {
                finish('step_complete', `已完成单步推进：开始阶段「${stage.title}」。`);
                return this.status(requirementId);
              }
            }
            if (didProgress) continue;

            // 2. Dispatch ready planned tasks in active stages.
            const currentReq = this.service.store.get(requirementId);
            const activeStageIds = new Set(currentReq.stages
              .filter(s => stageInScope(s) && s.status === 'active' && !s.needsReassessment)
              .map(s => s.id));

            const readyTasks = currentReq.tasks.filter(t => {
              if (!activeStageIds.has(t.stageId) || !storyInScope(t.storyId)) return false;
              if (t.status !== 'planned' || t.needsReassessment) return false;
              if (currentReq.attempts.some(a => a.taskId === t.id && ACTIVE_ATTEMPTS.has(a.status))) return false;
              const hasOpenBlocking = (currentReq.issues ?? []).some(i =>
                i.status === 'open' && i.severity === 'blocking' && (i.taskId === t.id || i.stageId === t.stageId));
              if (hasOpenBlocking) return false;
              const deps = taskDependencies(currentReq, t);
              return deps.every(depId => {
                const dep = currentReq.tasks.find(item => item.id === depId);
                return dep && dep.status === 'accepted' && !dep.needsReassessment;
              });
            });

            if (readyTasks.length > 0 && record.stepsCompleted < record.maxSteps) {
              if (!this.service.runtime.available()) {
                finish('provider_unavailable', '当前宿主未挂载原生专家执行后端（spawn）。');
                break;
              }
              if (readyTasks.length >= 2) {
                const storyMap = new Map(currentReq.stories.map(st => [st.id, st]));
                const overlaps = findOverlappingOwnedPaths(readyTasks, storyMap);
                if (overlaps.length > 0) {
                  this.recordTrace(entry, record, 'ownership_overlap_serialized',
                    `检测到 ${overlaps.length} 组并行任务存在重叠 ownedPaths，已自动串行化防写冲突`,
                    { overlaps: overlaps.slice(0, 4) });
                }
              }
              let dispatchedCount = 0;
              for (const task of readyTasks) {
                if (controller.signal.aborted || record.stepsCompleted >= record.maxSteps) break;
                const fresh = this.service.store.get(requirementId);
                const taskStory = task.storyId ? fresh.stories.find(st => st.id === task.storyId) : null;
                const writerBusy = !task.readOnly && fresh.attempts.some(a => {
                  if (!ACTIVE_ATTEMPTS.has(a.status)) return false;
                  const owner = fresh.tasks.find(t => t.id === a.taskId);
                  if (!owner || owner.readOnly) return false;
                  const ownerStory = owner.storyId ? fresh.stories.find(st => st.id === owner.storyId) : null;
                  const sameBoundWorktree = Boolean(taskStory?.workspaceId) && taskStory.workspaceId === ownerStory?.workspaceId;
                  const bothUnboundRoot = !taskStory?.workspaceId && !ownerStory?.workspaceId;
                  if (!sameBoundWorktree && !bothUnboundRoot) return false;
                  if (bothUnboundRoot || a.status === 'unknown') return true;
                  return !canCoWriteSameCwd(task, owner, taskStory, ownerStory);
                });
                if (writerBusy) continue;
                try {
                  await this.service.runtime.dispatch(entry, {
                    action: 'dispatch',
                    requirementId,
                    expectedRevision: fresh.revision,
                    requestId: `cond-disp:${runId}:${task.id}:${fresh.revision}`,
                    data: { taskId: task.id, ...(record.workerSeat ? { seat: record.workerSeat } : {}) },
                  }, actor, agent, controller.signal);
                  dispatchedCount++;
                  this.recordTrace(entry, record, 'task_dispatched', `派发任务「${task.title}」`, { taskId: task.id });
                } catch (cause) {
                  if (cause?.code === 'WORKSPACE_BUSY') {
                    continue;
                  }
                  throw cause;
                }
              }
              if (dispatchedCount > 0) {
                record.stepsCompleted++;
                didProgress = true;
                staleRetries = 0;
                const afterDisp = this.service.store.get(requirementId);
                const stillLive = afterDisp.attempts.some(a => {
                  if (!['dispatching', 'running'].includes(a.status)) return false;
                  const task = afterDisp.tasks.find(t => t.id === a.taskId);
                  return task && storyInScope(task.storyId);
                });
                if (stillLive) {
                  await this.waitForWakeup(entry, requirementId, afterDisp.revision, 5000, controller.signal);
                }
                if (record.mode === 'step') {
                  finish('step_complete', `已完成单步推进：派发 ${dispatchedCount} 个任务。`);
                  return this.status(requirementId);
                }
                continue;
              }
            }

            // 3. Wait if any dispatched task in scope (or a shared-root writer blocking scoped readyTasks) is still running.
            const liveAttempt = currentReq.attempts.find(a => {
              if (!['dispatching', 'running'].includes(a.status)) return false;
              const task = currentReq.tasks.find(t => t.id === a.taskId);
              if (task && storyInScope(task.storyId)) return true;
              if (readyTasks.length > 0 && task && !task.readOnly) {
                const ownerStory = task.storyId ? currentReq.stories.find(st => st.id === task.storyId) : null;
                return !ownerStory?.workspaceId;
              }
              return false;
            });
            if (liveAttempt) {
              await this.waitForWakeup(entry, requirementId, currentReq.revision, 5000, controller.signal);
              continue;
            }

            // 4. Host-verify and independently diff-review submitted tasks.
            const submittedTasks = currentReq.tasks.filter(t =>
              activeStageIds.has(t.stageId)
              && storyInScope(t.storyId)
              && t.status === 'submitted'
              && !currentReq.attempts.some(a => a.taskId === t.id && ACTIVE_ATTEMPTS.has(a.status)));

            for (const task of submittedTasks) {
              if (controller.signal.aborted || record.stepsCompleted >= record.maxSteps) break;
              let latestReq = this.service.store.get(requirementId);
              const latestAttempt = latestReq.attempts.findLast(a => a.taskId === task.id);
              const attemptTag = `${latestAttempt?.id ?? 'manual'}:${task.id}:v${task.version}`;

              const scopeViolations = latestAttempt?.gitSnapshot?.scopeViolations ?? [];
              if (scopeViolations.length > 0) {
                const violationText = clipUtf8(scopeViolations.join(', '), 1024).text;
                const failSig = `scope:${[...scopeViolations].sort().join('|')}`;
                const prevStreak = record.failureSignatures.get(task.id);
                const nextCount = prevStreak?.sig === failSig ? prevStreak.count + 1 : 1;
                record.failureSignatures.set(task.id, { sig: failSig, count: nextCount });
                const attemptsUsed = Math.max(1, task.attemptIds.length);
                if (nextCount >= 3 && attemptsUsed <= record.maxRetries) {
                  this.recordTrace(entry, record, 'monitor_stalled_loop',
                    `@monitor 检测到任务「${task.title}」连续 ${nextCount} 次触发相同路径越界（${violationText}），已中止重复重试`, { taskId: task.id });
                  finish('stalled_loop', `@monitor 检测到任务「${task.title}」连续 ${nextCount} 次触发相同路径越界（${violationText}），已停止空转并交由人工处理。`);
                  return this.status(requirementId);
                }
                if (attemptsUsed <= record.maxRetries) {
                  const criteria = activeCriteria(latestReq, 'task', task.id);
                  const checks = criteria.map(c => ({
                    criterionId: c.id,
                    result: 'failed',
                    evidence: `路径所有权越界（scopeViolations）：${violationText}`,
                    reason: '修改了 ownedPaths 范围外或 forbiddenPaths 禁止的文件，宿主零 Token 自动打回重做',
                  }));
                  await this.service.mutate(entry, {
                    action: 'review_task',
                    requirementId,
                    expectedRevision: latestReq.revision,
                    requestId: `cond-reject-scope:${runId}:${task.id}:${latestReq.revision}`,
                    data: {
                      taskId: task.id,
                      decision: 'changes_requested',
                      summary: `路径边界越界（${violationText}），请回退越界修改并严格限制在声明路径内。`,
                      checks,
                    },
                  }, actor, controller.signal);
                  record.stepsCompleted++;
                  didProgress = true;
                  staleRetries = 0;
                  this.recordTrace(entry, record, 'task_scope_violation_rejected',
                    `任务「${task.title}」触碰越界文件（${violationText}），已自动打回`, { taskId: task.id });
                  break;
                }
                finish('scope_violation', `任务「${task.title}」触碰越界路径且已达重试上限（${violationText}）。`);
                return this.status(requirementId);
              }

              const hasTaskVerify = (task.verifyCommands?.length ?? 0) > 0 || Boolean(record.verifyCommand);
              if (hasTaskVerify && !record.verifiedAttempts.has(attemptTag)) {
                const verifyRes = await runHostVerification(entry, requirementId, {
                  targetType: 'task',
                  targetId: task.id,
                  ...((!task.verifyCommands?.length && record.verifyCommand) ? {
                    command: record.verifyCommand,
                    timeoutMs: record.verifyTimeoutMs,
                  } : {}),
                }, actor.sessionId, { signal: controller.signal });
                record.verifiedAttempts.add(attemptTag);
                this.recordTrace(entry, record, verifyRes.allPassed ? 'host_verify_passed' : 'host_verify_failed',
                  `宿主实跑验证任务「${task.title}」：${verifyRes.allPassed ? '全部通过' : '存在失败'}`, { taskId: task.id });

                if (verifyRes.allPassed) {
                  if (record.failureSignatures.get(task.id)?.sig?.startsWith('verify:')) {
                    record.failureSignatures.delete(task.id);
                  }
                } else {
                  const rawFailedSummary = verifyRes.results
                    .filter(item => !item.passed)
                    .map(item => `${item.check} (exit=${item.exitCode})`)
                    .join('; ');
                  const failedClip = clipUtf8(rawFailedSummary, 2048);
                  const failedSummary = failedClip.truncated ? `${failedClip.text}…` : failedClip.text;
                  const verifySig = `verify:${rawFailedSummary}`;
                  const prevStreak = record.failureSignatures.get(task.id);
                  const nextCount = prevStreak?.sig === verifySig ? prevStreak.count + 1 : 1;
                  record.failureSignatures.set(task.id, { sig: verifySig, count: nextCount });
                  const attemptsUsed = Math.max(1, task.attemptIds.length);
                  if (nextCount >= 3 && attemptsUsed <= record.maxRetries) {
                    this.recordTrace(entry, record, 'monitor_stalled_loop',
                      `@monitor 检测到任务「${task.title}」连续 ${nextCount} 次触发完全相同的实跑失败（${failedSummary}），已中止死循环重试`, { taskId: task.id });
                    finish('stalled_loop', `@monitor 检测到任务「${task.title}」连续 ${nextCount} 次触发完全相同的实跑门禁失败（${failedSummary}），已停止空转等待人工介入。`);
                    return this.status(requirementId);
                  }
                  if (attemptsUsed <= record.maxRetries) {
                    latestReq = this.service.store.get(requirementId);
                    const criteria = activeCriteria(latestReq, 'task', task.id);
                    const checks = criteria.map(c => ({
                      criterionId: c.id,
                      result: 'failed',
                      evidence: `宿主实跑门禁失败: ${failedSummary}`,
                      reason: '自动打回修复失败的宿主验证命令',
                    }));
                    await this.service.mutate(entry, {
                      action: 'review_task',
                      requirementId,
                      expectedRevision: latestReq.revision,
                      requestId: `cond-reject-verify:${runId}:${task.id}:${latestReq.revision}`,
                      data: {
                        taskId: task.id,
                        decision: 'changes_requested',
                        summary: `宿主实跑验证未通过：${failedSummary}`,
                        checks,
                      },
                    }, actor, controller.signal);
                    record.stepsCompleted++;
                    didProgress = true;
                    staleRetries = 0;
                    this.recordTrace(entry, record, 'task_rejected_for_retry', `任务「${task.title}」实跑失败，自动打回重做`, { taskId: task.id });
                    break;
                  }
                  finish('verification_failed', `任务「${task.title}」宿主实跑门禁失败且已达重试上限（${failedSummary}）。`);
                  return this.status(requirementId);
                }
              }

              if (!record.autoReview || !this.service.runtime.available()) {
                finish('needs_review', `任务「${task.title}」已提交并通过宿主验证，等待人工或主会话验收。`);
                return this.status(requirementId);
              }

              latestReq = this.service.store.get(requirementId);
              const story = task.storyId ? latestReq.stories.find(st => st.id === task.storyId) : null;
              const ws = story?.workspaceId ? latestReq.workspaces.find(w => w.id === story.workspaceId) : null;
              const reviewCwd = ws?.path ?? entry.root;
              let diffInfo = null;
              if (ws) {
                try {
                  const effOwned = effectiveTaskScopes(task, story).ownedPaths;
                  const scopedFiles = Array.isArray(latestAttempt?.gitSnapshot?.changedFiles) && effOwned.length > 0
                    ? latestAttempt.gitSnapshot.changedFiles
                    : null;
                  diffInfo = await captureWorkspaceDiff(ws.path, latestAttempt?.gitSnapshot?.baseHead ?? storyDiffBaseHead(latestReq, story, ws), {
                    signal: controller.signal,
                    maxBytes: 16 * 1024,
                    ...(scopedFiles ? { onlyPaths: scopedFiles } : {}),
                  });
                } catch (cause) {
                  if (cause?.code === 'CANCELLED' || controller.signal.aborted) throw cause;
                  diffInfo = null;
                }
              }
              const hostVerifications = latestReq.verifications.filter(v =>
                v.targetType === 'task' && v.targetId === task.id && v.targetVersion === task.version && v.basis === 'host_run');
              const criteria = activeCriteria(latestReq, 'task', task.id);
              const reviewPrompt = buildReviewPrompt(latestReq, story, task, latestAttempt, hostVerifications, diffInfo);

              const taskStage = latestReq.stages.find(st => st.id === task.stageId);
              const supersededArtifactIds = new Set((latestReq.artifacts ?? []).map(a => a.supersedes).filter(Boolean));
              const candidateRenderArtifacts = (latestReq.artifacts ?? []).filter(a =>
                a.taskId === task.id
                && a.applicable !== false
                && a.kind === 'design-render'
                && !supersededArtifactIds.has(a.id)
                && (a.taskVersion == null || a.taskVersion === task.version)
                && (a.iteration == null || a.iteration === taskStage?.iteration));
              const mediaBlocks = [];
              if (candidateRenderArtifacts.length > 0) {
                const canonicalReviewRoot = await realpath(reviewCwd).catch(() => null);
                const canonicalEntryRoot = await realpath(entry.root).catch(() => null);
                const projMeta = await entry.storage.prepareProject(entry.store, requirementId).catch(() => null);
                const canonicalOutputsDir = projMeta ? await realpath(path.join(projMeta.dataPath, 'outputs')).catch(() => null) : null;
                const allowedDirs = [canonicalReviewRoot, canonicalEntryRoot, canonicalOutputsDir].filter(Boolean);
                for (const art of candidateRenderArtifacts.slice(0, 8)) {
                  const safeBlock = await resolveSafeDesignRenderBlock(art, allowedDirs);
                  if (safeBlock) mediaBlocks.push(safeBlock);
                }
              }
              const reviewRun = await this.service.runtime.runReadOnlyPrompt(entry, requirementId, agent, {
                cwd: reviewCwd,
                label: `Keystone Review ${task.id}`,
                prompt: reviewPrompt,
                mediaBlocks,
                outputSchema: REVIEW_OUTPUT_SCHEMA,
                seat: record.reviewerSeat,
                signal: controller.signal,
              });
              const structuredParsed = reviewRun.structured && typeof reviewRun.structured === 'object'
                ? validateReviewPayload(reviewRun.structured, criteria)
                : null;
              const parsed = reviewRun.stopReason === 'completed'
                ? (structuredParsed ?? validateReviewPayload(parseReviewerJson(reviewRun.text), criteria))
                : null;
              if (!parsed) {
                finish('needs_review', `独立 Diff Reviewer 未返回合法结构化评审结果，任务「${task.title}」保持待验收。`);
                return this.status(requirementId);
              }

              latestReq = this.service.store.get(requirementId);
              try {
                await this.service.mutate(entry, {
                  action: 'review_task',
                  requirementId,
                  expectedRevision: latestReq.revision,
                  requestId: `cond-review:${runId}:${task.id}:${latestReq.revision}`,
                  data: {
                    taskId: task.id,
                    decision: parsed.decision,
                    summary: parsed.summary,
                    checks: parsed.checks,
                  },
                }, actor, controller.signal);
              } catch (cause) {
                if (['STAGE_BLOCKED', 'CHECK_FAILED'].includes(cause?.code)) {
                  finish('blocked', `任务「${task.title}」无法自动验收：${cause.message}`);
                  return this.status(requirementId);
                }
                throw cause;
              }
              record.stepsCompleted++;
              didProgress = true;
              staleRetries = 0;
              this.recordTrace(entry, record, parsed.decision === 'accepted' ? 'task_accepted' : 'task_changes_requested',
                `独立 Diff Review 判定任务「${task.title}」为 ${parsed.decision}`, { taskId: task.id });

              if (parsed.decision === 'accepted') {
                record.failureSignatures.delete(task.id);
              } else if (parsed.decision === 'changes_requested') {
                const failedCriticKey = (parsed.checks ?? [])
                  .filter(c => c.result !== 'passed')
                  .map(c => `${c.criterionId || c.criterion}:${c.result}`)
                  .sort()
                  .join('|') || parsed.summary;
                const criticSig = `critic:${failedCriticKey}`;
                const prevStreak = record.failureSignatures.get(task.id);
                const nextCount = prevStreak?.sig === criticSig ? prevStreak.count + 1 : 1;
                record.failureSignatures.set(task.id, { sig: criticSig, count: nextCount });
                const attemptsUsed = Math.max(1, task.attemptIds.length);
                if (nextCount >= 3 && attemptsUsed <= record.maxRetries) {
                  this.recordTrace(entry, record, 'monitor_stalled_loop',
                    `@monitor 检测到任务「${task.title}」连续 ${nextCount} 次触发相同独立审查打回，已中止重复重试`, { taskId: task.id });
                  finish('stalled_loop', `@monitor 检测到任务「${task.title}」连续 ${nextCount} 次触发相同独立审查打回，已停止空转等待人工介入。`);
                  return this.status(requirementId);
                }
                if (attemptsUsed > record.maxRetries) {
                  finish('review_changes_requested', `任务「${task.title}」独立评审要求修改且已达重试上限：${parsed.summary}`);
                  return this.status(requirementId);
                }
              }
              if (record.mode === 'step') {
                finish('step_complete', `已完成单步推进：评审任务「${task.title}」（${parsed.decision}）。`);
                return this.status(requirementId);
              }
            }
            if (didProgress) continue;

            // 5. Auto-conclude eligible active stages and complete eligible Stories.
            const conclReq = this.service.store.get(requirementId);
            const activeStages = conclReq.stages.filter(s => stageInScope(s) && s.status === 'active' && !s.needsReassessment);
            for (const stage of activeStages) {
              if (controller.signal.aborted || record.stepsCompleted >= record.maxSteps) break;
              const stageTasks = conclReq.tasks.filter(t => t.stageId === stage.id && t.status !== 'cancelled');
              if (!stageTasks.every(t => t.status === 'accepted' && !t.needsReassessment)) continue;
              const openBlocking = conclReq.issues.some(i => i.status === 'open' && i.severity === 'blocking'
                && (i.stageId === stage.id || (i.taskId && stageTasks.some(t => t.id === i.taskId))));
              if (openBlocking) continue;

              // If Story validation stage has story.verifyCommands, run host verification once per (stage, iteration, story.version).
              let freshReq = this.service.store.get(requirementId);
              let extraArtifact;
              if (stage.storyId && stage.stageKey === 'validation') {
                const story = freshReq.stories.find(st => st.id === stage.storyId);
                if (story?.verifyCommands?.length) {
                  const stageVerifyKey = `${stage.id}:iter${stage.iteration}:storyV${story.version}`;
                  if (!record.verifiedStages.has(stageVerifyKey)) {
                    const storyHostRun = await runHostVerification(entry, requirementId, {
                      targetType: 'story',
                      targetId: story.id,
                    }, actor.sessionId, { signal: controller.signal });
                    record.verifiedStages.add(stageVerifyKey);
                    this.recordTrace(entry, record, storyHostRun.allPassed ? 'host_verify_passed' : 'host_verify_failed',
                      `宿主实跑验证 Story「${story.title}」：${storyHostRun.allPassed ? '全部通过' : '存在失败'}`, { storyId: story.id });
                    if (!storyHostRun.allPassed) {
                      finish('verification_failed', `Story「${story.title}」宿主实跑验真失败。`);
                      return this.status(requirementId);
                    }
                    freshReq = this.service.store.get(requirementId);
                    const hasReportArtifact = freshReq.artifacts.some(a =>
                      a.stageId === stage.id && a.iteration === stage.iteration && a.applicable !== false && a.kind === 'test-report');
                    if (!hasReportArtifact && (stage.requiredArtifacts ?? []).includes('test-report')) {
                      extraArtifact = {
                        kind: 'test-report',
                        title: `${story.title} 宿主实跑验证报告`,
                        uri: storyHostRun.results[0]?.outputUri ?? `keystone:verify/${story.id}`,
                        content: JSON.stringify(storyHostRun.results, null, 2),
                      };
                    }
                  }
                }
              }

              try {
                const concluded = await this.service.mutate(entry, {
                  action: 'conclude_stage',
                  requirementId,
                  expectedRevision: freshReq.revision,
                  requestId: `cond-conclude:${runId}:${stage.id}:${freshReq.revision}`,
                  data: {
                    stageId: stage.id,
                    summary: `阶段「${stage.title}」所有任务已通过验收并汇总。`,
                    results: stageTasks.length ? `已验收任务：${stageTasks.map(t => t.title).join('、')}` : '已完成宿主验证。',
                    ...(extraArtifact ? { artifact: extraArtifact } : {}),
                  },
                }, actor, controller.signal);
                record.stepsCompleted++;
                didProgress = true;
                staleRetries = 0;
                this.recordTrace(entry, record, 'stage_concluded', `汇总并推进阶段「${stage.title}」`, { stageId: stage.id });
                if (record.mode === 'step' && concluded?.result?.entityType !== 'checkpoint') {
                  finish('step_complete', `已完成单步推进：结束阶段「${stage.title}」。`);
                  return this.status(requirementId);
                }
                break;
              } catch (cause) {
                if (['MISSING_ARTIFACT', 'CHECK_FAILED', 'STAGE_BLOCKED', 'DEPENDENCY_UNMET'].includes(cause?.code)) {
                  this.recordTrace(entry, record, 'stage_waiting_prerequisite', `阶段「${stage.title}」暂未自动收尾：${cause.message}`, { stageId: stage.id });
                  if (['MISSING_ARTIFACT', 'CHECK_FAILED'].includes(cause?.code) && !pendingManualStage) {
                    pendingManualStage = { stage, reason: cause.message };
                  }
                  continue;
                }
                throw cause;
              }
            }
            if (didProgress) continue;

            // Complete eligible Stories if all Story stages are terminal.
            const storyReq = this.service.store.get(requirementId);
            for (const story of storyReq.stories.filter(st => storyInScope(st.id) && st.status === 'active')) {
              if (record.stepsCompleted >= record.maxSteps) break;
              const stages = storyReq.stages.filter(s => s.storyId === story.id);
              if (!stages.length || !stages.every(s => stageSatisfied(storyReq, s))) continue;
              try {
                const fresh = this.service.store.get(requirementId);
                await this.service.mutate(entry, {
                  action: 'complete_story',
                  requirementId,
                  expectedRevision: fresh.revision,
                  requestId: `cond-story:${runId}:${story.id}:${fresh.revision}`,
                  data: { storyId: story.id, summary: `Story「${story.title}」已完成所有阶段并通过验证。` },
                }, actor, controller.signal);
                record.stepsCompleted++;
                didProgress = true;
                staleRetries = 0;
                this.recordTrace(entry, record, 'story_completed', `完成 Story「${story.title}」`, { storyId: story.id });
                break;
              } catch (cause) {
                if (['CHECK_FAILED', 'STAGE_BLOCKED', 'WORKSPACE_MISMATCH', 'DEPENDENCY_UNMET', 'NOT_INTEGRATED'].includes(cause?.code)) {
                  continue;
                }
                throw cause;
              }
            }
            if (didProgress) continue;

            if (pendingManualStage) {
              finish('needs_review', `阶段「${pendingManualStage.stage.title}」已完成可用步骤，需补充阶段检查或人工收尾：${pendingManualStage.reason}`);
            } else {
              finish('idle', '当前范围没有可继续自动推进的就绪任务或阶段。');
            }
            break;
          } catch (cause) {
            if (cause?.code === 'STALE_REVISION' && staleRetries < 5) {
              staleRetries++;
              continue;
            }
            throw cause;
          }
        }
      } catch (cause) {
        if (cause?.code === 'CANCELLED' || cause?.name === 'AbortError' || controller.signal.aborted || this.closing) {
          finish('cancelled', '自动推进已取消。');
        } else {
          finish('failed', cause?.message || String(cause));
        }
      } finally {
        callerSignal?.removeEventListener('abort', onCallerAbort);
      }
      return this.status(requirementId);
    })();

    record.promise = runPromise;
    return runPromise;
  }
}
