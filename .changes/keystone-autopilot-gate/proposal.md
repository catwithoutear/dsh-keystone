# 方案建议：`keystone-autopilot-gate`

将现有 32 动作状态机保留为确定性底层微码，在其之上叠加三层宿主能力：

1. **宿主减税层**：扩展 `report_stage` 自动收集缺省列表；提供 `conclude_stage` 原子收尾；提供 `provision_workspace` 幂等创建/复用并绑定 Git worktree；在 `_settle_attempt` 自动记录 `gitSnapshot` 并在严格快进祖先关系成立时推进绑定 `workspace.head`。
2. **真实门禁层（`src/verifier.js`）**：允许工程/交付项/任务声明可选 `verifyCommands`，由宿主直接执行（支持超时杀进程组），将真实 Git 与输出 SHA 固化到 `_record_host_verification`（`basis: 'host_run'`）。
3. **编排推进层（`src/conductor.js`）**：提供可取消、有步数和重试上限的 `autopilot` / `autopilot_stop`、`view=conductor` / `view=diff`，以及工作台一键「自动推进到确认点」和审阅包 UI。
