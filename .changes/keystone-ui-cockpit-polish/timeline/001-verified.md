# 验证与交付时间线（`001-verified`）

- **工作分支**：`feat/ui-cockpit-polish`（基线 `origin/main` `381ff6c`）
- **静态检查**：`node scripts/build-client.mjs --check` & `node scripts/check.mjs` 通过（20 入口/模块、双语 1:1 平衡、零颜色字面量、`client.js` SHA 一致、30 打包成员）。
- **自动化测试**：Node 22.22.3 与离线 `node:24-bookworm`（`v24.22.3`）均跑通 `node --test test/*.js`：**546 项：515 通过、0 失败、31 跳过**（仅缺失可选 `linkedom` 的 `mountTest` 跳过）。
- **独立复审与修复**：解决 2 P1（`autopilotPipelineSteps` 跨 scope 泄露、旧 `targetVersion` 验证与已取消 Story 过滤）、5 P2（diff hunk 内 `+++`/`---` 误判、流水线无障碍标签、`ReportsView` 多条目观测查找、`EvidenceView` 当前版本门禁徽章、边界单测与探针）及 2 P3（`CheckpointEvidencePacket` 字段对齐与 `ks-readiness-status` 展开布局）。
- **隔离容器实渲染（`dsh-keystone-verify:0.2.2-rc.3-current`）**：离线安装 SHA-256 `3a74a11f2103428d396a21e05ab8eadec03c40d02913c027bed62ad29f863815`，1440 亮/暗、390 窄屏、Delivery Results 与 Records Checkpoint Deck 全部渲染无溢出/重叠/页面报错，人工检视截图通过。
