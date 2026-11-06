---
artifact: change-index
status: draft
tags: [workflow]
description: "Keystone 卡片泳道、独立配置与 HOME 工程存储改进"
---
# Change Workspace

## Task Summary

- Task: `keystone-workbench`
- Source: 用户本轮 UI/截图/独立设置与 HOME 数据存储反馈；依赖已交付 keystone-v1。
- Confirmed decisions: Requirement 在界面统一称工程，ID不改；HOME集中SQLite、perID文件目录；显式非破坏导入；泳道不改业务状态；实际Docker截图为发行门槛。

## Change Relations

| change | type | reason |
|---|---|---|
| `keystone-v1` | depends-on | 在已交付0.1.1上改进界面、配置和存储；保留原验收语义与证据 |

Record dependencies, conflicts, and ordering constraints with other changes.
Write rows with `harness-change-doc relation`; allowed types and validation are
defined in `schemas/change-workspace.schema.json`. Leave the table empty for a
standalone change.

## Current Phase

- Phase: 实施与验收完成。r03代码/视觉READY_WITH_NOTES，13静态及190/190通过，非作者增量36/36；真实Docker设置/迁移/明暗窄布局已验证并清理。当前profile0.2.0 applied，原r18现场工程经正式存储工具导入HOME，18历史/18回执/354-byte输出完整保留。
- Owner: Lead最终整合交付；ux-scout/client、storage-engineer/storage、docker-scout/容器与截图、recovery-reviewer/非作者报告均已交回。
- Next checkpoint: 交付最终仅文档重pack，runtime/resource与已测r03及installed一致；最终身份见reviews/materials/package-final.json。保留F2额外故障GUI未触发、无新模型执行与手机自然滚动边界。

## Task Tag Registry

| tag | description |
|---|---|
| `change-scope` | 本轮专有证据与决策。 |
| `storage` | HOME路径、工程文件目录和导入。 |
| `usability` | 卡片、泳道和易理解动作。 |
| `ui` | Client工作台与独立设置。 |
| `runtime` | 原生路由、输出和关闭。 |
| `verification` | Docker/回归/截图证据。 |
| `code` | 完整代码和定向增量复核。 |

## Artifact Index

| Artifact | Status | Purpose |
|---|---|---|
| [requirements.md](requirements.md) | reviewed | WB-01..WB-08 用户反馈与本轮验收 |
| [proposal.md](proposal.md) | reviewed | HOME 单库与工程目录、拒绝的替代方案 |
| [research.md](research.md) | reviewed | Notes 固定源码、公开 SDK 和 Docker 可行性 |
| [terminology.md](terminology.md) | reviewed | 工程 ID、工作/数据路径与完成语义 |
| [design.md](design.md) | draft | 已复核的路由、导入、设置、泳道与失败合同 |
| [implementation-design](implementation-design/README.md) | draft | 模块、接口、时序、错误和实现映射 |
| [plan.md](plan.md) | draft | 有界并行与发行门槛 |
| [tasks.md](tasks.md) | draft | 实施/验证进度与责任边界 |
| [tasks](tasks/README.md) | draft | Host、Client、Docker 三个 slice |
| [reviews](reviews/README.md) | draft | 非作者设计和完整代码复核、原始材料 |
