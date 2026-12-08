import { PUBLIC_ACTIONS } from './contracts.js';
import { clipBytes } from './insight.js';
export { clipBytes } from './insight.js';

export const QUERY_PARAMETERS = {
  type: 'object', additionalProperties: false,
  properties: {
    view: { type: 'string', enum: ['overview', 'requirement', 'context', 'history', 'events', 'relations', 'insight', 'readiness', 'workspaces', 'contract', 'templates', 'trace', 'artifact', 'attempt', 'report', 'conductor', 'diff', 'learning_proposal'], description: 'overview 获取工程摘要与计数（默认当前工作区、排除归档）；requirement 获取完整工程，context 获取责任边界，history 获取审计历史，events 获取领域事件，relations 分页查看语义关系（可按 kind/fromType/toType 过滤），insight 返回只读投影（graph/coverage/status/timeline），readiness 在可信调用上下文中返回当前有效计数及有限动作的首阻塞（可用 storyId/stageId/taskId 定位，查询不推进状态），workspaces 列出可筛选的工作区，trace 查看验收覆盖（行带 criterionId/criterionRevision；current 只表示检查记录当前，不等于验收通过），conductor 查看自动推进状态与审阅包，diff 查看绑定工作区真实 Git diff；contract 按 action 获取写入 schema。' },
    requirementId: { type: 'string' }, storyId: { type: 'string' }, stageId: { type: 'string', description: 'view=readiness 的精确阶段；与 taskId 互斥。' }, taskId: { type: 'string' },
    artifactId: { type: 'string' }, attemptId: { type: 'string' }, reportId: { type: 'string' },
    kind: { type: 'string', enum: ['depends_on', 'implements', 'references', 'contract_with', 'blocks', 'supersedes'] },
    fromType: { type: 'string', enum: ['requirement', 'story', 'task', 'criterion', 'verification'] },
    toType: { type: 'string', enum: ['requirement', 'story', 'task', 'criterion', 'verification'] },
    workspaceRoot: { type: 'string', description: 'view=overview 时按绝对工作区路径筛选；省略则使用调用会话的当前工作区。' },
    workspaceId: { type: 'string', description: 'view=diff 时可选指定绑定工作区 ID。' },
    path: { type: 'string', description: 'view=diff 时可选指定单个已变更文件相对路径，按需拉取完整 diff。' },
    scope: { type: 'string', enum: ['workspace', 'all'], description: 'view=overview 的范围；默认 workspace，all 表示不按工作区筛选。' },
    archive: { type: 'string', enum: ['exclude', 'include', 'only'], description: 'view=overview 的归档筛选；默认 exclude，only 只看已归档。' },
    status: { type: 'string', enum: ['active', 'paused', 'delivered', 'cancelled'], description: 'view=overview 的工程状态筛选。' },
    action: { type: 'string', description: 'view=contract 时指定需要了解的业务动作。' },
    offset: { type: 'integer', minimum: 0, description: '续页偏移，从上次 nextOffset 继续。' },
    limit: { type: 'integer', minimum: 1, maximum: 100, default: 50 },
    parts: { type: 'array', items: { type: 'string', enum: ['summary', 'status', 'graph', 'coverage', 'timeline'] }, minItems: 1, uniqueItems: true, description: 'view=insight 时按节返回；省略返回全部。' },
  }, required: ['view'],
};

export const MUTATE_PARAMETERS = {
  type: 'object', additionalProperties: false,
  properties: {
    action: { type: 'string', enum: [...PUBLIC_ACTIONS] },
    requirementId: { type: 'string', description: '新建需求时不传；其他操作来自查询结果。' },
    expectedRevision: { type: 'integer', minimum: 1, description: '新建可不传；若工具传输要求占位，填 1。其他写入使用最近读取的 revision，冲突后先重读。' },
    requestId: { type: 'string', description: '每个新业务意图使用唯一标识；结果不明或重试保留同一标识，不盲换 key。' },
    projection: { type: 'string', enum: ['full', 'compact'], description: 'compact 只回 requirementId、revision 与变更实体，省略完整 requirement；默认 full。' },
    data: { type: 'object', additionalProperties: true, description: '动作参数；先用 keystone_query view=contract action=所选动作取得精确 schema。' },
  }, required: ['action', 'requestId', 'data'],
};

export const STORAGE_PARAMETERS = {
  type: 'object', additionalProperties: false,
  properties: {
    action: { type: 'string', enum: ['inspect', 'import'], description: 'inspect 检查当前主会话工作区的旧库；import 复制所选快照到 HOME，保留原件。' },
    expectedFingerprint: { type: 'string', description: 'import 必填，使用 inspect 返回的 64 位指纹；inspect 可省略或留空。源改变、活跃执行或 ID/请求冲突会拒绝导入。' },
  }, required: ['action'],
};

export const RUN_PARAMETERS = {
  type: 'object', additionalProperties: false,
  properties: {
    action: { type: 'string', enum: ['dispatch', 'cancel', 'reconcile', 'wait', 'verify', 'autopilot', 'autopilot_stop'] },
    requirementId: { type: 'string' },
    expectedRevision: { type: 'integer', minimum: 1, description: 'dispatch/cancel/reconcile 使用当前 revision；wait/verify/autopilot/autopilot_stop 可省略。' },
    requestId: { type: 'string', description: 'dispatch/cancel/reconcile 必填且重试沿用；wait/verify/autopilot/autopilot_stop 可省略。' },
    data: {
      type: 'object', additionalProperties: false,
      properties: {
        taskId: { type: 'string', description: 'dispatch 必填。' },
        attemptId: { type: 'string', description: 'cancel 必填；reconcile 不传时核对本需求所有未确定尝试。' },
        afterRevision: { type: 'integer', minimum: 0, description: 'wait 必填，等待此 revision 之后的新事实。' },
        timeoutMs: { type: 'integer', minimum: 0, maximum: 600000, description: 'wait 最长 30000ms；verify 命令超时 1000-600000ms。' },
        targetType: { type: 'string', enum: ['task', 'stage', 'story', 'requirement', 'integration'], description: 'verify 必填目标类型。' },
        targetId: { type: 'string', description: 'verify 必填目标标识。' },
        check: { type: 'string', description: 'verify 可选验收项名称。' },
        criterionId: { type: 'string', description: 'verify 可选精确 criterionId。' },
        command: { type: 'string', description: 'verify 可选单条命令；省略时执行目标声明的 verifyCommands。' },
        args: { type: 'array', items: { type: 'string' }, description: 'verify 可选参数数组；省略时通过 shell 执行 command。' },
        storyId: { type: 'string', description: 'autopilot 可选限定单个 Story。' },
        mode: { type: 'string', enum: ['step', 'until_checkpoint'], description: 'autopilot 模式：step 或 until_checkpoint（默认）。' },
        maxSteps: { type: 'integer', minimum: 1, maximum: 50, description: 'autopilot 单轮最大步数上限（默认 20）。' },
        maxRetries: { type: 'integer', minimum: 0, maximum: 5, description: 'autopilot 验证/评审失败后自动重做次数上限（默认 2）。' },
        autoProvisionWorktree: { type: 'boolean', description: 'autopilot 是否自动创建并绑定缺失的 Story worktree（默认 true）。' },
        autoReview: { type: 'boolean', description: 'autopilot 是否自动拉起独立只读 Diff Reviewer 验收（默认 true）。' },
        verifyCommand: { type: 'string', description: 'autopilot 在任务未声明 verifyCommands 时的兜底验证命令。' },
        verifyTimeoutMs: { type: 'integer', minimum: 1000, maximum: 600000, description: 'autopilot 兜底验证命令超时。' },
        complexityTier: { type: 'string', enum: ['fast', 'standard', 'teamwork'], description: 'autopilot 复杂度档位：fast（跳过自动 Diff 审查，实跑验证通过后停在 needs_review 待验收）/ standard（默认双席位）/ teamwork（全阶段专家团）。' },
        seat: {
          type: 'object', additionalProperties: false, description: 'dispatch 可选异构执行席位覆盖（按宿主 spawn 能力生效）。',
          properties: { agentPreset: { type: 'string' }, provider: { type: 'string' }, model: { type: 'string' }, thinkingLevel: { type: 'string' }, reasoningEffort: { type: 'string' } },
        },
        workerSeat: {
          type: 'object', additionalProperties: false, description: 'autopilot 可选执行专家席位覆盖。',
          properties: { agentPreset: { type: 'string' }, provider: { type: 'string' }, model: { type: 'string' }, thinkingLevel: { type: 'string' }, reasoningEffort: { type: 'string' } },
        },
        reviewerSeat: {
          type: 'object', additionalProperties: false, description: 'autopilot 可选独立评审员异构席位覆盖（避免同模型盲区）。',
          properties: { agentPreset: { type: 'string' }, provider: { type: 'string' }, model: { type: 'string' }, thinkingLevel: { type: 'string' }, reasoningEffort: { type: 'string' } },
        },
        runId: { type: 'string', description: 'autopilot_stop 可选运行 ID。' },
      },
    },
  }, required: ['action', 'requirementId', 'data'],
};

function toolRequest(type, args) {
  const request = { ...args, type };
  if (type === 'storage' && args.action === 'inspect' && request.expectedFingerprint === '') delete request.expectedFingerprint;
  const optionalIds = type === 'query' ? ['requirementId', 'storyId', 'stageId', 'taskId', 'artifactId', 'attemptId', 'reportId', 'action', 'kind', 'fromType', 'toType', 'workspaceRoot', 'workspaceId', 'path', 'scope', 'archive', 'status']
    : type === 'mutate' && args.action === 'create_requirement' ? ['requirementId']
      : type === 'run' && ['wait', 'verify', 'autopilot', 'autopilot_stop'].includes(args.action) ? ['requestId'] : [];
  for (const key of optionalIds) if (request[key] === '') delete request[key];
  if (type === 'mutate' && args.action === 'create_requirement' && request.expectedRevision === 1) delete request.expectedRevision;
  if (type === 'run' && ['wait', 'verify', 'autopilot', 'autopilot_stop'].includes(args.action) && request.expectedRevision === 0) {
    delete request.expectedRevision;
  }
  if (type === 'run' && args.data && typeof args.data === 'object' && !Array.isArray(args.data)) {
    request.data = { ...args.data };
    for (const key of ['taskId', 'attemptId', 'targetType', 'targetId', 'check', 'criterionId', 'command', 'storyId', 'mode', 'verifyCommand', 'runId']) {
      if (request.data[key] === '') delete request.data[key];
    }
    if (args.action !== 'wait' && request.data.afterRevision === 0) delete request.data.afterRevision;
    if (args.action !== 'wait' && request.data.timeoutMs === 0) delete request.data.timeoutMs;
    if (request.data.maxSteps === 0) delete request.data.maxSteps;
    if (request.data.verifyTimeoutMs === 0) delete request.data.verifyTimeoutMs;
  }
  return request;
}

export function serializeReadinessText(envelope) {
  return JSON.stringify({ ...envelope, bounded: true,
    note: 'readiness 只反映本次观察；动作仍需原入口的权限、输入、宿主检查与 revision 校验。' }, null, 2);
}

/** Final HTTP body, including the original text field's second JSON escaping layer. */
export function serializeUiActionEnvelope(envelope) {
  return JSON.stringify({ ok: true, value: { result: { kind: 'success', text: JSON.stringify(envelope) } } });
}

export function modelText(value) {
  if (value.ok && value.result?.view === 'readiness') return serializeReadinessText(value);
  if (value.ok && value.result?.schemaVersion === 1 && value.result?.requirementId) {
    const model = value.result;
    let limits = { nodes: 120, edges: 240, coverage: 120, coveredBy: 20, scale: 1 };
    const clip = (text, max = 256) => clipBytes(text, Math.max(8, Math.floor(max * limits.scale)));
    const timelineRow = (event, minimal = false) => {
      const text = (value, max) => minimal ? (value == null ? null : '') : clip(value, max);
      const row = { seq: event.seq, eventId: event.eventId, type: event.type, action: event.action ?? null,
        revision: event.revision, occurredAt: event.occurredAt, recordedAt: event.recordedAt, actor: event.actor,
        entityType: event.entityType, entityId: event.entityId, reason: text(event.reason, 256),
        reasonBytes: event.reason == null ? 0 : Buffer.byteLength(String(event.reason)),
        reasonTruncated: text(event.reason, 256) !== (event.reason ?? null) };
      if (event.description) {
        row.description = { ...event.description, titleAtEvent: text(event.description.titleAtEvent, 256),
          summaryAtEvent: text(event.description.summaryAtEvent, 512) };
        row.descriptionTruncation = Object.fromEntries(['titleAtEvent', 'summaryAtEvent'].map(key => [key, {
          totalBytes: event.descriptionTruncation?.[key]?.totalBytes ?? Buffer.byteLength(event.description[key] ?? ''),
          truncated: Boolean(event.descriptionTruncation?.[key]?.truncated) || row.description[key] !== event.description[key],
        }]));
      }
      if (event.refs) {
        const items = event.refs.items.slice(0, minimal ? 0 : Math.max(1, Math.floor(20 * limits.scale)))
          .map(ref => ({ ...ref, title: clip(ref.title),
            titleTruncated: ref.titleTruncated || clip(ref.title) !== ref.title }));
        row.refs = { ...event.refs, items, truncated: event.refs.truncated || items.length < event.refs.total };
      }
      return row;
    };
    const build = current => {
      const result = { ...model };
      if (model.status !== undefined) {
        result.status = { ...model.status, ...(model.status.delivery ? { delivery: { ...model.status.delivery,
          target: clip(model.status.delivery.target, 512) } } : {}) };
      }
      if (model.graph !== undefined) {
        const nodes = model.graph.nodes.slice(0, current.nodes).map(item => ({ id: item.id, type: item.type,
          title: clip(item.title), status: item.status, version: item.version, parentId: item.parentId,
          ownerType: item.ownerType, kind: item.kind }));
        const ids = new Set(nodes.map(item => item.id));
        const edges = [];
        for (const edge of model.graph.edges) {
          if (edges.length >= current.edges) break;
          if (!ids.has(edge.from) || !ids.has(edge.to)) continue;
          edges.push({ id: edge.id, kind: edge.kind, from: edge.from, to: edge.to, status: edge.status,
            condition: edge.condition?.stageKey ? { stageKey: clip(edge.condition.stageKey) } : null,
            reason: clip(edge.reason), revision: edge.revision, fromType: edge.fromType, toType: edge.toType,
            derived: edge.derived });
        }
        result.graph = { ...model.graph, nodes, edges,
          nodesTruncated: nodes.length < model.graph.nodes.length,
          edgesTruncated: edges.length < model.graph.edges.length };
      }
      if (model.coverage !== undefined) {
        const coverage = model.coverage.slice(0, current.coverage).map(row => ({ criterionId: row.criterionId,
          criterionRevision: row.criterionRevision, scope: row.scope, targetId: row.targetId, storyId: row.storyId,
          taskId: row.taskId, check: clip(row.check, 512), checkTruncated: row.checkTruncated || clip(row.check, 512) !== row.check,
          result: row.result, current: row.current, basis: row.basis, verificationId: row.verificationId,
          verifiedVersion: row.verifiedVersion, currentVersion: row.currentVersion, targetStatus: row.targetStatus,
          coveredBy: (row.coveredBy ?? []).slice(0, current.coveredBy).map(item => ({ type: item.type, id: item.id,
            title: clip(item.title), status: item.status })), coveredByTruncated: (row.coveredBy ?? []).length > current.coveredBy }));
        result.coverage = coverage;
        result.coverageTruncated = coverage.length < model.coverage.length;
      }
      if (model.timeline !== undefined) {
        result.timeline = model.timeline.map(event => timelineRow(event));
      }
      return { result, text: JSON.stringify({ ...value, result, bounded: true,
        note: 'insight 只返回请求的节并截断大对象；大量对象用 requirement、relations、trace、events 查询。' }, null, 2) };
    };
    let rendered = build(limits);
    while (Buffer.byteLength(rendered.text) > 128 * 1024 && (limits.nodes > 10 || limits.edges > 20 || limits.coverage > 10 || limits.coveredBy > 1)) {
      limits = { ...limits, nodes: Math.max(10, Math.floor(limits.nodes / 2)), edges: Math.max(20, Math.floor(limits.edges / 2)),
        coverage: Math.max(10, Math.floor(limits.coverage / 2)), coveredBy: Math.max(1, Math.floor(limits.coveredBy / 2)) };
      rendered = build(limits);
    }
    while (Buffer.byteLength(rendered.text) > 128 * 1024 && limits.scale > 0.0625) {
      limits = { ...limits, scale: limits.scale / 2 };
      rendered = build(limits);
    }
    if (Buffer.byteLength(rendered.text) > 128 * 1024) {
      const minimal = { ...model };
      if (model.status !== undefined) minimal.status = { ...model.status, ...(model.status.delivery
        ? { delivery: { ...model.status.delivery, target: clipBytes(model.status.delivery.target, 256) } } : {}) };
      if (model.graph !== undefined) minimal.graph = { ...model.graph, nodes: [], edges: [], nodesTruncated: true, edgesTruncated: true };
      if (model.coverage !== undefined) { minimal.coverage = []; minimal.coverageTruncated = true; }
      if (model.timeline !== undefined) minimal.timeline = model.timeline.map(event => timelineRow(event, true));
      rendered = { result: minimal, text: JSON.stringify({ ...value, result: minimal, bounded: true,
        note: 'insight 超出投影上限，已降级为摘要与精简时间线；文本与引用裁剪见 totalBytes/total/truncated，用原事件页查询详情。' }) };
    }
    // Identities and page membership are never shortened to fit. An irreducible
    // envelope must fail explicitly instead of pretending to be a bounded page.
    if (Buffer.byteLength(rendered.text) > 128 * 1024) return JSON.stringify({ ok: false,
      error: { code: 'INPUT_TOO_LARGE', message: 'insight 的事件标识或外层数据仍超出投影上限；请缩小 limit 或 parts。',
        details: { requirementId: model.requirementId, detailQuery: { view: 'insight', requirementId: model.requirementId,
          parts: ['timeline'], offset: model.summary?.events?.offset ?? model.timeline?.[0]?.refs?.detailQuery?.offset ?? 0, limit: 1 } } } });
    return rendered.text;
  }
  if (value.ok && Array.isArray(value.result?.relations)) {
    const page = value.result;
    const short = (text, max = 256) => text == null ? null : String(text).slice(0, max);
    const compact = page.relations.slice(0, 100).map(relation => ({ id: relation.id, kind: relation.kind,
      from: { type: relation.from?.type, id: short(relation.from?.id), title: short(relation.from?.title) },
      to: { type: relation.to?.type, id: short(relation.to?.id), title: short(relation.to?.title) },
      status: relation.status, revision: relation.revision, condition: relation.condition, reason: short(relation.reason) }));
    return JSON.stringify({ ok: true, requirementId: value.requirementId, revision: value.revision,
      result: { ...page, relations: compact }, bounded: true,
      note: '关系只返回摘要；from/to 标题用于定位，完整对象用 requirement 查询。' }, null, 2);
  }
  if (value.ok && Array.isArray(value.result?.events)) {
    const page = value.result;
    const clip = text => { const value = String(text ?? ''); return { text: value.slice(0, 256), truncated: value.length > 256 }; };
    const short = (text, max = 256) => text == null ? null : String(text).slice(0, max);
    const compact = page.events.map(event => {
      const reason = event.payload?.reason;
      const clipped = reason == null ? null : clip(reason);
      return { seq: event.seq, eventId: short(event.eventId, 128), revision: event.revision,
        type: short(event.type, 128), actor: { kind: event.actor?.kind, sessionId: short(event.actor?.sessionId) },
        occurredAt: short(event.occurredAt, 64), recordedAt: short(event.recordedAt, 64), correlationId: short(event.correlationId),
        causationId: short(event.causationId), idempotencyKey: short(event.idempotencyKey), schemaVersion: event.schemaVersion,
        payload: { action: short(event.payload?.action, 128), entityType: short(event.payload?.entityType, 64), entityId: short(event.payload?.entityId),
          reason: clipped?.text ?? null, reasonTruncated: clipped?.truncated ?? false,
          hasBefore: Boolean(event.payload?.before), hasAfter: Boolean(event.payload?.after) } };
    });
    return JSON.stringify({ ok: true, requirementId: value.requirementId, revision: value.revision,
      result: { ...page, events: compact },
      bounded: true, note: '事件时间线只返回摘要；before/after 实体与超长 reason 不展开，避免把执行快照带进上下文。' }, null, 2);
  }
const MAX_MODEL_BYTES = 128 * 1024;

function clipDiffList(diffs, { maxItems = 10, diffBytes = 4096, statBytes = 1024, maxFiles = 25 } = {}) {
  return (diffs ?? []).slice(0, maxItems).map(item => ({
    ...item,
    ...(typeof item.diff === 'string' ? { diff: clipBytes(item.diff, diffBytes), diffTruncated: true } : {}),
    ...(typeof item.stat === 'string' ? { stat: clipBytes(item.stat, statBytes) } : {}),
    ...(Array.isArray(item.changedFiles) ? { changedFiles: item.changedFiles.slice(0, maxFiles) } : {}),
  }));
}

function compactConductorValue(conductor, { traceCount = 15, maxItems = 8, diffBytes = 2048, statBytes = 1024, summaryBytes = 1024 } = {}) {
  if (!conductor) return null;
  const packet = conductor.checkpointPacket ? {
    ...conductor.checkpointPacket,
    reportSummary: conductor.checkpointPacket.reportSummary ? clipBytes(conductor.checkpointPacket.reportSummary, summaryBytes) : null,
    visualBrief: maxItems >= 3 ? conductor.checkpointPacket.visualBrief ?? null : null,
    diffs: clipDiffList(conductor.checkpointPacket.diffs, { maxItems, diffBytes, statBytes }),
    hostVerifications: (conductor.checkpointPacket.hostVerifications ?? []).slice(0, 20).map(v => ({
      ...v,
      evidence: clipBytes(v.evidence, 512),
      hostProof: v.hostProof ? { command: clipBytes(v.hostProof.command, 256), exitCode: v.hostProof.exitCode, outputSha256: v.hostProof.outputSha256 } : null,
    })),
    taskReviews: (conductor.checkpointPacket.taskReviews ?? []).slice(0, 20).map(r => ({
      ...r,
      summary: clipBytes(r.summary, 512),
    })),
  } : null;
  return {
    ...conductor,
    message: clipBytes(conductor.message, 1024),
    trace: (conductor.trace ?? []).slice(-traceCount).map(t => ({ ...t, detail: clipBytes(t.detail, 512) })),
    checkpointPacket: packet,
  };
}

function fitWithinModelLimit(buildEnvelope) {
  const levels = [
    { maxItems: 20, diffBytes: 8192, statBytes: 2048, maxFiles: 50, traceCount: 15, summaryBytes: 2048 },
    { maxItems: 8, diffBytes: 2048, statBytes: 1024, maxFiles: 20, traceCount: 10, summaryBytes: 1024 },
    { maxItems: 3, diffBytes: 512, statBytes: 256, maxFiles: 10, traceCount: 5, summaryBytes: 512 },
    { maxItems: 1, diffBytes: 0, statBytes: 128, maxFiles: 5, traceCount: 3, summaryBytes: 256 },
  ];
  for (const level of levels) {
    const text = JSON.stringify(buildEnvelope(level), null, 2);
    if (Buffer.byteLength(text) <= MAX_MODEL_BYTES) return text;
  }
  return JSON.stringify(buildEnvelope({ maxItems: 0, diffBytes: 0, statBytes: 0, maxFiles: 0, traceCount: 0, summaryBytes: 128 }), null, 2);
}

  if (value.ok && value.result?.view === 'conductor') {
    const text = JSON.stringify(value, null, 2);
    if (Buffer.byteLength(text) <= MAX_MODEL_BYTES) return text;
    return fitWithinModelLimit(opts => ({
      ...value,
      bounded: true,
      note: 'conductor 状态已按 128 KiB 上限裁剪；完整 diff 可按单个 storyId 使用 view=diff 查询。',
      result: { ...value.result, conductor: compactConductorValue(value.result.conductor, opts) },
    }));
  }
  if (value.ok && value.result?.view === 'diff') {
    const text = JSON.stringify(value, null, 2);
    if (Buffer.byteLength(text) <= MAX_MODEL_BYTES) return text;
    return fitWithinModelLimit(opts => ({
      ...value,
      bounded: true,
      note: 'diff 输出已按 128 KiB 上限裁剪；完整 diff 可在工作区目录查看或按单个 storyId 查询。',
      result: { ...value.result, diffs: clipDiffList(value.result.diffs, opts), totalDiffs: (value.result.diffs ?? []).length },
    }));
  }
  if (!value.ok || !value.result?.requirement) {
    const text = JSON.stringify(value, null, 2);
    if (!value.result?.requirements || Buffer.byteLength(text) <= 128 * 1024) return text;
    return JSON.stringify({ ...value, storage: { mode: value.storage?.mode, pathsOmitted: true },
      bounded: true, note: '总览默认只返回调用会话当前工作区且排除归档工程；用 scope=all、workspaceRoot、archive 或 status 调整范围。长摘要及路径已省略，用 requirement 查询对应工程详情。',
      result: { ...value.result, requirements: value.result.requirements.map(item => ({ id: item.id,
        title: String(item.title ?? '').slice(0, 128), status: item.status, revision: item.revision,
        counts: item.counts, project: { id: item.project?.id, mode: item.project?.mode, pathsOmitted: true } })) },
      detailQuery: { view: 'requirement', requirementId: '<project id>' },
    }, null, 2);
  }
  const requirement = value.result.requirement;
  const compact = {
    ...requirement,
    artifacts: requirement.artifacts.map(({ content, ...artifact }) => ({ ...artifact, hasContent: Boolean(content) })),
    attempts: requirement.attempts.map(({ inputContext, output, ...attempt }) => ({ ...attempt, hasOutput: Boolean(output) })),
  };
  const projected = { ...value, result: { ...value.result, requirement: compact },
    detailQueries: { artifact: { view: 'artifact', requirementId: requirement.id, artifactId: '<artifact id>' },
      attempt: { view: 'attempt', requirementId: requirement.id, attemptId: '<attempt id>' },
      task: { view: 'context', requirementId: requirement.id, taskId: '<task id>' } } };
  const text = JSON.stringify(projected, null, 2);
  if (Buffer.byteLength(text) <= 128 * 1024) return text;
  const label = text => String(text ?? '').slice(0, 256);
  const entity = value.result.entity;
  const metadata = entity ? Object.fromEntries(['id', 'taskId', 'storyId', 'stageId', 'childSessionId',
    'status', 'version', 'revision', 'decision', 'reportId', 'reportVersion', 'stopReason',
    'executionMode', 'workflowRunId', 'teamTaskId', 'delegationReason', 'coordinationError']
    .filter(key => entity[key] === null || ['string', 'number', 'boolean'].includes(typeof entity[key]))
    .map(key => [key, typeof entity[key] === 'string' ? label(entity[key]) : entity[key]])) : null;
  const compactConductor = value.result.conductor
    ? compactConductorValue(value.result.conductor, { traceCount: 10, maxItems: 3, diffBytes: 1024, statBytes: 512, summaryBytes: 512 })
    : null;
  const compactVerify = typeof value.result.allPassed === 'boolean' ? {
    allPassed: value.result.allPassed,
    results: (value.result.results ?? []).slice(0, 20).map(r => ({
      verificationId: r.verificationId,
      check: label(r.check),
      passed: r.passed,
      exitCode: r.exitCode,
      timedOut: r.timedOut,
      durationMs: r.durationMs,
      sha256: r.sha256,
    })),
  } : null;
  return JSON.stringify({
    ok: true, projectRoot: value.projectRoot, project: value.project, storage: value.storage,
    capabilities: value.capabilities, requirementId: requirement.id, revision: requirement.revision,
    bounded: true, note: '工程较大，以下只显示对象目录前 20 项和缩略标题；使用 context + taskId/storyId 获取完整责任边界，详情用对应 id 查询。',
    result: { title: label(requirement.title), status: requirement.status, intentAccepted: value.result.intentAccepted,
      ...(compactConductor ? { conductor: compactConductor } : {}),
      ...(compactVerify ?? {}),
      stories: requirement.stories.slice(0, 20).map(({ id, title, status }) => ({ id, title: label(title), status })),
      tasks: requirement.tasks.slice(0, 20).map(({ id, title, status, storyId }) => ({ id, title: label(title), status, storyId })),
      stages: (requirement.stages ?? []).slice(0, 20).map(({ id, stageKey, title, storyId, status, optional, dependsOn, contentVersion, evidenceVersion, requiredArtifacts, checks }) => ({
        id, stageKey, title: label(title), storyId, status, optional, dependsOn, contentVersion, evidenceVersion,
        requiredArtifacts, checks: (checks ?? []).map(label) })),
      counts: { stories: requirement.stories.length, tasks: requirement.tasks.length, stages: (requirement.stages ?? []).length,
        artifacts: requirement.artifacts.length, attempts: requirement.attempts.length },
      ...(metadata ? { entity: metadata, entityType: value.result.entityType } : {}),
    }, detailQueries: projected.detailQueries,
  }, null, 2);
}

export function registerTools(ctx, service) {
  const definitions = [
    { name: 'keystone_query', type: 'query', parameters: QUERY_PARAMETERS,
      description: '查询 Keystone 工程事实、Story 责任边界、证据、历史或动作契约。未用可选标识可省略或留空。大工程使用上下文/对象详情和续页，不把执行状态当验收结论。' },
    { name: 'keystone_mutate', type: 'mutate', parameters: MUTATE_PARAMETERS,
      description: '规划工程、登记成果与验证、提交汇报并请求确定性推进。人工确认和负责人移交仅供真实用户命令，不可由 Agent 代办。' },
    { name: 'keystone_storage', type: 'storage', parameters: STORAGE_PARAMETERS,
      description: '检查当前主会话工作区的旧版 Keystone 数据，或按指纹显式复制到 HOME。保留源数据，返回工程 ID；不改负责人和验收结论。' },
    { name: 'keystone_run', type: 'run', parameters: RUN_PARAMETERS,
      description: '在已核对工作区派发原生专家、运行宿主实跑门禁（verify）或一键自动推进到人工节点（autopilot/autopilot_stop）；也可取消、核对或等待受管尝试。未用 data 标识可留空，未用数字填 0。派发接纳和 Team 完成不等于任务验收；取消请求不证明停止，未知运行核对前不得重发。' },
  ];
  return definitions.map(definition => ctx.tools.register({
    name: definition.name, description: definition.description, parameters: definition.parameters,
    output: { schema: { type: 'object', additionalProperties: true },
      render(args, value) { return [{ type: 'text', text: modelText(value) }]; } },
    async execute(args, exec) {
      if (!exec.agent) return { ok: false, error: { code: 'FORBIDDEN', message: 'Keystone 操作需要明确的调用会话。', details: {} } };
      return service.handle(exec.agent, toolRequest(definition.type, args), 'agent', { signal: exec.signal });
    },
    isConcurrencySafe: () => definition.type === 'query',
    presentCall(args) { return { card: 'generic', title: definition.name,
      kind: definition.type === 'query' || (definition.type === 'storage' && args.action === 'inspect') ? 'read' : 'execute', rawInput: args }; },
  }));
}

export const KEYSTONE_PROMPT = `Keystone keeps engineering records in DSH HOME. Project IDs retain their execution-workspace bindings independently of data paths. Query the overview for summaries and scoped context for facts; overview defaults to the calling workspace and excludes archived projects, so pass scope=all, workspaceRoot, archive or status only when the wider scope is intended. Use view=workspaces to discover workspace candidates. Importing an old workspace snapshot is explicit. A Story is a scoped deliverable, not an agent session or a worktree. Recover its saved context before coordinating work. Keep plan, execution, acceptance, integration, and delivery facts distinct. Prefer the low-ceremony host workflows to avoid spending context on state bookkeeping: use provision_workspace to create and bind a Story Git worktree automatically, declare verifyCommands on requirements/stories/tasks so keystone_run action=verify executes real commands and records tamper-proof host_run proof anchored to gitHead, use conclude_stage (including an optional structured visualBrief with headline, architecture/causal/flow nodes+edges, causalLinks, and spine so humans grasp non-code stage designs at a glance; Keystone synthesizes a factual brief automatically when omitted) to atomically register an optional artifact + freeze report + advance_stage, declare ownedPaths/forbiddenPaths on tasks to enable safe parallel writers and automatic scope-violation gates, use scaffold_audit to fan out parallel read-only discovery probes on unfamiliar codebases, and use keystone_run action=autopilot (with optional heterogeneous workerSeat/reviewerSeat) to drive ready stages/tasks/host-verification/diff-review up to human checkpoints. Dispatched specialist children do NOT need to call register_artifact or submit_task for normal completion because the Host captures their output, Git diff, and submission automatically. Use keystone_run dispatch for managed expert tasks: it uses native Workflow agent() when available at the verified caller directory, otherwise exact-directory spawn, and connects the user's enabled Agent Team board. Read the attempt's executionMode, workflowRunId, teamTaskId and coordinationError; capability availability does not prove an applicable directory, completed execution or acceptance. Do not duplicate a managed delegation with a separate workflow or teammate. For an automatically assigned Team task, read and confirm ownership instead of claiming it again; do not take back a human reassignment. Team completion is coordination only. A contract check cannot be marked not applicable; skip an optional stage as a whole with a reason instead. Semantic relations are first-class: use add_relation for implements coverage from a Story/Task to a requirement criterion, references/contract_with/blocks/supersedes; use add_dependency only for structural depends_on. Acceptance and quality criteria have stable criterionId values; pass criterionId when recording verification, especially when the same text appears more than once. When renaming criteria on update, align acceptanceIds/qualityCheckIds with the text to keep identity; otherwise old evidence becomes stale. Record every verification with its honest basis: agent_report for a claim, tool_run for an executed command, host_run (runtime-only via keystone_run verify) for host-verified command proof, ci_run for CI, review for independent review, user_acceptance only from a real user command, external_record for another system. Preserve neighboring Story responsibilities and report cross-boundary issues to the current leader. Quickstart may pass initialStories to create_requirement only after the draft is confirmed; do not create Tasks or user acceptance during analysis.`;
