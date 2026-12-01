# 需求：`keystone-ui-cockpit-polish`

1. 消除项目详情顶部的冗长解释文本堆叠，将 `ks-readiness-status` 的提示文案收敛为可展开气泡/折叠项，同时保留 `role="status"`、观察状态与刷新按钮；收紧只读浏览条与卡片内部重复的 `ReadinessPanel` 提示。
2. 修正按钮视觉层次：`ArtifactFile` 的 `Download original file` 不再占用主按钮样式（`.primary`），主强调位留给真正的状态推进与检查点裁决按钮。
3. 升级 `AutopilotBar` 为 5 步物理流水线（`Provision` / `Execute` / `Host verify` / `Review` / `Checkpoint`），仅依据 `conductor` 与 `requirement` 真实状态推导节点状态，禁止捏造百分比或健康分。
4. 升级 `CheckpointEvidencePacket` 与 `ReportsView`：
   - 展示宿主实跑检查汇总与逐条命令明细（退出码、耗时、Git HEAD/洁净度、可展开输出）；
   - 展示阶段任务完成概览；
   - 渲染变更文件标签与基于宿主 CSS 变量着色的 Unified Diff（零 `#hex`/`rgb()` 字面量）；
   - 提供「批准检查点 / 退回修改」快捷入口，点击后仍打开 `USER_ONLY` `checkpoint_decide` 表单并预填对应决策、锁定 `checkpointId`/`reportId`/`reportVersion`；
   - 支持概览页 `Review and confirm` 直接定位到对应检查点卡片。
5. 升级 `EvidenceView`：存在验证记录时将验证列表前置到成果卡片之前，将 `host_run` 实跑凭据置顶排序并展示宿主验证门禁汇总徽章。
