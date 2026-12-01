# keystone-ui-cockpit-polish

## 概述

聚焦提升 `dsh-keystone` 工作台的信息密度、操作层次与审阅效率，不修改状态机、权限边界与静态主题契约：

1. **顶部去噪与按钮权重重塑**：收紧 `.ks-readiness-status`（将长篇观测免责声明收纳至按需展开详情）与 `.ks-readonly-banner`，并把 `ArtifactFile` 的「下载原文件」降级为次按钮，突出真正的推进与裁决动作。
2. **5 步自动推进驾驶舱（`AutopilotBar`）**：从真实 `conductor.trace` / `stopReason` / `req` 状态派生「准备 → 执行 → 宿主验证 → 评审 → 检查点」5 步流水线状态，拒绝伪造百分比进度。
3. **一屏 Checkpoint 审阅台与直达裁决**：在 `CheckpointEvidencePacket` 与 `ReportsView` 中并排呈现宿主实跑验证明细、阶段任务统计、主题变量着色（零颜色字面量）的可展开 Unified Diff 视图与变更文件标签，并提供直达 `checkpoint_decide`（仍严格走 `USER_ONLY` 真实用户命令与精确绑定）的「批准检查点 / 退回修改」快捷触发按钮，同时支持概览页待确认条目直达精确定位的检查点卡片。
4. **宿主实跑优先的成果与证据视图（`EvidenceView`）**：当存在验证记录时将验证区前置，按 `host_run` 实跑凭据优先排序并增加门禁通过汇总徽章，使真实测试证明无需翻越文档卡片即可一目了然。

## 文档索引

- [requirements.md](requirements.md)
- [proposal.md](proposal.md)
- [design.md](design.md)
- [plan.md](plan.md)
- [tasks.md](tasks.md)
