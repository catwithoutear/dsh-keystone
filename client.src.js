window.__ModuleLoader__.load({
  id: 'dsh-keystone',
  factory(require) {
    'use strict';
    const React = require('react');
    const h = React.createElement;
    const NS = 'keystone';

    // This JSON-only table also owns the exported locale resources. No runtime fetch is needed.
    const MESSAGES = /* KEYSTONE_MESSAGES_START */ {
      "meta.title": [
            "DSH Keystone",
            "DSH Keystone"
      ],
      "meta.description": [
            "Engineering collaboration and delivery workbench.",
            "拱心石·工程协作与交付工作台"
      ],
      "title": [
            "Keystone",
            "拱心石"
      ],
      "subtitle": [
            "Engineering records, evidence and checkpoints",
            "工程有记录，推进有依据"
      ],
      "back": [
            "Back to conversation",
            "返回会话"
      ],
      "refresh": [
            "Refresh",
            "刷新"
      ],
      "loading": [
            "Loading saved records…",
            "正在读取工程记录…"
      ],
      "busy": [
            "An operation is in progress",
            "操作进行中"
      ],
      "disabledRebase": [
            "The captured revision changed; review the new snapshot first.",
            "捕获版本已变化，请先核对新快照。"
      ],
      "disabledContext": [
            "This action lacks a complete context and cannot be submitted.",
            "当前上下文不完整，无法提交。"
      ],
      "disabledStale": [
            "The captured revision is stale; refresh or rebind before submitting.",
            "捕获版本已过期，请刷新或重新绑定后再提交。"
      ],
      "saving": [
            "Submitting…",
            "正在提交…"
      ],
      "saved": [
            "Operation recorded. Completion still depends on the applicable checks.",
            "操作已记录；是否完成仍以适用检查为准。"
      ],
      "dispatched": [
            "Execution has been arranged. Its result will still require acceptance.",
            "已安排执行，成果返回后仍需验收。"
      ],
      "cancelRequested": [
            "Stop intent recorded. Delivery and termination still require current evidence.",
            "停止意图已保存；请求送达及实际结束仍须以最新事实为准。"
      ],
      "observationRequested": [
            "Execution check requested; inspect its current status.",
            "已请求核对执行，请查看最新状态。"
      ],
      "overview": [
            "All projects",
            "全部工程"
      ],
      "newRequirement": [
            "New project",
            "新建工程"
      ],
      "emptyProject": [
            "Start your first project",
            "创建第一个工程"
      ],
      "noSession": [
            "Open a workspace conversation to begin",
            "先打开目标工作区的会话"
      ],
      "sessionHelp": [
            "Return to the conversation and open or create one in the workspace you want to use. Then reopen Keystone.",
            "返回会话，在目标工作区打开或新建一个会话，再进入拱心石即可管理工程。"
      ],
      "projectRoot": [
            "Conversation workspace",
            "当前会话目录"
      ],
      "session": [
            "Calling session",
            "调用会话"
      ],
      "revision": [
            "Revision",
            "事务版本"
      ],
      "contentVersion": [
            "Content version",
            "成果版本"
      ],
      "evidenceVersion": [
            "Evidence version",
            "证据版本"
      ],
      "watching": [
            "Changes sync automatically",
            "工程变化会自动同步"
      ],
      "watchUnavailable": [
            "Live revision wait stopped. Refresh to reconnect; this does not mean execution finished.",
            "版本等待已停止；可刷新重连，这不表示执行已结束。"
      ],
      "watchTooFast": [
            "The revision wait returned without a change too quickly; automatic waiting has paused.",
            "版本等待过早返回且没有变化，已暂停自动等待。"
      ],
      "readOnly": [
            "Browse mode",
            "浏览模式"
      ],
      "unavailable": [
            "Unavailable",
            "不可用"
      ],
      "notAvailable": [
            "Not available",
            "不可用"
      ],
      "notRecorded": [
            "Not recorded",
            "未记录"
      ],
      "none": [
            "None",
            "无"
      ],
      "close": [
            "Close",
            "关闭"
      ],
      "cancel": [
            "Cancel editing",
            "取消编辑"
      ],
      "submit": [
            "Submit operation",
            "提交操作"
      ],
      "choose": [
            "Choose explicitly…",
            "请明确选择…"
      ],
      "allStories": [
            "All work",
            "全部工作"
      ],
      "sharedStages": [
            "Shared project work",
            "工程公共工作"
      ],
      "loadMore": [
            "Load more",
            "加载更多"
      ],
      "loaded": [
            "Loaded {loaded} / {total}",
            "已加载 {loaded} / {total}"
      ],
      "acceptedCount": [
            "Accepted {accepted} / {total} tasks",
            "任务已验收 {accepted} / {total}"
      ],
      "storyCount": [
            "{count} planned deliverables",
            "计划交付 {count} 项"
      ],
      "required": [
            "Required",
            "必需"
      ],
      "optional": [
            "Optional",
            "可选"
      ],
      "version": [
            "Version",
            "版本"
      ],
      "status": [
            "Status",
            "状态"
      ],
      "stories": [
            "Planned deliverables",
            "计划交付"
      ],
      "stages": [
            "Stages",
            "推进阶段"
      ],
      "tasks": [
            "Tasks",
            "任务"
      ],
      "evidence": [
            "Existing results",
            "已有成果"
      ],
      "reports": [
            "Reports",
            "汇报"
      ],
      "integration": [
            "Workspaces and integration",
            "工作区与集成"
      ],
      "history": [
            "Activity",
            "活动记录"
      ],
      "effectivePolicy": [
            "Effective acceptance policy",
            "生效的验收策略"
      ],
      "policyFrozen": [
            "The confirmation mode is fixed at creation; autonomous is not user approval.",
            "确认方式在创建时确定；自主推进不等于用户批准。"
      ],
      "flow": [
            "Flow template",
            "流程模板"
      ],
      "builtinFlow": [
            "Built-in flow (current version)",
            "内置流程（当前版本）"
      ],
      "customFlow": [
            "Replace with a data template",
            "替换为数据型模板"
      ],
      "flowHint": [
            "A custom template replaces the flow definition, not the runtime. Enter its complete data definition below.",
            "自定义模板只替换流程定义，不替换执行机制；请填写完整数据定义。"
      ],
      "templateDefinition": [
            "Template JSON definition",
            "模板 JSON 定义"
      ],
      "checkpointsHint": [
            "Choose stage keys. Each deliverable instance of a chosen key requires its own decision.",
            "按阶段 key 选择；同名交付项的阶段分别要求决定。"
      ],
      "everyStageHint": [
            "Every applicable stage waits for the user to decide on its current report.",
            "每个适用阶段都等待用户针对当前汇报作出决定。"
      ],
      "selectedStagesHint": [
            "Only explicitly selected stage keys require a user decision; choose them below.",
            "仅明确选中的阶段 key 要求用户决定；请在下方勾选阶段。"
      ],
      "autonomousHint": [
            "Stages still require reports and checks; automatic progression is not user approval.",
            "阶段仍须汇报和检查；自动推进不是用户批准。"
      ],
      "deliveryHint": [
            "Delivery never implies publish, push or merge.",
            "交付不隐含发布、推送或合并。"
      ],
      "linesHint": [
            "One item per line",
            "每行一项"
      ],
      "edit": [
            "Edit",
            "编辑"
      ],
      "details": [
            "Details",
            "详情"
      ],
      "advanced": [
            "Advanced operation",
            "高级操作"
      ],
      "advancedHint": [
            "Low-frequency operations use the live data schema. Review the action, captured revision, and JSON before submitting.",
            "低频操作使用当前数据 schema；提交前请检查动作、绑定版本与 JSON。"
      ],
      "friendlyMode": [
            "Use form",
            "使用表单"
      ],
      "jsonMode": [
            "Use schema-prefilled JSON",
            "使用 schema 预填 JSON"
      ],
      "schema": [
            "Action data schema",
            "动作数据 schema"
      ],
      "contractLoading": [
            "Loading the exact action contract…",
            "正在读取精确动作契约…"
      ],
      "contractUnavailable": [
            "The action contract is unavailable. Submission is disabled; no schema has been invented.",
            "动作契约不可用；已禁用提交，不会猜测 schema。"
      ],
      "resetDraft": [
            "Reset to captured data",
            "恢复为打开时的数据"
      ],
      "staleDraft": [
            "Saved facts changed while editing (draft revision {draft}, current {current}). Your unsent fields have been preserved.",
            "编辑期间事实已变化（草稿版本 {draft}，当前 {current}）；未提交字段已保留。"
      ],
      "rebase": [
            "I reviewed the new snapshot; use its revision",
            "我已核对新快照，改用当前版本"
      ],
      "rebaseRefreshed": [
            "Using revision {revision} and its current target directory; your entered fields are preserved.",
            "已采用事务版本 {revision} 及其当前目标目录；手写草稿已保留。"
      ],
      "rebaseCheckpointUnchanged": [
            "Using revision {revision}; the exact reviewed report binding remains unchanged.",
            "已采用事务版本 {revision}；仍绑定原先核对的确切汇报。"
      ],
      "rebaseTargetVersionChanged": [
            "Target content version changed from {before} to {after}. Check the evidence before submitting.",
            "目标成果版本已从 {before} 更新为 {after}；请核对证据后再提交。"
      ],
      "rebaseTargetMissing": [
            "The selected target no longer exists. Choose a current target before submitting.",
            "原目标已不存在；请先选择当前有效目标再提交。"
      ],
      "rebaseTargetVersionConflict": [
            "The draft contains a manually edited target version. Review it in advanced mode or reopen the form against the current target.",
            "草稿中的目标版本经过手动修改；请在高级模式核对该值，或按当前目标重新打开表单。"
      ],
      "checkpointReopenRequired": [
            "The reviewed report is no longer current. Close this form and review the new report before deciding.",
            "原先核对的汇报已失效；请关闭此表单，查看新汇报后再决定。"
      ],
      "capturedRevision": [
            "Captured revision",
            "绑定的事务版本"
      ],
      "explicitPolicy": [
            "Choose an acceptance policy explicitly.",
            "请明确选择验收策略。"
      ],
      "explicitCheckpoints": [
            "Choose at least one checkpoint stage key.",
            "请至少选择一个确认阶段 key。"
      ],
      "invalidJson": [
            "JSON could not be parsed",
            "无法解析 JSON"
      ],
      "invalidObject": [
            "Action data must be a JSON object.",
            "动作数据必须是 JSON 对象。"
      ],
      "requiredField": [
            "Required field: {field}",
            "必填字段：{field}"
      ],
      "unknownContract": [
            "Unsupported schema shape; inspect the schema and use advanced JSON for this field.",
            "该 schema 结构暂不支持表单；请检查 schema，并在高级 JSON 中填写此字段。"
      ],
      "errorRpc": [
            "Remote transport failure",
            "远程传输失败"
      ],
      "errorCommand": [
            "Command failure",
            "命令执行失败"
      ],
      "errorBusiness": [
            "Operation refused",
            "业务操作被拒绝"
      ],
      "errorProtocol": [
            "Unexpected response format",
            "响应格式异常"
      ],
      "errorLocal": [
            "Check the form",
            "请检查表单"
      ],
      "errorDetails": [
            "Error details",
            "错误详情"
      ],
      "uncertain": [
            "The operation outcome is unconfirmed. Refresh saved facts before deciding what to do. An explicit retry reuses the exact request and request ID; it does not create a new intent.",
            "操作结果尚未确认；请先刷新事实再决定后续处理。显式重试会复用原请求和 requestId，不创建新意图。"
      ],
      "retrySame": [
            "Retry the exact request",
            "重试原请求"
      ],
      "requestId": [
            "Request ID",
            "请求 ID"
      ],
      "pendingDecision": [
            "Stage report awaiting your confirmation",
            "阶段汇报待你确认"
      ],
      "decisionBinding": [
            "This decision is bound to the displayed checkpoint, report ID, and report version. The server rechecks content and evidence freshness.",
            "决定绑定当前显示的 checkpoint、汇报 ID 与汇报版本；服务端会重新检查成果与证据的新鲜度。"
      ],
      "reportsRequired": [
            "Reports, results and checks are separate facts; a finished run is not acceptance.",
            "汇报、成果与检查分别记录；运行结束不等于验收通过。"
      ],
      "noRows": [
            "No records in this scope",
            "此范围暂无记录"
      ],
      "stageScope": [
            "Stage scope",
            "阶段范围"
      ],
      "taskBoundary": [
            "Task boundary and inputs",
            "任务边界与输入"
      ],
      "adjacentDependencies": [
            "Adjacent responsibilities and dependencies",
            "相邻职责与依赖"
      ],
      "needsReassessment": [
            "Inputs changed; review them before continuing.",
            "输入已变化，请先重新核对。"
      ],
      "attempts": [
            "Execution history",
            "执行历史"
      ],
      "run": [
            "Start execution",
            "开始执行"
      ],
      "stop": [
            "Request stop",
            "请求停止"
      ],
      "reconcile": [
            "Check execution status",
            "核对运行状态"
      ],
      "executionUnavailable": [
            "Native execution is unavailable in this profile.",
            "当前 profile 的原生执行不可用。"
      ],
      "ownershipHeld": [
            "An active or unconfirmed attempt still owns this task. Do not dispatch another attempt.",
            "活跃或未确认结束的 执行记录 仍持有该任务责任，不得再次派发。"
      ],
      "fullOutput": [
            "Saved output and diagnostics",
            "已保存输出与诊断"
      ],
      "outputTruncated": [
            "The inline summary is truncated. The URI and digest identify the complete saved output.",
            "内联摘要已截断；完整输出见对应 URI 与摘要校验值。"
      ],
      "uriOnly": [
            "Registered local files can be read through the official file service using the current conversation’s permissions.",
            "已登记本地文件可通过正式文件服务读取，使用当前会话的原有文件权限。"
      ],
      "integrationHint": [
            "Existing workspaces only; Git checks are read-only.",
            "仅绑定已有工作区；Git 核对只读。"
      ],
      "addRow": [
            "Add row",
            "添加一项"
      ],
      "removeRow": [
            "Remove row",
            "移除此项"
      ],
      "action": [
            "Action",
            "动作"
      ],
      "scopeFilter": [
            "Visible scope",
            "显示范围"
      ],
      "policy.every_stage": [
            "User decision at every stage",
            "每个阶段由用户决定"
      ],
      "policy.selected_stages": [
            "User decision at selected stages",
            "选定阶段由用户决定"
      ],
      "policy.autonomous": [
            "Autonomous progression with checks",
            "通过检查后自主推进"
      ],
      "enum.documents": [
            "Documents or files",
            "文档或文件"
      ],
      "enum.review_branch": [
            "Reviewable branch",
            "可审查分支"
      ],
      "enum.pull_request": [
            "Pull request reference",
            "PR 引用"
      ],
      "enum.integrated_branch": [
            "Integrated branch",
            "已集成分支"
      ],
      "enum.release": [
            "Release record",
            "发布记录"
      ],
      "enum.approved": [
            "Approve the current report",
            "批准当前汇报"
      ],
      "enum.changes_requested": [
            "Request changes",
            "要求修改"
      ],
      "enum.deferred": [
            "Defer the decision",
            "暂缓决定"
      ],
      "enum.accepted": [
            "Accept",
            "验收通过"
      ],
      "enum.passed": [
            "Passed",
            "已通过"
      ],
      "enum.failed": [
            "Failed",
            "失败"
      ],
      "enum.not_run": [
            "Not run",
            "未运行"
      ],
      "enum.not_applicable": [
            "Not applicable (reason required)",
            "不适用（必须说明理由）"
      ],
      "enum.agent_report": [
            "Agent report",
            "Agent 自述"
      ],
      "enum.tool_run": [
            "Tool run",
            "工具执行"
      ],
      "enum.ci_run": [
            "CI run",
            "CI 运行"
      ],
      "enum.review": [
            "Review",
            "评审"
      ],
      "enum.user_acceptance": [
            "User acceptance",
            "用户验收"
      ],
      "enum.external_record": [
            "External record",
            "外部记录"
      ],
      "enum.host_run": [
            "Host verified",
            "宿主实跑验真"
      ],
      "enum.blocking": [
            "Blocking",
            "阻塞"
      ],
      "enum.advisory": [
            "Advisory",
            "建议"
      ],
      "enum.story": [
            "Planned deliverable",
            "计划交付"
      ],
      "enum.task": [
            "Task",
            "任务"
      ],
      "enum.stage": [
            "Stage",
            "阶段"
      ],
      "enum.requirement": [
            "Project",
            "工程"
      ],
      "enum.integration": [
            "Integration",
            "集成"
      ],
      "status.active": [
            "Active",
            "进行中"
      ],
      "status.paused": [
            "Paused",
            "已暂停"
      ],
      "status.delivered": [
            "Delivered",
            "已交付"
      ],
      "status.cancelled": [
            "Cancelled",
            "已取消"
      ],
      "status.planned": [
            "Planned",
            "待执行"
      ],
      "status.ready_for_integration": [
            "Ready for integration",
            "待集成"
      ],
      "status.completed": [
            "Completed",
            "已完成"
      ],
      "status.pending": [
            "Pending",
            "待开始"
      ],
      "status.waiting_confirmation": [
            "Waiting for confirmation",
            "待用户确认"
      ],
      "status.skipped": [
            "Skipped with an N/A report",
            "已按 N/A 汇报跳过"
      ],
      "status.running": [
            "Running",
            "运行中"
      ],
      "status.submitted": [
            "Submitted, not accepted",
            "已提交，尚未验收"
      ],
      "status.accepted": [
            "Accepted",
            "已验收"
      ],
      "status.dispatching": [
            "Dispatching",
            "正在派发"
      ],
      "status.cancelling": [
            "Stop requested",
            "已请求停止"
      ],
      "status.failed": [
            "Failed",
            "失败"
      ],
      "status.interrupted": [
            "Interrupted",
            "已中断"
      ],
      "status.unknown": [
            "Unknown; ownership retained",
            "未知；仍保留责任"
      ],
      "status.approved": [
            "Approved by user",
            "用户已批准"
      ],
      "status.changes_requested": [
            "Changes requested",
            "已要求修改"
      ],
      "status.deferred": [
            "Deferred",
            "已暂缓"
      ],
      "status.passed": [
            "Passed",
            "通过"
      ],
      "status.not_run": [
            "Not run",
            "未运行"
      ],
      "status.not_applicable": [
            "Not applicable",
            "不适用"
      ],
      "status.stale": [
            "Stale evidence",
            "证据已过期"
      ],
      "status.queued": [
            "Queued",
            "已入队"
      ],
      "status.integrated": [
            "Integration recorded",
            "已记录集成"
      ],
      "action.create_requirement": [
            "Create project",
            "新建工程"
      ],
      "action.update_requirement": [
            "Edit project information",
            "编辑工程信息"
      ],
      "action.add_story": [
            "Add deliverable",
            "添加交付项"
      ],
      "action.update_story": [
            "Edit deliverable scope",
            "编辑交付项范围"
      ],
      "action.add_dependency": [
            "Add dependency",
            "添加依赖"
      ],
      "action.add_relation": [
            "Add relation",
            "添加关系"
      ],
      "action.remove_relation": [
            "Remove relation",
            "移除关系"
      ],
      "action.add_task": [
            "New task",
            "新建任务"
      ],
      "action.update_task": [
            "Edit task",
            "编辑任务"
      ],
      "action.acknowledge_task": [
            "Review changed inputs",
            "核对新输入"
      ],
      "action.start_stage": [
            "Start stage",
            "开始阶段"
      ],
      "action.skip_stage": [
            "Request optional-stage skip",
            "申请跳过可选阶段"
      ],
      "action.reopen_stage": [
            "Reopen stage",
            "重新打开阶段"
      ],
      "action.refresh_stage": [
            "Refreeze stage report",
            "重新固化阶段汇报"
      ],
      "action.register_artifact": [
            "Register result",
            "登记成果"
      ],
      "action.record_verification": [
            "Record verification",
            "登记验证"
      ],
      "action.submit_task": [
            "Submit existing results",
            "提交已有成果"
      ],
      "action.review_task": [
            "Review and accept results",
            "任务验收"
      ],
      "action.report_stage": [
            "Submit stage report",
            "提交阶段汇报"
      ],
      "action.conclude_stage": [
            "Report and advance stage",
            "汇总并推进阶段"
      ],
      "action.advance_stage": [
            "Check and advance stage",
            "检查并推进阶段"
      ],
      "action.checkpoint_decide": [
            "Review report and confirm",
            "查看汇报并确认"
      ],
      "action.record_issue": [
            "Record issue",
            "登记问题"
      ],
      "action.resolve_issue": [
            "Resolve issue",
            "解决问题"
      ],
      "action.record_decision": [
            "Record coordination decision",
            "记录协调决定"
      ],
      "action.bind_workspace": [
            "Bind existing workspace",
            "绑定已有工作区"
      ],
      "action.provision_workspace": [
            "Create and bind worktree",
            "自动创建并绑定工作区"
      ],
      "action.queue_integration": [
            "Queue integration",
            "加入集成队列"
      ],
      "action.record_integration": [
            "Verify and record integration",
            "核对并记录集成"
      ],
      "action.complete_story": [
            "Record deliverable completion",
            "登记交付项完成"
      ],
      "action.deliver_requirement": [
            "Record delivery",
            "登记交付"
      ],
      "action.set_paused": [
            "Change project progress",
            "调整工程推进状态"
      ],
      "action.set_archived": [
            "Archive or unarchive project",
            "归档或取消归档工程"
      ],
      "action.cancel_task": [
            "Cancel task",
            "取消任务"
      ],
      "action.transfer_leader": [
            "Transfer leader session",
            "移交主会话"
      ],
      "field.title": [
            "Title",
            "标题"
      ],
      "field.goal": [
            "Goal",
            "目标"
      ],
      "field.scope": [
            "Scope",
            "范围"
      ],
      "field.nonGoals": [
            "Non-goals",
            "非目标"
      ],
      "field.acceptance": [
            "Acceptance criteria",
            "验收条件"
      ],
      "field.qualityChecks": [
            "Quality checks",
            "质量检查"
      ],
      "field.policy": [
            "Acceptance policy",
            "验收策略"
      ],
      "field.mode": [
            "Policy",
            "策略"
      ],
      "field.checkpoints": [
            "Stages requiring confirmation",
            "需用户确认的阶段"
      ],
      "field.delivery": [
            "Delivery target",
            "交付目标"
      ],
      "field.kind": [
            "Kind",
            "类型"
      ],
      "field.target": [
            "Target or reference",
            "目标或引用"
      ],
      "field.shared": [
            "Shared agreements",
            "共同约定"
      ],
      "field.content": [
            "Content",
            "内容"
      ],
      "field.template": [
            "Flow template",
            "流程模板"
      ],
      "field.reason": [
            "Reason",
            "原因"
      ],
      "field.impactStoryIds": [
            "Affected deliverables",
            "受影响的交付项"
      ],
      "field.unaffected": [
            "Unaffected deliverables with reasons",
            "不受影响的交付项及理由"
      ],
      "field.storyId": [
            "Planned deliverable",
            "所属计划交付"
      ],
      "field.stageId": [
            "Stage",
            "阶段"
      ],
      "field.taskId": [
            "Task",
            "任务"
      ],
      "field.required": [
            "Required for delivery",
            "交付必需"
      ],
      "field.dependencies": [
            "Dependencies",
            "依赖"
      ],
      "field.fromId": [
            "Blocked object",
            "被阻塞对象"
      ],
      "field.toId": [
            "Prerequisite object",
            "前置对象"
      ],
      "field.stageKey": [
            "Stage key",
            "阶段 key"
      ],
      "field.inputs": [
            "Inputs",
            "输入"
      ],
      "field.outputs": [
            "Expected output",
            "计划输出"
      ],
      "field.assignee": [
            "Responsible session",
            "负责人会话"
      ],
      "field.readOnly": [
            "Read-only task",
            "只读任务"
      ],
      "field.uri": [
            "Result URI or path",
            "成果 URI 或路径"
      ],
      "field.supersedes": [
            "Replaces result",
            "替代的成果"
      ],
      "field.targetType": [
            "Verification target type",
            "验证对象类型"
      ],
      "field.targetId": [
            "Verification target",
            "验证对象"
      ],
      "field.targetVersion": [
            "Verified content version",
            "被验证的成果版本"
      ],
      "field.check": [
            "Check or criterion",
            "检查或条件"
      ],
      "field.result": [
            "Result",
            "结果"
      ],
      "field.evidence": [
            "Evidence",
            "证据"
      ],
      "field.basis": [
            "Evidence basis",
            "证据来源"
      ],
      "field.summary": [
            "Summary",
            "摘要"
      ],
      "field.artifactIds": [
            "Results",
            "成果"
      ],
      "field.attemptId": [
            "Attempt",
            "执行记录"
      ],
      "field.decision": [
            "Decision",
            "决定"
      ],
      "field.checks": [
            "Criterion-by-criterion review",
            "逐项检查结论"
      ],
      "field.criterion": [
            "Criterion",
            "条件"
      ],
      "field.results": [
            "Results",
            "成果说明"
      ],
      "field.verificationIds": [
            "Verification records",
            "验证记录"
      ],
      "field.risks": [
            "Risks",
            "风险"
      ],
      "field.nextSteps": [
            "Next steps",
            "下一步"
      ],
      "field.checkpointId": [
            "Checkpoint ID",
            "确认点 ID"
      ],
      "field.reportId": [
            "Report ID",
            "汇报 ID"
      ],
      "field.reportVersion": [
            "Report version",
            "汇报版本"
      ],
      "field.refreshedFrom": [
            "Refrozen from",
            "重新固化自"
      ],
      "field.detail": [
            "Issue details",
            "问题详情"
      ],
      "field.severity": [
            "Severity",
            "严重程度"
      ],
      "field.owner": [
            "Owner",
            "负责人"
      ],
      "field.issueId": [
            "Issue",
            "问题"
      ],
      "field.resolution": [
            "Resolution",
            "解决依据"
      ],
      "field.storyIds": [
            "Related deliverables",
            "关联交付项"
      ],
      "field.taskIds": [
            "Related tasks",
            "关联任务"
      ],
      "field.path": [
            "Existing directory",
            "已有目录"
      ],
      "field.expectedBranch": [
            "Expected branch",
            "预期分支"
      ],
      "field.sourceCommit": [
            "Source commit",
            "来源提交"
      ],
      "field.targetBranch": [
            "Target branch",
            "目标分支"
      ],
      "field.targetCommit": [
            "Target commit",
            "目标提交"
      ],
      "field.integrationId": [
            "Integration",
            "集成记录"
      ],
      "field.paused": [
            "Pause this project",
            "暂停此工程"
      ],
      "field.newSessionId": [
            "New leader session ID",
            "新的主会话 ID"
      ],
      "field.workspaceId": [
            "Workspace",
            "工作区"
      ],
      "field.leaderSessionId": [
            "Leader session",
            "主会话"
      ],
      "field.createdAt": [
            "Created",
            "创建时间"
      ],
      "field.updatedAt": [
            "Updated",
            "更新时间"
      ],
      "field.startedAt": [
            "Started",
            "开始时间"
      ],
      "field.endedAt": [
            "Ended",
            "结束时间"
      ],
      "field.childSessionId": [
            "Child session",
            "子会话"
      ],
      "field.parentSessionId": [
            "Parent session",
            "父会话"
      ],
      "field.cwd": [
            "Actual working directory",
            "实际工作目录"
      ],
      "field.baseline": [
            "Execution baseline",
            "执行基线"
      ],
      "field.inputVersion": [
            "Input version",
            "输入版本"
      ],
      "field.provider": [
            "Provider",
            "执行提供方"
      ],
      "field.stopReason": [
            "Stop reason",
            "停止原因"
      ],
      "field.diagnostic": [
            "Diagnostics",
            "诊断"
      ],
      "field.outputMeta": [
            "Complete output metadata",
            "完整输出元数据"
      ],
      "field.actor": [
            "Trusted actor",
            "可信操作者"
      ],
      "field.action": [
            "Action",
            "动作"
      ],
      "field.pauseReason": [
            "Pause reason",
            "暂停原因"
      ],
      "field.completionBasis": [
            "Completion basis",
            "完成依据"
      ],
      "field.dependsOn": [
            "Stage prerequisites",
            "阶段前置"
      ],
      "field.requiredArtifacts": [
            "Required result types",
            "必需成果类型"
      ],
      "field.author": [
            "Author",
            "作者"
      ],
      "field.source": [
            "Trusted source",
            "可信来源"
      ],
      "field.branch": [
            "Branch",
            "分支"
      ],
      "field.head": [
            "HEAD",
            "HEAD"
      ],
      "field.repository": [
            "Repository",
            "仓库"
      ],
      "field.verifiedAt": [
            "Verified",
            "核对时间"
      ],
      "field.targetTree": [
            "Target tree",
            "目标 tree"
      ],
      "field.output": [
            "Output",
            "输出"
      ],
      "contextChanged": [
            "The calling workspace or selected project changed. This draft is preserved but cannot be submitted in the new context; return to its original context or close it explicitly.",
            "调用工作区或所选工程已变化。草稿已保留，但不能提交到新上下文；请返回原上下文或明确关闭草稿。"
      ],
      "confirmStop": [
            "Request this attempt to stop? The request is not proof of termination.",
            "确定请求停止此 执行记录 吗？停止请求不代表已实际结束。"
      ],
      "issues": [
            "Issues and conflicts",
            "问题与冲突"
      ],
      "decisions": [
            "Coordination decisions",
            "协调决定"
      ],
      "workspaces": [
            "Bound workspaces",
            "已绑定工作区"
      ],
      "discardDraft": [
            "Leave and discard the unsent form? Saved project facts will not be changed.",
            "确定离开并放弃未提交表单吗？已保存的工程事实不会改变。"
      ],
      "yes": [
            "Yes",
            "是"
      ],
      "no": [
            "No",
            "否"
      ],
      "field.skills": [
            "Required skill versions",
            "要求的技能版本"
      ],
      "field.name": [
            "Name",
            "名称"
      ],
      "status.open": [
            "Open",
            "待解决"
      ],
      "status.resolved": [
            "Resolved",
            "已解决"
      ],
      "allowEmpty": [
            "The field is included, but its text may be empty.",
            "该字段会提交，但文本可以留空。"
      ],
      "err.remoteUnavailable": [
            "The remote command is unavailable.",
            "远程命令不可用。"
      ],
      "err.commandUnavailable": [
            "The Keystone command did not resolve. Verify that its Host plugin is active.",
            "未找到拱心石命令，请核对 Host 插件是否已激活。"
      ],
      "err.commandKind": [
            "The command did not return a successful result.",
            "命令未返回成功结果。"
      ],
      "err.noEnvelope": [
            "The command returned no JSON envelope.",
            "命令未返回 JSON 业务回执。"
      ],
      "err.businessOutcome": [
            "The business outcome is missing from the response.",
            "响应中缺少业务结果。"
      ],
      "err.operationRefused": [
            "The operation was refused.",
            "业务操作被拒绝。"
      ],
      "err.resultObject": [
            "The response has no result object.",
            "响应缺少 result 对象。"
      ],
      "err.overviewPagination": [
            "The overview has incomplete pagination metadata.",
            "工程总览缺少完整分页信息。"
      ],
      "err.selectedRequirement": [
            "The response does not identify the selected project.",
            "响应未对应当前所选工程。"
      ],
      "err.waitResult": [
            "The saved-revision wait returned an incomplete result.",
            "已保存版本等待返回了不完整结果。"
      ],
      "err.waitRevision": [
            "The wait claimed a change without a newer saved revision.",
            "版本等待声称有变化，但没有更新的已保存版本。"
      ],
      "err.writeSnapshot": [
            "The operation returned no project snapshot; its outcome is unconfirmed.",
            "操作未返回工程快照，结果尚未确认。"
      ],
      "err.contract": [
            "The exact action data contract is missing.",
            "缺少精确的动作数据契约。"
      ],
      "err.historyPagination": [
            "History has incomplete pagination metadata.",
            "历史查询缺少完整分页信息。"
      ],
      "err.actionDirectory": [
            "The action contract directory is unavailable.",
            "动作契约目录不可用。"
      ],
      "field.version": [
            "Version",
            "版本"
      ],
      "field.stages": [
            "Template stages",
            "模板阶段"
      ],
      "field.optional": [
            "Optional stage",
            "可选阶段"
      ],
      "field.requiresStoriesCompleted": [
            "Wait for completed Stories",
            "等待必需 交付项 完成"
      ],
      "recordedElsewhere": [
            "The Host recorded this operation outside the current project context. The receipt is shown below; the preserved draft has not been resubmitted. Reopen that project to inspect its saved facts.",
            "Host 已在当前工程上下文之外记录此操作，回执见下方；保留的草稿没有被再次提交。请重新打开对应工程核对已保存事实。"
      ],
      "field.id": [
            "ID",
            "ID"
      ],
      "emptyProjectHelp": [
            "Keep the intended result, work arrangements, and checks in one project. Describe what you want to achieve first, then add tasks as needed.",
            "把要交的结果、工作安排和检查依据放在一个工程里。先说清希望做成什么，再按需要拆成任务。"
      ],
      "noSessionSettings": [
            "You can change display preferences in Settings without opening a conversation.",
            "显示偏好和默认数据位置仍可在“设置”中查看。"
      ],
      "openConversation": [
            "Go to conversation",
            "前往会话"
      ],
      "allProjects": [
            "All projects",
            "全部工程"
      ],
      "projectId": [
            "Project ID",
            "工程 ID"
      ],
      "workspaceRoot": [
            "Execution workspace",
            "执行工作目录"
      ],
      "dataPath": [
            "Project data directory",
            "工程数据目录"
      ],
      "databasePath": [
            "Shared database",
            "统一数据库"
      ],
      "storyHelp": [
            "A deliverable is a scope of work that can be accepted independently; tasks are assignments inside it.",
            "交付项是一块可独立验收的工作范围，任务是其中的具体分工。"
      ],
      "updating": [
            "Updating records…",
            "正在更新，已有记录仍可查看…"
      ],
      "stageDecisions": [
            "{count} stages await confirmation",
            "{count} 个阶段待确认"
      ],
      "needsAttention": [
            "Needs attention",
            "需处理"
      ],
      "pendingTasks": [
            "{count} awaiting acceptance",
            "{count} 项待验收"
      ],
      "pendingStages": [
            "{count} awaiting confirmation",
            "{count} 个阶段待确认"
      ],
      "uncertainRuns": [
            "{count} executions to check",
            "{count} 次执行待核对"
      ],
      "countsUnavailable": [
            "Counts are not available for this project.",
            "此工程暂无可用计数。"
      ],
      "needsYouCount": [
            "{count} need your decision",
            "{count} 项待你处理"
      ],
      "nothingNeedsYou": [
            "No decision is waiting on you",
            "暂无待你处理"
      ],
      "deliveryPlanned": [
            "Planned delivery",
            "计划交付"
      ],
      "deliveryRecorded": [
            "Delivery record on file",
            "已登记交付记录"
      ],
      "deliveryNextStep": [
            "After the delivery stage reports, the receipt appears here.",
            "交付阶段汇报后，回执会显示在这里。"
      ],
      "existingResults": [
            "Existing results",
            "已有成果"
      ],
      "searchProjects": [
            "Search projects…",
            "搜索工程标题或目标…"
      ],
      "catalog.workspace": [
            "Workspace",
            "工作区"
      ],
      "catalog.currentWorkspace": [
            "Current workspace",
            "当前工作区"
      ],
      "catalog.allWorkspaces": [
            "All workspaces",
            "全部工作区"
      ],
      "catalog.archiveFilter": [
            "Archive",
            "归档"
      ],
      "catalog.archiveExclude": [
            "Active projects",
            "未归档"
      ],
      "catalog.archiveOnly": [
            "Archived projects",
            "已归档"
      ],
      "catalog.archiveInclude": [
            "All projects",
            "全部"
      ],
      "catalog.currentWorkspaceEmpty": [
            "No projects in this workspace yet.",
            "当前工作区还没有工程。"
      ],
      "catalog.archivedHidden": [
            "This workspace has archived projects only; include archived projects to see them.",
            "此工作区只有已归档工程；纳入归档工程后即可查看。"
      ],
      "catalog.noMatchScope": [
            "No projects match this workspace and filter.",
            "当前工作区与筛选条件下没有工程。"
      ],
      "catalog.viewAllWorkspaces": [
            "View all workspaces",
            "查看全部工作区"
      ],
      "catalog.archived": [
            "Archived",
            "已归档"
      ],
      "catalog.archivedAt": [
            "Archived {date}",
            "归档于 {date}"
      ],
      "catalog.expiresAt": [
            "Cleanup after {date}",
            "{date} 后清理"
      ],
      "catalog.purged": [
            "Outputs cleaned",
            "输出文件已清理"
      ],
      "catalog.workspaceCount": [
            "{loaded} / {total} in this scope",
            "此范围 {loaded} / {total}"
      ],
      "archive.banner": [
            "This project is archived and read-only. Unarchive it to continue.",
            "此工程已归档，当前只读；取消归档后可继续。"
      ],
      "archive.unarchive": [
            "Unarchive project",
            "取消归档"
      ],
      "archive.project": [
            "Archive project",
            "归档工程"
      ],
      "archive.reason": [
            "Archive reason",
            "归档原因"
      ],
      "archive.retention": [
            "Archived project retention",
            "已归档工程保留"
      ],
      "archive.cleanup": [
            "Automatically clean expired archived projects",
            "自动清理到期的已归档工程"
      ],
      "archive.cleanupHelp": [
            "Cleanup removes the project outputs directory (projects/<id>/outputs) and marks the project cleaned; records, events and evidence stay queryable.",
            "清理删除工程输出目录（projects/<id>/outputs）并标记已清理；工程记录、事件与证据仍可查询。"
      ],
      "archive.retentionDays": [
            "Retention days (0: never)",
            "保留天数（0 表示不清理）"
      ],
      "archive.purgedAt": [
            "Outputs cleaned at {date}",
            "输出文件清理于 {date}"
      ],
      "archive.archivedAt": [
            "Archived at {date}",
            "归档于 {date}"
      ],
      "archive.reasonLabel": [
            "Archive reason",
            "归档原因"
      ],
      "searchTasks": [
            "Search tasks…",
            "搜索任务标题或摘要…"
      ],
      "filterStatus": [
            "Filter by status",
            "按状态筛选"
      ],
      "allStatuses": [
            "All statuses",
            "全部状态"
      ],
      "allTasks": [
            "All statuses",
            "全部状态"
      ],
      "noMatch": [
            "No matching records",
            "没有匹配的记录"
      ],
      "clearFilters": [
            "Clear filters",
            "清除筛选"
      ],
      "openProject": [
            "Open",
            "打开"
      ],
      "technicalDetails": [
            "Technical details",
            "技术信息"
      ],
      "projectActions": [
            "Actions",
            "操作"
      ],
      "pauseProject": [
            "Pause project",
            "暂停工程"
      ],
      "resumeProject": [
            "Resume progress",
            "恢复推进"
      ],
      "viewExecution": [
            "View execution",
            "查看执行"
      ],
      "viewAcceptance": [
            "View acceptance record",
            "查看验收记录"
      ],
      "confirmOutcome": [
            "Refresh to check outcome",
            "刷新确认结果"
      ],
      "view.board": [
            "Board",
            "看板"
      ],
      "view.list": [
            "List",
            "列表"
      ],
      "density.comfortable": [
            "Comfortable",
            "舒适"
      ],
      "density.compact": [
            "Compact",
            "紧凑"
      ],
      "lane.planned": [
            "To execute",
            "待执行"
      ],
      "lane.running": [
            "Executing",
            "执行中"
      ],
      "lane.submitted": [
            "Awaiting acceptance",
            "待验收"
      ],
      "lane.accepted": [
            "Accepted",
            "任务已验收"
      ],
      "lane.attention": [
            "Needs attention",
            "需处理"
      ],
      "laneEmpty": [
            "No tasks here",
            "此列暂无任务"
      ],
      "cancelledTasks": [
            "Cancelled tasks ({count})",
            "已取消任务（{count}）"
      ],
      "tasksEmpty": [
            "No tasks in this scope",
            "这个范围还没有任务"
      ],
      "tasksEmptyHelp": [
            "Start the stage first, then add a task with an owner and expected result.",
            "先开始所属阶段，再添加负责人和预期成果清楚的任务。"
      ],
      "noSummary": [
            "No summary yet",
            "尚未填写摘要"
      ],
      "reason.unknown": [
            "Execution is unconfirmed and still owns its directory. Check its status before continuing.",
            "执行状态待核对，仍占用执行目录。核对结束前请勿重新执行。"
      ],
      "reason.cancelling": [
            "Stop requested; termination is not confirmed and ownership is retained.",
            "已请求停止，尚未确认结束，仍占用执行目录。"
      ],
      "reason.submittedHeld": [
            "Results were submitted, but execution still holds responsibility. Acceptance is unavailable until it ends.",
            "成果已提交，但执行尚未结束；确认结束后才能验收。"
      ],
      "reason.changes": [
            "Changes were requested. Update the work before submitting again.",
            "验收要求修改，请处理后重新提交成果。"
      ],
      "reason.failed": [
            "The current execution failed or was interrupted. Review its diagnostics before starting again.",
            "本轮执行失败或中断，请先查看诊断，再决定是否重新执行。"
      ],
      "reason.stage": [
            "Start or reassess the task’s stage before execution. Paused projects must resume first.",
            "执行前须开始或重新核对所属阶段；已暂停的工程需先恢复推进。"
      ],
      "requirementStatus.active": [
            "In progress",
            "推进中"
      ],
      "requirementStatus.paused": [
            "Paused",
            "已暂停"
      ],
      "requirementStatus.delivered": [
            "Delivery recorded",
            "已登记交付"
      ],
      "requirementStatus.cancelled": [
            "Cancelled",
            "已取消"
      ],
      "storyStatus.planned": [
            "Not started",
            "待开展"
      ],
      "storyStatus.active": [
            "In progress",
            "推进中"
      ],
      "storyStatus.ready_for_integration": [
            "Awaiting integration",
            "待集成"
      ],
      "storyStatus.completed": [
            "Deliverable completed",
            "交付项已完成"
      ],
      "stageStatus.pending": [
            "Not started",
            "未开始"
      ],
      "stageStatus.active": [
            "In progress",
            "进行中"
      ],
      "stageStatus.waiting_confirmation": [
            "Awaiting your confirmation",
            "阶段汇报待你确认"
      ],
      "stageStatus.completed": [
            "Stage completed",
            "阶段已完成"
      ],
      "stageStatus.skipped": [
            "Not applicable, recorded",
            "已说明不适用"
      ],
      "taskStatus.planned": [
            "To execute",
            "待执行"
      ],
      "taskStatus.running": [
            "Executing",
            "执行中"
      ],
      "taskStatus.submitted": [
            "Awaiting acceptance",
            "待验收"
      ],
      "taskStatus.accepted": [
            "Accepted",
            "任务已验收"
      ],
      "attemptStatus.dispatching": [
            "Arranging execution",
            "正在安排执行"
      ],
      "attemptStatus.running": [
            "Executing",
            "正在执行"
      ],
      "attemptStatus.completed": [
            "Execution ended",
            "本次执行已结束"
      ],
      "attemptStatus.failed": [
            "Execution failed",
            "本次执行失败"
      ],
      "attemptStatus.interrupted": [
            "Execution interrupted",
            "本次执行已中断"
      ],
      "attemptStatus.unknown": [
            "Execution needs checking",
            "执行待核对"
      ],
      "attemptStatus.cancelling": [
            "Stop requested; awaiting confirmation",
            "已请求停止，等待确认结束"
      ],
      "completion.policy": [
            "Continued under the selected policy",
            "按既定策略推进"
      ],
      "completion.user": [
            "Confirmed by the user",
            "用户已确认"
      ],
      "settings.open": [
            "Settings",
            "设置"
      ],
      "settings.back": [
            "Back to workbench",
            "返回工作台"
      ],
      "settings.title": [
            "Keystone settings",
            "拱心石设置"
      ],
      "settings.intro": [
            "Display preferences are saved to this profile.",
            "显示偏好保存到当前配置档案。"
      ],
      "settings.storage": [
            "Data storage",
            "数据存储"
      ],
      "settings.home": [
            "Dedicated DSH directory (default)",
            "DSH 专属目录（默认）"
      ],
      "settings.storageHelp": [
            "Project records share one database; changing display preferences never moves data.",
            "工程记录保存在统一数据库；修改显示偏好不会移动数据。"
      ],
      "settings.appearance": [
            "Display preferences",
            "显示偏好"
      ],
      "settings.archive": [
            "Archive and cleanup",
            "归档与清理"
      ],
      "settings.archiveHelp": [
            "Archived projects are hidden from the default catalog. Cleanup keeps all records and evidence and removes only the project outputs directory.",
            "已归档工程默认从目录隐藏；清理保留全部记录与证据，只删除工程输出目录。"
      ],
      "settings.defaultView": [
            "Default task view",
            "默认任务视图"
      ],
      "settings.density": [
            "Card density",
            "卡片密度"
      ],
      "settings.save": [
            "Save settings",
            "保存设置"
      ],
      "settings.saved": [
            "Settings saved.",
            "设置已保存。"
      ],
      "settings.failed": [
            "Settings were not saved. Your draft is preserved.",
            "设置未保存，已保留草稿。"
      ],
      "settings.loading": [
            "Loading settings…",
            "正在读取设置…"
      ],
      "settings.unavailable": [
            "Settings are unavailable. Verify that the Keystone Host configuration and DSH settings service are active.",
            "设置暂不可用，请核对拱心石 Host 配置与 DSH 设置服务是否已启用。"
      ],
      "settings.readOnly": [
            "This configuration is read-only.",
            "当前配置只读。"
      ],
      "settings.stale": [
            "Settings changed elsewhere. Your draft is preserved; reload current values before saving.",
            "设置已在其他位置变化，草稿已保留；请先采用当前设置再编辑。"
      ],
      "settings.reload": [
            "Use current settings",
            "采用当前设置"
      ],
      "import.title": [
            "Import legacy workspace data",
            "导入旧工作区数据"
      ],
      "import.help": [
            "Inspect the old .keystone database in this conversation’s workspace, then explicitly import its snapshot. Source files remain unchanged.",
            "先检查当前会话工作区内的旧版 .keystone 数据，再明确导入该快照。原库与原文件保持不变。"
      ],
      "import.cutover": [
            "Stop writes from the old version before importing. This creates a snapshot copy; later old-version changes will not sync.",
            "导入前请停止旧版写入并切换使用新版。导入是快照副本，旧版后续修改不会同步。"
      ],
      "import.inspect": [
            "Inspect old data",
            "检查旧数据"
      ],
      "import.start": [
            "Import this snapshot",
            "导入此快照"
      ],
      "import.retry": [
            "Retry the same snapshot",
            "重试同一快照"
      ],
      "import.confirm": [
            "Import this inspected snapshot? Existing HOME data will not be overwritten, and source data will remain unchanged.",
            "导入已检查的这份快照？不会覆盖 HOME 内已有工程，原数据保持不变。"
      ],
      "import.done": [
            "Import recorded. Refresh the project directory to see the imported projects.",
            "导入已记录，工程目录已刷新。"
      ],
      "import.cleanupWarning": [
            "Projects were imported successfully. Temporary staging cleanup did not finish; keep the path below for follow-up inspection.",
            "工程已成功导入。暂存目录未能清理，请保留以下路径供后续核对。"
      ],
      "import.stagePath": [
            "Staging path to inspect",
            "待核对的暂存路径"
      ],
      "import.none": [
            "No legacy database in this conversation’s workspace.",
            "当前会话工作区没有旧版数据库。"
      ],
      "import.blocked": [
            "Import is blocked by active or unconfirmed executions, or conflicting data. Resolve them before inspecting again.",
            "存在仍活动或待核对的执行，或数据冲突；请先处理，再重新检查。"
      ],
      "import.already": [
            "Data from this source was imported before. An unchanged fingerprint replays the original result; changed source data needs separate handling.",
            "此来源曾导入；指纹未变时重试返回原记录，源已变化时需另行处理。"
      ],
      "import.uncertain": [
            "Import outcome is unconfirmed. Retry this exact fingerprint to check its saved receipt; do not select another snapshot.",
            "导入结果尚未确认；请用同一快照指纹重试以核对回执，不要改选其他快照。"
      ],
      "import.invalid": [
            "The legacy inspection response was incomplete.",
            "旧数据检查响应不完整。"
      ],
      "import.source": [
            "Legacy database",
            "旧数据库"
      ],
      "import.count": [
            "Projects in snapshot",
            "快照内工程数"
      ],
      "import.active": [
            "Executions holding responsibility",
            "仍持有责任的执行数"
      ],
      "import.conflicts": [
            "Conflicts",
            "冲突数"
      ],
      "currentResponsible": [
            "Current responsible conversation",
            "当前负责会话"
      ],
      "viewTarget": [
            "Open",
            "查看"
      ],
      "technicalId": [
            "Technical identifier",
            "技术标识"
      ],
      "viewStoryTasks": [
            "View tasks",
            "查看任务"
      ],
      "viewStoryStages": [
            "View stages",
            "查看阶段"
      ],
      "viewStage": [
            "View stage",
            "查看阶段"
      ],
      "stageHostChecks": [
            "Starting and advancing are still checked against current reports and evidence.",
            "启动和推进仍由服务端核对最新汇报与证据。"
      ],
      "stageBlocked": [
            "Address these prerequisite stages first.",
            "请先处理这些前置阶段。"
      ],
      "stagePrerequisites": [
            "Prerequisite stage records",
            "前置阶段记录"
      ],
      "stageUnknown": [
            "Could not match prerequisite keys: {keys}. Starting still requires the normal checks.",
            "暂未关联前置键：{keys}。提交启动时仍需通过实际检查。"
      ],
      "taskStageGuidance": [
            "The task’s stage, {stage}, is {status}. Review the stage and its prerequisites; paused projects must resume first.",
            "所属阶段 {stage} 当前为{status}。请查看阶段及前置条件；暂停的工程需先恢复推进。"
      ],
      "openNextStage": [
            "View next step: {stage}",
            "查看下一步：{stage}"
      ],
      "scopeShort": [
            "Scope",
            "范围"
      ],
      "savedBrief": [
            "Operation recorded.",
            "操作已记录。"
      ],
      "advancedTools": [
            "Advanced: JSON, workflow and schema",
            "高级：JSON、工作流与结构"
      ],
      "group.purpose": [
            "Goal and boundaries",
            "目标与边界"
      ],
      "group.acceptance": [
            "Acceptance and quality",
            "验收与质量"
      ],
      "group.relations": [
            "Related work and execution",
            "对象与执行安排"
      ],
      "group.policy": [
            "Decisions and delivery",
            "确认策略与交付"
      ],
      "group.other": [
            "Other fields",
            "其他字段"
      ],
      "hint.goal": [
            "Describe the change you want to achieve.",
            "说明希望达成的变化。"
      ],
      "hint.scope": [
            "Identify the work included and its boundaries.",
            "列出本次包含的工作与边界。"
      ],
      "hint.acceptance": [
            "List observable conditions that must hold at handover.",
            "逐项写下交付时必须满足、可验收的条件。"
      ],
      "hint.qualityChecks": [
            "Explain how correctness, reliability or maintainability will be checked.",
            "说明如何检查正确性、可靠性或可维护性。"
      ],
      "example.goal": [
            "Example: Prepare a question list for tomorrow’s meeting.",
            "示例：整理明天开会要逐项确认的问题清单。"
      ],
      "example.scope": [
            "Example: Group the questions by topic and note who should answer them.",
            "示例：按主题整理问题，并列出需要回答的负责人。"
      ],
      "example.acceptance": [
            "Example: Each question has a topic, a person to confirm it, and a place to record the answer.",
            "示例：每个问题都有主题、待确认人和记录答案的位置。"
      ],
      "example.qualityChecks": [
            "Example: Check the list against the agenda and verify that no question is duplicated.",
            "示例：对照会议议程核查遗漏，并检查问题是否重复。"
      ],
      "projectOverview": [
            "Overview",
            "工程近况"
      ],
      "stageName.scope": [
            "Define the work",
            "明确需求"
      ],
      "stageName.design": [
            "Plan the approach",
            "制定方案"
      ],
      "stageName.implementation": [
            "Do the work",
            "开展工作"
      ],
      "stageName.validation": [
            "Check the outcome",
            "检查成果"
      ],
      "stageName.delivery": [
            "Deliver the results",
            "交付成果"
      ],
      "stageNotRecorded": [
            "Stage not recorded here",
            "当前未登记关联阶段"
      ],
      "overview.currentWork": [
            "In progress",
            "正在做"
      ],
      "overview.facts": [
            "Key facts",
            "关键事实"
      ],
      "stageState.pending": [
            "Not started",
            "未开始"
      ],
      "stageState.current": [
            "Current",
            "当前"
      ],
      "stageState.confirm": [
            "Awaiting decision",
            "待确认"
      ],
      "stageState.blocked": [
            "Blocked",
            "阻塞"
      ],
      "stageState.done": [
            "Done",
            "已完成"
      ],
      "overview.noActiveStage": [
            "No stage is active in this scope.",
            "此范围没有正在推进的阶段。"
      ],
      "overview.heldCount": [
            "{count} tasks still hold execution responsibility.",
            "{count} 个任务仍有执行责任占用。"
      ],
      "overview.viewTasks": [
            "All tasks",
            "全部任务"
      ],
      "overview.needsAction": [
            "Needs you",
            "需要你处理"
      ],
      "overview.noRecordedActions": [
            "Nothing is waiting for you here.",
            "当前没有登记的待处理事项。"
      ],
      "overview.attentionCount": [
            "{count} tasks need attention",
            "{count} 个任务需要处理"
      ],
      "overview.checkAttention": [
            "Fix tasks",
            "去处理"
      ],
      "overview.reviewCount": [
            "{count} results to review",
            "{count} 项结果待验收"
      ],
      "overview.reviewTasks": [
            "Review results",
            "去验收"
      ],
      "overview.yourConfirmation": [
            "A stage needs your confirmation",
            "有阶段需要你确认"
      ],
      "overview.waitingConfirmation": [
            "A stage is waiting for confirmation",
            "有阶段等待确认"
      ],
      "overview.viewConfirmation": [
            "Review and confirm",
            "查看并确认"
      ],
      "overview.viewIssue": [
            "View issue",
            "查看问题"
      ],
      "overview.noStages": [
            "No stage records yet.",
            "尚无阶段记录。"
      ],
      "overview.viewStages": [
            "Stage details",
            "阶段详情"
      ],
      "overview.recentResults": [
            "Recent results",
            "最近成果"
      ],
      "overview.noResults": [
            "No results registered yet.",
            "尚未登记成果。"
      ],
      "overview.viewResults": [
            "All results",
            "全部成果"
      ],
      "overview.activeRuns": [
            "{count} executions active",
            "{count} 个执行正在进行"
      ],
      "overview.heldExecution": [
            "Execution responsibility is still held",
            "执行责任仍在占用"
      ],
      "overview.storyReading": [
            "Story tracking",
            "Story 追踪"
      ],
      "overview.storyReadingHelp": [
            "Current stage, latest result, pending reason, and result entry for each Story.",
            "每个 Story 的当前阶段、最近结果、待处理原因与成果入口。"
      ],
      "overview.storyStageLabel": [
            "Current stage",
            "当前阶段"
      ],
      "overview.storyResultLabel": [
            "Latest result",
            "最近结果"
      ],
      "overview.storyPendingLabel": [
            "Pending",
            "待处理原因"
      ],
      "overview.storyNoActiveStage": [
            "No active stage",
            "尚无进行中阶段"
      ],
      "overview.storyNoTasks": [
            "No execution tasks yet",
            "尚无执行任务"
      ],
      "overview.storyNoResults": [
            "No registered results yet",
            "尚无登记成果"
      ],
      "overview.storyNoPending": [
            "Nothing pending",
            "无待处理原因"
      ],
      "overview.storyAcceptedCount": [
            "Accepted {accepted} / {total}",
            "已验收 {accepted} / {total}"
      ],
      "overview.stageAcceptedCount": [
            "Accepted {accepted} / {total}",
            "已验收 {accepted} / {total}"
      ],
      "overview.storyCountsUnavailable": [
            "Current acceptance unavailable",
            "当前验收不可用"
      ],
      "overview.storyPendingConfirm": [
            "{count} waiting for confirmation",
            "{count} 项等待确认"
      ],
      "overview.storyPendingReview": [
            "{count} results to review",
            "{count} 项结果待审阅"
      ],
      "overview.storyPendingAttention": [
            "{count} tasks need attention",
            "{count} 个任务需处理"
      ],
      "overview.storyPendingUnknown": [
            "{count} executions unconfirmed",
            "{count} 项执行未确认"
      ],
      "overview.storyPendingReassessment": [
            "{count} stages need reassessment",
            "{count} 个阶段需重评"
      ],
      "overview.storyPendingStaleReport": [
            "{count} stage reports are stale",
            "{count} 个阶段汇报已过期"
      ],
      "overview.storyPendingIssues": [
            "{count} open issues",
            "{count} 个未解决问题"
      ],
      "overview.storyStages": [
            "Stages",
            "阶段"
      ],
      "overview.storyTasks": [
            "Tasks",
            "任务"
      ],
      "overview.storyResults": [
            "Results",
            "成果"
      ],
      "overview.storyNoStages": [
            "This Story has no stage records yet.",
            "该 Story 尚无阶段记录。"
      ],
      "overview.storyNoTaskRows": [
            "This Story has no execution tasks.",
            "该 Story 尚无执行任务。"
      ],
      "overview.storyOpenStage": [
            "Locate stage",
            "定位阶段"
      ],
      "overview.storyOpenTask": [
            "Locate task",
            "定位任务"
      ],
      "overview.storyResultEntry": [
            "Open latest result",
            "打开最近成果"
      ],
      "overview.storyAllResults": [
            "All results",
            "全部成果"
      ],
      "overview.storyReadingLoading": [
            "Reading this Story's complete readiness pages…",
            "正在读取该 Story 的完整准入分页…"
      ],
      "overview.storyReadingFailed": [
            "The detailed read for this Story failed; saved records remain available.",
            "该 Story 的详情读取失败；已保存记录仍可查看。"
      ],
      "overview.storyReadingUnavailable": [
            "Detailed readiness is unavailable on this Host; saved records remain available.",
            "当前宿主不提供该 Story 的详细准入事实；已保存记录仍可查看。"
      ],
      "overview.storyReadingStale": [
            "These Story details came from an older revision. Refresh before relying on them.",
            "该 Story 详情来自旧 revision；请刷新后再判断。"
      ],
      "overview.storyReadingRetry": [
            "Read this Story again",
            "重新读取该 Story"
      ],
      "overview.storyNeedsConfirm": [
            "Needs confirmation",
            "等待确认"
      ],
      "overview.sharedStagesOnce": [
            "Shared project work (shown once)",
            "共享工程工作（只显示一次）"
      ],
      "overview.storyFocusFallback": [
            "The original control is gone; focus returned to its Story.",
            "原控件已不在，焦点已回到对应 Story。"
      ],
      "overview.noStories": [
            "No Story records in this scope.",
            "此范围没有 Story 记录。"
      ],
      "result.notApplicable": [
            "Marked as not applicable",
            "已标记不适用"
      ],
      "result.superseded": [
            "Replaced by another record",
            "已被其他成果记录替代"
      ],
      "result.previousIteration": [
            "From an earlier stage iteration",
            "属于此前的阶段轮次"
      ],
      "result.cancelledWork": [
            "From cancelled work",
            "关联工作已取消"
      ],
      "result.previousVersion": [
            "From an earlier task version",
            "属于此前的任务版本"
      ],
      "result.previousAttempt": [
            "From an earlier execution",
            "属于此前的执行尝试"
      ],
      "result.registered": [
            "Registered",
            "已登记"
      ],
      "result.relatedWork": [
            "Related: {title}",
            "关联：{title}"
      ],
      "result.execution": [
            "Execution output",
            "执行结果"
      ],
      "result.recordedContent": [
            "Recorded content",
            "已登记的内容"
      ],
      "result.noDescription": [
            "No readable content was registered.",
            "没有可展示的内容说明。"
      ],
      "result.inlineTruncated": [
            "Text is an excerpt; use the file actions for the original.",
            "已登记文字为节选，原文件用下方操作获取。"
      ],
      "result.taskState": [
            "Related task status",
            "关联任务状态"
      ],
      "result.relatedStage": [
            "Recorded under: {title}",
            "登记所属阶段：{title}"
      ],
      "result.executionState": [
            "Execution status",
            "执行状态"
      ],
      "result.heading": [
            "Results",
            "已有成果"
      ],
      "result.intro": [
            "Registered content and files. Checks are listed below.",
            "已登记的内容与文件；检查依据另列。"
      ],
      "result.history": [
            "Earlier records ({count})",
            "历史记录（{count}）"
      ],
      "result.verifications": [
            "Checks and evidence",
            "检查依据"
      ],
      "result.basisBy": [
            "Basis: {basis} — {author}",
            "来源：{basis} — {author}"
      ],
      "result.oldVerification": [
            "This check targets another version.",
            "此检查对应其他版本。"
      ],
      "result.referenceUnavailable": [
            "Related record is not in this snapshot.",
            "关联记录不在当前快照中。"
      ],
      "browse.heading": [
            "Viewing this project",
            "你正在查看这个工程"
      ],
      "browse.sameSession": [
            "Changes are unavailable in this context.",
            "当前上下文暂不可修改。"
      ],
      "browse.explanation": [
            "For editing and progression, open the responsible conversation. When available, use project actions to explicitly transfer the leader session.",
            "编辑和推进请前往负责会话；也可通过可用的工程操作显式移交主会话。"
      ],
      "browse.finishDraft": [
            "Finish or cancel the current draft first.",
            "请先完成或取消当前草稿。"
      ],
      "browse.openLeader": [
            "Open the responsible conversation",
            "打开负责会话"
      ],
      "file.actions": [
            "Result file actions",
            "成果文件操作"
      ],
      "file.openExternal": [
            "Open the registered external result",
            "打开已登记的外部成果"
      ],
      "file.inlineOnly": [
            "This record does not provide a separate local file location for download.",
            "此记录未登记可单独下载的本地文件位置。"
      ],
      "file.preview": [
            "Preview file text",
            "预览文件内容"
      ],
      "file.download": [
            "Download original file",
            "下载原文件"
      ],
      "file.cancel": [
            "Cancel file reading",
            "取消读取"
      ],
      "file.reading": [
            "Reading the registered file…",
            "正在读取已登记文件…"
      ],
      "file.cancelled": [
            "File reading was cancelled. The result record has not changed.",
            "本次文件读取已取消，成果记录保持原样。"
      ],
      "file.downloadRequested": [
            "Download requested ({bytes} bytes). Check your browser downloads.",
            "已请求下载原文件（{bytes} 字节），请查看浏览器下载列表。"
      ],
      "file.nativeText": [
            "Text from the saved execution output",
            "已保存执行输出中的文字"
      ],
      "file.originalText": [
            "Original file text",
            "文件原文预览"
      ],
      "file.partial": [
            "Partial preview: first {bytes} bytes. Use Download original file for the complete file.",
            "部分预览：前 {bytes} 字节。完整内容请使用“下载原文件”。"
      ],
      "file.previewComplete": [
            "The complete original file was read ({bytes} bytes). Download preserves its original contents.",
            "已完整读取原文件，共 {bytes} 字节。下载会保留原始内容。"
      ],
      "file.emptyText": [
            "There is no displayable text in this file or output.",
            "此文件或输出中没有可展示的文字。"
      ],
      "file.error.location": [
            "This record does not name a supported local file or external link. Inspect its original location in technical details.",
            "此记录的位置不支持在这里获取，请在技术信息中核对原始位置。"
      ],
      "file.error.protocol": [
            "The file service returned incomplete metadata. Please retry; no file was prepared for download.",
            "文件服务返回的信息不完整，请重试。本次未准备下载文件。"
      ],
      "file.error.read": [
            "The file could not be read or prepared. Check the current conversation’s file permissions or retry; the original error is in technical details.",
            "未能读取或准备该文件。请核对当前会话的文件读取权限或重试；原始原因见技术信息。"
      ],
      "file.error.unknownSize": [
            "The complete file size is unknown, so reading stopped. Retry or inspect technical details.",
            "无法确认文件的完整大小，本次读取已停止。请重试或查看技术信息。"
      ],
      "file.error.changed": [
            "The file changed while it was being read. Read it again to get one consistent recorded version.",
            "读取期间文件发生变化，请重新读取以取得一致版本。"
      ],
      "file.error.incomplete": [
            "The returned bytes did not form the expected complete file or bounded preview. Retry; no partial file was downloaded.",
            "返回字节未满足完整文件或有界预览要求，请重试。本次未把部分文件作为下载。"
      ],
      "file.error.tooLarge": [
            "This read exceeds the interface or service limit. The original limit and error remain in technical details.",
            "本次读取超过界面或服务允许的上限，具体限制与原始原因见技术信息。"
      ],
      "file.error.notText": [
            "This file cannot be safely previewed as UTF-8 text. Use the original-file download action.",
            "此文件无法安全按 UTF-8 文本预览，请使用下载原文件操作。"
      ],
      "file.error.unavailable": [
            "The official file-reading capability is currently unavailable.",
            "当前正式文件读取能力暂不可用。"
      ],
      "file.error.missing": [
            "The registered file could not be found at its recorded location.",
            "在已登记位置未找到该文件。"
      ],
      "file.error.type": [
            "The registered location is not a readable regular file.",
            "已登记位置不是可读取的普通文件。"
      ],
      "file.error.request": [
            "The file service refused this read request. Inspect its recorded reason before retrying.",
            "文件服务拒绝了本次读取请求，请核对技术信息中的原始原因后重试。"
      ],
      "file.error.session": [
            "The current conversation could not be used for this read. Retry from an available conversation.",
            "当前会话暂不能用于此次读取，请在可用会话中重试。"
      ],
      "question.title": [
            "What is this work called?",
            "这件事叫什么？"
      ],
      "question.goal": [
            "What result do you want?",
            "希望得到什么结果？"
      ],
      "question.scope": [
            "What does this work include?",
            "这次包括哪些事？"
      ],
      "question.nonGoals": [
            "What will you leave out for now?",
            "哪些事先不做？"
      ],
      "question.acceptance": [
            "What will let you confirm completion?",
            "完成时要看到什么？"
      ],
      "question.qualityChecks": [
            "How will you check the result?",
            "打算怎样检查结果？"
      ],
      "question.policy": [
            "When should a stage ask for your confirmation?",
            "希望在哪些阶段请你确认？"
      ],
      "question.delivery": [
            "How will the result be delivered?",
            "最后怎样交出结果？"
      ],
      "question.assignee": [
            "Which conversation is responsible?",
            "由哪个会话负责？"
      ],
      "question.inputs": [
            "What information is available?",
            "已有哪方面资料？"
      ],
      "question.outputs": [
            "What should this task produce?",
            "这个任务计划交出什么？"
      ],
      "formIntro.create_requirement": [
            "Write down the outcome and boundaries first, then choose how to confirm and deliver.",
            "先写清想做成什么、这次包括哪些事，再选择如何确认和交付。"
      ],
      "formIntro.add_task": [
            "A task is one piece of work that can be arranged and reviewed separately.",
            "任务是一件可单独安排、检查和验收的工作。"
      ],
      "formIntro.add_story": [
            "Describe the planned deliverable and its boundaries.",
            "写清计划交付的内容和边界。"
      ],
      "hideDetails": [
            "Hide details",
            "收起详情"
      ],
      "closeDetails": [
            "Close task details",
            "关闭任务详情"
      ],
      "showEmptyLanes": [
            "Show empty states ({count})",
            "查看空状态分组（{count}）"
      ],
      "hideEmptyLanes": [
            "Hide empty states",
            "收起空状态分组"
      ],
      "taskResponsible": [
            "Responsible conversation",
            "负责处理的会话"
      ],
      "notAssigned": [
            "No responsible conversation recorded",
            "尚未登记负责会话"
      ],
      "enum.every_stage": [
            "Ask me at every stage",
            "每个推进阶段都请我确认"
      ],
      "enum.selected_stages": [
            "Ask me at the selected stages",
            "在选中的推进阶段请我确认"
      ],
      "enum.autonomous": [
            "Proceed by the agreed rules without per-stage confirmation",
            "按既定规则推进，无需逐阶段确认"
      ],
      "example.nonGoals": [
            "Example: Do not schedule the meeting or change existing documents.",
            "示例：本次不安排会议，也不修改现有文件。"
      ],
      "example.inputs": [
            "Example: The meeting agenda and the background notes.",
            "示例：会议议程和已有背景资料。"
      ],
      "example.outputs": [
            "Example: A question list grouped by topic.",
            "示例：一份按主题整理的问题清单。"
      ],
      "example.target": [
            "Example: The question list shared with the meeting participants.",
            "示例：提供给参会人的会议问题清单。"
      ],
      "overview.stageReassessment": [
            "Related records changed; reassess this stage, including its earlier conclusion.",
            "相关工作记录已变化，这一步需要重新核对。"
      ],
      "overview.stageReportStale": [
            "The report no longer matches current work and evidence. Update it before confirming.",
            "现有说明未对应最新工作与证据，请先更新说明。"
      ],
      "overview.updateReport": [
            "Update report",
            "更新说明"
      ],
      "candidate.goal": [
            "Related goal: {goal}",
            "相关目标：{goal}"
      ],
      "candidate.stageKey": [
            "Stage key: {key}",
            "阶段标识：{key}"
      ],
      "file.error.relative": [
            "This relative location has no reliable origin. Register an absolute local file location before reading it.",
            "此相对位置未锚定可靠的来源，无法确认是原成果文件。请重新登记绝对本地文件位置后获取。"
      ],
      "tab.overview": [
            "Overview",
            "概览"
      ],
      "tab.work": [
            "Work",
            "工作"
      ],
      "tab.delivery": [
            "Delivery",
            "交付"
      ],
      "tab.records": [
            "Records",
            "记录"
      ],
      "sub.tasks": [
            "Tasks",
            "任务"
      ],
      "sub.stages": [
            "Stages",
            "阶段"
      ],
      "sub.stories": [
            "Planned deliverables",
            "计划交付"
      ],
      "sub.evidence": [
            "Results",
            "已有成果"
      ],
      "sub.reports": [
            "Updates",
            "汇报确认"
      ],
      "sub.integration": [
            "Integration",
            "集成"
      ],
      "sub.history": [
            "Activity",
            "活动"
      ],
      "stageCount": [
            "{count} stages",
            "{count} 个阶段"
      ],
      "checkpointHistory": [
            "Earlier confirmations ({count})",
            "此前确认记录（{count}）"
      ],
      "resultCount": [
            "{count} results",
            "{count} 项成果"
      ],
      "projectInfo": [
            "Project details",
            "工程信息"
      ],
      "stepStatus.pending": [
            "Not started",
            "未开始"
      ],
      "stepStatus.active": [
            "In progress",
            "进行中"
      ],
      "stepStatus.waiting_confirmation": [
            "Awaiting confirmation",
            "待确认"
      ],
      "stepStatus.completed": [
            "Done",
            "已完成"
      ],
      "stepStatus.skipped": [
            "Skipped",
            "已跳过"
      ],
      "tabs.label": [
            "Project navigation",
            "工程导航"
      ],
      "subtabs.label": [
            "Sections",
            "分段视图"
      ],
      "pipelineHelp": [
            "Stages, task acceptance and project delivery are separate records.",
            "阶段推进、任务验收与工程交付分别记录。"
      ],
      "checkpointBindingLine": [
            "Decision binds report v{report} · content v{content} · evidence v{evidence}",
            "决定绑定汇报 v{report} · 内容 v{content} · 证据 v{evidence}"
      ],
      "checkpointEffect": [
            "Confirming passes this checkpoint and lets dependent work proceed.",
            "确认后通过当前验收节点，后续工作可继续推进。"
      ],
      "viewTaskResults": [
            "View this task's results",
            "查看本任务成果"
      ],
      "pendingCount": [
            "{count} awaiting decision",
            "{count} 项待确认"
      ],
      "attempt.failureReason": [
            "Failure reason",
            "失败原因"
      ],
      "attempt.recovery": [
            "Check the model and inputs, then retry; if it persists, open the responsible conversation.",
            "请核对模型与输入后重试；若问题仍在，前往负责会话处理。"
      ],
      "attempt.noReason": [
            "No failure reason was recorded; expand technical details or check the responsible conversation.",
            "未记录失败原因；请展开技术信息或前往负责会话核对。"
      ],
      "file.downloadRequestedNamed": [
            "Download requested: {name} ({bytes} bytes). Check your browser downloads.",
            "已请求下载原文件：{name}（{bytes} 字节）。请查看浏览器下载列表。"
      ],
      "history.object": [
            "Object",
            "记录对象"
      ],
      "history.actorUser": [
            "User",
            "用户"
      ],
      "history.actorAgent": [
            "Session",
            "会话"
      ],
      "history.actorRuntime": [
            "Runtime",
            "运行时"
      ],
      "history.type.requirement": [
            "Project",
            "工程"
      ],
      "history.type.story": [
            "Deliverable",
            "交付项"
      ],
      "history.type.stage": [
            "Stage",
            "阶段"
      ],
      "history.type.task": [
            "Task",
            "任务"
      ],
      "history.type.attempt": [
            "Execution",
            "执行"
      ],
      "history.type.artifact": [
            "Result",
            "成果"
      ],
      "history.type.verification": [
            "Check",
            "检查"
      ],
      "history.type.report": [
            "Report",
            "汇报"
      ],
      "history.type.checkpoint": [
            "Confirmation",
            "确认点"
      ],
      "history.type.issue": [
            "Issue",
            "问题"
      ],
      "history.type.relation": [
            "Relation",
            "关系"
      ],
      "history.type.decision": [
            "Decision",
            "决定"
      ],
      "history.type.workspace": [
            "Workspace",
            "工作区"
      ],
      "history.type.integration": [
            "Integration",
            "集成"
      ],
      "history.type.archive": [
            "Archive",
            "归档"
      ],
      "history.type.gate": [
            "Confirmation",
            "确认点"
      ],
      "history.type.dependency": [
            "Dependency",
            "依赖"
      ],
      "history.type.leader": [
            "Responsible session",
            "负责会话"
      ],
      "deliveryRecord": [
            "Project delivery record",
            "工程交付记录"
      ],
      "deliveryVersion": [
            "Delivery version {version}",
            "交付版本 v{version}"
      ],
      "deliveryArtifacts": [
            "{count} results",
            "{count} 项成果"
      ],
      "deliveryVerifications": [
            "{count} checks",
            "{count} 项检查"
      ],
      "deliveryRecordMissing": [
            "The project is marked delivered but no readable delivery receipt is stored; check Activity or the responsible conversation.",
            "工程状态已登记交付，但没有可读的交付回执；请查看活动记录或负责会话。"
      ],
      "browse.decisionException": [
            "You can decide pending confirmations here. Edit and advance in the responsible conversation, or explicitly transfer the leader session through project actions when available.",
            "你可在此处理待确认的人工决定。编辑和推进请前往负责会话，也可通过可用的工程操作显式移交主会话。"
      ],
      "browse.openFailed": [
            "Could not open the responsible conversation. Return to the conversation list and open it manually, or check that it still exists.",
            "无法打开负责会话；请返回会话列表手动进入，或确认该会话仍然存在。"
      ],
      "errmsg.taskArtifactRequired": [
            "Task submission needs an applicable result that belongs to the current task.",
            "提交任务需要一项适用且属于当前任务的成果。"
      ],
      "errmsg.artifactNotCurrent": [
            "The selected result does not belong to the current task version or is superseded; choose another.",
            "所选成果不属于当前任务版本或已被替代，请重新选择。"
      ],
      "errmsg.reportEvidence": [
            "The report omits current applicable check evidence; update it before advancing.",
            "汇报缺少当前适用的检查依据，请补齐后再推进。"
      ],
      "errmsg.storiesNotDelivered": [
            "Required deliverables are not delivered yet.",
            "必需交付项尚未完成交付。"
      ],
      "errmsg.storyIncomplete": [
            "This deliverable's stage activities or confirmations are incomplete or stale.",
            "该交付项的阶段活动或确认仍不完整/已失效。"
      ],
      "errmsg.stageReportArtifact": [
            "A stage report needs a locatable result.",
            "阶段汇报需要一项可定位的成果。"
      ],
      "errmsg.reportArtifactNotCurrent": [
            "The selected result is not a current submitted result of this activity.",
            "所选成果不是本阶段当前已提交的成果。"
      ],
      "errmsg.obsoleteAttempt": [
            "This submission belongs to an obsolete execution; refresh and retry.",
            "提交对应的是过期执行，请刷新后重试。"
      ],
      "errmsg.taskCannotSubmit": [
            "This task cannot be submitted because it is cancelled, accepted, or its inputs changed.",
            "已取消、已验收或输入已变化的任务不能提交。"
      ],
      "errmsg.requirementInactive": [
            "The project is not active; resume it first.",
            "工程当前未在推进，请先恢复。"
      ],
      "errmsg.stageNotActive": [
            "The activity has not started or is closed; review the stage first.",
            "所属阶段尚未开始或已结束，请先查看阶段。"
      ],
      "errmsg.blockingIssues": [
            "Unresolved blocking issues remain; resolve them first.",
            "仍有未解决的阻塞问题，请先处理。"
      ],
      "errmsg.notLeader": [
            "Only the current responsible conversation can advance this operation.",
            "只有当前负责主会话可以推进这一操作。"
      ],
      "errmsg.notExecutor": [
            "You cannot submit another execution's result.",
            "不能提交其他执行会话的结果。"
      ],
      "errmsg.issueScope": [
            "The issue's task/deliverable/stage do not match; choose again.",
            "问题关联的任务/交付项/阶段不一致，请重新选择。"
      ],
      "errmsg.idempotency": [
            "The request id already names another operation; reopen the form.",
            "请求标识已被其他操作使用，请重新打开表单。"
      ],
      "errmsg.staleRevision": [
            "The project changed elsewhere; refresh and submit again.",
            "工程已在别处更新，请刷新后重新提交。"
      ],
      "errmsg.artifactSuperseded": [
            "This result has been superseded.",
            "该成果已被新版本替代。"
      ],
      "errmsg.dependencyRequired": [
            "A dependency needs at least one prerequisite.",
            "添加依赖需要至少一个前置对象。"
      ],
      "errmsg.workspacePath": [
            "The workspace path must be a canonical absolute directory.",
            "工作区路径必须是真实、绝对的目录。"
      ],
      "actionLabel.bindWorkspace": [
            "Bind workspace check",
            "绑定工作区核对"
      ],
      "actionLabel.reserveAttempt": [
            "Reserve execution",
            "准备执行"
      ],
      "actionLabel.attemptStatus": [
            "Record execution status",
            "记录执行状态"
      ],
      "actionLabel.settleAttempt": [
            "Settle execution record",
            "完成执行记录"
      ],
      "actionLabel.queueIntegration": [
            "Queue integration",
            "排队集成"
      ],
      "actionLabel.recordIntegration": [
            "Record integration",
            "记录集成"
      ],
      "actionLabel.staleIntegration": [
            "Check stale integration",
            "核对集成失效"
      ],
      "actionLabel.purgeArchive": [
            "Clean archived outputs",
            "清理归档输出"
      ],
      "actionLabel.recordHostVerification": [
            "Record host verification",
            "登记宿主实跑验证"
      ],
      "stopReason.completed": [
            "Completed",
            "正常结束"
      ],
      "stopReason.failed": [
            "Failed",
            "执行失败"
      ],
      "stopReason.error": [
            "Error",
            "执行错误"
      ],
      "stopReason.interrupted": [
            "Interrupted",
            "执行中断"
      ],
      "stopReason.cancelled": [
            "Cancelled",
            "已取消"
      ],
      "stopReason.aborted": [
            "Aborted",
            "已中止"
      ],
      "stopReason.maxTokens": [
            "Max tokens",
            "达到长度上限"
      ],
      "stopReason.refusal": [
            "Refusal",
            "模型拒绝"
      ],
      "stopReason.unknown": [
            "Unknown",
            "结果未知"
      ],
      "labelSeparator": [
            " : ",
            "："
      ],
      "errmsg.invalidEnum": [
            "This choice is no longer valid; pick one of the offered values.",
            "当前选择无效，请从提供的选项中选择。"
      ],
      "errmsg.requiredMissing": [
            "A required field is missing; fill it before submitting.",
            "必填字段尚未填写，请补齐后再提交。"
      ],
      "errmsg.expectedInteger": [
            "This field needs a whole number.",
            "此字段需要整数。"
      ],
      "errmsg.emptyText": [
            "This text cannot be empty.",
            "此字段不能为空。"
      ],
      "errmsg.deliveryVerification": [
            "Delivery omits applicable overall verification.",
            "交付缺少适用的整体验证。"
      ],
      "errmsg.acceptedNoResult": [
            "Accepted task has no applicable submitted result artifact.",
            "已验收任务没有适用的已提交成果。"
      ],
      "errmsg.archived": [
            "This project is archived and read-only; unarchive it first.",
            "工程已归档且只读，请先取消归档。"
      ],
      "hint.artifactKind": [
            "Examples: scope-brief, design, test-report, delivery-record, release-record, document, execution_result, review. Free text stays allowed.",
            "示例：scope-brief、design、test-report、delivery-record、release-record、document、execution_result、review；仍可填写自定义值。"
      ],
      "example.artifactKind": [
            "e.g. document",
            "例如 document"
      ],
      "tab.insight": [
            "Insight",
            "洞察"
      ],
      "sub.dependencies": [
            "Dependencies",
            "依赖"
      ],
      "sub.traceability": [
            "Traceability",
            "追踪"
      ],
      "sub.timeline": [
            "Timeline",
            "时间线"
      ],
      "insight.loading": [
            "Loading the read-only insight projection…",
            "正在读取只读洞察投影…"
      ],
      "insight.error": [
            "The insight projection could not be loaded. Refresh and try again.",
            "洞察投影读取失败，请刷新后重试。"
      ],
      "insight.empty": [
            "No graph objects in this project yet.",
            "此工程尚无图谱对象。"
      ],
      "insight.emptyTimeline": [
            "No events in this timeline page.",
            "当前时间线页没有事件。"
      ],
      "insight.dependenciesHelp": [
            "{nodes} visible nodes / {edges} edges. Click a node to select and expand it; drag to pan, scroll to zoom.",
            "当前显示 {nodes} 个节点 / {edges} 条边。点击节点可选中并展开；拖动平移，滚轮缩放。"
      ],
      "insight.graphFallback": [
            "The graph renderer is unavailable; the edge table below remains accessible.",
            "图形渲染器不可用；仍可查看下方边表。"
      ],
      "insight.graphTable": [
            "Edge list",
            "边列表"
      ],
      "insight.expandAll": [
            "Expand all",
            "展开全部"
      ],
      "insight.collapseAll": [
            "Collapse all",
            "收起全部"
      ],
      "insight.center": [
            "Center on node",
            "居中显示"
      ],
      "insight.details": [
            "Node details",
            "节点详情"
      ],
      "insight.children": [
            "{count} children",
            "{count} 个子节点"
      ],
      "insight.expandChildren": [
            "Expand children",
            "展开子节点"
      ],
      "insight.collapseChildren": [
            "Collapse children",
            "收起子节点"
      ],
      "insight.openObject": [
            "Open related view",
            "查看对应页面"
      ],
      "insight.selected": [
            "Selected: {title}",
            "已选中：{title}"
      ],
      "insight.shape.requirement": [
            "Rounded box",
            "圆角框"
      ],
      "insight.shape.story": [
            "Box",
            "方框"
      ],
      "insight.shape.stage": [
            "Diamond",
            "菱形"
      ],
      "insight.shape.task": [
            "Circle",
            "圆形"
      ],
      "insight.shape.criterion": [
            "Ellipse",
            "椭圆"
      ],
      "insight.timelineDay": [
            "{count} events",
            "{count} 个事件"
      ],
      "event.relationFrom": [
            "From object",
            "来源对象"
      ],
      "event.relationTo": [
            "To object",
            "目标对象"
      ],
      "event.relationCondition": [
            "Condition",
            "条件"
      ],
      "event.state.removed": [
            "Removed",
            "已移除"
      ],
      "event.recorded": [
            "Recorded at the time",
            "事件当时的记录"
      ],
      "event.legacy": [
            "Legacy record; missing facts were not recorded",
            "旧版记录；缺少的事实未记录"
      ],
      "event.unknown": [
            "Unrecognized event; original identifiers are retained below",
            "未识别的事件；下方保留原始标识"
      ],
      "event.heading": [
            "{object} · {action}",
            "{object} · {action}"
      ],
      "event.objectUnknown": [
            "Object not recorded",
            "对象未记录"
      ],
      "event.actionUnknown": [
            "Action not recognized; see event details",
            "动作未识别，详见事件详情"
      ],
      "event.statusChange": [
            "Status at the time: {before} → {after}",
            "当时状态：{before} → {after}"
      ],
      "event.versionChange": [
            "Version at the time: {before} → {after}",
            "当时版本：{before} → {after}"
      ],
      "event.decision": [
            "Decision recorded at the time: {value}",
            "当时记录的决定：{value}"
      ],
      "event.result": [
            "Check result recorded at the time: {value}",
            "当时记录的检查结果：{value}"
      ],
      "event.basis": [
            "Evidence basis recorded at the time: {value}",
            "当时记录的证据来源：{value}"
      ],
      "event.historyHint": [
            "This page describes past events. Open a current object to inspect its present state.",
            "本页说明过去发生的事件；打开当前对象可查看其现在的状态。"
      ],
      "event.currentHint": [
            "Current locations only; availability does not establish acceptance, valid evidence or file access.",
            "以下仅为当前定位；可定位不代表已验收、证据有效或文件可读。"
      ],
      "event.currentName": [
            "Current location: {name}",
            "当前定位：{name}"
      ],
      "event.factsNotRecorded": [
            "No state or result was recorded in this description.",
            "此说明未记录状态或结果。"
      ],
      "event.refUnavailable": [
            "Current object unavailable; retain this ID and open the original record.",
            "当前对象不可用；可保留此 ID 并打开原记录追查。"
      ],
      "event.refsTruncated": [
            "Showing {shown} of {total} references. Open the original record for the saved links.",
            "显示 {shown} / {total} 个引用；原记录可追查已保存的关联。"
      ],
      "event.textTruncated": [
            "Text shortened from {bytes} UTF-8 bytes. Open the original record for the saved text.",
            "文字由原 {bytes} UTF-8 字节截短；原记录可追查保存的文字。"
      ],
      "event.openOriginal": [
            "Open original event record",
            "打开事件原记录"
      ],
      "event.originalUnavailable": [
            "The original event could not be confirmed at this position. The event identifiers above remain available.",
            "无法确认此位置的事件原记录；仍可使用上方事件标识追查。"
      ],
      "event.relationRecord": [
            "Located relation record",
            "定位的关系记录"
      ],
      "event.relationHint": [
            "This exact relation is shown independently of the visible graph page. Its status is not an acceptance result.",
            "此处展示精确关系记录，与图谱当前页分开；关系状态不代表验收结论。"
      ],
      "insight.timelineDetails": [
            "Event details",
            "事件详情"
      ],
      "insight.timelineActor": [
            "Actor",
            "操作者"
      ],
      "insight.timelineEntity": [
            "Entity",
            "对象"
      ],
      "insight.timelineRevision": [
            "Revision",
            "事务版本"
      ],
      "insight.timelineReason": [
            "Reason",
            "原因"
      ],
      "insight.timelineAction": [
            "Action",
            "动作"
      ],
      "insight.timelineType": [
            "Event type",
            "事件类型"
      ],
      "insight.traceabilityHelp": [
            "Each row is a criterion with its current evidence and explicit coverage.",
            "每行一个验收项，显示当前证据与显式覆盖关系。"
      ],
      "insight.coverage": [
            "Coverage",
            "覆盖"
      ],
      "insight.noCoverage": [
            "No explicit coverage",
            "暂无显式覆盖"
      ],
      "insight.check": [
            "Check",
            "检查"
      ],
      "insight.scope": [
            "Scope",
            "范围"
      ],
      "insight.coveredBy": [
            "Covered by",
            "覆盖来源"
      ],
      "insight.result": [
            "Result",
            "结果"
      ],
      "insight.current": [
            "Current",
            "当前"
      ],
      "insight.stale": [
            "Not current",
            "非当前"
      ],
      "insight.timelineHelp": [
            "A day-by-day axis for the current event page; before/after snapshots are not expanded.",
            "按天排布当前页事件的时间轴；不展开 before/after 快照。"
      ],
      "insight.search": [
            "Find a node",
            "查找节点"
      ],
      "insight.reset": [
            "Reset view",
            "重置视图"
      ],
      "insight.type.requirement": [
            "Requirement",
            "需求"
      ],
      "insight.type.story": [
            "Story",
            "Story"
      ],
      "insight.type.stage": [
            "Stage",
            "阶段"
      ],
      "insight.type.task": [
            "Task",
            "任务"
      ],
      "insight.type.criterion": [
            "Criterion",
            "验收项"
      ],
      "insight.edgeKinds": [
            "Edges: depends_on / implements / references / contract_with / blocks / supersedes / contains",
            "边：depends_on / implements / references / contract_with / blocks / supersedes / contains"
      ],
      "insight.dense": [
            "The graph is dense ({count} nodes); showing the node list instead.",
            "图形过密（{count} 个节点），已切换为节点列表。"
      ],
      "insight.showGraph": [
            "Show the graph anyway",
            "仍要查看图形"
      ],
      "insight.picked": [
            "Located: {id}",
            "已定位：{id}"
      ],
      "trace.state.covered": [
            "Covered",
            "已覆盖"
      ],
      "trace.state.stale": [
            "Stale evidence",
            "证据过期"
      ],
      "trace.state.missing": [
            "Missing evidence",
            "缺少证据"
      ],
      "trace.state.unknown": [
            "Unknown",
            "未知"
      ],
      "insight.loadingShort": [
            "Loading…",
            "加载中…"
      ],
      "insight.result.passed": [
            "Passed",
            "已通过"
      ],
      "insight.result.failed": [
            "Failed",
            "未通过"
      ],
      "insight.result.not_run": [
            "Not run",
            "未执行"
      ],
      "insight.result.not_applicable": [
            "Not applicable",
            "不适用"
      ],
      "insight.result.missing": [
            "No evidence",
            "无证据"
      ],
      "insight.range": [
            "Events {start}–{end} of {total}",
            "事件 {start}–{end} / {total}"
      ],
      "insight.newer": [
            "Newer",
            "较新"
      ],
      "insight.older": [
            "Older",
            "较早"
      ],
      "insight.latest": [
            "Latest",
            "最新"
      ],
      "sub.design": [
            "Design",
            "设计"
      ],
      "design.intro": [
            "Keep design sources and their pre-rendered outputs as versioned artifacts; no live diagram runtime is required.",
            "把设计源文件与预渲染成品作为版本化成果保存；不要求客户端实时渲染图。"
      ],
      "design.none": [
            "No design artifacts yet.",
            "尚无设计成果。"
      ],
      "design.source": [
            "Design source",
            "设计源文件"
      ],
      "design.render": [
            "Pre-rendered output",
            "预渲染成品"
      ],
      "design.format": [
            "Format",
            "格式"
      ],
      "design.review.approved": [
            "Approved",
            "已通过"
      ],
      "design.review.changes_requested": [
            "Changes requested",
            "要求修改"
      ],
      "field.designFormat": [
            "Design format",
            "设计格式"
      ],
      "field.designSource": [
            "Design source text",
            "设计源文本"
      ],
      "field.designRenderOf": [
            "Render of source artifact",
            "对应源成果"
      ],
      "action.review_design": [
            "Review design",
            "评审设计"
      ],
      "quickstart.title": [
            "Start from a requirement",
            "从需求开始"
      ],
      "quickstart.intro": [
            "Tell the Agent what this project should accomplish. It opens a draft session, analyzes the requirement, and waits for your confirmation before creating the project.",
            "告诉 Agent 这个工程要达成什么。它会打开一个草稿会话，分析需求，并在创建工程前等你确认。"
      ],
      "quickstart.label": [
            "What should this project accomplish?",
            "这次要解决什么？"
      ],
      "quickstart.placeholder": [
            "Describe what you want to accomplish, the boundaries, and what done means. You do not need to know Keystone's fields.",
            "描述你想完成的事情、范围和什么算完成；不需要先了解 Keystone 的字段。"
      ],
      "quickstart.workspace": [
            "Workspace",
            "工作区"
      ],
      "quickstart.note": [
            "The Agent will not create Tasks or record user acceptance. Review the draft before starting the project.",
            "Agent 不会创建 Task，也不会代替你验收。请先检查草案，再启动工程。"
      ],
      "quickstart.analyze": [
            "Analyze in a new session",
            "在新会话中分析"
      ],
      "quickstart.busy": [
            "Opening session…",
            "正在打开会话…"
      ],
      "quickstart.manual": [
            "Fill manually",
            "手动填写"
      ],
      "quickstart.failed": [
            "The quickstart session could not be started. Your requirement text is still here; try again.",
            "无法启动 quickstart 会话。原始需求还在，请重试。"
      ],
      "quickstart.openFailed": [
            "The draft session was created but could not be opened. Find it in the session list.",
            "草稿会话已创建，但无法自动打开；请在会话列表中查找。"
      ],
      "quickstart.workspaceHint": [
            "The selected directory becomes the execution workspace; candidates come from recent sessions.",
            "选中的目录会成为执行工作区；候选来自最近会话。"
      ],
      "quickstart.pickWorkspace": [
            "Choose directory…",
            "选择目录…"
      ],
      "quickstart.pickFailed": [
            "Could not open the directory chooser. Enter an absolute path instead.",
            "无法打开目录选择器，请直接输入绝对路径。"
      ],
      "readiness.invalid": [
            "Readiness returned an inconsistent observation; refresh before acting.",
            "准入观察的信息不一致，请刷新后再操作。"
      ],
      "readiness.unavailable": [
            "Next steps are unavailable on this Host. Existing records and original forms remain available.",
            "当前 Host 暂不提供下一步建议；已有记录和原表单仍可查看。"
      ],
      "readiness.stale": [
            "This observation is old. Read current facts before acting.",
            "此观察已过时，请重新读取当前事实后再操作。"
      ],
      "readiness.reasonUnknown": [
            "The Host reported a condition that this client cannot translate. Inspect its original code and references.",
            "Host 返回了暂不认识的条件，请查看原始代码和对象引用。"
      ],
      "readiness.refsTruncated": [
            "Showing only the first references out of {total}; recheck this exact object for details.",
            "仅显示 {total} 项引用中的前一部分；请重新检查此对象并查看详情。"
      ],
      "readiness.acceptedCurrent": [
            "Accepted on the observed current inputs and evidence.",
            "在本次观察的当前输入与证据上已有效验收。"
      ],
      "readiness.acceptanceNotCurrent": [
            "Current acceptance is not established; the saved status remains a separate record.",
            "尚不满足当前有效验收；已保存状态作为独立记录保留。"
      ],
      "readiness.observed": [
            "Host observation: {time}",
            "Host 观察时间：{time}"
      ],
      "readiness.observationHint": [
            "An observation is a point-in-time result. The original guards recheck every write.",
            "观察仅代表读取时点；每次写入仍由原守卫重新检查。"
      ],
      "readiness.actorAllowed": [
            "Observed caller is permitted",
            "本次观察的调用者有权限"
      ],
      "readiness.actorDenied": [
            "Observed caller cannot perform this action",
            "本次观察的调用者不可代办此操作"
      ],
      "readiness.userCommand": [
            "A separate real-user command entry is available",
            "另有真实用户命令入口"
      ],
      "readiness.inputs": [
            "Fields still requiring input",
            "仍需填写"
      ],
      "readiness.hostChecks": [
            "Host checks still required",
            "仍需宿主核对"
      ],
      "readiness.hostUnknown": [
            "Unrecognized Host check; inspect technical details",
            "未知宿主检查，请查看技术详情"
      ],
      "readiness.actionsStale": [
            "Recheck this exact object for a fresh action observation. Earlier pages do not grant current authority.",
            "请重新检查此对象以获取新动作观察；此前分页不代表当前权限。"
      ],
      "readiness.checkAction": [
            "Check: {action}",
            "检查：{action}"
      ],
      "readiness.originalForm": [
            "Open original form (Host checks apply)",
            "打开原表单（由宿主检查）"
      ],
      "readiness.originalAction": [
            "Try original action (Host checks apply)",
            "尝试原操作（由宿主检查）"
      ],
      "readiness.openTask": [
            "View task and next steps",
            "查看任务与下一步"
      ],
      "readiness.refresh": [
            "Refresh read-only facts",
            "刷新只读事实"
      ],
      "readiness.acceptedCount": [
            "Currently accepted {accepted} / {total} tasks",
            "当前有效验收 {accepted} / {total} 项任务"
      ],
      "readiness.countsUnavailable": [
            "Current acceptance count is unavailable",
            "当前有效验收数暂不可用"
      ],
      "readiness.return": [
            "Return to reading position",
            "返回原阅读位置"
      ],
      "readiness.detailOnly": [
            "This separately read detail is not part of the current readiness observation.",
            "此详情单独读取，不属于当前准入观察。"
      ],
      "readiness.targetMissing": [
            "The exact target is unavailable. Its type and ID are retained below.",
            "无法定位该确切对象，下方保留其类型与 ID。"
      ],
      "readiness.targetNotVisible": [
            "The exact target has no visible row in this view. Use the recorded ID to inspect it in project details.",
            "当前视图没有该对象的可见条目，请使用保留的 ID 在工程详情核对。"
      ],
      "readiness.focusFallback": [
            "The original control is no longer present; focus returned to the view.",
            "原控件已不在页面，焦点已返回当前视图。"
      ],
      "readiness.state.idle": [
            "No action observation yet",
            "尚未读取动作观察"
      ],
      "readiness.state.loading": [
            "Reading readiness; prior actions are disabled",
            "正在读取准入，旧动作已禁用"
      ],
      "readiness.state.ready": [
            "Read-only Host facts loaded",
            "已读取 Host 只读事实"
      ],
      "readiness.state.stale": [
            "Readiness is stale; refresh it",
            "准入观察已过时，请刷新"
      ],
      "readiness.state.unavailable": [
            "Next steps are temporarily unavailable",
            "下一步建议暂不可用"
      ],
      "readiness.state.error": [
            "Readiness failed; existing records remain readable",
            "准入读取失败，已有记录仍可查看"
      ],
      "readiness.business.blocked": [
            "Address the first business condition",
            "请先处理首项业务条件"
      ],
      "readiness.business.needs_input": [
            "Provide the required input in the original form",
            "请在原表单补齐输入"
      ],
      "readiness.business.needs_host_check": [
            "Business prefix checked; Host checks remain",
            "业务前置已检查，仍需宿主核对"
      ],
      "readiness.business.eligible": [
            "Observed business prefix passed; execution is not guaranteed",
            "本次观察的业务前置通过，执行仍须实际检查"
      ],
      "readiness.host.delivery_git_baseline": [
            "Delivery Git baseline",
            "交付 Git 基线"
      ],
      "readiness.host.source_and_target_git": [
            "Source and target Git facts",
            "来源与目标 Git 事实"
      ],
      "readiness.host.integration_ancestry_and_frozen_target": [
            "Integration ancestry and frozen target",
            "集成祖先关系与冻结目标"
      ],
      "readiness.host.execution_directory_and_git": [
            "Execution directory and Git",
            "执行目录与 Git"
      ],
      "readiness.host.cross_project_writer_lock": [
            "Writer ownership across projects",
            "跨工程写入责任"
      ],
      "readiness.host.native_route": [
            "Native execution route",
            "原生执行路由"
      ],
      "readiness.host.native_availability_unconfirmed": [
            "Native availability has not been confirmed",
            "原生执行可用性尚未确认"
      ],
      "readiness.host.native_stop_delivery_and_release": [
            "Stop delivery and actual ownership release",
            "停止请求送达与责任实际释放"
      ],
      "readiness.host.native_execution_observation": [
            "Actual native execution state",
            "原生执行实际状态"
      ],
      "readiness.requirement_inactive": [
            "Resume the project before continuing this action.",
            "请先恢复工程推进，再继续此操作。"
      ],
      "readiness.story_workspace_missing": [
            "Bind the Story workspace, then recheck its activity.",
            "请先绑定此交付项的工作区，再重新检查阶段。"
      ],
      "readiness.stage_not_applicable": [
            "Reopen the N/A stage before adding applicable work.",
            "此阶段已标记不适用；添加适用工作前请重新打开。"
      ],
      "readiness.stage_terminal": [
            "Reopen the closed stage before changing its content.",
            "修改内容前请重新打开已结束阶段。"
      ],
      "readiness.stage_not_started": [
            "Start the referenced stage first.",
            "请先开始所引用的阶段。"
      ],
      "readiness.task_execution_active": [
            "Execution still holds this task. Inspect its exact attempt before retrying.",
            "执行仍持有本任务责任；重试前请查看对应执行记录。"
      ],
      "readiness.required_artifact_missing": [
            "Register and include the required result type in the stage report.",
            "请登记必需类型的成果，并在阶段汇报中选入。"
      ],
      "readiness.criterion_not_passed": [
            "Record passing evidence for the referenced current criterion.",
            "请为所引用的当前验收项登记通过依据。"
      ],
      "readiness.current_checks_not_passed": [
            "Current failed or unrun checks still prevent completion.",
            "当前仍有失败或未运行的检查，暂不能完成。"
      ],
      "readiness.check_not_passed": [
            "The current required check has not passed.",
            "当前必需检查尚未通过。"
      ],
      "readiness.blocking_issues": [
            "Resolve the referenced blocking issue and recheck.",
            "请处理所引用的阻塞问题，再重新检查。"
      ],
      "readiness.task_acceptance_not_current": [
            "This task has not been accepted on current inputs.",
            "此任务尚未在当前输入上有效验收。"
      ],
      "readiness.task_submitted_artifact_missing": [
            "The accepted task needs a current applicable submitted result.",
            "已验收任务仍需当前适用且已提交的成果。"
      ],
      "readiness.story_activities_incomplete": [
            "The referenced Story stage or confirmation is incomplete or stale.",
            "所引用的交付项阶段或确认尚未完成，或已失效。"
      ],
      "readiness.story_dependency_unmet": [
            "Complete the referenced Story prerequisite, then recheck.",
            "请先满足所引用的交付项依赖，再重新检查。"
      ],
      "readiness.stage_dependency_unmet": [
            "The referenced prerequisite stage is incomplete or stale.",
            "所引用的前置阶段尚未完成，或已失效。"
      ],
      "readiness.stage_required_stories_incomplete": [
            "This shared stage waits for its required Stories.",
            "此公共阶段需等待必需交付项完成。"
      ],
      "readiness.task_stage_inactive": [
            "Start or reassess the task stage before execution.",
            "执行前请开始或重新核对此任务的阶段。"
      ],
      "readiness.task_not_planned": [
            "This task is not ready for a new execution on its current baseline.",
            "此任务当前状态或基线尚不允许开始新执行。"
      ],
      "readiness.requirement_archived": [
            "Unarchive the project before modifying it.",
            "修改前请先取消工程归档。"
      ],
      "readiness.requirement_cancelled": [
            "The cancelled project cannot perform this action.",
            "已取消工程不能执行此操作。"
      ],
      "readiness.requirement_delivered": [
            "Review or reopen the delivered baseline before adding work.",
            "继续添加工作前，请核对或重新打开已交付基线。"
      ],
      "readiness.task_reassessment_not_needed": [
            "This task does not currently require reassessment.",
            "此任务当前不需要重新核对输入。"
      ],
      "readiness.task_cancelled": [
            "The cancelled task cannot be reassessed.",
            "已取消任务不能重新核对输入。"
      ],
      "readiness.stage_not_fresh_pending": [
            "The stage is not a current pending stage; inspect its recorded state.",
            "此阶段不是当前有效的待开始状态，请查看已登记事实。"
      ],
      "readiness.stage_not_reopenable": [
            "This stage cannot currently be reopened.",
            "此阶段当前不满足重新打开的条件。"
      ],
      "readiness.stage_not_refreshable": [
            "Only a completed, applicable stage can be refrozen.",
            "只有已完成且非不适用的阶段可以重新固化汇报。"
      ],
      "readiness.stage_report_fresh": [
            "The completed activity report already matches its current content and evidence.",
            "该已完成阶段的汇报已与当前内容与证据一致，无需重新固化。"
      ],
      "readiness.refresh_task_not_accepted": [
            "A task in this stage is not accepted on current inputs, so the report cannot be refrozen.",
            "阶段内仍有未按当前输入验收的任务，无法重新固化汇报。"
      ],
      "readiness.task_not_submittable": [
            "Cancelled, accepted or reassessment-needed inputs cannot be submitted here.",
            "已取消、已验收或需要重评的任务暂不能提交。"
      ],
      "readiness.task_submission_not_current": [
            "Only a result submitted on current inputs can be reviewed.",
            "只有基于当前输入提交的成果才能验收。"
      ],
      "readiness.stage_not_advanceable": [
            "The stage must be active or awaiting confirmation on a reassessed baseline.",
            "阶段须在已核对基线上处于进行中或待确认状态。"
      ],
      "readiness.checkpoint_not_pending": [
            "This checkpoint is not awaiting a decision.",
            "此确认点当前未等待决定。"
      ],
      "readiness.integration_workspace_missing": [
            "Bind a verified source workspace before integration.",
            "集成前请绑定已核对的来源工作区。"
      ],
      "readiness.integration_queue_stale": [
            "The integration queue entry is stale or superseded.",
            "此集成队列记录已失效或被替代。"
      ],
      "readiness.story_cancelled": [
            "A cancelled Story cannot be completed.",
            "已取消交付项不能登记完成。"
      ],
      "readiness.story_integration_missing": [
            "Record integration evidence for this Story's current version.",
            "请登记此交付项当前版本的集成依据。"
      ],
      "readiness.required_stories_incomplete": [
            "Required Stories have not all completed delivery.",
            "必需交付项尚未全部完成交付。"
      ],
      "readiness.requirement_activities_incomplete": [
            "A shared stage or confirmation is incomplete or stale.",
            "工程公共阶段或确认尚未完成，或已失效。"
      ],
      "readiness.run_not_leader": [
            "Open the current leader conversation to organize execution.",
            "请前往当前负责主会话组织执行。"
      ],
      "readiness.cancel_not_parent_or_managed": [
            "The current Agent cannot stop this unmanaged attempt; use the real-user entry when offered.",
            "当前 Agent 无权停止此未受管执行；有真实用户入口时可明确使用。"
      ],
      "readiness.user_source_required": [
            "This operation requires an explicit real-user command.",
            "此操作需要真实用户显式命令。"
      ],
      "readiness.child_run_forbidden": [
            "A bound expert cannot change the execution plan.",
            "受绑定专家无权改写执行安排。"
      ],
      "readiness.cancel_authority_unconfirmed": [
            "Stop authority has not been confirmed; recheck the attempt.",
            "停止权限尚未核对，请重新检查此执行记录。"
      ],
      "readiness.provider_unavailable": [
            "Native execution is unavailable on this Host.",
            "此 Host 当前不提供原生执行。"
      ],
      "readiness.runtime_not_actor": [
            "Runtime facts do not grant planning or user authority.",
            "运行时事实不授予计划或用户权限。"
      ],
      "readiness.user_command_required": [
            "A trusted real-user command is required.",
            "此操作需要可信的真实用户命令。"
      ],
      "readiness.child_artifact_stage": [
            "An expert result must remain in its bound task stage.",
            "专家成果必须属于其绑定任务的阶段。"
      ],
      "readiness.child_issue_scope": [
            "An expert issue must remain in its assigned responsibility.",
            "专家问题必须属于其分配的责任范围。"
      ],
      "readiness.not_leader": [
            "Use the current leader or the bound task executor for this action.",
            "请使用当前负责主会话或本任务绑定执行者办理此操作。"
      ],
      "readiness.stage_report_stale": [
            "Create a report matching the current content and evidence versions.",
            "请提交与当前内容版本和证据版本一致的汇报。"
      ],
      "readiness.stage_not_applicable_stale": [
            "The N/A stage no longer satisfies its recorded constraints.",
            "此阶段已不满足原先不适用的条件。"
      ],
      "readiness.report_task_result_missing": [
            "Include the referenced current submitted task result in the report.",
            "请在汇报中选入所引用的当前已提交任务成果。"
      ],
      "readiness.report_artifact_stale": [
            "The report references a replaced result; submit a current report.",
            "汇报引用了被替代的成果，请重新提交当前汇报。"
      ],
      "readiness.stage_verification_not_passed": [
            "The referenced current check failed or has not run.",
            "所引用的当前检查失败或尚未运行。"
      ],
      "readiness.report_verification_missing": [
            "Include all referenced applicable verification records in the report.",
            "请把所引用的适用验证记录全部选入汇报。"
      ],
      "readiness.dispatch_workspace_missing": [
            "The required execution workspace is not available; review its binding.",
            "所需执行工作区不可用，请核对工作区绑定。"
      ],
      "readiness.child_requirement": [
            "The expert is bound to another project.",
            "该专家绑定的是其他工程。"
      ],
      "readiness.child_action": [
            "A bound expert cannot perform overall planning or acceptance.",
            "受绑定专家无权办理整体计划或验收。"
      ],
      "readiness.child_binding_stale": [
            "A newer attempt replaced this expert binding.",
            "该专家绑定已被新的执行尝试替代。"
      ],
      "readiness.child_verification_type": [
            "An expert can only verify its own task.",
            "专家只能验证自己的任务。"
      ],
      "readiness.child_verification_target": [
            "An expert can only verify its exact bound task.",
            "专家只能验证自己绑定的确切任务。"
      ],
      "readiness.child_task": [
            "The result must belong to the expert's bound task.",
            "成果必须属于专家绑定的任务。"
      ],
      "readiness.child_stage": [
            "The result stage does not match the bound task.",
            "成果阶段与绑定任务不符。"
      ],
      "readiness.child_story": [
            "The result Story does not match the bound task.",
            "成果交付项与绑定任务不符。"
      ],
      "readiness.child_submit_attempt": [
            "An expert cannot submit as a different attempt.",
            "专家不能以其他执行尝试的身份提交。"
      ],
      "readiness.criterionNoCoverage": [
            "This exact criterion is recorded in the project; it has no row on the loaded coverage page.",
            "工程中保存了此确切验收项；已加载的覆盖页没有其条目。"
      ],
      "readiness.reportCurrent": [
            "Report matches the observed current content and evidence.",
            "汇报与本次观察的当前内容和证据一致。"
      ],
      "readiness.reportNotCurrent": [
            "A matching current report has not been established.",
            "尚无与当前内容和证据一致的汇报。"
      ],
      "readiness.requiresConfirmation": [
            "The stage policy requires real-user confirmation.",
            "此阶段策略要求真实用户确认。"
      ],
      "field.verifyCommands": [
            "Host verification commands",
            "宿主验证命令"
      ],
      "field.label": [
            "Label",
            "显示名称"
      ],
      "field.command": [
            "Command",
            "命令"
      ],
      "field.args": [
            "Arguments",
            "命令参数"
      ],
      "field.timeoutMs": [
            "Timeout (ms)",
            "超时时间（毫秒）"
      ],
      "field.baseRef": [
            "Base commit or branch",
            "基线提交或分支"
      ],
      "field.artifact": [
            "Stage artifact",
            "阶段成果"
      ],
      "autopilot.title": [
            "Autopilot conductor",
            "自动推进引擎"
      ],
      "autopilot.run": [
            "Run to checkpoint",
            "自动推进到确认点"
      ],
      "autopilot.stop": [
            "Stop autopilot",
            "停止推进"
      ],
      "autopilot.running": [
            "Autopilot running…",
            "正在自动推进…"
      ],
      "autopilot.stopping": [
            "Stopping…",
            "正在停止…"
      ],
      "autopilot.steps": [
            "Steps: {count}",
            "步数：{count}"
      ],
      "autopilot.trace": [
            "Conductor trace",
            "推进记录"
      ],
      "autopilot.idle": [
            "Ready to run ready stages, host checks, and diff reviews up to the next checkpoint.",
            "就绪阶段、宿主实跑门禁与独立 Diff 评审将自动推进至下一人工确认点。"
      ],
      "autopilot.stopReason.waiting_checkpoint": [
            "Paused at human checkpoint",
            "已停在人工确认点"
      ],
      "autopilot.stopReason.step_complete": [
            "Step completed",
            "单步推进完成"
      ],
      "autopilot.stopReason.verification_failed": [
            "Host verification failed",
            "宿主实跑门禁失败"
      ],
      "autopilot.stopReason.needs_review": [
            "Needs manual review",
            "等待人工或主会话验收"
      ],
      "autopilot.stopReason.review_changes_requested": [
            "Review requested changes",
            "评审要求修改"
      ],
      "autopilot.stopReason.blocked": [
            "Blocked by issue or check",
            "被阻塞项拦截"
      ],
      "autopilot.stopReason.needs_reconcile": [
            "Needs execution reconciliation",
            "需先核对未确认执行"
      ],
      "autopilot.stopReason.needs_workspace": [
            "Needs workspace binding",
            "需先绑定工作区"
      ],
      "autopilot.stopReason.provider_unavailable": [
            "Execution provider unavailable",
            "执行后端不可用"
      ],
      "autopilot.stopReason.cancelled": [
            "Stopped",
            "已停止"
      ],
      "autopilot.stopReason.max_steps": [
            "Step limit reached",
            "已达步数上限"
      ],
      "autopilot.stopReason.idle": [
            "No ready work",
            "暂无可推进工作"
      ],
      "autopilot.stopReason.delivered": [
            "Project delivered",
            "工程已交付"
      ],
      "autopilot.stopReason.inactive": [
            "Project inactive",
            "工程未处于推进状态"
      ],
      "autopilot.stopReason.failed": [
            "Conductor failed",
            "推进异常结束"
      ],
      "autopilot.stopReason.not_leader": [
            "Leader changed",
            "主会话负责人已变更"
      ],
      "verify.hostProof": [
            "Host proof",
            "宿主实跑凭据"
      ],
      "verify.command": [
            "Command",
            "执行命令"
      ],
      "verify.exitCode": [
            "Exit code",
            "退出码"
      ],
      "verify.gitHead": [
            "Git HEAD",
            "Git HEAD"
      ],
      "verify.clean": [
            "Clean",
            "干净"
      ],
      "verify.dirty": [
            "Uncommitted changes",
            "存在未提交改动"
      ],
      "verify.duration": [
            "Duration",
            "耗时"
      ],
      "verify.timedOut": [
            "Timed out",
            "已超时"
      ],
      "diff.packetTitle": [
            "Checkpoint review packet",
            "确认点审阅包"
      ],
      "diff.loading": [
            "Loading Git diff and host checks…",
            "正在读取 Git diff 与宿主验真记录…"
      ],
      "diff.none": [
            "No bound Git workspace diff in this scope.",
            "当前范围没有已绑定 Git 工作区的代码改动。"
      ],
      "diff.changedFiles": [
            "{count} changed files",
            "{count} 个变更文件"
      ],
      "diff.commitsAhead": [
            "{count} commits ahead",
            "领先 {count} 个提交"
      ],
      "diff.uncommitted": [
            "Uncommitted changes",
            "有未提交改动"
      ],
      "diff.clean": [
            "Clean tree",
            "工作区干净"
      ],
      "diff.showDiff": [
            "View unified diff",
            "查看完整 Diff"
      ],
      "diff.hostChecksSummary": [
            "Host-verified checks: {passed}/{total} passed",
            "宿主实跑门禁：{passed}/{total} 通过"
      ],
      "readiness.about": [
            "About readiness",
            "关于状态说明"
      ],
      "autopilot.pipeline": [
            "Autopilot pipeline",
            "自动推进流程"
      ],
      "autopilot.phase.provision": [
            "Provision",
            "准备"
      ],
      "autopilot.phase.dispatch": [
            "Execute",
            "执行"
      ],
      "autopilot.phase.verify": [
            "Host verify",
            "宿主验证"
      ],
      "autopilot.phase.review": [
            "Review",
            "评审"
      ],
      "autopilot.phase.checkpoint": [
            "Checkpoint",
            "检查点"
      ],
      "autopilot.state.done": [
            "Done",
            "已完成"
      ],
      "autopilot.state.active": [
            "In progress",
            "进行中"
      ],
      "autopilot.state.waiting": [
            "Waiting",
            "等待确认"
      ],
      "autopilot.state.failed": [
            "Needs attention",
            "需处理"
      ],
      "autopilot.state.idle": [
            "Not started",
            "未开始"
      ],
      "diff.noHostChecks": [
            "No host verification commands recorded for this stage yet.",
            "当前阶段尚未记录宿主验证命令。"
      ],
      "diff.hostChecksTitle": [
            "Host verification proof",
            "宿主验证实证"
      ],
      "diff.taskSummary": [
            "Stage tasks: {accepted} / {total} accepted",
            "阶段任务：已验收 {accepted} / {total}"
      ],
      "diff.filesChanged": [
            "Changed files",
            "变更文件"
      ],
      "diff.moreFiles": [
            "+{count} more",
            "另有 {count} 个文件"
      ],
      "diff.truncated": [
            "Showing first {shown} of {total} diff lines.",
            "仅展示前 {shown} / {total} 行差异。"
      ],
      "diff.output": [
            "Command output",
            "命令输出"
      ],
      "checkpoint.quickApprove": [
            "Approve checkpoint",
            "批准检查点"
      ],
      "checkpoint.quickRequestChanges": [
            "Request changes",
            "退回修改"
      ],
      "result.hostGateBadge": [
            "Host verified {passed} / {total}",
            "宿主验证通过 {passed} / {total}"
      ],
      "diff.unified": [
            "Unified",
            "行内视图"
      ],
      "diff.split": [
            "Side-by-side",
            "并排对比"
      ],
      "diff.syntaxOn": [
            "Syntax",
            "语法高亮"
      ],
      "diff.expandAll": [
            "Expand all files",
            "展开全部文件"
      ],
      "diff.collapseAll": [
            "Collapse all files",
            "收起全部文件"
      ],
      "diff.showMoreLines": [
            "Show {count} more lines",
            "展开剩余 {count} 行"
      ],
      "diff.loadingFile": [
            "Loading file diff…",
            "正在读取单文件 Diff…"
      ],
      "diff.binaryFile": [
            "Binary file changed",
            "二进制文件已变更"
      ],
      "diff.untrackedFile": [
            "New untracked file",
            "新增未跟踪文件"
      ],
      "diff.noDiffContent": [
            "No textual diff content available for this file.",
            "此文件暂无可展示的文本差异内容。"
      ],
      "diff.oldLine": [
            "Old",
            "旧"
      ],
      "diff.newLine": [
            "New",
            "新"
      ],
      "diff.openDrawer": [
            "Open review drawer",
            "在右侧抽屉中审阅"
      ],
      "file.previewVisual": [
            "Preview diagram/image",
            "预览图像/图表"
      ],
      "file.visualAsset": [
            "Visual preview",
            "可视化预览"
      ],
      "file.error.unsafeSvg": [
            "This SVG could not be safely parsed for preview. Use Download original file instead.",
            "此 SVG 无法通过安全解析校验，请改用“下载原文件”。"
      ],
      "design.previewCanvas": [
            "Open diagram canvas",
            "打开画布预览"
      ],
      "design.comparePrevious": [
            "Compare with previous render",
            "对比上一版渲染"
      ],
      "design.previousRender": [
            "Previous render",
            "上一版"
      ],
      "design.currentRender": [
            "Current render",
            "当前版"
      ],
      "canvas.zoomIn": [
            "Zoom in",
            "放大"
      ],
      "canvas.zoomOut": [
            "Zoom out",
            "缩小"
      ],
      "canvas.fit": [
            "Fit",
            "适应"
      ],
      "canvas.actualSize": [
            "100%",
            "100%"
      ],
      "canvas.checkerboard": [
            "Grid",
            "网格底纹"
      ],
      "canvas.fullscreen": [
            "Fullscreen",
            "全屏查看"
      ],
      "canvas.exitFullscreen": [
            "Exit fullscreen",
            "退出全屏"
      ],
      "insight.minimap": [
            "Minimap",
            "缩略图"
      ],
      "insight.fullscreen": [
            "Fullscreen graph",
            "全屏图谱"
      ],
      "insight.fit": [
            "Fit view",
            "适应画布"
      ],
      "insight.zoomIn": [
            "Zoom in",
            "放大"
      ],
      "insight.zoomOut": [
            "Zoom out",
            "缩小"
      ],
      "insight.upstream": [
            "Upstream prerequisites",
            "上游前置"
      ],
      "insight.downstream": [
            "Downstream impact",
            "下游影响"
      ],
      "insight.blockingPath": [
            "Blocking edge present",
            "存在阻塞链"
      ],
      "insight.traceFilter.all": [
            "All ({count})",
            "全部（{count}）"
      ],
      "insight.traceFilter.attention": [
            "Attention ({count})",
            "需关注（{count}）"
      ],
      "insight.traceFilter.passed": [
            "Passed ({count})",
            "已通过（{count}）"
      ],
      "insight.traceFilter.stale": [
            "Stale ({count})",
            "已过期（{count}）"
      ],
      "insight.traceFilter.missing": [
            "Missing ({count})",
            "缺失（{count}）"
      ],
      "insight.traceFilter.cancelled": [
            "Cancelled ({count})",
            "已取消（{count}）"
      ],
      "insight.traceSearch": [
            "Filter criteria…",
            "筛选验收条件…"
      ],
      "insight.coverageBarLabel": [
            "Criterion evidence distribution (counts)",
            "验收条件证据分布（按真实计数）"
      ],
      "insight.coverageSummary": [
            "Passed {passed} · Stale {stale} · Missing {missing} · Other {other}",
            "通过 {passed} · 过期 {stale} · 缺失 {missing} · 其他 {other}"
      ],
      "insight.timelineMode.events": [
            "Events",
            "事件轨"
      ],
      "insight.timelineMode.swimlanes": [
            "Execution swimlanes",
            "执行泳道"
      ],
      "insight.swimlanesHelp": [
            "Factual execution spans and checkpoint wait intervals from recorded timestamps (active/unknown runs stay open-ended).",
            "基于已登记时间戳展示真实执行耗时与确认等待区间（运行中/未知尝试保持开放右端，不预测结束时间）。"
      ],
      "insight.swimlanesEmpty": [
            "No recorded execution attempts or checkpoint wait intervals yet.",
            "暂无已记录的执行耗时或确认等待区间。"
      ],
      "insight.laneWait": [
            "Confirmation wait",
            "确认等待"
      ],
      "insight.laneOpenEnded": [
            "In progress / open-ended",
            "进行中 / 未结束"
      ],
      "drawer.resize": [
            "Resize inspector drawer",
            "拖拽调整抽屉宽度"
      ],
      "drawer.close": [
            "Close inspector",
            "关闭右侧面板"
      ],
      "cmdk.button": [
            "Jump",
            "快速跳转"
      ],
      "cmdk.title": [
            "Command palette",
            "命令与跳转面板"
      ],
      "cmdk.placeholder": [
            "Jump to Story, Stage, Task, Artifact, Tab, Action, or Project…",
            "搜索并跳转到交付项、阶段、任务、成果、页签、允许动作或工程…"
      ],
      "cmdk.empty": [
            "No matching items in the current context.",
            "当前上下文没有匹配项。"
      ],
      "cmdk.group.tabs": [
            "Views",
            "视图页签"
      ],
      "cmdk.group.objects": [
            "Project objects",
            "工程对象"
      ],
      "cmdk.group.actions": [
            "Permitted actions",
            "当前可执行动作"
      ],
      "cmdk.group.projects": [
            "Switch project",
            "切换工程"
      ],
      "cmdk.hint": [
            "↑↓ Navigate · Enter Open · Esc Close",
            "↑↓ 选择 · Enter 打开 · Esc 关闭"
      ],
      "action.scaffold_audit": [
            "Scaffold read-only audit tracks",
            "生成多轨只读摸底任务"
      ],
      "field.ownedPaths": [
            "Owned write paths",
            "负责写入路径（ownedPaths）"
      ],
      "field.forbiddenPaths": [
            "Forbidden paths",
            "禁碰保护路径（forbiddenPaths）"
      ],
      "field.tracks": [
            "Audit tracks",
            "只读摸底轨道"
      ],
      "field.visualBrief": [
            "Stage visual brief",
            "阶段直观图解"
      ],
      "autopilot.stopReason.scope_violation": [
            "Blocked by path scope violation",
            "触碰越界路径已拦截"
      ],
      "scope.violationWarn": [
            "Path scope violation: {files}",
            "路径所有权越界：{files}"
      ],
      "visualBrief.title": [
            "Stage visual brief",
            "阶段直观图解"
      ],
      "visualBrief.mode.architecture": [
            "Architecture topology",
            "架构拓扑"
      ],
      "visualBrief.mode.causal": [
            "Causal rationale",
            "因果推演"
      ],
      "visualBrief.mode.flow": [
            "Execution flow",
            "逻辑流转"
      ],
      "visualBrief.source.agent": [
            "Curated brief",
            "方案提炼"
      ],
      "visualBrief.source.synthesized": [
            "Synthesized from stage records",
            "基于已登记事实合成"
      ],
      "visualBrief.kind.entry": [
            "Context",
            "输入基线"
      ],
      "visualBrief.kind.module": [
            "Module",
            "核心模块"
      ],
      "visualBrief.kind.store": [
            "Workspace / Store",
            "存储与工作区"
      ],
      "visualBrief.kind.gate": [
            "Verification gate",
            "验证门禁"
      ],
      "visualBrief.kind.risk": [
            "Risk / Boundary",
            "风险与边界"
      ],
      "visualBrief.kind.outcome": [
            "Outcome",
            "阶段产物"
      ],
      "visualBrief.edge.flow": [
            "flows to",
            "流向"
      ],
      "visualBrief.edge.causes": [
            "drives",
            "驱动"
      ],
      "visualBrief.edge.guards": [
            "guards",
            "门禁守护"
      ],
      "visualBrief.edge.depends": [
            "depends on",
            "依赖"
      ],
      "visualBrief.causalTitle": [
            "Key decisions & trade-offs",
            "核心抉择与因果权衡"
      ],
      "visualBrief.why": [
            "Motivation",
            "痛点动因"
      ],
      "visualBrief.decision": [
            "Decision",
            "方案抉择"
      ],
      "visualBrief.tradeoff": [
            "Trade-off & risk",
            "收益与代价"
      ],
      "visualBrief.spineTitle": [
            "Logical spine & anchors",
            "逻辑梳理主干"
      ],
      "visualBrief.clearFocus": [
            "Clear highlight",
            "清除高亮"
      ],
      "visualBrief.openAnchor": [
            "Inspect {type}: {label}",
            "查看{type}：{label}"
      ],
      "visualBrief.expand": [
            "Show stage visual brief",
            "展开阶段直观图解"
      ],
      "visualBrief.collapse": [
            "Hide stage visual brief",
            "收起阶段直观图解"
      ],
      "visualBrief.directionLR": [
            "Horizontal",
            "横向流向"
      ],
      "visualBrief.directionTB": [
            "Vertical",
            "纵向分层"
      ],
      "visualBrief.zoomReset": [
            "Reset view",
            "重置视图"
      ],
      "visualBrief.nonCodeSummary": [
            "Document-driven stage · review visual brief above",
            "文档与方案主导阶段 · 请优先结合上方直观图解审阅"
      ],
      "settings.seats": [
            "Swarm seats (Worker & Reviewer)",
            "Swarm 异构席位（Worker 与独立审查）"
      ],
      "settings.seatsHelp": [
            "Configure independent model, preset, and thinking level for execution workers vs. fresh-context diff reviewers. Leave blank to inherit host defaults.",
            "为高频执行 Worker 与独立上下文 Diff Reviewer 分别配置预设、模型与思考档位；留空则继承宿主默认路由。"
      ],
      "settings.workerSeat": [
            "Worker seat",
            "执行席位（Worker）"
      ],
      "settings.reviewerSeat": [
            "Diff Reviewer seat",
            "独立审查席位（Diff Reviewer）"
      ],
      "settings.seatPreset": [
            "Preset",
            "预设模式"
      ],
      "settings.seatModel": [
            "Model",
            "模型"
      ],
      "settings.seatThinking": [
            "Reasoning",
            "思考档位"
      ],
      "settings.seatInherit": [
            "Inherit host default",
            "继承宿主默认"
      ],
      "visualBrief.chainHint": [
            "Click any node to highlight upstream causes and downstream impact.",
            "点击任一节点可高亮上下游因果链路并联动主干锚点。"
      ],
      "action.cancel_requirement": [
            "Cancel or archive project",
            "终止或归档工程"
      ],
      "formIntro.cancel_requirement": [
            "Stops this unfinished project without deleting historical facts. Keep 'Archive immediately' checked to move it straight into the archived catalog.",
            "终止当前未完成的工程推进且不删除任何历史记录；保持勾选「同时归档工程」可一步将其移入已归档目录。"
      ],
      "field.archive": [
            "Archive immediately",
            "同时归档工程"
      ],
      "archive.cancelAndArchive": [
            "Cancel & archive project",
            "终止并归档工程"
      ],
      "cancelProject": [
            "Cancel project",
            "终止工程"
      ],
      "settings.refreshCatalog": [
            "Refresh DSH models",
            "刷新可用模型"
      ],
      "settings.catalogLoading": [
            "Loading DSH models & presets…",
            "正在读取 DSH 可用模型与专家预设…"
      ],
      "settings.catalogSummary": [
            "DSH catalog: {providers} providers · {models} models · {presets} presets",
            "已同步 DSH 目录：{providers} 个提供商 · {models} 个可用模型 · {presets} 个专家预设"
      ],
      "settings.catalogEmpty": [
            "No configured DSH models detected yet. Configure a model provider in DSH Settings first, then click Refresh.",
            "暂未检测到 DSH 可用模型；请先在 DSH 宿主设置中配置模型提供商，再点击刷新。"
      ],
      "settings.seatDefaultSuffix": [
            " (DSH default)",
            "（DSH 默认）"
      ],
      "settings.seatSavedCustom": [
            "Saved custom: {value}",
            "已保存配置：{value}"
      ],
      "settings.seatThinkingModelDefault": [
            "Follow model default ({effort})",
            "跟随模型默认（{effort}）"
      ],
      "field.role": [
            "Specialist role",
            "专家角色"
      ],
      "field.annotations": [
            "Inline annotations",
            "行内批注"
      ],
      "enum.domain_analyst": [
            "Domain Analyst (read-only)",
            "领域专家（只读）"
      ],
      "enum.architect": [
            "System Architect (read-only)",
            "系统架构师（只读）"
      ],
      "enum.implementer": [
            "Implementer",
            "开发工程师"
      ],
      "enum.qa_challenger": [
            "QA Challenger (no src writes)",
            "对抗测试专家（禁改源码）"
      ],
      "enum.critic": [
            "Diff Critic (read-only)",
            "独立代码审查员（只读）"
      ],
      "enum.release_steward": [
            "Release Steward",
            "交付官"
      ],
      "autopilot.stopReason.stalled_loop": [
            "Stopped by @monitor (repeated failure loop)",
            "@monitor 检测到重复失败循环已自动中止"
      ],
      "settings.rosterToggle": [
            "Fine-tune 5 stage specialist seats (optional; blank inherits Worker / Reviewer above)",
            "按阶段微调 5 类专家席位（可选；留空自动继承上方主力执行 / 深度审查槽）"
      ],
      "settings.roster.domainAnalyst": [
            "Domain Analyst",
            "领域顾问"
      ],
      "settings.roster.architect": [
            "System Architect",
            "系统架构师"
      ],
      "settings.roster.implementer": [
            "Implementer",
            "开发工程师"
      ],
      "settings.roster.qaChallenger": [
            "QA Challenger",
            "对抗测试员"
      ],
      "settings.roster.releaseSteward": [
            "Release Steward",
            "交付官"
      ],
      "visualBrief.addNote": [
            "+ Annotate",
            "+ 写批注"
      ],
      "visualBrief.notePlaceholder": [
            "Add inline steering comment for this item…",
            "输入针对此节点的行内批注，将随确认决定一并提交…"
      ],
      "visualBrief.queueNote": [
            "Queue chip",
            "暂存批注"
      ],
      "visualBrief.queuedNotes": [
            "{count} queued inline comments (submitted with decision)",
            "已暂存 {count} 条行内批注（点击批准或打回时一并提交）"
      ],
      "visualBrief.clearNotes": [
            "Clear all",
            "清空批注"
      ],
      "learning.title": [
            "Proposal-gated reflection (/learn)",
            "工程复盘经验提案（/learn 只读提炼）"
      ],
      "learning.generate": [
            "Generate learning proposal",
            "提炼经验提案"
      ],
      "learning.loading": [
            "Synthesizing project learnings…",
            "正在基于门禁与打回记录提炼经验提案…"
      ],
      "learning.help": [
            "Read-only analysis of scope bounces, host check failures, and human annotations. Never mutates global rules automatically.",
            "仅基于本工程真实越界、实跑失败与人类批注只读生成草案，绝不静默改写全局规则。"
      ],
      "learning.copy": [
            "Copy Markdown",
            "复制 Markdown"
      ],
      "learning.copied": [
            "Copied to clipboard",
            "已复制提案内容"
      ],
      "field.targetLabel": [
            "Target label",
            "批注对象名称"
      ],
      "field.comment": [
            "Comment",
            "批注内容"
      ],
      "enum.node": [
            "Topology node",
            "拓扑节点"
      ],
      "enum.causal": [
            "Causal rationale",
            "因果决策"
      ],
      "enum.spine": [
            "Logical spine",
            "逻辑主干"
      ],
      "enum.file": [
            "File",
            "文件"
      ],
      "enum.general": [
            "General",
            "通用"
      ],
      "settings.inheritFromWorker": [
            "Follow Worker",
            "跟随执行槽"
      ],
      "settings.inheritFromReviewer": [
            "Follow Reviewer",
            "跟随审查槽"
      ],
      "settings.seatWorkerDesc": [
            "Default for Implementation & Delivery",
            "默认用于实现与交付阶段"
      ],
      "settings.seatReviewerDesc": [
            "Default for Scope, Design, Validation & Diff Review",
            "默认用于立项、设计、验证与独立审查"
      ],
      "settings.seatCustomized": [
            "Custom",
            "已自定义"
      ],
      "settings.seatReset": [
            "Reset",
            "重置"
      ],
      "settings.rosterColRole": [
            "Stage specialist",
            "阶段专家"
      ],
      "settings.rosterCount": [
            "{count}/5 customized",
            "已微调 {count}/5"
      ],
      "settings.rosterAllInherit": [
            "All inherited",
            "全部继承上方席位"
      ],
      "settings.rosterMeta.domainAnalyst": [
            "Scope · Read-only · Inherits Reviewer",
            "立项 · 只读 · 继承审查槽"
      ],
      "settings.rosterMeta.architect": [
            "Design · Read-only · Inherits Reviewer",
            "设计 · 只读 · 继承审查槽"
      ],
      "settings.rosterMeta.implementer": [
            "Implementation · Inherits Worker",
            "实现 · 继承执行槽"
      ],
      "settings.rosterMeta.qaChallenger": [
            "Validation · No src/** · Inherits Reviewer",
            "验证 · 禁改源码 · 继承审查槽"
      ],
      "settings.rosterMeta.releaseSteward": [
            "Delivery · Inherits Worker",
            "交付 · 继承执行槽"
      ],
      "settings.followDefault": [
            "Follow default",
            "跟随默认"
      ]
} /* KEYSTONE_MESSAGES_END */;
    const DICTS = {
      en: Object.fromEntries(Object.entries(MESSAGES).map(([key, values]) => [key, values[0]])),
      zh: Object.fromEntries(Object.entries(MESSAGES).map(([key, values]) => [key, values[1]])),
    };

    const ENTRY_CSS = ".ks-shortcut{display:inline-flex;align-items:center;justify-content:center;gap:5px;background:none;border:0;border-radius:6px;color:var(--dsw-alias-label-secondary);padding:6px;cursor:pointer;font:inherit}.ks-shortcut:hover{background:var(--ks-surface-2);color:var(--dsw-alias-label-primary)}.ks-shortcut:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}.ks-shortcut svg{display:block;flex:none}";
    const CSS = `
.ks-menu{position:relative;margin:0}
.ks-menu>summary{list-style:none;display:inline-flex;align-items:center;gap:4px;cursor:pointer}
.ks-menu>summary::-webkit-details-marker{display:none}
.ks-menu[open]>summary{background:var(--dsw-alias-interactive-bg-hover)}
.ks-menu>div{position:absolute;right:0;top:calc(100% + 4px);z-index:20;display:flex;flex-direction:column;gap:4px;min-width:190px;padding:6px;border:1px solid var(--dsw-alias-border-l2);border-radius:9px;background:var(--dsw-alias-bg-base);box-shadow:var(--ks-shadow-lg);animation:ks-pop-in 150ms var(--ks-ease-out)}
.ks-menu>div .ks-button{justify-content:flex-start;width:100%}
.ks-modal{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-start;justify-content:center;padding:5vh 16px 24px;background:var(--dsw-alias-bg-mask-1);overflow:auto;backdrop-filter:blur(2px)}
.ks-modal.ks-modal-top{z-index:90}
.ks-dialog{width:min(780px,100%);max-height:90vh;overflow:auto;background:var(--ks-surface-1);border:1px solid var(--ks-line-strong);border-radius:var(--ks-radius-panel);box-shadow:var(--ks-shadow-lg);padding:16px 18px 14px;animation:ks-pop-in 160ms var(--ks-ease-out)}
.ks-dialog:focus-visible{outline:none}
.ks-quickstart .ks-field + .ks-field{margin-top:10px}
.ks-dialog .ks-form-blocked{margin:0 0 6px;width:100%}
.ks-form-actions{position:sticky;bottom:-14px;margin:12px 0 -14px;padding:10px 0 12px;background:var(--dsw-alias-bg-base);z-index:2}
.ks-feedback-success{color:var(--dsw-alias-state-success-primary)}
.ks-focus-row p{margin:1px 0}
.ks-focus.ks-focus-empty{background:var(--ks-surface-2);border-color:var(--dsw-alias-border-l1)}
.ks-focus-empty .ks-empty-line{margin:2px 0 6px}
.ks-linkbtn{border:0;background:none;padding:0;color:var(--dsw-alias-link);font:inherit;font-size:inherit;cursor:pointer;text-align:left}
.ks-linkbtn:hover{text-decoration:underline;text-underline-offset:2px}
.ks-root.ks-readonly .ks-button.primary:disabled{background:var(--ks-surface-2);color:var(--dsw-alias-label-secondary);border-color:var(--dsw-alias-border-l1);opacity:.75}
.ks-top .ks-title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* Keystone semantic layer: maps Host --dsw-alias-* tokens to --ks-* aliases; no literal colors. */
.ks-root{
--ks-surface-1:var(--dsw-alias-bg-base);
--ks-surface-2:var(--dsw-alias-bg-layer-1);
--ks-surface-3:var(--dsw-alias-bg-layer-2);
--ks-surface-raised:var(--dsw-alias-bg-layer-3);
--ks-line:var(--dsw-alias-border-l1);
--ks-line-strong:var(--dsw-alias-border-l2);
--ks-line-faint:color-mix(in srgb,var(--dsw-alias-border-l1) 55%,transparent);
--ks-text:var(--dsw-alias-label-primary);
--ks-text-muted:var(--dsw-alias-label-secondary);
--ks-text-quiet:var(--dsw-alias-label-tertiary);
--ks-text-on-accent:var(--dsw-alias-label-primary-foreground);
--ks-accent:var(--dsw-alias-brand-primary);
--ks-accent-fill:var(--dsw-alias-button-primary-fill);
--ks-accent-soft:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,var(--dsw-alias-bg-layer-1));
--ks-success:var(--dsw-alias-state-success-primary);
--ks-warn:var(--dsw-alias-state-warn-primary);
--ks-danger:var(--dsw-alias-state-error-primary);
--ks-info:var(--dsw-alias-state-business-primary);
--ks-idle:var(--dsw-alias-state-idle-primary);
--ks-focus:var(--dsw-alias-brand-primary);
--ks-radius-control:8px;--ks-radius-card:10px;--ks-radius-panel:12px;
--ks-space-1:4px;--ks-space-2:8px;--ks-space-3:12px;--ks-space-4:16px;--ks-space-5:24px;
--ks-shadow-sm:0 1px 2px color-mix(in srgb,var(--dsw-alias-bg-mask-1) 14%,transparent);
--ks-shadow-md:0 4px 12px color-mix(in srgb,var(--dsw-alias-bg-mask-1) 18%,transparent);
--ks-shadow-lg:0 16px 42px color-mix(in srgb,var(--dsw-alias-bg-mask-1) 34%,transparent);
--ks-ease-out:cubic-bezier(0.16,1,0.3,1);
--ks-motion:150ms}
@keyframes ks-pulse{0%,100%{box-shadow:0 0 0 0 color-mix(in srgb,var(--ks-info) 46%,transparent)}70%{box-shadow:0 0 0 6px transparent}}
@keyframes ks-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
@keyframes ks-pop-in{from{opacity:0;transform:translateY(4px) scale(0.985)}to{opacity:1;transform:translateY(0) scale(1)}}
@keyframes ks-panel-in{from{opacity:0;transform:translateY(3px)}to{opacity:1;transform:translateY(0)}}
@keyframes ks-drawer-in{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:translateX(0)}}
.ks-root{container-type:inline-size;box-sizing:border-box;display:flex;overflow-anchor:none;flex-direction:column;height:100%;min-height:0;width:100%;overflow:auto;scroll-padding-top:64px;scrollbar-gutter:stable;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;line-height:1.6;isolation:isolate;-webkit-font-smoothing:antialiased}
.ks-root *{box-sizing:border-box}
.ks-root button,.ks-root input,.ks-root select,.ks-root textarea{font:inherit;color:inherit}
.ks-root h1,.ks-root h2,.ks-root h3,.ks-root h4,.ks-root p{margin:0}
.ks-icon{display:block;flex:none}
.ks-muted,.ks-help{color:var(--ks-text-muted);font-size:12.5px;line-height:1.55;font-weight:400}
.ks-meta{display:flex;align-items:center;flex-wrap:wrap;gap:3px 10px;font-size:12px;color:var(--ks-text-muted)}
.ks-toolbar{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
.ks-spacer{flex:1;min-width:0}
.ks-button{display:inline-flex;align-items:center;justify-content:center;gap:5px;border:1px solid var(--ks-line);border-radius:var(--ks-radius-control);background:var(--ks-surface-2);color:var(--ks-text);padding:0 12px;height:32px;font-size:13px;line-height:1;cursor:pointer;white-space:nowrap;text-decoration:none;transition:background-color var(--ks-motion) ease-out,color var(--ks-motion) ease-out,border-color var(--ks-motion) ease-out,transform 90ms ease-out,box-shadow var(--ks-motion) ease-out}
.ks-button:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);border-color:var(--ks-line-strong)}
.ks-button:active:not(:disabled){transform:scale(0.98)}
.ks-button.primary{background:var(--ks-accent-fill);color:var(--ks-text-on-accent);border-color:transparent;font-weight:600;box-shadow:var(--ks-shadow-sm)}
.ks-button.primary:hover:not(:disabled){background:var(--dsw-alias-button-info-hover);opacity:.96}
.ks-button.ghost{border-color:transparent;background:none}
.ks-button.ghost:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
.ks-button.danger{color:var(--dsw-alias-state-error-primary)}
.ks-button.small{height:28px;padding:0 10px;font-size:12px;border-radius:6px}
.ks-button:disabled{opacity:.5;cursor:not-allowed;background:var(--ks-surface-3);color:var(--ks-text-muted)}
.ks-iconbtn{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border:1px solid transparent;border-radius:var(--ks-radius-control);background:none;color:var(--ks-text-muted);cursor:pointer;flex:none;transition:background-color var(--ks-motion) ease-out,color var(--ks-motion) ease-out,transform 90ms ease-out}
.ks-iconbtn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.ks-iconbtn:active:not(:disabled){transform:scale(0.96)}
.ks-iconbtn:disabled{opacity:.4;cursor:not-allowed}
.ks-root :focus-visible{outline:2px solid var(--ks-focus);outline-offset:2px}
.ks-badge{display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 9px;border:1px solid var(--ks-line);border-radius:999px;background:var(--ks-surface-2);color:var(--ks-text-muted);font-size:12px;line-height:1;white-space:nowrap;flex:none}
.ks-badge .ks-dot{width:6px;height:6px;border-radius:50%;background:currentColor;flex:none}
.ks-badge.success{color:var(--dsw-alias-label-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 32%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 9%,var(--dsw-alias-bg-layer-1))}
.ks-badge.success .ks-dot{background:var(--dsw-alias-state-success-primary)}
.ks-badge.warning{color:var(--dsw-alias-label-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 38%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,var(--dsw-alias-bg-layer-1))}
.ks-badge.warning .ks-dot{background:var(--dsw-alias-state-warn-primary)}
.ks-badge.error{color:var(--dsw-alias-label-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 32%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 9%,var(--dsw-alias-bg-layer-1))}
.ks-badge.error .ks-dot{background:var(--dsw-alias-state-error-primary)}
.ks-badge.info{color:var(--dsw-alias-label-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 32%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 9%,var(--dsw-alias-bg-layer-1))}
.ks-badge.info .ks-dot{background:var(--dsw-alias-state-business-primary)}
.ks-badge.idle{color:var(--dsw-alias-label-secondary)}
.ks-pill{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 7px;border-radius:999px;background:var(--dsw-alias-interactive-bg-hover);color:var(--ks-text-muted);font-size:12px;line-height:1;font-weight:500}
.ks-pill.warn{color:var(--dsw-alias-state-warn-label);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 14%,transparent)}
.ks-note{padding:9px 12px;border:1px solid var(--ks-line);border-left:3px solid var(--dsw-alias-border-l3);border-radius:7px;background:var(--ks-surface-2);margin:10px 0;overflow-wrap:anywhere;font-size:12.5px}
.ks-note.warning{border-left-color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 7%,var(--dsw-alias-bg-layer-1))}
.ks-note.error{border-left-color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 7%,var(--dsw-alias-bg-layer-1))}
.ks-note.success{border-left-color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 7%,var(--dsw-alias-bg-layer-1))}
.ks-note p{margin:2px 0}
.ks-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:28px 16px;text-align:center;color:var(--ks-text-muted);font-size:13px;border:1px dashed var(--ks-line);border-radius:var(--ks-radius-card);background:color-mix(in srgb,var(--ks-surface-2) 60%,transparent)}
.ks-empty-art{color:var(--ks-text-quiet);opacity:.72}
.ks-empty-line{margin:0 0 16px;color:var(--ks-text-muted);font-size:12px}
.ks-error{color:var(--dsw-alias-state-error-primary)}
.ks-warnline{color:var(--dsw-alias-label-primary);font-weight:600;font-size:12px;margin:6px 0}
.ks-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 10px}
.ks-heading h2,.ks-heading h3{margin:0;font-size:15px;font-weight:650;line-height:1.4}
.ks-heading h1{margin:0;font-size:20px;font-weight:650;line-height:1.3;overflow-wrap:anywhere}
.ks-list{padding-left:18px;margin:4px 0 10px;font-size:12.5px}
.ks-list li{margin:2px 0;overflow-wrap:anywhere}
.ks-keyvalues{display:grid;grid-template-columns:minmax(96px,150px) minmax(0,1fr);gap:4px 12px;margin:8px 0;font-size:12px}
.ks-keyvalues dt{color:var(--dsw-alias-label-secondary);font-weight:400}
.ks-keyvalues dd{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
.ks-about-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:6px 24px;align-items:start;margin-top:4px}
.ks-code{padding:10px;background:var(--ks-surface-2);border:1px solid var(--ks-line);border-radius:var(--ks-radius-control);max-height:380px;overflow:auto;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere}
.ks-json,.ks-code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace}
.ks-root details{margin:6px 0}
.ks-root summary{cursor:pointer;color:var(--dsw-alias-label-secondary);font-size:12px}
.ks-root a{color:var(--dsw-alias-link);text-underline-offset:2px}
.ks-tech{font-size:12px;margin:6px 0}
.ks-tech>summary{cursor:pointer;color:var(--ks-text-muted);padding:2px 0;font-size:12px}
.ks-field{display:flex;flex-direction:column;gap:5px;min-width:0}
.ks-field.wide{grid-column:1/-1}
.ks-label{font-weight:550;font-size:12px}
.ks-required{color:var(--dsw-alias-state-warn-label)}
.ks-field input:not([type=checkbox]):not([type=radio]),.ks-field select,.ks-field textarea,.ks-filter,.ks-searchrow input,.ks-searchrow select{width:100%;border:1px solid var(--ks-line);border-radius:7px;background:var(--dsw-alias-bg-base);padding:6px 9px;min-height:32px;font-size:12.5px}
.ks-field input:read-only,.ks-field textarea:read-only{background:var(--dsw-alias-bg-layer-2)}
.ks-field input:focus-visible,.ks-field select:focus-visible,.ks-field textarea:focus-visible,.ks-searchrow input:focus-visible,.ks-searchrow select:focus-visible{border-color:var(--dsw-alias-brand-primary)}
.ks-field textarea{resize:vertical;line-height:1.55;min-height:74px}
.ks-fieldset{border:1px solid var(--ks-line);border-radius:8px;padding:10px;min-width:0;margin:0}
.ks-fieldset legend{font-size:12px;font-weight:550;padding:0 4px}
.ks-choice{display:flex;align-items:flex-start;gap:7px;margin:4px 0;font-size:12px}
.ks-choice input{accent-color:var(--dsw-alias-brand-primary);margin-top:3px;flex:0 0 auto}
.ks-choices{max-height:230px;overflow:auto}
.ks-choice-copy{display:flex;flex-direction:column}
.ks-choice-copy small{font-size:12px;color:var(--dsw-alias-label-secondary)}
.ks-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 14px;margin:10px 0}
.ks-form-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:12px;padding-top:10px;border-top:1px solid var(--dsw-alias-border-l1)}
.ks-form-group{padding-bottom:12px;margin-bottom:12px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.ks-form-group>h3{font-size:13px;line-height:1.5;margin:0 0 8px}
.ks-form-group:last-child{border-bottom:0}
.ks-field-hint{color:var(--ks-text-muted);font-size:12px;line-height:1.55}
.ks-form-intro{background:var(--ks-surface-2);border-radius:8px;padding:8px 10px;line-height:1.55;font-size:12px;color:var(--dsw-alias-label-secondary);margin:0 0 12px}
.ks-editor{padding:0;border:0;background:none;margin:0}
.ks-editor-context{margin:0 0 8px;font-weight:600;font-size:13px}
.ks-form-advanced{margin-top:10px;border-top:1px solid var(--dsw-alias-border-l1);padding-top:8px}
.ks-form-advanced>summary{cursor:pointer;color:var(--ks-text-muted)}
.ks-form-advanced>.ks-toolbar{margin:8px 0}
.ks-form-advanced .ks-field{margin:8px 0}
.ks-editor textarea.ks-json{min-height:220px}
.ks-field .ks-identity{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12px}
.ks-inline-editor{padding:10px;border:1px solid var(--ks-line);border-radius:8px;margin:6px 0;background:var(--ks-surface-2)}
.ks-button,.ks-iconbtn,.ks-badge,.ks-pill{transition:background-color var(--ks-motion) ease-out,color var(--ks-motion) ease-out,border-color var(--ks-motion) ease-out}
@media (prefers-reduced-motion:reduce){.ks-root *,.ks-root *::before,.ks-root *::after{transition:none!important;animation:none!important;scroll-behavior:auto!important}}
`;
    const WORKBENCH_CSS = `
.ks-insight-graph{height:420px;min-height:320px;border:1px solid var(--ks-line);border-radius:8px;background:var(--dsw-alias-bg-base);overflow:hidden;margin:8px 0}
.ks-insight-table{border:1px solid var(--ks-line);border-radius:8px;overflow:hidden;margin:8px 0;font-size:12px}
.ks-insight-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr);gap:8px;padding:7px 9px;border-top:1px solid var(--dsw-alias-border-l1);align-items:start}
.ks-insight-row:first-child{border-top:0}
.ks-insight-row span{min-width:0;overflow-wrap:anywhere}
.ks-insight-head{color:var(--dsw-alias-label-secondary);background:var(--ks-surface-2);font-weight:600}
.ks-insight-coverage .ks-insight-row{grid-template-columns:minmax(0,2fr) minmax(70px,.7fr) minmax(0,1.2fr) minmax(110px,.8fr)}
.ks-insight-timeline{list-style:none;margin:8px 0;padding:0;border-left:2px solid var(--dsw-alias-border-l2)}
.ks-insight-timeline li{padding:6px 10px;margin:0 0 6px;background:var(--ks-surface-2);border-radius:0 6px 6px 0}
.ks-timeline{display:flex;flex-direction:column;gap:8px;margin:8px 0}
.ks-timeline-scroll{overflow-x:auto;padding:2px 2px 10px;border:1px solid var(--ks-line);border-radius:10px;background:var(--ks-surface-2)}
.ks-timeline-track{display:flex;align-items:stretch;gap:10px;min-width:100%;position:relative;padding:0 12px 4px}
.ks-timeline-track::before{content:"";position:absolute;left:12px;right:12px;top:34px;height:2px;background:var(--dsw-alias-border-l2)}
.ks-timeline-day{position:relative;display:flex;flex:1 0 240px;flex-direction:column;gap:8px;min-width:240px;padding:0 4px 4px;color:var(--ks-text)}
.ks-timeline-day-head{display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:28px;padding:0 2px;font-size:12px;color:var(--ks-text-muted)}
.ks-timeline-day-head time{font-weight:650;color:var(--ks-text)}
.ks-timeline-day-head::after{content:"";position:absolute;left:50%;top:27px;width:9px;height:9px;border-radius:50%;background:var(--dsw-alias-brand-primary);transform:translateX(-50%);box-shadow:0 0 0 3px var(--ks-surface-2)}
.ks-timeline-events{display:flex;flex-direction:column;gap:6px;padding-top:8px}
.ks-timeline-event{min-width:0;overflow-wrap:anywhere;border:1px solid var(--ks-line);border-left:3px solid var(--ks-idle);border-radius:8px;background:var(--dsw-alias-bg-base);padding:8px 10px;font-size:13px;line-height:1.55}
.ks-timeline-event>summary{cursor:pointer;list-style:none;display:flex;flex-direction:column;gap:2px}
.ks-timeline-event>summary::-webkit-details-marker{display:none}
.ks-event-summary{white-space:pre-wrap;overflow-wrap:anywhere}.ks-event-ref{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px}.ks-event-ref .ks-button{height:auto;white-space:normal;text-align:start;overflow-wrap:anywhere;max-width:100%}
.ks-timeline-event .ks-timeline-event-type{font-weight:650;color:var(--ks-text);overflow-wrap:anywhere}
.ks-timeline-event[data-family="requirement"]{border-left-color:var(--dsw-alias-state-business-primary)}
.ks-timeline-event[data-family="story"]{border-left-color:var(--dsw-alias-brand-primary)}
.ks-timeline-event[data-family="stage"]{border-left-color:var(--dsw-alias-state-warn-primary)}
.ks-timeline-event[data-family="task"]{border-left-color:var(--dsw-alias-state-idle-primary)}
.ks-timeline-event[data-family="verification"],.ks-timeline-event[data-family="artifact"]{border-left-color:var(--dsw-alias-state-success-primary)}
.ks-timeline-event[data-family="issue"]{border-left-color:var(--dsw-alias-state-error-primary)}
.ks-timeline-event[data-family="archive"]{border-left-color:var(--ks-text-quiet)}
.ks-timeline-facts{display:grid;grid-template-columns:1fr;gap:2px 0;margin:6px 0 0;padding:6px 0 0;border-top:1px solid var(--ks-line-faint);font-size:12px}
.ks-timeline-facts dt{color:var(--ks-text-muted);font-size:11.5px}
.ks-timeline-facts dd{margin:0 0 5px;overflow-wrap:anywhere;color:var(--ks-text)}
.ks-insight-detail{margin:8px 0;padding:10px 12px;border:1px solid var(--ks-line);border-radius:8px;background:var(--ks-surface-2)}
.ks-insight-detail h4{margin:0 0 6px;font-size:13px;line-height:1.4;overflow-wrap:anywhere}
.ks-insight-detail .ks-keyvalues{margin:4px 0}
.ks-insight-shape{display:inline-block;width:10px;height:10px;border:1px solid var(--ks-line-strong);background:var(--dsw-alias-state-idle-primary);flex:none}
.ks-insight-shape[data-type="stage"]{transform:rotate(45deg);width:9px;height:9px}
.ks-insight-shape[data-type="task"]{border-radius:50%}
.ks-insight-shape[data-type="criterion"]{border-radius:50%;width:12px;height:8px;background:var(--dsw-alias-state-success-primary)}
.ks-insight-shape[data-type="requirement"]{border-radius:4px;background:var(--dsw-alias-state-business-primary)}
.ks-insight-shape[data-type="story"]{border-radius:2px;background:var(--dsw-alias-brand-primary)}
.ks-insight-tools select{padding:5px 8px;border:1px solid var(--ks-line);border-radius:6px;background:var(--ks-surface-2);color:var(--ks-text);font-size:12.5px;max-width:180px}
.ks-project-card.ks-archived{border-style:dashed}
.ks-archive-banner{border-left-color:var(--ks-text-quiet)}

.ks-shell{display:flex;flex-direction:column;flex:0 0 auto;width:100%;max-width:none;min-height:100%;margin:0;padding:0 20px 44px}
.ks-welcome{max-width:520px;margin:14vh auto 0;text-align:center;color:var(--dsw-alias-label-secondary)}
.ks-welcome>.ks-icon{margin:0 auto 14px;color:var(--dsw-alias-brand-primary)}
.ks-welcome h2{font-size:17px;color:var(--dsw-alias-label-primary);margin:0 0 8px}
.ks-welcome p{margin:0 0 14px;line-height:1.6}
.ks-top{position:sticky;top:0;z-index:12;display:flex;align-items:center;gap:8px;padding:10px 0;background:var(--dsw-alias-bg-base);border-bottom:1px solid var(--dsw-alias-border-l1)}
.ks-top .ks-title{font-size:16px;font-weight:650;line-height:1.35;margin:0;overflow-wrap:anywhere;min-width:0}
.ks-top .ks-title-hint{font-size:12px;color:var(--dsw-alias-label-tertiary);font-weight:400;margin-left:2px}
.ks-top .ks-spacer{flex:1}
.ks-project-header{display:flex;align-items:flex-start;gap:10px;flex-wrap:wrap;padding:14px 0 4px}
.ks-project-header h1{font-size:19px;font-weight:650;line-height:1.35;margin:0;overflow-wrap:anywhere;min-width:0}
.ks-project-header .ks-toolbar{margin-left:auto;flex-wrap:wrap}
.ks-project-goal{color:var(--dsw-alias-label-secondary);font-size:12.5px;line-height:1.55;margin:4px 0 0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ks-statline{display:flex;align-items:center;flex-wrap:wrap;gap:3px 14px;padding:8px 0 12px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.ks-statline strong{color:var(--dsw-alias-label-primary);font-weight:600}
.ks-statline .ks-grow{flex:1;min-width:8px}
.ks-scope{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.ks-scope select{border:1px solid var(--ks-line);border-radius:6px;background:var(--ks-surface-2);height:26px;padding:0 6px;max-width:230px;font-size:12px}
.ks-readonly-banner{display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap;padding:6px 10px;margin:4px 0 10px;border:1px solid var(--ks-line);border-radius:8px;background:var(--ks-surface-2);font-size:12px;color:var(--dsw-alias-label-secondary)}
.ks-readonly-banner>.ks-grow{flex:1 1 280px;min-width:0}
.ks-readonly-banner .ks-spacer{flex:1}
.ks-tabs{display:flex;align-items:stretch;gap:2px;border-bottom:1px solid var(--dsw-alias-border-l1);margin:2px 0 12px;overflow-x:auto;scrollbar-width:none}
.ks-tab{display:inline-flex;align-items:center;gap:6px;border:0;border-bottom:2px solid transparent;background:none;color:var(--dsw-alias-label-secondary);padding:8px 10px;font-size:13px;cursor:pointer;white-space:nowrap;transition:color var(--ks-motion) ease-out}
.ks-tab:hover{color:var(--dsw-alias-label-primary)}
.ks-tab[aria-selected=true]{color:var(--dsw-alias-label-primary);font-weight:600}
.ks-subtabs{display:inline-flex;align-items:center;gap:2px;padding:2px;border:1px solid var(--ks-line);border-radius:8px;background:var(--ks-surface-2);margin:0 0 12px;max-width:100%;overflow-x:auto}
.ks-subtab{border:0;border-radius:6px;background:none;color:var(--dsw-alias-label-secondary);padding:4px 10px;height:24px;font-size:12px;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:5px}
.ks-subtab[aria-selected=true],.ks-subtab[aria-pressed=true]{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);box-shadow:inset 0 0 0 1px var(--dsw-alias-border-l2);font-weight:600}
.ks-panel{min-width:0;width:100%}
.ks-panel:focus,.ks-panel:focus-visible{outline:none}
.ks-overview{min-width:0;width:100%}
.ks-tabpanel{display:flex;flex-direction:column;flex:0 0 auto;width:100%;min-width:0}
.ks-tabpanel:focus,.ks-tabpanel:focus-visible{outline:none}
.ks-tabpanel>*{min-width:0}
.ks-subtabs-empty{min-height:32px;visibility:hidden;background:none;border-color:transparent;box-shadow:none}
.ks-tabs,.ks-subtabs{scrollbar-width:none}
.ks-tabs::-webkit-scrollbar,.ks-subtabs::-webkit-scrollbar{display:none}
.ks-task-main-actions{margin-top:2px}
.ks-panel-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 10px}
.ks-panel-head h2{font-size:13px;font-weight:650;margin:0}
.ks-panel-head p{margin:3px 0 0}
.ks-block{margin:0 0 18px}
.ks-block-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:0 0 7px}
.ks-block-head h2{font-size:13px;font-weight:650;margin:0}
.ks-block-head .ks-meta{font-size:12px}
.ks-statline+.ks-focus,.ks-focus+section{margin-top:0}
.ks-focus{border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 30%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 7%,var(--dsw-alias-bg-layer-1));border-radius:var(--ks-radius-card);padding:10px 13px 4px;margin:0 0 16px}
.ks-focus-head{display:flex;align-items:center;gap:8px;margin:0 0 4px}
.ks-focus-head h2{font-size:13px;font-weight:650;margin:0}
.ks-focus-head .ks-spacer{flex:1}
.ks-focus-row{display:flex;align-items:center;gap:10px;padding:7px 0;border-top:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 18%,var(--dsw-alias-border-l1));font-size:12.5px}
.ks-focus-row:first-of-type{border-top:0}
.ks-focus-row .ks-grow{flex:1;min-width:0}
.ks-focus-row strong{font-weight:600}
.ks-focus-row .ks-help{font-size:12px}
.ks-pipe{display:flex;flex-direction:column;gap:1px;margin:0 0 18px}
.ks-pipe-group{display:grid;grid-template-columns:minmax(88px,128px) minmax(0,1fr);gap:10px;align-items:start;padding:6px 0}
.ks-pipe-label{font-size:12px;color:var(--dsw-alias-label-secondary);padding-top:5px;overflow-wrap:anywhere;line-height:1.4}
.ks-pipe-steps{display:flex;align-items:center;flex-wrap:wrap;gap:4px}
.ks-pipe-arrow{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:1;padding:0 1px;user-select:none}
.ks-step{display:inline-flex;align-items:center;gap:6px;max-width:100%;border:1px solid var(--ks-line);border-radius:999px;background:var(--ks-surface-2);color:var(--dsw-alias-label-secondary);padding:2px 9px;height:24px;font-size:12px;line-height:1;cursor:pointer;white-space:nowrap}
.ks-step:hover{border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary)}
.ks-step[data-state=active]{color:var(--dsw-alias-label-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 40%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 8%,var(--dsw-alias-bg-layer-1));font-weight:600}
.ks-step[data-state=waiting_confirmation]{color:var(--dsw-alias-label-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 45%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,var(--dsw-alias-bg-layer-1));font-weight:600}
.ks-step[data-state=waiting_confirmation] .ks-step-dot{background:var(--dsw-alias-state-warn-primary)}
.ks-step[data-state=completed]{color:var(--dsw-alias-label-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 30%,transparent)}
.ks-step[data-state=completed] .ks-step-dot{background:var(--dsw-alias-state-success-primary)}
.ks-step[data-state=active] .ks-step-dot{background:var(--dsw-alias-state-business-primary)}
.ks-step[data-state=skipped]{color:var(--dsw-alias-label-tertiary);text-decoration:line-through}
.ks-step-dot{width:6px;height:6px;border-radius:50%;background:currentColor;flex:none}
.ks-step-status{font-size:12px;opacity:.85}
.ks-result-row{display:flex;align-items:flex-start;gap:10px;padding:7px 0;border-top:1px solid var(--dsw-alias-border-l1);font-size:12.5px}
.ks-result-row:first-child{border-top:0;padding-top:0}
.ks-result-main{flex:1;min-width:0}
.ks-result-title{font-weight:600;margin:0;line-height:1.45;overflow-wrap:anywhere}
.ks-result-note{margin:2px 0 0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.5}
.ks-work-row{display:flex;align-items:center;gap:10px;padding:6px 0;border-top:1px solid var(--dsw-alias-border-l1);font-size:12.5px}
.ks-work-row:first-child{border-top:0;padding-top:0}
.ks-work-row .ks-grow{flex:1;min-width:0}
.ks-story-reader-list{display:flex;flex-direction:column;gap:8px;margin:0 0 16px}
.ks-story-reader-row{border:1px solid var(--ks-line);border-radius:var(--ks-radius-card);background:var(--ks-surface-2);padding:10px 12px;min-width:0;font-size:12.5px}
.ks-story-reader-row:hover{border-color:var(--dsw-alias-border-l2)}
.ks-story-reader-head{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;min-width:0}
.ks-story-count{margin-left:auto;font-size:12px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;white-space:nowrap}
.ks-story-line{display:flex;align-items:baseline;gap:8px;margin:5px 0 0;line-height:1.5;min-width:0}
.ks-story-line-label{flex:none;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.ks-story-line-value{min-width:0;overflow-wrap:anywhere}
.ks-story-actions{margin-top:8px}
.ks-story-reader-panel{margin-top:8px;padding-top:8px;border-top:1px solid var(--dsw-alias-border-l1);min-width:0}
.ks-story-panel-group+.ks-story-panel-group{margin-top:10px}
.ks-story-panel-group h4{font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary);margin:0 0 2px}
.ks-story-panel-row{display:flex;align-items:flex-start;gap:8px;padding:6px 0;border-top:1px solid var(--dsw-alias-border-l1)}
.ks-story-panel-row:first-of-type{border-top:0}
.ks-story-panel-row .ks-grow{flex:1;min-width:0}
.ks-story-panel-row strong{overflow-wrap:anywhere}
.ks-story-shared{margin:0 0 10px;padding:8px 10px;border:1px dashed var(--ks-line);border-radius:var(--ks-radius-card);min-width:0}
.ks-story-shared .ks-help{margin:0 0 6px}
@container (max-width:560px){.ks-story-line{flex-direction:column;gap:1px}.ks-story-count{margin-left:0;width:100%}}
.ks-project-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:10px;margin:0 0 14px}
.ks-project-card{display:flex;flex-direction:column;gap:8px;min-width:0;padding:13px 14px;border:1px solid var(--ks-line);border-radius:var(--ks-radius-card);background:var(--ks-surface-2)}
.ks-project-card:hover{border-color:var(--dsw-alias-border-l2)}
.ks-project-status{display:flex;align-items:center;gap:8px;font-size:12px}
.ks-project-status .ks-grow{flex:1;min-width:0}
.ks-project-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}
.ks-project-head h3{margin:0;font-size:13.5px;font-weight:650;line-height:1.4;min-width:0}
.ks-card-title{border:0;background:none;padding:0;text-align:left;font:inherit;font-weight:inherit;color:inherit;cursor:pointer;line-height:inherit;overflow-wrap:anywhere}
.ks-card-title:hover{color:var(--dsw-alias-link)}
.ks-card-goal{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ks-chips{display:flex;align-items:center;flex-wrap:wrap;gap:3px 10px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.ks-card-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:auto;padding-top:2px}
.ks-searchrow{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0 12px}
.ks-searchrow input[type=search]{flex:1;min-width:160px}
.ks-searchrow select{width:auto;min-width:120px}
.ks-viewtoggle{display:inline-flex;gap:2px;padding:2px;border:1px solid var(--ks-line);border-radius:8px;background:var(--ks-surface-2)}
.ks-viewtoggle .ks-subtab{height:24px}
.ks-lanes{display:grid;grid-template-columns:repeat(var(--ks-lane-count,3),minmax(0,1fr));gap:9px;align-items:start}
.ks-lane{min-width:0;border:1px solid var(--ks-line);border-radius:var(--ks-radius-card);background:var(--ks-surface-2);overflow:hidden}
.ks-lane-head{display:flex;align-items:center;gap:7px;padding:8px 10px;font-size:12px;font-weight:600;border-bottom:1px solid var(--dsw-alias-border-l1)}
.ks-lane-head .ks-dot{width:7px;height:7px;border-radius:50%;background:var(--dsw-alias-state-idle-primary);flex:none}
.ks-lane[data-lane=attention] .ks-lane-head .ks-dot{background:var(--dsw-alias-state-error-primary)}
.ks-lane[data-lane=submitted] .ks-lane-head .ks-dot{background:var(--dsw-alias-state-warn-primary)}
.ks-lane[data-lane=running] .ks-lane-head .ks-dot{background:var(--dsw-alias-state-business-primary)}
.ks-lane[data-lane=accepted] .ks-lane-head .ks-dot{background:var(--dsw-alias-state-success-primary)}
.ks-lane-head .ks-pill{margin-left:auto}
.ks-lane-list{display:flex;flex-direction:column;gap:7px;padding:7px;max-height:64vh;overflow-y:auto}
.ks-lane-empty{padding:22px 8px;text-align:center;color:var(--ks-text-muted);font-size:12px}
.ks-task-card{display:flex;flex-direction:column;gap:6px;min-width:0;padding:10px;border:1px solid var(--ks-line);border-radius:8px;background:var(--dsw-alias-bg-base)}
.ks-task-card h3{margin:0;font-size:12.5px;font-weight:600;line-height:1.45}
.ks-card-summary{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ks-task-card .ks-toolbar{gap:5px}
.ks-task-notices .ks-note{padding:6px 8px;margin:0;font-size:12px}
.ks-task-notices .ks-help{margin:2px 0}
.ks-stage-guidance{font-size:12px;color:var(--dsw-alias-label-secondary)}
.ks-stage-guidance .ks-button{margin-top:4px}
.ks-list-view{display:flex;flex-direction:column;gap:8px}
.ks-list-view .ks-lane-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr));max-height:none;overflow:visible}
.ks-density-compact .ks-task-card{padding:8px;gap:4px}
.ks-density-compact .ks-task-card .ks-card-summary{-webkit-line-clamp:1}
.ks-density-compact .ks-task-card[data-compact-summary=true]>.ks-card-summary{display:none}
.ks-empty-lane-toggle{margin:8px 0 10px}
.ks-task-detail{max-width:100%}
.ks-task-detail .ks-heading h2{font-size:15px}
.ks-task-result{margin:8px 0;white-space:pre-wrap;overflow-wrap:anywhere;max-height:220px;overflow:auto;font-size:12.5px}
.ks-review-facts{margin:10px 0;padding:9px 10px;border:1px solid var(--ks-line);border-radius:8px;background:var(--ks-surface-2)}
.ks-review-facts h3{font-size:12.5px;margin:0 0 4px}
.ks-stage-links{display:flex;flex-direction:column;gap:4px;margin:4px 0}
.ks-stage-link,.ks-recovery-target{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;font-size:12px}
.ks-stage-link .ks-help{font-size:12px}
.ks-stage-link .ks-button{height:24px;padding:0 7px;font-size:12px}
.ks-prerequisites{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;margin:4px 0}
.ks-story-card{display:flex;flex-direction:column;gap:7px;padding:12px 14px;margin:0 0 9px;border:1px solid var(--ks-line);border-radius:var(--ks-radius-card);background:var(--ks-surface-2)}
.ks-story-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}
.ks-story-head h3{margin:0;font-size:13.5px;font-weight:650;line-height:1.4;overflow-wrap:anywhere}
.ks-artifact-card{border:1px solid var(--ks-line);border-radius:var(--ks-radius-card);background:var(--ks-surface-2);padding:12px 14px;margin:0 0 9px;min-width:0}
.ks-artifact-history{opacity:.82}
.ks-artifact-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap}
.ks-artifact-head h3{margin:0 0 3px;font-size:13px;font-weight:650;line-height:1.45;overflow-wrap:anywhere}
.ks-artifact-body{margin:8px 0 0;border:1px solid var(--ks-line);border-radius:8px;background:var(--dsw-alias-bg-layer-2);padding:8px 10px}
.ks-artifact-body h4{margin:0 0 4px;font-size:12px;color:var(--dsw-alias-label-secondary);font-weight:500}
.ks-file-text{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font-family:inherit;font-size:12px;line-height:1.55;max-height:240px;overflow:auto}
.ks-artifact-file{margin:8px 0 0;border-top:1px dashed var(--dsw-alias-border-l1);padding-top:8px}
.ks-file-actions{margin:0 0 4px}
.ks-file-preview{margin:8px 0 0;border:1px solid var(--ks-line);border-radius:8px;background:var(--dsw-alias-bg-base);padding:9px 10px}
.ks-file-preview>strong{font-size:12px}
.ks-result-context{margin:8px 0;color:var(--dsw-alias-label-secondary);font-size:12px}
.ks-result-context p{margin:3px 0}
.ks-result-context strong{color:var(--dsw-alias-label-primary)}
.ks-result-history{margin:12px 0}
.ks-result-history>summary{font-weight:600}
.ks-verification-card{border:1px solid var(--ks-line);border-radius:9px;background:var(--ks-surface-2);padding:10px 12px;margin:0 0 8px}
.ks-verification-card h3{margin:0;font-size:12.5px;font-weight:600}
.ks-verification-evidence,.ks-report-summary{white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px;line-height:1.55;margin:5px 0;max-height:160px;overflow:auto}
.ks-report-card{padding:9px 0;border-top:1px solid var(--dsw-alias-border-l1)}
.ks-report-card:first-of-type{border-top:0;padding-top:0}
.ks-report-card h3{margin:0;font-size:12.5px;font-weight:600}
.ks-record-list{display:flex;flex-direction:column;gap:0}
.ks-settings-page{max-width:none;margin:0;width:100%}
.ks-settings-card{border:1px solid var(--ks-line);border-radius:var(--ks-radius-card);background:var(--ks-surface-2);padding:14px;margin:0 0 12px}
.ks-settings-card h3{margin:0 0 8px;font-size:13px}
.ks-settings-card code{display:block;padding:6px 8px;border-radius:6px;background:var(--dsw-alias-bg-layer-2);font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12px;overflow-wrap:anywhere;margin:4px 0}
.ks-settings-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.ks-settings-card .ks-toolbar{margin-top:10px}
.ks-seat-stack{display:flex;flex-direction:column;gap:10px;margin-top:10px}
.ks-seat-card{border:1px solid var(--ks-line);border-radius:var(--ks-radius-control);background:var(--ks-surface-1);padding:12px}
.ks-seat-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px}
.ks-seat-title-wrap{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.ks-seat-title{font-size:13px;font-weight:600;color:var(--ks-text)}
.ks-seat-sub{font-size:11.5px;color:var(--dsw-alias-label-tertiary)}
.ks-seat-row-3{display:grid;grid-template-columns:minmax(0,1.9fr) minmax(0,1fr) minmax(0,1fr);gap:10px;align-items:end}
.ks-seat-row-3 .ks-field{margin:0}
.ks-seat-row-3 label{font-size:11.5px;color:var(--dsw-alias-label-secondary);margin-bottom:4px}
.ks-roster-details{margin-top:12px;border:1px solid var(--ks-line);border-radius:var(--ks-radius-control);background:var(--ks-surface-1);overflow:hidden}
.ks-roster-details>summary{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;cursor:pointer;font-size:12.5px;font-weight:600;color:var(--ks-text);list-style:none}
.ks-roster-details>summary::-webkit-details-marker{display:none}
.ks-roster-table{border-top:1px solid var(--ks-line);padding:0 12px 10px}
.ks-roster-head,.ks-roster-row{display:grid;grid-template-columns:minmax(165px,1.2fr) minmax(0,1.8fr) minmax(0,0.9fr) minmax(0,0.95fr);gap:10px;align-items:center}
.ks-roster-head{padding:8px 0 6px;font-size:11.5px;font-weight:600;color:var(--dsw-alias-label-tertiary);border-bottom:1px solid var(--ks-line)}
.ks-roster-row{padding:8px 0;border-bottom:1px solid var(--ks-line-faint)}
.ks-roster-row:last-child{border-bottom:0;padding-bottom:2px}
.ks-roster-role{display:flex;flex-direction:column;gap:2px;min-width:0}
.ks-roster-role-name{font-size:12.5px;font-weight:600;color:var(--ks-text)}
.ks-roster-role-meta{font-size:11px;color:var(--dsw-alias-label-tertiary)}
.ks-roster-row select,.ks-seat-row-3 select{width:100%;min-width:0;text-overflow:ellipsis}
.ks-note+.ks-note{margin-top:8px}
.ks-technical{font-size:12px;margin-top:8px}
.ks-technical>summary{cursor:pointer;color:var(--dsw-alias-label-tertiary);padding:4px 0}
.ks-copyline{font-size:12px;color:var(--dsw-alias-label-secondary);margin:2px 0}
.ks-root .ks-results .ks-section{margin:14px 0}
.ks-root .ks-scope-bar{margin:0}
.ks-detailed-list{display:flex;flex-direction:column;gap:0}
.ks-policy{font-weight:550}
.ks-stage-detail-actions{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}
.ks-file-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
@container (max-width:820px){.ks-shell{padding:0 14px 36px}.ks-lanes{grid-template-columns:repeat(min(2,var(--ks-lane-count)),minmax(0,1fr))}.ks-pipe-group{grid-template-columns:1fr;gap:3px}.ks-pipe-label{padding-top:0}.ks-project-grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr))}.ks-form-grid{grid-template-columns:1fr}.ks-settings-grid,.ks-seat-row-3,.ks-roster-row{grid-template-columns:1fr}.ks-roster-head{display:none}.ks-keyvalues{grid-template-columns:1fr;gap:2px}.ks-keyvalues dd{margin-bottom:6px}}
@container (max-width:560px){.ks-shell{padding:0 10px 30px}.ks-lanes{grid-template-columns:1fr}.ks-top{flex-wrap:wrap}.ks-top .ks-toolbar{margin-left:0;width:100%}.ks-project-header h1{font-size:17px}.ks-tabs{gap:0}.ks-tab{padding:7px 8px}.ks-focus-row{align-items:flex-start;flex-direction:column;gap:4px}.ks-list-view .ks-lane-list{grid-template-columns:1fr}.ks-project-grid{grid-template-columns:1fr}}
@media (max-height:640px){.ks-welcome{margin-top:8vh}}
.ks-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(132px,1fr));gap:8px;margin:0 0 16px}
.ks-fact{display:flex;flex-direction:column;gap:2px;align-items:flex-start;padding:10px 12px;border:1px solid var(--ks-line);border-radius:var(--ks-radius-card);background:var(--ks-surface-2);font:inherit;color:inherit;text-align:left;cursor:pointer;transition:background-color var(--ks-motion) ease-out,border-color var(--ks-motion) ease-out}
.ks-fact:hover{border-color:var(--ks-line-strong);background:var(--ks-surface-3)}
.ks-fact:focus-visible{outline:2px solid var(--ks-focus);outline-offset:2px}
.ks-fact-value{font-size:22px;font-weight:650;line-height:1.15;font-variant-numeric:tabular-nums;color:var(--ks-text)}
.ks-vb-card{display:flex;flex-direction:column;gap:10px;padding:12px 14px;margin:8px 0 10px;border:1px solid var(--ks-line-strong);border-left:3px solid var(--ks-accent);border-radius:var(--ks-radius-card);background:var(--ks-surface-1);box-shadow:var(--ks-shadow-sm)}
.ks-vb-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 10px}
.ks-vb-head h4{margin:0;font-size:13px;font-weight:650}
.ks-vb-headline{font-size:13px;font-weight:600;line-height:1.5;color:var(--ks-text);padding:8px 11px;border-radius:var(--ks-radius-control);background:var(--ks-accent-soft);border:1px solid color-mix(in srgb,var(--ks-accent) 24%,var(--ks-line))}
.ks-vb-canvas{position:relative;min-height:190px;max-height:380px;border:1px solid var(--ks-line);border-radius:var(--ks-radius-control);background:radial-gradient(circle,var(--ks-line-faint) 1px,transparent 1px) 0 0/16px 16px,var(--ks-surface-2);overflow:auto}
.ks-vb-svg{display:block;min-width:100%;height:auto}
.ks-vb-lane{fill:color-mix(in srgb,var(--ks-surface-3) 65%,transparent);stroke:var(--ks-line);stroke-dasharray:4 4}
.ks-vb-lane-label{fill:var(--ks-text-quiet);font-size:10.5px;font-weight:600}
.ks-vb-node{cursor:pointer;transition:opacity var(--ks-motion) ease-out}
.ks-vb-node.is-dimmed{opacity:.26}
.ks-vb-node-box{fill:var(--ks-surface-1);stroke:var(--ks-line-strong);stroke-width:1.2}
.ks-vb-node:hover .ks-vb-node-box,.ks-vb-node:focus-visible .ks-vb-node-box{stroke:var(--ks-accent);stroke-width:1.8}
.ks-vb-node.is-selected .ks-vb-node-box{stroke:var(--ks-accent);stroke-width:2.2;fill:color-mix(in srgb,var(--ks-accent) 7%,var(--ks-surface-1))}
.ks-vb-node.is-highlighted .ks-vb-node-box{stroke:var(--ks-accent);stroke-width:1.7}
.ks-vb-node-bar{fill:var(--ks-idle)}
.ks-vb-node[data-kind="entry"] .ks-vb-node-bar{fill:var(--ks-info)}
.ks-vb-node[data-kind="module"] .ks-vb-node-bar{fill:var(--ks-accent)}
.ks-vb-node[data-kind="store"] .ks-vb-node-bar{fill:var(--dsw-alias-state-business-primary)}
.ks-vb-node[data-kind="gate"] .ks-vb-node-bar{fill:var(--ks-success)}
.ks-vb-node[data-kind="risk"] .ks-vb-node-bar{fill:var(--ks-warn)}
.ks-vb-node[data-kind="outcome"] .ks-vb-node-bar{fill:var(--ks-success)}
.ks-vb-node[data-status="blocked"] .ks-vb-node-bar{fill:var(--ks-danger)}
.ks-vb-node-kind{fill:var(--ks-text-quiet);font-size:10px;font-weight:600}
.ks-vb-node-title{fill:var(--ks-text);font-size:12px;font-weight:600}
.ks-vb-node-sub{fill:var(--ks-text-muted);font-size:10.5px}
.ks-vb-edge{fill:none;stroke:var(--ks-line-strong);stroke-width:1.5;transition:opacity var(--ks-motion) ease-out,stroke-width var(--ks-motion) ease-out}
.ks-vb-edge[data-kind="flow"]{stroke:var(--ks-accent)}
.ks-vb-edge[data-kind="causes"]{stroke:var(--ks-warn)}
.ks-vb-edge[data-kind="guards"]{stroke:var(--ks-success);stroke-dasharray:5 3}
.ks-vb-edge[data-kind="depends"]{stroke:var(--ks-info)}
.ks-vb-edge.is-highlighted{stroke-width:2.3}
.ks-vb-edge.is-dimmed{opacity:.18}
.ks-vb-edge-label{fill:var(--ks-text-quiet);font-size:10px}
.ks-vb-section-title{font-size:11.5px;font-weight:650;color:var(--ks-text-muted);margin:2px 0 0}
.ks-vb-causal-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:8px}
.ks-vb-causal-card{display:flex;flex-direction:column;gap:4px;padding:8px 10px;border:1px solid var(--ks-line);border-radius:var(--ks-radius-control);background:var(--ks-surface-2);font-size:12px;line-height:1.45}
.ks-vb-causal-card.is-highlighted{border-color:var(--ks-accent);background:var(--ks-accent-soft)}
.ks-vb-causal-row{display:flex;gap:6px;align-items:baseline}
.ks-vb-causal-tag{font-size:10.5px;font-weight:650;color:var(--ks-text-muted);flex:none}
.ks-vb-spine{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:5px}
.ks-vb-spine-item{display:flex;align-items:flex-start;gap:8px;padding:7px 10px;border:1px solid var(--ks-line);border-radius:var(--ks-radius-control);background:var(--ks-surface-2);font-size:12px}
.ks-vb-spine-item.is-highlighted{border-color:var(--ks-accent);background:var(--ks-accent-soft)}
.ks-vb-spine-idx{display:inline-flex;align-items:center;justify-content:center;width:19px;height:19px;border-radius:999px;background:var(--ks-surface-1);border:1px solid var(--ks-line-strong);font-size:11px;font-weight:650;color:var(--ks-text);flex:none;margin-top:1px}
.ks-vb-spine-main{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
.ks-vb-anchors{display:flex;flex-wrap:wrap;gap:4px;margin-top:2px}
@container (max-width:560px){.ks-vb-card{padding:10px}.ks-vb-causal-grid{grid-template-columns:1fr}}
.ks-autopilot-bar{display:flex;flex-direction:column;gap:9px;padding:12px 14px;margin:0 0 14px;border:1px solid var(--ks-line-strong);border-left:3px solid var(--ks-accent);border-radius:var(--ks-radius-card);background:var(--ks-surface-2)}
.ks-autopilot-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.ks-autopilot-head h2{margin:0;font-size:13.5px;font-weight:650}
.ks-pipeline{list-style:none;margin:0;padding:0;display:flex;align-items:center;flex-wrap:wrap;gap:6px}
.ks-pipeline-step{display:inline-flex;align-items:center;gap:6px;padding:4px 9px;border-radius:999px;border:1px solid var(--ks-line);background:var(--ks-surface-1);font-size:12px;line-height:1.2;color:var(--ks-text-muted)}
.ks-pipeline-dot{width:7px;height:7px;border-radius:999px;background:var(--ks-idle);flex:none}
.ks-pipeline-step[data-state="done"]{border-color:color-mix(in srgb,var(--ks-success) 38%,transparent);background:color-mix(in srgb,var(--ks-success) 10%,var(--ks-surface-1));color:var(--ks-text)}
.ks-pipeline-step[data-state="done"] .ks-pipeline-dot{background:var(--ks-success)}
.ks-pipeline-step[data-state="active"]{border-color:color-mix(in srgb,var(--ks-info) 45%,transparent);background:color-mix(in srgb,var(--ks-info) 12%,var(--ks-surface-1));color:var(--ks-text);font-weight:600}
.ks-pipeline-step[data-state="active"] .ks-pipeline-dot{background:var(--ks-info)}
.ks-pipeline-step[data-state="waiting"]{border-color:color-mix(in srgb,var(--ks-warn) 45%,transparent);background:color-mix(in srgb,var(--ks-warn) 12%,var(--ks-surface-1));color:var(--ks-text);font-weight:600}
.ks-pipeline-step[data-state="waiting"] .ks-pipeline-dot{background:var(--ks-warn)}
.ks-pipeline-step[data-state="failed"]{border-color:color-mix(in srgb,var(--ks-danger) 45%,transparent);background:color-mix(in srgb,var(--ks-danger) 10%,var(--ks-surface-1));color:var(--ks-text);font-weight:600}
.ks-pipeline-step[data-state="failed"] .ks-pipeline-dot{background:var(--ks-danger)}
.ks-readiness-status{margin:2px 0 8px;padding:4px 10px;border:1px solid var(--ks-line);border-radius:var(--ks-radius-control);background:var(--ks-surface-2);font-size:12px;color:var(--ks-text-muted)}
.ks-readiness-row{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px}
.ks-readiness-dot{width:7px;height:7px;border-radius:999px;background:var(--ks-idle);flex:none}
.ks-readiness-dot[data-state="ready"]{background:var(--ks-success)}
.ks-readiness-dot[data-state="loading"]{background:var(--ks-info)}
.ks-readiness-dot[data-state="stale"],.ks-readiness-dot[data-state="unavailable"]{background:var(--ks-warn)}
.ks-readiness-dot[data-state="error"]{background:var(--ks-danger)}
.ks-readiness-label{font-weight:550;color:var(--ks-text)}
.ks-readiness-info-btn{border:0;background:none;padding:0;font-size:11.5px;color:var(--ks-text-quiet);cursor:pointer;text-decoration:underline;text-underline-offset:2px}
.ks-readiness-info-btn:hover{color:var(--ks-text)}
.ks-readiness-hint{margin:4px 0 2px;font-size:12px}
.ks-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.ks-packet{margin:8px 0;padding:10px 12px;border:1px solid var(--ks-line);border-radius:var(--ks-radius-card);background:var(--ks-surface-1);display:flex;flex-direction:column;gap:8px}
.ks-packet-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px}
.ks-packet h4{margin:0;font-size:12.5px;font-weight:650}
.ks-packet-host-list{display:flex;flex-direction:column;gap:5px}
.ks-packet-host-row{padding:6px 8px;border:1px solid var(--ks-line);border-radius:6px;background:var(--ks-surface-2);font-size:12px;display:flex;flex-direction:column;gap:4px}
.ks-packet-host-top{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px}
.ks-diff-files{display:flex;flex-wrap:wrap;gap:5px;margin:4px 0}
.ks-diff-view{margin:4px 0 0;padding:4px 0;border:1px solid var(--ks-line);border-radius:6px;background:var(--ks-surface-1);max-height:360px;overflow:auto;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11.5px;line-height:1.45}
.ks-diff-line{display:block;padding:1px 8px;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--ks-text)}
.ks-diff-line.is-add{background:color-mix(in srgb,var(--ks-success) 13%,transparent)}
.ks-diff-line.is-del{background:color-mix(in srgb,var(--ks-danger) 13%,transparent)}
.ks-diff-line.is-hunk{background:color-mix(in srgb,var(--ks-info) 12%,transparent);color:var(--ks-info);font-weight:600}
.ks-diff-line.is-meta{color:var(--ks-text-muted);background:var(--ks-surface-2)}
.ks-verification-card.is-host-proof{border-left:3px solid var(--ks-success)}
.ks-verification-card.is-host-proof[data-result="failed"]{border-left-color:var(--ks-danger)}
.ks-proof-line{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:12px;color:var(--ks-text-muted);margin:4px 0}
.ks-fact-label{font-size:12px;color:var(--ks-text-muted)}
.ks-fact[data-tone="attention"]{border-color:color-mix(in srgb,var(--ks-warn) 34%,var(--ks-line))}
.ks-fact[data-tone="attention"] .ks-fact-value{color:var(--ks-text)}
.ks-result-main{flex:1;min-width:0}
.ks-result-title{overflow-wrap:anywhere;margin:0}
.ks-task-card h3{font-size:14px;line-height:1.4}
.ks-task-card .ks-card-summary{font-size:12.5px}
.ks-task-card .ks-task-notices{margin-top:2px}
.ks-stage-state{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--ks-text-muted);margin:0 0 2px}
.ks-stage-dot{width:8px;height:8px;border-radius:999px;background:var(--ks-idle);flex:none}
.ks-stage-state[data-state="done"] .ks-stage-dot{background:var(--ks-success)}
.ks-stage-state[data-state="current"] .ks-stage-dot{background:var(--ks-info)}
.ks-stage-state[data-state="confirm"] .ks-stage-dot{background:var(--ks-warn)}
.ks-stage-state[data-state="blocked"] .ks-stage-dot{background:var(--ks-danger)}
.ks-stage-state[data-state="pending"] .ks-stage-dot{background:var(--ks-idle)}
.ks-insight-tools{display:flex;align-items:center;gap:8px;margin:0 0 8px}
.ks-insight-tools input{flex:1;min-width:140px;padding:5px 8px;border:1px solid var(--ks-line);border-radius:6px;background:var(--ks-surface-2);color:var(--ks-text);font-size:12.5px}
.ks-insight-legend{display:flex;align-items:center;flex-wrap:wrap;gap:4px 12px;margin:0 0 8px;font-size:12px;color:var(--ks-text-muted)}
.ks-insight-legend-item{display:inline-flex;align-items:center;gap:5px}
.ks-insight-dot{width:8px;height:8px;border-radius:999px;background:var(--ks-idle);flex:none}
.ks-insight-dot[data-type="requirement"]{background:var(--dsw-alias-state-business-primary)}
.ks-insight-dot[data-type="story"]{background:var(--ks-info)}
.ks-insight-dot[data-type="stage"]{background:var(--ks-warn)}
.ks-insight-dot[data-type="task"]{background:var(--ks-idle)}
.ks-insight-dot[data-type="criterion"]{background:var(--ks-success)}
/* Workbench upgrade: depth, restrained motion, diff, canvas, native SVG DAG, swimlanes, drawer, Cmd+K */
.ks-tabs{position:relative;overflow-y:hidden}.ks-inline-actions{display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap}
.ks-tab-indicator{position:absolute;bottom:0;left:0;height:2px;background:var(--ks-accent);border-radius:2px;pointer-events:none;transition:transform 180ms var(--ks-ease-out),width 180ms var(--ks-ease-out)}
.ks-tabpanel{animation:ks-panel-in 150ms var(--ks-ease-out)}
.ks-project-card,.ks-story-reader-row,.ks-story-card,.ks-artifact-card,.ks-autopilot-bar,.ks-focus,.ks-packet,.ks-fact,.ks-task-card{box-shadow:var(--ks-shadow-sm);transition:border-color var(--ks-motion) ease-out,box-shadow var(--ks-motion) ease-out,background-color var(--ks-motion) ease-out}
.ks-project-card:hover,.ks-task-card:hover,.ks-fact:hover{box-shadow:var(--ks-shadow-md)}
.ks-project-head h3,.ks-story-toggle,.ks-story-head h3{font-size:14.5px}
.ks-story-toggle{display:inline-flex;align-items:center;gap:6px;font-weight:650;min-width:0}
.ks-story-chevron{display:inline-flex;align-items:center;color:var(--ks-text-muted);transition:transform var(--ks-motion) var(--ks-ease-out);flex:none}
.ks-story-reader-row.ks-expanded .ks-story-chevron{transform:rotate(90deg)}
.ks-story-reader-panel{animation:ks-panel-in 140ms var(--ks-ease-out)}
.ks-pipeline-step[data-state="active"] .ks-pipeline-dot,.ks-readiness-dot[data-state="loading"],.ks-step[data-state="active"] .ks-step-dot,.ks-lane[data-lane="running"] .ks-lane-head .ks-dot{animation:ks-pulse 1.8s ease-out infinite}
.ks-pipe-arrow{display:inline-flex;align-items:center;color:var(--ks-text-quiet);padding:0 2px}
.ks-pipe-arrow.is-flowing{color:var(--ks-info)}
.ks-skeleton{display:flex;flex-direction:column;gap:10px;min-height:132px;border:1px solid var(--ks-line);border-radius:var(--ks-radius-card);background:var(--ks-surface-2);padding:14px;box-shadow:var(--ks-shadow-sm)}
.ks-skeleton-row{display:flex;align-items:center;justify-content:space-between;gap:10px}
.ks-skeleton-bar{height:11px;border-radius:6px;background:linear-gradient(90deg,var(--ks-surface-3) 25%,color-mix(in srgb,var(--ks-surface-raised) 70%,var(--ks-accent) 8%) 50%,var(--ks-surface-3) 75%);background-size:200% 100%;animation:ks-shimmer 1.5s linear infinite}
.ks-skeleton-bar.is-title{height:15px;width:62%}
.ks-skeleton-bar.is-pill{height:20px;width:68px;border-radius:999px}
.ks-skeleton-bar.is-short{width:42%}
.ks-skeleton-bar.is-full{width:94%}
.ks-diff-file-chip{display:inline-flex;align-items:center;gap:6px;padding:3px 8px;border:1px solid var(--ks-line);border-radius:6px;background:var(--ks-surface-2);font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11.5px;color:var(--ks-text);max-width:100%;cursor:pointer;transition:background-color var(--ks-motion) ease-out,border-color var(--ks-motion) ease-out,transform 90ms ease-out}
.ks-diff-file-chip:hover{background:var(--dsw-alias-interactive-bg-hover);border-color:var(--ks-line-strong)}
.ks-diff-file-chip[aria-pressed="true"]{border-color:var(--ks-accent);background:var(--ks-accent-soft)}
.ks-diff-file-chip:active{transform:scale(0.98)}
.ks-diff-stat-add{color:var(--ks-success);font-weight:600;font-variant-numeric:tabular-nums}
.ks-diff-stat-del{color:var(--ks-danger);font-weight:600;font-variant-numeric:tabular-nums}
.ks-diff-toolbar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin:4px 0}
.ks-diff-file-list{display:flex;flex-direction:column;gap:8px;margin-top:6px}
.ks-diff-file-card{border:1px solid var(--ks-line);border-radius:8px;background:var(--ks-surface-1);overflow:hidden}
.ks-diff-file-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;background:var(--ks-surface-2);border-bottom:1px solid var(--ks-line);font-size:12px}
.ks-diff-file-head button.ks-diff-file-toggle{display:flex;align-items:center;gap:6px;border:0;background:none;padding:0;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12px;font-weight:600;color:var(--ks-text);cursor:pointer;min-width:0;text-align:left;overflow-wrap:anywhere}
.ks-diff-meta{margin:0;padding:6px 10px;background:var(--ks-surface-2);border-bottom:1px solid var(--ks-line-faint);font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11.5px;line-height:1.5;color:var(--ks-text-muted);white-space:pre-wrap;overflow-wrap:anywhere}
.ks-diff-scroll{overflow:auto;max-height:420px;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11.5px;line-height:1.5}
.ks-diff-table{width:100%;border-collapse:collapse;table-layout:fixed;min-width:520px}
.ks-diff-gutter{width:44px;padding:1px 6px;text-align:right;color:var(--ks-text-quiet);background:var(--ks-surface-2);border-right:1px solid var(--ks-line-faint);font-variant-numeric:tabular-nums;user-select:none;vertical-align:top}
.ks-diff-sign{width:18px;padding:1px 4px;text-align:center;user-select:none;color:var(--ks-text-muted);vertical-align:top}
.ks-diff-code{padding:1px 8px;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--ks-text);vertical-align:top}
.ks-diff-row.is-add .ks-diff-code,.ks-diff-row.is-add .ks-diff-sign,.ks-diff-cell.is-add{background:color-mix(in srgb,var(--ks-success) 12%,transparent)}
.ks-diff-row.is-del .ks-diff-code,.ks-diff-row.is-del .ks-diff-sign,.ks-diff-cell.is-del{background:color-mix(in srgb,var(--ks-danger) 12%,transparent)}
.ks-diff-row.is-hunk td{background:color-mix(in srgb,var(--ks-info) 11%,transparent);color:var(--ks-info);font-weight:600;padding:3px 8px}
.ks-diff-row.is-empty .ks-diff-code,.ks-diff-cell.is-empty{background:color-mix(in srgb,var(--ks-surface-3) 60%,transparent)}
.ks-diff-word-add{background:color-mix(in srgb,var(--ks-success) 28%,transparent);border-radius:2px}
.ks-diff-word-del{background:color-mix(in srgb,var(--ks-danger) 28%,transparent);border-radius:2px}
.ks-tok-kw{color:var(--ks-accent);font-weight:550}
.ks-tok-str{color:var(--ks-success)}
.ks-tok-com{color:var(--ks-text-quiet);font-style:italic}
.ks-tok-num{color:var(--ks-warn)}
.ks-tok-type{color:var(--ks-info)}
.ks-canvas-wrap{margin:8px 0 0;border:1px solid var(--ks-line);border-radius:var(--ks-radius-card);background:var(--ks-surface-1);overflow:hidden;box-shadow:var(--ks-shadow-sm)}
.ks-canvas-bar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;padding:6px 10px;border-bottom:1px solid var(--ks-line);background:var(--ks-surface-2);font-size:12px}
.ks-canvas-viewport{position:relative;height:360px;min-height:240px;overflow:hidden;cursor:grab;user-select:none;touch-action:none;background:var(--ks-surface-1)}
.ks-canvas-viewport.is-dragging{cursor:grabbing}
.ks-canvas-viewport.is-checker{background-image:linear-gradient(45deg,var(--ks-surface-3) 25%,transparent 25%),linear-gradient(-45deg,var(--ks-surface-3) 25%,transparent 25%),linear-gradient(45deg,transparent 75%,var(--ks-surface-3) 75%),linear-gradient(-45deg,transparent 75%,var(--ks-surface-3) 75%);background-size:20px 20px;background-position:0 0,0 10px,10px -10px,-10px 0}
.ks-canvas-stage{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;transform-origin:center center;pointer-events:none}
.ks-canvas-stage img{max-width:none;max-height:none;display:block;border-radius:4px;box-shadow:var(--ks-shadow-sm)}
.ks-canvas-compare{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:8px}
.ks-lightbox-dialog{width:min(1120px,96vw);height:86vh;display:flex;flex-direction:column;padding:12px}
.ks-lightbox-dialog .ks-canvas-wrap{flex:1;min-height:0;display:flex;flex-direction:column;margin:0}
.ks-lightbox-dialog .ks-canvas-viewport{flex:1;height:auto}
.ks-insight-graph{position:relative;height:clamp(420px,58vh,700px);min-height:360px;border:1px solid var(--ks-line);border-radius:var(--ks-radius-card);background:radial-gradient(circle,var(--ks-line-faint) 1px,transparent 1px) 0 0/18px 18px,var(--ks-surface-1);overflow:hidden;margin:8px 0;cursor:grab;user-select:none;touch-action:none;box-shadow:var(--ks-shadow-sm)}
.ks-insight-graph.is-dragging{cursor:grabbing}
.ks-insight-graph.is-fullscreen{position:fixed;inset:16px;z-index:80;height:auto;margin:0;box-shadow:var(--ks-shadow-lg)}
.ks-graph-toolbar{position:absolute;top:10px;right:10px;z-index:4;display:flex;align-items:center;gap:4px;padding:4px;border:1px solid var(--ks-line);border-radius:8px;background:color-mix(in srgb,var(--ks-surface-1) 90%,transparent);backdrop-filter:blur(6px);box-shadow:var(--ks-shadow-sm)}
.ks-graph-zoom{font-size:11.5px;color:var(--ks-text-muted);padding:0 6px;font-variant-numeric:tabular-nums}
.ks-graph-stage{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform}
.ks-graph-svg{position:absolute;left:0;top:0;overflow:visible;pointer-events:none}
.ks-graph-combo{fill:color-mix(in srgb,var(--ks-surface-2) 72%,transparent);stroke:var(--ks-line-strong);stroke-width:1.2;stroke-dasharray:5 4;rx:12;ry:12}
.ks-graph-combo-label{fill:var(--ks-text-muted);font-size:11px;font-weight:600}
.ks-graph-edge{fill:none;stroke-width:1.5;transition:opacity var(--ks-motion) ease-out,stroke-width var(--ks-motion) ease-out}
.ks-graph-edge.is-contains{stroke:var(--ks-line-strong);stroke-dasharray:5 4;stroke-width:1.2}
.ks-graph-edge.is-depends{stroke:var(--ks-info)}
.ks-graph-edge.is-implements{stroke:var(--ks-success)}
.ks-graph-edge.is-contract{stroke:var(--ks-warn)}
.ks-graph-edge.is-blocks{stroke:var(--ks-danger);stroke-width:2}
.ks-graph-edge.is-ref{stroke:var(--ks-text-quiet)}
.ks-graph-edge.is-dimmed{opacity:.18}
.ks-graph-edge.is-highlighted{stroke-width:2.4;opacity:1}
.ks-graph-edge-label{fill:var(--ks-text-muted);font-size:10px;font-weight:550;paint-order:stroke;stroke:var(--ks-surface-1);stroke-width:4px;stroke-linejoin:round}
.ks-graph-edge-label.is-dimmed{opacity:.2}
.ks-graph-node{position:absolute;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;gap:4px;padding:8px 10px 8px 12px;border:1px solid var(--ks-line);border-radius:9px;background:var(--ks-surface-1);color:var(--ks-text);text-align:left;cursor:pointer;box-shadow:var(--ks-shadow-sm);overflow:hidden;transition:border-color var(--ks-motion) ease-out,box-shadow var(--ks-motion) ease-out,opacity var(--ks-motion) ease-out,transform 120ms ease-out}
.ks-graph-node::before{content:"";position:absolute;left:0;top:0;bottom:0;width:3.5px;background:var(--ks-idle)}
.ks-graph-node[data-node-status="completed"]::before,.ks-graph-node[data-node-status="accepted"]::before,.ks-graph-node[data-node-status="delivered"]::before,.ks-graph-node[data-node-status="passed"]::before,.ks-graph-node[data-node-status="active"]::before{background:var(--ks-success)}
.ks-graph-node[data-node-status="active"]::before,.ks-graph-node[data-node-status="running"]::before{background:var(--ks-info)}
.ks-graph-node[data-node-status="waiting_confirmation"]::before,.ks-graph-node[data-node-status="submitted"]::before{background:var(--ks-warn)}
.ks-graph-node[data-node-status="failed"]::before,.ks-graph-node[data-node-status="cancelled"]::before{background:var(--ks-danger)}
.ks-graph-node:hover{border-color:var(--ks-line-strong);box-shadow:var(--ks-shadow-md);z-index:2}
.ks-graph-node.is-selected{border-color:var(--ks-accent);background:color-mix(in srgb,var(--ks-accent) 8%,var(--ks-surface-1));box-shadow:0 0 0 2px color-mix(in srgb,var(--ks-accent) 32%,transparent),var(--ks-shadow-md);z-index:3}
.ks-graph-node.is-highlighted{border-color:var(--ks-accent)}
.ks-graph-node.is-dimmed{opacity:.52}
.ks-graph-node-top{display:flex;align-items:center;justify-content:space-between;gap:6px;flex:none;min-height:18px;font-size:10.5px;line-height:1.2;color:var(--ks-text-muted)}
.ks-graph-node-top .ks-pill{height:18px;min-width:18px;padding:0 6px;font-size:10.5px;flex:none}
.ks-graph-node-kind{display:inline-flex;align-items:center;gap:4px;font-weight:600;text-transform:uppercase;letter-spacing:.02em;white-space:nowrap}
.ks-graph-node-title{font-size:12.5px;font-weight:600;line-height:1.35;flex:1 1 auto;min-height:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.ks-graph-node-foot{display:flex;align-items:center;justify-content:space-between;gap:6px;flex:none;min-width:0;font-size:11px;line-height:1.25;color:var(--ks-text-muted)}
.ks-graph-node-foot>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.ks-graph-node-foot>span:last-child{flex:none}
.ks-graph-minimap{position:absolute;right:10px;bottom:10px;z-index:4;width:156px;height:104px;border:1px solid var(--ks-line-strong);border-radius:8px;background:color-mix(in srgb,var(--ks-surface-1) 92%,transparent);backdrop-filter:blur(4px);box-shadow:var(--ks-shadow-md);overflow:hidden;cursor:crosshair}
.ks-graph-inspector{position:absolute;left:10px;bottom:10px;z-index:5;width:min(420px,calc(100% - 184px));max-height:56%;overflow:auto;margin:0;border:1px solid var(--ks-line-strong);border-radius:10px;background:color-mix(in srgb,var(--ks-surface-1) 96%,transparent);backdrop-filter:blur(8px);box-shadow:var(--ks-shadow-lg);cursor:default;user-select:text}
.ks-graph-inspector-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:6px}
.ks-graph-inspector-head h4{margin:0;font-size:13px;line-height:1.4;overflow-wrap:anywhere}
.ks-graph-inspector .ks-keyvalues{grid-template-columns:auto minmax(0,1fr);gap:3px 12px;margin:6px 0}
.ks-graph-inspector .ks-keyvalues dd{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ks-coverage-summary{display:flex;flex-direction:column;gap:8px;margin:0 0 10px;padding:10px 12px;border:1px solid var(--ks-line);border-radius:var(--ks-radius-card);background:var(--ks-surface-2)}
.ks-coverage-bar{display:flex;height:9px;border-radius:999px;overflow:hidden;background:var(--ks-surface-3);gap:1px}
.ks-coverage-seg{height:100%;min-width:3px;transition:width 200ms var(--ks-ease-out)}
.ks-coverage-seg.is-passed{background:var(--ks-success)}
.ks-coverage-seg.is-other{background:var(--ks-info)}
.ks-coverage-seg.is-stale{background:var(--ks-warn)}
.ks-coverage-seg.is-missing{background:var(--ks-danger)}
.ks-coverage-seg.is-cancelled{background:var(--ks-idle)}
.ks-filter-chips{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
.ks-swimlanes{display:flex;flex-direction:column;gap:8px;margin:8px 0;padding:12px;border:1px solid var(--ks-line);border-radius:var(--ks-radius-card);background:var(--ks-surface-2)}
.ks-swimlane-row{display:grid;grid-template-columns:minmax(140px,220px) minmax(0,1fr);gap:10px;align-items:center;padding:5px 0;border-top:1px solid var(--ks-line-faint)}
.ks-swimlane-row:first-child{border-top:0}
.ks-swimlane-label{font-size:12px;min-width:0;overflow-wrap:anywhere}
.ks-swimlane-label strong{display:block;font-weight:600;color:var(--ks-text)}
.ks-swimlane-label span{color:var(--ks-text-muted);font-size:11px}
.ks-swimlane-track{position:relative;height:24px;border-radius:6px;background:var(--ks-surface-1);border:1px solid var(--ks-line-faint);overflow:hidden}
.ks-swimlane-bar{position:absolute;top:4px;bottom:4px;min-width:6px;border-radius:4px;background:var(--ks-info);opacity:.88}
.ks-swimlane-bar[data-tone="success"]{background:var(--ks-success)}
.ks-swimlane-bar[data-tone="error"]{background:var(--ks-danger)}
.ks-swimlane-bar[data-tone="warn"]{background:var(--ks-warn)}
.ks-swimlane-bar.is-open{border-right:2px dashed var(--ks-text-on-accent);animation:ks-pulse 1.8s ease-out infinite}
.ks-drawer-backdrop{position:fixed;inset:0;z-index:65;display:flex;justify-content:flex-end;background:color-mix(in srgb,var(--dsw-alias-bg-mask-1) 65%,transparent);backdrop-filter:blur(2px)}
.ks-drawer{position:relative;height:100%;max-width:100%;background:var(--ks-surface-1);border-left:1px solid var(--ks-line-strong);box-shadow:var(--ks-shadow-lg);display:flex;flex-direction:column;animation:ks-drawer-in 180ms var(--ks-ease-out)}
.ks-drawer:focus-visible{outline:none}
.ks-drawer-resizer{position:absolute;left:-3px;top:0;bottom:0;width:7px;cursor:col-resize;z-index:2}
.ks-drawer-resizer:hover,.ks-drawer-resizer:active{background:color-mix(in srgb,var(--ks-accent) 40%,transparent)}
.ks-drawer-body{flex:1;min-height:0;overflow:auto;padding:16px 18px}
.ks-cmdk-backdrop{position:fixed;inset:0;z-index:95;display:flex;align-items:flex-start;justify-content:center;padding:10vh 16px 24px;background:color-mix(in srgb,var(--dsw-alias-bg-mask-1) 70%,transparent);backdrop-filter:blur(2px)}
.ks-cmdk-dialog{width:min(640px,100%);max-height:76vh;display:flex;flex-direction:column;background:var(--ks-surface-1);border:1px solid var(--ks-line-strong);border-radius:var(--ks-radius-panel);box-shadow:var(--ks-shadow-lg);overflow:hidden;animation:ks-pop-in 150ms var(--ks-ease-out)}
.ks-cmdk-input{width:100%;border:0;border-bottom:1px solid var(--ks-line);background:var(--ks-surface-1);padding:12px 14px;font-size:13.5px;color:var(--ks-text)}
.ks-cmdk-input:focus-visible{outline:none}
.ks-cmdk-list{flex:1;min-height:0;overflow:auto;padding:6px}
.ks-cmdk-group{padding:4px 8px 2px;font-size:11px;font-weight:650;color:var(--ks-text-quiet);text-transform:uppercase;letter-spacing:.04em}
.ks-cmdk-item{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;border:0;border-radius:7px;background:none;padding:8px 10px;text-align:left;font-size:13px;color:var(--ks-text);cursor:pointer}
.ks-cmdk-item:hover,.ks-cmdk-item.is-active{background:var(--ks-accent-soft);color:var(--ks-text)}
.ks-cmdk-foot{display:flex;align-items:center;justify-content:space-between;padding:7px 12px;border-top:1px solid var(--ks-line);background:var(--ks-surface-2);font-size:11.5px;color:var(--ks-text-muted)}
.ks-kbd{display:inline-flex;align-items:center;padding:1px 5px;border:1px solid var(--ks-line-strong);border-radius:4px;background:var(--ks-surface-1);font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11px;color:var(--ks-text-muted)}
@container (max-width:820px){.ks-drawer{width:100%!important}.ks-canvas-compare{grid-template-columns:1fr}.ks-swimlane-row{grid-template-columns:1fr;gap:4px}}
`;

    function Icon({ size = 22, mono = false } = {}) {
      return h('svg', { viewBox: '0 0 64 64', width: size, height: size, className: 'ks-icon', style: { display: 'block', flexShrink: 0 }, 'aria-hidden': true, focusable: false },
        h('path', { fill: mono ? 'currentColor' : 'var(--ks-accent, var(--dsw-alias-brand-primary, currentColor))', d: 'M5 58V39c0-10 4-19 12-25l9 12c-4 3-6 8-6 13v19H5Zm54 0H44V39c0-5-2-10-6-13l9-12c8 6 12 15 12 25v19Z' }),
        h('path', { fill: mono ? 'currentColor' : 'var(--ks-warn, var(--dsw-alias-state-warn-primary, currentColor))', d: 'm23 7 18 0-4 23H27L23 7Z' }));
    }
    const arr = value => Array.isArray(value) ? value : [];
    const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
    const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
    const pretty = value => typeof value === 'string' ? value : JSON.stringify(value, null, 2) ?? '';
    const text = value => value === undefined || value === null ? '' : pretty(value);
    const terminal = status => ['completed', 'failed', 'interrupted'].includes(status);
    const activeAttempt = attempt => ['dispatching', 'running', 'cancelling', 'unknown'].includes(attempt.status);
    /* KEYSTONE_BOARD_HELPERS_START */
    const TASK_LANES = ['planned', 'running', 'submitted', 'accepted', 'attention'];
    function taskLane(req, task) {
      if (task.status === 'cancelled') return 'cancelled';
      const attempts = arr(req?.attempts).filter(attempt => attempt.taskId === task.id);
      if (attempts.some(attempt => ['unknown', 'cancelling'].includes(attempt.status))) return 'attention';
      if (attempts.some(attempt => ['dispatching', 'running'].includes(attempt.status))) return 'running';
      if (task.needsReassessment) return 'attention';
      if (task.status === 'submitted') return 'submitted';
      if (task.status === 'accepted') return 'accepted';
      const latestId = arr(task.attemptIds).at(-1);
      const latest = latestId ? attempts.find(attempt => attempt.id === latestId) : attempts.at(-1);
      if (task.status === 'planned' && (task.review?.decision === 'changes_requested'
        || latest?.inputVersion?.taskVersion === task.version && ['failed', 'interrupted'].includes(latest?.status))) return 'attention';
      return task.status === 'planned' ? 'planned' : 'attention';
    }
    function projectCounts(req) {
      if (isObject(req?.counts)) return req.counts;
      if (!Array.isArray(req?.tasks)) return null;
      const tasks = req.tasks.filter(task => task.status !== 'cancelled');
      return {
        stories: arr(req.stories).filter(story => story.status !== 'cancelled').length,
        tasks: tasks.length,
        acceptedTasks: tasks.filter(task => task.status === 'accepted' && !task.needsReassessment).length,
        submittedTasks: tasks.filter(task => task.status === 'submitted' && !task.needsReassessment
          && !arr(req.attempts).some(attempt => attempt.taskId === task.id && activeAttempt(attempt))).length,
        activeAttempts: arr(req.attempts).filter(attempt => ['dispatching', 'running'].includes(attempt.status)).length,
        uncertainAttempts: arr(req.attempts).filter(attempt => ['unknown', 'cancelling'].includes(attempt.status)).length,
        waitingConfirmations: arr(req.stages).filter(stage => stage.status === 'waiting_confirmation').length,
        reassessmentTasks: tasks.filter(task => task.needsReassessment).length,
      };
    }
    function taskAttentionReason(req, task) {
      if (task.status === 'cancelled') return null;
      const held = arr(req?.attempts).filter(attempt => attempt.taskId === task.id && activeAttempt(attempt));
      if (held.some(attempt => attempt.status === 'unknown')) return 'reason.unknown';
      if (held.some(attempt => attempt.status === 'cancelling')) return 'reason.cancelling';
      if (task.status === 'submitted' && held.length) return 'reason.submittedHeld';
      if (task.needsReassessment) return 'needsReassessment';
      if (task.review?.decision === 'changes_requested' && task.status === 'planned') return 'reason.changes';
      if (taskLane(req, task) === 'attention') return 'reason.failed';
      return null;
    }
    function storyScopeChoices(req, scope, t) {
      return arr(req?.stories).filter(story => story.status !== 'cancelled' || story.id === scope)
        .map(story => ({ value: story.id, label: story.title + (story.status === 'cancelled' ? ' · ' + t('status.cancelled') : '') }));
    }
    function canCompactTaskSummary(req, task) {
      return task.status === 'planned' && taskLane(req, task) === 'planned' && !taskAttentionReason(req, task);
    }
    function metadataLocation(previous, envelope, source, selectedId, requestedRoot) {
      const storage = isObject(envelope.storage) ? envelope.storage : previous.storage;
      const globalStore = typeof storage?.root === 'string';
      const project = source === 'overview' ? selectedId ? previous.project : null : isObject(envelope.project) ? envelope.project : previous.project;
      const reportedRoot = project?.workspaceRoot || (typeof envelope.projectRoot === 'string' ? envelope.projectRoot : previous.projectRoot);
      const root = globalStore && source === 'overview' && selectedId ? previous.projectRoot : reportedRoot;
      const obsolete = !globalStore && requestedRoot && previous.projectRoot && requestedRoot !== previous.projectRoot && root !== previous.projectRoot;
      const switched = globalStore ? !!previous.storage?.root && storage.root !== previous.storage.root : !!previous.projectRoot && root !== previous.projectRoot;
      return { root, project, storage, obsolete: !!obsolete, switched };
    }
    function stagePrerequisites(req, stage) {
      const seen = new Set(), unresolved = new Set();
      const instances = key => {
        if (seen.has(key)) return [];
        seen.add(key);
        const definition = arr(req?.template?.stages).find(item => item.stageKey === key);
        if (!definition || !['requirement', 'story'].includes(definition.scope)) { unresolved.add(key); return []; }
        let rows;
        if (definition.scope === 'requirement') rows = arr(req.stages).filter(item => item.storyId == null && item.stageKey === key);
        else if (stage.storyId) rows = arr(req.stages).filter(item => item.storyId === stage.storyId && item.stageKey === key);
        else {
          const required = new Set(arr(req.stories).filter(story => story.required && story.status !== 'cancelled').map(story => story.id));
          rows = arr(req.stages).filter(item => required.has(item.storyId) && item.stageKey === key);
          if (!rows.length) return arr(definition.dependsOn).flatMap(instances);
        }
        if (!rows.length) unresolved.add(key);
        return rows;
      };
      const stages = [...new Map(arr(stage?.dependsOn).flatMap(instances).map(item => [item.id, item])).values()];
      return { stages, unresolved: [...unresolved] };
    }
    function knownStageBlockers(req, stage) {
      return stagePrerequisites(req, stage).stages.filter(item => item.needsReassessment || ['pending', 'active', 'waiting_confirmation'].includes(item.status));
    }
    function nextStageInScope(req, scope) {
      const all = arr(req?.stages);
      const rows = scope === '*' ? all.filter(stage => stage.storyId == null) : all.filter(stage => (stage.storyId || '') === scope);
      return rows.find(stage => stage.status === 'active' || stage.status === 'waiting_confirmation')
        || rows.find(stage => stage.status === 'pending' && !knownStageBlockers(req, stage).length)
        || rows.find(stage => stage.status === 'pending') || null;
    }
    function shortId(value) {
      const id = String(value || '');
      return id.length > 24 ? id.slice(0, 14) + '…' + id.slice(-6) : id;
    }
    function entityReference(req, type, id) {
      const collection = { story: 'stories', stage: 'stages', task: 'tasks', report: 'reports', checkpoint: 'checkpoints', artifact: 'artifacts', integration: 'integrations', issue: 'issues' }[type];
      const row = type === 'requirement' ? req?.id === id ? req : null : collection ? arr(req?.[collection]).find(item => item.id === id) : null;
      if (!row) return null;
      return { id: row.id, type, title: row.title || row.summary || row.id, status: row.status || row.decision, storyId: row.storyId ?? null };
    }
    function referenceType(name, draft) {
      if (name === 'targetId') return draft.targetType;
      if (name === 'fromId' || name === 'toId') return draft.kind;
      if (name === 'designRenderOf') return 'artifact';
      return { requirementId: 'requirement', storyId: 'story', stageId: 'stage', taskId: 'task', reportId: 'report', checkpointId: 'checkpoint', integrationId: 'integration', issueId: 'issue' }[name];
    }
    function errorReferences(req, details) {
      if (!isObject(details)) return [];
      const fields = { prerequisiteStageId: 'stage', prerequisiteStoryId: 'story', taskId: 'task', stageId: 'stage', storyId: 'story', taskIds: 'task', stageIds: 'stage', storyIds: 'story' };
      const found = new Map();
      for (const [name, type] of Object.entries(fields)) {
        for (const id of Array.isArray(details[name]) ? details[name] : [details[name]]) {
          const ref = typeof id === 'string' ? entityReference(req, type, id) : null;
          if (ref) found.set(type + ':' + id, ref);
        }
      }
      return [...found.values()];
    }
    function groupFields(entries) {
      const definitions = [
        ['purpose', ['title', 'goal', 'scope', 'nonGoals', 'summary', 'content', 'artifact']],
        ['acceptance', ['acceptance', 'qualityChecks', 'verifyCommands', 'checks', 'result', 'basis', 'evidence', 'results', 'artifactIds', 'verificationIds', 'decision', 'reason']],
        ['relations', ['storyId', 'stageId', 'taskId', 'targetType', 'targetId', 'targetVersion', 'fromId', 'toId', 'kind', 'assignee', 'readOnly', 'inputs', 'outputs', 'dependencies', 'skills', 'unaffected', 'baseRef']],
        ['policy', ['policy', 'delivery', 'template']],
      ];
      const used = new Set();
      const groups = definitions.map(([key, names]) => ({ key, entries: entries.filter(([name]) => { if (!names.includes(name)) return false; used.add(name); return true; }) }));
      groups.push({ key: 'other', entries: entries.filter(([name]) => !used.has(name)) });
      return groups.filter(group => group.entries.length);
    }
    function displayStageTitle(req, stage, t) {
      const defaults = { scope: 'Scope', design: 'Design', implementation: 'Implementation', validation: 'Validation', delivery: 'Delivery' };
      return req?.template?.id === 'keystone-default' && ['1', '2'].includes(String(req.template.version)) && stage && own(defaults, stage.stageKey) && defaults[stage.stageKey] === stage.title
        ? t('stageName.' + stage.stageKey) : stage?.title || t('stageNotRecorded');
    }
    function recordInScope(req, row, scope) {
      if (scope === '*') return true;
      const stage = arr(req?.stages).find(item => item.id === row.stageId || row.targetType === 'stage' && item.id === row.targetId);
      const task = arr(req?.tasks).find(item => item.id === row.taskId || row.targetType === 'task' && item.id === row.targetId);
      const integration = row.targetType === 'integration' ? arr(req?.integrations).find(item => item.id === row.targetId) : null;
      const storyId = row.storyId ?? stage?.storyId ?? task?.storyId ?? integration?.storyId ?? (row.targetType === 'story' ? row.targetId : null);
      return (storyId || '') === scope;
    }
    function stageAttentionReason(req, stage) {
      if (stage.needsReassessment) return 'overview.stageReassessment';
      if (stage.status !== 'waiting_confirmation') return null;
      const report = arr(req?.reports).find(row => row.id === stage.reportId && row.stageId === stage.id);
      return !report || report.contentVersion !== stage.contentVersion || report.evidenceVersion !== stage.evidenceVersion || report.iteration !== stage.iteration
        ? 'overview.stageReportStale' : null;
    }
    function overviewFacts(req, scope = '*') {
      const stages = arr(req?.stages).filter(row => recordInScope(req, row, scope));
      const tasks = arr(req?.tasks).filter(row => row.status !== 'cancelled' && recordInScope(req, row, scope));
      const checkpoints = arr(req?.checkpoints).filter(row => stages.some(stage => stage.id === row.stageId)
        && checkpointBindingCurrent(req, { checkpointId: row.id, reportId: row.reportId, reportVersion: row.reportVersion }));
      return {
        stages, tasks,
        activeStages: stages.filter(row => ['active', 'waiting_confirmation'].includes(row.status)),
        attentionStages: stages.filter(row => stageAttentionReason(req, row)),
        heldTasks: tasks.filter(row => arr(req?.attempts).some(attempt => attempt.taskId === row.id && activeAttempt(attempt))),
        attentionTasks: tasks.filter(row => taskLane(req, row) === 'attention'),
        submittedTasks: tasks.filter(row => taskLane(req, row) === 'submitted'),
        checkpoints,
        issues: arr(req?.issues).filter(row => row.status === 'open' && issueInScope(req, row, scope)),
        recentArtifacts: arr(req?.artifacts).filter(row => recordInScope(req, row, scope) && !artifactRecordContext(req, row).history).slice()
          .sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)).slice(0, 3),
      };
    }
    function boardLanes(req, tasks, focus = '*', includeEmpty = false) {
      const order = ['attention', 'submitted', 'running', 'planned', 'accepted'];
      if (focus !== '*') return { visible: order.filter(lane => lane === focus), empty: [] };
      const empty = order.filter(lane => !tasks.some(task => taskLane(req, task) === lane));
      return { visible: includeEmpty ? order : order.filter(lane => !empty.includes(lane)), empty };
    }
    function issueStoryId(req, issue) {
      return issue.storyId || arr(req?.stages).find(stage => stage.id === issue.stageId)?.storyId
        || arr(req?.tasks).find(task => task.id === issue.taskId)?.storyId || '';
    }
    function issueInScope(req, issue, scope) {
      const storyId = issueStoryId(req, issue);
      return !storyId || scope === '*' || storyId === scope;
    }
    function decisionInScope(decision, scope) {
      const storyIds = arr(decision?.storyIds);
      return !storyIds.length || scope === '*' || storyIds.includes(scope);
    }
    function artifactRecordContext(req, artifact) {
      const task = arr(req?.tasks).find(row => row.id === artifact.taskId);
      const stage = arr(req?.stages).find(row => row.id === artifact.stageId);
      const attempt = arr(req?.attempts).find(row => row.id === artifact.attemptId);
      let history = null;
      if (artifact.applicable === false) history = 'result.notApplicable';
      else if (arr(req?.artifacts).some(row => row.supersedes === artifact.id && row.applicable !== false)) history = 'result.superseded';
      else if (stage && artifact.iteration != null && artifact.iteration !== stage.iteration) history = 'result.previousIteration';
      else if (task?.status === 'cancelled') history = 'result.cancelledWork';
      else if (task && artifact.taskVersion != null && artifact.taskVersion !== task.version) history = 'result.previousVersion';
      else if (task && artifact.attemptOrdinal != null && artifact.attemptOrdinal !== arr(task.attemptIds).length) history = 'result.previousAttempt';
      return { task, stage, attempt, history };
    }
    // Read-only Story reading unit facts. Acceptance counts come from the Host readiness
    // story row; this function never re-derives acceptance from task.status.
    function storyReadingFacts(req, story, readinessState) {
      const empty = { stages: [], tasks: [], current: [], artifacts: [], counts: null, open: [],
        submitted: [], attention: [], unknown: [], reassessment: [], staleReports: [], issues: [] };
      if (!story || typeof story.id !== 'string') return empty;
      const stages = arr(req?.stages).filter(row => (row.storyId || '') === story.id);
      const tasks = arr(req?.tasks).filter(row => row.status !== 'cancelled' && (row.storyId || '') === story.id);
      const active = stages.filter(row => ['active', 'waiting_confirmation'].includes(row.status));
      const current = active.filter(row => row.status === 'waiting_confirmation')
        .concat(active.filter(row => row.status !== 'waiting_confirmation'));
      const artifacts = arr(req?.artifacts).filter(row => recordInScope(req, row, story.id))
        .sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
      const fact = arr(readinessState?.facts).find(row => row.targetType === 'story' && row.targetId === story.id);
      const counts = fact && fact.observation?.revision === req?.revision
        && Number.isSafeInteger(fact.facts?.acceptedCurrent) && Number.isSafeInteger(fact.facts?.totalNonCancelled)
        ? { accepted: fact.facts.acceptedCurrent, total: fact.facts.totalNonCancelled } : null;
      const open = arr(req?.checkpoints).filter(row => stages.some(stage => stage.id === row.stageId)
        && checkpointBindingCurrent(req, { checkpointId: row.id, reportId: row.reportId, reportVersion: row.reportVersion }));
      const unknown = tasks.filter(row => arr(req?.attempts).some(attempt => attempt.taskId === row.id && ['unknown', 'cancelling'].includes(attempt.status)));
      return { stages, tasks, current, artifacts, counts, open,
        submitted: tasks.filter(row => taskLane(req, row) === 'submitted'),
        attention: tasks.filter(row => taskLane(req, row) === 'attention' && !unknown.includes(row)),
        unknown,
        reassessment: stages.filter(row => stageAttentionReason(req, row) === 'overview.stageReassessment'),
        staleReports: stages.filter(row => stageAttentionReason(req, row) === 'overview.stageReportStale'),
        issues: arr(req?.issues).filter(row => row.status === 'open' && issueStoryId(req, row) === story.id) };
    }

    function storyGroups(req, scope) {
      const stages = arr(req?.stages).filter(stage => scope === '*' || (stage.storyId || '') === scope);
      const groups = [];
      for (const stage of stages) {
        const key = stage.storyId || '';
        let group = groups.find(row => row.key === key);
        if (!group) { group = { key, stages: [] }; groups.push(group); }
        group.stages.push(stage);
      }
      return groups.map(group => ({ ...group, label: group.key ? arr(req?.stories).find(story => story.id === group.key)?.title || group.key : '' }));
    }
    /* KEYSTONE_BOARD_HELPERS_END */

    /* KEYSTONE_COCKPIT_HELPERS_START */
    function isCurrentVerification(req, v) {
      if (!v || typeof v !== 'object') return false;
      if (v.targetVersion == null) return true;
      let currentVersion;
      if (v.targetType === 'requirement') currentVersion = v.targetId === req?.id ? req?.version : undefined;
      else if (v.targetType === 'story') currentVersion = arr(req?.stories).find(s => s.id === v.targetId)?.version;
      else if (v.targetType === 'stage') currentVersion = arr(req?.stages).find(s => s.id === v.targetId)?.contentVersion;
      else if (v.targetType === 'task') currentVersion = arr(req?.tasks).find(t => t.id === v.targetId)?.version;
      if (typeof currentVersion !== 'number') return true;
      return v.targetVersion === currentVersion;
    }

    function autopilotPipelineSteps(conductor, req, scope = '*') {
      const cancelledStories = new Set(arr(req?.stories).filter(story => story.status === 'cancelled').map(story => story.id));
      const scopedStories = arr(req?.stories).filter(story => story.status !== 'cancelled' && (scope === '*' || story.id === scope));
      const scopedStages = arr(req?.stages).filter(stage => !cancelledStories.has(stage.storyId)
        && (scope === '*' ? true : (stage.storyId || '') === scope));
      const stageIds = new Set(scopedStages.map(stage => stage.id));
      const scopedTasks = arr(req?.tasks).filter(task => task.status !== 'cancelled' && !cancelledStories.has(task.storyId)
        && (scope === '*' ? true : (task.storyId || '') === scope || stageIds.has(task.stageId)));
      const taskIds = new Set(scopedTasks.map(task => task.id));
      const scopedAttempts = arr(req?.attempts).filter(attempt => taskIds.has(attempt.taskId));
      const scopedHostVerifications = sortVerificationsForDisplay(arr(req?.verifications).filter(v => (v.basis === 'host_run' || Boolean(v.hostProof))
        && isCurrentVerification(req, v)
        && (scope === '*' || (v.targetType === 'requirement' && !scope) || (v.targetType === 'story' && v.targetId === scope)
          || (v.targetType === 'stage' && stageIds.has(v.targetId)) || (v.targetType === 'task' && taskIds.has(v.targetId)))));

      const running = conductor?.status === 'running';
      const conductorApplies = scope === '*' || (Boolean(conductor?.storyId) && conductor.storyId === scope);
      const stopReason = conductorApplies ? (conductor?.stopReason || null) : null;
      const trace = conductorApplies ? arr(conductor?.trace) : [];
      const latestTrace = trace.at(-1)?.kind || '';
      const hasTrace = kind => trace.some(item => item?.kind === kind);
      const lastTraceIndex = kind => {
        for (let i = trace.length - 1; i >= 0; i--) if (trace[i]?.kind === kind) return i;
        return -1;
      };

      const scopedWorkspaces = arr(req?.workspaces).filter(ws => scope === '*' || (ws.storyId || '') === scope || scopedStories.some(story => story.workspaceId === ws.id));
      const provisioned = scopedWorkspaces.length > 0
        || scopedStories.some(story => Boolean(story.workspaceId))
        || scopedStages.some(stage => stage.stageKey !== 'scope' && ['active', 'waiting_confirmation', 'completed'].includes(stage.status))
        || (conductorApplies && (hasTrace('workspace_provisioned') || hasTrace('stage_started')));
      const provision = stopReason === 'needs_workspace' ? 'waiting'
        : (running && conductorApplies && !provisioned) ? 'active'
        : provisioned ? 'done' : 'idle';

      const activeRuns = scopedAttempts.some(attempt => ['dispatching', 'running'].includes(attempt.status));
      const uncertainRuns = scopedAttempts.some(attempt => ['unknown', 'cancelling'].includes(attempt.status));
      const allExecuted = scopedTasks.length > 0 && scopedTasks.every(task => ['submitted', 'accepted'].includes(task.status));
      const latestAttemptFailed = scopedTasks.some(task => taskLane(req, task) === 'attention' && task.review?.decision !== 'changes_requested' && !task.needsReassessment);
      const dispatch = (activeRuns || running && conductorApplies && (latestTrace === 'stage_started' || latestTrace === 'task_dispatched') && !allExecuted) ? 'active'
        : (stopReason === 'needs_reconcile' || stopReason === 'provider_unavailable' || uncertainRuns) ? 'waiting'
        : allExecuted ? 'done'
        : latestAttemptFailed ? 'failed'
        : 'idle';

      const currentHostFailed = scopedHostVerifications.some(v => v.result === 'failed');
      const currentHostPassed = scopedHostVerifications.some(v => v.result === 'passed');
      const verify = currentHostFailed ? 'failed'
        : currentHostPassed ? 'done'
        : (stopReason === 'verification_failed' || lastTraceIndex('host_verify_failed') > lastTraceIndex('host_verify_passed')) ? 'failed'
        : hasTrace('host_verify_passed') ? 'done'
        : 'idle';

      const allAccepted = scopedTasks.length > 0 && scopedTasks.every(task => task.status === 'accepted' && !task.needsReassessment);
      const anySubmitted = scopedTasks.some(task => task.status === 'submitted');
      const changesReq = scopedTasks.some(task => task.review?.decision === 'changes_requested' && task.status !== 'accepted');
      const review = (stopReason === 'review_changes_requested' || stopReason === 'scope_violation' || changesReq) ? 'failed'
        : stopReason === 'needs_review' ? 'waiting'
        : allAccepted ? 'done'
        : (running && conductorApplies && (anySubmitted || latestTrace === 'host_verify_passed')) ? 'active'
        : anySubmitted ? 'waiting' : 'idle';

      const hasPendingCheckpoint = scopedStages.some(stage => stage.status === 'waiting_confirmation')
        || arr(req?.checkpoints).some(cp => stageIds.has(cp.stageId) && checkpointBindingCurrent(req, { checkpointId: cp.id, reportId: cp.reportId, reportVersion: cp.reportVersion }));
      const checkpoint = (stopReason === 'delivered' || req?.status === 'delivered') ? 'done'
        : (stopReason === 'waiting_checkpoint' || hasPendingCheckpoint) ? 'waiting'
        : scopedStages.some(stage => stage.status === 'completed' && arr(req?.checkpoints).some(cp => cp.stageId === stage.id && cp.decision === 'approved')) ? 'done'
        : 'idle';

      return [
        { key: 'provision', state: provision },
        { key: 'dispatch', state: dispatch },
        { key: 'verify', state: verify },
        { key: 'review', state: review },
        { key: 'checkpoint', state: checkpoint },
      ];
    }

    function classifyDiffLines(diffText, maxLines = 400) {
      const raw = String(diffText || '');
      if (!raw) return { lines: [], totalLines: 0, truncated: false };
      const all = raw.split(/\r?\n/);
      if (all.length > 1 && all[all.length - 1] === '') all.pop();
      const parsedLimit = maxLines === null || maxLines === undefined ? NaN : Number(maxLines);
      const limit = Number.isFinite(parsedLimit) ? Math.max(0, Math.floor(parsedLimit)) : 400;
      const sliced = all.slice(0, limit);
      let inHunk = false;
      const lines = sliced.map(line => {
        let kind = 'ctx';
        if (line.startsWith('diff --git ')) {
          inHunk = false;
          kind = 'meta';
        } else if (line.startsWith('@@')) {
          inHunk = true;
          kind = 'hunk';
        } else if (!inHunk && /^(index |--- |\+\+\+ |new file mode|deleted file mode|rename from |rename to |Binary files )/.test(line)) {
          kind = 'meta';
        } else if (line.startsWith('+')) {
          kind = 'add';
        } else if (line.startsWith('-')) {
          kind = 'del';
        }
        return { kind, text: line };
      });
      return { lines, totalLines: all.length, truncated: all.length > limit };
    }

    function sortVerificationsForDisplay(verifications) {
      return arr(verifications)
        .map((row, index) => ({ row, index, isHost: row?.basis === 'host_run' || Boolean(row?.hostProof), ts: Date.parse(row?.createdAt || '') || 0 }))
        .sort((a, b) => (Number(b.isHost) - Number(a.isHost)) || (b.ts - a.ts) || (a.index - b.index))
        .map(item => item.row);
    }

    function unquoteGitPath(raw) {
      const value = String(raw || '');
      if (!(value.startsWith('"') && value.endsWith('"') && value.length >= 2)) return value;
      const inner = value.slice(1, -1);
      const bytes = [];
      const pushUtf8 = str => {
        if (typeof TextEncoder !== 'undefined') for (const b of new TextEncoder().encode(str)) bytes.push(b);
        else for (let k = 0; k < str.length; k++) bytes.push(str.charCodeAt(k) & 0xff);
      };
      for (let i = 0; i < inner.length; i++) {
        if (inner[i] === '\\' && i + 1 < inner.length) {
          const oct = /^[0-7]{3}/.exec(inner.slice(i + 1));
          if (oct) {
            bytes.push(Number.parseInt(oct[0], 8));
            i += 3;
            continue;
          }
          const esc = inner[++i];
          const map = { a: '\x07', b: '\b', t: '\t', n: '\n', v: '\v', f: '\f', r: '\r', '"': '"', '\\': '\\' };
          pushUtf8(map[esc] ?? esc);
        } else {
          pushUtf8(inner[i]);
        }
      }
      return typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(bytes)) : inner;
    }

    function diffPathFromHeader(line) {
      const rest = String(line || '').replace(/^diff --git /, '');
      if (rest.startsWith('"')) {
        const qm = /^("(?:\\.|[^"])+")\s+("(?:\\.|[^"])+"|\S+)$/.exec(rest);
        if (qm) return { oldPath: unquoteGitPath(qm[1]).replace(/^a\//, ''), newPath: unquoteGitPath(qm[2]).replace(/^b\//, '') };
      }
      if (rest.endsWith('"')) {
        const qm2 = /^(\S+)\s+("(?:\\.|[^"])+")$/.exec(rest);
        if (qm2) return { oldPath: unquoteGitPath(qm2[1]).replace(/^a\//, ''), newPath: unquoteGitPath(qm2[2]).replace(/^b\//, '') };
      }
      if (rest.startsWith('a/')) {
        let idx = rest.indexOf(' b/');
        while (idx !== -1) {
          const oldP = rest.slice(2, idx);
          const newP = rest.slice(idx + 3);
          if (oldP === newP) return { oldPath: oldP, newPath: newP };
          idx = rest.indexOf(' b/', idx + 1);
        }
      }
      const m = /^a\/(.+?) b\/(.+)$/.exec(rest);
      if (m) return { oldPath: m[1], newPath: m[2] };
      return null;
    }

    function parseUnifiedHeaderPath(raw) {
      const value = String(raw || '');
      if (value.startsWith('"')) {
        const quoted = /^("(?:\\.|[^"])+")/.exec(value);
        return unquoteGitPath(quoted ? quoted[1] : value);
      }
      const tab = value.indexOf('\t');
      return unquoteGitPath(tab === -1 ? value : value.slice(0, tab));
    }

    function parseUnifiedDiff(diffText) {
      const raw = String(diffText || '');
      if (!raw) return [];
      const lines = raw.split(/\r?\n/);
      if (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();
      const files = [];
      let current = null;
      let hunk = null;
      let oldCur = 0;
      let newCur = 0;

      const ensureFile = (hintPath = '') => {
        if (!current) {
          current = { path: hintPath || '(diff)', oldPath: hintPath, newPath: hintPath, headerLines: [], hunks: [], additions: 0, deletions: 0, binary: false };
          files.push(current);
        }
        return current;
      };

      for (const line of lines) {
        if (line.startsWith('diff --git ')) {
          const parsed = diffPathFromHeader(line);
          current = { path: parsed?.newPath || '(diff)', oldPath: parsed?.oldPath || '', newPath: parsed?.newPath || '', headerLines: [line], hunks: [], additions: 0, deletions: 0, binary: false };
          files.push(current);
          hunk = null;
          continue;
        }
        if (!current && line.startsWith('--- ')) {
          const p = parseUnifiedHeaderPath(line.slice(4)).replace(/^a\//, '');
          ensureFile(p === '/dev/null' ? '' : p);
        }
        const file = ensureFile();
        if (!hunk && /^(index |--- |\+\+\+ |new file mode|deleted file mode|rename from |rename to |copy from |copy to |old mode|new mode|similarity index|dissimilarity index)/.test(line)) {
          file.headerLines.push(line);
          if (line.startsWith('--- ')) {
            const up = parseUnifiedHeaderPath(line.slice(4));
            if (up !== '/dev/null') file.oldPath = up.replace(/^a\//, '');
          } else if (line.startsWith('+++ ')) {
            const np = parseUnifiedHeaderPath(line.slice(4));
            if (np !== '/dev/null') { file.newPath = np.replace(/^b\//, ''); file.path = file.newPath; }
          } else if (line.startsWith('rename from ') || line.startsWith('copy from ')) {
            file.oldPath = unquoteGitPath(line.slice(line.indexOf('from ') + 5));
          } else if (line.startsWith('rename to ') || line.startsWith('copy to ')) {
            file.newPath = unquoteGitPath(line.slice(line.indexOf('to ') + 3));
            file.path = file.newPath;
          }
          continue;
        }
        if (!hunk && /^(Binary files |GIT binary patch)/.test(line)) {
          file.binary = true;
          file.headerLines.push(line);
          continue;
        }
        const hunkMatch = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(.*)$/.exec(line);
        if (hunkMatch) {
          oldCur = Number.parseInt(hunkMatch[1], 10) || 0;
          newCur = Number.parseInt(hunkMatch[3], 10) || 0;
          hunk = {
            header: line,
            oldStart: oldCur,
            oldCount: hunkMatch[2] === undefined ? 1 : Number.parseInt(hunkMatch[2], 10),
            newStart: newCur,
            newCount: hunkMatch[4] === undefined ? 1 : Number.parseInt(hunkMatch[4], 10),
            rows: [],
          };
          file.hunks.push(hunk);
          continue;
        }
        if (hunk) {
          if (line.startsWith('+')) {
            hunk.rows.push({ kind: 'add', oldLine: null, newLine: newCur++, text: line.slice(1) });
            file.additions++;
          } else if (line.startsWith('-')) {
            hunk.rows.push({ kind: 'del', oldLine: oldCur++, newLine: null, text: line.slice(1) });
            file.deletions++;
          } else if (line.startsWith('\\')) {
            hunk.rows.push({ kind: 'note', oldLine: null, newLine: null, text: line });
          } else {
            hunk.rows.push({ kind: 'ctx', oldLine: oldCur++, newLine: newCur++, text: line.startsWith(' ') ? line.slice(1) : line });
          }
        } else {
          file.headerLines.push(line);
        }
      }
      return files;
    }

    function mergeWordSpans(tokens, changedFlags) {
      const spans = [];
      for (let i = 0; i < tokens.length; i++) {
        const text = tokens[i];
        const changed = Boolean(changedFlags[i]);
        const prev = spans.at(-1);
        if (prev && prev.changed === changed) prev.text += text;
        else spans.push({ text, changed });
      }
      return spans;
    }

    function computeWordDiff(oldText, newText) {
      const a = String(oldText ?? '');
      const b = String(newText ?? '');
      if (a === b) return { oldSpans: [{ text: a, changed: false }], newSpans: [{ text: b, changed: false }] };
      const tok = value => value.match(/[A-Za-z0-9_]+|\s+|[^\sA-Za-z0-9_]+/g) || [];
      const ta = tok(a), tb = tok(b);
      if (!ta.length || !tb.length || ta.length * tb.length > 24000) {
        return {
          oldSpans: a ? [{ text: a, changed: true }] : [],
          newSpans: b ? [{ text: b, changed: true }] : [],
        };
      }
      const m = ta.length, n = tb.length;
      const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
      for (let i = m - 1; i >= 0; i--) {
        for (let j = n - 1; j >= 0; j--) {
          dp[i][j] = ta[i] === tb[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
        }
      }
      const oldChanged = new Array(m).fill(true);
      const newChanged = new Array(n).fill(true);
      let i = 0, j = 0;
      while (i < m && j < n) {
        if (ta[i] === tb[j]) {
          oldChanged[i] = false;
          newChanged[j] = false;
          i++; j++;
        } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
        else j++;
      }
      return { oldSpans: mergeWordSpans(ta, oldChanged), newSpans: mergeWordSpans(tb, newChanged) };
    }

    function pairSideBySideRows(rows) {
      const paired = [];
      let index = 0;
      while (index < rows.length) {
        const row = rows[index];
        if (row.kind === 'ctx' || row.kind === 'note') {
          paired.push({ type: row.kind, left: row, right: row });
          index++;
          continue;
        }
        const dels = [];
        const adds = [];
        while (index < rows.length && rows[index].kind === 'del') { dels.push(rows[index]); index++; }
        while (index < rows.length && rows[index].kind === 'add') { adds.push(rows[index]); index++; }
        const count = Math.max(dels.length, adds.length);
        for (let k = 0; k < count; k++) {
          const left = dels[k] || null;
          const right = adds[k] || null;
          const wordDiff = left && right ? computeWordDiff(left.text, right.text) : null;
          paired.push({ type: 'change', left, right, wordDiff });
        }
      }
      return paired;
    }

    const CODE_KEYWORDS = new Set([
      'import', 'export', 'from', 'default', 'function', 'return', 'const', 'let', 'var', 'if', 'else', 'for', 'while',
      'switch', 'case', 'break', 'continue', 'try', 'catch', 'finally', 'throw', 'new', 'class', 'extends', 'async',
      'await', 'true', 'false', 'null', 'undefined', 'typeof', 'instanceof', 'in', 'of', 'void', 'yield',
      'def', 'elif', 'lambda', 'pass', 'raise', 'with', 'as', 'None', 'True', 'False', 'pub', 'fn', 'struct', 'enum',
      'impl', 'trait', 'match', 'mut', 'type', 'interface', 'implements', 'package', 'go', 'defer', 'select', 'SELECT', 'FROM', 'WHERE',
    ]);

    function highlightCodeLine(lineText, filePath = '') {
      const value = String(lineText ?? '');
      if (!value) return [{ type: 'plain', text: '' }];
      const ext = String(filePath).split('.').pop()?.toLowerCase() || '';
      const supported = new Set(['js', 'mjs', 'cjs', 'ts', 'jsx', 'tsx', 'json', 'css', 'html', 'svg', 'md', 'py', 'sh', 'bash', 'yml', 'yaml', 'go', 'rs', 'sql']);
      if (ext && !supported.has(ext)) return [{ type: 'plain', text: value }];
      const tokens = [];
      const push = (type, text) => {
        if (!text) return;
        const prev = tokens.at(-1);
        if (prev && prev.type === type) prev.text += text;
        else tokens.push({ type, text });
      };
      const hashComment = ['py', 'sh', 'bash', 'yml', 'yaml'].includes(ext);
      let i = 0;
      while (i < value.length) {
        const rest = value.slice(i);
        if (rest.startsWith('//') || (hashComment && value[i] === '#')) {
          push('com', value.slice(i));
          break;
        }
        if (rest.startsWith('/*')) {
          const end = value.indexOf('*/', i + 2);
          const slice = end === -1 ? value.slice(i) : value.slice(i, end + 2);
          push('com', slice);
          i += slice.length;
          continue;
        }
        const quote = value[i];
        if (quote === '"' || quote === "'" || quote === '`') {
          let j = i + 1;
          while (j < value.length) {
            if (value[j] === '\\') { j += 2; continue; }
            if (value[j] === quote) { j++; break; }
            j++;
          }
          push('str', value.slice(i, j));
          i = j;
          continue;
        }
        const num = /^(?:0x[0-9a-fA-F]+|\d+(?:\.\d+)?)\b/.exec(rest);
        if (num && (i === 0 || !/[A-Za-z0-9_]/.test(value[i - 1]))) {
          push('num', num[0]);
          i += num[0].length;
          continue;
        }
        const ident = /^[A-Za-z_$][A-Za-z0-9_$]*/.exec(rest);
        if (ident) {
          const word = ident[0];
          const type = CODE_KEYWORDS.has(word) ? 'kw' : /^[A-Z][A-Za-z0-9_]+$/.test(word) ? 'type' : 'plain';
          push(type, word);
          i += word.length;
          continue;
        }
        push('plain', value[i]);
        i++;
      }
      return tokens;
    }

    function vbCharUnits(codePoint) {
      if ((codePoint >= 0x4E00 && codePoint <= 0x9FFF) || (codePoint >= 0x3400 && codePoint <= 0x4DBF)
        || (codePoint >= 0x3000 && codePoint <= 0x30FF) || (codePoint >= 0xFF01 && codePoint <= 0xFF60)
        || codePoint >= 0x1F300) return 1.0;
      if (codePoint <= 0x20 || 'il1|.,:;!()[]\'"`'.includes(String.fromCodePoint(codePoint))) return 0.36;
      if ((codePoint >= 0x41 && codePoint <= 0x5A) || '@%&MW'.includes(String.fromCodePoint(codePoint))) return 0.66;
      return 0.56;
    }

    function vbMeasureEm(str) {
      let total = 0;
      for (const ch of String(str || '')) total += vbCharUnits(ch.codePointAt(0));
      return total;
    }

    function vbWrapLines(rawText, maxEm = 14, maxLines = 2) {
      const clean = String(rawText || '').replace(/\s+/g, ' ').trim();
      if (!clean) return [];
      const tokens = clean.match(/[A-Za-z0-9_./:@-]+|\s+|[\s\S]/gu) || [];
      const lines = [];
      let current = '';
      let currentEm = 0;
      const flush = () => {
        if (current.trim()) lines.push(current.trim());
        current = '';
        currentEm = 0;
      };
      for (let i = 0; i < tokens.length; i++) {
        const tok = tokens[i];
        if (/^\s+$/.test(tok)) {
          if (current && currentEm + 0.32 <= maxEm) { current += ' '; currentEm += 0.32; }
          continue;
        }
        const tokEm = vbMeasureEm(tok);
        if (currentEm + tokEm <= maxEm) {
          current += tok;
          currentEm += tokEm;
        } else if (tokEm > maxEm) {
          for (const ch of tok) {
            const chEm = vbCharUnits(ch.codePointAt(0));
            if (currentEm + chEm > maxEm) {
              flush();
              if (lines.length >= maxLines) {
                lines[maxLines - 1] = Array.from(lines[maxLines - 1]).slice(0, -1).join('') + '…';
                return lines;
              }
            }
            current += ch;
            currentEm += chEm;
          }
        } else {
          flush();
          if (lines.length >= maxLines) {
            lines[maxLines - 1] = Array.from(lines[maxLines - 1]).slice(0, -1).join('') + '…';
            return lines;
          }
          current = tok;
          currentEm = tokEm;
        }
      }
      flush();
      if (lines.length > maxLines) {
        const kept = lines.slice(0, maxLines);
        kept[maxLines - 1] = Array.from(kept[maxLines - 1]).slice(0, -1).join('') + '…';
        return kept;
      }
      return lines;
    }

    function layoutVisualBriefGraph(brief, { direction = 'LR' } = {}) {
      const rawNodes = Array.isArray(brief?.nodes) ? brief.nodes : [];
      if (!rawNodes.length) {
        return { nodes: [], edges: [], lanes: [], bounds: { minX: 0, minY: 0, maxX: 520, maxY: 180, width: 520, height: 180 }, direction };
      }
      const kindPrior = { entry: 0, module: 1, store: 2, gate: 2, risk: 2, outcome: 3 };
      const nodes = rawNodes.map(n => {
        const labelLines = vbWrapLines(n.label || n.id, direction === 'TB' ? 13 : 14.5, 2);
        const subtitleLines = n.subtitle ? vbWrapLines(n.subtitle, direction === 'TB' ? 15 : 17, 2) : [];
        const maxLabelPx = Math.max(0, ...labelLines.map(line => vbMeasureEm(line) * 12.5));
        const maxSubPx = Math.max(0, ...subtitleLines.map(line => vbMeasureEm(line) * 11));
        const headerPx = (vbMeasureEm(n.lane || '') + vbMeasureEm(n.kind || '') + 4) * 10.5;
        const width = Math.max(168, Math.min(direction === 'TB' ? 232 : 244, Math.ceil(Math.max(maxLabelPx, maxSubPx, headerPx) + 34)));
        const height = 26 + labelLines.length * 16 + (subtitleLines.length ? 4 + subtitleLines.length * 14 : 0) + 12;
        return { ...n, labelLines, subtitleLines, width, height };
      });
      const byId = new Map(nodes.map(n => [n.id, n]));
      const rawEdges = (Array.isArray(brief?.edges) ? brief.edges : []).filter(e => byId.has(e.from) && byId.has(e.to) && e.from !== e.to);
      const adj = new Map(nodes.map(n => [n.id, []]));
      rawEdges.forEach((e, idx) => adj.get(e.from)?.push({ to: e.to, idx }));
      const visitState = new Map();
      const backIdx = new Set();
      const dfs = u => {
        visitState.set(u, 1);
        for (const { to, idx } of adj.get(u) || []) {
          const st = visitState.get(to) || 0;
          if (st === 1) backIdx.add(idx);
          else if (st === 0) dfs(to);
        }
        visitState.set(u, 2);
      };
      for (const n of nodes) if (!visitState.get(n.id)) dfs(n.id);

      const hasOutgoing = new Set();
      const hasIncoming = new Set();
      rawEdges.forEach((e, idx) => {
        if (backIdx.has(idx)) return;
        hasOutgoing.add(e.from);
        hasIncoming.add(e.to);
      });
      const rank = new Map();
      for (const n of nodes) {
        if (Number.isSafeInteger(n.layer) && n.layer >= 0) rank.set(n.id, n.layer);
        else if (!hasIncoming.has(n.id) && !hasOutgoing.has(n.id)) rank.set(n.id, kindPrior[n.kind] ?? 1);
        else rank.set(n.id, 0);
      }
      const maxPasses = Math.min(nodes.length + 3, 28);
      for (let pass = 0; pass < maxPasses; pass++) {
        let changed = false;
        rawEdges.forEach((e, idx) => {
          if (backIdx.has(idx) || Number.isSafeInteger(byId.get(e.to)?.layer)) return;
          const want = (rank.get(e.from) ?? 0) + 1;
          if ((rank.get(e.to) ?? 0) < want && want <= nodes.length + 2) {
            rank.set(e.to, want);
            changed = true;
          }
        });
        if (!changed) break;
      }
      const maxAssigned = Math.max(0, ...rank.values());
      for (const n of nodes) {
        if (n.kind === 'outcome' && !Number.isSafeInteger(n.layer) && !hasOutgoing.has(n.id) && maxAssigned > 0) {
          rank.set(n.id, Math.max(rank.get(n.id) ?? 0, maxAssigned));
        }
      }
      const layers = new Map();
      for (const n of nodes) {
        const r = rank.get(n.id) ?? 0;
        if (!layers.has(r)) layers.set(r, []);
        layers.get(r).push(n);
      }
      const sortedRanks = [...layers.keys()].sort((a, b) => a - b);
      const laneOrder = new Map();
      for (const n of nodes) if (n.lane && !laneOrder.has(n.lane)) laneOrder.set(n.lane, laneOrder.size);
      const posIndex = new Map();
      const refreshPos = () => {
        for (const r of sortedRanks) layers.get(r).forEach((n, i) => posIndex.set(n.id, i));
      };
      for (const r of sortedRanks) {
        layers.get(r).sort((a, b) => (laneOrder.get(a.lane) ?? 99) - (laneOrder.get(b.lane) ?? 99) || (kindPrior[a.kind] ?? 1) - (kindPrior[b.kind] ?? 1));
      }
      refreshPos();
      for (let sweep = 0; sweep < 4; sweep++) {
        const order = sweep % 2 === 0 ? sortedRanks : [...sortedRanks].reverse();
        for (const r of order) {
          const row = layers.get(r);
          const bary = new Map();
          for (const n of row) {
            const neighbors = [];
            rawEdges.forEach((e, idx) => {
              if (backIdx.has(idx)) return;
              if (e.to === n.id && rank.get(e.from) !== r) neighbors.push(posIndex.get(e.from) ?? 0);
              if (e.from === n.id && rank.get(e.to) !== r) neighbors.push(posIndex.get(e.to) ?? 0);
            });
            bary.set(n.id, neighbors.length ? neighbors.reduce((a, b) => a + b, 0) / neighbors.length : (posIndex.get(n.id) ?? 0));
          }
          row.sort((a, b) => {
            const la = laneOrder.get(a.lane) ?? 99;
            const lb = laneOrder.get(b.lane) ?? 99;
            if (la !== lb) return la - lb;
            return (bary.get(a.id) - bary.get(b.id)) || ((posIndex.get(a.id) ?? 0) - (posIndex.get(b.id) ?? 0));
          });
          refreshPos();
        }
      }

      const positioned = [];
      const posById = new Map();
      const padX = 24;
      const padY = 24;
      if (direction === 'LR') {
        const rankGap = 64;
        const nodeGap = 18;
        const colMeta = sortedRanks.map(r => {
          const col = layers.get(r);
          const colW = Math.max(...col.map(n => n.width));
          const colH = col.reduce((s, n) => s + n.height, 0) + Math.max(0, col.length - 1) * nodeGap;
          return { r, col, colW, colH };
        });
        const maxColH = Math.max(...colMeta.map(m => m.colH));
        let curX = padX;
        for (const { r, col, colW, colH } of colMeta) {
          let curY = padY + Math.round((maxColH - colH) / 2);
          for (const n of col) {
            const x = Math.round(curX + (colW - n.width) / 2);
            const y = Math.round(curY);
            const item = { ...n, x, y, cx: Math.round(x + n.width / 2), cy: Math.round(y + n.height / 2), rank: r };
            positioned.push(item);
            posById.set(item.id, item);
            curY += n.height + nodeGap;
          }
          curX += colW + rankGap;
        }
      } else {
        const rankGap = 50;
        const nodeGap = 14;
        const subGap = 14;
        const perRow = 2;
        const rowBlocks = sortedRanks.map(r => {
          const list = layers.get(r);
          const chunks = [];
          for (let i = 0; i < list.length; i += perRow) {
            const sub = list.slice(i, i + perRow);
            const w = sub.reduce((s, n) => s + n.width, 0) + Math.max(0, sub.length - 1) * nodeGap;
            const h = Math.max(...sub.map(n => n.height));
            chunks.push({ sub, w, h });
          }
          return { r, chunks };
        });
        const maxRowW = Math.max(...rowBlocks.flatMap(b => b.chunks.map(c => c.w)));
        let curY = padY;
        for (const { r, chunks } of rowBlocks) {
          chunks.forEach(({ sub, w, h }, idx) => {
            let curX = padX + Math.round((maxRowW - w) / 2);
            for (const n of sub) {
              const x = Math.round(curX);
              const y = Math.round(curY + (h - n.height) / 2);
              const item = { ...n, x, y, cx: Math.round(x + n.width / 2), cy: Math.round(y + n.height / 2), rank: r };
              positioned.push(item);
              posById.set(item.id, item);
              curX += n.width + nodeGap;
            }
            curY += h + (idx + 1 < chunks.length ? subGap : rankGap);
          });
        }
      }

      const outGroup = new Map();
      const inGroup = new Map();
      rawEdges.forEach((e, idx) => {
        const idStr = 'vb-e-' + idx;
        if (!outGroup.has(e.from)) outGroup.set(e.from, []);
        if (!inGroup.has(e.to)) inGroup.set(e.to, []);
        outGroup.get(e.from).push(idStr);
        inGroup.get(e.to).push(idStr);
      });
      const orthogonal = brief?.mode === 'architecture';
      const layoutEdges = rawEdges.map((e, idx) => {
        const idStr = 'vb-e-' + idx;
        const src = posById.get(e.from);
        const dst = posById.get(e.to);
        const isBack = backIdx.has(idx);
        const outList = outGroup.get(e.from) || [idStr];
        const inList = inGroup.get(e.to) || [idStr];
        const outOffset = Math.round((outList.indexOf(idStr) - (outList.length - 1) / 2) * 12);
        const inOffset = Math.round((inList.indexOf(idStr) - (inList.length - 1) / 2) * 12);
        let sx, sy, tx, ty, pathStr, labelX, labelY;
        if (direction === 'LR') {
          if (isBack || src.x >= dst.x) {
            sx = src.cx; sy = src.y; tx = dst.cx; ty = dst.y;
            const topArc = Math.max(6, Math.min(src.y, dst.y) - 30);
            pathStr = `M ${sx} ${sy} C ${sx} ${topArc}, ${tx} ${topArc}, ${tx} ${ty}`;
            labelX = Math.round((sx + tx) / 2); labelY = Math.round(topArc + 8);
          } else {
            sx = src.x + src.width; sy = Math.max(src.y + 10, Math.min(src.y + src.height - 10, src.cy + outOffset));
            tx = dst.x; ty = Math.max(dst.y + 10, Math.min(dst.y + dst.height - 10, dst.cy + inOffset));
            const mx = Math.round((sx + tx) / 2);
            if (orthogonal && Math.abs(sy - ty) > 6) {
              const r = Math.min(8, Math.floor(Math.abs(tx - sx) / 4), Math.floor(Math.abs(ty - sy) / 2));
              const dirY = ty > sy ? 1 : -1;
              pathStr = `M ${sx} ${sy} L ${mx - r} ${sy} Q ${mx} ${sy} ${mx} ${sy + dirY * r} L ${mx} ${ty - dirY * r} Q ${mx} ${ty} ${mx + r} ${ty} L ${tx} ${ty}`;
            } else if (orthogonal) {
              pathStr = `M ${sx} ${sy} L ${tx} ${ty}`;
            } else {
              pathStr = `M ${sx} ${sy} C ${mx} ${sy}, ${mx} ${ty}, ${tx} ${ty}`;
            }
            labelX = mx; labelY = Math.round((sy + ty) / 2) - 5;
          }
        } else if (isBack || src.y >= dst.y) {
          sx = src.x + src.width; sy = src.cy; tx = dst.x + dst.width; ty = dst.cy;
          const rightArc = Math.max(src.x + src.width, dst.x + dst.width) + 30;
          pathStr = `M ${sx} ${sy} C ${rightArc} ${sy}, ${rightArc} ${ty}, ${tx} ${ty}`;
          labelX = rightArc - 6; labelY = Math.round((sy + ty) / 2);
        } else {
          sx = Math.max(src.x + 12, Math.min(src.x + src.width - 12, src.cx + outOffset)); sy = src.y + src.height;
          tx = Math.max(dst.x + 12, Math.min(dst.x + dst.width - 12, dst.cx + inOffset)); ty = dst.y;
          const my = Math.round((sy + ty) / 2);
          pathStr = `M ${sx} ${sy} C ${sx} ${my}, ${tx} ${my}, ${tx} ${ty}`;
          labelX = Math.round((sx + tx) / 2); labelY = my - 4;
        }
        return { ...e, id: idStr, isBackEdge: isBack, path: pathStr, labelX, labelY };
      });

      const lanes = [];
      for (const [laneName] of laneOrder) {
        const members = positioned.filter(n => n.lane === laneName);
        if (members.length < 2) continue;
        const minX = Math.min(...members.map(n => n.x)) - 10;
        const minY = Math.min(...members.map(n => n.y)) - 20;
        const maxX = Math.max(...members.map(n => n.x + n.width)) + 10;
        const maxY = Math.max(...members.map(n => n.y + n.height)) + 10;
        lanes.push({ id: laneName, label: laneName, x: minX, y: minY, width: maxX - minX, height: maxY - minY });
      }
      const maxX = Math.max(360, ...positioned.map(n => n.x + n.width + padX), ...lanes.map(l => l.x + l.width + 16));
      const maxY = Math.max(150, ...positioned.map(n => n.y + n.height + padY), ...lanes.map(l => l.y + l.height + 16));
      return { nodes: positioned, edges: layoutEdges, lanes, bounds: { minX: 0, minY: 0, maxX, maxY, width: maxX, height: maxY }, direction };
    }

    function traceVisualBriefChain(nodes, edges, focusId) {
      if (!focusId) return null;
      const nodeSet = new Set([focusId]);
      const edgeSet = new Set();
      const fwd = new Map();
      const rev = new Map();
      for (const e of arr(edges)) {
        if (!fwd.has(e.from)) fwd.set(e.from, []);
        if (!rev.has(e.to)) rev.set(e.to, []);
        fwd.get(e.from).push(e);
        rev.get(e.to).push(e);
      }
      const walk = (start, map, nextKey) => {
        const q = [start];
        const seen = new Set([start]);
        while (q.length) {
          const cur = q.shift();
          for (const e of map.get(cur) || []) {
            edgeSet.add(e.id);
            const nxt = e[nextKey];
            nodeSet.add(nxt);
            if (!seen.has(nxt)) { seen.add(nxt); q.push(nxt); }
          }
        }
      };
      walk(focusId, rev, 'from');
      walk(focusId, fwd, 'to');
      return { nodeIds: nodeSet, edgeIds: edgeSet };
    }

    /* KEYSTONE_COCKPIT_HELPERS_END */

    /* KEYSTONE_FILE_HELPERS_START */
    const FILE_PREVIEW_BYTES = 256 * 1024;
    const FILE_IMAGE_PREVIEW_BYTES = 4 * 1024 * 1024;
    const FILE_DOWNLOAD_BYTES = 32 * 1024 * 1024;
    const workspaceFileRpcModes = new WeakMap();
    function workspaceFileLocationShapeError(error) {
      return error?.code === 'gateway/input-invalid' || error?.code === 'gateway/arguments-invalid';
    }
    async function callWorkspaceFileRpc(remote, method, sessionId, path, tailArgs) {
      const mode = workspaceFileRpcModes.get(remote) ?? null;
      if (mode !== 'legacy') {
        try {
          const result = await remote[method](sessionId, { path }, ...tailArgs);
          workspaceFileRpcModes.set(remote, 'location');
          return result;
        } catch (error) {
          if (mode === 'location' || !workspaceFileLocationShapeError(error)) throw error;
          workspaceFileRpcModes.set(remote, 'legacy');
        }
      }
      return await remote[method](sessionId, path, ...tailArgs);
    }
    function fileFailure(code, message, details) { return Object.assign(new Error(message), { code, details }); }
    function artifactLocation(uri) {
      if (uri === undefined || uri === null) return { kind: 'inline' };
      if (typeof uri !== 'string' || !uri.trim() || /[\u0000-\u001f\u007f]/.test(uri)) throw fileFailure('artifact-file/invalid-uri', 'file.error.location');
      const value = uri;
      if (/^[A-Za-z]:[\\/]/.test(value)) return { kind: 'file', path: value };
      if (/^[A-Za-z]:(?:$|[^\\/])/.test(value)) throw fileFailure('artifact-file/relative-path', 'file.error.relative');
      if (!/^[A-Za-z][A-Za-z0-9+.-]*:/.test(value)) {
        if (!value.startsWith('/')) throw fileFailure('artifact-file/relative-path', 'file.error.relative');
        return { kind: 'file', path: value };
      }
      if (/^file:/i.test(value) && !/^file:\//i.test(value)) throw fileFailure('artifact-file/relative-path', 'file.error.relative');
      let url;
      try { url = new URL(value); } catch { throw fileFailure('artifact-file/invalid-uri', 'file.error.location'); }
      if (['https:', 'http:'].includes(url.protocol)) return { kind: 'external', url: url.href };
      if (url.protocol === 'keystone:') return { kind: 'inline' };
      if (url.protocol !== 'file:' || uri !== uri.trim() || !['', 'localhost'].includes(url.hostname) || url.search || url.hash) throw fileFailure('artifact-file/invalid-uri', 'file.error.location');
      let path;
      try { path = decodeURIComponent(url.pathname); } catch { throw fileFailure('artifact-file/invalid-uri', 'file.error.location'); }
      if (!path || /[\u0000\r\n]/.test(path)) throw fileFailure('artifact-file/invalid-uri', 'file.error.location');
      if (/^\/[A-Za-z]:\//.test(path)) path = path.slice(1);
      return { kind: 'file', path };
    }
    function safeFileName(path) {
      let name = String(path).replace(/\\/g, '/').split('/').at(-1).normalize('NFC')
        .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>:"/\\|?*]/g, '_').replace(/^[. ]+|[. ]+$/g, '');
      while (new TextEncoder().encode(name).byteLength > 180) name = Array.from(name).slice(0, -1).join('');
      return name || 'keystone-result';
    }
    function unwrapFileResult(result) {
      if (!isObject(result) || typeof result.ok !== 'boolean') throw fileFailure('artifact-file/protocol', 'file.error.protocol');
      if (!result.ok) throw fileFailure(result.error?.code || 'artifact-file/remote', result.error?.message || 'file.error.read', result.error);
      return result.value;
    }
    function checkFileStat(stat) {
      if (!isObject(stat) || typeof stat.absolutePath !== 'string' || !stat.absolutePath || typeof stat.version !== 'string' || !stat.version) throw fileFailure('artifact-file/protocol', 'file.error.protocol');
      if (!Number.isSafeInteger(stat.bytes) || stat.bytes < 0) throw fileFailure('artifact-file/unknown-size', 'file.error.unknownSize');
      return stat;
    }
    function validateFileBytes(before, bytes, after, preview = false) {
      checkFileStat(before); checkFileStat(bytes); checkFileStat(after);
      if (before.absolutePath !== bytes.absolutePath || before.absolutePath !== after.absolutePath
        || before.version !== bytes.version || before.version !== after.version || before.bytes !== bytes.bytes || before.bytes !== after.bytes) throw fileFailure('artifact-file/changed', 'file.error.changed');
      if (!(bytes.data instanceof Uint8Array) || bytes.offset !== 0 || typeof bytes.eof !== 'boolean') throw fileFailure('artifact-file/incomplete', 'file.error.incomplete');
      const expected = preview ? Math.min(FILE_PREVIEW_BYTES, before.bytes) : before.bytes;
      if (bytes.data.byteLength !== expected || bytes.eof !== (bytes.data.byteLength === before.bytes)) throw fileFailure('artifact-file/incomplete', 'file.error.incomplete');
      if (!preview && bytes.data.byteLength > FILE_DOWNLOAD_BYTES) throw fileFailure('artifact-file/too-large', 'file.error.tooLarge', { limit: FILE_DOWNLOAD_BYTES });
      return bytes;
    }
    async function readArtifactFile(remote, sessionId, path, preview, signal) {
      const location = artifactLocation(path);
      if (location.kind !== 'file') throw fileFailure('artifact-file/invalid-uri', 'file.error.location');
      path = location.path;
      const active = () => { if (signal.aborted) throw Object.assign(new Error('Cancelled'), { name: 'AbortError', code: 'gateway/cancelled' }); };
      if (!sessionId || !remote?.stat || !remote?.readBytes) throw fileFailure('artifact-file/unavailable', 'file.error.unavailable');
      active();
      const before = checkFileStat(unwrapFileResult(await callWorkspaceFileRpc(remote, 'stat', sessionId, path, [signal])));
      active();
      if (!preview && before.bytes > FILE_DOWNLOAD_BYTES) throw fileFailure('artifact-file/too-large', 'file.error.tooLarge', { limit: FILE_DOWNLOAD_BYTES });
      const options = preview && before.bytes > 0 ? { range: { offset: 0, length: Math.min(FILE_PREVIEW_BYTES, before.bytes) } } : {};
      const bytes = unwrapFileResult(await callWorkspaceFileRpc(remote, 'readBytes', sessionId, path, [options, signal]));
      active();
      const after = unwrapFileResult(await callWorkspaceFileRpc(remote, 'stat', sessionId, path, [signal]));
      active();
      return validateFileBytes(before, bytes, after, preview);
    }
    function artifactPreview(artifact, bytes, attempt) {
      let value;
      try { value = new TextDecoder('utf-8', { fatal: true }).decode(bytes.data, { stream: !bytes.eof }); }
      catch { throw fileFailure('artifact-file/not-text', 'file.error.notText'); }
      if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value) || value.startsWith('%PDF-')) throw fileFailure('artifact-file/not-text', 'file.error.notText');
      if (artifact.kind === 'execution_result' && bytes.eof) {
        let parsed;
        try { parsed = JSON.parse(value); } catch { /* The original text remains available without inventing a result. */ }
        if (isObject(parsed) && typeof artifact.attemptId === 'string' && parsed.attemptId === artifact.attemptId
          && (!attempt?.childSessionId || parsed.childSessionId === attempt.childSessionId) && typeof parsed.stopReason === 'string'
          && Array.isArray(parsed.output) && parsed.output.every(block => isObject(block) && typeof block.type === 'string' && (block.type !== 'text' || typeof block.text === 'string'))) {
          return { text: parsed.output.filter(block => block.type === 'text' && typeof block.text === 'string').map(block => block.text).join('\n'), native: true, partial: false };
        }
      }
      return { text: value, native: false, partial: !bytes.eof };
    }
    function inlineArtifactText(artifact) {
      if (typeof artifact.content !== 'string' || !artifact.content.trim()) return null;
      try { const parsed = JSON.parse(artifact.content); if (isObject(parsed) || Array.isArray(parsed)) return null; } catch { /* Ordinary text is displayed literally. */ }
      return artifact.content;
    }
    function fileErrorMessage(error, t) {
      const messages = { 'workspace-file/not-found': 'file.error.missing', 'workspace-file/not-regular-file': 'file.error.type',
        'workspace-file/not-text': 'file.error.notText', 'workspace-file/too-large': 'file.error.tooLarge',
        'gateway/bad-request': 'file.error.request', 'gateway/lookup-not-found': 'file.error.session',
        'artifact-file/changed': 'file.error.changed', 'artifact-file/unknown-size': 'file.error.unknownSize',
        'artifact-file/incomplete': 'file.error.incomplete', 'artifact-file/too-large': 'file.error.tooLarge',
        'artifact-file/not-text': 'file.error.notText', 'artifact-file/protocol': 'file.error.protocol',
        'artifact-file/unavailable': 'file.error.unavailable', 'artifact-file/invalid-uri': 'file.error.location', 'artifact-file/relative-path': 'file.error.relative',
        'artifact-file/unsafe-svg': 'file.error.unsafeSvg' };
      return t(messages[error?.code] || 'file.error.read');
    }
    function artifactReadKey(sessionId, requirementId, artifact) { return JSON.stringify([sessionId, requirementId, artifact.id, artifact.version, artifact.uri]); }
    function fileReadCurrent(key, currentKey, generation, currentGeneration, signal) { return !signal.aborted && key === currentKey && generation === currentGeneration; }
    function artifactDownloadBlob(data) { return new Blob([data], { type: 'application/octet-stream' }); }
    function detectVisualAsset(artifact, bytes, filePath = '') {
      const data = bytes?.data;
      if (data instanceof Uint8Array && data.byteLength >= 4) {
        if (data.byteLength >= 8 && data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4E && data[3] === 0x47 && data[4] === 0x0D && data[5] === 0x0A && data[6] === 0x1A && data[7] === 0x0A) return 'image/png';
        if (data[0] === 0xFF && data[1] === 0xD8 && data[2] === 0xFF) return 'image/jpeg';
        if (data[0] === 0x47 && data[1] === 0x49 && data[2] === 0x46 && data[3] === 0x38) return 'image/gif';
        if (data.byteLength >= 12 && data[0] === 0x52 && data[1] === 0x49 && data[2] === 0x46 && data[3] === 0x46 && data[8] === 0x57 && data[9] === 0x45 && data[10] === 0x42 && data[11] === 0x50) return 'image/webp';
      }
      if (data instanceof Uint8Array && data.byteLength > 0) {
        let head = '';
        try { head = new TextDecoder('utf-8', { fatal: false }).decode(data.subarray(0, 4096)); } catch {}
        if (/^\s*(?:<\?xml[\s\S]*?\?>\s*)?<svg\b/i.test(head) || (artifact?.designFormat === 'svg' && /<svg\b/i.test(head))) return 'image/svg+xml';
      }
      if (/\.svg$/i.test(String(filePath || '')) && artifact?.designFormat === 'svg') return 'image/svg+xml';
      return null;
    }
    function sanitizeSvgMarkup(rawSvg) {
      const source = String(rawSvg ?? '').trim();
      if (!source || !/<svg\b/i.test(source) || /<!(?:DOCTYPE|ENTITY)\b/i.test(source)) {
        throw fileFailure('artifact-file/unsafe-svg', 'file.error.unsafeSvg');
      }
      const blockedTags = new Set(['script', 'foreignobject', 'object', 'embed', 'applet', 'meta', 'link', 'base', 'frame', 'frameset', 'animate', 'set', 'animatetransform', 'animatemotion', 'discard']);
      blockedTags.add('i' + 'frame');
      const blockedUriAttrs = new Set(['href', 'xlink:href', 'src', 'action', 'formaction', 'data', 'codebase']);
      const decodeCss = css => String(css || '')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\\([0-9a-fA-F]{1,6})\s?/g, (_, hex) => {
          const cp = Number.parseInt(hex, 16);
          return cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
        })
        .replace(/\\(.)/g, '$1');
      const cleanStyleText = css => decodeCss(css)
        .replace(/@import\b[^;]*;?/gi, '')
        .replace(/expression\s*\([^)]*\)/gi, 'none')
        .replace(/image-set\s*\([^)]*\)/gi, 'none')
        .replace(/(?:javascript|vbscript)\s*:/gi, '')
        .replace(/url\s*\(([^)]*)\)/gi, (_, inner) => {
          const trimmed = String(inner || '').trim();
          const unquoted = ((trimmed.startsWith("'") && trimmed.endsWith("'")) || (trimmed.startsWith('"') && trimmed.endsWith('"')))
            ? trimmed.slice(1, -1).trim()
            : trimmed;
          return /^#[A-Za-z0-9_.:-]+$/.test(unquoted) ? `url(${unquoted})` : 'none';
        });
      const hasUnsafeUri = val => {
        const decoded = String(val || '').replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
          .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(Number.parseInt(h, 16)))
          .replace(/[\u0000-\u0020]+/g, '');
        return /(?:javascript|vbscript)\s*:|\bdata\s*:\s*(?:text\/html|image\/svg\+xml|application\/)/i.test(decoded);
      };
      let cleaned = source;
      if (typeof DOMParser !== 'undefined' && typeof XMLSerializer !== 'undefined') {
        try {
          const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
          if (!doc || doc.querySelector('parsererror') || !doc.documentElement || doc.documentElement.localName?.toLowerCase() !== 'svg') {
            throw fileFailure('artifact-file/unsafe-svg', 'file.error.unsafeSvg');
          }
          const nodes = [...doc.querySelectorAll('*')];
          for (const el of nodes) {
            const tag = el.localName?.toLowerCase() || '';
            if (blockedTags.has(tag)) { el.remove(); continue; }
            if (tag === 'style') el.textContent = cleanStyleText(el.textContent);
            for (const attr of [...el.attributes]) {
              const name = attr.name.toLowerCase();
              const local = (attr.localName || name.split(':').pop() || '').toLowerCase();
              const val = String(attr.value || '').trim();
              if (local.startsWith('on') || name.startsWith('on')) { el.removeAttribute(attr.name); continue; }
              if (name === 'style') { el.setAttribute(attr.name, cleanStyleText(val)); continue; }
              if ((blockedUriAttrs.has(local) || blockedUriAttrs.has(name)) && val && !val.startsWith('#')) {
                el.removeAttribute(attr.name);
              } else if (hasUnsafeUri(val)) {
                el.removeAttribute(attr.name);
              } else if (/url\s*\(|image-set\s*\(|expression\s*\(/i.test(decodeCss(val))) {
                el.setAttribute(attr.name, cleanStyleText(val));
              }
            }
          }
          if (!doc.documentElement.getAttribute('xmlns')) doc.documentElement.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
          cleaned = new XMLSerializer().serializeToString(doc.documentElement);
        } catch (err) {
          if (err?.code === 'artifact-file/unsafe-svg') throw err;
          throw fileFailure('artifact-file/unsafe-svg', 'file.error.unsafeSvg');
        }
      } else {
        const tagGroup = [...blockedTags].join('|');
        cleaned = source
          .replace(/<\?xml[\s\S]*?\?>/gi, '')
          .replace(new RegExp(`<(${tagGroup})\\b[^>]*>[\\s\\S]*?<\\/\\1>`, 'gi'), '')
          .replace(new RegExp(`<(${tagGroup})\\b[^>]*\\/?>`, 'gi'), '')
          .replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (m, body) => `<style>${cleanStyleText(body)}</style>`)
          .replace(/(^|[\s/])on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>/]+)/gi, '$1')
          .replace(/(^|[\s/])(?:[a-z0-9_-]+:)?(?:href|src|action|formaction|data|codebase)\s*=\s*(?:"(?!#)[^"]*"|'(?!#)[^']*'|(?!#)[^\s>/]+)/gi, '$1')
          .replace(/(^|[\s/])style\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>/]+))/gi, (m, pre, a, b, c) => `${pre}style="${cleanStyleText(a ?? b ?? c ?? '').replace(/"/g, '&quot;')}"`)
          .replace(/(^|[\s/])([a-z0-9_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi, (m, pre, attrName, a, b) => {
            const val = a ?? b ?? '';
            if (hasUnsafeUri(val)) return pre;
            if (/url\s*\(|image-set\s*\(|expression\s*\(/i.test(decodeCss(val))) {
              return `${pre}${attrName}="${cleanStyleText(val).replace(/"/g, '&quot;')}"`;
            }
            return m;
          });
      }
      const forbiddenPattern = new RegExp(`<(?:${[...blockedTags].join('|')})\\b|[\\s/]on[a-z]+\\s*=|javascript:|vbscript:|\\bdata\\s*:\\s*(?:text/html|image/svg\\+xml|application/)`, 'i');
      if (!/<svg\b/i.test(cleaned) || forbiddenPattern.test(cleaned) || hasUnsafeUri(cleaned)) {
        throw fileFailure('artifact-file/unsafe-svg', 'file.error.unsafeSvg');
      }
      return cleaned;
    }
    async function readVisualArtifactFile(remote, sessionId, path, signal) {
      const location = artifactLocation(path);
      if (location.kind !== 'file') throw fileFailure('artifact-file/invalid-uri', 'file.error.location');
      const targetPath = location.path;
      const active = () => { if (signal.aborted) throw Object.assign(new Error('Cancelled'), { name: 'AbortError', code: 'gateway/cancelled' }); };
      if (!sessionId || !remote?.stat || !remote?.readBytes) throw fileFailure('artifact-file/unavailable', 'file.error.unavailable');
      active();
      const before = checkFileStat(unwrapFileResult(await callWorkspaceFileRpc(remote, 'stat', sessionId, targetPath, [signal])));
      active();
      if (before.bytes > FILE_IMAGE_PREVIEW_BYTES) throw fileFailure('artifact-file/too-large', 'file.error.tooLarge', { limit: FILE_IMAGE_PREVIEW_BYTES });
      const bytes = unwrapFileResult(await callWorkspaceFileRpc(remote, 'readBytes', sessionId, targetPath, [{}, signal]));
      active();
      const after = unwrapFileResult(await callWorkspaceFileRpc(remote, 'stat', sessionId, targetPath, [signal]));
      active();
      checkFileStat(after);
      if (before.absolutePath !== bytes.absolutePath || before.absolutePath !== after.absolutePath
        || before.version !== bytes.version || before.version !== after.version || before.bytes !== bytes.bytes || before.bytes !== after.bytes) {
        throw fileFailure('artifact-file/changed', 'file.error.changed');
      }
      if (!(bytes.data instanceof Uint8Array) || bytes.offset !== 0 || bytes.eof !== true || bytes.data.byteLength !== before.bytes) {
        throw fileFailure('artifact-file/incomplete', 'file.error.incomplete');
      }
      return bytes;
    }

    function computeDiagramFitZoom(naturalWidth, naturalHeight, viewportWidth, viewportHeight, pad = 24) {
      const iw = Number(naturalWidth) || 0;
      const ih = Number(naturalHeight) || 0;
      const vw = Math.max(0, (Number(viewportWidth) || 0) - pad);
      const vh = Math.max(0, (Number(viewportHeight) || 0) - pad);
      if (!(iw > 0 && ih > 0 && vw > 0 && vh > 0)) return 1;
      const ratio = Math.min(vw / iw, vh / ih, 1);
      return Math.max(0.1, Math.min(4, Number(ratio.toFixed(2))));
    }
    /* KEYSTONE_FILE_HELPERS_END */

    function useT(ctx) {
      const subscribe = React.useCallback(fn => ctx.locale.subscribe(fn), [ctx]);
      const snapshot = React.useCallback(() => ctx.locale.getSnapshot(), [ctx]);
      const current = React.useSyncExternalStore(subscribe, snapshot, snapshot);
      const bound = React.useMemo(() => ctx.locale.bind(NS), [ctx]);
      return React.useCallback((key, values = {}) => {
        const value = own(MESSAGES, key) ? bound(key) : key;
        return String(value).replace(/\{(\w+)\}/g, (match, name) => own(values, name) ? String(values[name]) : match);
      }, [bound, current]);
    }
    function uuid() {
      if (typeof window.crypto?.randomUUID === 'function') return window.crypto.randomUUID();
      const bytes = new Uint8Array(16);
      window.crypto.getRandomValues(bytes);
      bytes[6] = (bytes[6] & 15) | 64;
      bytes[8] = (bytes[8] & 63) | 128;
      const hex = [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }
    function uiError(layer, code, message, details, uncertain = false) {
      return Object.assign(new Error(message || code), { layer, code, details, uncertain });
    }
    async function rpc(ctx, sessionId, payload, signal, channel = null) {
      let remote;
      const userOnly = channel === 'user' || payload.type === 'quickstart' || ['checkpoint_decide', 'transfer_leader', 'set_archived', 'set_paused', 'cancel_requirement'].includes(payload.action);
      let usedCommand = userOnly;
      if (!userOnly) {
        try {
          const response = await fetch('/api/keystone/action', { method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ sessionId, payload }), signal });
          if (response.ok) remote = await response.json();
          else if (channel === 'agent' || ![404, 405].includes(response.status)) throw uiError('rpc', 'RPC_FAILED', `HTTP ${response.status}`, undefined, payload.type !== 'query' && payload.action !== 'wait');
        } catch (error) {
          if (signal.aborted) throw error;
          if (error?.layer === 'rpc') throw error;
          if (channel === 'agent') throw uiError('rpc', 'RPC_FAILED', error?.message || String(error), undefined, payload.type !== 'query' && payload.action !== 'wait');
          remote = undefined;
        }
      }
      if (!remote) {
        // A fixed Agent intent must never acquire user authority through fallback.
        if (channel === 'agent') throw uiError('rpc', 'RPC_FAILED', 'err.remoteUnavailable', undefined, payload.type !== 'query' && payload.action !== 'wait');
        usedCommand = true;
        try {
          remote = await ctx.remote.commands.execute(sessionId, '/keystone ' + JSON.stringify(payload), [], signal);
        } catch (error) {
          if (signal.aborted) throw error;
          throw uiError('rpc', 'RPC_FAILED', error?.message || String(error), undefined, payload.type !== 'query' && payload.action !== 'wait');
        }
      }
      if (!remote || remote.ok !== true) {
        throw uiError('rpc', remote?.error?.code || 'RPC_FAILED', remote?.error?.message || pretty(remote?.error) || 'err.remoteUnavailable', remote?.error, payload.type !== 'query' && payload.action !== 'wait');
      }
      const execution = remote.value;
      if (!execution || !isObject(execution.result)) throw uiError('command', 'COMMAND_UNAVAILABLE', 'err.commandUnavailable', undefined, payload.type !== 'query' && payload.action !== 'wait');
      if (execution.result.kind !== 'success') {
        throw uiError('command', 'COMMAND_FAILED', execution.result.text || 'err.commandKind', { kind: execution.result.kind }, payload.type !== 'query' && payload.action !== 'wait');
      }
      if (typeof execution.result.text !== 'string' || !execution.result.text.trim()) {
        throw uiError('protocol', 'MISSING_ENVELOPE', 'err.noEnvelope', undefined, payload.type !== 'query' && payload.action !== 'wait');
      }
      let envelope;
      try { envelope = JSON.parse(execution.result.text); }
      catch (error) { throw uiError('protocol', 'INVALID_ENVELOPE', error.message, undefined, payload.type !== 'query' && payload.action !== 'wait'); }
      if (!isObject(envelope) || typeof envelope.ok !== 'boolean') {
        throw uiError('protocol', 'INVALID_ENVELOPE', 'err.businessOutcome', undefined, payload.type !== 'query' && payload.action !== 'wait');
      }
      if (payload.type === 'query' && payload.view === 'readiness' && envelope.ok && envelope.result?.audience?.kind !== (usedCommand ? 'user' : 'agent')) {
        throw uiError('protocol', 'READINESS_CHANNEL_MISMATCH', 'readiness.invalid');
      }
      return envelope;
    }
    function assertOK(envelope) {
      if (!envelope.ok) throw uiError('business', envelope.error?.code || 'OPERATION_REFUSED', envelope.error?.message || 'err.operationRefused', envelope.error?.details, false);
      if (!isObject(envelope.result)) throw uiError('protocol', 'INVALID_RESULT', 'err.resultObject');
      return envelope.result;
    }
    const ICON_PATHS = {
      back: 'M15 18l-6-6 6-6',
      chevron: 'M9 6l6 6-6 6',
      refresh: 'M20 11a8 8 0 1 0-2.4 5.7M20 4v7h-7',
      settings: 'M4 7h4M12 7h8M4 17h10M18 17h2M10 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4M16 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4',
      plus: 'M12 5v14M5 12h14',
      more: 'M5 12h.01M12 12h.01M19 12h.01',
      download: 'M12 3v12M7 10l5 5 5-5M5 21h14',
      preview: 'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12ZM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
      external: 'M14 4h6v6M20 4l-9 9M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5',
      close: 'M6 6l12 12M18 6 6 18',
      check: 'M4 12l5 5L20 6',
      down: 'm6 9 6 6 6-6',
      arrow: 'M5 12h14M13 6l6 6-6 6',
      search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3',
      split: 'M4 5h16v14H4zM12 5v14',
      zoomIn: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3M11 8v6M8 11h6',
      zoomOut: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3M8 11h6',
      fit: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
      expand: 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7',
      compress: 'M4 14h6v6M20 10h-6V4M14 10l7-7M10 14l-7 7',
      layers: 'M12 3 3 8l9 5 9-5-9-5ZM3 13l9 5 9-5M3 18l9 5 9-5',
      command: 'M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3Z',
      file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z M14 2v6h6',
      image: 'M3 5h18v14H3z M8.5 10.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z M21 15l-5-5L5 19',
      warning: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18.1A2 2 0 0 0 3.5 21h17a2 2 0 0 0 1.7-2.9L13.7 3.9a2 2 0 0 0-3.4 0Z',
    };
    function Glyph({ name, size = 16 }) {
      return h('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false, className: 'ks-icon' },
        h('path', { d: ICON_PATHS[name] || ICON_PATHS.arrow }));
    }
    function Button({ children, onClick, disabled = false, primary = false, danger = false, ghost = false, small = false, title, disabledReason, type = 'button', ...rest }) {
      const hint = disabled && disabledReason ? disabledReason : title;
      return h('button', { type, className: 'ks-button' + (primary ? ' primary' : '') + (danger ? ' danger' : '') + (ghost ? ' ghost' : '') + (small ? ' small' : ''), onClick, disabled, title: hint, 'aria-disabled': disabled || undefined, ...rest }, children);
    }
    function IconButton({ label, onClick, disabled = false, children, disabledReason, ...rest }) {
      const hint = disabled && disabledReason ? disabledReason : label;
      return h('button', { type: 'button', className: 'ks-iconbtn', onClick, disabled, 'aria-label': label, title: hint, 'aria-disabled': disabled || undefined, ...rest }, children);
    }
    function Status({ value, kind, t }) {
      if (value === undefined || value === null || value === '') return h('span', { className: 'ks-muted' }, t('notRecorded'));
      const good = ['accepted', 'completed', 'delivered', 'passed', 'approved', 'integrated'];
      const warning = ['waiting_confirmation', 'submitted', 'cancelling', 'unknown', 'deferred', 'not_run', 'stale', 'changes_requested'];
      const bad = ['failed', 'interrupted'];
      const tone = kind === 'attempt' && value === 'completed' ? 'idle' : good.includes(value) ? 'success' : warning.includes(value) ? 'warning' : bad.includes(value) ? 'error' : 'idle';
      const key = kind && own(MESSAGES, kind + 'Status.' + value) ? kind + 'Status.' + value : 'status.' + value;
      return h('span', { className: 'ks-badge ' + tone, title: String(value) }, h('span', { className: 'ks-dot' }), own(MESSAGES, key) ? t(key) : String(value));
    }
    function Empty({ t, children }) {
      return h('div', { className: 'ks-empty' },
        h('svg', { className: 'ks-empty-art', viewBox: '0 0 64 40', width: 52, height: 32, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, 'aria-hidden': true },
          h('rect', { x: 6, y: 6, width: 52, height: 28, rx: 6, strokeDasharray: '4 3' }),
          h('path', { d: 'M16 17h18M16 23h28' })),
        children || t('noRows'));
    }
    function SkeletonCard() {
      return h('div', { className: 'ks-skeleton' },
        h('div', { className: 'ks-skeleton-row' }, h('span', { className: 'ks-skeleton-bar is-title' }), h('span', { className: 'ks-skeleton-bar is-pill' })),
        h('span', { className: 'ks-skeleton-bar is-full' }),
        h('span', { className: 'ks-skeleton-bar is-short' }));
    }
    function Note({ children, tone = '', role }) { return h('div', { className: 'ks-note ' + tone, role }, children); }
    function referenceLabel(ref, req, t) {
      if (!ref) return '';
      const owner = ref.type === 'stage' || ref.type === 'task' ? ref.storyId ? arr(req?.stories).find(story => story.id === ref.storyId)?.title || ref.storyId : t('sharedStages') : '';
      const statusKey = own(MESSAGES, ref.type + 'Status.' + ref.status) ? ref.type + 'Status.' + ref.status : 'status.' + ref.status;
      const title = ref.type === 'stage' ? displayStageTitle(req, arr(req?.stages).find(stage => stage.id === ref.id) || ref, t) : ref.title;
      return [owner, title, ref.status ? own(MESSAGES, statusKey) ? t(statusKey) : ref.status : ''].filter(Boolean).join(' · ');
    }
    function referenceChoices(options, type, req, t) {
      if (!options || !type) return options;
      const refs = options.map(item => entityReference(req, type, item.value));
      const rows = options.map((item, index) => refs[index] ? { ...item, label: referenceLabel(refs[index], req, t) } : { ...item });
      const counts = values => { const result = new Map(); for (const value of values) result.set(value, (result.get(value) || 0) + 1); return result; };
      const baseCounts = counts(rows.map(item => item.label));
      const contextual = rows.map((item, index) => {
        const ref = refs[index];
        if (!ref || baseCounts.get(item.label) < 2) return item;
        const entity = versionsFor(req, type).find(row => row.id === item.value);
        const stage = type === 'task' ? arr(req?.stages).find(row => row.id === entity?.stageId) : null;
        const owner = type === 'stage' ? entity?.storyId ? arr(req?.stories).find(row => row.id === entity.storyId) : req : entity;
        const goal = typeof owner?.goal === 'string' ? Array.from(owner.goal.replace(/\s+/g, ' ').trim()).slice(0, 80).join('') : '';
        const context = [stage && displayStageTitle(req, stage, t), type === 'stage' && entity?.stageKey && t('candidate.stageKey', { key: entity.stageKey }), goal && t('candidate.goal', { goal })].filter(Boolean);
        return context.length ? { ...item, label: [item.label, ...context].join(' · ') } : item;
      });
      const contextCounts = counts(contextual.map(item => item.label));
      const shortened = contextual.map(item => contextCounts.get(item.label) > 1 ? { ...item, label: item.label + ' · ' + shortId(item.value) } : item);
      const shortCounts = counts(shortened.map(item => item.label));
      const result = shortened.map((item, index) => shortCounts.get(item.label) > 1 ? { ...item, label: contextual[index].label + ' · ' + item.value } : item);
      return new Set(result.map(item => item.label)).size === result.length ? result
        : result.map((item, index) => ({ ...item, label: (index + 1) + '. ' + item.label }));
    }
    function sessionLabel(id, sessionId, t) {
      return id && id === sessionId ? t('currentResponsible') + ' · ' + shortId(id) : shortId(id) || t('notRecorded');
    }
    function ErrorBox({ error, t, onClear, req, onNavigate }) {
      if (!error) return null;
      const title = { rpc: 'errorRpc', command: 'errorCommand', business: 'errorBusiness', protocol: 'errorProtocol', local: 'errorLocal' }[error.layer] || 'errorLocal';
      return h(Note, { tone: 'error', role: 'alert' },
        h('div', { className: 'ks-heading' }, h('strong', null, t(title) + ' · ' + (error.code || 'ERROR')), onClear && h(Button, { onClick: onClear }, t('close'))),
        h('p', null, localizedErrorText(error, t)),
        (localizedErrorText(error, t) !== String(error.message ?? '') || error.details !== undefined) && h('details', null, h('summary', null, t('errorDetails')),
          localizedErrorText(error, t) !== String(error.message ?? '') && h('pre', { className: 'ks-code' }, String(error.message ?? '')),
          error.details !== undefined && h('pre', { className: 'ks-code' }, pretty(error.details))),
        errorReferences(req, error.details).map(ref => h('div', { className: 'ks-recovery-target', key: ref.type + ref.id },
          h('span', null, referenceLabel(ref, req, t)), onNavigate && h(Button, { onClick: () => onNavigate(ref.type === 'stage' ? 'stages' : ref.type === 'story' ? 'stories' : 'tasks', ref.type === 'story' ? ref.id : ref.storyId || '') }, t('viewTarget')))));
    }
    function Values({ pairs, t }) {
      const filtered = pairs.filter(([, value]) => value !== undefined && value !== null && value !== '');
      return h('dl', { className: 'ks-keyvalues' }, filtered.flatMap(([key, value], index) => [h('dt', { key: 'k' + index }, t(key)), h('dd', { key: 'v' + index }, Array.isArray(value) && !value.length ? t('none') : text(value))]));
    }
    function Lines({ value, t }) {
      const lines = Array.isArray(value) ? value : value ? [value] : [];
      return lines.length ? h('ul', { className: 'ks-list' }, lines.map((line, index) => h('li', { key: index }, text(line)))) : h('span', { className: 'ks-muted' }, t('none'));
    }
    function Heading({ title, children, level = 2 }) { return h('div', { className: 'ks-heading' }, h('h' + level, null, title), children && h('div', { className: 'ks-toolbar' }, children)); }
    function Boundary({ entity, t }) {
      if (!entity) return null;
      return h(React.Fragment, null,
        h(Values, { t, pairs: [['field.goal', entity.goal], ['field.scope', entity.scope]] }),
        ['nonGoals', 'acceptance', 'qualityChecks'].map(key => h('div', { key }, h('h4', null, t('field.' + key)), h(Lines, { value: entity[key], t }))));
    }

    function createPreferences() {
      const empty = Object.freeze({ status: 'unavailable', value: undefined, writable: false });
      let snapshot = empty, form = null;
      const listeners = new Set();
      const publish = next => { snapshot = next; for (const listener of listeners) listener(); };
      return {
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
        getSnapshot: () => snapshot,
        getForm: () => form,
        connect(next) {
          form = next;
          publish(next.getSnapshot());
          const off = next.subscribe(() => publish(next.getSnapshot()));
          return () => { off(); if (form === next) { form = null; publish(empty); } };
        },
      };
    }
    function usePreferences(preferences) {
      return React.useSyncExternalStore(preferences.subscribe, preferences.getSnapshot, preferences.getSnapshot);
    }
    function appearanceOf(value) {
      return { defaultView: value?.defaultView === 'list' ? 'list' : 'board', density: value?.density === 'compact' ? 'compact' : 'comfortable' };
    }
    function archiveOf(value) {
      const days = Number.isSafeInteger(value?.retentionDays) ? value.retentionDays : 30;
      return { cleanup: value?.cleanup === true, retentionDays: Math.max(0, Math.min(3650, days)) };
    }
    function seatEntryOf(v) {
      const rawEffort = typeof v?.reasoningEffort === 'string' && v.reasoningEffort.trim()
        ? v.reasoningEffort.trim()
        : typeof v?.thinkingLevel === 'string' ? v.thinkingLevel.trim() : '';
      const th = rawEffort && rawEffort.length <= 64 && !/\s/.test(rawEffort) ? rawEffort : '';
      return {
        agentPreset: typeof v?.agentPreset === 'string' ? v.agentPreset.trim() : '',
        provider: typeof v?.provider === 'string' ? v.provider.trim() : '',
        model: typeof v?.model === 'string' ? v.model.trim() : '',
        thinkingLevel: th,
      };
    }
    const ROSTER_ROLES = ['domainAnalyst', 'architect', 'implementer', 'qaChallenger', 'releaseSteward'];
    const ROSTER_INHERIT_BASE = {
      domainAnalyst: 'reviewer',
      architect: 'reviewer',
      implementer: 'worker',
      qaChallenger: 'reviewer',
      releaseSteward: 'worker',
    };
    function seatsOf(value) {
      const roster = {};
      for (const role of ROSTER_ROLES) roster[role] = seatEntryOf(value?.roster?.[role]);
      return { worker: seatEntryOf(value?.worker), reviewer: seatEntryOf(value?.reviewer), roster };
    }
    function serializeSeatEntry(entry) {
      const out = {};
      if (entry?.agentPreset?.trim()) out.agentPreset = entry.agentPreset.trim();
      if (entry?.provider?.trim() && entry?.model?.trim()) out.provider = entry.provider.trim();
      if (entry?.model?.trim()) out.model = entry.model.trim();
      const th = typeof entry?.thinkingLevel === 'string' ? entry.thinkingLevel.trim() : '';
      if (th && th.length <= 64 && !/\s/.test(th)) out.thinkingLevel = th;
      return out;
    }
    function serializeSeats(seats) {
      const roster = {};
      for (const role of ROSTER_ROLES) roster[role] = serializeSeatEntry(seats?.roster?.[role]);
      return { worker: serializeSeatEntry(seats?.worker), reviewer: serializeSeatEntry(seats?.reviewer), roster };
    }
    function useHostCatalog(ctx) {
      const [catalog, setCatalog] = React.useState({ status: 'loading', providers: [], presets: [], defaultModel: null });
      const [reloadSeq, setReloadSeq] = React.useState(0);
      const refresh = React.useCallback(() => setReloadSeq(n => n + 1), []);
      React.useEffect(() => {
        const ac = new AbortController();
        setCatalog(prev => ({ ...prev, status: 'loading' }));
        void (async () => {
          let providers = [];
          let presets = [];
          let defaultModel = null;
          if (typeof fetch === 'function') {
            try {
              const res = await fetch('/api/keystone/action', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ payload: { type: 'host_catalog' } }),
                signal: ac.signal,
              });
              if (res.ok) {
                const body = await res.json();
                if (body?.ok && isObject(body.result)) {
                  if (Array.isArray(body.result.providers)) providers = body.result.providers;
                  if (Array.isArray(body.result.presets)) presets = body.result.presets;
                  if (isObject(body.result.defaultModel)) defaultModel = body.result.defaultModel;
                }
              }
            } catch { /* Fall back to remote RPC services if available. */ }
          }
          if (providers.length === 0) {
            try {
              const remoteModels = typeof ctx?.remote?.models?.catalog === 'function'
                ? await ctx.remote.models.catalog()
                : typeof ctx?.remote?.session?.modelCatalog === 'function'
                  ? await ctx.remote.session.modelCatalog({}, ac.signal)
                  : null;
              if (remoteModels?.ok && isObject(remoteModels.value)) {
                if (Array.isArray(remoteModels.value.groups)) providers = remoteModels.value.groups;
                if (!defaultModel && isObject(remoteModels.value.default)) defaultModel = remoteModels.value.default;
              }
            } catch { /* Optional remote fallback. */ }
          }
          if (presets.length === 0 && typeof ctx?.remote?.agentPresets?.list === 'function') {
            try {
              const remotePresets = await ctx.remote.agentPresets.list({}, ac.signal);
              if (remotePresets?.ok && Array.isArray(remotePresets.value?.presets)) {
                presets = remotePresets.value.presets.filter(item => item && !item.broken);
              }
            } catch { /* Optional remote fallback. */ }
          }
          if (!ac.signal.aborted) {
            setCatalog({ status: 'ready', providers, presets, defaultModel });
          }
        })();
        return () => ac.abort();
      }, [ctx, reloadSeq]);
      return { ...catalog, refresh };
    }
    function SettingsPage({ ctx, preferences, onClose, closeLabel }) {
      const t = useT(ctx);
      const snapshot = usePreferences(preferences);
      const catalog = useHostCatalog(ctx);
      const [draft, setDraft] = React.useState(() => ({ appearance: appearanceOf(snapshot.value?.appearance), archive: archiveOf(snapshot.value?.archive), seats: seatsOf(snapshot.value?.seats) }));
      const [baseRevision, setBaseRevision] = React.useState(snapshot.revision);
      const [dirty, setDirty] = React.useState(false);
      const [busy, setBusy] = React.useState(false);
      const [notice, setNotice] = React.useState(null);
      const [error, setError] = React.useState(null);
      const id = React.useId();
      React.useEffect(() => {
        if (!dirty) {
          setDraft({ appearance: appearanceOf(snapshot.value?.appearance), archive: archiveOf(snapshot.value?.archive), seats: seatsOf(snapshot.value?.seats) });
          setBaseRevision(snapshot.revision);
        }
      }, [snapshot.value, snapshot.revision, dirty]);
      const stale = dirty && baseRevision !== snapshot.revision;
      const reset = () => { setDirty(false); setNotice(null); setError(null); };
      const save = async () => {
        if (snapshot.status !== 'ready' || !snapshot.writable || !dirty || stale || busy) return;
        setBusy(true); setNotice(null); setError(null);
        try {
          const accepted = await preferences.getForm().mutate([
            { op: 'set', path: ['appearance'], value: { ...draft.appearance } },
            { op: 'set', path: ['archive'], value: { ...draft.archive } },
            { op: 'set', path: ['seats'], value: serializeSeats(draft.seats) },
          ], baseRevision);
          if (!accepted) { setError(uiError('business', 'CONFIG_NOT_SAVED', 'settings.failed')); return; }
          setDirty(false); setNotice('settings.saved');
        } catch (failure) {
          setError(uiError('rpc', 'CONFIG_NOT_SAVED', failure.message || 'settings.failed'));
        } finally {
          setBusy(false);
        }
      };
      const change = (group, key, value) => { setDraft(previous => ({ ...previous, [group]: { ...previous[group], [key]: value } })); setDirty(true); setNotice(null); };
      const disabled = busy || snapshot.status !== 'ready' || !snapshot.writable;
      const viewField = h('div', { className: 'ks-field' },
        h('label', { htmlFor: id + '-view' }, t('settings.defaultView')),
        h('select', { id: id + '-view', value: draft.appearance.defaultView, disabled, onChange: event => change('appearance', 'defaultView', event.target.value) },
          h('option', { value: 'board' }, t('view.board')),
          h('option', { value: 'list' }, t('view.list'))));
      const densityField = h('div', { className: 'ks-field' },
        h('label', { htmlFor: id + '-density' }, t('settings.density')),
        h('select', { id: id + '-density', value: draft.appearance.density, disabled, onChange: event => change('appearance', 'density', event.target.value) },
          h('option', { value: 'comfortable' }, t('density.comfortable')),
          h('option', { value: 'compact' }, t('density.compact'))));
      const cleanupField = h('div', { className: 'ks-field' },
        h('label', { className: 'ks-choice', htmlFor: id + '-cleanup' },
          h('input', { type: 'checkbox', id: id + '-cleanup', checked: draft.archive.cleanup, disabled,
            onChange: event => change('archive', 'cleanup', event.target.checked) }),
          h('span', null, t('archive.cleanup'))),
        h('p', { className: 'ks-help' }, t('archive.cleanupHelp')));
      const retentionField = h('div', { className: 'ks-field' },
        h('label', { htmlFor: id + '-retention' }, t('archive.retentionDays')),
        h('input', { id: id + '-retention', type: 'number', min: 0, max: 3650, step: 1, value: draft.archive.retentionDays, disabled,
          onChange: event => {
            const value = Number(event.target.value);
            change('archive', 'retentionDays', Number.isSafeInteger(value) ? Math.max(0, Math.min(3650, value)) : 0);
          } }));
      const appearanceNotes = [];
      if (snapshot.status === 'loading') appearanceNotes.push(h('p', { key: 'loading', className: 'ks-help', role: 'status' }, t('settings.loading')));
      if (snapshot.status === 'unavailable') appearanceNotes.push(h(Note, { key: 'unavailable', tone: 'warning' }, t('settings.unavailable')));
      if (snapshot.status === 'ready' && !snapshot.writable) appearanceNotes.push(h(Note, { key: 'readonly', tone: 'warning' }, t('settings.readOnly')));
      if (stale) appearanceNotes.push(h(Note, { key: 'stale', tone: 'warning' },
        h('p', null, t('settings.stale')),
        h(Button, { small: true, disabled: busy, onClick: reset }, t('settings.reload'))));
      const header = h('header', { className: 'ks-top' },
        h(IconButton, { label: closeLabel || t('close'), disabled: busy, onClick: () => { if (!dirty || window.confirm(t('discardDraft'))) onClose?.(); } }, h(Glyph, { name: 'back' })),
        h('h1', { className: 'ks-title' }, t('settings.title')),
        h('span', { className: 'ks-spacer' }),
        h('div', { className: 'ks-toolbar' },
          h(Button, { primary: true, disabled: disabled || !dirty || stale, onClick: save }, t(busy ? 'saving' : 'settings.save')),
          dirty && h(Button, { disabled: busy, onClick: reset }, t('cancel'))));
      const storageCard = h('section', { className: 'ks-settings-card' },
        h('h3', null, t('settings.storage')),
        h('code', null, snapshot.value?.storageRoot || t(snapshot.status === 'loading' ? 'loading' : 'notAvailable')),
        h('p', { className: 'ks-help' }, t('settings.storageHelp')));
      const appearanceCard = h('section', { className: 'ks-settings-card' },
        h('h3', null, t('settings.appearance')),
        h('div', { className: 'ks-settings-grid' }, viewField, densityField),
        ...appearanceNotes);
      const archiveCard = h('section', { className: 'ks-settings-card' },
        h('h3', null, t('settings.archive')),
        h('p', { className: 'ks-help' }, t('settings.archiveHelp')),
        h('div', { className: 'ks-settings-grid' }, cleanupField, retentionField));
      const patchSeat = (role, updates, isRoster = false) => {
        setDraft(prev => isRoster
          ? ({ ...prev, seats: { ...prev.seats, roster: { ...prev.seats.roster, [role]: { ...prev.seats.roster[role], ...updates } } } })
          : ({ ...prev, seats: { ...prev.seats, [role]: { ...prev.seats[role], ...updates } } }));
        setDirty(true); setNotice(null);
      };
      const nonEmptyProviders = arr(catalog.providers).filter(p => p && Array.isArray(p.models) && p.models.length > 0);
      const totalCatalogModels = nonEmptyProviders.reduce((sum, p) => sum + p.models.length, 0);
      const resolveSeatSelection = entry => {
        if (!entry?.model) return { selectValue: '', modelInfo: null, customLabel: null };
        if (entry.provider) {
          const prov = nonEmptyProviders.find(p => p.id === entry.provider);
          const mod = prov?.models.find(m => m.id === entry.model) || null;
          if (mod) return { selectValue: prov.id + '\n' + mod.id, modelInfo: mod, customLabel: null };
          return { selectValue: entry.provider + '\n' + entry.model, modelInfo: null, customLabel: entry.provider + ' / ' + entry.model };
        }
        const preferred = catalog.defaultModel?.provider
          ? [nonEmptyProviders.find(p => p.id === catalog.defaultModel.provider), ...nonEmptyProviders.filter(p => p.id !== catalog.defaultModel.provider)].filter(Boolean)
          : nonEmptyProviders;
        for (const prov of preferred) {
          const mod = prov.models.find(m => m.id === entry.model);
          if (mod) return { selectValue: prov.id + '\n' + mod.id, modelInfo: mod, customLabel: null };
        }
        return { selectValue: '\n' + entry.model, modelInfo: null, customLabel: entry.model };
      };
      const defaultInheritModelLabel = (() => {
        if (!catalog.defaultModel?.model) return t('settings.seatInherit');
        const prov = nonEmptyProviders.find(p => p.id === catalog.defaultModel.provider);
        const mod = prov?.models.find(m => m.id === catalog.defaultModel.model);
        const modName = mod ? (mod.name && mod.name !== mod.id ? mod.name : mod.id) : catalog.defaultModel.model;
        const provName = prov?.name || catalog.defaultModel.provider;
        return t('settings.seatInherit') + ' · ' + (provName ? provName + ' / ' + modName : modName);
      })();
      const isSeatCustom = entry => Boolean(entry?.agentPreset || entry?.model || entry?.thinkingLevel);
      const buildSeatControls = (role, isRoster) => {
        const entry = isRoster ? (draft.seats.roster?.[role] || seatEntryOf(null)) : draft.seats[role];
        const parentBase = isRoster ? ROSTER_INHERIT_BASE[role] : null;
        const parentSeat = parentBase ? draft.seats[parentBase] : null;
        const inheritPrefix = parentBase === 'reviewer' ? t('settings.inheritFromReviewer')
          : parentBase === 'worker' ? t('settings.inheritFromWorker') : t('settings.seatInherit');
        const inheritModelLabel = (() => {
          if (!isRoster) return defaultInheritModelLabel;
          if (parentSeat?.model) return inheritPrefix + ' · ' + parentSeat.model;
          return inheritPrefix;
        })();
        const resolved = resolveSeatSelection(entry);
        const presetKnown = !entry.agentPreset || arr(catalog.presets).some(p => p.id === entry.agentPreset);
        const modelEfforts = Array.isArray(resolved.modelInfo?.reasoning?.efforts) && resolved.modelInfo.reasoning.efforts.length > 0
          ? resolved.modelInfo.reasoning.efforts
          : ['off', 'low', 'medium', 'high', 'xhigh', 'max'].map(eid => ({ id: eid, name: eid }));
        const effortKnown = !entry.thinkingLevel || modelEfforts.some(e => e.id === entry.thinkingLevel);
        const defaultEffortId = resolved.modelInfo?.reasoning?.defaultEffort || '';
        const modelSelect = h('select', {
          id: id + '-' + role + '-model',
          'aria-label': t('settings.seatModel'),
          value: resolved.selectValue, disabled,
          onChange: ev => {
            const raw = ev.target.value;
            if (!raw) { patchSeat(role, { provider: '', model: '', thinkingLevel: '' }, isRoster); return; }
            const sep = raw.indexOf('\n');
            const nextProvider = sep >= 0 ? raw.slice(0, sep) : '';
            const nextModel = sep >= 0 ? raw.slice(sep + 1) : raw;
            const nextProvObj = nonEmptyProviders.find(p => p.id === nextProvider);
            const nextModObj = nextProvObj?.models.find(m => m.id === nextModel);
            const nextEfforts = Array.isArray(nextModObj?.reasoning?.efforts) ? nextModObj.reasoning.efforts : null;
            const keepEffort = !entry.thinkingLevel || !nextEfforts || nextEfforts.length === 0 || nextEfforts.some(e => e.id === entry.thinkingLevel);
            patchSeat(role, { provider: nextProvider, model: nextModel, ...(keepEffort ? {} : { thinkingLevel: '' }) }, isRoster);
          },
        },
          h('option', { value: '' }, inheritModelLabel),
          resolved.customLabel && h('option', { value: resolved.selectValue }, t('settings.seatSavedCustom', { value: resolved.customLabel })),
          nonEmptyProviders.map(prov => h('optgroup', { key: prov.id, label: prov.name || prov.id },
            prov.models.map(mod => {
              const isDef = catalog.defaultModel?.provider === prov.id && catalog.defaultModel?.model === mod.id;
              const label = (mod.name && mod.name !== mod.id ? mod.name + ' (' + mod.id + ')' : mod.id)
                + (isDef ? t('settings.seatDefaultSuffix') : '');
              return h('option', { key: prov.id + '\n' + mod.id, value: prov.id + '\n' + mod.id }, label);
            }))));
        const thinkingSelect = h('select', {
          id: id + '-' + role + '-thinking',
          'aria-label': t('settings.seatThinking'),
          value: entry.thinkingLevel, disabled,
          onChange: ev => patchSeat(role, { thinkingLevel: ev.target.value }, isRoster),
        },
          h('option', { value: '' }, defaultEffortId
            ? t('settings.seatThinkingModelDefault', { effort: defaultEffortId })
            : (isRoster ? (parentSeat?.thinkingLevel ? inheritPrefix + ' · ' + parentSeat.thinkingLevel : t('settings.followDefault')) : t('settings.followDefault'))),
          !effortKnown && h('option', { value: entry.thinkingLevel }, t('settings.seatSavedCustom', { value: entry.thinkingLevel })),
          modelEfforts.map(eff => h('option', { key: eff.id, value: eff.id }, eff.name && eff.name !== eff.id ? eff.name + ' (' + eff.id + ')' : eff.id)));
        const presetSelect = h('select', {
          id: id + '-' + role + '-preset',
          'aria-label': t('settings.seatPreset'),
          value: entry.agentPreset, disabled,
          onChange: ev => patchSeat(role, { agentPreset: ev.target.value }, isRoster),
        },
          h('option', { value: '' }, isRoster ? (parentSeat?.agentPreset ? inheritPrefix + ' · ' + parentSeat.agentPreset : t('settings.followDefault')) : t('settings.followDefault')),
          !presetKnown && h('option', { value: entry.agentPreset }, t('settings.seatSavedCustom', { value: entry.agentPreset })),
          arr(catalog.presets).map(preset => h('option', { key: preset.id, value: preset.id },
            (preset.name && preset.name !== preset.id ? preset.name + ' (' + preset.id + ')' : preset.id)
            + (preset.isDefault ? t('settings.seatDefaultSuffix') : ''))));
        return { entry, custom: isSeatCustom(entry), modelSelect, thinkingSelect, presetSelect };
      };
      const renderCoreSeatCard = (role, titleKey, descKey) => {
        const ctrl = buildSeatControls(role, false);
        return h('div', { key: role, className: 'ks-seat-card' },
          h('div', { className: 'ks-seat-head' },
            h('div', { className: 'ks-seat-title-wrap' },
              h('span', { className: 'ks-seat-title' }, t(titleKey)),
              h('span', { className: 'ks-seat-sub' }, t(descKey))),
            h('div', { className: 'ks-toolbar', style: { marginTop: 0 } },
              h('span', { className: 'ks-badge' + (ctrl.custom ? ' info' : '') }, t(ctrl.custom ? 'settings.seatCustomized' : 'settings.seatInherit')),
              ctrl.custom && h(Button, { small: true, ghost: true, disabled, onClick: () => patchSeat(role, { agentPreset: '', provider: '', model: '', thinkingLevel: '' }, false) }, t('settings.seatReset')))),
          h('div', { className: 'ks-seat-row-3' },
            h('div', { className: 'ks-field' }, h('label', { htmlFor: id + '-' + role + '-model' }, t('settings.seatModel')), ctrl.modelSelect),
            h('div', { className: 'ks-field' }, h('label', { htmlFor: id + '-' + role + '-thinking' }, t('settings.seatThinking')), ctrl.thinkingSelect),
            h('div', { className: 'ks-field' }, h('label', { htmlFor: id + '-' + role + '-preset' }, t('settings.seatPreset')), ctrl.presetSelect)));
      };
      const renderRosterRow = role => {
        const ctrl = buildSeatControls(role, true);
        return h('div', { key: role, className: 'ks-roster-row' },
          h('div', { className: 'ks-roster-role' },
            h('span', { className: 'ks-roster-role-name' }, t('settings.roster.' + role)),
            h('span', { className: 'ks-roster-role-meta' }, t('settings.rosterMeta.' + role))),
          ctrl.modelSelect,
          ctrl.thinkingSelect,
          ctrl.presetSelect);
      };
      const rosterCustomCount = ROSTER_ROLES.filter(role => isSeatCustom(draft.seats.roster?.[role])).length;
      const seatsCard = h('section', { className: 'ks-settings-card' },
        h('div', { className: 'ks-toolbar', style: { marginTop: 0 } },
          h('h3', { style: { margin: 0 } }, t('settings.seats')),
          h('span', { className: 'ks-spacer' }),
          h(Button, { small: true, ghost: true, disabled: busy || catalog.status === 'loading', onClick: catalog.refresh },
            h(Glyph, { name: 'refresh' }), t('settings.refreshCatalog'))),
        h('p', { className: 'ks-help' }, t('settings.seatsHelp')),
        h('p', { className: 'ks-help', role: 'status' }, catalog.status === 'loading'
          ? t('settings.catalogLoading')
          : totalCatalogModels > 0 || arr(catalog.presets).length > 0
            ? t('settings.catalogSummary', { providers: nonEmptyProviders.length, models: totalCatalogModels, presets: arr(catalog.presets).length })
            : t('settings.catalogEmpty')),
        h('div', { className: 'ks-seat-stack' },
          renderCoreSeatCard('worker', 'settings.workerSeat', 'settings.seatWorkerDesc'),
          renderCoreSeatCard('reviewer', 'settings.reviewerSeat', 'settings.seatReviewerDesc')),
        h('details', { className: 'ks-roster-details' },
          h('summary', null,
            h('span', null, t('settings.rosterToggle')),
            h('span', { className: 'ks-badge' + (rosterCustomCount > 0 ? ' info' : '') },
              rosterCustomCount > 0 ? t('settings.rosterCount', { count: rosterCustomCount }) : t('settings.rosterAllInherit'))),
          h('div', { className: 'ks-roster-table' },
            h('div', { className: 'ks-roster-head' },
              h('span', null, t('settings.rosterColRole')),
              h('span', null, t('settings.seatModel')),
              h('span', null, t('settings.seatThinking')),
              h('span', null, t('settings.seatPreset'))),
            ROSTER_ROLES.map(renderRosterRow))));
      return h('div', { className: 'ks-root' },
        (typeof document !== 'undefined' && document.head?.querySelector?.('style[data-ks-style="workbench"]')) ? null : h('style', null, CSS + WORKBENCH_CSS),
        h('div', { className: 'ks-shell ks-settings-page' },
          header,
          storageCard,
          appearanceCard,
          seatsCard,
          archiveCard,
          h(ErrorBox, { error, t }),
          notice && h(Note, { tone: 'success', role: 'status' }, t(notice))));
    }
    function LegacyImport({ ctx, sessionId, disabled, onImported, onWarning, t }) {
      const [legacy, setLegacy] = React.useState(null);
      const [busy, setBusy] = React.useState(false);
      const [error, setError] = React.useState(null);
      const [notice, setNotice] = React.useState(null);
      const [uncertain, setUncertain] = React.useState(false);
      const controller = React.useRef(null);
      React.useEffect(() => { setLegacy(null); setBusy(false); setError(null); setNotice(null); setUncertain(false); return () => controller.current?.abort(); }, [sessionId]);
      const request = async action => {
        if (!sessionId || busy || disabled || action === 'import' && !legacy?.fingerprint) return;
        const ac = new AbortController(); controller.current = ac;
        setBusy(true); setError(null); setNotice(null);
        const payload = action === 'import' ? { type: 'storage', action, expectedFingerprint: legacy.fingerprint } : { type: 'storage', action };
        try {
          const result = assertOK(await rpc(ctx, sessionId, payload, ac.signal));
          if (ac.signal.aborted) return;
          if (action === 'inspect') {
            if (!isObject(result.legacy) || typeof result.legacy.available !== 'boolean') throw uiError('protocol', 'INVALID_LEGACY_INSPECTION', 'import.invalid');
            setLegacy(result.legacy); setUncertain(false);
          } else {
            setNotice('import.done'); setUncertain(false); setLegacy(null);
            if (isObject(result.warning)) onWarning(result.warning);
            onImported();
          }
        } catch (failure) { if (!ac.signal.aborted) { setError(failure); if (action === 'import' && (failure.uncertain || failure.layer === 'protocol')) setUncertain(true); } }
        finally { if (!ac.signal.aborted) setBusy(false); }
      };
      return h('details', { className: 'ks-technical' }, h('summary', null, t('import.title')),
        h('p', { className: 'ks-help' }, t('import.help')), h('p', { className: 'ks-help' }, t('import.cutover')),
        h(ErrorBox, { error, t }), notice && h(Note, { tone: 'success', role: 'status' }, t(notice)),
        uncertain && h(Note, { tone: 'warning' }, t('import.uncertain')),
        legacy && (legacy.available ? h(React.Fragment, null,
          h(Values, { t, pairs: [['import.source', legacy.sourceDatabase], ['import.count', legacy.count], ['import.active', legacy.activeAttempts], ['import.conflicts', legacy.conflicts]] }),
          (legacy.activeAttempts > 0 || legacy.conflicts > 0) && h(Note, { tone: 'warning' }, t('import.blocked')),
          legacy.alreadyImported && h(Note, null, t('import.already')),
          h(Button, { primary: true, disabled: disabled || busy || !legacy.fingerprint || legacy.activeAttempts > 0 || legacy.conflicts > 0,
            onClick: () => { if (uncertain || window.confirm(t('import.confirm'))) void request('import'); } }, t(uncertain ? 'import.retry' : 'import.start')))
          : h('p', { className: 'ks-help' }, t('import.none'))),
        h(Button, { disabled: disabled || busy || !sessionId || uncertain, onClick: () => void request('inspect') }, t(busy ? 'loading' : 'import.inspect')));
    }

    /* KEYSTONE_READINESS_HELPERS_START */
    const PROJECTED_ACTIONS = new Set(['start_stage', 'reopen_stage', 'report_stage', 'advance_stage', 'acknowledge_task', 'submit_task', 'review_task', 'checkpoint_decide', 'queue_integration', 'record_integration', 'complete_story', 'deliver_requirement']);
    function readinessTarget(req, action, seed = {}) {
      if (action === 'deliver_requirement') return { type: 'requirement', id: req?.id };
      if (['checkpoint_decide', 'record_integration'].includes(action)) {
        const row = arr(req?.[action === 'checkpoint_decide' ? 'checkpoints' : 'integrations']).find(row => row.id === seed[action === 'checkpoint_decide' ? 'checkpointId' : 'integrationId']);
        return row ? { type: action === 'checkpoint_decide' ? 'stage' : 'story', id: row[action === 'checkpoint_decide' ? 'stageId' : 'storyId'] } : null;
      }
      const type = ['queue_integration', 'complete_story'].includes(action) ? 'story' : ['acknowledge_task', 'submit_task', 'review_task', 'dispatch', 'cancel', 'reconcile'].includes(action) ? 'task' : 'stage';
      const attempt = seed.attemptId && arr(req?.attempts).find(row => row.id === seed.attemptId);
      const id = seed[type + 'Id'] || (type === 'task' ? attempt?.taskId : null);
      return id ? { type, id } : null;
    }
    function readinessScope(target) {
      return target?.type === 'requirement' ? {} : target && ['story', 'stage', 'task'].includes(target.type) ? { [target.type + 'Id']: target.id } : null;
    }
    function readinessRows(req, scope) {
      const key = (type, row) => type + ':' + row.id;
      if (scope.taskId) return arr(req.tasks).filter(row => row.id === scope.taskId).map(row => key('task', row));
      if (scope.stageId) return [...arr(req.stages).filter(row => row.id === scope.stageId).map(row => key('stage', row)), ...arr(req.tasks).filter(row => row.stageId === scope.stageId).map(row => key('task', row))];
      if (scope.storyId) return [...arr(req.stories).filter(row => row.id === scope.storyId).map(row => key('story', row)), ...arr(req.stages).filter(row => row.storyId === scope.storyId).map(row => key('stage', row)), ...arr(req.tasks).filter(row => row.storyId === scope.storyId).map(row => key('task', row))];
      return [key('requirement', req), ...arr(req.stories).map(row => key('story', row)), ...arr(req.stages).filter(row => row.storyId == null).map(row => key('stage', row))];
    }
    function checkReadiness(envelope, req, sessionId, scope, offset, limit) {
      const data = assertOK(envelope);
      const fail = () => { throw uiError('protocol', 'INVALID_READINESS', 'readiness.invalid'); };
      if (data.view !== 'readiness' || data.schemaVersion !== 1) throw uiError('protocol', 'READINESS_UNAVAILABLE', 'readiness.unavailable');
      if (envelope.requirementId !== req.id || data.requirementId !== req.id || envelope.revision !== data.requirementRevision
        || !Number.isSafeInteger(data.requirementRevision) || data.requirementRevision < 1) fail();
      if (data.requirementRevision !== req.revision) throw uiError('protocol', 'READINESS_REVISION_CHANGED', 'readiness.stale');
      if (!isObject(data.audience) || data.audience.sessionId !== sessionId || !['agent', 'user'].includes(data.audience.kind)
        || typeof data.audience.isLeader !== 'boolean' || !(data.audience.boundTaskId === null || typeof data.audience.boundTaskId === 'string')
        || typeof data.generatedAt !== 'string' || !Number.isFinite(Date.parse(data.generatedAt))) fail();
      const expected = new Set(readinessRows(req, scope));
      if (!Array.isArray(data.items) || data.offset !== offset || data.limit !== limit || data.total !== expected.size
        || typeof data.hasMore !== 'boolean' || data.items.length > limit || offset + data.items.length > data.total
        || data.hasMore !== (offset + data.items.length < data.total)
        || data.nextOffset !== (data.hasMore ? offset + data.items.length : null)
        || (offset < data.total && !data.items.length)) fail();
      const seen = new Set();
      const reason = value => value === null || isObject(value) && typeof value.code === 'string' && typeof value.reasonKey === 'string'
        && isObject(value.params) && Array.isArray(value.refs) && value.refs.every(ref => isObject(ref) && typeof ref.type === 'string' && typeof ref.id === 'string');
      for (const item of data.items) {
        const key = item.targetType + ':' + item.targetId;
        if (!expected.has(key) || seen.has(key) || !isObject(item.facts) || !Array.isArray(item.actions)) fail();
        seen.add(key);
        const source = item.targetType === 'requirement' ? req : arr(req[{ story: 'stories', stage: 'stages', task: 'tasks' }[item.targetType]]).find(row => row.id === item.targetId);
        if (item.storyId !== (item.targetType === 'story' ? source.id : source.storyId ?? null) || item.status !== source.status
          || item.version !== (item.targetType === 'stage' ? source.contentVersion : source.version) || typeof item.needsReassessment !== 'boolean') fail();
        if (item.targetType === 'task' && (typeof item.facts.acceptedCurrent !== 'boolean' || !reason(item.facts.acceptanceReason))) fail();
        if (item.targetType === 'story' && (!Number.isSafeInteger(item.facts.totalNonCancelled) || !Number.isSafeInteger(item.facts.acceptedCurrent)
          || item.facts.acceptedCurrent < 0 || item.facts.acceptedCurrent > item.facts.totalNonCancelled)) fail();
        for (const action of item.actions) {
          if (!isObject(action) || !['mutate', 'run'].includes(action.type) || typeof action.action !== 'string'
            || action.targetType !== item.targetType || action.targetId !== item.targetId
            || !['blocked', 'needs_input', 'needs_host_check', 'eligible'].includes(action.business)
            || typeof action.actorAllowed !== 'boolean' || typeof action.userCommandAvailable !== 'boolean' || action.firstOnly !== true
            || !reason(action.businessReason) || !reason(action.authorityReason) || !isObject(action.seed)
            || !Array.isArray(action.requiredFields) || !action.requiredFields.every(key => typeof key === 'string')
            || !Array.isArray(action.hostChecks) || !action.hostChecks.every(key => typeof key === 'string')
            || !Object.entries(action.seed).every(([key, value]) => /Id$/.test(key) && typeof value === 'string')) fail();
        }
      }
      return data;
    }
    function readinessCurrent(identity, latest, generation, currentGeneration, signal) {
      return !signal.aborted && identity === latest && generation === currentGeneration;
    }
    async function readReadinessFacts(read, req, sessionId, visibleScope, signal, active = () => !signal.aborted, generation = 0) {
      const facts = new Map(), observations = [];
      const scopes = [{}, ...(visibleScope === '*' ? arr(req.stories).map(row => ({ storyId: row.id })) : visibleScope ? [{ storyId: visibleScope }] : []),
        ...(visibleScope === '*' || visibleScope === '' ? arr(req.stages).filter(row => row.storyId == null).map(row => ({ stageId: row.id })) : [])];
      let requests = 0;
      for (const scope of scopes) {
        const seen = new Set(); let offset = 0;
        do {
          if (!active()) throw uiError('rpc', 'CANCELLED', 'readiness.stale');
          if (++requests > 2048) throw uiError('protocol', 'READINESS_PAGE_LIMIT', 'readiness.invalid');
          const envelope = await read({ type: 'query', view: 'readiness', requirementId: req.id, ...scope, offset, limit: 100 }, signal);
          if (!active()) throw uiError('rpc', 'CANCELLED', 'readiness.stale');
          const data = checkReadiness(envelope, req, sessionId, scope, offset, 100);
          const observation = { generatedAt: data.generatedAt, audience: data.audience, sessionId, scope: { ...scope }, generation, requirementId: req.id, revision: data.requirementRevision };
          observations.push(observation);
          for (const item of data.items) {
            const key = item.targetType + ':' + item.targetId;
            if (seen.has(key)) throw uiError('protocol', 'READINESS_DUPLICATE', 'readiness.invalid');
            seen.add(key);
            // Root owns summaries/shared stages; Story owns its stages/tasks; shared-stage pages own only tasks.
            const owner = !scope.storyId && !scope.stageId || scope.storyId && ['stage', 'task'].includes(item.targetType) || scope.stageId && item.targetType === 'task';
            if (owner) { const { actions, ...fact } = item; facts.set(key, { ...fact, observation }); }
          }
          offset = data.nextOffset;
        } while (offset !== null);
        if (seen.size !== readinessRows(req, scope).length) throw uiError('protocol', 'READINESS_INCOMPLETE', 'readiness.invalid');
      }
      return { facts: [...facts.values()], observations };
    }
    function readinessChannel(action, audience) {
      if (action.actorAllowed === true) return audience.kind === 'user' ? 'user' : audience.kind === 'agent' ? 'agent' : null;
      return action.userCommandAvailable === true && ['checkpoint_decide', 'cancel'].includes(action.action) ? 'user' : null;
    }
    function readinessIntent(observation, action, data, requirement, sessionId) {
      return !!observation && observation.requirementId === requirement?.id && observation.requirementRevision === requirement.revision
        && observation.audience.sessionId === sessionId && observation.items.some(row => row.actions.includes(action))
        && action.business !== 'blocked' && !!readinessChannel(action, observation.audience)
        && Object.entries(action.seed).every(([key, value]) => data[key] === value);
    }
    function readinessCounts(state, req, scope) {
      if (!state || !state.facts?.length || state.facts.some(row => row.observation.revision !== req?.revision)) return null;
      const story = state.facts.find(row => row.targetType === 'story' && row.targetId === scope);
      if (story) return { accepted: story.facts.acceptedCurrent, total: story.facts.totalNonCancelled };
      const tasks = arr(req.tasks).filter(row => row.status !== 'cancelled' && (scope === '*' || (row.storyId || '') === scope));
      const rows = tasks.map(task => state.facts.find(row => row.targetType === 'task' && row.targetId === task.id));
      if (rows.some(row => typeof row?.facts.acceptedCurrent !== 'boolean')) return null;
      return { accepted: rows.filter(row => row.facts.acceptedCurrent).length, total: rows.length };
    }
    function resolveObjectLocation(ref, req) {
      if (!ref || typeof ref.type !== 'string' || typeof ref.id !== 'string' || !ref.id) return { missing: true, view: 'projectOverview', scope: '*' };
      const collections = { story: 'stories', stage: 'stages', task: 'tasks', artifact: 'artifacts', attempt: 'attempts', report: 'reports', issue: 'issues', criterion: 'criteria', verification: 'verifications', checkpoint: 'checkpoints', integration: 'integrations', workspace: 'workspaces', decision: 'decisions', relation: 'relations' };
      const row = ref.type === 'requirement' ? req?.id === ref.id ? req : null : arr(req?.[collections[ref.type]]).find(row => row.id === ref.id);
      if (!row) return { missing: true, view: 'projectOverview', scope: '*', ref, detail: ['artifact', 'attempt', 'report'].includes(ref.type) ? ref.type : null };
      const ownerType = ref.type === 'criterion' ? row.ownerType : ref.type === 'verification' ? row.targetType : null;
      const ownerId = ref.type === 'criterion' ? row.ownerId : row.targetId;
      const owner = ownerType && ['requirement', 'story', 'task', 'stage'].includes(ownerType) ? resolveObjectLocation({ type: ownerType, id: ownerId }, req) : null;
      const task = arr(req.tasks).find(task => task.id === row.taskId);
      const stage = arr(req.stages).find(stage => stage.id === row.stageId);
      const scope = ['requirement', 'decision', 'relation'].includes(ref.type) ? '*' : ref.type === 'story' ? row.id : row.storyId ?? task?.storyId ?? stage?.storyId ?? owner?.scope ?? '';
      const view = { requirement: 'projectOverview', story: 'stories', stage: 'stages', task: 'tasks', attempt: 'tasks', artifact: 'evidence', verification: 'evidence', report: 'reports', checkpoint: 'reports', issue: 'reports', criterion: 'traceability', integration: 'integration', workspace: 'integration', decision: 'reports', relation: 'dependencies' }[ref.type];
      return { view, scope, ref, taskId: ref.type === 'task' ? row.id : task?.id, row };
    }
    /* KEYSTONE_READINESS_HELPERS_END */
    const ReadinessContext = React.createContext(null);
    function useReadiness(ctx, sessionId, req, scope, refreshKey, projectRoot, onRevisionChange) {
      const identity = JSON.stringify([sessionId, req?.id, req?.revision, scope, refreshKey, projectRoot]);
      const latest = React.useRef(identity); latest.current = identity;
      const sequence = React.useRef(0), controller = React.useRef(null);
      const [state, setState] = React.useState({ identity, status: 'idle', facts: [], observation: null });
      const saved = React.useRef(state); saved.current = state;
      const load = React.useCallback(async target => {
        controller.current?.abort(); const ac = new AbortController(); controller.current = ac;
        const generation = ++sequence.current;
        const active = () => readinessCurrent(identity, latest.current, generation, sequence.current, ac.signal);
        const recordIdentity = JSON.stringify([sessionId, req?.id, scope, projectRoot]);
        const previous = saved.current.recordIdentity === recordIdentity ? saved.current : { facts: [] };
        const pending = { ...previous, identity, recordIdentity, status: 'loading', observation: null, target, error: null, generation };
        saved.current = pending; setState(pending);
        if (!req || !sessionId) { setState({ ...pending, status: 'idle' }); return; }
        try {
          const read = (payload, signal) => rpc(ctx, sessionId, payload, signal);
          let result;
          if (target) {
            const queryScope = readinessScope(target);
            if (!queryScope) throw uiError('protocol', 'INVALID_READINESS_TARGET', 'readiness.invalid');
            const observation = checkReadiness(await read({ type: 'query', view: 'readiness', requirementId: req.id, ...queryScope, offset: 0, limit: 1 }, ac.signal), req, sessionId, queryScope, 0, 1);
            if (observation.items[0]?.targetType !== target.type || observation.items[0]?.targetId !== target.id) throw uiError('protocol', 'READINESS_TARGET_MISSING', 'readiness.invalid');
            result = { facts: previous.facts, observation: { ...observation, scope: queryScope, generation, identity } };
          } else result = { ...await readReadinessFacts(read, req, sessionId, scope, ac.signal, active, generation), observation: null };
          if (active()) { saved.current = { ...pending, ...result, status: 'ready' }; setState(saved.current); return saved.current.observation; }
        } catch (error) {
          if (active()) {
            const status = ['READINESS_UNAVAILABLE', 'UNKNOWN_ACTION', 'INVALID_INPUT'].includes(error.code) ? 'unavailable' : error.code === 'READINESS_REVISION_CHANGED' ? 'stale' : 'error';
            saved.current = { ...pending, status, error }; setState(saved.current);
            if (error.code === 'READINESS_REVISION_CHANGED') void onRevisionChange?.();
          }
        }
      }, [ctx, identity, onRevisionChange]);
      React.useEffect(() => { void load(null); return () => { sequence.current++; controller.current?.abort(); }; }, [load]);
      const sameRecord = state.recordIdentity === JSON.stringify([sessionId, req?.id, scope, projectRoot]);
      const current = state.identity === identity ? state : { ...state, status: req ? 'stale' : 'idle', observation: null, facts: sameRecord ? state.facts : [] };
      return { ...current, observe: load, current: observation => saved.current.observation === observation && observation?.identity === latest.current && saved.current.status === 'ready' && observation.generation === sequence.current && !controller.current?.signal.aborted };
    }
    function ReadinessReason({ reason, req, onNavigate, t }) {
      if (!reason) return null;
      return h('div', { className: 'ks-help', tabIndex: 0 }, h('p', null, t(own(MESSAGES, reason.reasonKey) ? reason.reasonKey : 'readiness.reasonUnknown')),
        arr(reason.refs).map(ref => h(Button, { key: ref.type + ':' + ref.id, small: true, ghost: true, onClick: () => onNavigate(null, null, ref) }, ref.title || ref.id)),
        reason.truncated && h('p', null, t('readiness.refsTruncated', { total: reason.total })),
        h('details', null, h('summary', null, t('technicalDetails')), h('pre', { className: 'ks-code' }, pretty(reason))));
    }
    function ReadinessPanel({ target, compact = false, t }) {
      const context = React.useContext(ReadinessContext);
      if (!context || !target) return null;
      const { state, req, onNavigate } = context;
      const item = state.facts?.find(row => row.targetType === target.type && row.targetId === target.id);
      const observation = state.observation;
      const current = observation && context.current(observation) && observation.items[0]?.targetType === target.type && observation.items[0]?.targetId === target.id;
      const row = current ? observation.items[0] : item;
      const staleActionsNotice = !current && !compact && h('p', { className: 'ks-help', tabIndex: 0 }, t('readiness.actionsStale'));
      return h('div', { className: 'ks-readiness' },
        row?.observation && (!compact || row.observation.revision !== req.revision) && h('p', { className: 'ks-help' }, t('readiness.observed', { time: row.observation.generatedAt }), row.observation.revision !== req.revision && ' · ' + t('readiness.stale')),
        target.type === 'stage' && typeof row?.facts.reportCurrent === 'boolean' && (!compact || !row.facts.reportCurrent) && h('p', { className: 'ks-help' },
          t(row.facts.reportCurrent ? 'readiness.reportCurrent' : 'readiness.reportNotCurrent'), row.facts.requiresUserConfirmation && ' · ' + t('readiness.requiresConfirmation'),
          row.facts.reportId && h(Button, { small: true, ghost: true, onClick: () => onNavigate(null, null, { type: 'report', id: row.facts.reportId }) }, t('reports'))),
        target.type === 'task' && typeof row?.facts.acceptedCurrent === 'boolean' && h('p', { className: 'ks-help' }, t(row.facts.acceptedCurrent ? 'readiness.acceptedCurrent' : 'readiness.acceptanceNotCurrent')),
        row?.facts.acceptanceReason && h(ReadinessReason, { reason: row.facts.acceptanceReason, req, onNavigate, t }),
        current ? h('details', { className: 'ks-tech' }, h('summary', null, t('readiness.observed', { time: observation.generatedAt })),
          h('p', { className: 'ks-help' }, t('readiness.observationHint')),
          row.actions.map((action, index) => h('div', { className: 'ks-inline-editor', key: index },
            h('strong', null, t(action.type === 'run' ? { dispatch: 'run', cancel: 'stop', reconcile: 'reconcile' }[action.action] : 'action.' + action.action)),
            h('p', { className: 'ks-help' }, t('readiness.business.' + action.business), ' · ', t(action.actorAllowed ? 'readiness.actorAllowed' : 'readiness.actorDenied'),
              action.userCommandAvailable && ' · ' + t('readiness.userCommand')),
            h(ReadinessReason, { reason: action.businessReason, req, onNavigate, t }), h(ReadinessReason, { reason: action.authorityReason, req, onNavigate, t }),
            action.requiredFields.length > 0 && h('p', { className: 'ks-help' }, t('readiness.inputs') + ': ' + action.requiredFields.map(key => fieldLabel(key, t)).join(', ')),
            action.hostChecks.length > 0 && h('p', { className: 'ks-help' }, t('readiness.hostChecks') + ': ' + action.hostChecks.map(key => t(own(MESSAGES, 'readiness.host.' + key) ? 'readiness.host.' + key : 'readiness.hostUnknown')).join(', ')))),
          h('pre', { className: 'ks-code' }, pretty({ revision: observation.requirementRevision, audience: observation.audience, scope: observation.scope, generation: observation.generation })))
          : staleActionsNotice);
    }
    function ProjectedButton({ action, seed = {}, primary = false, small = false, t }) {
      const context = React.useContext(ReadinessContext);
      if (!context) return null;
      const target = readinessTarget(context.req, action, seed);
      const observation = context.state.observation;
      const current = observation && context.current(observation);
      const candidate = current && observation.items[0]?.actions.find(row => row.action === action && row.targetType === target?.type && row.targetId === target?.id && Object.entries(row.seed).every(([key, value]) => seed[key] === value));
      const isRun = ['dispatch', 'cancel', 'reconcile'].includes(action);
      const label = t(isRun ? { dispatch: 'run', cancel: 'stop', reconcile: 'reconcile' }[action] : 'action.' + action);
      const originalDisabled = context.busy || !actionPermitted(context.cap, action, seed, context.req, isRun ? 'run' : 'mutate')
        || action === 'dispatch' && context.cap?.nativeExecution !== true;
      const original = h(Button, { small, ghost: true, disabled: originalDisabled, onClick: () => {
        if (originalDisabled) return;
        if (isRun) { if (action !== 'cancel' || window.confirm(t('confirmStop'))) void context.run(action, seed); }
        else context.open(action, seed, target ? { locked: Object.keys(seed) } : {});
      } }, t(isRun ? 'readiness.originalAction' : 'readiness.originalForm') + ' · ' + label);
      if (!target) return original;
      if (!candidate) return h('span', { className: 'ks-inline-actions' }, h(Button, { small, disabled: context.busy, onClick: () => void context.state.observe(target) }, t('readiness.checkAction', { action: label })),
        ['unavailable', 'error'].includes(context.state.status) && original);
      const channel = readinessChannel(candidate, observation.audience);
      const disabled = context.busy || candidate.business === 'blocked' || !channel;
      const projection = { observation, action: candidate };
      return h('span', null, h(Button, { small, primary, disabled, onClick: () => {
        if (disabled || !context.current(observation)) return;
        if (candidate.type === 'run') {
          if (action !== 'cancel' || window.confirm(t('confirmStop'))) void context.run(candidate.action, candidate.seed, projection);
        } else {
          const binding = action === 'checkpoint_decide' ? arr(context.req.checkpoints).find(row => row.id === candidate.seed.checkpointId) : null;
          context.open(action, { ...candidate.seed, ...(binding ? { reportId: binding.reportId, reportVersion: binding.reportVersion } : {}) }, { locked: [...Object.keys(candidate.seed), ...(binding ? ['reportId', 'reportVersion'] : [])], projection });
        }
      } }, label), disabled && h('span', { className: 'ks-help', tabIndex: 0 }, t(candidate.business === 'blocked' ? 'readiness.business.blocked' : 'readiness.actorDenied')));
    }
    function actionPermitted(capabilities, action, data = {}, requirement = null, type = 'mutate') {
      if (action === 'set_archived') return data.archived === true ? capabilities?.canArchive === true
        : data.archived === false ? capabilities?.canUnarchive === true : false;
      if (action === 'checkpoint_decide') return capabilities?.canDecide === true && !requirement?.archive?.archivedAt
        && !['delivered', 'cancelled'].includes(requirement?.status);
      if (action === 'transfer_leader') return capabilities?.canTransfer === true;
      if (requirement?.archive?.archivedAt) return false;
      if (type === 'run' && ['cancel', 'reconcile'].includes(action)) return capabilities?.canMutate === true;
      if (requirement?.status === 'cancelled') return false;
      if (action === 'set_paused') return !['delivered', 'cancelled'].includes(requirement?.status)
        && (capabilities?.canPause === true || capabilities?.canMutate === true);
      if (action === 'cancel_requirement') return !['delivered', 'cancelled'].includes(requirement?.status)
        && (capabilities?.canCancel === true || capabilities?.canMutate === true);
      if (requirement?.status === 'delivered' && !['update_requirement', 'reopen_stage', 'record_verification', 'record_issue'].includes(action)) return false;
      return capabilities?.canMutate === true;
    }
    function useWorkbench(ctx, sessionId) {
      const [overview, setOverview] = React.useState({ requirements: [], total: 0, allTotal: 0, hasMore: false, nextOffset: 0, templates: [], loaded: false });
      const [selectedId, setSelectedId] = React.useState(null);
      const [requirement, setRequirement] = React.useState(null);
      const [metadata, setMetadata] = React.useState({ projectRoot: null, capabilities: null, projectCapabilities: null, archivePolicy: null });
      const [listFilters, setListFilters] = React.useState({ scope: 'workspace', workspaceRoot: null, archive: 'exclude', status: null });
      const [workspaceChoices, setWorkspaceChoices] = React.useState([]);
      const [listBusy, setListBusy] = React.useState(false);
      const [detailBusy, setDetailBusy] = React.useState(false);
      const [writeBusy, setWriteBusy] = React.useState(false);
      const [error, setError] = React.useState(null);
      const [pending, setPending] = React.useState(null);
      const [notice, setNotice] = React.useState(null);
      const [contextReceipt, setContextReceipt] = React.useState(null);
      const [waitError, setWaitError] = React.useState(null);
      const [watching, setWatching] = React.useState(false);
      const [watchKey, setWatchKey] = React.useState(0);
      const [readinessTick, setReadinessTick] = React.useState(0);
      const sessionRef = React.useRef(sessionId);
      sessionRef.current = sessionId;
      const selectedRef = React.useRef(null);
      const requirementRef = React.useRef(null);
      const metadataRef = React.useRef({ projectRoot: null, capabilities: null, projectCapabilities: null, archivePolicy: null });
      const filtersRef = React.useRef(listFilters);
      filtersRef.current = listFilters;
      const overviewRef = React.useRef(overview);
      const controllers = React.useRef(new Set());
      const epoch = React.useRef(0);
      const listSequence = React.useRef(0);
      const detailSequence = React.useRef(0);
      const writeSequence = React.useRef(0);
      const writeLock = React.useRef(false);
      const detailController = React.useRef(null);
      const listController = React.useRef(null);
      const controller = React.useCallback(() => {
        const value = new AbortController();
        controllers.current.add(value);
        return value;
      }, []);
      const release = React.useCallback(value => controllers.current.delete(value), []);
      const stamp = React.useCallback(() => ({ session: sessionId, epoch: epoch.current, projectRoot: metadataRef.current.projectRoot }), [sessionId]);
      const current = React.useCallback(value => sessionRef.current === value.session && epoch.current === value.epoch, []);
      const acceptMetadata = React.useCallback((envelope, source = null, requestedRoot = null) => {
        const previous = metadataRef.current;
        // HOME owns the context; selecting another project's execution root must not reset the shared directory.
        const { root, project, storage, switched, obsolete } = metadataLocation(previous, envelope, source, selectedRef.current, requestedRoot);
        if (obsolete) return null;
        if (switched) {
          selectedRef.current = null;
          requirementRef.current = null;
          detailSequence.current++;
          detailController.current?.abort();
          overviewRef.current = { requirements: [], total: 0, allTotal: 0, hasMore: false, nextOffset: 0, templates: [], loaded: false };
          setOverview(overviewRef.current);
          setSelectedId(null);
          setRequirement(null);
          setDetailBusy(false);
          setPending(null);
          setNotice('contextChanged');
        }
        const reported = isObject(envelope.capabilities) ? envelope.capabilities : null;
        // Overview authority is project-wide; it must never re-enable writes for an old leader's selected requirement.
        const savedRevision = envelope.revision ?? envelope.result?.requirement?.revision;
        const freshAuthority = !requirementRef.current || !Number.isFinite(savedRevision) || savedRevision >= requirementRef.current.revision;
        const forSelection = (!selectedRef.current || source === 'create' || source === selectedRef.current) && freshAuthority;
        const capabilities = reported && forSelection ? reported : switched ? null : previous.capabilities;
        const projectCapabilities = source === 'overview' && reported ? reported : switched ? null : previous.projectCapabilities;
        const archivePolicy = isObject(envelope.archivePolicy) ? envelope.archivePolicy : switched ? null : previous.archivePolicy;
        const next = { projectRoot: root, project, storage, capabilities, projectCapabilities, archivePolicy };
        metadataRef.current = next;
        setMetadata(next);
        return !switched;
      }, []);
      const acceptRequirement = React.useCallback(next => {
        if (!isObject(next) || next.id !== selectedRef.current) return false;
        const previous = requirementRef.current;
        if (previous?.id === next.id && Number(previous.revision) > Number(next.revision)) return false;
        requirementRef.current = next;
        setRequirement(next);
        return true;
      }, []);
      const choose = React.useCallback(id => {
        if (writeLock.current) return;
        selectedRef.current = id || null;
        requirementRef.current = null;
        detailSequence.current++;
        detailController.current?.abort();
        setSelectedId(id || null);
        setRequirement(null);
        setError(null);
        setNotice(null);
        setPending(null);
      }, []);
      const loadOverview = React.useCallback(async (append = false) => {
        if (!sessionId) return;
        const token = stamp();
        const sequence = ++listSequence.current;
        listController.current?.abort();
        const ac = controller();
        listController.current = ac;
        setListBusy(true);
        const offset = append ? overviewRef.current.nextOffset : 0;
        const filters = filtersRef.current;
        const payload = { type: 'query', view: 'overview', offset, limit: 50, scope: filters.scope, archive: filters.archive };
        if (filters.workspaceRoot) payload.workspaceRoot = filters.workspaceRoot;
        if (filters.status) payload.status = filters.status;
        try {
          const envelope = await rpc(ctx, sessionId, payload, ac.signal);
          if (!current(token) || ac.signal.aborted || sequence !== listSequence.current) return;
          const sameProject = acceptMetadata(envelope, 'overview', token.projectRoot);
          if (sameProject === null) return;
          const result = assertOK(envelope);
          if (!Array.isArray(result.requirements) || typeof result.hasMore !== 'boolean' || !Number.isFinite(result.total)) {
            throw uiError('protocol', 'INVALID_OVERVIEW', 'err.overviewPagination');
          }
          const previous = overviewRef.current;
          const rows = append && sameProject ? [...previous.requirements, ...result.requirements] : result.requirements;
          const unique = [...new Map(rows.map(row => [row.id, row])).values()];
          const next = { requirements: unique, total: result.total, allTotal: Number.isFinite(result.allTotal) ? result.allTotal : result.total,
            hasMore: result.hasMore, nextOffset: result.nextOffset, templates: arr(result.templates), loaded: true };
          overviewRef.current = next;
          setOverview(next);
        } catch (failure) {
          if (current(token) && !ac.signal.aborted && sequence === listSequence.current) setError(failure);
        } finally {
          release(ac);
          if (current(token) && sequence === listSequence.current) setListBusy(false);
        }
      }, [ctx, sessionId, stamp, current, controller, release, acceptMetadata]);
      const loadRequirement = React.useCallback(async (id = selectedRef.current) => {
        if (!sessionId || !id) return;
        const token = stamp();
        const sequence = ++detailSequence.current;
        detailController.current?.abort();
        const ac = controller();
        detailController.current = ac;
        setDetailBusy(true);
        try {
          const envelope = await rpc(ctx, sessionId, { type: 'query', view: 'requirement', requirementId: id }, ac.signal);
          if (!current(token) || ac.signal.aborted || sequence !== detailSequence.current || selectedRef.current !== id) return;
          const sameProject = acceptMetadata(envelope, id, token.projectRoot);
          if (sameProject === null) return;
          const result = assertOK(envelope);
          if (sameProject && (!isObject(result.requirement) || result.requirement.id !== id)) throw uiError('protocol', 'INVALID_REQUIREMENT', 'err.selectedRequirement');
          if (sameProject) acceptRequirement(result.requirement);
        } catch (failure) {
          if (current(token) && !ac.signal.aborted && sequence === detailSequence.current && selectedRef.current === id) setError(failure);
        } finally {
          release(ac);
          if (current(token) && sequence === detailSequence.current) setDetailBusy(false);
        }
      }, [ctx, sessionId, stamp, current, controller, release, acceptMetadata, acceptRequirement]);
      const refresh = React.useCallback(() => {
        setError(null);
        setWaitError(null);
        setWatchKey(value => value + 1);
        void loadOverview(false);
        if (selectedRef.current) void loadRequirement(selectedRef.current);
      }, [loadOverview, loadRequirement]);
      const loadWorkspaces = React.useCallback(async () => {
        if (!sessionId) return;
        const token = stamp();
        const ac = controller();
        try {
          const envelope = await rpc(ctx, sessionId, { type: 'query', view: 'workspaces' }, ac.signal);
          if (current(token) && !ac.signal.aborted) setWorkspaceChoices(arr(assertOK(envelope).workspaces));
        } catch { /* Workspace candidates are optional; current/all remain available. */ }
        finally { release(ac); }
      }, [ctx, sessionId, stamp, current, controller, release]);
      // Reset before starting requests: their stamps must belong to the new session epoch.
      React.useEffect(() => {
        epoch.current++;
        selectedRef.current = null;
        requirementRef.current = null;
        metadataRef.current = { projectRoot: null, capabilities: null, projectCapabilities: null, archivePolicy: null };
        overviewRef.current = { requirements: [], total: 0, allTotal: 0, hasMore: false, nextOffset: 0, templates: [], loaded: false };
        writeSequence.current++;
        writeLock.current = false;
        setSelectedId(null);
        setRequirement(null);
        setMetadata(metadataRef.current);
        setOverview(overviewRef.current);
        filtersRef.current = { scope: 'workspace', workspaceRoot: null, archive: 'exclude', status: null };
        setListFilters(filtersRef.current);
        setWorkspaceChoices([]);
        setListBusy(false);
        setWatching(false);
        setError(null);
        setPending(null);
        setNotice(null);
        setContextReceipt(null);
        setWriteBusy(false);
        setDetailBusy(false);
        setWaitError(null);
        return () => {
          epoch.current++;
          for (const ac of controllers.current) ac.abort();
          controllers.current.clear();
        };
      }, [sessionId, loadOverview]);
      React.useEffect(() => { void loadWorkspaces(); }, [loadWorkspaces]);
      React.useEffect(() => {
        if (sessionId) void loadOverview(false);
      }, [sessionId, listFilters.scope, listFilters.workspaceRoot, listFilters.archive, listFilters.status, loadOverview]);
      React.useEffect(() => {
        if (selectedId && selectedId === selectedRef.current) void loadRequirement(selectedId);
      }, [selectedId, loadRequirement]);
      React.useEffect(() => {
        if (!sessionId) return undefined;
        const focus = () => refresh();
        const visible = () => { if (document.visibilityState === 'visible') refresh(); };
        window.addEventListener('focus', focus);
        document.addEventListener('visibilitychange', visible);
        return () => { window.removeEventListener('focus', focus); document.removeEventListener('visibilitychange', visible); };
      }, [sessionId, refresh]);
      React.useEffect(() => {
        if (!sessionId || !requirement?.id || requirement.id !== selectedRef.current || metadata.capabilities?.projectOpen !== true) return undefined;
        const id = requirement.id;
        const afterRevision = requirement.revision;
        const token = stamp();
        const ac = controller();
        setWatching(true);
        setWaitError(null);
        async function observe() {
          while (!ac.signal.aborted && current(token) && selectedRef.current === id) {
            const started = Date.now();
            const envelope = await rpc(ctx, sessionId, { type: 'run', action: 'wait', requirementId: id,
              data: { afterRevision, timeoutMs: 30000 } }, ac.signal);
            if (ac.signal.aborted || !current(token) || selectedRef.current !== id) return;
            if (!acceptMetadata(envelope, id, token.projectRoot)) return;
            const result = assertOK(envelope);
            if (!isObject(result.requirement) || result.requirement.id !== id || typeof result.changed !== 'boolean') throw uiError('protocol', 'INVALID_WAIT', 'err.waitResult');
            // A completed wait may also be a same-revision runtime notification.
            setReadinessTick(value => value + 1);
            if (result.changed) {
              if (Number(result.requirement.revision) <= Number(afterRevision)) throw uiError('protocol', 'INVALID_WAIT', 'err.waitRevision');
              acceptRequirement(result.requirement);
              void loadOverview(false);
              return;
            }
            // A timeout is only an absence of a new saved fact. Never interpret it as completion.
            if (Date.now() - started < 1000) throw uiError('protocol', 'WAIT_RETURNED_EARLY', 'watchTooFast');
          }
        }
        void observe().catch(failure => { if (!ac.signal.aborted && current(token) && selectedRef.current === id) setWaitError(failure); })
          .finally(() => { release(ac); if (!ac.signal.aborted && current(token) && selectedRef.current === id) setWatching(false); });
        return () => { ac.abort(); release(ac); };
      }, [ctx, sessionId, requirement?.id, requirement?.revision, metadata.projectRoot, metadata.capabilities?.projectOpen,
        watchKey, stamp, current, controller, release, acceptMetadata, acceptRequirement, loadOverview]);

      const execute = React.useCallback(async (payload, options = {}, retrying = false) => {
        if (!sessionId || writeLock.current) return { ok: false };
        const cap = payload.action === 'create_requirement' ? metadataRef.current.projectCapabilities : metadataRef.current.capabilities;
        const allowed = retrying && options.projected || options.projection && options.current?.(options.projection.observation) && readinessIntent(options.projection.observation, options.projection.action, payload.data, requirementRef.current, sessionId)
          || !options.projection && !options.projected && actionPermitted(cap, payload.action, payload.data, payload.action === 'create_requirement' ? null : requirementRef.current, payload.type);
        if (!allowed) { setError(uiError('local', 'UNAVAILABLE', cap?.reason || 'readOnly')); return { ok: false }; }
        const token = stamp();
        const root = metadataRef.current.projectRoot;
        const sequence = ++writeSequence.current;
        const ac = controller();
        writeLock.current = true;
        setWriteBusy(true);
        setError(null);
        setNotice(null);
        try {
          const envelope = await rpc(ctx, sessionId, payload, ac.signal, options.channel);
          if (!current(token) || ac.signal.aborted) return { ok: false, obsolete: true };
          const sameProject = acceptMetadata(envelope, payload.action === 'create_requirement' ? 'create' : payload.requirementId, token.projectRoot);
          const result = assertOK(envelope);
          if (!isObject(result.requirement) || !result.requirement.id || !Number.isFinite(result.requirement.revision)) {
            throw uiError('protocol', 'INVALID_WRITE_RESULT', 'err.writeSnapshot', undefined, true);
          }
          if (sameProject !== true && root) {
            setContextReceipt({ projectRoot: envelope.projectRoot, requirementId: result.requirement.id, revision: result.requirement.revision });
            setPending(null); setNotice(null);
            void loadOverview(false);
            return { ok: false, contextChanged: true, envelope };
          }
          if (payload.action === 'create_requirement') {
            selectedRef.current = result.requirement.id;
            requirementRef.current = result.requirement;
            setSelectedId(result.requirement.id);
            setRequirement(result.requirement);
          } else if (sameProject && selectedRef.current === payload.requirementId) acceptRequirement(result.requirement);
          setPending(null);
          setNotice(payload.action === 'dispatch' ? 'dispatched' : payload.type === 'run' && payload.action === 'cancel' ? 'cancelRequested'
            : payload.type === 'run' && payload.action === 'reconcile' ? 'observationRequested' : 'saved');
          setWatchKey(value => value + 1);
          void loadOverview(false);
          return { ok: true, envelope };
        } catch (failure) {
          if (current(token) && !ac.signal.aborted) {
            setError(failure);
            setPending(failure.uncertain || failure.layer === 'protocol' ? { payload, sessionId, projectRoot: root, options: { channel: options.channel, projected: !!options.projection || options.projected === true } } : null);
            setWatchKey(value => value + 1);
          }
          return { ok: false, error: failure };
        } finally {
          release(ac);
          if (current(token) && sequence === writeSequence.current) { writeLock.current = false; setWriteBusy(false); }
        }
      }, [ctx, sessionId, stamp, current, controller, release, acceptMetadata, acceptRequirement, loadOverview]);
      const mutate = React.useCallback((action, data, expectedRevision, type = 'mutate', options = {}) => {
        const payload = { type, action, requestId: uuid(), data };
        if (action !== 'create_requirement') { payload.requirementId = selectedRef.current; payload.expectedRevision = expectedRevision ?? requirementRef.current?.revision; }
        return execute(payload, options);
      }, [execute]);
      const retry = React.useCallback(() => {
        if (pending && pending.sessionId === sessionId && pending.projectRoot === metadataRef.current.projectRoot) return execute(pending.payload, pending.options, true);
        return Promise.resolve({ ok: false });
      }, [pending, sessionId, execute]);
      return { overview, selectedId, requirement, ...metadata, listBusy, detailBusy, writeBusy, error, pending, notice, contextReceipt,
        watching, waitError, readinessKey: epoch.current + ':' + watchKey + ':' + readinessTick, choose, refresh, loadMore: () => loadOverview(true), mutate, retry,
        listFilters, setListFilters, workspaceChoices, clearError: () => setError(null) };
    }

    const LONG_FIELDS = new Set(['goal', 'scope', 'inputs', 'outputs', 'content', 'designSource', 'summary', 'evidence', 'detail', 'reason', 'results', 'nextSteps', 'resolution', 'decision', 'shared']);
    const ID_LISTS = new Set(['artifactIds', 'verificationIds', 'storyIds', 'taskIds', 'impactStoryIds', 'dependencies', 'checkpoints']);
    const FIELD_ORDER = ['title', 'goal', 'scope', 'nonGoals', 'acceptance', 'qualityChecks', 'policy', 'template', 'delivery', 'shared',
      'storyId', 'stageId', 'taskId', 'inputs', 'outputs', 'assignee', 'readOnly', 'dependencies', 'skills', 'unaffected', 'reason'];
    function fieldLabel(key, t) { return own(MESSAGES, 'field.' + key) ? t('field.' + key) : key; }
    function enumLabel(value, t) { return own(MESSAGES, 'policy.' + value) ? t('policy.' + value) : own(MESSAGES, 'enum.' + value) ? t('enum.' + value) : value; }
    function objectName(entity) { const label = entity.title || entity.check || entity.summary; return label ? label + ' · ' + entity.id : entity.id; }
    function deepCopy(value) { return value === undefined ? undefined : JSON.parse(JSON.stringify(value)); }
    function setPath(object, path, value) {
      if (!path.length) return value;
      const [key, ...rest] = path;
      const copy = Array.isArray(object) ? [...object] : { ...(object || {}) };
      if (!rest.length && value === undefined) delete copy[key];
      else copy[key] = setPath(copy[key], rest, value);
      return copy;
    }
    function initialData(schema, seed = {}) {
      const result = {};
      for (const [key, property] of Object.entries(schema.properties || {})) {
        if (own(seed, key) && seed[key] !== undefined) result[key] = deepCopy(seed[key]);
        else if (arr(schema.required).includes(key)) {
          if (property.type === 'object') result[key] = initialData(property);
          else if (property.type === 'array') result[key] = [];
          else if (property.type === 'boolean') result[key] = false;
          else result[key] = '';
        }
      }
      return result;
    }
    function taskProgress(req) {
      const counts = projectCounts(req);
      return { accepted: counts?.acceptedTasks, total: counts?.tasks };
    }
    function versionsFor(req, type) {
      if (type === 'requirement') return req ? [req] : [];
      return arr(req?.[{ story: 'stories', task: 'tasks', stage: 'stages', integration: 'integrations' }[type]]);
    }
    function contentVersion(entity, type) { return type === 'stage' ? entity?.contentVersion : entity?.version; }
    // Pure data helpers: explicit rebasing never changes a checkpoint's reviewed report binding.
    function checkpointBindingCurrent(snapshot, draft) {
      const checkpoint = arr(snapshot?.checkpoints).find(row => row.id === draft.checkpointId);
      const stage = arr(snapshot?.stages).find(row => row.id === checkpoint?.stageId);
      const report = arr(snapshot?.reports).find(row => row.id === draft.reportId);
      return !!checkpoint && !!stage && !!report && ['pending', 'deferred'].includes(checkpoint.decision)
        && stage.status === 'waiting_confirmation' && stage.reportId === draft.reportId
        && checkpoint.reportId === draft.reportId && checkpoint.reportVersion === draft.reportVersion
        && report.version === draft.reportVersion && report.stageId === stage.id
        && checkpoint.contentVersion === stage.contentVersion && report.contentVersion === stage.contentVersion
        && checkpoint.evidenceVersion === stage.evidenceVersion && report.evidenceVersion === stage.evidenceVersion
        && report.iteration === stage.iteration;
    }
    function rebaseActionDraft({ action, draft, snapshot, current }) {
      if (!isObject(draft) || !snapshot?.id || snapshot.id !== current?.id) return { ok: false, reason: 'contextChanged' };
      if (action === 'checkpoint_decide' && (!checkpointBindingCurrent(snapshot, draft) || !checkpointBindingCurrent(current, draft))) {
        return { ok: false, reason: 'checkpointReopenRequired' };
      }
      const next = deepCopy(draft);
      let targetVersionChange = null;
      let targetMissing = false;
      if (action === 'record_verification') {
        const previous = versionsFor(snapshot, draft.targetType).find(row => row.id === draft.targetId);
        const target = versionsFor(current, draft.targetType).find(row => row.id === draft.targetId);
        const version = contentVersion(target, draft.targetType);
        const editedVersion = own(draft, 'targetVersion') && draft.targetVersion !== contentVersion(previous, draft.targetType);
        targetMissing = !Number.isSafeInteger(version) || version < 1;
        if (targetMissing) { if (!editedVersion) delete next.targetVersion; }
        else if (editedVersion && draft.targetVersion !== version) return { ok: false, reason: 'rebaseTargetVersionConflict' };
        else {
          next.targetVersion = version;
          if (draft.targetVersion !== version) targetVersionChange = { before: draft.targetVersion, after: version };
        }
      }
      return { ok: true, draft: next, snapshot: deepCopy(current), targetVersionChange, targetMissing };
    }
    function choicesFor(key, draft, req, templates, t) {
      const rows = name => arr(req?.[name]).map(row => ({ value: row.id, label: objectName(row) }));
      if (['storyId', 'storyIds', 'impactStoryIds'].includes(key)) return rows('stories');
      if (key === 'stageId') return arr(req?.stages).filter(row => !draft.storyId || row.storyId === draft.storyId).map(row => ({ value: row.id, label: (arr(req?.stories).find(story => story.id === row.storyId)?.title || '—') + ' / ' + row.title + ' · ' + row.id }));
      if (['taskId', 'taskIds', 'dependencies'].includes(key)) return arr(req?.tasks).filter(row => key !== 'taskId' || !draft.stageId || row.stageId === draft.stageId).map(row => ({ value: row.id, label: objectName(row) }));
      if (key === 'designRenderOf') return arr(req?.artifacts).filter(row => row.kind === 'design' && !artifactRecordContext(req, row).history
        && (!draft.stageId || row.stageId === draft.stageId) && (!draft.taskId || row.taskId === draft.taskId)).map(row => ({ value: row.id, label: objectName(row) }));
      if (['artifactIds', 'supersedes'].includes(key)) {
        const task = arr(req?.tasks).find(row => row.id === draft.taskId);
        return arr(req?.artifacts).filter(row => {
          if (draft.stageId && row.stageId !== draft.stageId) return false;
          if (draft.taskId && row.taskId !== draft.taskId) return false;
          if (key === 'supersedes' && !draft.taskId && row.taskId) return false;
          if (artifactRecordContext(req, row).history) return false;
          if (task && row.taskVersion != null && row.taskVersion !== task.version) return false;
          if (task && row.attemptOrdinal != null && row.attemptOrdinal !== arr(task.attemptIds).length) return false;
          return true;
        }).map(row => ({ value: row.id, label: objectName(row) }));
      }
      if (key === 'verificationIds') return rows('verifications');
      if (key === 'attemptId') return arr(req?.attempts).filter(row => !draft.taskId || row.taskId === draft.taskId).map(row => ({ value: row.id, label: row.id + ' · ' + row.status }));
      if (key === 'integrationId') return rows('integrations');
      if (key === 'issueId') return rows('issues');
      if (key === 'targetId') return versionsFor(req, draft.targetType).map(row => ({ value: row.id, label: objectName(row) }));
      if (key === 'fromId' || key === 'toId') return draft.kind === 'task' ? rows('tasks') : draft.kind === 'story' ? rows('stories') : [];
      if (key === 'stageKey' || key === 'checkpoints') {
        const source = isObject(draft.template) ? [draft.template] : req?.template ? [req.template] : templates;
        return [...new Map(source.flatMap(template => arr(template.stages).map(stage => [stage.stageKey, { value: stage.stageKey, label: displayStageTitle({ template }, stage, t) }]))).values()];
      }
      return null;
    }
    function TextLines({ value, onChange, id, required, disabled, placeholder, t }) {
      const [raw, setRaw] = React.useState(arr(value).join('\n'));
      return h(React.Fragment, null,
        h('textarea', { id, value: raw, rows: 3, disabled, placeholder, 'aria-required': required || undefined,
          onChange: event => { const next = event.target.value; setRaw(next); onChange(next.split(/\r?\n/).map(line => line.trim()).filter(Boolean)); } }),
        h('span', { className: 'ks-help' }, t('linesHint')));
    }
    function SchemaField({ name, schema, value, path, required, draft, req, templates, action, locked, onChange, disabled, sessionId, t }) {
      const identity = React.useId();
      const label = path.length === 1 && ['create_requirement', 'add_task', 'add_story'].includes(action) && own(MESSAGES, 'question.' + name) ? t('question.' + name) : fieldLabel(name, t);
      const labelNode = h('label', { className: 'ks-label', htmlFor: identity }, label, required && h('span', { className: 'ks-required', 'aria-hidden': true }, ' *'));
      const readonly = path.length === 1 && locked.includes(name) || action === 'checkpoint_decide' && ['checkpointId', 'reportId', 'reportVersion'].includes(name)
        || action === 'record_verification' && name === 'targetVersion';
      const change = next => onChange(path, next);
      const type = referenceType(name, draft);
      const options = referenceChoices(choicesFor(name, draft, req, templates, t), type, req, t);
      if (readonly && action === 'checkpoint_decide' && ['checkpointId', 'reportId', 'reportVersion'].includes(name)) {
        return h('div', { className: 'ks-field' }, labelNode, h('input', { id: identity, readOnly: true, value: value ?? '' }));
      }
      if (readonly && schema.type === 'string' && type) {
        const ref = entityReference(req, type, value);
        return h('div', { className: 'ks-field' }, labelNode,
          h('input', { id: identity, readOnly: true, value: ref ? referenceLabel(ref, req, t) : name === 'storyId' && !value ? t('sharedStages') : value ?? '' }),
          value && h('details', { className: 'ks-technical' }, h('summary', null, t('technicalId')), h('code', null, value)));
      }
      if (schema.type === 'object') {
        return h('fieldset', { className: 'ks-fieldset ks-field wide', disabled }, h('legend', null, label),
          h(FormFields, { schema, value: value || {}, base: path, draft, req, templates, action, locked, onChange, disabled, sessionId, t }));
      }
      if (schema.type === 'boolean') {
        return h('div', { className: 'ks-field' }, h('label', { className: 'ks-choice', htmlFor: identity },
          h('input', { type: 'checkbox', id: identity, checked: value === true, disabled: disabled || readonly,
            onChange: event => change(event.target.checked) }), h('span', null, label)));
      }
      if (schema.type === 'array' && schema.items?.type === 'object') {
        const items = arr(value);
        return h('fieldset', { className: 'ks-fieldset ks-field wide', disabled }, h('legend', null, label),
          items.map((item, index) => h('div', { className: 'ks-inline-editor', key: index },
            h(FormFields, { schema: schema.items, value: item, base: [...path, index], draft, req, templates, action, locked, onChange, disabled, sessionId, t }),
            h(Button, { onClick: () => change(items.filter((_, row) => row !== index)), disabled }, t('removeRow')))),
          h(Button, { onClick: () => change([...items, initialData(schema.items)]), disabled }, t('addRow')));
      }
      if (schema.type === 'array' && (ID_LISTS.has(name) || schema.items?.enum)) {
        const chosen = arr(value);
        const candidates = options || arr(schema.items.enum).map(item => ({ value: item, label: enumLabel(item, t) }));
        const known = new Set(candidates.map(item => item.value));
        const all = [...candidates, ...chosen.filter(item => !known.has(item)).map(item => ({ value: item, label: item }))];
        return h('fieldset', { className: 'ks-fieldset ks-field wide', disabled }, h('legend', null, label, required ? ' *' : ''),
          name === 'checkpoints' && h('div', { className: 'ks-help' }, t('checkpointsHint')),
          h('div', { className: 'ks-choices' }, all.length ? all.map(item => h('label', { className: 'ks-choice', key: item.value },
            h('input', { type: 'checkbox', checked: chosen.includes(item.value), disabled,
              onChange: event => change(event.target.checked ? [...chosen, item.value] : chosen.filter(row => row !== item.value)) }), h('span', null, item.label))) : h('span', { className: 'ks-help' }, t('noRows'))));
      }
      if (schema.type === 'array' && schema.items?.type === 'string') {
        return h('div', { className: 'ks-field' + (['acceptance', 'qualityChecks'].includes(name) ? '' : ' wide') }, labelNode,
          own(MESSAGES, 'hint.' + name) && h('small', { className: 'ks-field-hint' }, t('hint.' + name)),
          h(TextLines, { value, onChange: change, id: identity, required, disabled, placeholder: own(MESSAGES, 'example.' + name) ? t('example.' + name) : undefined, t }));
      }
      if (schema.type === 'string' && schema.enum) {
        if (name === 'mode' || action === 'checkpoint_decide' && name === 'decision') {
          return h('fieldset', { className: 'ks-fieldset ks-field wide', disabled }, h('legend', null, label, required ? ' *' : ''),
            schema.enum.map(item => h('label', { className: 'ks-choice', key: item },
              h('input', { type: 'radio', name: identity, value: item, required, checked: value === item, disabled,
                onChange: () => change(item) }), h('span', { className: 'ks-choice-copy' }, enumLabel(item, t),
                name === 'mode' && h('small', null, t({ every_stage: 'everyStageHint', selected_stages: 'selectedStagesHint', autonomous: 'autonomousHint' }[item]))))));
        }
        return h('div', { className: 'ks-field' }, labelNode,
          h('select', { id: identity, required, value: value ?? '', disabled: disabled || readonly, onChange: event => change(event.target.value || undefined) },
            h('option', { value: '' }, t('choose')), schema.enum.map(item => h('option', { value: item, key: item }, enumLabel(item, t)))));
      }
      if (schema.type === 'string' && options) {
        const candidates = [...options];
        if (value && !candidates.some(option => option.value === value)) candidates.unshift({ value, label: value });
        return h('div', { className: 'ks-field' }, labelNode,
          readonly ? h('input', { id: identity, value: value ?? '', readOnly: true })
            : h('select', { id: identity, required, value: value ?? '', disabled, onChange: event => change(event.target.value || undefined) },
              h('option', { value: '' }, t('choose')), candidates.map(item => h('option', { value: item.value, key: item.value, title: item.value }, item.label))),
          type && value && h('details', { className: 'ks-technical' }, h('summary', null, t('technicalId')), h('code', null, value)));
      }
      if (schema.type === 'integer' || schema.type === 'number') {
        return h('div', { className: 'ks-field' }, labelNode,
          h('input', { id: identity, type: 'number', required, min: schema.minimum, max: schema.maximum, step: schema.type === 'integer' ? 1 : 'any',
            value: value ?? '', disabled, readOnly: readonly, onChange: event => change(event.target.value === '' ? undefined : Number(event.target.value)) }));
      }
      if (schema.type === 'string') {
        const multiline = LONG_FIELDS.has(name) && !readonly;
        const props = { id: identity, required: required && (schema.minLength || 0) > 0, minLength: schema.minLength, maxLength: schema.maxLength, value: value ?? '', disabled, readOnly: readonly,
          onChange: event => change(event.target.value) };
        const kindChoices = action === 'register_artifact' && name === 'kind' ? ['scope-brief', 'design', 'design-render', 'test-report', 'delivery-record', 'release-record', 'document', 'execution_result', 'review'] : null;
        return h('div', { className: 'ks-field' + (multiline && !['goal', 'scope', 'inputs', 'outputs'].includes(name) ? ' wide' : '') }, labelNode,
          own(MESSAGES, 'hint.' + name) && h('small', { className: 'ks-field-hint' }, t('hint.' + name)),
          multiline ? h('textarea', { ...props, rows: 3, placeholder: own(MESSAGES, 'example.' + name) ? t('example.' + name) : undefined })
            : h('input', { ...props, type: 'text', list: kindChoices ? identity + '-kinds' : undefined, placeholder: kindChoices ? t('example.artifactKind') : undefined }),
          kindChoices && h('datalist', { id: identity + '-kinds' }, kindChoices.map(item => h('option', { key: item, value: item }))),
          kindChoices && h('small', { className: 'ks-field-hint' }, t('hint.artifactKind')),
          name === 'assignee' && h('small', { className: 'ks-field-hint' }, sessionLabel(value, sessionId, t)),
          required && !(schema.minLength > 0) && h('span', { className: 'ks-help' }, t('allowEmpty')));
      }
      return h('div', { className: 'ks-field wide' }, labelNode, h('div', { className: 'ks-help' }, t('unknownContract')));
    }
    function FormFields({ schema, value, base = [], draft, req, templates, action, locked, onChange, disabled, sessionId, t, skip = [] }) {
      const entries = Object.entries(schema.properties || {}).filter(([key]) => !skip.includes(key));
      entries.sort(([a], [b]) => {
        const ai = FIELD_ORDER.indexOf(a), bi = FIELD_ORDER.indexOf(b);
        return (ai < 0 ? 100 : ai) - (bi < 0 ? 100 : bi);
      });
      const field = ([name, property]) => {
        if (name === 'checkpoints' && draft.policy?.mode !== 'selected_stages') return null;
        const required = arr(schema.required).includes(name) || name === 'reason' && value.result === 'not_applicable';
        return h(SchemaField, { key: name, name, schema: property, value: value[name], path: [...base, name], required,
          draft, req, templates, action, locked, onChange, disabled, sessionId, t });
      };
      if (base.length) return h('div', { className: 'ks-form-grid' }, entries.map(field));
      return h('div', { className: 'ks-form-groups' }, groupFields(entries).map(group => h('section', { className: 'ks-form-group', key: group.key },
        h('h3', null, t('group.' + group.key)), h('div', { className: 'ks-form-grid' }, group.entries.map(field)))));
    }
    function checkPresence(schema, value, path = '', required = false) {
      if (schema.oneOf) return null; // The Host remains the validator of the complete schema.
      if (schema.type === 'object') {
        for (const key of schema.required || []) {
          if (!own(value || {}, key)) return path ? path + '.' + key : key;
        }
        for (const [key, item] of Object.entries(value || {})) {
          const field = schema.properties?.[key];
          if (field) { const missing = checkPresence(field, item, path ? path + '.' + key : key, arr(schema.required).includes(key)); if (missing) return missing; }
        }
      } else if (schema.type === 'array') {
        if (!Array.isArray(value) || value.length < (schema.minItems || 0)) return path;
        for (let index = 0; index < value.length; index++) { const missing = checkPresence(schema.items, value[index], path + '[' + index + ']', true); if (missing) return missing; }
      } else if (schema.type === 'string') {
        if (schema.enum && (required || value !== undefined && value !== '') && !schema.enum.includes(value)) return path;
        if ((schema.minLength || 0) > 0 && (typeof value !== 'string' || !value.trim())) return path;
      }
      return null;
    }
    function formSeed(spec, schema, sessionId) {
      const seed = { ...spec.seed };
      if (spec.action === 'create_requirement') { seed.policy = { mode: '', checkpoints: [] }; seed.delivery = { kind: '', target: '' }; }
      if (spec.action === 'add_story' && !own(seed, 'required')) seed.required = true;
      if (spec.action === 'add_task') { seed.readOnly = false; seed.assignee = sessionId; }
      if (spec.action === 'review_task') {
        const task = arr(spec.snapshot?.tasks).find(item => item.id === seed.taskId);
        if (task) seed.checks = [...arr(task.acceptance), ...arr(task.qualityChecks)].map(criterion => ({ criterion, result: '', evidence: '' }));
      }
      return initialData(schema, seed);
    }
    function ActionForm({ ctx, sessionId, projectRoot, capabilities, requirement, spec, onClose, onSubmit, writeBusy, unresolved, onNavigate, readiness, t }) {
      const [contract, setContract] = React.useState(null);
      const [draft, setDraft] = React.useState(null);
      const [jsonText, setJsonText] = React.useState('');
      const [jsonMode, setJsonMode] = React.useState(spec.advanced === true);
      const [baseRevision, setBaseRevision] = React.useState(spec.revision);
      const [formSnapshot, setFormSnapshot] = React.useState(spec.snapshot);
      const [rebaseInfo, setRebaseInfo] = React.useState(null);
      const [formError, setFormError] = React.useState(null);
      const [resetKey, setResetKey] = React.useState(0);
      const [flowMode, setFlowMode] = React.useState('builtin');
      const [templateJson, setTemplateJson] = React.useState(pretty(arr(spec.templates)[0] || {}));
      const [initial, setInitial] = React.useState(null);
      const [projection, setProjection] = React.useState(spec.projection);
      const formRef = React.useRef(null);
      const rebaseOwner = React.useRef(null);
      const rebaseContext = [ctx, spec, sessionId, projectRoot, requirement, capabilities, writeBusy, unresolved];
      const latestContext = React.useRef(rebaseContext); latestContext.current = rebaseContext;
      const invalidateRebase = () => { rebaseOwner.current = null; };
      const close = () => { invalidateRebase(); onClose(); };
      React.useEffect(() => () => { rebaseOwner.current = null; }, rebaseContext);
      React.useEffect(() => {
        const ac = new AbortController();
        void rpc(ctx, spec.sessionId, { type: 'query', view: 'contract', action: spec.action }, ac.signal).then(envelope => {
          if (ac.signal.aborted) return;
          const result = assertOK(envelope);
          if (result.action !== spec.action || !isObject(result.schema) || result.schema.type !== 'object') throw uiError('protocol', 'INVALID_CONTRACT', 'err.contract');
          setContract(result);
          const next = formSeed(spec, result.schema, spec.sessionId);
          setInitial(next);
          setDraft(next);
          setJsonText(pretty(next));
        }).catch(failure => { if (!ac.signal.aborted) setFormError(failure); });
        return () => ac.abort();
      }, [ctx, spec]);
      const contextValid = spec.sessionId === sessionId && spec.projectRoot === projectRoot && (spec.action === 'create_requirement' || spec.requirementId === requirement?.id);
      let permissionData = draft || spec.seed;
      if (jsonMode) { try { permissionData = JSON.parse(jsonText); } catch { permissionData = {}; } }
      const permission = projection ? readiness?.current(projection.observation) && readinessIntent(projection.observation, projection.action, permissionData || {}, requirement, sessionId) : actionPermitted(capabilities, spec.action, permissionData || {}, requirement);
      React.useEffect(() => {
        if (!contract || !draft || !formRef.current) return;
        const form = formRef.current;
        if (form.contains(document.activeElement)) return;
        const field = form.querySelector('input:not(:disabled):not([type=hidden]), select:not(:disabled), textarea:not(:disabled)');
        (field || form).focus();
      }, [contract, draft]);
      const stale = spec.action !== 'create_requirement' && contextValid && baseRevision !== requirement?.revision;
      const disabled = writeBusy || unresolved || !contextValid || !permission;
      const update = (path, value) => {
        invalidateRebase();
        if (path.length === 1 && ['targetType', 'targetId'].includes(path[0])) setRebaseInfo(null);
        setDraft(previous => {
          let next = setPath(previous, path, value);
          if (path.length === 1 && path[0] === 'targetType') { delete next.targetId; delete next.targetVersion; }
          if (path.length === 1 && path[0] === 'targetId') {
            const target = versionsFor(formSnapshot, next.targetType).find(item => item.id === value);
            next.targetVersion = contentVersion(target, next.targetType);
          }
          if (path.length === 1 && path[0] === 'taskId' && spec.action === 'review_task') {
            const task = arr(formSnapshot?.tasks).find(item => item.id === value);
            next.checks = [...arr(task?.acceptance), ...arr(task?.qualityChecks)].map(criterion => ({ criterion, result: '', evidence: '' }));
            setResetKey(key => key + 1);
          }
          if (path.join('.') === 'policy.mode' && value !== 'selected_stages') next.policy.checkpoints = [];
          return next;
        });
      };
      const rebase = async () => {
        if (!contract || !draft || writeBusy || unresolved || !contextValid) return;
        const owner = {}; rebaseOwner.current = owner;
        const active = () => rebaseOwner.current === owner && rebaseContext.every((value, index) => value === latestContext.current[index]);
        setFormError(null);
        setRebaseInfo(null);
        try {
          let entered;
          try {
            entered = jsonMode ? JSON.parse(jsonText) : draft;
            if (!isObject(entered)) throw new Error(t('invalidObject'));
          } catch (failure) { setFormError(uiError('local', 'INVALID_JSON', t('invalidJson') + ': ' + failure.message)); return; }
          const result = rebaseActionDraft({ action: spec.action, draft: entered, snapshot: formSnapshot, current: requirement });
          if (!result.ok) { setFormError(uiError('local', 'REBASE_REFUSED', t(result.reason))); return; }
          let nextProjection = projection;
          if (projection) {
            const observation = await readiness.observe({ type: projection.action.targetType, id: projection.action.targetId });
            if (!active()) return;
            const action = observation?.items[0]?.actions.find(row => row.action === spec.action && Object.entries(row.seed).every(([key, value]) => result.draft[key] === value));
            if (!action || !readiness.current(observation)) { setFormError(uiError('local', 'READINESS_STALE', 'readiness.stale')); return; }
            nextProjection = { observation, action };
          }
          if (!active()) return;
          // Commit the draft, directory, observation and revision as one owned result.
          setProjection(nextProjection);
          setFormSnapshot(result.snapshot);
          setDraft(result.draft);
          if (jsonMode) setJsonText(pretty(result.draft));
          setBaseRevision(requirement.revision);
          setRebaseInfo({ revision: requirement.revision, targetVersionChange: result.targetVersionChange, targetMissing: result.targetMissing });
        } catch (failure) { if (active()) setFormError(failure); }
        finally { if (rebaseOwner.current === owner) rebaseOwner.current = null; }
      };
      const switchMode = () => {
        invalidateRebase();
        setFormError(null);
        if (jsonMode) {
          try {
            const next = JSON.parse(jsonText);
            if (!isObject(next)) throw new Error(t('invalidObject'));
            setDraft(next);
            if (own(next, 'template') && typeof next.template === 'object') { setFlowMode('custom'); setTemplateJson(pretty(next.template)); }
            setResetKey(value => value + 1);
            setJsonMode(false);
          } catch (failure) { setFormError(uiError('local', 'INVALID_JSON', t('invalidJson') + ': ' + failure.message)); }
        } else {
          const next = deepCopy(draft || {});
          if (spec.action === 'create_requirement' && flowMode === 'custom') {
            try { next.template = JSON.parse(templateJson); } catch (failure) { setFormError(uiError('local', 'INVALID_JSON', t('invalidJson') + ': ' + failure.message)); return; }
          }
          setJsonText(pretty(next)); setJsonMode(true);
        }
      };
      const submit = async event => {
        event.preventDefault();
        if (!contract || disabled || stale) return;
        invalidateRebase();
        setFormError(null);
        let data;
        try {
          data = jsonMode ? JSON.parse(jsonText) : deepCopy(draft);
          if (!isObject(data)) throw new Error(t('invalidObject'));
          if (!jsonMode && spec.action === 'create_requirement') {
            if (flowMode === 'custom') data.template = JSON.parse(templateJson);
            else delete data.template;
          }
          if (spec.action === 'create_requirement') {
            if (!['every_stage', 'selected_stages', 'autonomous'].includes(data.policy?.mode)) throw new Error(t('explicitPolicy'));
            if (data.policy.mode === 'selected_stages' && !arr(data.policy.checkpoints).length) throw new Error(t('explicitCheckpoints'));
          }
          const missing = checkPresence(contract.schema, data);
          if (missing) throw new Error(t('requiredField', { field: missing.split('.').map(segment => fieldLabel(segment.replace(/\[\d+\]/g, ''), t)).join(' / ') }));
        } catch (failure) { setFormError(uiError('local', 'INVALID_INPUT', failure.message)); return; }
        const outcome = await onSubmit(spec, data, baseRevision, projection);
        if (outcome && outcome.ok === false && outcome.error) setFormError(outcome.error);
      };
      return h('section', { className: 'ks-editor', 'aria-label': t('action.' + spec.action) },
        h(Heading, { title: t('action.' + spec.action) }, h(Button, { disabled: writeBusy, disabledReason: t('saving'), onClick: close }, t('close'))),
        spec.action === 'checkpoint_decide' && h(Note, { tone: 'warning' }, t('decisionBinding')),
        !contextValid && h(Note, { tone: 'warning' }, t('contextChanged')),
        !permission && h(Note, { tone: 'warning' }, h('p', null, t('browse.explanation')),
          capabilities?.reason && h('details', { className: 'ks-technical' }, h('summary', null, t('technicalDetails')), h('pre', { className: 'ks-code' }, capabilities.reason))),
        formSnapshot?.title && h('p', { className: 'ks-editor-context' }, formSnapshot.title),
        own(MESSAGES, 'formIntro.' + spec.action) && h('p', { className: 'ks-form-intro' }, t('formIntro.' + spec.action)),
        (stale || projection && !permission) && h(Note, { tone: 'warning' }, h('p', null, t(stale ? 'staleDraft' : 'readiness.actionsStale', { draft: baseRevision, current: requirement?.revision })),
          h(Button, { disabled: writeBusy || unresolved || !contract || !draft, disabledReason: writeBusy ? t('saving') : !contract || !draft ? t('disabledContext') : t('disabledRebase'), onClick: () => void rebase() }, t('rebase'))),
        rebaseInfo && h(Note, { tone: rebaseInfo.targetMissing ? 'warning' : '' },
          h('p', null, t(spec.action === 'checkpoint_decide' ? 'rebaseCheckpointUnchanged' : 'rebaseRefreshed', { revision: rebaseInfo.revision })),
          rebaseInfo.targetVersionChange && h('p', null, t('rebaseTargetVersionChanged', { before: rebaseInfo.targetVersionChange.before ?? t('notRecorded'), after: rebaseInfo.targetVersionChange.after })),
          rebaseInfo.targetMissing && h('p', null, t('rebaseTargetMissing'))),
        h(ErrorBox, { error: formError, t, onClear: () => setFormError(null), req: formSnapshot, onNavigate }),
        !contract || !draft ? h('p', { className: 'ks-muted', role: 'status' }, t(formError ? 'contractUnavailable' : 'contractLoading'))
          : h('form', { ref: formRef, onSubmit: submit, noValidate: true },
            jsonMode ? h('div', { className: 'ks-field wide' }, h('p', { className: 'ks-help' }, t('advancedHint')),
              h('label', { className: 'ks-label', htmlFor: 'ks-json-' + spec.id }, t('action') + ' · ' + spec.action),
              h('textarea', { id: 'ks-json-' + spec.id, className: 'ks-json', rows: 16, value: jsonText, disabled: writeBusy, onChange: event => { invalidateRebase(); setJsonText(event.target.value); } }))
              : h(React.Fragment, null,
                h(FormFields, { key: resetKey, schema: contract.schema, value: draft, draft, req: formSnapshot, templates: spec.templates,
                  action: spec.action, locked: spec.locked || [], onChange: update, disabled: writeBusy, sessionId, t, skip: [...(spec.action === 'create_requirement' ? ['template'] : []), 'visualBrief', 'tracks', 'annotations'] }),
                spec.action === 'checkpoint_decide' && arr(draft.annotations).length > 0 && h('div', { className: 'ks-inline-editor', style: { marginTop: 8 } },
                  h('p', { className: 'ks-help' }, t('visualBrief.queuedNotes', { count: arr(draft.annotations).length })),
                  h('div', { className: 'ks-chips' }, arr(draft.annotations).map((item, idx) =>
                    h('span', { key: idx, className: 'ks-badge' },
                      (item.targetLabel || item.targetId) + ': ' + item.comment,
                      h('button', {
                        type: 'button', className: 'ks-linkbtn', style: { marginLeft: 6 },
                        disabled: writeBusy, 'aria-label': t('removeRow'),
                        onClick: () => update(['annotations'], arr(draft.annotations).filter((_, i) => i !== idx)),
                      }, '×')))))),
            spec.action === 'create_requirement' && h('p', { className: 'ks-help' }, t('policyFrozen') + ' ' + t('deliveryHint')),
            h('details', { className: 'ks-form-advanced', open: jsonMode || spec.advanced }, h('summary', null, t('advancedTools')),
              h('div', { className: 'ks-toolbar' }, h(Button, { disabled: writeBusy, onClick: switchMode }, t(jsonMode ? 'friendlyMode' : 'jsonMode')),
                h(Button, { disabled: writeBusy, onClick: () => { invalidateRebase(); setDraft(deepCopy(initial)); setJsonText(pretty(initial)); setFormSnapshot(spec.snapshot); setProjection(spec.projection); setBaseRevision(spec.revision); setRebaseInfo(null); setFlowMode('builtin'); setResetKey(value => value + 1); setFormError(null); } }, t('resetDraft'))),
              spec.action !== 'create_requirement' && h('div', { className: 'ks-meta' }, t('capturedRevision') + ': ' + baseRevision),
              !jsonMode && spec.action === 'create_requirement' && h('div', { className: 'ks-field wide' },
                h('label', { className: 'ks-label', htmlFor: 'ks-flow-' + spec.id }, t('flow')),
                h('select', { id: 'ks-flow-' + spec.id, value: flowMode, disabled: writeBusy, onChange: event => { const mode = event.target.value; setFlowMode(mode); setDraft(previous => { const next = { ...previous }; if (mode === 'builtin') delete next.template; else { try { next.template = JSON.parse(templateJson); } catch { /* Submission shows the parse error. */ } } return next; }); } },
                  h('option', { value: 'builtin' }, t('builtinFlow')), h('option', { value: 'custom' }, t('customFlow'))),
                flowMode === 'custom' && h(React.Fragment, null, h('span', { className: 'ks-help' }, t('flowHint')),
                  h('label', { htmlFor: 'ks-template-' + spec.id }, t('templateDefinition')),
                  h('textarea', { id: 'ks-template-' + spec.id, className: 'ks-json', rows: 10, value: templateJson, disabled: writeBusy, onChange: event => { const value = event.target.value; setTemplateJson(value); try { const template = JSON.parse(value); if (isObject(template)) setDraft(previous => ({ ...previous, template })); } catch { /* Keep the last valid checkpoint catalog until corrected. */ } } })),
                flowMode === 'builtin' && h('details', null, h('summary', null, t('builtinFlow')), h('pre', { className: 'ks-code' }, pretty(spec.templates)))),
              h('details', null, h('summary', null, t('schema')), h('pre', { className: 'ks-code' }, pretty(contract.schema)))),
            h('div', { className: 'ks-form-actions' },
              (disabled || stale) && h('p', { className: 'ks-help ks-form-blocked', role: 'status' },
                t(writeBusy ? 'saving' : !permission ? 'readOnly' : unresolved ? 'disabledRebase' : !contextValid ? 'disabledContext' : 'disabledStale')),
              h(Button, { type: 'submit', primary: true, disabled: disabled || stale,
                disabledReason: writeBusy ? t('saving') : !permission ? t('readOnly') : unresolved ? t('disabledRebase') : !contextValid ? t('disabledContext') : stale ? t('disabledStale') : undefined },
                t(writeBusy ? 'saving' : 'action.' + spec.action)),
              h(Button, { disabled: writeBusy, onClick: close }, t('cancel')))));
    }

    function ArtifactLink({ uri }) {
      const value = String(uri || '');
      let safe = false;
      try { safe = ['http:', 'https:'].includes(new URL(value).protocol); } catch { /* Local paths remain text. */ }
      return safe ? h('a', { href: value, target: '_blank', rel: 'noopener noreferrer' }, value) : h('span', { className: 'ks-identity' }, value);
    }
    function ActionButton({ action, seed = {}, locked = [], open, disabled, advanced = false, primary = false, t }) {
      if (PROJECTED_ACTIONS.has(action)) return h(ProjectedButton, { action, seed, primary, t });
      return h(Button, { disabled, primary, onClick: () => open(action, seed, { locked, advanced }) }, t('action.' + action));
    }
    function StoryName({ req, storyId, t }) {
      return h('span', null, storyId ? arr(req.stories).find(story => story.id === storyId)?.title || storyId : t('sharedStages'));
    }
    function DependencyDetails({ story, req, t }) {
      const dependencies = arr(story.dependencies);
      return h('div', null, h('h4', null, t('adjacentDependencies')),
        dependencies.length ? h('ul', { className: 'ks-list' }, dependencies.map((dependency, index) => {
          const id = typeof dependency === 'string' ? dependency : dependency.storyId || dependency.toId;
          const adjacent = arr(req.stories).find(row => row.id === id);
          return h('li', { key: index }, adjacent ? h(React.Fragment, null,
            h('strong', null, adjacent.title), h('span', { className: 'ks-muted' }, ' · ' + adjacent.id),
            h(Values, { t, pairs: [['field.scope', adjacent.scope], ['field.nonGoals', adjacent.nonGoals], ['field.stageKey', dependency.stageKey]] })) : text(dependency));
        })) : h('span', { className: 'ks-muted' }, t('none')));
    }
    function StoriesView({ req, scope, open, disabled, onNavigate, t }) {
      const stories = arr(req.stories).filter(story => scope === '*' || story.id === scope);
      return h('section', { className: 'ks-panel', 'aria-label': t('stories') },
        h('div', { className: 'ks-panel-head' },
          h('p', { className: 'ks-help' }, t('storyHelp')),
          h('div', { className: 'ks-toolbar' },
            h(ActionButton, { action: 'add_story', open, disabled, t }),
            h(ActionButton, { action: 'add_dependency', open, disabled, t }))),
        !stories.length ? h(Empty, { t }) : h('div', null, stories.map(story => h('article', { className: 'ks-story-card', key: story.id, 'data-ks-object': 'story:' + story.id, tabIndex: -1 },
          h('div', { className: 'ks-story-head' },
            h('h3', null, story.title),
            h('div', { className: 'ks-toolbar' }, h('span', { className: 'ks-badge' }, t(story.required ? 'required' : 'optional')), h(Status, { value: story.status, kind: 'story', t }))),
          story.goal && h('p', { className: 'ks-card-goal' }, story.goal),
          h(ReadinessPanel, { target: { type: 'story', id: story.id }, t }),
          story.needsReassessment && h('p', { className: 'ks-warnline' }, t('needsReassessment')),
          h('div', { className: 'ks-toolbar' },
            h(Button, { small: true, onClick: () => onNavigate('tasks', story.id) }, t('viewStoryTasks')),
            h(Button, { small: true, onClick: () => onNavigate('stages', story.id) }, t('viewStoryStages')),
            h(ActionButton, { action: 'update_story', seed: { ...story, storyId: story.id }, locked: ['storyId'], open, disabled, t }),
            h(ActionButton, { action: 'bind_workspace', seed: { storyId: story.id }, locked: ['storyId'], open, disabled, t }),
            h(ActionButton, { action: 'complete_story', seed: { storyId: story.id }, locked: ['storyId'], open, disabled, t })),
          h('details', { className: 'ks-tech' }, h('summary', null, t('details')),
            h(Boundary, { entity: story, t }), h(DependencyDetails, { story, req, t }),
            h(Values, { t, pairs: [['field.id', story.id], ['version', story.version], ['field.workspaceId', story.workspaceId]] }))))));
    }
    function StageLinks({ req, stages, onNavigate, t }) {
      return h('div', { className: 'ks-stage-links' }, stages.map(stage => h('div', { className: 'ks-stage-link', key: stage.id },
        h('span', null, h('strong', null, displayStageTitle(req, stage, t)), h('span', { className: 'ks-help' }, ' · ', h(StoryName, { req, storyId: stage.storyId, t }))),
        h(Status, { kind: 'stage', value: stage.status, t }),
        h(Button, { small: true, onClick: () => onNavigate('stages', stage.storyId || '', { type: 'stage', id: stage.id }) }, t('viewStage')))));
    }
    function StagesView({ req, scope, open, disabled, onReports, onNavigate, t }) {
      const groups = storyGroups(req, scope);
      return h('section', { className: 'ks-panel', 'aria-label': t('stages') },
        h('div', { className: 'ks-panel-head' },
          h('div', null, h('h2', null, t('stages')), h('p', { className: 'ks-help' }, t('stageHostChecks')))),
        !groups.length ? h(Empty, { t }) : groups.map(group => h('section', { className: 'ks-block', key: group.key || 'shared' },
          h('div', { className: 'ks-block-head' }, h('h2', null, group.label || t('sharedStages')), h('span', { className: 'ks-meta' }, t('stageCount', { count: group.stages.length }))),
          group.stages.map(stage => {
            const projection = stagePrerequisites(req, stage);
            const state = stage.status === 'waiting_confirmation' ? 'confirm'
              : ['completed', 'skipped'].includes(stage.status) ? 'done' : stage.status === 'active' ? 'current' : 'pending';
            return h('article', { className: 'ks-story-card', key: stage.id, 'data-ks-object': 'stage:' + stage.id, tabIndex: -1, 'data-stage-state': state },
              h('div', { className: 'ks-story-head' },
                h('h3', null, displayStageTitle(req, stage, t)),
                h('div', { className: 'ks-toolbar' }, h('span', { className: 'ks-badge' }, t(stage.optional ? 'optional' : 'required')), h(Status, { value: stage.status, kind: 'stage', t }))),
              h('span', { className: 'ks-stage-state', 'data-state': state }, h('span', { className: 'ks-stage-dot', 'aria-hidden': 'true' }), t('stageState.' + state)),
              stage.needsReassessment && h('p', { className: 'ks-warnline' }, t('needsReassessment')),
              h(ReadinessPanel, { target: { type: 'stage', id: stage.id }, t }),
              projection.stages.length > 0 && h('div', { className: 'ks-prerequisites' }, h('span', { className: 'ks-help' }, t('stagePrerequisites')), h(StageLinks, { req, stages: projection.stages, onNavigate, t })),
              projection.unresolved.length > 0 && h('p', { className: 'ks-help' }, t('stageUnknown', { keys: projection.unresolved.join(', ') })),
              stage.completionBasis && h('p', { className: 'ks-help' }, t('completion.' + stage.completionBasis.kind)),
              h('div', { className: 'ks-stage-detail-actions' },
                stage.status === 'pending' && h(ActionButton, { primary: true, action: 'start_stage', seed: { stageId: stage.id }, locked: ['stageId'], open, disabled, t }),
                stage.status === 'active' && ['scope', 'design'].includes(stage.stageKey) && !arr(req.tasks).some(tk => tk.stageId === stage.id && tk.status !== 'cancelled' && tk.auditTrack) && h(ActionButton, { action: 'scaffold_audit', seed: { stageId: stage.id }, locked: ['stageId'], open, disabled, t }),
                stage.optional && ['pending', 'active'].includes(stage.status) && h(ActionButton, { action: 'skip_stage', seed: { stageId: stage.id }, locked: ['stageId'], open, disabled, t }),
                ['active', 'waiting_confirmation'].includes(stage.status) && h(React.Fragment, null,
                  h(ActionButton, { action: 'add_task', seed: { stageId: stage.id, ...(stage.storyId ? { storyId: stage.storyId } : {}) }, locked: ['stageId', 'storyId'], open, disabled, t }),
                  h(ActionButton, { action: 'record_verification', seed: { targetType: 'stage', targetId: stage.id, targetVersion: stage.contentVersion }, locked: ['targetType', 'targetId', 'targetVersion'], open, disabled, t }),
                  h(ActionButton, { action: 'report_stage', seed: { stageId: stage.id }, locked: ['stageId'], open, disabled, t }),
                  h(ActionButton, { action: 'advance_stage', seed: { stageId: stage.id }, locked: ['stageId'], open, disabled, t })),
                ['completed', 'skipped'].includes(stage.status) && h(ActionButton, { action: 'reopen_stage', seed: { stageId: stage.id }, locked: ['stageId'], open, disabled, t }),
                stage.status === 'waiting_confirmation' && h(Button, { small: true, primary: true, onClick: onReports }, t('pendingDecision'))),
              h('details', { className: 'ks-tech' }, h('summary', null, t('technicalDetails')), h(Values, { t, pairs: [['field.id', stage.id], ['field.title', stage.title], ['field.stageKey', stage.stageKey], ['contentVersion', stage.contentVersion], ['evidenceVersion', stage.evidenceVersion],
                ['field.dependsOn', stage.dependsOn], ['field.requiredArtifacts', stage.requiredArtifacts], ['field.requiresStoriesCompleted', t(stage.requiresStoriesCompleted ? 'yes' : 'no')], ['field.checks', stage.checks], ['field.reportId', stage.reportId], ['field.completionBasis', stage.completionBasis]] })));
          }))));
    }
    function stopReasonLabel(value, t) {
      const known = { completed: 'stopReason.completed', failed: 'stopReason.failed', error: 'stopReason.error',
        interrupted: 'stopReason.interrupted', cancelled: 'stopReason.cancelled', aborted: 'stopReason.aborted',
        'max-tokens': 'stopReason.maxTokens', refusal: 'stopReason.refusal', unknown: 'stopReason.unknown' };
      return known[value] ? t(known[value]) : value || t('notRecorded');
    }
    function attemptFailureText(attempt, t) {
      const diagnostic = typeof attempt.diagnostic === 'string' ? attempt.diagnostic : attempt.diagnostic ? pretty(attempt.diagnostic) : '';
      const output = typeof attempt.output === 'string' ? attempt.output : attempt.output ? pretty(attempt.output) : '';
      const clip = value => value.length > 300 ? value.slice(0, 300) + '…' : value;
      if (diagnostic) return clip(diagnostic);
      return clip(output.split(/\r?\n/).filter(Boolean).slice(0, 4).join(' · ')) || t('attempt.noReason');
    }
    function Attempts({ req, task, t }) {
      const attempts = arr(req.attempts).filter(attempt => attempt.taskId === task.id);
      if (!attempts.length) return null;
      return h('div', null, h('h4', null, t('attempts')), attempts.map(attempt => h('div', { className: 'ks-inline-editor', key: attempt.id, 'data-ks-object': 'attempt:' + attempt.id, tabIndex: -1 },
        h('div', { className: 'ks-heading' }, h('span', { className: 'ks-identity' }, attempt.id + (attempt.ordinal ? ' · ' + attempt.ordinal : '')), h(Status, { value: attempt.status, kind: 'attempt', t })),
        ['failed', 'interrupted'].includes(attempt.status) && h(Note, { tone: 'warning' },
          h('p', null, h('strong', null, t('attempt.failureReason')), ' · ', attemptFailureText(attempt, t)),
          h('p', { className: 'ks-help' }, t('attempt.recovery'))),
        h(Values, { t, pairs: [['field.childSessionId', attempt.childSessionId], ['field.parentSessionId', attempt.parentSessionId], ['field.cwd', attempt.cwd],
          ['field.inputVersion', attempt.inputVersion], ['field.provider', attempt.provider], ['field.startedAt', attempt.startedAt && when(attempt.startedAt)], ['field.endedAt', attempt.endedAt && when(attempt.endedAt)], ['field.stopReason', stopReasonLabel(attempt.stopReason, t)]] }),
        ['unknown', 'cancelling'].includes(attempt.status) && h(Note, { tone: 'warning' }, t('ownershipHeld')),
        h('div', { className: 'ks-toolbar' },
          activeAttempt(attempt) && h(ProjectedButton, { action: 'cancel', seed: { attemptId: attempt.id }, t }),
          !terminal(attempt.status) && h(ProjectedButton, { action: 'reconcile', seed: { attemptId: attempt.id }, t })),
        h('details', null, h('summary', null, t('fullOutput')),
          h(Values, { t, pairs: [['field.baseline', attempt.baseline], ['field.summary', attempt.summary], ['field.output', attempt.output], ['field.diagnostic', attempt.diagnostic], ['field.outputMeta', attempt.outputMeta]] }),
          attempt.outputUri && h(ArtifactLink, { uri: attempt.outputUri }),
          attempt.outputMeta?.truncated && h(Note, { tone: 'warning' }, t('outputTruncated'))
        )
      )));
    }
    function TaskCard({ req, task, sessionId, view, onNavigate, expanded, onDetails, detailId, buttonRef, t }) {
      const attempts = arr(req.attempts).filter(attempt => attempt.taskId === task.id);
      const held = attempts.filter(activeAttempt);
      const latest = attempts.find(attempt => attempt.id === arr(task.attemptIds).at(-1)) || attempts.at(-1);
      const stage = arr(req.stages).find(item => item.id === task.stageId);
      const main = h(Button, { primary: true, small: true, onClick: () => onDetails(task.id) }, t('readiness.openTask'));
      return h('article', { className: 'ks-task-card' + (view === 'list' ? ' ks-task-row' : ''), 'data-task-status': task.status, 'data-compact-summary': canCompactTaskSummary(req, task) ? 'true' : undefined },
        h('h3', null, h('button', { type: 'button', className: 'ks-card-title', 'aria-expanded': expanded, 'aria-controls': detailId, ref: buttonRef, onClick: () => onDetails(expanded ? null : task.id) }, task.title)),
        h('div', { className: 'ks-toolbar' }, h(Status, { kind: 'task', value: task.status, t }), latest && h(Status, { kind: 'attempt', value: latest.status, t })),
        h(ReadinessPanel, { target: { type: 'task', id: task.id }, t }),
        h('div', { className: 'ks-meta' }, h(StoryName, { req, storyId: task.storyId, t }), stage && h('span', null, displayStageTitle(req, stage, t)),
          h('span', null, task.assignee ? t(task.assignee === sessionId ? 'currentResponsible' : 'taskResponsible') : t('notAssigned'))),
        (task.summary || task.goal || task.outputs) && h('p', { className: 'ks-card-summary' }, text(task.summary || task.goal || task.outputs)),
        h('div', { className: 'ks-toolbar ks-task-main-actions' }, main,
          held.length > 0 && h(ProjectedButton, { action: 'cancel', seed: { attemptId: held[0].id }, small: true, t }),
          h(Button, { small: true, onClick: () => onDetails(expanded ? null : task.id), 'aria-expanded': expanded, 'aria-controls': detailId }, t('details')),
          stage && h(Button, { small: true, ghost: true, onClick: () => onNavigate('stages', stage.storyId || '', { type: 'stage', id: stage.id }) }, t('viewStage'))));
    }
    function TaskDetails({ req, task, open, disabled, sessionId, onClose, onNavigate, t }) {
      const held = arr(req.attempts).filter(attempt => attempt.taskId === task.id && activeAttempt(attempt));
      const stage = arr(req.stages).find(row => row.id === task.stageId);
      const hasResults = arr(req.artifacts).some(row => row.taskId === task.id);
      const seed = { taskId: task.id };
      return h('article', { className: 'ks-task-detail', 'data-ks-object': 'task:' + task.id, tabIndex: -1 },
        h('div', { className: 'ks-heading' }, h('h2', null, task.title), h('div', { className: 'ks-toolbar' }, h(Status, { kind: 'task', value: task.status, t }), h(IconButton, { label: t('closeDetails'), onClick: onClose }, h(Glyph, { name: 'close' })))),
        h(ReadinessPanel, { target: { type: 'task', id: task.id }, t }),
        h('div', { className: 'ks-toolbar' }, ['dispatch', 'acknowledge_task', 'submit_task', 'review_task'].map(action => h(ProjectedButton, { key: action, action, seed: { taskId: task.id }, t }))),
        held.length > 0 && h('div', { className: 'ks-meta' }, h('strong', null, t('overview.heldExecution')), held.map(attempt => h(Status, { key: attempt.id, kind: 'attempt', value: attempt.status, t }))),
        task.summary && h('p', { className: 'ks-task-result' }, task.summary),
        h('div', { className: 'ks-toolbar', style: { marginBottom: 8 } },
          !held.length && task.status !== 'cancelled' && h(ActionButton, { action: 'update_task', seed: { ...task, taskId: task.id }, locked: ['taskId'], open, disabled, t }),
          !held.length && ['planned', 'submitted'].includes(task.status) && h(ActionButton, { action: 'cancel_task', seed, locked: ['taskId'], open, disabled, t })),
        h('div', { className: 'ks-block' }, h('h3', { className: 'ks-panel-head' }, t('taskBoundary')), h(Boundary, { entity: task, t }),
          h(Values, { t, pairs: [['field.inputs', task.inputs], ['field.outputs', task.outputs], ['field.assignee', t(task.assignee === sessionId && task.assignee ? 'currentResponsible' : task.assignee ? 'taskResponsible' : 'notAssigned')], ['field.readOnly', t(task.readOnly ? 'yes' : 'no')],
            ['field.dependencies', arr(task.dependencies).map(id => arr(req.tasks).find(other => other.id === id)?.title || id)]] })),
        (stage || hasResults) && h('div', { className: 'ks-toolbar', style: { margin: '6px 0' } },
          stage && h(Button, { small: true, ghost: true, onClick: () => onNavigate('stages', stage.storyId || '', { type: 'stage', id: stage.id }) }, t('viewStoryStages')),
          hasResults && h(Button, { small: true, ghost: true, onClick: () => onNavigate('evidence', task.storyId || '') }, t('viewTaskResults'))),
        task.review && h('section', { className: 'ks-review-facts' }, h('h3', null, t('viewAcceptance')), h(Status, { value: task.review.decision, t }),
          typeof task.review.summary === 'string' && h('p', { className: 'ks-report-summary' }, task.review.summary)),
        h(Attempts, { req, task, t }),
        h('details', { className: 'ks-tech' }, h('summary', null, t('technicalDetails')),
          h(Values, { t, pairs: [['field.id', task.id], ['version', task.version], ['field.assignee', task.assignee], ['field.skills', task.skills]] }),
          task.review && h('pre', { className: 'ks-code' }, pretty(task.review))));
    }
    function SlideOverDrawer({ open, width = 520, minWidth = 380, maxWidth = 760, label, onClose, drawerId, drawerRef, onKeyDown, children, t }) {
      const [drawerWidth, setDrawerWidth] = React.useState(width);
      const dragging = React.useRef(null);
      const localRef = React.useRef(null);
      const onCloseRef = React.useRef(onClose);
      onCloseRef.current = onClose;
      const setPanelRef = node => {
        localRef.current = node;
        if (typeof drawerRef === 'function') drawerRef(node);
        else if (drawerRef) drawerRef.current = node;
      };
      React.useEffect(() => {
        if (open && !drawerRef) localRef.current?.focus();
      }, [open]);
      React.useEffect(() => {
        if (!open) return undefined;
        const onMove = event => {
          if (!dragging.current) return;
          const next = dragging.current.startWidth + (dragging.current.startX - event.clientX);
          setDrawerWidth(Math.max(minWidth, Math.min(maxWidth, next)));
        };
        const onUp = () => { dragging.current = null; };
        const onEsc = event => {
          if (event.key !== 'Escape' || event.defaultPrevented) return;
          if (document.querySelector('.ks-modal-top, .ks-cmdk-backdrop')) return;
          event.preventDefault();
          event.stopPropagation();
          onCloseRef.current?.();
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
        window.addEventListener('keydown', onEsc, true);
        return () => {
          dragging.current = null;
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
          window.removeEventListener('keydown', onEsc, true);
        };
      }, [open, minWidth, maxWidth]);
      if (!open) return null;
      const defaultKeyDown = event => {
        if (event.key !== 'Tab' || !localRef.current) return;
        const nodes = [...localRef.current.querySelectorAll('button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')]
          .filter(node => node.offsetParent !== null);
        if (!nodes.length) return;
        const first = nodes[0], last = nodes.at(-1);
        if (document.activeElement === localRef.current) { event.preventDefault(); (event.shiftKey ? last : first).focus(); return; }
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      };
      return h('div', { className: 'ks-drawer-backdrop', role: 'presentation', onClick: event => { if (event.target === event.currentTarget) onClose?.(); } },
        h('div', { id: drawerId, className: 'ks-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': label, tabIndex: -1, ref: setPanelRef, onKeyDown: onKeyDown || defaultKeyDown, style: { width: drawerWidth + 'px' } },
          h('div', { className: 'ks-drawer-resizer', role: 'separator', 'aria-orientation': 'vertical', 'aria-label': t ? t('drawer.resize') : 'Resize',
            onPointerDown: event => { event.preventDefault(); dragging.current = { startX: event.clientX, startWidth: drawerWidth }; } }),
          h('div', { className: 'ks-drawer-body' }, children)));
    }
    function TasksView({ req, scope, open, disabled, nativeAvailable, view, onView, focus, onFocus, sessionId, onNavigate, navigation, onSelection, onReadingIntent = () => {}, t }) {
      const readiness = React.useContext(ReadinessContext);
      const observedTask = React.useRef(null);
      const [query, setQuery] = React.useState('');
      const [selectedTaskId, setSelectedTaskId] = React.useState(null);
      const [includeEmpty, setIncludeEmpty] = React.useState(false);
      const detailRef = React.useRef(null);
      const buttons = React.useRef(new Map());
      const id = React.useId();
      const detailId = id + '-task-detail';
      React.useEffect(() => { setSelectedTaskId(null); }, [scope]);
      React.useEffect(() => {
        if (navigation?.location?.taskId) { setQuery(''); setSelectedTaskId(navigation.location.taskId); }
      }, [navigation?.token, scope]);
      React.useEffect(() => {
        onSelection?.(selectedTaskId);
        if (!selectedTaskId) { observedTask.current = null; return; }
        const key = selectedTaskId + ':' + readiness?.state.identity;
        if (readiness?.state.status === 'ready' && observedTask.current !== key) {
          observedTask.current = key; void readiness.state.observe({ type: 'task', id: selectedTaskId });
        }
      }, [selectedTaskId, readiness?.state.identity, readiness?.state.status]);
      React.useEffect(() => { if (selectedTaskId) detailRef.current?.focus(); }, [selectedTaskId]);
      const detailKeyDown = event => {
        if (event.key === 'Escape') {
          if (document.querySelector('.ks-modal-top, .ks-cmdk-backdrop')) return;
          event.preventDefault(); event.stopPropagation(); close(); return;
        }
        if (event.key !== 'Tab' || !detailRef.current) return;
        const nodes = [...detailRef.current.querySelectorAll('button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')]
          .filter(node => node.offsetParent !== null);
        if (!nodes.length) return;
        const first = nodes[0], last = nodes.at(-1);
        if (document.activeElement === detailRef.current) { event.preventDefault(); (event.shiftKey ? last : first).focus(); return; }
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      };
      const tasks = arr(req.tasks).filter(task => scope === '*' || (task.storyId || '') === scope);
      const matched = tasks.filter(task => !query.trim() || [task.title, task.goal, task.summary, task.assignee].some(value => text(value).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())));
      const laneLayout = boardLanes(req, matched, focus, includeEmpty);
      const lanes = laneLayout.visible;
      const selectedTask = tasks.find(task => task.id === selectedTaskId);
      const card = task => h(TaskCard, { key: task.id, req, task, sessionId, view, onNavigate,
        expanded: selectedTaskId === task.id, detailId, onDetails: value => { onReadingIntent(); setSelectedTaskId(value); },
        buttonRef: node => { if (node) buttons.current.set(task.id, node); else buttons.current.delete(task.id); }, t });
      const nextStage = arr(req.stages).find(stage => (scope === '*' || (stage.storyId || '') === scope) && ['pending', 'active', 'waiting_confirmation'].includes(stage.status));
      const cancelled = matched.filter(task => task.status === 'cancelled');
      const close = () => { const previous = selectedTaskId; onReadingIntent(); setSelectedTaskId(null); if (previous) buttons.current.get(previous)?.focus(); };
      return h('section', { className: 'ks-panel ks-task-section', 'aria-label': t('tasks') },
        h('div', { className: 'ks-searchrow' },
          h('input', { id: id + '-query', type: 'search', value: query, placeholder: t('searchTasks'), 'aria-label': t('searchTasks'), onChange: event => { onReadingIntent(); setQuery(event.target.value); } }),
          h('select', { value: focus, 'aria-label': t('filterStatus'), onChange: event => onFocus(event.target.value) }, h('option', { value: '*' }, t('allTasks')), TASK_LANES.map(lane => h('option', { key: lane, value: lane }, t('lane.' + lane)))),
          h('div', { className: 'ks-viewtoggle', role: 'group', 'aria-label': t('settings.defaultView') }, ['board', 'list'].map(name => h('button', { key: name, type: 'button', className: 'ks-subtab', 'aria-pressed': view === name, onClick: () => onView(name) }, t('view.' + name)))),
          h(ActionButton, { primary: true, action: 'add_task', seed: scope && scope !== '*' ? { storyId: scope } : {}, open, disabled, t })),
        !nativeAvailable && h('p', { className: 'ks-help' }, t('executionUnavailable')),
        h(SlideOverDrawer, { open: Boolean(selectedTask), width: 520, label: selectedTask?.title || '', onClose: close, drawerId: detailId, drawerRef: detailRef, onKeyDown: detailKeyDown, t },
          selectedTask && h(TaskDetails, { req, task: selectedTask, open, disabled, sessionId, onClose: close, onNavigate, t })),
        matched.some(task => task.status !== 'cancelled') && laneLayout.empty.length > 0 && focus === '*' && h('div', { className: 'ks-empty-lane-toggle' },
          h(Button, { small: true, 'aria-pressed': includeEmpty, onClick: () => { onReadingIntent(); setIncludeEmpty(value => !value); } }, t(includeEmpty ? 'hideEmptyLanes' : 'showEmptyLanes', { count: laneLayout.empty.length }))),
        !tasks.length ? h(Empty, { t }, h('strong', null, t('tasksEmpty')), h('p', { className: 'ks-help' }, t('tasksEmptyHelp')),
          nextStage && h(Button, { small: true, onClick: () => onNavigate('stages', nextStage.storyId || '', { type: 'stage', id: nextStage.id }) }, t('viewStage')))
          : !matched.length ? h(Empty, { t }, h('p', null, t('noMatch')), h(Button, { small: true, onClick: () => { onReadingIntent(); setQuery(''); } }, t('clearFilters')))
            : h('div', { className: view === 'list' ? 'ks-list-view' : 'ks-lanes ks-board', style: { '--ks-lane-count': Math.min(3, Math.max(1, lanes.length)) } }, lanes.map(lane => {
              const rows = matched.filter(task => taskLane(req, task) === lane);
              return h('section', { className: 'ks-lane', key: lane, 'data-lane': lane, 'aria-label': t('lane.' + lane) },
                h('div', { className: 'ks-lane-head' }, h('span', { className: 'ks-dot' }), t('lane.' + lane), h('span', { className: 'ks-pill' }, rows.length)),
                h('div', { className: 'ks-lane-list' }, rows.length ? rows.map(card) : h('div', { className: 'ks-lane-empty' }, t('laneEmpty'))));
            })),
        cancelled.length > 0 && h('details', { className: 'ks-tech' }, h('summary', null, t('cancelledTasks', { count: cancelled.length })), h('div', { className: 'ks-list-view' }, cancelled.map(card))));
    }
    function DiagramCanvas({ src, title, t, allowFullscreen = true }) {
      const [zoom, setZoom] = React.useState(1);
      const [pan, setPan] = React.useState({ x: 0, y: 0 });
      const [checker, setChecker] = React.useState(false);
      const [fullscreen, setFullscreen] = React.useState(false);
      const [dragging, setDragging] = React.useState(false);
      const dragRef = React.useRef(null);
      const vpRef = React.useRef(null);
      const imgRef = React.useRef(null);
      const dialogRef = React.useRef(null);
      const fitToViewport = React.useCallback(() => {
        const img = imgRef.current;
        const vp = vpRef.current;
        const iw = img?.naturalWidth || img?.width || 0;
        const ih = img?.naturalHeight || img?.height || 0;
        const vw = vp?.clientWidth || 0;
        const vh = vp?.clientHeight || 0;
        setZoom(computeDiagramFitZoom(iw, ih, vw, vh));
        setPan({ x: 0, y: 0 });
      }, []);
      React.useEffect(() => {
        if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
          const rafId = window.requestAnimationFrame(() => fitToViewport());
          return () => { if (typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(rafId); };
        }
        fitToViewport();
        return undefined;
      }, [fullscreen, src, fitToViewport]);
      React.useEffect(() => {
        const el = vpRef.current;
        if (!el?.addEventListener) return undefined;
        const onWheel = event => {
          event.preventDefault();
          const factor = event.deltaY < 0 ? 1.12 : 0.89;
          setZoom(z => Math.max(0.1, Math.min(4, Number((z * factor).toFixed(2)))));
        };
        el.addEventListener('wheel', onWheel, { passive: false });
        return () => el.removeEventListener('wheel', onWheel);
      }, [fullscreen]);
      React.useEffect(() => {
        if (!fullscreen) return undefined;
        dialogRef.current?.focus();
        const onEsc = event => {
          if (event.key !== 'Escape' || event.defaultPrevented) return;
          if (document.querySelector('.ks-cmdk-backdrop')) return;
          event.preventDefault();
          event.stopPropagation();
          setFullscreen(false);
        };
        window.addEventListener('keydown', onEsc, true);
        return () => window.removeEventListener('keydown', onEsc, true);
      }, [fullscreen]);
      const onPointerDown = event => {
        if (event.button !== 0) return;
        dragRef.current = { x: event.clientX - pan.x, y: event.clientY - pan.y };
        setDragging(true);
      };
      const onPointerMove = event => {
        if (!dragRef.current) return;
        setPan({ x: event.clientX - dragRef.current.x, y: event.clientY - dragRef.current.y });
      };
      const onPointerUp = () => { dragRef.current = null; setDragging(false); };
      const body = h('div', { className: 'ks-canvas-wrap' },
        h('div', { className: 'ks-canvas-bar' },
          h('span', { className: 'ks-help' }, Math.round(zoom * 100) + '%'),
          h('div', { className: 'ks-toolbar' },
            h(IconButton, { label: t('canvas.zoomOut'), onClick: () => setZoom(z => Math.max(0.1, Number((z - 0.2).toFixed(2)))) }, h(Glyph, { name: 'zoomOut', size: 15 })),
            h(IconButton, { label: t('canvas.zoomIn'), onClick: () => setZoom(z => Math.min(4, Number((z + 0.2).toFixed(2)))) }, h(Glyph, { name: 'zoomIn', size: 15 })),
            h(Button, { small: true, ghost: true, onClick: fitToViewport }, t('canvas.fit')),
            h(Button, { small: true, ghost: true, onClick: () => { setZoom(1); setPan({ x: 0, y: 0 }); } }, t('canvas.actualSize')),
            h(Button, { small: true, ghost: !checker, 'aria-pressed': checker, onClick: () => setChecker(v => !v) }, t('canvas.checkerboard')),
            allowFullscreen && h(IconButton, { label: t(fullscreen ? 'canvas.exitFullscreen' : 'canvas.fullscreen'), onClick: () => setFullscreen(v => !v) }, h(Glyph, { name: fullscreen ? 'compress' : 'expand', size: 15 })))),
        h('div', {
          ref: vpRef,
          className: 'ks-canvas-viewport' + (checker ? ' is-checker' : '') + (dragging ? ' is-dragging' : ''),
          onPointerDown, onPointerMove, onPointerUp, onPointerLeave: onPointerUp,
        },
          h('div', { className: 'ks-canvas-stage', style: { transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` } },
            h('img', { ref: imgRef, src, alt: title || t('file.visualAsset'), draggable: false, onLoad: fitToViewport }))));
      if (!fullscreen) return body;
      return h('div', { className: 'ks-modal ks-modal-top', role: 'presentation', onClick: event => { if (event.target === event.currentTarget) setFullscreen(false); } },
        h('div', { ref: dialogRef, tabIndex: -1, className: 'ks-dialog ks-lightbox-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': title || t('file.visualAsset') },
          h('div', { className: 'ks-heading' }, h('h2', null, title || t('file.visualAsset')), h(Button, { small: true, onClick: () => setFullscreen(false) }, t('canvas.exitFullscreen'))),
          body));
    }
    function ArtifactFile({ ctx, sessionId, req, artifact, attempt, t }) {
      const key = artifactReadKey(sessionId, req.id, artifact);
      const identity = React.useRef(key);
      identity.current = key;
      const generation = React.useRef(0);
      const controller = React.useRef(null);
      const controllerOwner = React.useRef(null);
      const downloadLink = React.useRef(null);
      const visualUrlRef = React.useRef(null);
      const blobUrls = React.useRef(new Map());
      const releaseUrl = url => {
        if (visualUrlRef.current === url) visualUrlRef.current = null;
        if (blobUrls.current.delete(url)) URL.revokeObjectURL(url);
      };
      const [state, setState] = React.useState({ key, status: 'idle' });
      const current = state.key === key ? state : { status: 'idle' };
      let location, locationError;
      try { location = artifactLocation(artifact.uri); } catch (error) { locationError = error; }
      const looksVisual = artifact?.kind === 'design-render' || artifact?.designFormat === 'svg' || /\.(png|jpe?g|webp|gif|svg)$/i.test(String(artifact?.uri || ''));
      React.useEffect(() => () => {
        if (controllerOwner.current === key) { generation.current++; controller.current?.abort(); controllerOwner.current = null; }
        for (const [url, owner] of blobUrls.current) if (owner === key) releaseUrl(url);
      }, [key]);
      React.useEffect(() => {
        if (!current.download || identity.current !== key) return undefined;
        const url = current.download.url;
        downloadLink.current?.click();
        // The browser must consume the link's default action before its URL is revoked.
        const timer = window.setTimeout(() => {
          releaseUrl(url);
          setState(value => value.key === key && value.download?.url === url ? { ...value, download: null } : value);
        }, 1500);
        return () => { window.clearTimeout(timer); releaseUrl(url); };
      }, [key, current.download]);
      const read = async (preview, visual = false) => {
        if (identity.current !== key || !location || location.kind !== 'file') return;
        controller.current?.abort();
        const ac = new AbortController();
        controller.current = ac;
        controllerOwner.current = key;
        const token = ++generation.current;
        setState({ key, status: 'loading', preview });
        try {
          if (visual) {
            const bytes = await readVisualArtifactFile(ctx.remote?.workspaceFiles, sessionId, location.path, ac.signal);
            if (!fileReadCurrent(key, identity.current, token, generation.current, ac.signal)) return;
            const mime = detectVisualAsset(artifact, bytes, location.path);
            if (!mime) throw fileFailure('artifact-file/not-text', 'file.error.notText');
            let blob;
            if (mime === 'image/svg+xml') {
              const svgText = new TextDecoder('utf-8', { fatal: true }).decode(bytes.data);
              const sanitized = sanitizeSvgMarkup(svgText);
              blob = new Blob([sanitized], { type: 'image/svg+xml' });
            } else {
              blob = new Blob([bytes.data], { type: mime });
            }
            if (visualUrlRef.current) releaseUrl(visualUrlRef.current);
            const url = URL.createObjectURL(blob);
            visualUrlRef.current = url;
            blobUrls.current.set(url, key);
            setState({ key, status: 'visual', url, mime, bytes: bytes.data.byteLength, version: bytes.version });
            return;
          }
          const value = await readArtifactFile(ctx.remote?.workspaceFiles, sessionId, location.path, preview, ac.signal);
          if (!fileReadCurrent(key, identity.current, token, generation.current, ac.signal)) return;
          if (preview) setState({ key, status: 'preview', value: artifactPreview(artifact, value, attempt), bytes: value.data.byteLength, version: value.version });
          else {
            const url = URL.createObjectURL(artifactDownloadBlob(value.data));
            blobUrls.current.set(url, key);
            setState({ key, status: 'download', bytes: value.data.byteLength, version: value.version, download: { url, name: safeFileName(value.absolutePath) } });
          }
        } catch (error) {
          if (!fileReadCurrent(key, identity.current, token, generation.current, ac.signal)) return;
          setState({ key, status: error?.name === 'AbortError' || error?.code === 'gateway/cancelled' ? 'cancelled' : 'error', error });
        } finally { if (controller.current === ac) { controller.current = null; controllerOwner.current = null; } }
      };
      if (locationError) return h(Note, { tone: 'warning' }, fileErrorMessage(locationError, t));
      if (location.kind === 'external') return h('p', { className: 'ks-file-actions' }, h('a', { className: 'ks-button', href: location.url, target: '_blank', rel: 'noopener noreferrer' }, t('file.openExternal')));
      if (location.kind === 'inline') return h('p', { className: 'ks-help' }, t('file.inlineOnly'));
      const busy = current.status === 'loading';
      return h('section', { className: 'ks-artifact-file', 'aria-label': t('file.actions') },
        h('div', { className: 'ks-toolbar ks-file-actions' },
          looksVisual && h(Button, { disabled: busy, onClick: () => void read(true, true) }, h(Glyph, { name: 'image', size: 14 }), t('file.previewVisual')),
          h(Button, { disabled: busy, onClick: () => void read(true, false) }, t('file.preview')),
          h(Button, { disabled: busy, onClick: () => void read(false, false) }, t('file.download')),
          busy && h(Button, { onClick: () => { if (identity.current !== key) return; generation.current++; controller.current?.abort(); setState({ key, status: 'cancelled' }); } }, t('file.cancel'))),
        busy && h('p', { className: 'ks-help', role: 'status' }, t('file.reading')),
        current.status === 'cancelled' && h('p', { className: 'ks-help', role: 'status' }, t('file.cancelled')),
        current.status === 'download' && h('p', { className: 'ks-help', role: 'status' }, t('file.downloadRequestedNamed', { bytes: current.bytes, name: current.download?.name || '' })),
        current.download && h('a', { ref: downloadLink, href: current.download.url, download: current.download.name, hidden: true, tabIndex: -1 }, t('file.download')),
        current.status === 'visual' && h(DiagramCanvas, { src: current.url, title: artifact.title, t }),
        current.status === 'preview' && h('div', { className: 'ks-file-preview' },
          h('strong', null, t(current.value.native ? 'file.nativeText' : 'file.originalText')),
          h('p', { className: 'ks-help' }, t(current.value.partial ? 'file.partial' : 'file.previewComplete', { bytes: current.bytes })),
          h('pre', { className: 'ks-file-text' }, current.value.text || t('file.emptyText'))),
        current.status === 'error' && h(Note, { tone: 'error', role: 'alert' }, h('p', null, fileErrorMessage(current.error, t)),
          h('details', { className: 'ks-technical' }, h('summary', null, t('technicalDetails')), h('pre', { className: 'ks-code' }, pretty({ code: current.error?.code, message: current.error?.message, details: current.error?.details })))));
    }
    function uiLocale() {
      const lang = typeof document !== 'undefined' ? String(document.documentElement?.lang || '') : '';
      return lang.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en-US';
    }
    function when(value) {
      const stamp = Date.parse(value);
      if (!Number.isFinite(stamp)) return String(value || '');
      try {
        const parts = new Intl.DateTimeFormat(uiLocale(), { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, hourCycle: 'h23' }).formatToParts(new Date(stamp));
        const get = type => parts.find(part => part.type === type)?.value || '';
        return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}`;
      } catch { return new Date(stamp).toLocaleString(); }
    }
    const ERROR_MESSAGE_KEYS = {
      'Task submission needs an applicable result artifact.': 'errmsg.taskArtifactRequired',
      'Result artifact does not belong to the current task result.': 'errmsg.artifactNotCurrent',
      'Report omits current applicable verification evidence.': 'errmsg.reportEvidence',
      'Required Stories are not delivered.': 'errmsg.storiesNotDelivered',
      'Story local activities or confirmations are incomplete/stale.': 'errmsg.storyIncomplete',
      'A stage report needs a discoverable result artifact.': 'errmsg.stageReportArtifact',
      'Report artifact is not a current submitted result of this activity.': 'errmsg.reportArtifactNotCurrent',
      'Submission belongs to an obsolete attempt.': 'errmsg.obsoleteAttempt',
      'Task cannot submit on cancelled, accepted or stale inputs.': 'errmsg.taskCannotSubmit',
      'Requirement is not active.': 'errmsg.requirementInactive',
      'Activity must be started first.': 'errmsg.stageNotActive',
      'Unresolved blocking issues remain.': 'errmsg.blockingIssues',
      'Only the current leader can initiate this host operation.': 'errmsg.notLeader',
      'Only the current leader can organize execution.': 'errmsg.notLeader',
      'This session is neither the effective leader nor the bound task executor.': 'errmsg.notLeader',
      'Cannot submit another executor attempt.': 'errmsg.notExecutor',
      'Issue Story and activity do not match.': 'errmsg.issueScope',
      'Issue task and activity do not match.': 'errmsg.issueScope',
      'The request id already names a different intent.': 'errmsg.idempotency',
      'Requirement changed; read the latest revision.': 'errmsg.staleRevision',
      'Workspace path must be canonical and absolute.': 'errmsg.workspacePath',
      'Value is not in the allowed enumeration.': 'errmsg.invalidEnum',
      'Required field is missing.': 'errmsg.requiredMissing',
      'Expected integer.': 'errmsg.expectedInteger',
      'Text cannot be empty.': 'errmsg.emptyText',
      'Delivery omits applicable overall verification.': 'errmsg.deliveryVerification',
      'Accepted task has no applicable submitted result artifact.': 'errmsg.acceptedNoResult',
      'Archived projects are read-only; unarchive before changing them.': 'errmsg.archived',
    };
    function localizedErrorText(error, t) {
      if (!error) return '';
      const message = String(error.message ?? '');
      if (own(MESSAGES, message)) return t(message);
      const key = ERROR_MESSAGE_KEYS[message];
      if (key) return t(key);
      return message || t('errorBusiness');
    }
    function internalActionLabel(action, t, fallback) {
      const known = { _bind_workspace: 'actionLabel.bindWorkspace', _reserve_attempt: 'actionLabel.reserveAttempt',
        _attempt_status: 'actionLabel.attemptStatus', _settle_attempt: 'actionLabel.settleAttempt',
        _record_host_verification: 'actionLabel.recordHostVerification',
        _queue_integration: 'actionLabel.queueIntegration', _record_integration: 'actionLabel.recordIntegration',
        _stale_integration: 'actionLabel.staleIntegration', _purge_archive: 'actionLabel.purgeArchive' };
      return known[action] ? t(known[action]) : fallback ?? action.replace(/^_/, '').replace(/_/g, ' ');
    }
    function historyActionLabel(action, t) {
      return own(MESSAGES, 'action.' + action) ? t('action.' + action) : internalActionLabel(action, t);
    }
    function actorLabel(actor, t) {
      if (!actor) return t('notRecorded');
      const key = actor.kind === 'user' ? 'history.actorUser' : actor.kind === 'runtime' ? 'history.actorRuntime' : 'history.actorAgent';
      return actor.sessionId ? t(key) + ' · ' + shortId(actor.sessionId) : t(key);
    }
    function historyEntityLabel(record, t) {
      const value = record.after || record.before;
      const name = value?.title || value?.check || value?.summary || value?.name || value?.path;
      if (name) return String(name);
      const key = 'history.type.' + record.entityType;
      return own(MESSAGES, key) ? t(key) : (record.entityType || t('notRecorded'));
    }
    function StageVisualBriefCard({ brief, req, onNavigate, defaultOpen = true, onAddAnnotation = null, t }) {
      const [expanded, setExpanded] = React.useState(defaultOpen);
      const [direction, setDirection] = React.useState(() => (typeof window !== 'undefined' && window.innerWidth && window.innerWidth < 580) ? 'TB' : 'LR');
      const [focusNodeId, setFocusNodeId] = React.useState(null);
      const [zoom, setZoom] = React.useState(1);
      const [annotating, setAnnotating] = React.useState(null);
      const [noteDraft, setNoteDraft] = React.useState('');
      const markerUid = React.useId();
      const submitAnnotation = ev => {
        ev?.preventDefault?.();
        if (!annotating || !noteDraft.trim() || typeof onAddAnnotation !== 'function') return;
        onAddAnnotation({ ...annotating, comment: noteDraft.trim().slice(0, 1000) });
        setAnnotating(null);
        setNoteDraft('');
      };
      if (!brief || !Array.isArray(brief.nodes) || brief.nodes.length === 0) return null;
      const layout = layoutVisualBriefGraph(brief, { direction });
      const chain = focusNodeId ? traceVisualBriefChain(layout.nodes, layout.edges, focusNodeId) : null;
      const navigateAnchor = anchor => {
        if (!anchor || typeof onNavigate !== 'function') return;
        const tabByType = {
          requirement: 'projectOverview', story: 'stories', stage: 'stages', task: 'tasks',
          artifact: 'evidence', verification: 'evidence', criterion: 'traceability',
          issue: 'reports', decision: 'reports', integration: 'integration',
        };
        const targetTab = tabByType[anchor.type];
        if (!targetTab) return;
        let targetScope = '*';
        if (anchor.type === 'story') targetScope = anchor.id;
        else if (req && ['stage', 'task', 'artifact', 'issue', 'integration'].includes(anchor.type)) {
          const collection = anchor.type + 's';
          const entityObj = arr(req[collection]).find(row => row.id === anchor.id);
          if (entityObj) targetScope = entityObj.storyId || '';
        }
        onNavigate(targetTab, targetScope, { type: anchor.type, id: anchor.id });
      };
      const modeKey = 'visualBrief.mode.' + (brief.mode || 'flow');
      const sourceKey = 'visualBrief.source.' + (brief.source === 'synthesized' ? 'synthesized' : 'agent');
      const causalLinks = arr(brief.causalLinks);
      const spine = arr(brief.spine);
      return h('section', { className: 'ks-vb-card', 'aria-label': t('visualBrief.title') },
        h('div', { className: 'ks-vb-head' },
          h('div', { className: 'ks-toolbar' },
            h('h4', null, t('visualBrief.title')),
            h('span', { className: 'ks-badge info' }, own(MESSAGES, modeKey) ? t(modeKey) : brief.mode),
            h('span', { className: 'ks-badge' }, own(MESSAGES, sourceKey) ? t(sourceKey) : brief.source)),
          h('div', { className: 'ks-toolbar' },
            expanded && h('div', { className: 'ks-viewtoggle', role: 'group' },
              h('button', { type: 'button', className: 'ks-subtab', 'aria-pressed': direction === 'LR', onClick: () => setDirection('LR') }, t('visualBrief.directionLR')),
              h('button', { type: 'button', className: 'ks-subtab', 'aria-pressed': direction === 'TB', onClick: () => setDirection('TB') }, t('visualBrief.directionTB'))),
            expanded && focusNodeId && (() => {
              const selNode = layout.nodes.find(n => n.id === focusNodeId);
              return selNode?.ref && selNode.ref.type !== 'file' && onNavigate
                ? h(Button, { small: true, onClick: () => navigateAnchor(selNode.ref) },
                    t('visualBrief.openAnchor', { type: selNode.ref.type, label: selNode.label || selNode.ref.id }))
                : null;
            })(),
            expanded && focusNodeId && h(Button, { small: true, ghost: true, onClick: () => setFocusNodeId(null) }, t('visualBrief.clearFocus')),
            expanded && zoom !== 1 && h(Button, { small: true, ghost: true, onClick: () => setZoom(1) }, t('visualBrief.zoomReset')),
            h(Button, { small: true, ghost: true, onClick: () => setExpanded(v => !v) }, t(expanded ? 'visualBrief.collapse' : 'visualBrief.expand')))),
        brief.headline && h('div', { className: 'ks-vb-headline' }, brief.headline),
        expanded && h(React.Fragment, null,
          h('div', { className: 'ks-vb-canvas', onWheel: event => {
            if (!event.ctrlKey && !event.metaKey) return;
            event.preventDefault();
            setZoom(z => Math.max(0.65, Math.min(1.8, Math.round((z + (event.deltaY < 0 ? 0.1 : -0.1)) * 100) / 100)));
          } },
            h('svg', {
              className: 'ks-vb-svg',
              viewBox: `0 0 ${layout.bounds.width} ${layout.bounds.height}`,
              style: { width: Math.round(layout.bounds.width * zoom) + 'px', height: Math.round(layout.bounds.height * zoom) + 'px' },
              role: 'img',
              'aria-label': brief.headline || t('visualBrief.title'),
            },
              h('defs', null,
                ['flow', 'causes', 'guards', 'depends'].map(kind => h('marker', {
                  key: kind,
                  id: `${markerUid}-arrow-${kind}`,
                  viewBox: '0 0 10 10',
                  refX: '8.5',
                  refY: '5',
                  markerWidth: '6.5',
                  markerHeight: '6.5',
                  orient: 'auto-start-reverse',
                }, h('path', {
                  d: 'M 1 1.5 L 8.5 5 L 1 8.5 z',
                  fill: kind === 'causes' ? 'var(--ks-warn)' : kind === 'guards' ? 'var(--ks-success)' : kind === 'depends' ? 'var(--ks-info)' : 'var(--ks-accent)',
                })))),
              layout.lanes.map(lane => h('g', { key: 'lane:' + lane.id },
                h('rect', { className: 'ks-vb-lane', x: lane.x, y: lane.y, width: lane.width, height: lane.height, rx: 10, ry: 10 }),
                h('text', { className: 'ks-vb-lane-label', x: lane.x + 10, y: lane.y + 14 }, lane.label))),
              layout.edges.map(edge => {
                const isHi = chain ? chain.edgeIds.has(edge.id) : false;
                const isDim = chain ? !isHi : false;
                const kind = ['flow', 'causes', 'guards', 'depends'].includes(edge.kind) ? edge.kind : 'flow';
                return h('g', { key: edge.id },
                  h('path', {
                    className: 'ks-vb-edge' + (isHi ? ' is-highlighted' : '') + (isDim ? ' is-dimmed' : ''),
                    'data-kind': kind,
                    d: edge.path,
                    markerEnd: `url(#${markerUid}-arrow-${kind})`,
                  }),
                  edge.label && !isDim && h('text', {
                    className: 'ks-vb-edge-label',
                    x: edge.labelX,
                    y: edge.labelY,
                    textAnchor: 'middle',
                  }, edge.label));
              }),
              layout.nodes.map(node => {
                const isSel = focusNodeId === node.id;
                const isHi = chain ? chain.nodeIds.has(node.id) : false;
                const isDim = chain ? !isHi : false;
                const kindKey = 'visualBrief.kind.' + node.kind;
                const kindLabel = own(MESSAGES, kindKey) ? t(kindKey) : node.kind;
                return h('g', {
                  key: node.id,
                  className: 'ks-vb-node' + (isSel ? ' is-selected' : '') + (isHi ? ' is-highlighted' : '') + (isDim ? ' is-dimmed' : ''),
                  'data-kind': node.kind,
                  'data-status': node.status || '',
                  tabIndex: 0,
                  role: 'button',
                  'aria-pressed': isSel,
                  onClick: () => setFocusNodeId(prev => prev === node.id ? null : node.id),
                  onDoubleClick: () => { if (node.ref && node.ref.type !== 'file') navigateAnchor(node.ref); },
                  onKeyDown: ev => {
                    if (ev.key === 'Enter' || ev.key === ' ') {
                      ev.preventDefault();
                      setFocusNodeId(prev => prev === node.id ? null : node.id);
                    }
                  },
                },
                  h('rect', { className: 'ks-vb-node-box', x: node.x, y: node.y, width: node.width, height: node.height, rx: 8, ry: 8 }),
                  h('rect', { className: 'ks-vb-node-bar', x: node.x, y: node.y + 4, width: 4, height: Math.max(8, node.height - 8), rx: 2, ry: 2 }),
                  h('text', { className: 'ks-vb-node-kind', x: node.x + 12, y: node.y + 16 },
                    node.lane ? `${kindLabel} · ${node.lane}` : kindLabel),
                  node.labelLines.map((line, lIdx) => h('text', {
                    key: 'l' + lIdx,
                    className: 'ks-vb-node-title',
                    x: node.x + 12,
                    y: node.y + 33 + lIdx * 16,
                  }, line)),
                  node.subtitleLines.map((sub, sIdx) => h('text', {
                    key: 's' + sIdx,
                    className: 'ks-vb-node-sub',
                    x: node.x + 12,
                    y: node.y + 33 + node.labelLines.length * 16 + 3 + sIdx * 14,
                  }, sub)));
              }))),
          h('p', { className: 'ks-help' }, t('visualBrief.chainHint') + ((req?.delivery?.kind === 'documents' || brief.mode !== 'flow') ? ' · ' + t('visualBrief.nonCodeSummary') : '')),
          typeof onAddAnnotation === 'function' && focusNodeId && h('div', { className: 'ks-toolbar', style: { marginBottom: 8 } },
            h(Button, {
              small: true, ghost: true,
              onClick: () => {
                const n = arr(brief.nodes).find(item => item.id === focusNodeId);
                setAnnotating({ targetType: 'node', targetId: focusNodeId, targetLabel: n?.label || focusNodeId });
                setNoteDraft('');
              },
            }, t('visualBrief.addNote') + ' · ' + (arr(brief.nodes).find(item => item.id === focusNodeId)?.label || focusNodeId))),
          typeof onAddAnnotation === 'function' && annotating && h('form', {
            className: 'ks-inline-editor',
            style: { marginBottom: 10 },
            onSubmit: submitAnnotation,
          },
            h('div', { className: 'ks-meta', style: { marginBottom: 4 } },
              h('span', { className: 'ks-badge info' }, annotating.targetType + ' · ' + (annotating.targetLabel || annotating.targetId))),
            h('div', { className: 'ks-toolbar' },
              h('input', {
                type: 'text',
                style: { flex: 1, minWidth: 180 },
                value: noteDraft,
                maxLength: 1000,
                placeholder: t('visualBrief.notePlaceholder'),
                onChange: ev => setNoteDraft(ev.target.value),
              }),
              h(Button, { small: true, primary: true, type: 'submit', disabled: !noteDraft.trim() }, t('visualBrief.queueNote')),
              h(Button, { small: true, ghost: true, type: 'button', onClick: () => { setAnnotating(null); setNoteDraft(''); } }, t('cancel')))),
          causalLinks.length > 0 && h(React.Fragment, null,
            h('div', { className: 'ks-vb-section-title' }, t('visualBrief.causalTitle')),
            h('div', { className: 'ks-vb-causal-grid' }, causalLinks.map((item, idx) => {
              const linkedHit = chain && arr(item.nodeIds).some(id => chain.nodeIds.has(id));
              return h('article', { key: idx, className: 'ks-vb-causal-card' + (linkedHit ? ' is-highlighted' : '') },
                h('div', { className: 'ks-vb-causal-row' }, h('span', { className: 'ks-vb-causal-tag' }, t('visualBrief.why') + ' →'), h('span', null, item.why)),
                h('div', { className: 'ks-vb-causal-row' }, h('span', { className: 'ks-vb-causal-tag' }, t('visualBrief.decision') + ' →'), h('strong', null, item.decision)),
                h('div', { className: 'ks-vb-causal-row' }, h('span', { className: 'ks-vb-causal-tag' }, t('visualBrief.tradeoff') + ' :'), h('span', { className: 'ks-muted' }, item.tradeoff)),
                typeof onAddAnnotation === 'function' && h('div', { className: 'ks-toolbar', style: { marginTop: 4 } },
                  h(Button, {
                    small: true, ghost: true,
                    onClick: () => {
                      setAnnotating({ targetType: 'causal', targetId: 'causal-' + (idx + 1), targetLabel: String(item.decision || '').slice(0, 48) });
                      setNoteDraft('');
                    },
                  }, t('visualBrief.addNote'))));
            }))),
          spine.length > 0 && h(React.Fragment, null,
            h('div', { className: 'ks-vb-section-title' }, t('visualBrief.spineTitle')),
            h('ol', { className: 'ks-vb-spine' }, spine.map((stepItem, idx) => {
              const stepHit = chain && stepItem.nodeId && chain.nodeIds.has(stepItem.nodeId);
              return h('li', { key: idx, className: 'ks-vb-spine-item' + (stepHit ? ' is-highlighted' : '') },
                h('span', { className: 'ks-vb-spine-idx' }, idx + 1),
                h('div', { className: 'ks-vb-spine-main' },
                  h('strong', null, stepItem.step),
                  stepItem.detail && h('span', { className: 'ks-muted' }, stepItem.detail),
                  arr(stepItem.anchors).length > 0 && h('div', { className: 'ks-vb-anchors' }, arr(stepItem.anchors).map((anc, aIdx) =>
                    anc.type === 'file'
                      ? h('span', { key: aIdx, className: 'ks-badge' }, anc.label || anc.id)
                      : typeof onNavigate === 'function'
                        ? h('button', {
                          key: aIdx, type: 'button', className: 'ks-linkbtn',
                          onClick: () => navigateAnchor(anc),
                        }, `[${anc.label || (anc.type + ':' + shortId(anc.id))}]`)
                        : h('span', { key: aIdx, className: 'ks-badge' }, anc.label || anc.id)))));
            })))));
    }

    function EvidenceView({ ctx, sessionId, req, scope, open, disabled, onNavigate, t }) {
      const artifacts = arr(req.artifacts).filter(row => recordInScope(req, row, scope));
      const verifications = sortVerificationsForDisplay(arr(req.verifications).filter(row => recordInScope(req, row, scope)));
      const allHostRuns = verifications.filter(v => v.basis === 'host_run' || Boolean(v.hostProof));
      const currentHostRuns = allHostRuns.filter(v => isCurrentVerification(req, v));
      const hostRuns = currentHostRuns.length > 0 ? currentHostRuns : allHostRuns;
      const hostPassed = hostRuns.filter(v => v.result === 'passed').length;
      const hostGateTone = hostRuns.some(v => v.result === 'failed') ? 'error' : hostPassed === hostRuns.length ? 'success' : 'warning';
      const historical = artifacts.filter(artifact => artifactRecordContext(req, artifact).history);
      const records = artifacts.filter(artifact => !artifactRecordContext(req, artifact).history);
      const card = artifact => {
        const context = artifactRecordContext(req, artifact);
        const body = inlineArtifactText(artifact);
        const title = artifact.kind === 'execution_result' && context.task && artifact.title === context.task.title + ': execution result'
          ? context.task.title + ' · ' + t('result.execution') : artifact.title;
        return h('article', { className: 'ks-artifact-card' + (context.history ? ' ks-artifact-history' : ''), key: artifact.id, 'data-ks-object': 'artifact:' + artifact.id, tabIndex: -1 },
          h('div', { className: 'ks-artifact-head' },
            h('div', null,
              h('h3', null, title),
              h('div', { className: 'ks-meta' },
                h('span', { className: 'ks-badge ' + (context.history ? 'warning' : 'success') }, h('span', { className: 'ks-dot' }), t(context.history || 'result.registered')),
                context.task && h(Button, { small: true, ghost: true, onClick: () => onNavigate('tasks', context.task.storyId || '', { type: 'task', id: context.task.id }) }, t('result.relatedWork', { title: context.task.title })),
                context.task && h(Status, { kind: 'task', value: context.task.status, t }),
                context.attempt && h(Status, { kind: 'attempt', value: context.attempt.status, t }))),
            context.stage && h(Button, { small: true, ghost: true, onClick: () => onNavigate('stages', context.stage.storyId || '', { type: 'stage', id: context.stage.id }) }, displayStageTitle(req, context.stage, t))),
          artifact.visualBrief && h(StageVisualBriefCard, { brief: artifact.visualBrief, req, onNavigate, defaultOpen: !context.history, t }),
          artifact.gitSnapshot?.scopeViolations?.length > 0 && h('p', { className: 'ks-warnline' }, t('scope.violationWarn', { files: artifact.gitSnapshot.scopeViolations.join(', ') })),
          body ? h('div', { className: 'ks-artifact-body' }, h('h4', null, t('result.recordedContent')), h('pre', { className: 'ks-file-text' }, body))
            : h('p', { className: 'ks-help' }, t('result.noDescription')),
          artifact.outputMeta?.truncated && h('p', { className: 'ks-help' }, t('result.inlineTruncated')),
          context.task?.needsReassessment && h('p', { className: 'ks-warnline' }, t('needsReassessment')),
          h(ArtifactFile, { ctx, sessionId, req, artifact, attempt: context.attempt, t }),
          h('details', { className: 'ks-tech' }, h('summary', null, t('technicalDetails')),
            h(Values, { t, pairs: [['field.id', artifact.id], ['field.kind', artifact.kind], ['version', artifact.version], ['field.uri', artifact.uri], ['field.stageId', artifact.stageId], ['field.taskId', artifact.taskId],
              ['field.author', artifact.author], ['field.createdAt', artifact.createdAt], ['field.supersedes', artifact.supersedes]] }),
            artifact.content !== undefined && h('pre', { className: 'ks-code' }, text(artifact.content))));
      };
      const verificationsBlock = h('section', { className: 'ks-block', key: 'verifications' },
        h('div', { className: 'ks-block-head' },
          h('div', { className: 'ks-toolbar' },
            h('h2', null, t('result.verifications')),
            hostRuns.length > 0 && h('span', { className: 'ks-badge ' + hostGateTone },
              h('span', { className: 'ks-dot' }), t('result.hostGateBadge', { passed: hostPassed, total: hostRuns.length }))),
          h(ActionButton, { action: 'record_verification', seed: { targetType: scope && scope !== '*' ? 'story' : 'requirement', targetId: scope && scope !== '*' ? scope : req.id,
            targetVersion: scope && scope !== '*' ? arr(req.stories).find(story => story.id === scope)?.version : req.version }, open, disabled, t })),
        verifications.length ? verifications.map(verification => {
          const target = entityReference(req, verification.targetType, verification.targetId);
          const entity = versionsFor(req, verification.targetType).find(row => row.id === verification.targetId);
          const targetVersion = contentVersion(entity, verification.targetType);
          const isHostProof = verification.basis === 'host_run' || Boolean(verification.hostProof);
          return h('article', {
            className: 'ks-verification-card' + (isHostProof ? ' is-host-proof' : ''),
            key: verification.id, 'data-ks-object': 'verification:' + verification.id,
            'data-result': verification.result, tabIndex: -1,
          },
            h('div', { className: 'ks-artifact-head' },
              h('div', null, h('h3', null, verification.check), target && h('p', { className: 'ks-help' }, referenceLabel(target, req, t))),
              h(Status, { value: verification.result, t })),
            typeof targetVersion === 'number' && targetVersion !== verification.targetVersion && h('p', { className: 'ks-warnline' }, t('result.oldVerification')),
            verification.basis && h('p', { className: 'ks-help' }, t('result.basisBy', { basis: enumLabel(verification.basis, t), author: actorLabel(verification.author, t) })),
            verification.hostProof && h('div', { className: 'ks-proof-line' },
              h('span', null, t('verify.command') + ': ' + verification.hostProof.command
                + (arr(verification.hostProof.args).length ? ' ' + arr(verification.hostProof.args).join(' ') : '')),
              h('span', null, t('verify.exitCode') + ': ' + verification.hostProof.exitCode),
              verification.hostProof.timedOut && h('span', null, t('verify.timedOut')),
              verification.hostProof.gitHead && h('span', null, t('verify.gitHead') + ': ' + String(verification.hostProof.gitHead).slice(0, 12)),
              h('span', null, t(verification.hostProof.gitDirty ? 'verify.dirty' : 'verify.clean')),
              h('span', null, t('verify.duration') + ': ' + verification.hostProof.durationMs + 'ms')),
            verification.evidence && h('p', { className: 'ks-verification-evidence' }, verification.evidence),
            verification.reason && h('p', { className: 'ks-help' }, verification.reason),
            h('details', { className: 'ks-tech' }, h('summary', null, t('technicalDetails')), h(Values, { t, pairs: [['field.id', verification.id], ['field.targetType', verification.targetType], ['field.targetId', verification.targetId], ['field.targetVersion', verification.targetVersion],
              ['field.basis', verification.basis ? enumLabel(verification.basis, t) : null], ['field.author', verification.author], ['field.createdAt', verification.createdAt],
              ...(verification.hostProof ? [['verify.hostProof', verification.hostProof]] : [])] })));
        }) : h('p', { className: 'ks-empty-line' }, t('noRows')));
      const artifactsBlock = h('section', { className: 'ks-block', key: 'artifacts' },
        h('div', { className: 'ks-panel-head' },
          h('p', { className: 'ks-help' }, t('result.intro')),
          h(ActionButton, { action: 'register_artifact', open, disabled, t })),
        records.length ? h('div', null, records.map(card)) : h('p', { className: 'ks-empty-line' }, t('overview.noResults')),
        historical.length > 0 && h('details', { className: 'ks-result-history' }, h('summary', null, t('result.history', { count: historical.length })), historical.map(card)));
      return h('section', { className: 'ks-panel ks-results' },
        verifications.length > 0 ? [verificationsBlock, artifactsBlock] : [artifactsBlock, verificationsBlock]);
    }
    function ReportsView({ req, scope, open, disabled, canDecide, canMutate, onNavigate, ctx = null, sessionId = null, t }) {
      const readinessContext = typeof ReadinessContext !== 'undefined' && typeof React?.useContext === 'function' ? React.useContext(ReadinessContext) : null;
      const [queuedByCp, setQueuedByCp] = typeof React?.useState === 'function' ? React.useState({}) : [{}, () => {}];
      const [proposalState, setProposalState] = typeof React?.useState === 'function'
        ? React.useState({ status: 'idle', data: null, error: null, copied: false })
        : [{ status: 'idle', data: null, error: null, copied: false }, () => {}];
      const proposalAbortRef = typeof React?.useRef === 'function' ? React.useRef(null) : { current: null };
      const cpDecisionCountsRef = typeof React?.useRef === 'function' ? React.useRef({}) : { current: {} };
      if (typeof React?.useEffect === 'function') {
        React.useEffect(() => {
          proposalAbortRef.current?.abort();
          proposalAbortRef.current = null;
          setProposalState({ status: 'idle', data: null, error: null, copied: false });
          setQueuedByCp({});
          cpDecisionCountsRef.current = {};
          return () => { proposalAbortRef.current?.abort(); proposalAbortRef.current = null; };
        }, [req?.id]);
      }
      const writeDisabled = disabled || !canMutate;
      const decideDisabled = disabled || !canDecide || Boolean(req?.archive?.archivedAt) || ['delivered', 'cancelled'].includes(req?.status);
      const stages = arr(req.stages).filter(stage => scope === '*' || (stage.storyId || '') === scope);
      const stageIds = new Set(stages.map(stage => stage.id));
      const reports = arr(req.reports).filter(report => stageIds.has(report.stageId)).slice().sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
      const checkpoints = arr(req.checkpoints).filter(checkpoint => stageIds.has(checkpoint.stageId));
      const issues = arr(req.issues).filter(issue => issueInScope(req, issue, scope));
      const binding = checkpoint => ({ checkpointId: checkpoint.id, reportId: checkpoint.reportId, reportVersion: checkpoint.reportVersion });
      const isPending = checkpoint => checkpointBindingCurrent(req, binding(checkpoint));
      const cpSig = checkpoints.map(cp => `${cp.id}:${cp.decision}:${arr(cp.decisionHistory).length}:${isPending(cp) ? 1 : 0}`).join('|');
      if (typeof React?.useEffect === 'function') {
        React.useEffect(() => {
          const prevCounts = cpDecisionCountsRef.current;
          const nextCounts = {};
          const toClear = [];
          for (const cp of checkpoints) {
            const count = arr(cp.decisionHistory).length;
            nextCounts[cp.id] = count;
            if (!isPending(cp) || (prevCounts[cp.id] !== undefined && count > prevCounts[cp.id])) {
              toClear.push(cp.id);
            }
          }
          cpDecisionCountsRef.current = nextCounts;
          if (toClear.length > 0) {
            setQueuedByCp(prev => {
              let changed = false;
              const next = { ...prev };
              for (const cpId of toClear) {
                if (arr(next[cpId]).length > 0) { delete next[cpId]; changed = true; }
              }
              return changed ? next : prev;
            });
          }
        }, [cpSig]);
      }
      const addCpAnnotation = (cpId, note) => setQueuedByCp(prev => ({ ...prev, [cpId]: [...arr(prev[cpId]).slice(0, 19), note] }));
      const removeCpAnnotation = (cpId, idx) => setQueuedByCp(prev => ({ ...prev, [cpId]: arr(prev[cpId]).filter((_, i) => i !== idx) }));
      const clearCpAnnotations = cpId => setQueuedByCp(prev => ({ ...prev, [cpId]: [] }));
      const loadLearningProposal = async () => {
        if (!ctx || !sessionId || !req?.id) return;
        proposalAbortRef.current?.abort();
        const ac = new AbortController();
        proposalAbortRef.current = ac;
        setProposalState({ status: 'loading', data: null, error: null, copied: false });
        try {
          const result = assertOK(await rpc(ctx, sessionId, { type: 'query', view: 'learning_proposal', requirementId: req.id }, ac.signal));
          if (ac.signal.aborted) return;
          setProposalState({ status: 'ready', data: result.proposal || null, error: null, copied: false });
        } catch (err) {
          if (ac.signal.aborted) return;
          setProposalState({ status: 'error', data: null, error: err, copied: false });
        }
      };
      const openDecision = (checkpoint, decision) => {
        const observation = readinessContext?.state?.observation;
        const candidate = observation && readinessContext.current(observation)
          ? arr(observation.items).flatMap(row => arr(row?.actions)).find(row => row.action === 'checkpoint_decide' && row.seed?.checkpointId === checkpoint.id)
          : null;
        const queued = arr(queuedByCp[checkpoint.id]);
        const formattedNotes = queued.length > 0
          ? queued.map(item => `[${item.targetLabel || item.targetId}] ${item.comment}`).join('；')
          : undefined;
        open('checkpoint_decide', {
          ...binding(checkpoint),
          decision,
          ...(queued.length > 0 ? { annotations: queued, reason: formattedNotes } : {}),
        }, {
          locked: ['checkpointId', 'reportId', 'reportVersion'],
          ...(candidate ? { projection: { observation, action: candidate } } : {}),
        });
      };
      const currentCheckpoints = checkpoints.filter(isPending);
      const historicalCheckpoints = checkpoints.filter(checkpoint => !isPending(checkpoint));
      const checkpointCard = checkpoint => {
        const report = arr(req.reports).find(item => item.id === checkpoint.reportId);
        const stage = arr(req.stages).find(item => item.id === checkpoint.stageId);
        return h('article', { className: 'ks-story-card', key: checkpoint.id, 'data-ks-object': 'checkpoint:' + checkpoint.id, tabIndex: -1 },
          h('div', { className: 'ks-story-head' },
            h('div', null, h('h3', null, displayStageTitle(req, stage, t)), h('p', { className: 'ks-help' }, storyLabelOf(req, checkpoint.stageId, t))),
            checkpoint.decision && checkpoint.decision !== 'pending' ? h(Status, { value: checkpoint.decision, t }) : h('span', { className: 'ks-badge warning' }, h('span', { className: 'ks-dot' }), t('stepStatus.waiting_confirmation'))),
          report?.visualBrief && h(StageVisualBriefCard, {
            brief: report.visualBrief, req, onNavigate, defaultOpen: isPending(checkpoint),
            onAddAnnotation: isPending(checkpoint) && !decideDisabled ? note => addCpAnnotation(checkpoint.id, note) : null,
            t,
          }),
          isPending(checkpoint) && arr(queuedByCp[checkpoint.id]).length > 0 && h('div', { className: 'ks-inline-editor', style: { marginBottom: 8 } },
            h('div', { className: 'ks-toolbar', style: { marginBottom: 4 } },
              h('span', { className: 'ks-badge info' }, t('visualBrief.queuedNotes', { count: arr(queuedByCp[checkpoint.id]).length })),
              h('span', { className: 'ks-spacer' }),
              h(Button, { small: true, ghost: true, onClick: () => clearCpAnnotations(checkpoint.id) }, t('visualBrief.clearNotes'))),
            h('div', { className: 'ks-chips' }, arr(queuedByCp[checkpoint.id]).map((item, idx) =>
              h('span', { key: idx, className: 'ks-badge' },
                (item.targetLabel || item.targetId) + ': ' + item.comment,
                h('button', {
                  type: 'button',
                  className: 'ks-linkbtn',
                  style: { marginLeft: 6 },
                  'aria-label': t('removeRow'),
                  onClick: () => removeCpAnnotation(checkpoint.id, idx),
                }, '×'))))),
          report?.summary && h('p', { className: 'ks-report-summary' }, report.summary),
          stage && h(ReadinessPanel, { target: { type: 'stage', id: stage.id }, compact: true, t }),
          ctx && sessionId && isPending(checkpoint) && stage && h(CheckpointEvidencePacket, { ctx, sessionId, req, stage, t }),
          isPending(checkpoint) && h('p', { className: 'ks-help' },
            t('checkpointBindingLine', { report: checkpoint.reportVersion, content: checkpoint.contentVersion, evidence: checkpoint.evidenceVersion }), ' · ', t('checkpointEffect')),
          isPending(checkpoint) && h('div', { className: 'ks-toolbar' },
            h(Button, { primary: true, disabled: decideDisabled, onClick: () => openDecision(checkpoint, 'approved') }, t('checkpoint.quickApprove')),
            h(Button, { disabled: decideDisabled, onClick: () => openDecision(checkpoint, 'changes_requested') }, t('checkpoint.quickRequestChanges'))),
          h('details', { className: 'ks-tech' }, h('summary', null, t('technicalDetails')), h(Values, { t, pairs: [['field.checkpointId', checkpoint.id], ['field.reportId', checkpoint.reportId], ['field.reportVersion', checkpoint.reportVersion],
            ['contentVersion', checkpoint.contentVersion], ['evidenceVersion', checkpoint.evidenceVersion], ['field.reason', checkpoint.reason], ['field.source', checkpoint.source]] })));
      };
      const reportCard = report => h('article', { className: 'ks-report-card', key: report.id, 'data-ks-object': 'report:' + report.id, tabIndex: -1 },
        h('div', { className: 'ks-artifact-head' },
          h('div', null, h('h3', null, displayStageTitle(req, arr(req.stages).find(stage => stage.id === report.stageId), t)), h('p', { className: 'ks-help' }, storyLabelOf(req, report.stageId, t))),
          h('span', { className: 'ks-meta' }, when(report.createdAt))),
        report.visualBrief && h(StageVisualBriefCard, { brief: report.visualBrief, req, onNavigate, defaultOpen: false, t }),
        report.summary && h('p', { className: 'ks-report-summary' }, report.summary),
        report.results && h('p', { className: 'ks-verification-evidence' }, report.results),
        report.nextSteps && h('p', { className: 'ks-help' }, h('strong', null, t('field.nextSteps') + ': '), report.nextSteps),
        arr(report.artifactIds).length > 0 && h('div', { className: 'ks-meta' }, h('span', null, t('result.heading') + ':'), arr(report.artifactIds).map(id => h('button', { key: id, type: 'button', className: 'ks-linkbtn', onClick: () => onNavigate('evidence', storyScopeOfReport(req, report, id), { type: 'artifact', id }) }, arr(req.artifacts).find(item => item.id === id)?.title || t('result.referenceUnavailable')))),
        arr(report.risks).length > 0 && h('details', { className: 'ks-tech' }, h('summary', null, t('field.risks')),
          h('ul', { className: 'ks-list' }, report.risks.map((risk, index) => h('li', { key: index }, risk)))),
        h('details', { className: 'ks-tech' }, h('summary', null, t('technicalDetails')),
          h(Values, { t, pairs: [['field.reportId', report.id], ['field.reportVersion', report.version], ['contentVersion', report.contentVersion], ['evidenceVersion', report.evidenceVersion],
            ...(report.refreshedFrom ? [['field.refreshedFrom', `${report.refreshedFrom.reportId} v${report.refreshedFrom.version} (content ${report.refreshedFrom.contentVersion}, evidence ${report.refreshedFrom.evidenceVersion})`]] : []),
            ['field.artifactIds', report.artifactIds], ['field.verificationIds', report.verificationIds], ['field.createdAt', report.createdAt]] })));
      const issueCard = issue => h('article', { className: 'ks-report-card', key: issue.id, 'data-ks-object': 'issue:' + issue.id, tabIndex: -1 },
        h('div', { className: 'ks-artifact-head' },
          h('div', null, h('h3', null, issue.title), h('p', { className: 'ks-help' }, storyLabelOf(req, issue.stageId || arr(req.tasks).find(task => task.id === issue.taskId)?.stageId, t))),
          h('span', { className: 'ks-badge ' + (issue.severity === 'blocking' ? 'warning' : '') }, issue.severity === 'blocking' ? t('enum.blocking') : enumLabel(issue.severity, t))),
        issue.detail && h('p', { className: 'ks-report-summary' }, issue.detail),
        h('div', { className: 'ks-meta' }, h(Status, { value: issue.status, t }), issue.owner && h('span', null, t('field.owner') + t('labelSeparator') + shortId(issue.owner))),
        issue.resolution && h('p', { className: 'ks-help' }, t('field.resolution') + ': ' + issue.resolution),
        !issue.resolution && h('div', { className: 'ks-toolbar' }, h(ActionButton, { action: 'resolve_issue', seed: { issueId: issue.id }, locked: ['issueId'], open, disabled: writeDisabled, t })));
      return h('section', { className: 'ks-panel' },
        h('section', { className: 'ks-block' },
          h('div', { className: 'ks-block-head' }, h('h2', null, t('pendingDecision')), h('span', { className: 'ks-meta' }, t('pendingCount', { count: currentCheckpoints.length }))),
          currentCheckpoints.length ? currentCheckpoints.map(checkpointCard) : h('p', { className: 'ks-empty-line' }, t('overview.noRecordedActions'))),
        historicalCheckpoints.length > 0 && h('details', { className: 'ks-block' }, h('summary', null, t('checkpointHistory', { count: historicalCheckpoints.length })),
          historicalCheckpoints.map(checkpointCard)),
        h('details', { className: 'ks-block', open: reports.length > 0 },
          h('summary', null, t('sub.reports') + ' · ' + reports.length),
          h('div', { className: 'ks-toolbar', style: { margin: '6px 0 8px' } }, h(ActionButton, { action: 'report_stage', open, disabled: writeDisabled, t })),
          reports.length ? reports.map(reportCard) : h('p', { className: 'ks-empty-line' }, t('noRows')),
          reports.length > 0 && h('p', { className: 'ks-help' }, t('reportsRequired'))),
        h('details', { className: 'ks-block', open: issues.some(issue => issue.status === 'open') },
          h('summary', null, t('issues') + ' · ' + issues.length),
          h('div', { className: 'ks-toolbar', style: { margin: '6px 0 8px' } }, h(ActionButton, { action: 'record_issue', seed: scope && scope !== '*' ? { storyId: scope } : {}, open, disabled: writeDisabled, t })),
          issues.length ? issues.map(issueCard) : h('p', { className: 'ks-empty-line' }, t('noRows'))),
        h('details', { className: 'ks-block' },
          h('summary', null, t('decisions') + ' · ' + arr(req.decisions).filter(decision => decisionInScope(decision, scope)).length),
          h('div', { className: 'ks-toolbar', style: { margin: '6px 0 8px' } }, h(ActionButton, { action: 'record_decision', seed: scope && scope !== '*' ? { storyIds: [scope] } : {}, open, disabled: writeDisabled, t })),
          arr(req.decisions).filter(decision => decisionInScope(decision, scope)).map(decision => h('article', { className: 'ks-report-card', key: decision.id, 'data-ks-object': 'decision:' + decision.id, tabIndex: -1 },
            h('h3', null, decision.title),
            h(Values, { t, pairs: [['field.reason', decision.reason], ['field.decision', decision.decision], ['field.storyIds', decision.storyIds], ['field.taskIds', decision.taskIds], ['field.createdAt', when(decision.createdAt)]] })))),
        ctx && sessionId && h('details', { className: 'ks-block' },
          h('summary', null, t('learning.title')),
          h('p', { className: 'ks-help' }, t('learning.help')),
          h('div', { className: 'ks-toolbar', style: { margin: '6px 0 8px' } },
            h(Button, { small: true, disabled: proposalState.status === 'loading', onClick: () => void loadLearningProposal() },
              proposalState.status === 'loading' ? t('learning.loading') : t('learning.generate')),
            proposalState.data?.markdown && typeof navigator !== 'undefined' && navigator.clipboard && h(Button, {
              small: true, ghost: true,
              onClick: () => {
                void navigator.clipboard.writeText(proposalState.data.markdown).then(() => {
                  setProposalState(prev => ({ ...prev, copied: true }));
                }).catch(() => {});
              },
            }, proposalState.copied ? t('learning.copied') : t('learning.copy'))),
          proposalState.error && h(ErrorBox, { error: proposalState.error, t }),
          proposalState.data?.markdown && h('pre', { className: 'ks-code' }, proposalState.data.markdown)));
    }
    function DiffCodeSpans({ text, spans, kind, syntaxOn, filePath }) {
      const renderSyntax = (value, keyPrefix) => {
        if (!syntaxOn) return value;
        return highlightCodeLine(value, filePath).map((tok, i) =>
          tok.type === 'plain' ? tok.text : h('span', { key: keyPrefix + ':' + i, className: 'ks-tok-' + tok.type }, tok.text));
      };
      if (!spans || !spans.length) return renderSyntax(text || ' ', 'line');
      return spans.map((span, idx) => span.changed
        ? h('span', { key: idx, className: kind === 'del' ? 'ks-diff-word-del' : 'ks-diff-word-add' }, renderSyntax(span.text, 'w' + idx))
        : h(React.Fragment, { key: idx }, renderSyntax(span.text, 'u' + idx)));
    }

    function DiffFileCard({ filePath, fileDiff, stat, expanded, onToggle, splitMode, syntaxOn, loading, error, untracked, truncated, t, domId }) {
      const [showAll, setShowAll] = React.useState(false);
      const allRows = [];
      for (const hunk of arr(fileDiff?.hunks)) {
        allRows.push({ type: 'hunk', header: hunk.header });
        if (splitMode) {
          for (const pair of pairSideBySideRows(hunk.rows)) allRows.push({ type: 'pair', pair });
        } else {
          for (const row of hunk.rows) allRows.push({ type: 'row', row });
        }
      }
      const limit = showAll ? allRows.length : 200;
      const visibleRows = allRows.slice(0, limit);
      const remaining = Math.max(0, allRows.length - visibleRows.length);
      const metaLines = arr(fileDiff?.headerLines).filter(line => /^(new file mode|deleted file mode|old mode|new mode|rename from |rename to |copy from |copy to |similarity index|dissimilarity index)/.test(line));
      if (!metaLines.length && fileDiff?.oldPath && fileDiff?.newPath && fileDiff.oldPath !== fileDiff.newPath) {
        metaLines.push(`rename from ${fileDiff.oldPath}`, `rename to ${fileDiff.newPath}`);
      }
      const adds = stat ? stat.additions : (fileDiff?.additions ?? 0);
      const dels = stat ? stat.deletions : (fileDiff?.deletions ?? 0);
      return h('article', { className: 'ks-diff-file-card', id: domId },
        h('div', { className: 'ks-diff-file-head' },
          h('button', { type: 'button', className: 'ks-diff-file-toggle', 'aria-expanded': expanded, onClick: onToggle },
            h(Glyph, { name: expanded ? 'down' : 'chevron', size: 13 }),
            h('span', null, filePath)),
          h('div', { className: 'ks-toolbar' },
            (adds > 0 || dels > 0) && h('span', { className: 'ks-meta' },
              adds > 0 && h('span', { className: 'ks-diff-stat-add' }, '+' + adds),
              dels > 0 && h('span', { className: 'ks-diff-stat-del' }, '-' + dels)))),
        expanded && (loading ? h('p', { className: 'ks-help', style: { padding: '8px 10px' } }, t('diff.loadingFile'))
          : error ? h('div', { style: { padding: '8px 10px' } }, h(ErrorBox, { error, t }))
          : fileDiff?.binary || stat?.binary ? h(React.Fragment, null,
              metaLines.length > 0 && h('pre', { className: 'ks-diff-meta' }, metaLines.join('\n')),
              h('p', { className: 'ks-help', style: { padding: '8px 10px' } }, t('diff.binaryFile')))
          : untracked ? h('p', { className: 'ks-help', style: { padding: '8px 10px' } }, t('diff.untrackedFile'))
          : !allRows.length && !metaLines.length ? h('p', { className: 'ks-help', style: { padding: '8px 10px' } }, t('diff.noDiffContent'))
          : h(React.Fragment, null,
              metaLines.length > 0 && h('pre', { className: 'ks-diff-meta' }, metaLines.join('\n')),
              allRows.length > 0 && h('div', { className: 'ks-diff-scroll', role: 'region', 'aria-label': filePath },
                splitMode ? h('table', { className: 'ks-diff-table ks-diff-split' },
                  h('colgroup', null,
                    h('col', { style: { width: '44px' } }), h('col', null),
                    h('col', { style: { width: '44px' } }), h('col', null)),
                  h('tbody', null, visibleRows.map((entry, idx) => {
                    if (entry.type === 'hunk') return h('tr', { key: idx, className: 'ks-diff-row is-hunk' }, h('td', { colSpan: 4 }, entry.header));
                    const { type, left, right, wordDiff } = entry.pair;
                    return h('tr', { key: idx, className: 'ks-diff-row' },
                      h('td', { className: 'ks-diff-gutter' }, left?.oldLine ?? ''),
                      h('td', { className: 'ks-diff-code ks-diff-cell ' + (type === 'change' ? (left ? 'is-del' : 'is-empty') : '') },
                        left ? h(DiffCodeSpans, { text: left.text, spans: wordDiff?.oldSpans, kind: 'del', syntaxOn, filePath }) : ''),
                      h('td', { className: 'ks-diff-gutter' }, right?.newLine ?? ''),
                      h('td', { className: 'ks-diff-code ks-diff-cell ' + (type === 'change' ? (right ? 'is-add' : 'is-empty') : '') },
                        right ? h(DiffCodeSpans, { text: right.text, spans: wordDiff?.newSpans, kind: 'add', syntaxOn, filePath }) : ''));
                  })))
                  : h('table', { className: 'ks-diff-table' },
                    h('colgroup', null,
                      h('col', { style: { width: '44px' } }), h('col', { style: { width: '44px' } }),
                      h('col', { style: { width: '18px' } }), h('col', null)),
                    h('tbody', null, visibleRows.map((entry, idx) => {
                      if (entry.type === 'hunk') return h('tr', { key: idx, className: 'ks-diff-row is-hunk' }, h('td', { colSpan: 4 }, entry.header));
                      const row = entry.row;
                      const sign = row.kind === 'add' ? '+' : row.kind === 'del' ? '-' : ' ';
                      return h('tr', { key: idx, className: 'ks-diff-row is-' + row.kind },
                        h('td', { className: 'ks-diff-gutter' }, row.oldLine ?? ''),
                        h('td', { className: 'ks-diff-gutter' }, row.newLine ?? ''),
                        h('td', { className: 'ks-diff-sign' }, sign),
                        h('td', { className: 'ks-diff-code' }, h(DiffCodeSpans, { text: row.text, kind: row.kind, syntaxOn, filePath })));
                    }))),
                (remaining > 0 || truncated) && h('div', { className: 'ks-toolbar', style: { padding: '6px 10px' } },
                  remaining > 0 && h(Button, { small: true, onClick: () => setShowAll(true) }, t('diff.showMoreLines', { count: remaining })),
                  truncated && h('span', { className: 'ks-help' }, t('diff.truncated', { shown: visibleRows.length, total: allRows.length })))))));
    }

    function CheckpointEvidencePacket({ ctx, sessionId, req, stage, t, inDrawer = false }) {
      const [packet, setPacket] = React.useState({ status: 'idle', diffs: [], error: null });
      const [splitMode, setSplitMode] = React.useState(false);
      const [syntaxOn, setSyntaxOn] = React.useState(true);
      const [expandedFiles, setExpandedFiles] = React.useState(null);
      const [activeChip, setActiveChip] = React.useState(null);
      const [fileDiffs, setFileDiffs] = React.useState({});
      const [drawerOpen, setDrawerOpen] = React.useState(false);
      const baseId = React.useId();
      const fileControllers = React.useRef(new Map());
      React.useEffect(() => () => {
        for (const ac of fileControllers.current.values()) ac.abort();
        fileControllers.current.clear();
      }, [ctx, sessionId, req?.id, req?.revision, stage?.id]);
      React.useEffect(() => {
        if (!ctx || !sessionId || !req?.id || !stage) return undefined;
        const ac = new AbortController();
        setPacket({ status: 'loading', diffs: [], error: null });
        setFileDiffs({});
        setExpandedFiles(null);
        setActiveChip(null);
        rpc(ctx, sessionId, { type: 'query', view: 'diff', requirementId: req.id, ...(stage.storyId ? { storyId: stage.storyId } : {}) }, ac.signal)
          .then(envelope => {
            if (ac.signal.aborted) return;
            const res = assertOK(envelope);
            setPacket({ status: 'ready', diffs: arr(res.diffs), error: null });
          })
          .catch(error => { if (!ac.signal.aborted) setPacket({ status: 'error', diffs: [], error }); });
        return () => ac.abort();
      }, [ctx, sessionId, req?.id, req?.revision, stage?.id]);
      const fetchSingleFile = (item, filePath) => {
        const wsKey = item.workspaceId || item.storyId;
        const cacheKey = wsKey + ':' + filePath;
        if (fileDiffs[cacheKey]?.status === 'loading' || fileDiffs[cacheKey]?.status === 'ready') return;
        fileControllers.current.get(cacheKey)?.abort();
        const ac = new AbortController();
        fileControllers.current.set(cacheKey, ac);
        setFileDiffs(prev => ({ ...prev, [cacheKey]: { status: 'loading' } }));
        rpc(ctx, sessionId, {
          type: 'query', view: 'diff', requirementId: req.id,
          ...(item.storyId ? { storyId: item.storyId } : stage?.storyId ? { storyId: stage.storyId } : {}),
          ...(item.workspaceId ? { workspaceId: item.workspaceId } : {}),
          path: filePath,
        }, ac.signal).then(envelope => {
          if (ac.signal.aborted) return;
          const res = assertOK(envelope);
          const hit = arr(res.diffs)[0];
          if (!hit || hit.error) {
            const msg = hit?.error ? String(hit.error) : t('diff.none');
            setFileDiffs(prev => ({ ...prev, [cacheKey]: { status: 'error', error: uiError('business', 'WORKSPACE_DIFF_FAILED', msg) } }));
            return;
          }
          const parsed = hit.diff ? parseUnifiedDiff(hit.diff)[0] : null;
          setFileDiffs(prev => ({ ...prev, [cacheKey]: { status: 'ready', fileDiff: parsed, untracked: Boolean(hit.untracked), truncated: Boolean(hit.diffTruncated) } }));
        }).catch(error => {
          if (!ac.signal.aborted) setFileDiffs(prev => ({ ...prev, [cacheKey]: { status: 'error', error } }));
        }).finally(() => {
          if (fileControllers.current.get(cacheKey) === ac) fileControllers.current.delete(cacheKey);
        });
      };
      const stageTasks = arr(req?.tasks).filter(task => task.stageId === stage?.id && task.status !== 'cancelled');
      const acceptedTaskCount = stageTasks.filter(task => task.status === 'accepted' && !task.needsReassessment).length;
      const stageTaskById = new Map(arr(req?.tasks).filter(task => task.stageId === stage?.id).map(task => [task.id, task]));
      const stageStory = stage?.storyId ? arr(req?.stories).find(story => story.id === stage.storyId) : null;
      const hostChecks = sortVerificationsForDisplay(arr(req?.verifications).filter(v => (v.basis === 'host_run' || Boolean(v.hostProof))
        && ((v.targetType === 'stage' && v.targetId === stage?.id && v.targetVersion === stage?.contentVersion)
          || (v.targetType === 'task' && stageTaskById.get(v.targetId)?.version === v.targetVersion)
          || (v.targetType === 'story' && stageStory && v.targetId === stageStory.id && v.targetVersion === stageStory.version)
          || (v.targetType === 'requirement' && !stage?.storyId && v.targetId === req?.id && v.targetVersion === req?.version))));
      const hostPassed = hostChecks.filter(v => v.result === 'passed').length;
      const hostGateTone = hostChecks.some(v => v.result === 'failed') ? 'error' : hostPassed === hostChecks.length ? 'success' : 'warning';
      if (!ctx || !sessionId) return null;
      const renderBody = isDrawer => h('div', { className: 'ks-packet' },
        h('div', { className: 'ks-packet-head' },
          h('h4', null, t('diff.packetTitle')),
          h('div', { className: 'ks-toolbar' },
            stageTasks.length > 0 && h('span', { className: 'ks-badge' }, t('diff.taskSummary', { accepted: acceptedTaskCount, total: stageTasks.length })),
            hostChecks.length > 0 && h('span', { className: 'ks-badge ' + hostGateTone },
              h('span', { className: 'ks-dot' }), t('diff.hostChecksSummary', { passed: hostPassed, total: hostChecks.length })),
            !isDrawer && !inDrawer && h(Button, { small: true, ghost: true, onClick: () => setDrawerOpen(true) }, h(Glyph, { name: 'split', size: 13 }), t('diff.openDrawer')),
            isDrawer && h(IconButton, { label: t('drawer.close'), onClick: () => setDrawerOpen(false) }, h(Glyph, { name: 'close', size: 15 })))),
        hostChecks.length > 0 ? h('div', { className: 'ks-packet-host-list', 'aria-label': t('diff.hostChecksTitle') }, hostChecks.map(v => h('div', { className: 'ks-packet-host-row', key: v.id },
          h('div', { className: 'ks-packet-host-top' },
            h('strong', null, v.check),
            h(Status, { value: v.result, t })),
          v.hostProof && h('div', { className: 'ks-proof-line' },
            h('span', null, v.hostProof.command + (arr(v.hostProof.args).length ? ' ' + arr(v.hostProof.args).join(' ') : '')),
            h('span', null, t('verify.exitCode') + ': ' + v.hostProof.exitCode),
            v.hostProof.timedOut && h('span', null, t('verify.timedOut')),
            v.hostProof.gitHead && h('span', null, String(v.hostProof.gitHead).slice(0, 12)),
            h('span', null, t(v.hostProof.gitDirty ? 'verify.dirty' : 'verify.clean')),
            h('span', null, v.hostProof.durationMs + 'ms')),
          v.evidence && h('details', { className: 'ks-tech' },
            h('summary', null, t('diff.output')),
            h('pre', { className: 'ks-code' }, v.evidence)))))
          : h('p', { className: 'ks-help' }, t('diff.noHostChecks')),
        packet.status === 'loading' && h('p', { className: 'ks-help' }, t('diff.loading')),
        packet.status === 'error' && h(ErrorBox, { error: packet.error, t }),
        packet.status === 'ready' && packet.diffs.length === 0 && h('p', { className: 'ks-help' }, t('diff.none')),
        packet.diffs.map(item => {
          const wsKey = item.workspaceId || item.storyId;
          const parsedList = item.diff ? parseUnifiedDiff(item.diff) : [];
          const parsedByPath = new Map(parsedList.map(f => [f.path, f]));
          const statsByPath = new Map(arr(item.fileStats).map(s => [s.path, s]));
          const files = [...new Set([...arr(item.changedFiles), ...parsedList.map(f => f.path)])];
          const totalRows = parsedList.reduce((sum, f) => sum + f.hunks.reduce((s, hk) => s + hk.rows.length, 0), 0);
          const defaultExpanded = file => parsedByPath.has(file) && totalRows <= 120;
          const isExpanded = file => (expandedFiles !== null ? expandedFiles.has(wsKey + ':' + file) : defaultExpanded(file));
          const allExpanded = files.length > 0 && files.every(isExpanded);
          const seedExpanded = prev => new Set(prev || files.filter(defaultExpanded).map(f => wsKey + ':' + f));
          const scopeIdPrefix = (isDrawer ? 'drawer-' : 'inline-') + baseId;
          const selectFile = filePath => {
            const cacheKey = wsKey + ':' + filePath;
            setActiveChip(cacheKey);
            setExpandedFiles(prev => { const next = seedExpanded(prev); next.add(cacheKey); return next; });
            if (item.diffTruncated || !parsedByPath.has(filePath)) {
              fetchSingleFile(item, filePath);
            }
            const targetEl = document.getElementById(scopeIdPrefix + '-' + encodeURIComponent(cacheKey));
            targetEl?.scrollIntoView?.({ block: 'nearest' });
          };
          const toggleFile = filePath => {
            const cacheKey = wsKey + ':' + filePath;
            const willOpen = !isExpanded(filePath);
            setExpandedFiles(prev => {
              const next = seedExpanded(prev);
              if (willOpen) next.add(cacheKey); else next.delete(cacheKey);
              return next;
            });
            if (willOpen && (item.diffTruncated || !parsedByPath.has(filePath))) {
              fetchSingleFile(item, filePath);
            }
          };
          return h('div', { key: wsKey },
            h('div', { className: 'ks-proof-line' },
              item.storyTitle && h('strong', null, item.storyTitle),
              item.branch && h('span', null, item.branch + (item.currentHead ? ' @ ' + String(item.currentHead).slice(0, 12) : '')),
              typeof item.commitsAhead === 'number' && h('span', null, t('diff.commitsAhead', { count: item.commitsAhead })),
              Array.isArray(item.changedFiles) && h('span', null, t('diff.changedFiles', { count: item.changedFiles.length })),
              typeof item.dirty === 'boolean' && h('span', null, t(item.dirty ? 'diff.uncommitted' : 'diff.clean'))),
            files.length > 0 && h('div', { className: 'ks-diff-files', 'aria-label': t('diff.filesChanged') },
              files.map(file => {
                const stat = statsByPath.get(file);
                const cacheKey = wsKey + ':' + file;
                return h('button', {
                  type: 'button',
                  className: 'ks-diff-file-chip',
                  key: cacheKey,
                  'aria-pressed': activeChip === cacheKey,
                  onClick: () => selectFile(file),
                },
                  h('span', null, file),
                  stat && !stat.binary && (stat.additions > 0 || stat.deletions > 0) && h('span', { className: 'ks-meta' },
                    stat.additions > 0 && h('span', { className: 'ks-diff-stat-add' }, '+' + stat.additions),
                    stat.deletions > 0 && h('span', { className: 'ks-diff-stat-del' }, '-' + stat.deletions)));
              })),
            files.length > 0 && h('div', { className: 'ks-diff-toolbar' },
              h('div', { className: 'ks-viewtoggle', role: 'group', 'aria-label': t('diff.showDiff') },
                h('button', { type: 'button', className: 'ks-subtab', 'aria-pressed': !splitMode, onClick: () => setSplitMode(false) }, t('diff.unified')),
                h('button', { type: 'button', className: 'ks-subtab', 'aria-pressed': splitMode, onClick: () => setSplitMode(true) }, t('diff.split'))),
              h('div', { className: 'ks-toolbar' },
                h(Button, { small: true, ghost: !syntaxOn, 'aria-pressed': syntaxOn, onClick: () => setSyntaxOn(v => !v) }, t('diff.syntaxOn')),
                h(Button, { small: true, ghost: true, onClick: () => {
                  if (allExpanded) {
                    setExpandedFiles(prev => {
                      const next = seedExpanded(prev);
                      for (const f of files) next.delete(wsKey + ':' + f);
                      return next;
                    });
                  } else {
                    const next = seedExpanded(expandedFiles);
                    for (const f of files) {
                      const k = wsKey + ':' + f;
                      next.add(k);
                      if (item.diffTruncated || !parsedByPath.has(f)) fetchSingleFile(item, f);
                    }
                    setExpandedFiles(next);
                  }
                } }, t(allExpanded ? 'diff.collapseAll' : 'diff.expandAll')))),
            files.length > 0 ? h('div', { className: 'ks-diff-file-list' }, files.map(file => {
              const cacheKey = wsKey + ':' + file;
              const fetched = fileDiffs[cacheKey];
              const effective = fetched?.status === 'ready' ? fetched.fileDiff : parsedByPath.get(file) || null;
              return h(DiffFileCard, {
                key: cacheKey,
                domId: scopeIdPrefix + '-' + encodeURIComponent(cacheKey),
                filePath: file,
                fileDiff: effective,
                stat: statsByPath.get(file),
                expanded: isExpanded(file),
                onToggle: () => toggleFile(file),
                splitMode,
                syntaxOn,
                loading: fetched?.status === 'loading',
                error: fetched?.error,
                untracked: fetched?.untracked,
                truncated: fetched?.status === 'ready' ? fetched.truncated : (item.diffTruncated && !fetched),
                t,
              });
            })) : (item.stat && h('pre', { className: 'ks-code' }, item.stat)),
            item.error && h('p', { className: 'ks-warnline' }, item.error));
        }));
      return h(React.Fragment, null,
        renderBody(false),
        !inDrawer && h(SlideOverDrawer, { open: drawerOpen, width: 700, minWidth: 440, maxWidth: 960, label: t('diff.packetTitle'), onClose: () => setDrawerOpen(false), t },
          drawerOpen && renderBody(true)));
    }
    function storyScopeOfReport(req, report, artifactId) {
      const artifact = arr(req?.artifacts).find(row => row.id === artifactId);
      const stage = arr(req?.stages).find(row => row.id === report?.stageId || row.id === artifact?.stageId);
      return artifact?.storyId || stage?.storyId || '';
    }
    function storyLabelOf(req, stageId, t) {
      const stage = arr(req?.stages).find(row => row.id === stageId);
      if (!stage) return '';
      return stage.storyId ? arr(req.stories).find(story => story.id === stage.storyId)?.title || stage.storyId : t('sharedStages');
    }
    function IntegrationView({ req, scope, open, disabled, t }) {
      const workspaces = arr(req.workspaces).filter(workspace => scope === '*' || workspace.storyId === scope || arr(req.stories).some(story => story.id === scope && story.workspaceId === workspace.id));
      const integrations = arr(req.integrations).filter(integration => scope === '*' || (integration.storyId || '') === scope);
      return h('section', { className: 'ks-panel' },
        h('details', { className: 'ks-block', open: true },
          h('summary', null, t('workspaces') + ' · ' + workspaces.length),
          h('div', { className: 'ks-toolbar', style: { margin: '6px 0 8px' } }, h(ActionButton, { action: 'bind_workspace', seed: scope && scope !== '*' ? { storyId: scope } : {}, open, disabled, t })),
          workspaces.length ? workspaces.map(workspace => h('article', { className: 'ks-report-card', key: workspace.id, 'data-ks-object': 'workspace:' + workspace.id, tabIndex: -1 },
            h('h3', null, workspace.path),
            h('div', { className: 'ks-meta' }, workspace.branch && h('span', null, workspace.branch), workspace.head && h('span', null, workspace.head.slice(0, 12))),
            h('details', { className: 'ks-tech' }, h('summary', null, t('technicalDetails')), h(Values, { t, pairs: [['field.id', workspace.id], ['field.storyId', workspace.storyId], ['field.repository', workspace.repository], ['field.branch', workspace.branch], ['field.head', workspace.head], ['field.verifiedAt', workspace.verifiedAt]] }))))
            : h('p', { className: 'ks-empty-line' }, t('noRows')),
          h('p', { className: 'ks-help' }, t('integrationHint'))),
        h('details', { className: 'ks-block', open: integrations.length > 0 },
          h('summary', null, t('integration') + ' · ' + integrations.length),
          h('div', { className: 'ks-toolbar', style: { margin: '6px 0 8px' } }, h(ActionButton, { action: 'queue_integration', seed: scope && scope !== '*' ? { storyId: scope } : {}, open, disabled, t })),
          integrations.length ? integrations.map(integration => h('article', { className: 'ks-report-card', key: integration.id, 'data-ks-object': 'integration:' + integration.id, tabIndex: -1 },
            h('div', { className: 'ks-artifact-head' }, h('h3', null, integration.targetBranch || integration.id), h(Status, { value: integration.status, t })),
            h(Values, { t, pairs: [['field.id', integration.id], ['field.storyId', integration.storyId], ['version', integration.version], ['field.sourceCommit', integration.sourceCommit], ['field.targetBranch', integration.targetBranch],
              ['field.targetCommit', integration.targetCommit], ['field.targetTree', integration.targetTree], ['field.verificationIds', integration.verificationIds], ['field.verifiedAt', integration.verifiedAt], ['field.reason', integration.reason]] }),
            h('div', { className: 'ks-toolbar' }, h(ActionButton, { action: 'record_integration', seed: { integrationId: integration.id }, locked: ['integrationId'], open, disabled, t }))))
            : h('p', { className: 'ks-empty-line' }, t('noRows'))));
    }
    function HistoryView({ ctx, sessionId, req, t }) {
      const [page, setPage] = React.useState({ history: [], total: 0, hasMore: false, nextOffset: 0, loaded: false });
      const [busy, setBusy] = React.useState(false);
      const [error, setError] = React.useState(null);
      const sequence = React.useRef(0);
      const currentController = React.useRef(null);
      const pageRef = React.useRef(page);
      const id = req.id, revision = req.revision;
      const load = React.useCallback(async append => {
        const turn = ++sequence.current;
        currentController.current?.abort();
        const ac = new AbortController();
        currentController.current = ac;
        setBusy(true); setError(null);
        try {
          const envelope = await rpc(ctx, sessionId, { type: 'query', view: 'history', requirementId: id, offset: append ? pageRef.current.nextOffset : 0, limit: 50 }, ac.signal);
          if (ac.signal.aborted || turn !== sequence.current) return;
          const result = assertOK(envelope);
          if (!Array.isArray(result.history) || typeof result.hasMore !== 'boolean' || !Number.isFinite(result.total)) throw uiError('protocol', 'INVALID_HISTORY', 'err.historyPagination');
          const next = { ...result, history: append ? [...pageRef.current.history, ...result.history] : result.history, loaded: true };
          pageRef.current = next; setPage(next);
        } catch (failure) { if (!ac.signal.aborted && turn === sequence.current) setError(failure); }
        finally { if (!ac.signal.aborted && turn === sequence.current) setBusy(false); }
      }, [ctx, sessionId, id, revision]);
      React.useEffect(() => { void load(false); return () => currentController.current?.abort(); }, [load]);
      return h('section', { className: 'ks-panel' },
        h('div', { className: 'ks-block-head' }, h('h2', null, t('history')), h(Button, { small: true, disabled: busy, onClick: () => void load(false) }, t('refresh'))),
        h(ErrorBox, { error, t }), busy && h('p', { className: 'ks-help', role: 'status' }, t('loading')),
        !page.history.length && !busy ? h(Empty, { t }, t(page.loaded ? 'noRows' : 'notAvailable')) : page.history.map((record, index) => h('article', { className: 'ks-report-card', key: record.id || record.revision + ':' + index },
          h('div', { className: 'ks-artifact-head' },
            h('h3', null, historyActionLabel(record.action, t)),
            h('span', { className: 'ks-meta' }, h('span', null, when(record.at)), h('span', null, '#' + record.revision))),
          h('div', { className: 'ks-meta' }, h('span', null, actorLabel(record.actor, t)), h('span', null, t('history.object') + t('labelSeparator') + historyEntityLabel(record, t)),
            typeof record.reason === 'string' && record.reason && h('span', null, record.reason)),
          h('details', { className: 'ks-tech' }, h('summary', null, t('details')), h('pre', { className: 'ks-code' }, pretty(record))))),
        h('div', { className: 'ks-toolbar', style: { marginTop: 8 } }, page.loaded && h('span', { className: 'ks-help' }, t('loaded', { loaded: page.history.length, total: page.total })),
          page.hasMore && h(Button, { small: true, disabled: busy || !Number.isFinite(page.nextOffset), onClick: () => void load(true) }, t('loadMore'))));
    }
    function AdvancedChooser({ ctx, sessionId, req, capabilities, open, disabled, t }) {
      const [expanded, setExpanded] = React.useState(false);
      const [contracts, setContracts] = React.useState([]);
      const [error, setError] = React.useState(null);
      const [action, setAction] = React.useState('');
      const identity = React.useId();
      React.useEffect(() => {
        if (!expanded || !sessionId) return undefined;
        const ac = new AbortController();
        setError(null); setContracts([]); setAction('');
        void rpc(ctx, sessionId, { type: 'query', view: 'contract' }, ac.signal).then(envelope => {
          if (ac.signal.aborted) return;
          const result = assertOK(envelope);
          if (!Array.isArray(result.contracts)) throw uiError('protocol', 'INVALID_CONTRACTS', 'err.actionDirectory');
          setContracts(result.contracts.filter(item => typeof item.action === 'string' && !item.action.startsWith('_') && (req ? item.action !== 'create_requirement' : item.action === 'create_requirement')));
        }).catch(failure => { if (!ac.signal.aborted) setError(failure); });
        return () => ac.abort();
      }, [ctx, sessionId, req?.id, expanded]);
      const seedFor = action => action === 'set_archived' ? { archived: !req?.archive?.archivedAt, reason: '' }
        : action === 'set_paused' ? { paused: req?.status !== 'paused', reason: '' }
          : action === 'cancel_requirement' ? { archive: false, reason: '' }
            : action === 'transfer_leader' ? { newSessionId: sessionId, reason: '' } : {};
      const permitted = action => actionPermitted(capabilities, action, seedFor(action), req);
      const picker = h('div', { className: 'ks-field' },
        h('label', { htmlFor: identity, className: 'ks-label' }, t('action')),
        h('select', { id: identity, value: action, disabled, onChange: event => setAction(event.target.value) },
          h('option', { value: '' }, t('choose')),
          contracts.map(item => h('option', { key: item.action, value: item.action, disabled: !permitted(item.action) }, t('action.' + item.action)))),
        h(Button, { small: true, disabled: disabled || !action || !permitted(action), onClick: () => open(action, seedFor(action), { advanced: true }) }, t('edit')));
      return h('details', { className: 'ks-tech', style: { marginTop: 14 }, onToggle: event => setExpanded(event.currentTarget.open) },
        h('summary', null, t('advanced')),
        h('div', { className: 'ks-inline-editor' },
          h('p', { className: 'ks-help' }, t('advancedHint')),
          h(ErrorBox, { error, t }),
          picker));
    }
    function ProjectOverview({ req, scope, onNavigate, onTasks, canDecide, t, readiness = null, acceptedCounts = null,
      expandedStories = [], storyReads = {}, onToggleStory = null, reloadStory = null,
      ctx = null, sessionId = null, canAutopilot = false, onRefresh = null }) {
      const facts = overviewFacts(req, scope);
      const attention = facts.attentionTasks.length + facts.submittedTasks.length + facts.attentionStages.length + facts.checkpoints.length + facts.issues.length;
      const running = facts.tasks.filter(task => ['running', 'dispatching', 'cancelling'].includes(task.status)).length;
      const submitted = facts.submittedTasks.length;
      const storyTitle = id => (arr(req.stories).find(story => story.id === id) || {}).title || t('sharedStages');
      const summarize = rows => rows.slice(0, 3).map(item => item.title).join(' · ') + (rows.length > 3 ? ' …' : '');
      const summarizeTasks = rows => rows.slice(0, 2).map(task => [task.title, storyTitle(task.storyId),
        taskAttentionReason(req, task) ? t(taskAttentionReason(req, task)) : ''].filter(Boolean).join(' · ')).join(' | ');
      const groups = [];
      for (const stage of facts.stages) {
        const key = stage.storyId || '';
        let group = groups.find(row => row.key === key);
        if (!group) { group = { key, stages: [] }; groups.push(group); }
        group.stages.push(stage);
      }
      const active = facts.stages.filter(stage => stage.status === 'active');
      const focusRow = ({ key, title, detail, action, onClick, primary = false }) => h('div', { className: 'ks-focus-row', key },
        h('span', { className: 'ks-grow' }, h('strong', null, title), detail && h('p', { className: 'ks-help' }, detail)),
        action && h(Button, { small: true, primary, onClick }, action));
      const metrics = [
        { key: 'attention', label: t('overview.needsAction'), value: attention, focus: 'attention', tone: attention > 0 ? 'attention' : '' },
        { key: 'running', label: t('lane.running'), value: running, focus: 'running', tone: '' },
        { key: 'submitted', label: t('lane.submitted'), value: submitted, focus: 'submitted', tone: '' },
        { key: 'accepted', label: t('lane.accepted'), value: acceptedCounts && acceptedCounts.total > 0 ? acceptedCounts.accepted + ' / ' + acceptedCounts.total : '—',
          title: acceptedCounts && acceptedCounts.total > 0 ? t('readiness.acceptedCount', acceptedCounts)
            : acceptedCounts ? t('overview.storyNoTasks') : t('readiness.countsUnavailable'), focus: 'accepted', tone: '' },
      ];
      const focus = h('section', { className: 'ks-focus' + (attention === 0 ? ' ks-focus-empty' : ''), 'aria-label': t('overview.needsAction') },
        h('div', { className: 'ks-focus-head' }, h('h2', null, t('overview.needsAction')), attention > 0 && h('span', { className: 'ks-pill warn' }, attention)),
        facts.checkpoints.map(checkpoint => {
          const stage = facts.stages.find(item => item.id === checkpoint.stageId);
          return focusRow({ key: checkpoint.id, primary: true,
            title: t(canDecide ? 'overview.yourConfirmation' : 'overview.waitingConfirmation'),
            detail: [displayStageTitle(req, stage, t), stage?.storyId ? storyTitle(stage.storyId) : ''].filter(Boolean).join(' · '),
            action: t('overview.viewConfirmation'), onClick: () => onNavigate('reports', stage?.storyId || '', { type: 'checkpoint', id: checkpoint.id }) });
        }),
        facts.attentionTasks.length > 0 && focusRow({ key: 'attention-tasks',
          title: t('overview.attentionCount', { count: facts.attentionTasks.length }),
          detail: summarizeTasks(facts.attentionTasks), action: t('overview.checkAttention'), onClick: () => onTasks('attention') }),
        facts.submittedTasks.length > 0 && focusRow({ key: 'submitted-tasks',
          title: t('overview.reviewCount', { count: facts.submittedTasks.length }),
          detail: summarizeTasks(facts.submittedTasks), action: t('overview.reviewTasks'), onClick: () => onTasks('submitted') }),
        facts.attentionStages.map(stage => {
          const reason = stageAttentionReason(req, stage);
          return focusRow({ key: stage.id, title: displayStageTitle(req, stage, t),
            detail: [t(reason), stage.storyId ? storyTitle(stage.storyId) : ''].filter(Boolean).join(' · '),
            action: t(reason === 'overview.stageReassessment' ? 'overview.viewStages' : 'overview.updateReport'),
            onClick: () => onNavigate(reason === 'overview.stageReassessment' ? 'stages' : 'reports', stage.storyId || '') });
        }),
        facts.issues.map(issue => focusRow({ key: issue.id, title: issue.title, detail: enumLabel(issue.severity, t),
          action: t('overview.viewIssue'), onClick: () => onNavigate('reports', scope) })),
        attention === 0 && h('p', { className: 'ks-empty-line' }, t('overview.noRecordedActions')));
      const factsBand = h('section', { className: 'ks-facts', 'aria-label': t('overview.facts') }, metrics.map(metric => h('button', {
        key: metric.key, type: 'button', className: 'ks-fact', 'data-tone': metric.tone, title: metric.title, onClick: () => onTasks(metric.focus) },
        h('span', { className: 'ks-fact-value' }, metric.value), h('span', { className: 'ks-fact-label' }, metric.label))));
      const results = facts.recentArtifacts;
      const readingStories = scope === '' ? [] : arr(req?.stories).filter(story => scope === '*' || story.id === scope);
      const sharedStages = facts.stages.filter(stage => stage.storyId == null);
      const pendingLabels = row => {
        const parts = [];
        if (row.open.length) parts.push(t('overview.storyPendingConfirm', { count: row.open.length }));
        if (row.submitted.length) parts.push(t('overview.storyPendingReview', { count: row.submitted.length }));
        if (row.attention.length) parts.push(t('overview.storyPendingAttention', { count: row.attention.length }));
        if (row.unknown.length) parts.push(t('overview.storyPendingUnknown', { count: row.unknown.length }));
        if (row.reassessment.length) parts.push(t('overview.storyPendingReassessment', { count: row.reassessment.length }));
        if (row.staleReports.length) parts.push(t('overview.storyPendingStaleReport', { count: row.staleReports.length }));
        if (row.issues.length) parts.push(t('overview.storyPendingIssues', { count: row.issues.length }));
        return parts.length ? parts.join(' · ') : t('overview.storyNoPending');
      };
      const reasonLabel = reason => !reason ? '' : t(own(MESSAGES, reason.reasonKey) ? reason.reasonKey : 'readiness.reasonUnknown');
      const readingLine = (key, value, muted) => h('p', { className: 'ks-story-line' },
        h('span', { className: 'ks-story-line-label' }, t(key)), h('span', { className: 'ks-story-line-value' + (muted ? ' ks-help' : '') }, value));
      const storyRow = story => {
        const row = storyReadingFacts(req, story, readiness);
        const read = storyReads[story.id] || null;
        const expanded = Array.isArray(expandedStories) && expandedStories.includes(story.id);
        const toggleId = 'ks-story-toggle-' + story.id, panelId = 'ks-story-panel-' + story.id;
        const countsText = row.counts ? (row.counts.total > 0 ? t('overview.storyAcceptedCount', row.counts) : t('overview.storyNoTasks'))
          : t('overview.storyCountsUnavailable');
        const pending = pendingLabels(row);
        const latest = row.artifacts[0] || null;
        const latestContext = latest ? artifactRecordContext(req, latest).history : null;
        const factFor = (type, id) => arr(read?.facts).find(item => item.targetType === type && item.targetId === id);
        return h('article', { className: 'ks-story-reader-row' + (expanded ? ' ks-expanded' : ''), key: story.id,
          id: 'ks-story-reader-' + story.id, 'data-ks-object': 'story:' + story.id, 'data-ks-story-reader': story.id, tabIndex: -1 },
          h('div', { className: 'ks-story-reader-head' },
            h('button', { type: 'button', className: 'ks-card-title ks-story-toggle', id: toggleId, 'aria-expanded': expanded, 'aria-controls': panelId,
              onClick: () => onToggleStory?.(story.id) },
              h('span', { className: 'ks-story-chevron', 'aria-hidden': true }, h(Glyph, { name: 'chevron', size: 14 })),
              story.title),
            h('span', { className: 'ks-badge' }, t(story.required ? 'required' : 'optional')),
            h(Status, { kind: 'story', value: story.status, t }),
            h('span', { className: 'ks-story-count', title: countsText }, countsText)),
          readingLine('overview.storyStageLabel', row.current.length
            ? row.current.slice(0, 2).map(stage => displayStageTitle(req, stage, t)).join(' · ') + (row.current.length > 2 ? ' …' : '')
            : t('overview.storyNoActiveStage'), !row.current.length),
          readingLine('overview.storyResultLabel', latest
            ? h(React.Fragment, null, latest.title, ' · ', t(latestContext || 'result.registered'))
            : t('overview.storyNoResults'), !latest),
          readingLine('overview.storyPendingLabel', pending, pending === t('overview.storyNoPending')),
          h('div', { className: 'ks-toolbar ks-story-actions' },
            h(Button, { small: true, id: 'ks-story-stages-' + story.id, onClick: () => onNavigate('stages', story.id) }, t('overview.storyStages')),
            h(Button, { small: true, id: 'ks-story-tasks-' + story.id, onClick: () => onNavigate('tasks', story.id) }, t('overview.storyTasks')),
            h(Button, { small: true, id: 'ks-story-results-' + story.id, onClick: () => onNavigate('evidence', story.id) }, t('overview.storyAllResults')),
            latest && h(Button, { small: true, ghost: true, id: 'ks-story-latest-' + story.id, 'data-ks-story-result': latest.id,
              onClick: () => onNavigate('evidence', story.id, { type: 'artifact', id: latest.id }) }, t('overview.storyResultEntry'))),
          expanded && h('div', { className: 'ks-story-reader-panel', id: panelId, role: 'group', 'aria-labelledby': toggleId },
            !read || read.status === 'loading' ? h('p', { className: 'ks-help' }, t('overview.storyReadingLoading'))
              : read.status === 'ready' ? h(React.Fragment, null,
                h('div', { className: 'ks-story-panel-group' },
                  h('h4', null, t('overview.storyStages')),
                  row.stages.length ? row.stages.map(stage => {
                    const fact = factFor('stage', stage.id);
                    return h('div', { className: 'ks-story-panel-row', key: stage.id, 'data-ks-story-stage': stage.id },
                      h('span', { className: 'ks-grow' }, h('strong', null, displayStageTitle(req, stage, t)),
                        h('p', { className: 'ks-help' }, t('stageStatus.' + stage.status),
                          fact?.facts?.requiresUserConfirmation ? ' · ' + t('overview.storyNeedsConfirm') : '',
                          stage.status !== 'pending' && fact?.facts?.reportCurrent === false ? ' · ' + t('overview.stageReportStale') : '')),
                      h(Button, { small: true, id: 'ks-story-stage-' + stage.id, onClick: () => onNavigate('stages', story.id, { type: 'stage', id: stage.id }) }, t('overview.storyOpenStage')));
                  }) : h('p', { className: 'ks-empty-line' }, t('overview.storyNoStages'))),
                h('div', { className: 'ks-story-panel-group' },
                  h('h4', null, t('overview.storyTasks')),
                  row.tasks.length ? row.tasks.map(task => {
                    const fact = factFor('task', task.id);
                    const reason = taskAttentionReason(req, task);
                    return h('div', { className: 'ks-story-panel-row', key: task.id, 'data-ks-story-task': task.id },
                      h('span', { className: 'ks-grow' }, h('strong', null, task.title),
                        h('p', { className: 'ks-help' }, fact ? t(fact.facts.acceptedCurrent ? 'readiness.acceptedCurrent' : 'readiness.acceptanceNotCurrent') : t('readiness.countsUnavailable'),
                          reason ? ' · ' + t(reason) : '', fact?.facts?.acceptanceReason ? ' · ' + reasonLabel(fact.facts.acceptanceReason) : '')),
                      h('span', { className: 'ks-meta' }, h(Status, { kind: 'task', value: task.status, t })),
                      h(Button, { small: true, id: 'ks-story-task-' + task.id, onClick: () => onNavigate('tasks', story.id, { type: 'task', id: task.id }) }, t('overview.storyOpenTask')));
                  }) : h('p', { className: 'ks-empty-line' }, t('overview.storyNoTaskRows'))),
                h('div', { className: 'ks-story-panel-group' },
                  h('h4', null, t('overview.storyResults')),
                  row.artifacts.length ? row.artifacts.slice(0, 3).map(artifact => {
                    const context = artifactRecordContext(req, artifact).history;
                    return h('div', { className: 'ks-story-panel-row', key: artifact.id, 'data-ks-story-result': artifact.id },
                      h('span', { className: 'ks-grow' }, h('strong', null, artifact.title), h('p', { className: 'ks-help' }, t(context || 'result.registered'))),
                      h(Button, { small: true, id: 'ks-story-artifact-' + artifact.id, onClick: () => onNavigate('evidence', story.id, { type: 'artifact', id: artifact.id }) }, t('viewTarget')));
                  }) : h('p', { className: 'ks-empty-line' }, t('overview.storyNoResults'))))
              : h('div', null,
                h('p', { className: 'ks-warnline' }, t(read.status === 'unavailable' ? 'overview.storyReadingUnavailable'
                  : read.status === 'stale' ? 'overview.storyReadingStale' : 'overview.storyReadingFailed')),
                reloadStory && h(Button, { small: true, onClick: () => reloadStory(story.id) }, t('overview.storyReadingRetry')))));
      };
      const storyReader = h('section', { className: 'ks-block ks-story-reader', 'aria-label': t('overview.storyReading') },
        h('div', { className: 'ks-block-head' }, h('h2', null, t('overview.storyReading')), h('span', { className: 'ks-meta' }, t('overview.storyReadingHelp'))),
        sharedStages.length > 0 && h('div', { className: 'ks-story-shared' },
          h('p', { className: 'ks-help' }, t('overview.sharedStagesOnce')),
          h('div', { className: 'ks-toolbar' }, sharedStages.map(stage => h(Button, { key: stage.id, small: true, id: 'ks-story-shared-' + stage.id, 'data-ks-story-shared-stage': stage.id,
            onClick: () => onNavigate('stages', '', { type: 'stage', id: stage.id }) },
            displayStageTitle(req, stage, t) + ' · ' + t('stageStatus.' + stage.status))))),
        readingStories.length ? h('div', { className: 'ks-story-reader-list' }, readingStories.map(storyRow))
          : h('p', { className: 'ks-empty-line' }, t('overview.noStories')));
      return h('section', { className: 'ks-overview', 'aria-label': t('projectOverview') },
        ctx && sessionId && h(AutopilotBar, { ctx, sessionId, req, scope, canAutopilot, onRefresh, t }),
        focus,
        factsBand,
        storyReader,
        h('section', { className: 'ks-block' },
          h('div', { className: 'ks-block-head' }, h('h2', null, t('stages')), h(Button, { small: true, onClick: () => onNavigate('stages', scope) }, t('overview.viewStages'))),
          h('p', { className: 'ks-help', style: { margin: '-2px 0 6px' } }, t('pipelineHelp')),
          groups.length ? h('div', { className: 'ks-pipe' }, groups.map(group => h('div', { className: 'ks-pipe-group', key: group.key || 'shared' },
            h('div', { className: 'ks-pipe-label' }, group.key ? h(StoryName, { req, storyId: group.key, t }) : t('sharedStages')),
            h('div', { className: 'ks-pipe-steps' }, group.stages.map((stage, index) => {
              const reason = stageAttentionReason(req, stage);
              const flowing = stage.status === 'active' || group.stages[index - 1]?.status === 'active';
              return h(React.Fragment, { key: stage.id },
                index > 0 && h('span', { className: 'ks-pipe-arrow' + (flowing ? ' is-flowing' : ''), 'aria-hidden': true }, h(Glyph, { name: 'chevron', size: 12 })),
                h('button', { type: 'button', className: 'ks-step', 'data-state': stage.status,
                  title: [t('stageStatus.' + stage.status) || stage.status, reason ? t(reason) : ''].filter(Boolean).join(' · '),
                  onClick: () => onNavigate('stages', group.key) },
                  h('span', { className: 'ks-step-dot' }), displayStageTitle(req, stage, t), h('span', { className: 'ks-step-status' }, t('stepStatus.' + stage.status))));
            })))))
            : h('p', { className: 'ks-empty-line' }, t('overview.noStages'))),
        h('section', { className: 'ks-block' },
          h('div', { className: 'ks-block-head' }, h('h2', null, t('overview.currentWork')), h(Button, { small: true, onClick: () => onTasks('*') }, t('overview.viewTasks'))),
          active.length ? h('div', null, active.map(stage => {
            const rows = facts.tasks.filter(task => task.stageId === stage.id);
            const known = rows.map(task => arr(readiness?.facts).find(item => item.targetType === 'task' && item.targetId === task.id))
              .filter(item => typeof item?.facts?.acceptedCurrent === 'boolean');
            return h('div', { className: 'ks-work-row', key: stage.id },
              h('span', { className: 'ks-grow' }, h('strong', null, displayStageTitle(req, stage, t)), h('p', { className: 'ks-help' }, stage.storyId ? h(StoryName, { req, storyId: stage.storyId, t }) : t('sharedStages'))),
              rows.length > 0 && h('span', { className: 'ks-help' }, known.length === rows.length
                ? t('overview.stageAcceptedCount', { accepted: known.filter(item => item.facts.acceptedCurrent).length, total: rows.length })
                : t('readiness.countsUnavailable')),
              h(Status, { kind: 'stage', value: stage.status, t }));
          })) : h('p', { className: 'ks-empty-line' }, t('overview.noActiveStage')),
          facts.heldTasks.length > 0 && h('p', { className: 'ks-help' }, t('overview.heldCount', { count: facts.heldTasks.length }))),
        h('section', { className: 'ks-block' },
          h('div', { className: 'ks-block-head' }, h('h2', null, t('overview.recentResults')), h(Button, { small: true, onClick: () => onNavigate('evidence', scope) }, t('overview.viewResults'))),
          results.length ? results.map(artifact => h('div', { className: 'ks-result-row', key: artifact.id },
            h('div', { className: 'ks-result-main' }, h('p', { className: 'ks-result-title' }, artifact.title),
              h('p', { className: 'ks-result-note' }, artifactRecordContext(req, artifact).history ? t(artifactRecordContext(req, artifact).history) : t('result.registered'))),
            h(Button, { small: true, onClick: () => onNavigate('evidence', scope) }, t('viewTarget'))))
            : h('p', { className: 'ks-empty-line' }, t('overview.noResults'))));
    }
    function AutopilotBar({ ctx, sessionId, req, scope, canAutopilot, onRefresh, t }) {
      const [conductor, setConductor] = React.useState(null);
      const [busy, setBusy] = React.useState(false);
      const [stopping, setStopping] = React.useState(false);
      const [error, setError] = React.useState(null);
      const mounted = React.useRef(true);
      const wasRunning = React.useRef(false);
      React.useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
      }, []);
      const fetchConductor = React.useCallback((signal) => {
        if (!ctx || !sessionId || !req?.id) return Promise.resolve();
        return rpc(ctx, sessionId, { type: 'query', view: 'conductor', requirementId: req.id }, signal)
          .then(envelope => {
            if (signal?.aborted || !mounted.current) return;
            const next = assertOK(envelope).conductor || null;
            setConductor(next);
            const nowRunning = next?.status === 'running';
            if (wasRunning.current && !nowRunning) onRefresh?.();
            wasRunning.current = nowRunning;
          })
          .catch(() => {});
      }, [ctx, sessionId, req?.id, onRefresh]);
      React.useEffect(() => {
        if (!ctx || !sessionId || !req?.id) return undefined;
        const ac = new AbortController();
        void fetchConductor(ac.signal);
        return () => ac.abort();
      }, [ctx, sessionId, req?.id, req?.revision, fetchConductor]);
      const running = busy || conductor?.status === 'running';
      React.useEffect(() => {
        if (!running || !ctx || !sessionId || !req?.id) return undefined;
        const ac = new AbortController();
        const timer = setInterval(() => { void fetchConductor(ac.signal); }, 2000);
        return () => { clearInterval(timer); ac.abort(); };
      }, [running, ctx, sessionId, req?.id, fetchConductor]);
      if (!ctx || !sessionId || !req) return null;
      const startAutopilot = async () => {
        if (running || !canAutopilot) return;
        setBusy(true); setError(null);
        try {
          // Do not tie autopilot lifecycle to tab-unmount; users explicitly stop via autopilot_stop.
          const envelope = await rpc(ctx, sessionId, {
            type: 'run', action: 'autopilot', requirementId: req.id,
            data: { ...(scope && scope !== '*' ? { storyId: scope } : {}), mode: 'until_checkpoint' },
          }, new AbortController().signal);
          const res = assertOK(envelope);
          if (mounted.current) {
            if (res.conductor) {
              setConductor(res.conductor);
              wasRunning.current = res.conductor.status === 'running';
            }
            onRefresh?.();
          }
        } catch (failure) {
          if (mounted.current) setError(failure);
        } finally {
          if (mounted.current) setBusy(false);
        }
      };
      const stopAutopilot = async () => {
        if (stopping || !canAutopilot) return;
        setStopping(true); setError(null);
        try {
          const envelope = await rpc(ctx, sessionId, { type: 'run', action: 'autopilot_stop', requirementId: req.id, data: {} }, new AbortController().signal);
          const res = assertOK(envelope);
          if (mounted.current && res.conductor) setConductor(res.conductor);
          await fetchConductor(new AbortController().signal);
        } catch (failure) {
          if (mounted.current) setError(failure);
        } finally {
          if (mounted.current) setStopping(false);
        }
      };
      const stopLabel = conductor?.stopReason && own(MESSAGES, 'autopilot.stopReason.' + conductor.stopReason)
        ? t('autopilot.stopReason.' + conductor.stopReason) : conductor?.stopReason || null;
      const stopTone = conductor?.stopReason === 'waiting_checkpoint' || conductor?.stopReason === 'needs_review' ? 'warning'
        : ['verification_failed', 'failed', 'review_changes_requested'].includes(conductor?.stopReason) ? 'error'
        : conductor?.stopReason === 'delivered' ? 'success' : running ? 'info' : '';
      const pipeline = autopilotPipelineSteps(conductor, req, scope);
      return h('section', { className: 'ks-autopilot-bar', 'aria-label': t('autopilot.title') },
        h('div', { className: 'ks-autopilot-head' },
          h('div', { className: 'ks-toolbar' },
            h('h2', null, t('autopilot.title')),
            stopLabel && h('span', { className: 'ks-badge' + (stopTone ? ' ' + stopTone : '') }, h('span', { className: 'ks-dot' }), stopLabel),
            conductor?.stepsCompleted > 0 && h('span', { className: 'ks-meta' }, t('autopilot.steps', { count: conductor.stepsCompleted }))),
          h('div', { className: 'ks-toolbar' },
            !running ? h(Button, { primary: true, small: true, disabled: !canAutopilot, onClick: startAutopilot }, t('autopilot.run'))
              : h(Button, { danger: true, small: true, disabled: stopping || !canAutopilot, onClick: stopAutopilot }, t(stopping ? 'autopilot.stopping' : 'autopilot.stop')))),
        h('ol', { className: 'ks-pipeline', 'aria-label': t('autopilot.pipeline') },
          pipeline.map(step => h('li', {
            key: step.key, className: 'ks-pipeline-step', 'data-phase': step.key, 'data-state': step.state,
            'aria-current': step.state === 'active' || step.state === 'waiting' ? 'step' : undefined,
          },
            h('span', { className: 'ks-pipeline-dot', 'aria-hidden': 'true' }),
            h('span', null, t('autopilot.phase.' + step.key)),
            h('span', { className: 'ks-sr-only' }, ' (' + t('autopilot.state.' + step.state) + ')')))),
        h('p', { className: 'ks-help' }, running ? t('autopilot.running')
          : conductor?.message && conductor?.status !== 'idle' ? conductor.message : t('autopilot.idle')),
        error && h(ErrorBox, { error, t, onClear: () => setError(null) }),
        arr(conductor?.trace).length > 0 && h('details', { className: 'ks-tech' },
          h('summary', null, t('autopilot.trace') + ' (' + conductor.trace.length + ')'),
          h('ul', { className: 'ks-list' }, conductor.trace.slice(-8).reverse().map((item, idx) =>
            h('li', { key: idx }, (item.at ? when(item.at) + ' · ' : '') + item.detail)))));
    }
    function deliveryLabel(delivery, t) {
      if (!delivery) return t('notRecorded');
      const kind = own(MESSAGES, 'enum.' + delivery.kind) ? t('enum.' + delivery.kind) : delivery.kind || t('notRecorded');
      return kind + ' · ' + (delivery.target || t('notRecorded'));
    }
    function DeliveryRecord({ req, t }) {
      if (req.status !== 'delivered' && !req.deliveryResult) return null;
      const result = req.deliveryResult;
      return h('section', { className: 'ks-block', 'aria-label': t('deliveryRecord') },
        h('div', { className: 'ks-block-head' }, h('h2', null, t('deliveryRecord')), h(Status, { value: req.status, kind: 'requirement', t })),
        h('article', { className: 'ks-story-card' },
          h('div', { className: 'ks-story-head' }, h('h3', null, deliveryLabel(req.delivery, t)),
            result?.deliveredAt && h('span', { className: 'ks-meta' }, when(result.deliveredAt))),
          h('span', { className: 'ks-stage-state', 'data-state': result ? 'done' : 'pending' }, h('span', { className: 'ks-stage-dot', 'aria-hidden': 'true' }), t(result ? 'deliveryRecorded' : 'deliveryPlanned')),
          result?.summary && h('p', { className: 'ks-report-summary' }, result.summary),
          result ? h('div', { className: 'ks-meta' },
            result.version != null && h('span', null, t('deliveryVersion', { version: result.version })),
            arr(result.artifactIds).length > 0 && h('span', null, t('deliveryArtifacts', { count: arr(result.artifactIds).length })),
            arr(result.verificationIds).length > 0 && h('span', null, t('deliveryVerifications', { count: arr(result.verificationIds).length })))
            : h(React.Fragment, null, h('p', { className: 'ks-help' }, t('deliveryRecordMissing')), h('p', { className: 'ks-help' }, t('deliveryNextStep'))),
          arr(result?.artifactIds).length > 0 && h('div', null, h('p', { className: 'ks-help' }, t('existingResults')), h('div', { className: 'ks-meta' }, h('span', null, t('result.heading') + t('labelSeparator')),
            arr(result.artifactIds).map(id => h('span', { key: id }, arr(req.artifacts).find(item => item.id === id)?.title || t('result.referenceUnavailable')))))));
    }
    function ArchiveBanner({ req, canUnarchive, busy, onUnarchive, t }) {
      const archive = req.archive ?? {};
      const details = [archive.archivedAt ? t('archive.archivedAt', { date: when(archive.archivedAt) }) : '',
        archive.purgedAt ? t('archive.purgedAt', { date: when(archive.purgedAt) }) : ''].filter(Boolean).join(' · ');
      return h('div', { className: 'ks-readonly-banner ks-archive-banner' },
        h('span', null, t('archive.banner')),
        h('span', { className: 'ks-spacer' }),
        details && h('span', { className: 'ks-help' }, details),
        canUnarchive && h(Button, { small: true, disabled: busy, onClick: onUnarchive }, t('archive.unarchive')));
    }
    function LeaderContinue({ ctx, req, sessionId, disabled, canDecide = false, t }) {
      const [failure, setFailure] = React.useState(null);
      const [failureDetail, setFailureDetail] = React.useState('');
      const workspace = ctx.get('uiWorkspace');
      const openLeader = async () => {
        try {
          setFailure(null); setFailureDetail('');
          const result = workspace.openSession(req.leaderSessionId);
          if (result && typeof result.then === 'function') await result;
        } catch (error) {
          setFailure(t('browse.openFailed'));
          setFailureDetail(error?.message || String(error));
        }
      };
      return h('div', { className: 'ks-readonly-banner' },
        h('span', { className: 'ks-grow' }, t('browse.heading'), h('span', { className: 'ks-help' }, ' · ' + t(req.leaderSessionId === sessionId ? 'browse.sameSession' : (canDecide ? 'browse.decisionException' : 'browse.explanation')))),
        disabled && h('span', { className: 'ks-help' }, t('browse.finishDraft')),
        h(Button, { small: true, disabled: disabled || !workspace || !req.leaderSessionId, onClick: () => void openLeader() }, t('browse.openLeader')),
        failure && h('span', { className: 'ks-error', role: 'alert' }, failure, failureDetail && h('details', { className: 'ks-tech' }, h('summary', null, t('errorDetails')), h('code', null, failureDetail))));
    }
    function ProjectFacts({ req, data, cap, t }) {
      return h('details', { className: 'ks-tech ks-about' }, h('summary', null, t('projectInfo')),
        h(Boundary, { entity: req, t }),
        h('div', { className: 'ks-about-grid' },
          h(Values, { t, pairs: [['effectivePolicy', req.policy?.mode ? enumLabel(req.policy.mode, t) : t('notRecorded')], ['field.checkpoints', req.policy?.checkpoints], ['field.delivery', deliveryLabel(req.delivery, t)], ['version', req.version], ['field.pauseReason', req.pauseReason]] }),
          h(Values, { t, pairs: [['projectId', req.id], ['workspaceRoot', data.project?.workspaceRoot || data.projectRoot], ['dataPath', data.project?.dataPath], ['databasePath', data.storage?.databasePath], ['revision', req.revision], ['session', req.leaderSessionId], ['readOnly', cap?.reason || (cap?.canMutate === true ? t('no') : t('readOnly'))], ['archive.archivedAt', req.archive?.archivedAt], ['archive.reasonLabel', req.archive?.reason], ['archive.purgedAt', req.archive?.purgedAt]] })),
        h('p', { className: 'ks-help' }, t('policyFrozen')),
        h('details', null, h('summary', null, t('flow')), h('pre', { className: 'ks-code' }, pretty(req.template))));
    }

    /* KEYSTONE_INSIGHT_HELPERS_START */
    const GRAPH_NODE_SIZES = Object.freeze({ requirement: [268, 102], story: [252, 98], stage: [224, 96], task: [236, 98], criterion: [252, 96] });
    function graphChildren(model) {
      const children = new Map();
      for (const node of model?.graph?.nodes ?? []) {
        const parent = node.parentId || null;
        if (!children.has(parent)) children.set(parent, []);
        children.get(parent).push(node);
      }
      return children;
    }
    function defaultExpanded(model) {
      const expanded = new Set();
      if (model?.requirementId) expanded.add(model.requirementId);
      for (const node of model?.graph?.nodes ?? []) if (node.type === 'story') expanded.add(node.id);
      return expanded;
    }
    function visibleGraphNodes(model, expanded) {
      const children = graphChildren(model);
      const visible = [];
      const visit = parent => {
        for (const node of children.get(parent) ?? []) {
          visible.push(node);
          if (expanded.has(node.id)) visit(node.id);
        }
      };
      visit(null);
      return visible;
    }
    function visibleGraphEdges(model, visibleIds) {
      return (model?.graph?.edges ?? []).filter(edge => visibleIds.has(edge.from) && visibleIds.has(edge.to));
    }
    function ancestorIds(model, id) {
      const byId = new Map((model?.graph?.nodes ?? []).map(node => [node.id, node]));
      const result = [];
      let current = byId.get(id)?.parentId;
      const seen = new Set();
      while (current && !seen.has(current)) {
        seen.add(current);
        result.push(current);
        current = byId.get(current)?.parentId;
      }
      return result;
    }
    function timelineGroups(events) {
      const groups = new Map();
      for (const event of events ?? []) {
        const stamp = typeof event.occurredAt === 'string' ? event.occurredAt : '';
        const day = /^\d{4}-\d{2}-\d{2}/.test(stamp) ? stamp.slice(0, 10) : 'unknown';
        if (!groups.has(day)) groups.set(day, []);
        groups.get(day).push(event);
      }
      return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([day, rows]) => ({
        day,
        events: rows.slice().sort((a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt) || a.seq - b.seq),
      }));
    }
    function eventFamily(event) {
      const family = typeof event?.type === 'string' ? event.type.split('.')[0] : '';
      return family || 'other';
    }
    function eventValue(value, t) {
      if (value === null || value === undefined || value === '') return t('notRecorded');
      if (typeof value === 'string') {
        const key = ['event.state.', 'taskStatus.', 'stepStatus.', 'requirementStatus.', 'storyStatus.', 'attemptStatus.', 'status.', 'enum.', 'insight.result.', 'result.'].map(prefix => prefix + value).find(key => own(MESSAGES, key));
        if (key) return t(key);
      }
      return text(value);
    }
    function eventPresentation(event, t) {
      // Host owns historical extraction. Never consult current refs or parse a payload here.
      const description = event.description, params = description?.params || {};
      const type = typeof event.entityType === 'string' && own(MESSAGES, 'history.type.' + event.entityType) ? t('history.type.' + event.entityType) : t('event.objectUnknown');
      const object = typeof description?.titleAtEvent === 'string' && description.titleAtEvent || type;
      const action = typeof event.action !== 'string' ? t('event.actionUnknown') : own(MESSAGES, 'action.' + event.action) ? t('action.' + event.action) : internalActionLabel(event.action, t, t('event.actionUnknown'));
      const reasonKey = ['event.recorded', 'event.legacy', 'event.unknown'].includes(description?.reasonKey) ? description.reasonKey : 'event.legacy';
      const facts = [];
      if (params.statusBefore != null || params.statusAtEvent != null) facts.push(t('event.statusChange', { before: eventValue(params.statusBefore, t), after: eventValue(params.statusAtEvent, t) }));
      if (params.versionBefore != null || params.versionAtEvent != null) facts.push(t('event.versionChange', { before: eventValue(params.versionBefore, t), after: eventValue(params.versionAtEvent, t) }));
      for (const key of ['decision', 'result', 'basis']) if (params[key] != null) facts.push(t('event.' + key, { value: eventValue(params[key], t) }));
      return { heading: t('event.heading', { object, action }), kind: t(reasonKey), facts,
        summary: typeof description?.summaryAtEvent === 'string' ? description.summaryAtEvent : null };
    }
    function eventFocusId(event, suffix = 'summary') { return 'ks-event-' + encodeURIComponent(text(event.eventId) || text(event.seq)) + '-' + suffix; }

    function layoutInsightGraph(rawNodes, rawEdges) {
      const nodes = arr(rawNodes).map(node => {
        const size = GRAPH_NODE_SIZES[node.type] || [236, 96];
        return { ...node, width: size[0], height: size[1] };
      });
      if (!nodes.length) return { nodes: [], edges: [], combos: [], bounds: { minX: 0, minY: 0, maxX: 600, maxY: 360, width: 600, height: 360 } };
      const byId = new Map(nodes.map(node => [node.id, node]));
      const edges = arr(rawEdges).filter(edge => byId.has(edge.from) && byId.has(edge.to));
      const baseRank = { requirement: 0, story: 1, stage: 2, task: 3, criterion: 3 };
      const rank = new Map(nodes.map(node => [node.id, baseRank[node.type] ?? 2]));

      // Relax ranks across contains and prerequisite relations with bounded passes so cycles never loop.
      const maxPasses = Math.min(nodes.length + 2, 24);
      for (let pass = 0; pass < maxPasses; pass++) {
        let changed = false;
        for (const node of nodes) {
          if (node.parentId && rank.has(node.parentId)) {
            const want = rank.get(node.parentId) + 1;
            if ((rank.get(node.id) ?? 0) < want) { rank.set(node.id, want); changed = true; }
          }
        }
        for (const edge of edges) {
          if (!['depends_on', 'blocks'].includes(edge.kind)) continue;
          const prereq = edge.kind === 'blocks' ? edge.from : edge.to;
          const dep = edge.kind === 'blocks' ? edge.to : edge.from;
          if (prereq === dep || !rank.has(prereq) || !rank.has(dep)) continue;
          const want = rank.get(prereq) + 1;
          if (rank.get(dep) < want && want <= nodes.length + 2) { rank.set(dep, want); changed = true; }
        }
        if (!changed) break;
      }

      const storyRoot = id => {
        let cur = byId.get(id);
        const seen = new Set();
        while (cur && !seen.has(cur.id)) {
          if (cur.type === 'story') return cur.id;
          seen.add(cur.id);
          cur = cur.parentId ? byId.get(cur.parentId) : null;
        }
        return '';
      };

      const layerMap = new Map();
      for (const node of nodes) {
        const r = rank.get(node.id) ?? 0;
        if (!layerMap.has(r)) layerMap.set(r, []);
        layerMap.get(r).push(node);
      }
      const ranks = [...layerMap.keys()].sort((a, b) => a - b);
      for (const r of ranks) {
        layerMap.get(r).sort((a, b) => storyRoot(a.id).localeCompare(storyRoot(b.id))
          || String(a.parentId || '').localeCompare(String(b.parentId || ''))
          || String(a.title || a.id).localeCompare(String(b.title || b.id)));
      }

      // 2-pass barycenter ordering to reduce edge crossings inside layers.
      const orderScore = new Map();
      const updateOrder = () => {
        for (const r of ranks) layerMap.get(r).forEach((node, idx) => orderScore.set(node.id, idx));
      };
      updateOrder();
      for (let pass = 0; pass < 2; pass++) {
        for (const r of ranks) {
          if (r === ranks[0]) continue;
          const row = layerMap.get(r);
          row.sort((a, b) => {
            const sa = storyRoot(a.id), sb = storyRoot(b.id);
            if (sa !== sb) return sa.localeCompare(sb);
            const pa = orderScore.get(a.parentId) ?? 0, pb = orderScore.get(b.parentId) ?? 0;
            return pa - pb || (orderScore.get(a.id) ?? 0) - (orderScore.get(b.id) ?? 0);
          });
        }
        updateOrder();
      }

      const nodeSep = 24;
      const rankSep = 72;
      const subRowSep = 22;
      const storyGap = 56;
      const storyKeys = [...new Set(nodes.map(n => storyRoot(n.id)).filter(Boolean))].sort((a, b) => a.localeCompare(b));
      const positioned = [];
      const posById = new Map();

      if (storyKeys.length >= 2) {
        // Place each Story subtree in its own horizontal lane so Story combo frames never overlap.
        const perStoryRow = 3;
        const laneBoxes = storyKeys.map(sk => {
          const laneRanks = new Map();
          for (const r of ranks) {
            const items = layerMap.get(r).filter(n => storyRoot(n.id) === sk);
            if (!items.length) continue;
            const chunks = [];
            for (let i = 0; i < items.length; i += perStoryRow) chunks.push(items.slice(i, i + perStoryRow));
            laneRanks.set(r, chunks.map(chunk => ({
              chunk,
              width: chunk.reduce((sum, n) => sum + n.width, 0) + Math.max(0, chunk.length - 1) * nodeSep,
              height: Math.max(...chunk.map(n => n.height)),
            })));
          }
          let laneW = 240;
          for (const list of laneRanks.values()) for (const c of list) laneW = Math.max(laneW, c.width);
          return { sk, laneRanks, width: laneW };
        });

        const totalStoriesWidth = laneBoxes.reduce((sum, b) => sum + b.width, 0) + Math.max(0, laneBoxes.length - 1) * storyGap;
        const sharedByRank = new Map();
        let maxSharedWidth = 0;
        for (const r of ranks) {
          const items = layerMap.get(r).filter(n => !storyRoot(n.id));
          if (!items.length) continue;
          const chunks = [];
          for (let i = 0; i < items.length; i += 5) chunks.push(items.slice(i, i + 5));
          const meta = chunks.map(chunk => {
            const width = chunk.reduce((sum, n) => sum + n.width, 0) + Math.max(0, chunk.length - 1) * nodeSep;
            const height = Math.max(...chunk.map(n => n.height));
            maxSharedWidth = Math.max(maxSharedWidth, width);
            return { chunk, width, height };
          });
          sharedByRank.set(r, meta);
        }

        const totalWidth = Math.max(totalStoriesWidth, maxSharedWidth);
        const storiesStartX = 48 + Math.max(0, (totalWidth - totalStoriesWidth) / 2);
        let laneX = storiesStartX;
        for (const lane of laneBoxes) { lane.x = laneX; laneX += lane.width + storyGap; }

        let curY = 48;
        for (const r of ranks) {
          const sharedChunks = sharedByRank.get(r) || [];
          const hasStoryInRank = laneBoxes.some(lane => lane.laneRanks.has(r));
          let sharedHeight = 0;
          if (sharedChunks.length) {
            sharedChunks.forEach(({ chunk, width, height }, idx) => {
              let curX = 48 + Math.max(0, (totalWidth - width) / 2);
              for (const node of chunk) {
                const item = { ...node, x: Math.round(curX), y: Math.round(curY + sharedHeight), cx: Math.round(curX + node.width / 2), cy: Math.round(curY + sharedHeight + node.height / 2), rank: r };
                positioned.push(item);
                posById.set(item.id, item);
                curX += node.width + nodeSep;
              }
              sharedHeight += height + (idx + 1 < sharedChunks.length ? subRowSep : 0);
            });
          }
          const storyStartY = curY + (sharedHeight ? sharedHeight + (hasStoryInRank ? subRowSep : 0) : 0);
          let maxStoryRankHeight = 0;
          for (const lane of laneBoxes) {
            const chunks = lane.laneRanks.get(r);
            if (!chunks) continue;
            let yOff = 0;
            chunks.forEach(({ chunk, width, height }, idx) => {
              let curX = lane.x + Math.max(0, (lane.width - width) / 2);
              for (const node of chunk) {
                const item = { ...node, x: Math.round(curX), y: Math.round(storyStartY + yOff), cx: Math.round(curX + node.width / 2), cy: Math.round(storyStartY + yOff + node.height / 2), rank: r };
                positioned.push(item);
                posById.set(item.id, item);
                curX += node.width + nodeSep;
              }
              yOff += height + (idx + 1 < chunks.length ? subRowSep : 0);
            });
            maxStoryRankHeight = Math.max(maxStoryRankHeight, yOff);
          }
          const rankTotalH = (storyStartY - curY) + maxStoryRankHeight;
          curY += rankTotalH + rankSep;
        }
      } else {
        const perSubRow = 6;
        const layerChunks = new Map();
        let maxLayerWidth = 0;
        for (const r of ranks) {
          const row = layerMap.get(r);
          const chunks = [];
          for (let i = 0; i < row.length; i += perSubRow) chunks.push(row.slice(i, i + perSubRow));
          const chunkMeta = chunks.map(chunk => {
            const width = chunk.reduce((sum, node) => sum + node.width, 0) + Math.max(0, chunk.length - 1) * nodeSep;
            const height = Math.max(...chunk.map(node => node.height));
            maxLayerWidth = Math.max(maxLayerWidth, width);
            return { chunk, width, height };
          });
          layerChunks.set(r, chunkMeta);
        }

        let curY = 48;
        for (const r of ranks) {
          const chunkMeta = layerChunks.get(r);
          chunkMeta.forEach(({ chunk, width, height }, idx) => {
            let curX = 48 + Math.max(0, (maxLayerWidth - width) / 2);
            for (const node of chunk) {
              const item = { ...node, x: Math.round(curX), y: Math.round(curY), cx: Math.round(curX + node.width / 2), cy: Math.round(curY + node.height / 2), rank: r };
              positioned.push(item);
              posById.set(item.id, item);
              curX += node.width + nodeSep;
            }
            curY += height + (idx + 1 < chunkMeta.length ? subRowSep : rankSep);
          });
        }
      }

      // Compute Story combo frames enclosing each expanded Story with >= 1 visible descendant.
      const combos = [];
      for (const story of positioned.filter(node => node.type === 'story')) {
        const members = positioned.filter(node => node.id !== story.id && storyRoot(node.id) === story.id);
        if (!members.length) continue;
        const pad = 16;
        const all = [story, ...members];
        const minX = Math.min(...all.map(n => n.x)) - pad;
        const minY = Math.min(...all.map(n => n.y)) - pad - 18;
        const maxX = Math.max(...all.map(n => n.x + n.width)) + pad;
        const maxY = Math.max(...all.map(n => n.y + n.height)) + pad;
        combos.push({ id: story.id, title: story.title || story.id, x: minX, y: minY, width: maxX - minX, height: maxY - minY });
      }

      const layoutEdges = edges.map(edge => {
        const src = posById.get(edge.from);
        const dst = posById.get(edge.to);
        let sx = src.cx, sy = src.y + src.height, tx = dst.cx, ty = dst.y;
        if (src.rank > dst.rank) { sy = src.y; ty = dst.y + dst.height; }
        else if (src.rank === dst.rank) {
          if (src.cx <= dst.cx) { sx = src.x + src.width; sy = src.cy; tx = dst.x; ty = dst.cy; }
          else { sx = src.x; sy = src.cy; tx = dst.x + dst.width; ty = dst.cy; }
        }
        let path;
        if (src.id === dst.id) {
          path = `M ${src.x + src.width} ${src.cy - 10} C ${src.x + src.width + 44} ${src.cy - 34}, ${src.x + src.width + 44} ${src.cy + 34}, ${src.x + src.width} ${src.cy + 10}`;
        } else if (src.rank === dst.rank) {
          const arc = Math.min(48, Math.max(24, Math.abs(tx - sx) * 0.25));
          path = `M ${sx} ${sy} C ${sx} ${sy - arc}, ${tx} ${ty - arc}, ${tx} ${ty}`;
        } else {
          const midY = Math.round((sy + ty) / 2);
          path = `M ${sx} ${sy} C ${sx} ${midY}, ${tx} ${midY}, ${tx} ${ty}`;
        }
        return { ...edge, path, labelX: Math.round((sx + tx) / 2), labelY: Math.round((sy + ty) / 2) - 4 };
      });

      const minX = Math.min(0, ...positioned.map(n => n.x - 32), ...combos.map(c => c.x - 16));
      const minY = Math.min(0, ...positioned.map(n => n.y - 32), ...combos.map(c => c.y - 16));
      const maxX = Math.max(640, ...positioned.map(n => n.x + n.width + 48), ...combos.map(c => c.x + c.width + 24));
      const maxY = Math.max(380, ...positioned.map(n => n.y + n.height + 48), ...combos.map(c => c.y + c.height + 24));
      return { nodes: positioned, edges: layoutEdges, combos, bounds: { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY } };
    }

    function traceDependencyChain(rawNodes, rawEdges, focusId) {
      const empty = { upstreamIds: new Set(), downstreamIds: new Set(), relatedIds: new Set(), blockingEdgeIds: new Set(), highlightedNodeIds: new Set(), highlightedEdgeIds: new Set() };
      if (!focusId) return empty;
      const nodes = arr(rawNodes), edges = arr(rawEdges);
      if (!nodes.some(n => n.id === focusId)) return empty;
      const semantic = edges.filter(e => e.kind !== 'contains');
      const upAdj = new Map();
      const downAdj = new Map();
      const peerAdj = new Map();
      const addAdj = (map, key, val) => { if (!map.has(key)) map.set(key, []); map.get(key).push(val); };
      for (const edge of semantic) {
        if (edge.kind === 'blocks') {
          addAdj(downAdj, edge.from, { next: edge.to, edge });
          addAdj(upAdj, edge.to, { next: edge.from, edge });
        } else if (edge.kind === 'contract_with') {
          addAdj(peerAdj, edge.from, { next: edge.to, edge });
          addAdj(peerAdj, edge.to, { next: edge.from, edge });
        } else {
          // depends_on / implements / references / supersedes: from depends on to (to is upstream prerequisite)
          addAdj(upAdj, edge.from, { next: edge.to, edge });
          addAdj(downAdj, edge.to, { next: edge.from, edge });
        }
      }
      const upstreamIds = new Set();
      const downstreamIds = new Set();
      const relatedIds = new Set();
      const blockingEdgeIds = new Set();
      const highlightedEdgeIds = new Set();
      const bfs = (start, adj, visited) => {
        const queue = [start];
        const seen = new Set([start]);
        while (queue.length) {
          const cur = queue.shift();
          for (const item of adj.get(cur) ?? []) {
            highlightedEdgeIds.add(item.edge.id);
            if (item.edge.kind === 'blocks') blockingEdgeIds.add(item.edge.id);
            if (!seen.has(item.next)) {
              seen.add(item.next);
              visited.add(item.next);
              queue.push(item.next);
            }
          }
        }
      };
      bfs(focusId, upAdj, upstreamIds);
      bfs(focusId, downAdj, downstreamIds);
      for (const item of peerAdj.get(focusId) ?? []) {
        highlightedEdgeIds.add(item.edge.id);
        relatedIds.add(item.next);
      }
      const highlightedNodeIds = new Set([focusId, ...upstreamIds, ...downstreamIds, ...relatedIds]);
      if (highlightedNodeIds.size === 1) {
        for (const edge of edges) {
          if (edge.kind === 'contains' && (edge.from === focusId || edge.to === focusId)) {
            highlightedEdgeIds.add(edge.id);
            highlightedNodeIds.add(edge.from);
            highlightedNodeIds.add(edge.to);
          }
        }
      }
      return { upstreamIds, downstreamIds, relatedIds, blockingEdgeIds, highlightedNodeIds, highlightedEdgeIds };
    }

    function computeSwimlaneModel(req, scope = '*', nowMs = Date.now()) {
      if (!req) return { lanes: [], minMs: 0, maxMs: 0, hasOpenEnded: false };
      const cancelledStories = new Set(arr(req.stories).filter(s => s.status === 'cancelled').map(s => s.id));
      const storiesById = new Map(arr(req.stories).map(s => [s.id, s]));
      const stagesById = new Map(arr(req.stages).map(s => [s.id, s]));
      const tasksById = new Map(arr(req.tasks).map(t => [t.id, t]));
      const inScopeStory = storyId => scope === '*' ? !cancelledStories.has(storyId) : (storyId || '') === scope;

      const rawBars = [];
      let hasOpenEnded = false;
      for (const attempt of arr(req.attempts)) {
        const task = tasksById.get(attempt.taskId);
        if (!task || !inScopeStory(task.storyId)) continue;
        const startMs = Date.parse(attempt.startedAt || '');
        if (!Number.isFinite(startMs)) continue;
        const endParsed = Date.parse(attempt.endedAt || '');
        const openEnded = !Number.isFinite(endParsed) || ['dispatching', 'running', 'cancelling', 'unknown'].includes(attempt.status);
        if (openEnded) hasOpenEnded = true;
        const endMs = openEnded ? Math.max(startMs, nowMs) : Math.max(startMs, endParsed);
        const tone = attempt.status === 'completed' ? 'success' : ['failed', 'interrupted'].includes(attempt.status) ? 'error'
          : ['unknown', 'cancelling'].includes(attempt.status) ? 'warn' : 'info';
        const story = task.storyId ? storiesById.get(task.storyId) : null;
        rawBars.push({
          laneId: 'task:' + task.id,
          title: task.title || task.id,
          subtitle: story?.title || '',
          id: attempt.id,
          kind: 'attempt',
          status: attempt.status,
          tone,
          startMs,
          endMs,
          openEnded,
        });
      }
      const reportsByStage = new Map();
      for (const rep of arr(req.reports)) {
        const ts = Date.parse(rep.createdAt || '');
        const list = reportsByStage.get(rep.stageId) || [];
        list.push({ ...rep, ts });
        reportsByStage.set(rep.stageId, list);
      }
      const checkpointsByStage = new Map();
      arr(req.checkpoints).forEach((cp, idx) => {
        const ts = Date.parse(cp.createdAt || '');
        const list = checkpointsByStage.get(cp.stageId) || [];
        list.push({ ...cp, ts, idx });
        checkpointsByStage.set(cp.stageId, list);
      });
      for (const [cpIdx, cp] of arr(req.checkpoints).entries()) {
        const stage = stagesById.get(cp.stageId);
        if (!stage || !inScopeStory(stage.storyId)) continue;
        const startMs = Date.parse(cp.createdAt || '');
        if (!Number.isFinite(startMs)) continue;
        const decision = cp.decision || 'pending';
        const isWaitingDecision = ['pending', 'deferred'].includes(decision);
        const endParsed = Date.parse(cp.decidedAt || '');
        const stageCps = checkpointsByStage.get(stage.id) || [];
        const laterCps = stageCps.filter(c => c.id !== cp.id && Number.isFinite(c.ts) && (c.ts > startMs || (c.ts === startMs && c.idx > cpIdx)))
          .sort((a, b) => (a.ts - b.ts) || (a.idx - b.idx));
        const laterCp = laterCps[0] || null;
        const stageReports = reportsByStage.get(stage.id) || [];
        const laterReports = stageReports.filter(rep => rep.id !== cp.reportId && Number.isFinite(rep.ts) && rep.ts >= startMs)
          .sort((a, b) => a.ts - b.ts);
        const laterReport = laterReports[0] || null;
        const stageNotWaiting = Boolean(stage.status) && stage.status !== 'waiting_confirmation';
        const reportMismatch = Boolean(cp.reportId && stage.reportId && cp.reportId !== stage.reportId);
        const versionMismatch = (cp.contentVersion != null && stage.contentVersion != null && cp.contentVersion !== stage.contentVersion)
          || (cp.evidenceVersion != null && stage.evidenceVersion != null && cp.evidenceVersion !== stage.evidenceVersion);
        const superseded = isWaitingDecision && (stageNotWaiting || reportMismatch || versionMismatch || Boolean(laterCp));
        const openEnded = isWaitingDecision && !superseded;
        if (openEnded) hasOpenEnded = true;
        const supersededEndCandidates = [laterReport?.ts, laterCp?.ts, endParsed].filter(ts => Number.isFinite(ts) && ts >= startMs);
        const endMs = openEnded ? Math.max(startMs, nowMs)
          : superseded ? (supersededEndCandidates.length ? Math.min(...supersededEndCandidates) : startMs)
          : (Number.isFinite(endParsed) ? Math.max(startMs, endParsed) : startMs);
        const story = stage.storyId ? storiesById.get(stage.storyId) : null;
        rawBars.push({
          laneId: 'stage:' + stage.id,
          title: stage.title || stage.stageKey || stage.id,
          subtitle: story?.title || '',
          id: cp.id,
          kind: 'checkpoint',
          status: superseded ? 'superseded' : decision,
          tone: superseded ? 'info' : decision === 'approved' ? 'success' : decision === 'changes_requested' ? 'error' : 'warn',
          startMs,
          endMs,
          openEnded,
        });
      }
      if (!rawBars.length) return { lanes: [], minMs: 0, maxMs: 0, hasOpenEnded: false };
      const minMs = Math.min(...rawBars.map(b => b.startMs));
      const maxMs = Math.max(minMs, ...rawBars.map(b => b.endMs));
      const span = Math.max(1000, maxMs - minMs);
      const laneMap = new Map();
      for (const bar of rawBars) {
        if (!laneMap.has(bar.laneId)) laneMap.set(bar.laneId, { id: bar.laneId, title: bar.title, subtitle: bar.subtitle, bars: [] });
        const leftPct = Math.max(0, Math.min(98, ((bar.startMs - minMs) / span) * 100));
        const widthPct = Math.max(1.5, Math.min(100 - leftPct, ((bar.endMs - bar.startMs) / span) * 100));
        laneMap.get(bar.laneId).bars.push({ ...bar, leftPct, widthPct });
      }
      return { lanes: [...laneMap.values()], minMs, maxMs, hasOpenEnded };
    }

    function coverageRowState(row) {
      if (row.targetStatus === 'cancelled') return 'cancelled';
      if (row.current && row.result === 'passed') return 'passed';
      if (row.current) return 'other';
      if (row.result === 'missing') return 'missing';
      return 'stale';
    }

    function filterCoverageRows(rows, filter = 'all', query = '') {
      const needle = String(query || '').trim().toLowerCase();
      return arr(rows).filter(row => {
        const bucket = coverageRowState(row);
        if (filter === 'attention' && !['stale', 'missing', 'other'].includes(bucket)) return false;
        if (['passed', 'stale', 'missing', 'other', 'cancelled'].includes(filter) && bucket !== filter) return false;
        if (!needle) return true;
        const covered = arr(row.coveredBy).map(item => item.title || item.id).join(' ');
        return `${row.check || ''} ${row.scope || ''} ${row.targetId || ''} ${covered}`.toLowerCase().includes(needle);
      });
    }
    /* KEYSTONE_INSIGHT_HELPERS_END */

    function InsightLoading({ state, t }) {
      if (state.status === 'ready' && state.data) return null;
      if (state.status === 'error') return h(Note, { tone: 'error', role: 'alert' }, t('insight.error'));
      return h('p', { className: 'ks-help', role: 'status' }, t('insight.loading'));
    }


    function InsightDependencies({ state, req, onNavigate, navigation, t }) {
      const box = React.useRef(null);
      const dragRef = React.useRef(null);
      const wasDraggingRef = React.useRef(false);
      const [query, setQuery] = React.useState('');
      const [showGraph, setShowGraph] = React.useState(false);
      const [expanded, setExpanded] = React.useState(() => new Set());
      const [selectedId, setSelectedId] = React.useState(null);
      const [hoveredId, setHoveredId] = React.useState(null);
      const [focusId, setFocusId] = React.useState(null);
      const [showMinimap, setShowMinimap] = React.useState(true);
      const [fullscreen, setFullscreen] = React.useState(false);
      const [dragging, setDragging] = React.useState(false);
      const [vp, setVp] = React.useState({ x: 24, y: 24, zoom: 1 });
      const model = state.status === 'ready' ? state.data : null;
      const nodes = model?.graph?.nodes ?? [];
      const children = graphChildren(model);
      const visible = model ? visibleGraphNodes(model, expanded) : [];
      const visibleIds = new Set(visible.map(node => node.id));
      const edges = model ? visibleGraphEdges(model, visibleIds) : [];
      const selected = nodes.find(node => node.id === selectedId) ?? null;
      const layout = React.useMemo(() => layoutInsightGraph(visible, edges), [model, expanded]);
      const activeFocus = hoveredId || selectedId;
      const chain = React.useMemo(() => traceDependencyChain(visible, edges, activeFocus), [model, expanded, activeFocus]);

      const fitView = React.useCallback((targetLayout = layout) => {
        const el = box.current;
        const b = targetLayout?.bounds;
        if (!el || !b) return;
        const w = Math.max(200, el.clientWidth || 720);
        const hgt = Math.max(200, el.clientHeight || 420);
        const zoom = Math.max(0.25, Math.min(1.15, (w - 40) / Math.max(1, b.width), (hgt - 40) / Math.max(1, b.height)));
        const x = Math.round((w - b.width * zoom) / 2 - b.minX * zoom);
        const y = Math.round((hgt - b.height * zoom) / 2 - b.minY * zoom);
        setVp({ x, y, zoom: Number(zoom.toFixed(2)) });
      }, [layout]);

      const centerNode = React.useCallback(id => {
        const el = box.current;
        const target = layout.nodes.find(n => n.id === id);
        if (!el || !target) return;
        const w = Math.max(200, el.clientWidth || 720);
        const hgt = Math.max(200, el.clientHeight || 420);
        setVp(prev => ({ ...prev, x: Math.round(w / 2 - target.cx * prev.zoom), y: Math.round(hgt / 2 - target.cy * prev.zoom) }));
      }, [layout]);

      React.useEffect(() => {
        if (!model?.requirementId) return;
        setExpanded(defaultExpanded(model));
        setSelectedId(null);
        setHoveredId(null);
        setFocusId(null);
        setShowGraph(false);
      }, [model?.requirementId]);

      React.useEffect(() => {
        if (!model) return;
        const ids = new Set(nodes.map(node => node.id));
        setExpanded(previous => {
          const next = new Set([...previous].filter(id => ids.has(id)));
          if (model.requirementId) next.add(model.requirementId);
          return next.size === previous.size && [...next].every(id => previous.has(id)) ? previous : next;
        });
      }, [model]);

      React.useEffect(() => {
        if (!model || !box.current) return undefined;
        const frame = window.requestAnimationFrame(() => fitView(layout));
        return () => window.cancelAnimationFrame(frame);
      }, [model?.requirementId, expanded, fullscreen, showGraph]);

      React.useEffect(() => {
        const el = box.current;
        if (!el?.addEventListener) return undefined;
        const onWheel = event => {
          event.preventDefault();
          const rect = el.getBoundingClientRect();
          const px = event.clientX - rect.left;
          const py = event.clientY - rect.top;
          const factor = event.deltaY < 0 ? 1.12 : 0.89;
          setVp(prev => {
            const nextZoom = Math.max(0.25, Math.min(2.2, Number((prev.zoom * factor).toFixed(2))));
            const ratio = nextZoom / prev.zoom;
            return { zoom: nextZoom, x: Math.round(px - (px - prev.x) * ratio), y: Math.round(py - (py - prev.y) * ratio) };
          });
        };
        el.addEventListener('wheel', onWheel, { passive: false });
        return () => el.removeEventListener('wheel', onWheel);
      }, [model?.requirementId, showGraph, fullscreen]);

      React.useEffect(() => {
        if (!fullscreen && !selectedId) return undefined;
        const onEsc = event => {
          if (event.key !== 'Escape' || event.defaultPrevented) return;
          if (document.querySelector('.ks-modal-top, .ks-cmdk-backdrop')) return;
          event.preventDefault();
          event.stopPropagation();
          if (fullscreen) setFullscreen(false);
          else setSelectedId(null);
        };
        window.addEventListener('keydown', onEsc, true);
        return () => window.removeEventListener('keydown', onEsc, true);
      }, [fullscreen, selectedId]);

      React.useEffect(() => {
        if (!focusId) return undefined;
        const timer = window.setTimeout(() => { centerNode(focusId); setFocusId(null); }, 0);
        return () => window.clearTimeout(timer);
      }, [focusId, layout, centerNode]);

      if (state.status === 'loading' || state.status === 'idle') return h('p', { className: 'ks-help', role: 'status' }, t('insight.loading'));
      if (state.status === 'error') return h(Note, { tone: 'error', role: 'alert' }, t('insight.error'));
      if (!model || !nodes.length) return h(Empty, { t }, h('p', null, t('insight.empty')));
      const needle = query.trim().toLowerCase();
      const matches = needle ? nodes.filter(node => `${node.title || ''} ${node.type || ''} ${node.id}`.toLowerCase().includes(needle)).slice(0, 8) : [];
      const dense = visible.length > 120 && !showGraph;
      const reveal = node => {
        const ancestors = ancestorIds(model, node.id);
        setExpanded(previous => new Set([...previous, ...ancestors]));
        setSelectedId(node.id);
        setFocusId(node.id);
      };
      const hasChildren = id => (children.get(id) ?? []).length > 0;
      const expandAll = () => setExpanded(new Set(nodes.filter(node => hasChildren(node.id)).map(node => node.id)));
      const collapseAll = () => setExpanded(new Set([model.requirementId].filter(Boolean)));
      const reset = () => {
        setQuery('');
        setSelectedId(null);
        setHoveredId(null);
        setFocusId(null);
        setExpanded(defaultExpanded(model));
        fitView(layout);
      };
      const center = id => { setFocusId(null); centerNode(id); };
      const openSelected = node => {
        if (!node || !onNavigate) return;
        if (node.type === 'requirement') onNavigate('projectOverview', '*');
        else if (node.type === 'story') onNavigate('stories', node.id);
        else if (node.type === 'criterion') onNavigate('traceability', '*');
        else if (node.type === 'stage') onNavigate('stages', node.parentId === model.requirementId ? '' : node.parentId || '');
        else if (node.type === 'task') {
          const stage = nodes.find(item => item.id === node.parentId);
          onNavigate('tasks', stage?.parentId && stage.parentId !== model.requirementId ? stage.parentId : '');
        }
      };

      const onPointerDown = event => {
        if (event.button !== 0 || event.target.closest('button, .ks-graph-toolbar, .ks-graph-minimap, .ks-graph-inspector')) return;
        wasDraggingRef.current = false;
        dragRef.current = { startX: event.clientX - vp.x, startY: event.clientY - vp.y, downX: event.clientX, downY: event.clientY, moved: false, pointerId: event.pointerId };
        try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch {}
        setDragging(true);
      };
      const onPointerMove = event => {
        const drag = dragRef.current;
        if (!drag) return;
        if (!drag.moved && Math.hypot(event.clientX - drag.downX, event.clientY - drag.downY) > 4) {
          drag.moved = true;
          wasDraggingRef.current = true;
        }
        const nextX = Math.round(event.clientX - drag.startX);
        const nextY = Math.round(event.clientY - drag.startY);
        setVp(prev => ({ ...prev, x: nextX, y: nextY }));
      };
      const onPointerUp = event => {
        const drag = dragRef.current;
        if (drag?.pointerId != null) {
          try { event?.currentTarget?.releasePointerCapture?.(drag.pointerId); } catch {}
        }
        dragRef.current = null;
        setDragging(false);
      };
      const zoomBy = factor => {
        const el = box.current;
        const cx = (el?.clientWidth || 640) / 2;
        const cy = (el?.clientHeight || 420) / 2;
        setVp(prev => {
          const nextZoom = Math.max(0.25, Math.min(2.2, Number((prev.zoom * factor).toFixed(2))));
          const ratio = nextZoom / prev.zoom;
          return { zoom: nextZoom, x: Math.round(cx - (cx - prev.x) * ratio), y: Math.round(cy - (cy - prev.y) * ratio) };
        });
      };

      const edgeClass = kind => kind === 'contains' ? 'is-contains' : kind === 'depends_on' ? 'is-depends'
        : kind === 'implements' ? 'is-implements' : kind === 'contract_with' ? 'is-contract'
        : kind === 'blocks' ? 'is-blocks' : 'is-ref';
      const arrowKinds = ['depends_on', 'implements', 'blocks', 'contract_with', 'references', 'supersedes'];
      const arrowColors = {
        depends_on: 'var(--ks-info)', implements: 'var(--ks-success)', blocks: 'var(--ks-danger)',
        contract_with: 'var(--ks-warn)', references: 'var(--ks-text-quiet)', supersedes: 'var(--ks-text-quiet)',
      };
      const typeGlyph = { requirement: 'layers', story: 'file', stage: 'command', task: 'check', criterion: 'preview' };
      const hasFocus = Boolean(activeFocus) && chain.highlightedNodeIds.size > 0;
      const selectedChain = selected ? traceDependencyChain(visible, edges, selected.id) : null;
      const relation = navigation?.ref.type === 'relation' && !navigation.location.missing ? navigation.location.row : null;

      return h('div', null,
        relation && h('article', { className: 'ks-report-card', 'data-ks-object': 'relation:' + relation.id, tabIndex: -1 },
          h('h3', null, t('event.relationRecord')), h('p', { className: 'ks-help' }, t('event.relationHint')),
          h(Values, { t, pairs: [['field.id', relation.id], ['field.kind', relation.kind], ['status', relation.status], ['revision', relation.revision],
            ['event.relationFrom', [text(relation.fromType), text(relation.fromId)].join(' · ')], ['event.relationTo', [text(relation.toType), text(relation.toId)].join(' · ')], ['field.reason', relation.reason], ['event.relationCondition', relation.condition]] })),
        h('div', { className: 'ks-insight-tools' },
          h('input', { type: 'search', placeholder: t('insight.search'), 'aria-label': t('insight.search'), value: query, onChange: event => setQuery(event.target.value) }),
          h(Button, { small: true, onClick: expandAll }, t('insight.expandAll')),
          h(Button, { small: true, onClick: collapseAll }, t('insight.collapseAll')),
          h(Button, { small: true, onClick: reset }, t('insight.reset'))),
        h('div', { className: 'ks-insight-legend' },
          ['requirement', 'story', 'stage', 'task', 'criterion'].map(type => h('span', { className: 'ks-insight-legend-item', key: type },
            h('span', { className: 'ks-insight-dot', 'data-type': type, 'aria-hidden': 'true' }), t('insight.type.' + type))),
          h('span', { className: 'ks-help' }, t('insight.edgeKinds'))),
        matches.length > 0 && h('div', { className: 'ks-insight-table' }, matches.map(node => h('div', { className: 'ks-insight-row', key: node.id },
          h('button', { type: 'button', className: 'ks-card-title', onClick: () => reveal(node) }, node.title || node.id),
          h('span', null, t('insight.type.' + (node.type || 'task'))), h('span', null, node.id)))),
        dense ? h('div', null,
          h(Note, { tone: 'info' }, t('insight.dense', { count: visible.length })),
          h('div', { className: 'ks-insight-table' }, visible.slice(0, 120).map(node => h('div', { className: 'ks-insight-row', key: node.id },
            h('button', { type: 'button', className: 'ks-card-title', onClick: () => reveal(node) }, node.title || node.id),
            h('span', null, t('insight.type.' + (node.type || 'task'))), h('span', null, node.id)))),
          h(Button, { small: true, onClick: () => setShowGraph(true) }, t('insight.showGraph')))
          : h('div', {
            className: 'ks-insight-graph' + (dragging ? ' is-dragging' : '') + (fullscreen ? ' is-fullscreen' : ''),
            ref: box,
            role: 'region',
            'aria-label': t('insight.dependenciesHelp', { nodes: visible.length, edges: edges.length }),
            onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp,
            onClick: event => {
              if (wasDraggingRef.current) { wasDraggingRef.current = false; return; }
              if (!event.target.closest('.ks-graph-node, .ks-graph-toolbar, .ks-graph-minimap, .ks-graph-inspector')) setSelectedId(null);
            },
          },
            h('div', { className: 'ks-graph-toolbar' },
              h(IconButton, { label: t('insight.zoomOut'), onClick: () => zoomBy(0.84) }, h(Glyph, { name: 'zoomOut', size: 15 })),
              h('span', { className: 'ks-graph-zoom' }, Math.round(vp.zoom * 100) + '%'),
              h(IconButton, { label: t('insight.zoomIn'), onClick: () => zoomBy(1.18) }, h(Glyph, { name: 'zoomIn', size: 15 })),
              h(Button, { small: true, ghost: true, onClick: () => fitView(layout) }, t('insight.fit')),
              h(Button, { small: true, ghost: !showMinimap, 'aria-pressed': showMinimap, onClick: () => setShowMinimap(v => !v) }, t('insight.minimap')),
              h(IconButton, { label: t('insight.fullscreen'), onClick: () => setFullscreen(v => !v) }, h(Glyph, { name: fullscreen ? 'compress' : 'expand', size: 15 }))),
            h('div', { className: 'ks-graph-stage', style: { transform: `translate(${vp.x}px, ${vp.y}px) scale(${vp.zoom})`, width: layout.bounds.maxX + 'px', height: layout.bounds.maxY + 'px' } },
              h('svg', { className: 'ks-graph-svg', width: layout.bounds.maxX, height: layout.bounds.maxY },
                h('defs', null, arrowKinds.map(kind => h('marker', {
                  key: kind, id: 'ks-arr-' + kind, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse',
                }, h('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: arrowColors[kind] || 'var(--ks-text-quiet)' })))),
                layout.combos.map(combo => h('g', { key: 'combo:' + combo.id },
                  h('rect', { className: 'ks-graph-combo', x: combo.x, y: combo.y, width: combo.width, height: combo.height }),
                  h('text', { className: 'ks-graph-combo-label', x: combo.x + 12, y: combo.y + 16 }, String(combo.title).slice(0, 36)))),
                layout.edges.map(edge => {
                  const highlighted = hasFocus && chain.highlightedEdgeIds.has(edge.id);
                  const dimmed = hasFocus && !highlighted;
                  const showArrow = arrowKinds.includes(edge.kind);
                  return h('g', { key: edge.id },
                    h('path', {
                      className: 'ks-graph-edge ' + edgeClass(edge.kind) + (highlighted ? ' is-highlighted' : '') + (dimmed ? ' is-dimmed' : ''),
                      d: edge.path,
                      markerEnd: showArrow ? `url(#ks-arr-${edge.kind})` : undefined,
                    }),
                    edge.kind !== 'contains' && h('text', {
                      className: 'ks-graph-edge-label' + (dimmed ? ' is-dimmed' : ''),
                      x: edge.labelX, y: edge.labelY, textAnchor: 'middle',
                    }, edge.kind));
                })),
              layout.nodes.map(node => {
                const count = (children.get(node.id) ?? []).length;
                const isSelected = selectedId === node.id;
                const isHighlighted = hasFocus && chain.highlightedNodeIds.has(node.id);
                const isDimmed = hasFocus && !isHighlighted;
                const statusText = node.status ? (own(MESSAGES, 'status.' + node.status) ? t('status.' + node.status) : node.status) : '';
                return h('button', {
                  key: node.id,
                  type: 'button',
                  className: 'ks-graph-node' + (isSelected ? ' is-selected' : '') + (isHighlighted && !isSelected ? ' is-highlighted' : '') + (isDimmed ? ' is-dimmed' : ''),
                  'data-node-id': node.id,
                  'data-node-type': node.type || 'task',
                  'data-node-status': node.status || '',
                  style: { left: node.x + 'px', top: node.y + 'px', width: node.width + 'px', height: node.height + 'px' },
                  onMouseEnter: () => setHoveredId(node.id),
                  onMouseLeave: () => setHoveredId(prev => prev === node.id ? null : prev),
                  onClick: event => {
                    event.stopPropagation();
                    setSelectedId(node.id);
                    if (count > 0) {
                      setExpanded(previous => {
                        const next = new Set(previous);
                        if (next.has(node.id)) next.delete(node.id); else next.add(node.id);
                        return next;
                      });
                    }
                  },
                  onDoubleClick: event => {
                    event.stopPropagation();
                    setSelectedId(node.id);
                    openSelected(node);
                  },
                },
                  h('div', { className: 'ks-graph-node-top' },
                    h('span', { className: 'ks-graph-node-kind' }, h(Glyph, { name: typeGlyph[node.type] || 'file', size: 11 }), t('insight.type.' + (node.type || 'task'))),
                    count > 0 && h('span', { className: 'ks-pill' }, (expanded.has(node.id) ? '−' : '+') + count)),
                  h('div', { className: 'ks-graph-node-title', title: node.title || node.id }, node.title || node.id),
                  h('div', { className: 'ks-graph-node-foot' },
                    h('span', null, statusText || shortId(node.id)),
                    node.version != null && h('span', null, 'v' + node.version)));
              })),
            showMinimap && h('svg', {
              className: 'ks-graph-minimap',
              viewBox: `${layout.bounds.minX} ${layout.bounds.minY} ${Math.max(1, layout.bounds.width)} ${Math.max(1, layout.bounds.height)}`,
              'aria-hidden': 'true',
              onClick: event => {
                event.stopPropagation();
                const svgRect = event.currentTarget.getBoundingClientRect();
                const el = box.current;
                if (!el || !svgRect.width || !svgRect.height) return;
                const worldX = layout.bounds.minX + ((event.clientX - svgRect.left) / svgRect.width) * layout.bounds.width;
                const worldY = layout.bounds.minY + ((event.clientY - svgRect.top) / svgRect.height) * layout.bounds.height;
                setVp(prev => ({ ...prev, x: Math.round((el.clientWidth || 640) / 2 - worldX * prev.zoom), y: Math.round((el.clientHeight || 420) / 2 - worldY * prev.zoom) }));
              },
            },
              layout.nodes.map(n => h('rect', {
                key: 'mm-' + n.id, x: n.x, y: n.y, width: n.width, height: n.height, rx: 4,
                fill: n.id === selectedId ? 'var(--ks-accent)' : 'var(--ks-line-strong)',
                opacity: n.id === selectedId ? 0.9 : 0.6,
              }))),
            selected && h('div', {
          className: (dense ? '' : 'ks-graph-inspector ') + 'ks-insight-detail',
          onPointerDown: event => event.stopPropagation(),
          onClick: event => event.stopPropagation(),
        },
          h('div', { className: 'ks-graph-inspector-head' },
            h('h4', null, selected.title || selected.id),
            h(IconButton, { label: t('close'), onClick: () => setSelectedId(null) }, h(Glyph, { name: 'close', size: 14 }))),
          h('div', { className: 'ks-meta' },
            h(Status, { value: selected.status, kind: ['story', 'stage', 'task', 'requirement'].includes(selected.type) ? selected.type : undefined, t }),
            h('span', null, t('insight.type.' + (selected.type || 'task'))),
            selected.version != null && h('span', null, t('version') + ' ' + selected.version),
            hasChildren(selected.id) && h('span', null, t('insight.children', { count: (children.get(selected.id) ?? []).length })),
            selectedChain && selectedChain.upstreamIds.size > 0 && h('span', null, t('insight.upstream') + ': ' + selectedChain.upstreamIds.size),
            selectedChain && selectedChain.downstreamIds.size > 0 && h('span', null, t('insight.downstream') + ': ' + selectedChain.downstreamIds.size),
            selectedChain && selectedChain.blockingEdgeIds.size > 0 && h('span', { className: 'ks-badge error' }, t('insight.blockingPath'))),
          h(Values, { t, pairs: [['field.id', selected.id],
            ['insight.timelineEntity', (nodes.find(node => node.id === selected.parentId)?.title || selected.parentId)]] }),
          h('div', { className: 'ks-toolbar' },
            hasChildren(selected.id) && h(Button, { small: true, onClick: () => setExpanded(previous => {
              const next = new Set(previous);
              if (next.has(selected.id)) next.delete(selected.id); else next.add(selected.id);
              return next;
            }) }, t(expanded.has(selected.id) ? 'insight.collapseChildren' : 'insight.expandChildren')),
            h(Button, { small: true, onClick: () => center(selected.id) }, t('insight.center')),
            onNavigate && h(Button, { small: true, onClick: () => openSelected(selected) }, t('insight.openObject'))))),
        dense && selected && h('div', {
          className: (dense ? '' : 'ks-graph-inspector ') + 'ks-insight-detail',
          onPointerDown: event => event.stopPropagation(),
          onClick: event => event.stopPropagation(),
        },
          h('div', { className: 'ks-graph-inspector-head' },
            h('h4', null, selected.title || selected.id),
            h(IconButton, { label: t('close'), onClick: () => setSelectedId(null) }, h(Glyph, { name: 'close', size: 14 }))),
          h('div', { className: 'ks-meta' },
            h(Status, { value: selected.status, kind: ['story', 'stage', 'task', 'requirement'].includes(selected.type) ? selected.type : undefined, t }),
            h('span', null, t('insight.type.' + (selected.type || 'task'))),
            selected.version != null && h('span', null, t('version') + ' ' + selected.version),
            hasChildren(selected.id) && h('span', null, t('insight.children', { count: (children.get(selected.id) ?? []).length })),
            selectedChain && selectedChain.upstreamIds.size > 0 && h('span', null, t('insight.upstream') + ': ' + selectedChain.upstreamIds.size),
            selectedChain && selectedChain.downstreamIds.size > 0 && h('span', null, t('insight.downstream') + ': ' + selectedChain.downstreamIds.size),
            selectedChain && selectedChain.blockingEdgeIds.size > 0 && h('span', { className: 'ks-badge error' }, t('insight.blockingPath'))),
          h(Values, { t, pairs: [['field.id', selected.id],
            ['insight.timelineEntity', (nodes.find(node => node.id === selected.parentId)?.title || selected.parentId)]] }),
          h('div', { className: 'ks-toolbar' },
            hasChildren(selected.id) && h(Button, { small: true, onClick: () => setExpanded(previous => {
              const next = new Set(previous);
              if (next.has(selected.id)) next.delete(selected.id); else next.add(selected.id);
              return next;
            }) }, t(expanded.has(selected.id) ? 'insight.collapseChildren' : 'insight.expandChildren')),
            h(Button, { small: true, onClick: () => center(selected.id) }, t('insight.center')),
            onNavigate && h(Button, { small: true, onClick: () => openSelected(selected) }, t('insight.openObject')))),
        h('p', { className: 'ks-help' }, t('insight.dependenciesHelp', { nodes: visible.length, edges: edges.length })),
        h('details', { className: 'ks-tech' }, h('summary', null, t('insight.graphTable')),
          h('div', { className: 'ks-insight-table' }, edges.slice(0, 200).map(edge => h('div', { className: 'ks-insight-row', key: edge.id },
            h('span', null, edge.kind), h('span', null, edge.from), h('span', null, '→ ' + edge.to))))));
    }

    function InsightTraceability({ state, req, navigation, t }) {
      const [filter, setFilter] = React.useState('all');
      const [query, setQuery] = React.useState('');
      if (state.status === 'loading' || state.status === 'idle') return h('p', { className: 'ks-help', role: 'status' }, t('insight.loading'));
      if (state.status === 'error') return h(Note, { tone: 'error', role: 'alert' }, t('insight.error'));
      const rows = state.data?.coverage ?? [];
      const selected = navigation?.ref.type === 'criterion' ? arr(req?.criteria).find(row => row.id === navigation.ref.id) : null;
      if (!rows.length && !selected) return h(Empty, { t }, h('p', null, t('insight.noCoverage')));
      const counts = state.data?.summary?.criteria || {
        total: rows.length,
        currentPassedChecks: rows.filter(r => coverageRowState(r) === 'passed').length,
        currentOther: rows.filter(r => coverageRowState(r) === 'other').length,
        stale: rows.filter(r => coverageRowState(r) === 'stale').length,
        missing: rows.filter(r => coverageRowState(r) === 'missing').length,
        cancelled: rows.filter(r => coverageRowState(r) === 'cancelled').length,
      };
      const total = Math.max(1, counts.total || rows.length);
      const attentionCount = (counts.stale || 0) + (counts.missing || 0) + (counts.currentOther || 0);
      const filteredRows = filterCoverageRows(rows, filter, query);
      const segments = [
        { key: 'passed', count: counts.currentPassedChecks || 0 },
        { key: 'other', count: counts.currentOther || 0 },
        { key: 'stale', count: counts.stale || 0 },
        { key: 'missing', count: counts.missing || 0 },
        { key: 'cancelled', count: counts.cancelled || 0 },
      ].filter(s => s.count > 0);
      const filterChips = [
        { key: 'all', count: rows.length },
        { key: 'attention', count: attentionCount },
        { key: 'passed', count: counts.currentPassedChecks || 0 },
        { key: 'stale', count: counts.stale || 0 },
        { key: 'missing', count: counts.missing || 0 },
        { key: 'cancelled', count: counts.cancelled || 0 },
      ];
      return h('div', null,
        selected && !rows.some(row => row.criterionId === selected.id) && h('article', { className: 'ks-report-card', 'data-ks-object': 'criterion:' + selected.id, tabIndex: -1 },
          h('h3', null, selected.text), h('p', { className: 'ks-help' }, t('readiness.criterionNoCoverage')),
          h(Values, { t, pairs: [['field.id', selected.id], ['revision', selected.revision], ['field.targetType', selected.ownerType], ['field.targetId', selected.ownerId], ['status', selected.status]] })),
        rows.length > 0 && h('div', { className: 'ks-coverage-summary' },
          h('div', { className: 'ks-coverage-bar', role: 'img', 'aria-label': t('insight.coverageBarLabel') },
            segments.map(seg => h('span', { key: seg.key, className: 'ks-coverage-seg is-' + seg.key, style: { flexGrow: seg.count, width: ((seg.count / total) * 100).toFixed(2) + '%' } }))),
          h('div', { className: 'ks-meta' }, h('span', null, t('insight.coverageSummary', {
            passed: counts.currentPassedChecks || 0,
            stale: counts.stale || 0,
            missing: counts.missing || 0,
            other: counts.currentOther || 0,
          }))),
          h('div', { className: 'ks-searchrow', style: { margin: 0 } },
            h('input', { type: 'search', value: query, placeholder: t('insight.traceSearch'), 'aria-label': t('insight.traceSearch'), onChange: event => setQuery(event.target.value) }),
            h('div', { className: 'ks-filter-chips', role: 'group', 'aria-label': t('insight.coverage') },
              filterChips.filter(c => c.key === 'all' || c.count > 0).map(chip => h(Button, {
                key: chip.key, small: true, primary: filter === chip.key, ghost: filter !== chip.key,
                'aria-pressed': filter === chip.key, onClick: () => setFilter(chip.key),
              }, t('insight.traceFilter.' + chip.key, { count: chip.count })))))),
        h('p', { className: 'ks-help' }, t('insight.traceabilityHelp')),
        !filteredRows.length ? h(Empty, { t }, h('p', null, t('noMatch')))
          : h('div', { className: 'ks-insight-table ks-insight-coverage' }, h('div', { className: 'ks-insight-row ks-insight-head', key: 'head' },
            h('span', null, t('insight.check')), h('span', null, t('insight.scope')), h('span', null, t('insight.coveredBy')), h('span', null, t('insight.result'))),
            filteredRows.map((row, index) => {
              const rowState = row.current ? 'covered' : row.result === 'passed' ? 'stale' : row.result === 'missing' ? 'missing' : 'unknown';
              return h('div', { className: 'ks-insight-row', key: row.criterionId || index, 'data-ks-object': 'criterion:' + row.criterionId, tabIndex: -1 },
                h('span', { title: row.check }, row.check),
                h('span', null, row.scope || '—'),
                h('span', null, [row.targetId ? shortId(row.targetId) : '', row.verifiedVersion != null ? 'v' + row.verifiedVersion : '', (row.coveredBy ?? []).length ? row.coveredBy.map(item => item.title || item.id).join(', ') : t('insight.noCoverage')].filter(Boolean).join(' · ')),
                h('span', { className: 'ks-stage-state', 'data-state': rowState }, h('span', { className: 'ks-stage-dot', 'aria-hidden': 'true' }), t('trace.state.' + rowState), ' · ', t('insight.result.' + (row.result || 'missing'))));
            })));
    }

    function EventOriginalRecord({ ctx, sessionId, requirementId, event, offset, t }) {
      const [record, setRecord] = React.useState(null), [failure, setFailure] = React.useState(null), [busy, setBusy] = React.useState(false);
      const controller = React.useRef(null);
      React.useEffect(() => () => controller.current?.abort(), [ctx, sessionId, requirementId, event.eventId, event.seq, offset]);
      const read = async () => {
        controller.current?.abort(); const ac = new AbortController(); controller.current = ac;
        setBusy(true); setFailure(null); setRecord(null);
        try {
          const query = event.refs?.detailQuery;
          if (query && (query.view !== 'events' || query.requirementId !== requirementId || query.offset !== offset || query.limit !== 1)) throw uiError('protocol', 'INVALID_EVENT_QUERY', 'event.originalUnavailable');
          const envelope = await rpc(ctx, sessionId, { type: 'query', view: 'events', requirementId, offset, limit: 1 }, ac.signal);
          if (ac.signal.aborted) return;
          const page = assertOK(envelope), row = page.events?.[0];
          if (envelope.requirementId !== requirementId || page.offset !== offset || page.limit !== 1 || row?.requirementId !== requirementId
            || row.seq !== event.seq || row.eventId !== event.eventId || row.type !== event.type || row.revision !== event.revision) throw uiError('protocol', 'EVENT_IDENTITY_CHANGED', 'event.originalUnavailable');
          setRecord(row);
        } catch (error) { if (!ac.signal.aborted) setFailure(error); }
        finally { if (controller.current === ac && !ac.signal.aborted) { controller.current = null; setBusy(false); } }
      };
      return h('div', null,
        h(Button, { small: true, id: eventFocusId(event, 'original'), disabled: busy, onClick: read }, t(busy ? 'loading' : 'event.openOriginal')),
        failure && h('p', { role: 'alert', className: 'ks-help' }, t('event.originalUnavailable'), ' · ', text(failure.code)),
        record && h('pre', { className: 'ks-code' }, pretty(record)));
    }
    function InsightTimeline({ state, t, onPage, onNavigate, ctx, sessionId, requirementId, req = null, scope = '*' }) {
      const [mode, setMode] = React.useState('events');
      if (state.status === 'loading' || state.status === 'idle') return h('p', { className: 'ks-help', role: 'status' }, t('insight.loading'));
      if (state.status === 'error') return h(Note, { tone: 'error', role: 'alert' }, t('insight.error'));
      const events = state.data?.timeline ?? [];
      const swimlanes = mode === 'swimlanes' ? computeSwimlaneModel(req, scope) : null;
      if (!events.length && mode === 'events') return h(Empty, { t }, h('p', null, t('insight.emptyTimeline')));
      const page = state.data?.summary?.events || { offset: 0, limit: 50, total: events.length, hasMore: false };
      const groups = timelineGroups(events);
      return h('div', null,
        h('div', { className: 'ks-toolbar', style: { marginBottom: 8 } },
          h('div', { className: 'ks-viewtoggle', role: 'group', 'aria-label': t('sub.timeline') },
            ['events', 'swimlanes'].map(item => h('button', {
              key: item, type: 'button', className: 'ks-subtab', 'aria-pressed': mode === item, onClick: () => setMode(item),
            }, t('insight.timelineMode.' + item)))),
          h('span', { className: 'ks-help' }, mode === 'swimlanes' ? t('insight.swimlanesHelp') : t('event.historyHint'))),
        mode === 'swimlanes'
          ? (!swimlanes?.lanes?.length ? h(Empty, { t }, h('p', null, t('insight.swimlanesEmpty')))
            : h('div', { className: 'ks-swimlanes' },
              h('div', { className: 'ks-meta' },
                h('span', null, when(new Date(swimlanes.minMs).toISOString())),
                h('span', { className: 'ks-spacer' }),
                h('span', null, swimlanes.hasOpenEnded ? t('insight.laneOpenEnded') : when(new Date(swimlanes.maxMs).toISOString()))),
              swimlanes.lanes.map(lane => h('div', { className: 'ks-swimlane-row', key: lane.id },
                h('div', { className: 'ks-swimlane-label' },
                  h('strong', null, lane.title),
                  lane.subtitle && h('span', null, lane.subtitle)),
                h('div', { className: 'ks-swimlane-track' }, lane.bars.map(bar => h('span', {
                  key: bar.id,
                  className: 'ks-swimlane-bar' + (bar.openEnded ? ' is-open' : ''),
                  'data-tone': bar.tone,
                  style: { left: bar.leftPct.toFixed(2) + '%', width: bar.widthPct.toFixed(2) + '%' },
                  title: `${bar.kind === 'checkpoint' ? t('insight.laneWait') : t('attempts')} · ${bar.status} (${when(new Date(bar.startMs).toISOString())} → ${bar.openEnded ? t('insight.laneOpenEnded') : when(new Date(bar.endMs).toISOString())})`,
                })))))))
          : h(React.Fragment, null,
            h('div', { className: 'ks-toolbar ks-insight-pager' },
              h('span', { className: 'ks-help' }, t('insight.range', { start: page.offset + 1, end: page.offset + events.length, total: page.total })),
              h(Button, { small: true, disabled: page.offset <= 0, onClick: () => onPage(Math.max(0, page.offset - page.limit)) }, t('insight.older')),
              h(Button, { small: true, disabled: !page.hasMore, onClick: () => onPage(page.nextOffset ?? page.offset + page.limit) }, t('insight.newer')),
              h(Button, { small: true, disabled: page.offset + page.limit >= page.total, onClick: () => onPage(Math.max(0, page.total - page.limit)) }, t('insight.latest'))),
            h('div', { className: 'ks-timeline' }, h('div', { className: 'ks-timeline-scroll' }, h('div', { className: 'ks-timeline-track' }, groups.map(group => h('section', { className: 'ks-timeline-day', key: group.day },
              h('header', { className: 'ks-timeline-day-head' }, h('time', { dateTime: group.day }, group.day), h('span', null, t('insight.timelineDay', { count: group.events.length }))),
              h('div', { className: 'ks-timeline-events' }, group.events.map(event => {
                const presentation = eventPresentation(event, t), refs = arr(event.refs?.items), offset = page.offset + events.indexOf(event);
                return h('details', { className: 'ks-timeline-event', 'data-family': eventFamily(event), key: event.seq, id: eventFocusId(event, 'reading') },
                  h('summary', { id: eventFocusId(event) }, h('span', { className: 'ks-timeline-event-type' }, presentation.heading), h('span', { className: 'ks-help' }, when(event.occurredAt))),
                  h('p', { className: 'ks-help' }, presentation.kind),
                  presentation.summary && h('p', { className: 'ks-event-summary' }, presentation.summary),
                  presentation.facts.length ? h('ul', { className: 'ks-list' }, presentation.facts.map((fact, index) => h('li', { key: index }, fact))) : h('p', { className: 'ks-help' }, t('event.factsNotRecorded')),
                  h('p', { className: 'ks-help' }, t('event.currentHint')),
                  refs.map((ref, index) => h('div', { key: ref.type + ':' + ref.id, className: 'ks-event-ref' },
                    h(Button, { small: true, ghost: true, id: eventFocusId(event, 'ref-' + index), 'data-ks-ref': ref.type + ':' + ref.id, disabled: ref.available !== true || !onNavigate,
                      onClick: () => onNavigate(null, null, ref) }, t('event.currentName', { name: ref.title || ref.id })),
                    h('span', { className: 'ks-help' }, typeof ref.type === 'string' && own(MESSAGES, 'history.type.' + ref.type) ? t('history.type.' + ref.type) : text(ref.type), ' · ', text(ref.id), ref.available !== true && ' · ' + t('event.refUnavailable')),
                    ref.titleTruncated && h('p', { className: 'ks-help' }, t('event.textTruncated', { bytes: ref.titleBytes })))),
                  event.refs?.truncated && h('p', { className: 'ks-help' }, t('event.refsTruncated', { shown: refs.length, total: event.refs.total })),
                  ['titleAtEvent', 'summaryAtEvent'].map(key => event.descriptionTruncation?.[key]?.truncated && h('p', { className: 'ks-help', key }, t('event.textTruncated', { bytes: event.descriptionTruncation[key].totalBytes }))),
                  h('details', { className: 'ks-tech', id: eventFocusId(event, 'technical') },
                    h('summary', { id: eventFocusId(event, 'trace') }, t('insight.timelineDetails')),
                    h('dl', { className: 'ks-timeline-facts' }, [
                      ['insight.timelineType', event.type], ['insight.timelineAction', event.action], ['insight.timelineEntity', [text(event.entityType), text(event.entityId)].filter(Boolean).join(' · ')],
                      ['insight.timelineRevision', event.revision], ['insight.timelineActor', actorLabel(event.actor, t)], ['insight.timelineReason', event.reason],
                    ].flatMap(([key, value], index) => [h('dt', { key: 'k' + index }, t(key)), h('dd', { key: 'v' + index }, text(value) || t('notRecorded'))])),
                    h('pre', { className: 'ks-code' }, pretty({ ...event, page: { offset: page.offset, limit: page.limit, total: page.total, hasMore: page.hasMore, nextOffset: page.nextOffset }, originalOffset: offset })),
                    ctx && h(EventOriginalRecord, { key: event.eventId || event.seq, ctx, sessionId, requirementId, event, offset, t })));
              })))))))));
    }

    function DesignRenderCompare({ ctx, sessionId, currentArtifact, previousArtifact, t }) {
      const [state, setState] = React.useState({ status: 'idle', currentUrl: null, previousUrl: null, error: null });
      const urls = React.useRef([]);
      const acRef = React.useRef(null);
      const genRef = React.useRef(0);
      const revokeAll = () => { while (urls.current.length) URL.revokeObjectURL(urls.current.pop()); };
      React.useEffect(() => {
        setState({ status: 'idle', currentUrl: null, previousUrl: null, error: null });
        return () => {
          genRef.current++;
          acRef.current?.abort();
          acRef.current = null;
          revokeAll();
        };
      }, [sessionId, currentArtifact.id, previousArtifact.id]);
      const loadBoth = async () => {
        acRef.current?.abort();
        revokeAll();
        const ac = new AbortController();
        acRef.current = ac;
        const token = ++genRef.current;
        setState({ status: 'loading', currentUrl: null, previousUrl: null, error: null });
        const loadOne = async art => {
          const loc = artifactLocation(art.uri);
          if (loc.kind !== 'file') throw fileFailure('artifact-file/invalid-uri', 'file.error.location');
          const bytes = await readVisualArtifactFile(ctx.remote?.workspaceFiles, sessionId, loc.path, ac.signal);
          if (ac.signal.aborted || genRef.current !== token) throw Object.assign(new Error('Cancelled'), { name: 'AbortError' });
          const mime = detectVisualAsset(art, bytes, loc.path);
          if (!mime) throw fileFailure('artifact-file/not-text', 'file.error.notText');
          const blob = mime === 'image/svg+xml'
            ? new Blob([sanitizeSvgMarkup(new TextDecoder('utf-8', { fatal: true }).decode(bytes.data))], { type: 'image/svg+xml' })
            : new Blob([bytes.data], { type: mime });
          const url = URL.createObjectURL(blob);
          if (ac.signal.aborted || genRef.current !== token) {
            URL.revokeObjectURL(url);
            throw Object.assign(new Error('Cancelled'), { name: 'AbortError' });
          }
          urls.current.push(url);
          return url;
        };
        try {
          const [previousUrl, currentUrl] = await Promise.all([loadOne(previousArtifact), loadOne(currentArtifact)]);
          if (ac.signal.aborted || genRef.current !== token) {
            URL.revokeObjectURL(previousUrl);
            URL.revokeObjectURL(currentUrl);
            return;
          }
          setState({ status: 'ready', previousUrl, currentUrl, error: null });
        } catch (error) {
          revokeAll();
          if (ac.signal.aborted || genRef.current !== token) return;
          setState({ status: 'error', previousUrl: null, currentUrl: null, error });
        } finally {
          if (acRef.current === ac) acRef.current = null;
        }
      };
      return h('div', { style: { marginTop: 6 } },
        h(Button, { small: true, disabled: state.status === 'loading', onClick: () => void loadBoth() }, h(Glyph, { name: 'split', size: 13 }), t('design.comparePrevious')),
        state.status === 'error' && h(Note, { tone: 'error', role: 'alert' }, fileErrorMessage(state.error, t)),
        state.status === 'ready' && h('div', { className: 'ks-canvas-compare' },
          h('div', null, h('p', { className: 'ks-help' }, t('design.previousRender') + ' · ' + previousArtifact.title), h(DiagramCanvas, { src: state.previousUrl, title: previousArtifact.title, t })),
          h('div', null, h('p', { className: 'ks-help' }, t('design.currentRender') + ' · ' + currentArtifact.title), h(DiagramCanvas, { src: state.currentUrl, title: currentArtifact.title, t }))));
    }

    function DesignView({ ctx, sessionId, req, scope, open, disabled, t }) {
      const artifacts = arr(req.artifacts).filter(artifact => ['design', 'design-render'].includes(artifact.kind)
        && recordInScope(req, artifact, scope) && !artifactRecordContext(req, artifact).history);
      const allRenders = arr(req.artifacts).filter(artifact => artifact.kind === 'design-render');
      const sources = artifacts.filter(artifact => artifact.kind === 'design');
      if (!sources.length) return h('section', { className: 'ks-panel' },
        h('div', { className: 'ks-panel-head' }, h('p', { className: 'ks-help' }, t('design.intro')),
          h(ActionButton, { action: 'register_artifact', seed: req?.stages?.length ? { kind: 'design', designFormat: 'mermaid' } : {}, open, disabled, t })),
        h(Empty, { t }, h('p', null, t('design.none'))));
      return h('section', { className: 'ks-panel' },
        h('div', { className: 'ks-panel-head' }, h('p', { className: 'ks-help' }, t('design.intro')),
          h(ActionButton, { action: 'register_artifact', seed: { kind: 'design', designFormat: 'mermaid' }, open, disabled, t })),
        sources.map(source => {
          const renders = artifacts.filter(artifact => artifact.kind === 'design-render' && artifact.designRenderOf === source.id);
          return h('article', { className: 'ks-artifact-card', key: source.id },
            h('div', { className: 'ks-artifact-head' }, h('div', null, h('h3', null, source.title),
              h('div', { className: 'ks-meta' }, h('span', { className: 'ks-badge info' }, t('design.format') + ': ' + (source.designFormat || '—')),
                source.designReview && h('span', { className: 'ks-badge ' + (source.designReview.decision === 'approved' ? 'success' : 'warning') },
                  t('design.review.' + source.designReview.decision)))),
            h('div', { className: 'ks-toolbar' }, h(ActionButton, { action: 'register_artifact', seed: { kind: 'design-render', designRenderOf: source.id, designFormat: 'svg', stageId: source.stageId, taskId: source.taskId }, open, disabled, t }),
              h(ActionButton, { action: 'review_design', seed: { artifactId: source.id }, open, disabled, t }))),
            (source.designSource || inlineArtifactText(source)) && h('div', { className: 'ks-artifact-body' }, h('h4', null, t('design.source')), h('pre', { className: 'ks-file-text' }, source.designSource || inlineArtifactText(source))),
            source.designReview?.notes && h('p', { className: 'ks-help' }, source.designReview.notes),
            h(ArtifactFile, { ctx, sessionId, req, artifact: source, attempt: null, t }),
            renders.length > 0 && h('div', { className: 'ks-block' }, h('h4', null, t('design.render')),
              renders.map(render => {
                const previousRender = render.supersedes ? allRenders.find(item => item.id === render.supersedes) : null;
                return h('div', { key: render.id },
                  h('p', { className: 'ks-help' }, render.title),
                  h(ArtifactFile, { ctx, sessionId, req, artifact: render, attempt: null, t }),
                  previousRender && ctx && sessionId && h(DesignRenderCompare, { ctx, sessionId, currentArtifact: render, previousArtifact: previousRender, t }));
              })),
            h('details', { className: 'ks-tech' }, h('summary', null, t('technicalDetails')),
              h(Values, { t, pairs: [['field.id', source.id], ['field.kind', source.kind], ['design.format', source.designFormat], ['field.uri', source.uri], ['field.stageId', source.stageId]] })));
        }));
    }

    function QuickstartDialog({ ctx, sessionId, projectRoot, disabled, onClose, onManual, t }) {
      const [raw, setRaw] = React.useState('');
      const [workspace, setWorkspace] = React.useState(projectRoot || '');
      const [workspaces, setWorkspaces] = React.useState([]);
      const [busy, setBusy] = React.useState(false);
      const [picking, setPicking] = React.useState(false);
      const uiWorkspace = ctx.get('uiWorkspace');
      const canPick = typeof uiWorkspace?.pickDirectory === 'function';
      const [failure, setFailure] = React.useState(null);
      const field = React.useId();
      const dialogRef = React.useRef(null);
      const stateRef = React.useRef({ busy: false, picking: false, onClose });
      stateRef.current = { busy, picking, onClose };
      React.useEffect(() => {
        const onEsc = event => {
          if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
          event.preventDefault();
          event.stopPropagation();
          if (!stateRef.current.busy && !stateRef.current.picking) stateRef.current.onClose?.();
        };
        window.addEventListener('keydown', onEsc, true);
        return () => window.removeEventListener('keydown', onEsc, true);
      }, []);
      const onDialogKeyDown = event => {
        if (event.key !== 'Tab' || !dialogRef.current) return;
        const nodes = [...dialogRef.current.querySelectorAll('button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')]
          .filter(node => node.offsetParent !== null);
        if (!nodes.length) return;
        const first = nodes[0], last = nodes.at(-1);
        if (!dialogRef.current.contains(document.activeElement) || document.activeElement === dialogRef.current) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
          return;
        }
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      };
      React.useEffect(() => {
        if (!sessionId) return undefined;
        const ac = new AbortController();
        rpc(ctx, sessionId, { type: 'query', view: 'workspaces' }, ac.signal)
          .then(envelope => { if (!ac.signal.aborted) setWorkspaces(arr(assertOK(envelope).workspaces)
            .map(item => typeof item === 'string' ? { path: item, title: '' } : { path: String(item?.path || ''), title: String(item?.title || '') })
            .filter(item => item.path)); })
          .catch(() => {});
        return () => ac.abort();
      }, [ctx, sessionId]);
      React.useEffect(() => { if (!workspace && projectRoot) setWorkspace(projectRoot); }, [projectRoot, workspace]);
      const optionsByPath = new Map();
      const addOption = (path, title = '') => {
        const value = typeof path === 'string' ? path.trim() : '';
        if (!value) return;
        const existing = optionsByPath.get(value);
        if (existing) { if (!existing.title && title) existing.title = title; return; }
        optionsByPath.set(value, { path: value, title: title || '' });
      };
      addOption(projectRoot);
      for (const item of workspaces) addOption(item.path, item.title);
      addOption(workspace);
      const options = [...optionsByPath.values()];
      const pickDirectory = async () => {
        if (!canPick || picking || busy || disabled) return;
        setFailure(null); setPicking(true);
        try {
          const picked = await uiWorkspace.pickDirectory();
          if (typeof picked === 'string' && picked.trim()) setWorkspace(picked.trim());
        } catch {
          setFailure(t('quickstart.pickFailed'));
        } finally {
          setPicking(false);
        }
      };
      const submit = async event => {
        event.preventDefault();
        if (busy || disabled || !workspace) return;
        setFailure(null); setBusy(true);
        try {
          const envelope = await rpc(ctx, sessionId, { type: 'quickstart', raw, workspace }, new AbortController().signal);
          const result = assertOK(envelope);
          const target = String(result.sessionId || '');
          if (!target) throw new Error(t('quickstart.failed'));
          const ui = ctx.get('uiWorkspace');
          if (!ui?.openSession) throw new Error(t('quickstart.openFailed'));
          await ui.openSession(target);
          onClose();
        } catch (error) {
          setFailure(error?.message || String(error));
        } finally {
          setBusy(false);
        }
      };
      return h('div', { className: 'ks-modal ks-modal-top', 'data-ks-modal-top': 'true', role: 'presentation' },
        h('div', { className: 'ks-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('quickstart.title'), tabIndex: -1, ref: dialogRef, onKeyDown: onDialogKeyDown },
          h('form', { className: 'ks-quickstart', onSubmit: submit },
            h('h2', { className: 'ks-heading' }, t('quickstart.title')),
            h('p', { className: 'ks-form-intro' }, t('quickstart.intro')),
            h('label', { className: 'ks-field', htmlFor: field }, h('span', { className: 'ks-label' }, t('quickstart.label')),
              h('textarea', { id: field, rows: 6, value: raw, disabled: busy || disabled, autoFocus: true,
                placeholder: t('quickstart.placeholder'), onChange: event => setRaw(event.target.value) })),
            h('div', { className: 'ks-field' }, h('span', { className: 'ks-label' }, t('quickstart.workspace')),
              h('div', { style: { display: 'flex', alignItems: 'center', gap: 6 } },
                options.length > 1 || canPick
                  ? h('select', { value: workspace, disabled: busy || disabled || picking, onChange: event => setWorkspace(event.target.value) },
                    options.map(option => h('option', { key: option.path, value: option.path },
                      option.title ? option.title + ' — ' + option.path : option.path)))
                  : h('input', { type: 'text', value: workspace, disabled: busy || disabled || picking,
                    onChange: event => setWorkspace(event.target.value) }),
                canPick && h(Button, { small: true, type: 'button', disabled: busy || disabled || picking, onClick: pickDirectory },
                  t('quickstart.pickWorkspace')))),
            h('p', { className: 'ks-help' }, t('quickstart.workspaceHint')),
            h('p', { className: 'ks-help' }, t('quickstart.note')),
            failure && h('p', { className: 'ks-warnline', role: 'alert' }, failure),
            h('div', { className: 'ks-form-actions' },
              h(Button, { primary: true, type: 'submit', disabled: busy || disabled || !raw.trim() || !workspace }, busy ? t('quickstart.busy') : t('quickstart.analyze')),
              h(Button, { type: 'button', disabled: busy, onClick: onClose }, t('cancel')),
              h(Button, { type: 'button', ghost: true, disabled: busy, onClick: onManual }, t('quickstart.manual')))))) ;
    }

    function CommandPalette({ open, onClose, req, projects, cap, disabled, onSelectTab, onNavigate, onOpenAction, onChooseProject, t }) {
      const [query, setQuery] = React.useState('');
      const [activeIndex, setActiveIndex] = React.useState(0);
      const inputRef = React.useRef(null);
      const dialogRef = React.useRef(null);
      const onCloseRef = React.useRef(onClose);
      onCloseRef.current = onClose;
      React.useEffect(() => {
        if (!open) return undefined;
        setQuery('');
        setActiveIndex(0);
        const timer = window.setTimeout(() => inputRef.current?.focus(), 0);
        return () => window.clearTimeout(timer);
      }, [open]);
      React.useEffect(() => {
        if (!open) return undefined;
        const onEsc = event => {
          if (event.key !== 'Escape' || event.defaultPrevented) return;
          event.preventDefault();
          event.stopPropagation();
          onCloseRef.current?.();
        };
        window.addEventListener('keydown', onEsc, true);
        return () => window.removeEventListener('keydown', onEsc, true);
      }, [open]);
      if (!open) return null;
      const items = [];
      if (req) {
        const tabTargets = [
          ['projectOverview', 'tab.overview'], ['tasks', 'sub.tasks'], ['stages', 'sub.stages'],
          ['stories', 'sub.stories'], ['evidence', 'sub.evidence'], ['design', 'sub.design'],
          ['reports', 'sub.reports'], ['integration', 'sub.integration'], ['history', 'sub.history'],
          ['dependencies', 'sub.dependencies'], ['traceability', 'sub.traceability'], ['timeline', 'sub.timeline'],
        ];
        for (const [id, key] of tabTargets) items.push({ group: 'tabs', id: 'tab:' + id, label: t(key), meta: t('tab.overview') === t(key) ? '' : id, run: () => onSelectTab(id) });
        for (const story of arr(req.stories)) items.push({ group: 'objects', id: 'story:' + story.id, label: story.title || story.id, meta: t('enum.story'), run: () => onNavigate('stories', story.id, { type: 'story', id: story.id }) });
        for (const stage of arr(req.stages)) items.push({ group: 'objects', id: 'stage:' + stage.id, label: displayStageTitle(req, stage, t), meta: t('enum.stage'), run: () => onNavigate('stages', stage.storyId || '', { type: 'stage', id: stage.id }) });
        for (const task of arr(req.tasks)) items.push({ group: 'objects', id: 'task:' + task.id, label: task.title || task.id, meta: t('enum.task'), run: () => onNavigate('tasks', task.storyId || '', { type: 'task', id: task.id }) });
        for (const artifact of arr(req.artifacts).slice(0, 60)) items.push({ group: 'objects', id: 'artifact:' + artifact.id, label: artifact.title || artifact.id, meta: t('evidence'), run: () => onNavigate('evidence', artifact.storyId || '', { type: 'artifact', id: artifact.id }) });
        if (!disabled) {
          for (const action of ['add_story', 'add_task', 'add_dependency', 'register_artifact', 'record_issue', 'record_decision', 'update_requirement']) {
            if (actionPermitted(cap, action, {}, req)) items.push({ group: 'actions', id: 'act:' + action, label: t('action.' + action), meta: t('action'), run: () => onOpenAction(action) });
          }
        }
      }
      for (const proj of arr(projects)) {
        if (proj.id === req?.id) continue;
        items.push({ group: 'projects', id: 'proj:' + proj.id, label: proj.title || proj.id, meta: proj.status ? t('requirementStatus.' + proj.status) : '', run: () => onChooseProject(proj.id) });
      }
      const needle = query.trim().toLowerCase();
      const filtered = (needle ? items.filter(item => `${item.label} ${item.meta} ${item.id}`.toLowerCase().includes(needle)) : items).slice(0, 40);
      const safeIndex = filtered.length ? Math.min(activeIndex, filtered.length - 1) : 0;
      const runItem = item => { if (!item) return; onClose(); item.run(); };
      const onKeyDown = event => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose(); return; }
        if (event.key === 'Tab' && dialogRef.current) {
          const focusables = [...dialogRef.current.querySelectorAll('button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])')].filter(el => el.offsetParent !== null);
          if (!focusables.length) return;
          const first = focusables[0], last = focusables.at(-1);
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
          return;
        }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          if (!filtered.length) return;
          const delta = event.key === 'ArrowDown' ? 1 : -1;
          const nextIdx = (safeIndex + delta + filtered.length) % filtered.length;
          setActiveIndex(nextIdx);
          if (document.activeElement && document.activeElement !== inputRef.current && document.activeElement !== dialogRef.current && dialogRef.current?.contains?.(document.activeElement)) {
            dialogRef.current.querySelectorAll('.ks-cmdk-item')[nextIdx]?.focus();
          }
          return;
        }
        if (event.key === 'Enter' && event.target?.tagName !== 'BUTTON' && filtered[safeIndex]) { event.preventDefault(); runItem(filtered[safeIndex]); }
      };
      const groups = ['tabs', 'objects', 'actions', 'projects'];
      return h('div', { className: 'ks-cmdk-backdrop', role: 'presentation', onClick: event => { if (event.target === event.currentTarget) onClose(); } },
        h('div', { ref: dialogRef, tabIndex: -1, className: 'ks-cmdk-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('cmdk.title'), onKeyDown },
          h('input', { ref: inputRef, type: 'search', className: 'ks-cmdk-input', value: query, placeholder: t('cmdk.placeholder'), 'aria-label': t('cmdk.placeholder'),
            onChange: event => { setQuery(event.target.value); setActiveIndex(0); } }),
          h('div', { className: 'ks-cmdk-list', role: 'listbox' },
            !filtered.length ? h('p', { className: 'ks-empty-line', style: { padding: '16px 10px' } }, t('cmdk.empty'))
              : groups.map(groupKey => {
                const groupItems = filtered.filter(item => item.group === groupKey);
                if (!groupItems.length) return null;
                return h(React.Fragment, { key: groupKey },
                  h('div', { className: 'ks-cmdk-group' }, t('cmdk.group.' + groupKey)),
                  groupItems.map(item => {
                    const idx = filtered.indexOf(item);
                    return h('button', {
                      key: item.id, type: 'button', role: 'option', 'aria-selected': idx === safeIndex,
                      className: 'ks-cmdk-item' + (idx === safeIndex ? ' is-active' : ''),
                      onFocus: () => setActiveIndex(idx),
                      onMouseEnter: () => setActiveIndex(idx),
                      onClick: () => runItem(item),
                    }, h('span', null, item.label), item.meta && h('span', { className: 'ks-meta' }, item.meta));
                  }));
              })),
          h('div', { className: 'ks-cmdk-foot' }, h('span', null, t('cmdk.hint')), h('span', { className: 'ks-kbd' }, 'Esc'))));
    }

    function Workbench({ ctx, sessionId, mainActive, preferences }) {
      const t = useT(ctx);
      const preferenceSnapshot = usePreferences(preferences);
      const appearance = appearanceOf(preferenceSnapshot.value?.appearance);
      const data = useWorkbench(ctx, sessionId);
      const [scope, setScope] = React.useState('*');
      const [tab, setTab] = React.useState('projectOverview');
      const [view, setView] = React.useState(appearance.defaultView);
      const [focus, setFocus] = React.useState('*');
      const [settingsOpen, setSettingsOpen] = React.useState(false);
      const [readinessInfoOpen, setReadinessInfoOpen] = React.useState(false);
      const [query, setQuery] = React.useState('');
      const [importWarnings, setImportWarnings] = React.useState([]);
      React.useEffect(() => setView(appearance.defaultView), [appearance.defaultView]);
      const [editor, setEditor] = React.useState(null);
      const [quickstart, setQuickstart] = React.useState(false);
      const [cmdkOpen, setCmdkOpen] = React.useState(false);
      const [tabIndicator, setTabIndicator] = React.useState({ left: 0, width: 0, ready: false });
      const tabListRef = React.useRef(null);
      const [navigation, setNavigation] = React.useState(null), [navigationNotice, setNavigationNotice] = React.useState(null);
      const [readingTaskId, setReadingTaskId] = React.useState(null);
      const readingReturn = React.useRef(null);
      const [expandedStories, setExpandedStories] = React.useState([]);
      const [storyReads, setStoryReads] = React.useState({});
      const [storyReload, setStoryReload] = React.useState(0);
      const storyReadSequence = React.useRef(0), storyReadControllers = React.useRef(new Map());
      const storyReadsRef = React.useRef(storyReads);
      const navigationReturn = React.useRef(null), navigationSequence = React.useRef(0), navigationController = React.useRef(null);
      const [insight, setInsight] = React.useState({ status: 'idle', data: null, error: null });
      const [insightOffset, setInsightOffset] = React.useState(0);
      const [insightKey, setInsightKey] = React.useState(0);
      const insightSequence = React.useRef(0);
      const insightLatest = React.useRef(false);
      const root = React.useRef(null);
      const editorPane = React.useRef(null);
      const opener = React.useRef(null);
      const req = data.requirement;
      const cap = data.capabilities;
      const readiness = useReadiness(ctx, sessionId, req, scope, data.readinessKey, data.projectRoot, data.refresh);
      storyReadsRef.current = storyReads;
      const storyIdentity = JSON.stringify([sessionId, req?.id, req?.revision]);
      const expandedStoryKey = expandedStories.join('|');
      const capKnown = cap !== null && cap !== undefined;
      const readOnly = capKnown && cap.canMutate !== true;
      const disabled = data.writeBusy || !!data.pending || !!editor || !capKnown || cap.canMutate !== true;
      const canCreate = data.projectCapabilities?.canMutate === true && data.projectCapabilities?.projectOpen === true;
      const clearNavigation = React.useCallback(() => {
        navigationSequence.current++; navigationController.current?.abort(); navigationController.current = null;
        navigationReturn.current = null; readingReturn.current = null; setNavigation(null); setNavigationNotice(null);
      }, []);
      const open = React.useCallback((action, seed = {}, options = {}) => {
        if (data.writeBusy || data.pending || editor) return;
        clearNavigation();
        opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setEditor({ id: uuid(), action, seed: deepCopy(seed), locked: options.locked || [], advanced: options.advanced === true,
          snapshot: deepCopy(req), revision: options.projection?.observation.requirementRevision ?? req?.revision, requirementId: req?.id, projection: options.projection,
          sessionId, projectRoot: data.projectRoot, templates: deepCopy(data.overview.templates) });
      }, [data.writeBusy, data.pending, editor, req, sessionId, data.projectRoot, data.overview.templates, clearNavigation]);
      const panelRef = React.useRef(null);
      React.useEffect(() => { if (req) panelRef.current?.focus({ preventScroll: true }); }, [tab, req?.id]);
      const choose = id => { clearNavigation(); data.choose(id); setScope('*'); setTab('projectOverview'); setFocus('*'); setExpandedStories([]); setStoryReads({}); if (root.current) root.current.scrollTop = 0; };
      const toggleStory = React.useCallback(storyId => {
        setExpandedStories(previous => previous.includes(storyId) ? previous.filter(id => id !== storyId) : [...previous, storyId]);
      }, []);
      const reloadStory = React.useCallback(storyId => {
        const entry = storyReadControllers.current.get(storyId);
        if (entry) { entry.controller.abort(); storyReadControllers.current.delete(storyId); }
        setStoryReads(previous => { const next = { ...previous }; delete next[storyId]; return next; });
        setStoryReload(value => value + 1);
      }, []);
      const back = React.useCallback(() => {
        if (editor && !window.confirm(t('discardDraft'))) return;
        if (data.selectedId) { choose(null); return; }
        ctx.layout.selectPanel(null);
      }, [ctx, editor, t, data.selectedId]);
      const discardEditor = React.useCallback(() => {
        if (data.writeBusy) return;
        if (window.confirm(t('discardDraft'))) setEditor(null);
      }, [data.writeBusy, t]);
      React.useEffect(() => {
        if (!editor || !editorPane.current) return;
        const pane = editorPane.current;
        const field = pane.querySelector('input:not(:disabled):not([type=hidden]), select:not(:disabled), textarea:not(:disabled)');
        (field || pane).focus();
      }, [editor?.id]);
      React.useEffect(() => {
        if (editor || !opener.current) return;
        const node = opener.current;
        opener.current = null;
        node.focus?.();
      }, [editor]);
      const editorKeyDown = event => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          discardEditor();
          return;
        }
        if (event.key !== 'Tab' || !editorPane.current) return;
        const nodes = [...editorPane.current.querySelectorAll('button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')]
          .filter(node => node.offsetParent !== null);
        if (!nodes.length) return;
        const first = nodes[0], last = nodes.at(-1);
        if (!editorPane.current.contains(document.activeElement) || document.activeElement === editorPane.current) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
          return;
        }
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      };
      React.useEffect(() => {
        if (settingsOpen) return undefined;
        const onKey = event => {
          const target = event.target;
          if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k'
            && (mainActive || root.current?.contains(target) || target === document.body)
            && !editor && !quickstart && !(data.writeBusy || !!data.pending) && !root.current?.querySelector('.ks-modal-top')) {
            event.preventDefault();
            setCmdkOpen(value => !value);
            return;
          }
          if (!mainActive || event.key !== 'Escape' || event.defaultPrevented || editor || quickstart || cmdkOpen || target?.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName)) return;
          if (root.current?.querySelector('.ks-modal, .ks-drawer-backdrop, .ks-cmdk-backdrop, .is-fullscreen')) return;
          if (root.current?.contains(target) || target === document.body) { event.preventDefault(); ctx.layout.selectPanel(null); }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, [ctx, mainActive, editor, quickstart, cmdkOpen, settingsOpen, data.writeBusy, data.pending]);
      React.useEffect(() => {
        if (!editor) return undefined;
        const protect = event => { event.preventDefault(); event.returnValue = ''; };
        window.addEventListener('beforeunload', protect);
        return () => window.removeEventListener('beforeunload', protect);
      }, [editor]);
      const INSIGHT_VIEWS = ['dependencies', 'traceability', 'timeline'];
      React.useEffect(() => {
        if (!req || !INSIGHT_VIEWS.includes(tab)) return undefined;
        const sequence = ++insightSequence.current;
        const ac = new AbortController();
        setInsight({ status: 'loading', data: null, error: null });
        rpc(ctx, sessionId, { type: 'query', view: 'insight', requirementId: req.id, limit: 50, offset: insightOffset }, ac.signal)
          .then(envelope => {
            if (sequence !== insightSequence.current || ac.signal.aborted) return;
            setInsight({ status: 'ready', data: assertOK(envelope), error: null });
          })
          .catch(error => {
            if (sequence !== insightSequence.current || ac.signal.aborted) return;
            setInsight({ status: 'error', data: null, error });
          });
        return () => ac.abort();
      }, [ctx, sessionId, req?.id, req?.revision, tab, insightOffset, insightKey]);
      React.useEffect(() => { insightLatest.current = false; setInsightOffset(0); }, [req?.id]);
      React.useEffect(() => {
        if (tab !== 'timeline' || insight.status !== 'ready' || insightLatest.current) return;
        const page = insight.data?.summary?.events;
        if (page && page.total > page.limit && page.offset === 0) {
          insightLatest.current = true;
          setInsightOffset(Math.max(0, page.total - page.limit));
        }
      }, [tab, insight]);
      const onSubmit = async (spec, payload, revision, projection) => {
        const result = await data.mutate(spec.action, payload, revision, 'mutate', projection ? { projection, current: readiness.current, channel: readinessChannel(projection.action, projection.observation.audience) } : {});
        if (result.ok) {
          setEditor(current => current?.id === spec.id ? null : current);
          if (['record_issue', 'resolve_issue', 'record_decision', 'checkpoint_decide'].includes(spec.action)) void data.refresh();
        }
        return result;
      };
      const run = (action, payload, projection) => data.mutate(action, payload, projection?.observation.requirementRevision ?? req?.revision, 'run',
        projection ? { projection, current: readiness.current, channel: readinessChannel(projection.action, projection.observation.audience) } : { channel: 'agent' });
      const onNavigate = async (name, nextScope, ref = null) => {
        if (editor) { setNavigationNotice('browse.finishDraft'); return; }
        clearNavigation();
        const ac = new AbortController(); navigationController.current = ac;
        const token = navigationSequence.current;
        if (!ref) { setTab(name); setScope(nextScope); if (name === 'tasks') setFocus('*'); return; }
        const sourceNode = document.activeElement;
        navigationReturn.current = { tab, scope, focus, insightOffset, timelineScroll: root.current?.querySelector('.ks-timeline-scroll')?.scrollLeft, expanded: [...(root.current?.querySelectorAll('.ks-timeline details[open]') || [])].map(node => node.id), taskId: readingTaskId, navigation, node: sourceNode, focusId: sourceNode?.id, objectKey: sourceNode?.closest?.('[data-ks-object]')?.getAttribute('data-ks-object'), scroll: root.current?.scrollTop,
          storyId: sourceNode?.closest?.('[data-ks-story-reader]')?.getAttribute('data-ks-story-reader') || null, storyExpanded: [...expandedStories] };
        let location = resolveObjectLocation(ref, req);
        setNavigationNotice(null);
        if (location.missing && ref.type === 'relation') {
          try {
            let offset = 0, revision = null;
            for (let pages = 0; pages < 2048; pages++) {
              const envelope = await rpc(ctx, sessionId, { type: 'query', view: 'relations', requirementId: req.id, offset, limit: 100 }, ac.signal);
              if (ac.signal.aborted || token !== navigationSequence.current) return;
              const page = assertOK(envelope);
              if (envelope.requirementId !== req.id || !Number.isSafeInteger(envelope.revision) || revision !== null && envelope.revision !== revision
                || page.offset !== offset || page.limit !== 100 || !Array.isArray(page.relations) || typeof page.hasMore !== 'boolean'
                || page.hasMore && (!Number.isSafeInteger(page.nextOffset) || page.nextOffset <= offset)) throw uiError('protocol', 'INVALID_RELATION_PAGE', 'readiness.invalid');
              revision = envelope.revision;
              const row = page.relations.find(row => row.id === ref.id);
              if (row) { location = { view: 'dependencies', scope: '*', ref, row }; break; }
              if (!page.hasMore) break;
              if (pages === 2047) throw uiError('protocol', 'RELATION_PAGE_LIMIT', 'readiness.invalid');
              offset = page.nextOffset;
            }
          } catch (error) { if (ac.signal.aborted || token !== navigationSequence.current) return; location = { ...location, error }; }
        }
        if (location.missing && location.detail) {
          try {
            const envelope = await rpc(ctx, sessionId, { type: 'query', view: location.detail, requirementId: req.id, [location.detail + 'Id']: ref.id }, ac.signal);
            if (ac.signal.aborted || token !== navigationSequence.current) return;
            const result = assertOK(envelope), row = result[location.detail];
            const stage = arr(req.stages).find(stage => stage.id === row?.stageId), task = arr(req.tasks).find(task => task.id === row?.taskId);
            const attempt = arr(req.attempts).find(attempt => attempt.id === row?.attemptId);
            if (envelope.requirementId !== req.id || row?.id !== ref.id || row.requirementId && row.requirementId !== req.id
              || row.stageId && !stage || row.taskId && (!task || row.stageId && task.stageId !== row.stageId)
              || row.attemptId && (!attempt || row.taskId && attempt.taskId !== row.taskId)
              || row.storyId && (!arr(req.stories).some(story => story.id === row.storyId)
                || stage && (stage.storyId || '') !== row.storyId || task && (task.storyId || '') !== row.storyId)) throw uiError('protocol', 'INVALID_DETAIL', 'readiness.invalid');
            // A separately read record is only a detail, never merged into current admission facts.
            location = { ...location, detailRow: row };
          } catch (error) { if (ac.signal.aborted || token !== navigationSequence.current) return; location = { ...location, error }; }
        }
        if (ac.signal.aborted || token !== navigationSequence.current) return;
        setNavigation({ ref, location, token });
        setTab(location.view || 'projectOverview'); setScope(location.scope ?? '*'); setFocus('*');
        if (location.missing) setNavigationNotice(location.detailRow ? 'readiness.detailOnly' : 'readiness.targetMissing');
      };
      React.useEffect(() => {
        clearNavigation();
        setExpandedStories([]); setStoryReads({});
        return () => { navigationSequence.current++; navigationController.current?.abort(); navigationReturn.current = null; };
      }, [req?.id, sessionId, clearNavigation]);
      React.useEffect(() => () => {
        for (const entry of storyReadControllers.current.values()) entry.controller.abort();
        storyReadControllers.current.clear();
      }, [req?.id, sessionId]);
      React.useEffect(() => {
        const controllers = storyReadControllers.current;
        const wanted = new Set(expandedStories);
        for (const [storyId, entry] of controllers) {
          if (!wanted.has(storyId) || entry.identity !== storyIdentity) { entry.controller.abort(); controllers.delete(storyId); }
        }
        setStoryReads(previous => {
          const next = {};
          for (const [storyId, value] of Object.entries(previous)) if (wanted.has(storyId) && value.identity === storyIdentity) next[storyId] = value;
          return Object.keys(next).length === Object.keys(previous).length ? previous : next;
        });
        if (!req || !sessionId) return;
        const known = new Set(arr(req.stories).map(story => story.id));
        const read = (payload, signal) => rpc(ctx, sessionId, payload, signal);
        for (const storyId of expandedStories) {
          if (!known.has(storyId)) continue;
          const existing = storyReadsRef.current[storyId];
          if (existing?.identity === storyIdentity && (existing.status === 'ready' || controllers.has(storyId))) continue;
          const controller = new AbortController();
          const generation = ++storyReadSequence.current;
          controllers.set(storyId, { controller, identity: storyIdentity });
          setStoryReads(previous => ({ ...previous, [storyId]: { status: 'loading', identity: storyIdentity, generation } }));
          const active = () => !controller.signal.aborted && controllers.get(storyId)?.controller === controller;
          readReadinessFacts(read, req, sessionId, storyId, controller.signal, active, generation).then(result => {
            if (!active()) return;
            controllers.delete(storyId);
            setStoryReads(previous => previous[storyId]?.generation === generation
              ? { ...previous, [storyId]: { status: 'ready', identity: storyIdentity, generation, facts: result.facts } } : previous);
          }, error => {
            if (!active()) return;
            controllers.delete(storyId);
            const status = ['READINESS_UNAVAILABLE', 'UNKNOWN_ACTION', 'INVALID_INPUT'].includes(error?.code) ? 'unavailable'
              : error?.code === 'READINESS_REVISION_CHANGED' ? 'stale' : 'error';
            setStoryReads(previous => previous[storyId]?.generation === generation
              ? { ...previous, [storyId]: { status, identity: storyIdentity, generation, error } } : previous);
          });
        }
      }, [storyIdentity, expandedStoryKey, storyReload]);
      React.useEffect(() => {
        if (!navigation || !root.current || scope !== navigation.location.scope || navigation.location.missing
          || ['dependencies', 'traceability'].includes(tab) && ['idle', 'loading'].includes(insight.status)) return undefined;
        const token = navigation.token;
        const frame = window.requestAnimationFrame(() => {
          if (token !== navigationSequence.current || !root.current) return;
          const node = [...root.current.querySelectorAll('[data-ks-object]')].find(node => node.getAttribute('data-ks-object') === navigation.ref.type + ':' + navigation.ref.id);
          if (!node) { setNavigationNotice('readiness.targetNotVisible'); panelRef.current?.focus(); return; }
          for (let parent = node.parentElement; parent && parent !== root.current; parent = parent.parentElement) if (parent.tagName === 'DETAILS') parent.open = true;
          setNavigationNotice(null); node.scrollIntoView({ block: 'center', behavior: 'auto' }); node.focus({ preventScroll: true });
        });
        return () => window.cancelAnimationFrame(frame);
      }, [navigation, tab, scope, readingTaskId, insight.status, req?.revision]);
      const observedNavigation = React.useRef(null);
      React.useEffect(() => {
        if (!navigation || navigation.location.missing || navigation.location.scope !== scope || !['requirement', 'story', 'stage'].includes(navigation.ref.type)
          || observedNavigation.current === navigation.token || readiness.status !== 'ready') return;
        observedNavigation.current = navigation.token; void readiness.observe(navigation.ref);
      }, [navigation, scope, readiness.status]);
      const returnToReading = () => {
        const previous = navigationReturn.current; if (!previous) return;
        clearNavigation();
        const token = navigationSequence.current;
        setNavigation(previous.navigation ? { ...previous.navigation, token } : previous.taskId ? { ref: { type: 'task', id: previous.taskId }, location: { taskId: previous.taskId, scope: previous.scope }, token } : null);
        setTab(previous.tab); setScope(previous.scope); setFocus(previous.focus);
        if (Array.isArray(previous.storyExpanded)) setExpandedStories(previous.storyExpanded);
        if (previous.tab === 'timeline') { insightLatest.current = true; setInsightOffset(previous.insightOffset); }
        readingReturn.current = { ...previous, token };
      };
      React.useEffect(() => {
        const previous = readingReturn.current;
        if (!previous || previous.tab !== tab || previous.scope !== scope) return undefined;
        if (tab === 'timeline' && (insight.status === 'idle' || insight.status === 'loading'
          || insight.status === 'ready' && insight.data?.summary?.events.offset !== previous.insightOffset)) return undefined;
        const frame = window.requestAnimationFrame(() => {
          if (previous.token !== navigationSequence.current || !root.current || readingReturn.current !== previous) return;
          readingReturn.current = null;
          for (const id of previous.expanded || []) { const details = document.getElementById(id); if (root.current.contains(details)) details.open = true; }
          root.current.scrollTop = previous.scroll || 0;
          const timeline = root.current.querySelector('.ks-timeline-scroll'); if (timeline) timeline.scrollLeft = previous.timelineScroll || 0;
          const exact = previous.node?.isConnected ? previous.node
            : [...root.current.querySelectorAll('[id], [data-ks-object]')].find(node => previous.focusId && node.id === previous.focusId);
          if (exact) exact.focus({ preventScroll: true });
          else if (previous.storyId) {
            const story = root.current.querySelector('[data-ks-story-reader="' + previous.storyId + '"]');
            if (story) { (story.querySelector('.ks-story-toggle') || story).focus({ preventScroll: true }); setNavigationNotice('overview.storyFocusFallback'); }
            else { panelRef.current?.focus(); setNavigationNotice('readiness.focusFallback'); }
          } else {
            const object = [...root.current.querySelectorAll('[data-ks-object]')].find(node => previous.objectKey && node.getAttribute('data-ks-object') === previous.objectKey);
            if (object) object.focus({ preventScroll: true });
            else { panelRef.current?.focus(); setNavigationNotice('readiness.focusFallback'); }
          }
        });
        return () => window.cancelAnimationFrame(frame);
      }, [tab, scope, insight, navigation, readingTaskId]);
      const instanceId = React.useId();
      const panelId = instanceId + '-panel';
      const facts = req ? overviewFacts(req, scope) : null;
      const needs = facts ? facts.attentionTasks.length + facts.submittedTasks.length + facts.attentionStages.length + facts.checkpoints.length + facts.issues.length : 0;
      const scopedStories = arr(req?.stories).filter(story => scope === '*' || story.id === scope);
      const scopedTasks = facts ? facts.tasks : [];
      const acceptedCounts = readinessCounts(readiness, req, scope);
      const scopedArtifacts = arr(req?.artifacts).filter(artifact => recordInScope(req, artifact, scope) && !artifactRecordContext(req, artifact).history);
      const scopedPending = facts ? facts.stages.filter(stage => stage.status === 'waiting_confirmation').length : 0;
      const panels = {
        projectOverview: () => h(ProjectOverview, { req, scope, onNavigate, onTasks: lane => { clearNavigation(); setFocus(lane); setTab('tasks'); }, canDecide: cap?.canDecide === true, t,
          readiness, acceptedCounts, expandedStories, storyReads, onToggleStory: toggleStory, reloadStory,
          ...(typeof ctx !== 'undefined' ? { ctx, sessionId } : {}),
          canAutopilot: cap?.canAutopilot === true,
          ...(typeof data !== 'undefined' ? { onRefresh: () => void data.refresh() } : {}) }),
        tasks: () => h(TasksView, { req, scope, open, disabled, nativeAvailable: cap?.nativeExecution === true, view, onView: value => { clearNavigation(); setView(value); }, focus, onFocus: value => { clearNavigation(); setFocus(value); }, sessionId, onNavigate, navigation, onSelection: setReadingTaskId, onReadingIntent: clearNavigation, t }),
        evidence: () => h(EvidenceView, { ctx, sessionId, req, scope, open, disabled, onNavigate, t }),
        stages: () => h(StagesView, { req, scope, open, disabled, onReports: () => { clearNavigation(); setTab('reports'); }, onNavigate, t }),
        stories: () => h(StoriesView, { req, scope, open, disabled, onNavigate, t }),
        reports: () => h(ReportsView, { req, scope, open, disabled: data.writeBusy || !!data.pending || !!editor, canDecide: cap?.canDecide === true, canMutate: cap?.canMutate === true, onNavigate,
          ...(typeof ctx !== 'undefined' ? { ctx, sessionId } : {}), t }),
        integration: () => h(IntegrationView, { req, scope, open, disabled, onNavigate, t }),
        history: () => h(HistoryView, { ctx, sessionId, req, t }),
        dependencies: () => h(InsightDependencies, { state: insight, req, onNavigate, navigation, t }),
        traceability: () => h(InsightTraceability, { state: insight, req, navigation, t }),
        timeline: () => h(InsightTimeline, { state: insight, t, ctx, sessionId, requirementId: req.id, req, scope, onNavigate, onPage: offset => { clearNavigation(); insightLatest.current = true; setInsightOffset(offset); } }),
        design: () => h(DesignView, { ctx, sessionId, req, scope, open, disabled, t }),
      };
      const listed = data.overview.requirements.filter(row =>
        !query.trim() || [row.title, row.goal].some(value => text(value).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())));
      const catalogFilters = data.listFilters;
      const workspaceValue = catalogFilters.scope === 'all' ? 'all' : catalogFilters.workspaceRoot || 'current';
      const currentWorkspace = data.project?.workspaceRoot || data.projectRoot;
      const workspaceLabel = path => path?.split(/[\\\\/]/).filter(Boolean).at(-1) || path;
      const workspaceOptions = data.workspaceChoices.filter(item => item.path !== currentWorkspace
        && (catalogFilters.workspaceRoot === null || item.path !== catalogFilters.workspaceRoot));
      const changeWorkspace = value => {
        if (value === 'all') data.setListFilters({ ...catalogFilters, scope: 'all', workspaceRoot: null });
        else if (value === 'current') data.setListFilters({ ...catalogFilters, scope: 'workspace', workspaceRoot: null });
        else data.setListFilters({ ...catalogFilters, scope: 'workspace', workspaceRoot: value });
      };
      const changeArchive = value => data.setListFilters({ ...catalogFilters, archive: value });
      const changeStatus = value => data.setListFilters({ ...catalogFilters, status: value === '*' ? null : value });
      const clearListFilters = () => { setQuery(''); data.setListFilters({ scope: 'workspace', workspaceRoot: null, archive: 'exclude', status: null }); };
      const locked = data.writeBusy || !!data.pending || !!editor;
      const retainImportWarning = warning => setImportWarnings(previous => previous.some(item => item.code === warning.code && item.stagePath === warning.stagePath)
        ? previous : [...previous, { ...warning }]);
      const GROUPS = [
        ['overview', 'tab.overview', ['projectOverview']],
        ['work', 'tab.work', ['tasks', 'stages']],
        ['delivery', 'tab.delivery', ['stories', 'evidence', 'design']],
        ['records', 'tab.records', ['reports', 'integration', 'history']],
        ['insight', 'tab.insight', ['dependencies', 'traceability', 'timeline']],
      ];
      const SUB_LABELS = { tasks: 'sub.tasks', stages: 'sub.stages', stories: 'sub.stories', evidence: 'sub.evidence', design: 'sub.design', reports: 'sub.reports', integration: 'sub.integration', history: 'sub.history', dependencies: 'sub.dependencies', traceability: 'sub.traceability', timeline: 'sub.timeline' };
      const groupOf = name => GROUPS.find(group => group[2].includes(name)) || GROUPS[0];
      const currentGroup = groupOf(tab);
      const switchGroup = group => {
        const next = group[2].includes(tab) ? tab : (group[0] === 'delivery' ? 'stories' : group[2][0]);
        clearNavigation(); setTab(next);
        if (group[0] === 'work') setFocus('*');
      };
      const moveGroup = (event, group) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const index = GROUPS.indexOf(group);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? GROUPS.length - 1
          : (index + (event.key === 'ArrowRight' ? 1 : -1) + GROUPS.length) % GROUPS.length;
        switchGroup(GROUPS[next]);
        root.current?.querySelector('[data-tab="' + GROUPS[next][0] + '"]')?.focus();
      };
      React.useEffect(() => {
        const nav = tabListRef.current;
        if (!nav) return;
        const activeBtn = nav.querySelector('[aria-selected="true"]');
        if (activeBtn) setTabIndicator({ left: activeBtn.offsetLeft || 0, width: activeBtn.offsetWidth || 0, ready: true });
      }, [tab, req?.id, currentGroup[0], needs]);
      if (settingsOpen) return h(SettingsPage, { ctx, preferences, closeLabel: t('settings.back'), onClose: () => setSettingsOpen(false) });
      const storyChoices = storyScopeChoices(req, scope, t);
      return h(ReadinessContext.Provider, { value: { state: readiness, current: readiness.current, req, cap, open, run, onNavigate, busy: data.writeBusy || !!data.pending || !!editor } }, h('div', { className: 'ks-root ks-density-' + appearance.density + (req ? ' ks-selected-workspace' : '') + (readOnly ? ' ks-readonly' : ''), ref: root }, (typeof document !== 'undefined' && document.head?.querySelector?.('style[data-ks-style="workbench"]')) ? null : h('style', null, CSS + WORKBENCH_CSS), h('div', { className: 'ks-shell' },
        h('header', { className: 'ks-top' },
          h(Button, { ghost: true, small: true, onClick: back, 'aria-label': req ? t('allProjects') : t('back') }, h(Glyph, { name: 'back' }), req ? t('allProjects') : t('back')),
          req ? h('h1', { className: 'ks-title', title: req.title, 'data-ks-object': 'requirement:' + req.id, tabIndex: -1 }, req.title) : h('h1', { className: 'ks-title' }, t('title')),
          req && h(Status, { value: req.status, kind: 'requirement', t }),
          !req && data.overview.loaded && h('span', { className: 'ks-pill' }, data.overview.total),
          h('span', { className: 'ks-spacer' }),
          h('div', { className: 'ks-toolbar' },
            sessionId && h(Button, { small: true, ghost: true, disabled: locked, onClick: () => setCmdkOpen(true), title: t('cmdk.title') }, h(Glyph, { name: 'command', size: 13 }), t('cmdk.button')),
            sessionId && h(IconButton, { label: t('refresh'), disabled: data.listBusy || data.detailBusy || data.writeBusy, onClick: data.refresh }, h(Glyph, { name: 'refresh' })),
            h(IconButton, { label: t('settings.open'), disabled: locked, onClick: () => { clearNavigation(); setSettingsOpen(true); } }, h(Glyph, { name: 'settings' })),
            !req && sessionId && h(Button, { primary: true, disabled: !canCreate || locked, onClick: () => setQuickstart(true) }, h(Glyph, { name: 'plus' }), t('newRequirement')),
            req && h('details', { className: 'ks-menu' }, h('summary', { className: 'ks-button small' }, t('projectActions')),
              h('div', null,
                !req.archive?.archivedAt && req.status !== 'cancelled' && h(ActionButton, { action: 'update_requirement', seed: { ...req, shared: typeof req.shared === 'object' ? req.shared.content : req.shared }, open, disabled, t }),
                !req.archive?.archivedAt && !['delivered', 'cancelled'].includes(req.status) && h(Button, { small: true, ghost: true,
                  disabled: locked || !actionPermitted(cap, 'set_paused', { paused: req.status !== 'paused' }, req),
                  onClick: () => open('set_paused', { paused: req.status !== 'paused', reason: '' }, { locked: ['paused'] }) }, t(req.status === 'paused' ? 'resumeProject' : 'pauseProject')),
                !req.archive?.archivedAt && !['delivered', 'cancelled'].includes(req.status) && h(Button, { small: true, ghost: true,
                  disabled: locked || !actionPermitted(cap, 'cancel_requirement', { archive: true }, req),
                  onClick: () => open('cancel_requirement', { archive: true, reason: '' }) }, t('archive.cancelAndArchive')),
                !req.archive?.archivedAt && !['delivered', 'cancelled'].includes(req.status) && h(Button, { small: true, ghost: true,
                  disabled: locked || !actionPermitted(cap, 'cancel_requirement', { archive: false }, req),
                  onClick: () => open('cancel_requirement', { archive: false, reason: '' }) }, t('cancelProject')),
                ['delivered', 'cancelled'].includes(req.status) && !req.archive?.archivedAt && h(Button, { small: true, ghost: true,
                  disabled: locked || !actionPermitted(cap, 'set_archived', { archived: true }, req),
                  onClick: () => open('set_archived', { archived: true, reason: '' }, { locked: ['archived'] }) }, t('archive.project')),
                cap?.canTransfer === true && h(ActionButton, { action: 'transfer_leader', seed: { newSessionId: sessionId, reason: '' }, open, disabled: locked, t }),
                !req.archive?.archivedAt && !['delivered', 'cancelled'].includes(req.status) && h(ActionButton, { action: 'deliver_requirement', open, disabled, t }))))),
        importWarnings.map((warning, index) => h(Note, { key: warning.code + ':' + (warning.stagePath || index), tone: 'warning', role: 'alert' },
          h('p', null, h('strong', null, t('import.cleanupWarning'))),
          h('div', { className: 'ks-meta' }, h('code', null, warning.code)),
          h('p', null, warning.message),
          (warning.stagePath || warning.cause) && h('details', { className: 'ks-tech' }, h('summary', null, t('errorDetails')),
            h(Values, { t, pairs: [['import.stagePath', warning.stagePath]] }),
            warning.cause && h('pre', { className: 'ks-code' }, pretty(warning.cause))))),
        !sessionId ? h('section', { className: 'ks-welcome' }, h(Icon, { size: 44 }), h('h2', null, t('noSession')), h('p', null, t('sessionHelp')),
          h(Button, { onClick: back }, t('openConversation')), h('p', { className: 'ks-help' }, t('noSessionSettings')))
          : h(React.Fragment, null,
            h(ErrorBox, { error: data.error, t, onClear: data.clearError, req, onNavigate }),
            data.contextReceipt && h(Note, { tone: 'warning' }, h('p', null, t('recordedElsewhere')), h(Values, { t, pairs: [['projectRoot', data.contextReceipt.projectRoot], ['field.id', data.contextReceipt.requirementId], ['revision', data.contextReceipt.revision]] })),
            data.notice && (data.notice === 'contextChanged' ? h(Note, { tone: 'warning', role: 'status' }, t(data.notice))
              : h('p', { className: 'ks-feedback-success ks-help', role: 'status' }, t(data.notice === 'saved' ? 'savedBrief' : data.notice))),
            data.pending && h(Note, { tone: 'warning' }, h('p', null, t('uncertain')), h('div', { className: 'ks-toolbar', style: { marginTop: 6 } }, h(Button, { small: true, disabled: data.writeBusy, onClick: data.refresh }, t('confirmOutcome')),
              h(Button, { small: true, disabled: data.writeBusy, onClick: async () => { const result = await data.retry(); if (result.ok) setEditor(null); } }, t('retrySame'))), h('div', { className: 'ks-meta' }, t('requestId') + ': ' + data.pending.payload.requestId)),
            quickstart && h(QuickstartDialog, { ctx, sessionId, projectRoot: data.projectRoot, disabled: locked, onClose: () => setQuickstart(false),
              onManual: () => { setQuickstart(false); open('create_requirement'); }, t }),
            h(CommandPalette, {
              open: cmdkOpen && !editor && !quickstart,
              onClose: () => setCmdkOpen(false),
              req, projects: data.overview.requirements, cap, disabled,
              onSelectTab: nextTab => { clearNavigation(); setTab(nextTab); if (nextTab === 'tasks') setFocus('*'); },
              onNavigate,
              onOpenAction: (action, seed, opts) => open(action, seed, opts),
              onChooseProject: id => choose(id),
              t,
            }),
            editor && h('div', { className: 'ks-modal ks-modal-top', 'data-ks-modal-top': 'true', role: 'presentation', onClick: event => { if (event.target === event.currentTarget) discardEditor(); } },
              h('div', { className: 'ks-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('action.' + editor.action), tabIndex: -1, ref: editorPane, onKeyDown: editorKeyDown },
                h(ActionForm, { key: editor.id, ctx, sessionId, projectRoot: data.projectRoot, capabilities: editor.action === 'create_requirement' ? data.projectCapabilities : cap, requirement: req, spec: editor,
                  onClose: () => { if (!data.writeBusy) setEditor(null); }, onSubmit, writeBusy: data.writeBusy, unresolved: !!data.pending, onNavigate, readiness, t }))),
            !data.selectedId && h(React.Fragment, null,
              h('div', { className: 'ks-searchrow' },
                h('input', { type: 'search', placeholder: t('searchProjects'), 'aria-label': t('searchProjects'), value: query, onChange: event => setQuery(event.target.value) }),
                h('select', { 'aria-label': t('catalog.workspace'), value: workspaceValue, onChange: event => changeWorkspace(event.target.value) },
                  h('option', { value: 'current' }, t('catalog.currentWorkspace') + (currentWorkspace ? ' · ' + workspaceLabel(currentWorkspace) : '')),
                  h('option', { value: 'all' }, t('catalog.allWorkspaces')),
                  workspaceOptions.map(item => h('option', { key: item.path, value: item.path }, item.title || workspaceLabel(item.path))),
                  catalogFilters.workspaceRoot && !workspaceOptions.some(item => item.path === catalogFilters.workspaceRoot)
                    && h('option', { value: catalogFilters.workspaceRoot }, workspaceLabel(catalogFilters.workspaceRoot))),
                h('select', { 'aria-label': t('catalog.archiveFilter'), value: catalogFilters.archive, onChange: event => changeArchive(event.target.value) },
                  h('option', { value: 'exclude' }, t('catalog.archiveExclude')),
                  h('option', { value: 'only' }, t('catalog.archiveOnly')),
                  h('option', { value: 'include' }, t('catalog.archiveInclude'))),
                h('select', { 'aria-label': t('filterStatus'), value: catalogFilters.status || '*', onChange: event => changeStatus(event.target.value) },
                  h('option', { value: '*' }, t('allStatuses')), ['active', 'paused', 'delivered', 'cancelled'].map(value => h('option', { key: value, value }, t('requirementStatus.' + value)))),
                h('span', { className: 'ks-spacer' }),
                data.overview.loaded && h('span', { className: 'ks-help' }, t('loaded', { loaded: listed.length, total: data.overview.total }))),
              data.listBusy && !data.overview.loaded && h('div', { className: 'ks-project-grid', 'aria-hidden': true }, [0, 1, 2].map(key => h(SkeletonCard, { key }))),
              data.overview.loaded && !data.overview.requirements.length
                ? (data.overview.allTotal > 0
                  ? h('section', { className: 'ks-welcome' }, h('h2', null, t('noMatch')),
                    h('p', null, t('catalog.noMatchScope')),
                    h('div', { className: 'ks-toolbar' },
                      catalogFilters.archive === 'exclude' && h(Button, { onClick: () => changeArchive('include') }, t('catalog.archiveInclude')),
                      catalogFilters.scope !== 'all' && h(Button, { onClick: () => changeWorkspace('all') }, t('catalog.viewAllWorkspaces')),
                      catalogFilters.archive !== 'exclude' && catalogFilters.scope === 'all'
                        && h(Button, { onClick: clearListFilters }, t('clearFilters'))))
                  : h('section', { className: 'ks-welcome' }, h('h2', null, t('emptyProject')), h('p', null, t('emptyProjectHelp')),
                    h(Button, { primary: true, disabled: !canCreate || locked, onClick: () => setQuickstart(true) }, t('newRequirement'))))
                : listed.length ? h('div', { className: 'ks-project-grid' }, listed.map(row => {
                  const summary = projectCounts(row), rowProgress = taskProgress(row);
                  const need = summary ? summary.waitingConfirmations + summary.submittedTasks : 0;
                  return h('article', { className: 'ks-project-card' + (row.archivedAt ? ' ks-archived' : ''), key: row.id },
                    h('div', { className: 'ks-project-head' }, h('h3', null, h('button', { type: 'button', className: 'ks-card-title', disabled: locked, onClick: () => choose(row.id) }, row.title)),
                      row.archivedAt && h('span', { className: 'ks-badge info' }, t('catalog.archived')),
                      h(Status, { value: row.status, kind: 'requirement', t })),
                    summary ? h('div', { className: 'ks-project-status' },
                      h('span', { className: 'ks-grow' }, need > 0 ? h('span', { className: 'ks-warnline' }, t('needsYouCount', { count: need })) : h('span', { className: 'ks-help' }, t('nothingNeedsYou'))),
                      h('span', { className: 'ks-help' }, t('acceptedCount', rowProgress))) : h('span', { className: 'ks-help' }, t('countsUnavailable')),
                    h('p', { className: 'ks-card-goal' }, row.goal || t('noSummary')),
                    summary ? h('div', { className: 'ks-chips' },
                      h('span', null, t('storyCount', { count: summary.stories })),
                      summary.activeAttempts > 0 && h('span', null, t('overview.activeRuns', { count: summary.activeAttempts }))) : null,
                    h('div', { className: 'ks-card-foot' },
                      h('span', { className: 'ks-help' }, [
                        row.project?.workspaceRoot?.split(/[\\\\/]/).filter(Boolean).at(-1) || '',
                        row.archivedAt ? t('catalog.archivedAt', { date: when(row.archivedAt) }) : '',
                        row.purgedAt ? t('catalog.purged') : row.expiresAt ? t('catalog.expiresAt', { date: when(row.expiresAt) }) : '',
                      ].filter(Boolean).join(' · ')),
                      h(Button, { small: true, disabled: locked, onClick: () => choose(row.id) }, t('openProject'))),
                    h('details', { className: 'ks-tech' }, h('summary', null, t('technicalDetails')), h(Values, { t, pairs: [['projectId', row.id], ['workspaceRoot', row.project?.workspaceRoot], ['dataPath', row.project?.dataPath], ['revision', row.revision], ['archive.archivedAt', row.archivedAt], ['archive.reasonLabel', row.archiveReason], ['archive.purgedAt', row.purgedAt]] })));
                })) : data.overview.loaded && h(Empty, { t }, h('p', null, t('noMatch')), h(Button, { small: true, onClick: clearListFilters }, t('clearFilters'))),
              h('div', { className: 'ks-toolbar', style: { marginTop: 10 } }, data.overview.hasMore && h(Button, { small: true, disabled: data.listBusy || !Number.isFinite(data.overview.nextOffset), onClick: data.loadMore }, t('loadMore'))),
              h('div', { style: { marginTop: 14 } }, h(LegacyImport, { ctx, sessionId, disabled: locked || data.projectCapabilities?.canMutate !== true, onImported: data.refresh, onWarning: retainImportWarning, t }))),
            data.selectedId && data.detailBusy && h('p', { className: 'ks-help', role: 'status', style: { padding: '6px 0' } }, t(req ? 'updating' : 'loading')),
            data.selectedId && !req && h('p', { className: 'ks-help', style: { padding: '6px 0' } }, t('loading')),
            req && h(React.Fragment, null,
              h('div', { className: 'ks-readiness-status', role: 'status', tabIndex: 0 },
                h('div', { className: 'ks-readiness-row' },
                  h('span', { className: 'ks-readiness-dot', 'data-state': readiness.status, 'aria-hidden': 'true' }),
                  h('span', { className: 'ks-readiness-label' }, t('readiness.state.' + readiness.status)),
                  h('button', { type: 'button', className: 'ks-readiness-info-btn', 'aria-expanded': readinessInfoOpen, onClick: () => setReadinessInfoOpen(value => !value) }, t('readiness.about')),
                  h('span', { className: 'ks-spacer' }),
                  h(Button, { small: true, ghost: true, disabled: locked || readiness.status === 'loading', onClick: () => void readiness.observe(null) }, t('readiness.refresh'))),
                readinessInfoOpen && h('p', { className: 'ks-help ks-readiness-hint' }, t('readiness.observationHint')),
                readiness.error && h('details', null, h('summary', null, t('errorDetails')), h('pre', { className: 'ks-code' }, pretty({ code: readiness.error.code, message: readiness.error.message, details: readiness.error.details })))),
              (navigation || navigationNotice) && h(Note, { role: 'status' },
                navigationNotice && h('p', null, t(navigationNotice)), navigation && h('p', { className: 'ks-help' }, navigation.ref.type + ' · ' + navigation.ref.id),
                navigationReturn.current && h(Button, { small: true, onClick: returnToReading }, t('readiness.return')),
                navigation?.location?.detailRow && h('details', { open: true }, h('summary', null, t('details')), h('pre', { className: 'ks-code' }, pretty(navigation.location.detailRow))),
                navigation?.location?.error && h('pre', { className: 'ks-code' }, pretty({ code: navigation.location.error.code, message: navigation.location.error.message }))),
              data.waitError && h(Note, { tone: 'warning' }, h('p', null, t('watchUnavailable')), h(Button, { small: true, onClick: data.refresh }, t('refresh'))),
              req.goal && h('p', { className: 'ks-project-goal', title: req.goal }, req.goal),
              h('div', { className: 'ks-statline' },
                h('span', null, acceptedCounts && acceptedCounts.total > 0 ? t('readiness.acceptedCount', acceptedCounts)
                  : acceptedCounts ? t('overview.storyNoTasks') : t('readiness.countsUnavailable')),
                h('span', null, t('storyCount', { count: scopedStories.length })),
                h('span', null, t('resultCount', { count: scopedArtifacts.length })),
                scopedPending > 0 && h('span', { className: 'ks-warnline' }, t('stageDecisions', { count: scopedPending })),
                h('span', { className: 'ks-grow' }),
                storyChoices.length > 0 && h('label', { className: 'ks-scope' }, t('scopeShort'),
                  h('select', { value: scope, onChange: event => { clearNavigation(); setScope(event.target.value); setExpandedStories([]); setStoryReads({}); } }, h('option', { value: '*' }, t('allStories')), h('option', { value: '' }, t('sharedStages')),
                    storyChoices.map(item => h('option', { value: item.value, key: item.value }, item.label))))),
              readOnly && (req.archive?.archivedAt
                ? h(ArchiveBanner, { req, canUnarchive: cap?.canUnarchive === true, busy: locked,
                  onUnarchive: () => open('set_archived', { archived: false, reason: '' }, { locked: ['archived'] }), t })
                : h(LeaderContinue, { ctx, req, sessionId, disabled: locked, canDecide: cap?.canDecide === true, t })),
              h('nav', { className: 'ks-tabs', role: 'tablist', 'aria-label': t('tabs.label'), ref: tabListRef }, GROUPS.map(group => {
                const activeGroup = currentGroup[0] === group[0];
                return h('button', { key: group[0], id: instanceId + '-tab-' + group[0], type: 'button', role: 'tab', 'data-tab': group[0], className: 'ks-tab',
                  'aria-selected': activeGroup, 'aria-controls': panelId, tabIndex: activeGroup ? 0 : -1,
                  onClick: () => switchGroup(group), onKeyDown: event => moveGroup(event, group) },
                  t(group[1]), group[0] === 'overview' && needs > 0 && h('span', { className: 'ks-pill warn' }, needs));
              }),
                tabIndicator.ready && h('span', { className: 'ks-tab-indicator', 'aria-hidden': 'true', style: { transform: `translateX(${tabIndicator.left}px)`, width: tabIndicator.width + 'px' } })),
              currentGroup[2].length > 1
                ? h('div', { className: 'ks-subtabs', role: 'group', 'aria-label': t('subtabs.label') }, currentGroup[2].map(name => h('button', { key: name, type: 'button', className: 'ks-subtab', 'aria-pressed': tab === name, onClick: () => { clearNavigation(); setTab(name); } }, t(SUB_LABELS[name] || name))))
                : h('div', { className: 'ks-subtabs ks-subtabs-empty', 'aria-hidden': 'true' }),
              currentGroup[0] === 'delivery' && h(DeliveryRecord, { req, t }),
              h('div', { className: 'ks-tabpanel', role: 'tabpanel', id: panelId, ref: panelRef, tabIndex: -1, 'aria-labelledby': instanceId + '-tab-' + currentGroup[0] }, panels[tab] ? panels[tab]() : panels.projectOverview()),
              tab === 'projectOverview' && h(ProjectFacts, { req, data, cap, t }),
              currentGroup[0] === 'records' && h(AdvancedChooser, { ctx, sessionId, req, capabilities: cap, open, disabled: locked || !capKnown, t }))))));
    }
    /* KEYSTONE_END_VIEWS */

    function mountHeadStyle(key, id, css) {
      if (typeof document === 'undefined' || !document.head || typeof document.createElement !== 'function') return undefined;
      let el = document.head.querySelector?.('style[data-ks-style="' + key + '"]') || document.getElementById?.(id) || null;
      const owned = !el;
      if (!el) {
        el = document.createElement('style');
        el.id = id;
        el.setAttribute('data-ks-style', key);
        document.head.appendChild(el);
      }
      el.textContent = css;
      return () => { if (owned) el.remove?.(); };
    }

    return {
      inject: ['slots', 'locale', 'layout', 'remote', 'remote.commands', 'remote.workspaceFiles'],
      apply(ctx) {
        ctx.effect(() => {
          const dispose = ctx.locale.register(NS, DICTS);
          return typeof dispose === 'function' ? dispose : undefined;
        });
        ctx.effect(() => mountHeadStyle('entry', 'dsh-keystone-entry-styles', ENTRY_CSS));
        ctx.effect(() => mountHeadStyle('workbench', 'dsh-keystone-workbench-styles', CSS + WORKBENCH_CSS));
        const t = ctx.locale.bind(NS);
        const preferences = createPreferences();
        ctx.inject(['configForms'], child => {
          child.effect(() => preferences.connect(child.configForms.get('keystone')));
        });
        function Settings(props) { return h(SettingsPage, { ctx, preferences, onClose: typeof props.close === 'function' ? props.close : undefined }); }
        function Main(props) {
          const sessionId = props.useSessions(snapshot => Object.values(snapshot.byId).find(row => (row.retainedBy.mainView ?? 0) > 0)?.id);
          const activePanel = props.usePanelInfo(info => info.activePanelId);
          return h(Workbench, { ctx, sessionId, mainActive: activePanel === 'keystone', preferences });
        }
        function Conversation(props) { return h(Workbench, { ctx, sessionId: props.sessionId, mainActive: false, preferences }); }
        // The sidebar owns its button, label, and panel selection. This renderer is artwork only.
        function Sidebar(props) { return h(Icon, { size: props.size }); }
        function Shortcut() {
          const tr = useT(ctx);
          return h(React.Fragment, null, (typeof document !== 'undefined' && document.head?.querySelector?.('style[data-ks-style="entry"]')) ? null : h('style', null, ENTRY_CSS), h('button', { type: 'button', className: 'ks-shortcut', title: tr('title'), 'aria-label': tr('title'), onClick: () => ctx.layout.selectPanel('keystone') }, h(Icon, { size: 18 })));
        }
        const entries = [
          [{ name: 'settings.section', id: 'keystone', order: 65, label: () => t('title') }, Settings],
          [{ name: 'sidebar.panellist', id: 'keystone', order: 65, label: () => t('title') }, Sidebar],
          [{ name: 'main', key: 'keystone' }, Main],
          [{ name: 'conversation.view', id: 'keystone', order: 55, label: () => t('title') }, Conversation],
          [{ name: 'conversation.input.left', id: 'keystone-shortcut', order: 65, label: () => t('title') }, Shortcut],
        ];
        for (const [options, component] of entries) ctx.slots.inject(options.name, () => ctx.slots.register(options, component));
      },
    };
  },
});
