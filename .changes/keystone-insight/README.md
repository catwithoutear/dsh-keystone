---
artifact: change-index
status: draft
tags: [workflow]
description: "工程洞察：事件日志、验收项身份、语义关系与只读投影"
---
# Change Workspace

## Task Summary

- Task: `keystone-insight`
- Source: 用户同意 Engineering Insight 方向，要求按长期演化重做事实层，并先推进 Phase A；导航用短词，渲染允许引入 Mermaid/G6 等成熟依赖。
- Confirmed decisions:
  - 领域事件日志是一等事实；当前状态是其投影，事件与状态同事务写入。
  - 验收项/阶段检查/StageRun 需要稳定身份；文本只作内容。
  - 语义关系是一等记录；包含关系保留为所有权层级。
  - 导航新增一个 `Insight` 顶级页签，内分 Dependencies / Traceability / Timeline。
  - 结构图用 AntV G6；时间线用 DOM；设计图用 Mermaid 源文件 + 预渲染成品。
- Output: Phase A 事实层与只读投影；Phase B 三个视图；Phase C 设计图；Phase D 统计/权限。

## Current Phase

- Phase: A3 语义关系完成；独立复审 SHIP，Docker 同源门禁通过。
- Owner: lead。
- Next checkpoint: A3 合入后做 A4 insight 只读投影。

## Roadmap

| Phase | 内容 | 状态 |
|---|---|---|
| A1 | 领域事件日志、schema 3、事件查询、历史兼容投影 | 完成待复审 |
| A2 | Criterion/Check/StageRun 稳定身份与覆盖关系 | 复审 SHIP（覆盖关系归 A3） |
| A3 | 语义关系一等记录，依赖迁移 | 复审 SHIP |
| A4 | `insight` 只读投影与 view model | 待开始 |
| B | 构建管线、G6 依赖图、追踪、时间线、Insight 页签 | 待开始 |
| C | Delivery > Design：Mermaid 源 + 预渲染 + 评审/基线 | 待开始 |
| D | CFD/燃尽/甘特、C4/UML/BPMN、对象级权限、外部同步 | 待开始 |

## A3 Evidence

- 归档：`dist/dsh-keystone-1.0.0.tgz`，25 成员，SHA-256 `82d9bf20c564358795b859d6a07f555676b2c0ca90bf6bce70cd050c9f6f260f`。
- Docker：`dsh-keystone-verify:0.2.2-rc.1-desktop`，exit 0；`installWithoutExemption`/`bundleSelected`/`panelOpened`/`settingsRendered` 通过；证据 `.cache/compat/1.0.0-a3-out/`。
- 复审：2 轮；最终 SHIP，遗留 P3 已尽量收口。

## A2 Evidence

- 归档：`dist/dsh-keystone-1.0.0.tgz`，24 成员，SHA-256 `191d7b26bac0dd7127a8c8ee2ee0c193b7660b8b77bb34e747d9d04df349e05f`。
- Docker：`dsh-keystone-verify:0.2.2-rc.1-desktop`，exit 0；`installWithoutExemption`/`bundleSelected`/`panelOpened`/`settingsRendered` 通过；证据 `.cache/compat/1.0.0-a2-out/`。
- 复审：4 轮；最终 SHIP，遗留 P3 已尽量收口。

## A1 Evidence

- 归档：`dist/dsh-keystone-1.0.0.tgz`，23 成员，SHA-256 `4c77ddd8f3438ff093e3d4a89715a677964d94ca000e3db177aea5c13f9755e2`。
- Docker：`dsh-keystone-verify:0.2.2-rc.1-desktop`，exit 0；`installWithoutExemption`/`bundleSelected`/`panelOpened`/`settingsRendered` 通过；证据 `.cache/compat/1.0.0-a1-out/`。

## Artifact Index

| Artifact | Status | Purpose |
|---|---|---|
| [requirements](requirements.md) | draft | 范围、约束与非目标 |
| [proposal](proposal.md) | draft | 变更范围与影响 |
| [design](design.md) | draft | 事件/身份/关系/投影与渲染架构 |
| [plan](plan.md) | draft | 分阶段实施与验证 |
| [tasks](tasks.md) | draft | A1 任务清单 |
