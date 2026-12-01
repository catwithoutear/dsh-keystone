# 方案建议：`keystone-ui-cockpit-polish`

在不更改任何后端状态机、数据库 schema、权限边界与宿主主题变量合约的前提下，在前端工作台（`client.src.js`）完成四项高杠杆信息架构与视觉层次改造：

1. **顶部去噪与按钮权重**：
   - 将 `.ks-readiness-status` 收敛为单行状态条，将长篇观测免责说明放入按需展开的 `<details class="ks-readiness-info">`；
   - 让 `.ks-readonly-banner` 文本列自适应伸展并在右侧单行对齐主会话跳转按钮；
   - 通过 `ReadinessPanel` `compact` 模式消除检查点卡片内重复的过期提醒；
   - 将 `ArtifactFile` 的「下载原文件」从 `.primary` 降为次级按钮。
2. **5 步自动推进驾驶舱（`AutopilotBar`）**：新增纯函数 `autopilotPipelineSteps`，严格依据 `conductor` 轨迹与需求真实状态展示 `准备 / 执行 / 宿主验证 / 评审 / 检查点` 5 个流水线胶囊节点，绝不伪造百分比。
3. **一屏 Checkpoint 审阅台与直达裁决**：在 `CheckpointEvidencePacket` 中分类渲染宿主验证列表（含退出码、Git 快照、耗时及可展开输出）、阶段任务汇总标签、变更文件芯片及零颜色字面量（`color-mix` + 宿主 `--ks-*`）的 Unified Diff；在 `ReportsView` 中提供直达 `USER_ONLY` 精确绑定裁决表单的「批准检查点 / 退回修改」入口；在 `ProjectOverview` 支持待确认事项一键跳转并聚焦到确切检查点卡片。
4. **宿主实跑前置（`EvidenceView`）**：当存在验证记录时将验证区置顶，通过 `sortVerificationsForDisplay` 将 `host_run` 实跑凭据优先排前并标注「宿主验证通过 X / Y」汇总徽章。
