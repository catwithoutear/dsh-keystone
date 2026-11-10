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

- Phase: C/D 设计与 Flow 完成；ACL 不做（当前单用户产品），外部连接器暂缓（先手工基线）。
- Owner: lead。
- Next checkpoint: 手工证据基线；未触发前不排连接器。

## Roadmap

| Phase | 内容 | 状态 |
|---|---|---|
| A1 | 领域事件日志、schema 3、事件查询、历史兼容投影 | 完成待复审 |
| A2 | Criterion/Check/StageRun 稳定身份与覆盖关系 | 复审 SHIP（覆盖关系归 A3） |
| A3 | 语义关系一等记录，依赖迁移 | 复审 SHIP |
| A4 | `insight` 只读投影与 view model | 复审 SHIP |
| B | 构建管线、G6 依赖图、追踪、时间线、Insight 页签 | 复审 SHIP |
| C | Delivery > Design：Mermaid 源 + 预渲染 + 评审/基线 | 复审 SHIP |
| D | CFD/燃尽/甘特、C4/UML/BPMN、对象级权限、外部同步 | 部分完成（Flow/格式；ACL 不做，连接器暂缓） |

## C/D Evidence

- 归档：`dist/dsh-keystone-1.0.0.tgz`，28 成员，SHA-256 `5859975b53752d15f941a3f1c8e366408a7398989d6da69be76295a7ada2a5c2`。
- Docker：Design（源/成品/评审）与 Insight > Flow 实际渲染；G6/追踪/时间线仍通过；exit 0；证据 `.cache/compat/1.0.0-cd-out/`。
- D 的 ACL 不做（当前无保密/多用户需求）；外部连接器暂缓，先做手工证据基线。

## B Evidence

- 归档：`dist/dsh-keystone-1.0.0.tgz`，27 成员，SHA-256 `57898a3d2175a5212000c312e31c89a93ba02ccd7fae3a1cb007fd9eff06956c`。
- Docker：`dsh-keystone-verify:0.2.2-rc.1-desktop`，exit 0；`installWithoutExemption`/`bundleSelected`/`panelOpened`/`hostQueryRendered`/`insightRendered`/`settingsRendered` 通过；证据 `.cache/compat/1.0.0-b-out/`。
- 复审：NOT SHIP（timeline 首屏、docs、vendor notices）→ 修复；最终复审 SHIP。

## A4 Evidence

- 归档：`dist/dsh-keystone-1.0.0.tgz`，26 成员，SHA-256 `b2ad04fee87da71c9dc2244556de0c640da53e71afeafab8df24d9bed7f3d0b3`。
- Docker：`dsh-keystone-verify:0.2.2-rc.1-desktop`，exit 0；无 exemption，面板/设置渲染；证据 `.cache/compat/1.0.0-a4-out/`。
- 复审：3 轮；最终 SHIP，P3 记录在 docs/verification。

## A3 Evidence

- 归档：`dist/dsh-keystone-1.0.0.tgz`，25 成员，SHA-256 `91b9cad98025e0d1fbadf9108a1504eb63a3b4b2c6f0fef15eec3d11be5ced11`。
- Docker：`dsh-keystone-verify:0.2.2-rc.1-desktop`，exit 0；`installWithoutExemption`/`bundleSelected`/`panelOpened`/`settingsRendered` 通过；证据 `.cache/compat/1.0.0-a3-out/`。
- 复审：2 轮；最终 SHIP，遗留 P3 已尽量收口。

## A2 Evidence

- 归档：`dist/dsh-keystone-1.0.0.tgz`，24 成员，SHA-256 `191d7b26bac0dd7127a8c8ee2ee0c193b7660b8b77bb34e747d9d04df349e05f`。
- Docker：`dsh-keystone-verify:0.2.2-rc.1-desktop`，exit 0；`installWithoutExemption`/`bundleSelected`/`panelOpened`/`settingsRendered` 通过；证据 `.cache/compat/1.0.0-a2-out/`。
- 复审：4 轮；最终 SHIP，遗留 P3 已尽量收口。

## A1 Evidence

- 归档：`dist/dsh-keystone-1.0.0.tgz`，23 成员，SHA-256 `4c77ddd8f3438ff093e3d4a89715a677964d94ca000e3db177aea5c13f9755e2`。
- Docker：`dsh-keystone-verify:0.2.2-rc.1-desktop`，exit 0；`installWithoutExemption`/`bundleSelected`/`panelOpened`/`settingsRendered` 通过；证据 `.cache/compat/1.0.0-a1-out/`。

## Task Tag Registry

| tag | description |
|---|---|
| acl | 对象级权限方案（不做：无保密/多用户需求） |
| sync | 外部同步方案 |
| connector | 外部事实连接器（暂缓） |

## Artifact Index

| Artifact | Status | Purpose |
|---|---|---|
| [requirements](requirements.md) | draft | 范围、约束与非目标 |
| [proposal](proposal.md) | draft | 变更范围与影响 |
| [design](design.md) | draft | 事件/身份/关系/投影与渲染架构 |
| [plan](plan.md) | draft | 分阶段实施与验证 |
| [tasks](tasks.md) | draft | A1 任务清单 |
| [decisions](decisions/README.md) | draft | ACL 与外部同步决策草案 |
