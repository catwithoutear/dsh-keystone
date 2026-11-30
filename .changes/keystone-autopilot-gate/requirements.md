# 需求：零维护税执行、宿主实跑门禁与自动推进到确认点

## 问题

1. 主会话和专家子会话需要花费大量上下文注意力在状态机维护上（手工逐一创建并绑定 worktree、在 `report_stage` 中穷举全部 `verificationIds`、逐阶段拼装 `report_stage` + `advance_stage`、手动追踪代码改动）。
2. `record_verification` 允许 Agent 自填 `tool_run`，内核只登记展示而不执行真实命令或锚定工作区 Git 提交与脏状态。
3. Keystone 已经具备 DAG 依赖、准入投影、目录写锁互斥与原生子会话派发，但缺乏宿主级主动推进循环，仍需人工或主会话逐轮推动。

## 目标

- **减税**：保留现有 32 动作底层原子语义与完全向后兼容性，同时新增高杠杆自动路径（`report_stage` 缺省自动收集、`conclude_stage`、`provision_workspace`、attempt 自动捕获 Git diff 并在 `_settle_attempt` 严格快进 `workspace.head`）。
- **验真**：`host_run` 验证只能由宿主 `runtime` 写入，锚定真实执行命令、退出码、耗时、工作区 `gitHead`、`gitDirty` 与全量输出文件 SHA-256。
- **推进**：`KeystoneConductor` 按 DAG 与目录互斥并发派发、自动验真、自动拉起隔离只读 Diff Reviewer、在预算内打回修复，并在 `USER_ONLY` 人工确认点停下提供真实审阅包。

## 非目标

- 不绕过或代办 `checkpoint_decide`、`transfer_leader`、`set_archived` 等 `USER_ONLY` 真实用户边界。
- 不将 `unknown` / `cancelling` 执行静默标为完成，也不引入会关闭仍在继续主会话的 `drainDescendants()`。
- 不破坏旧版聚合读取或已有 `test/*.js` 契约语义。
