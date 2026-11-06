---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "本轮行为目标和明确不变的领域边界"
---
# Problem, Goals, and Boundaries

## Goal

WB-01..04 可理解的工程卡片、任务泳道、详情和独立设置；WB-05..06 HOME 中集中事实库、每工程独立文件目录及安全导入；WB-07..08 真实截图与既有责任/验收语义。

## Non-goals

无新 Project 领域层、无每工程拆库、无直接拖拽状态、无 workspace 存储开关、无原生 provider/model 改动。

## Boundary Conditions

外层工程 ID=现有 requirementId；workspaceRoot 是执行根，dataPath 是每工程文件目录，databasePath 是集中事实库。Root 以可信 ID 选执行根；子会话仍限绑定工程。原业务回执/历史不重写。

## Source Artifacts

| Source | Anchor | Decision or fact | Used by |
|---|---|---|---|
| requirements.md | WB-01..08 | 用户三项反馈和验收边界 | 全部实现 |
| design.md | Storage and routing / Legacy import | 单一事务权威与显式快照导入 | storage/service/store |
| research.md | Notes / SDK / Docker | 实际来源、配置 API 缺口、可复用镜像 | UI/settings/验证 |

## Rejected Alternatives

| Alternative | Why rejected | Tradeoff kept |
|---|---|---|
| 仿 Notes 拖拽改 done | 绕过 Keystone 验收/受管执行责任 | 泳道仅派生 |
| 每工程拆 SQLite | 当前不要求，会把全局回执变为跨库提交 | 单库 + 独立文件目录 |
| 路径继续由 CWD 选择数据库 | 工程与执行目录继续耦合 | DB 内可信绑定 |
| 自动搬移旧库 | 活跃执行/目录冲突易隐藏原责任 | 检查 + 显式非破坏导入 |
