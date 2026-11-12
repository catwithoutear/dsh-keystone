---
artifact: change-index
status: draft
tags: [workflow]
description: "Keystone UI 体验焕新：克制的活力，按 UI-01…UI-11 重做客户端呈现层"
---
# Change Workspace

## Task Summary

- Task: `keystone-ui-calm-energy`
- Source: 用户 2026-11-11 要求使用 [ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) 重做 Keystone 界面，并提供需求提案（原文见 [specs/ui-refresh-requirements.md](specs/ui-refresh-requirements.md)）；Keystone 工程 `requirement-152e3ba0-d1ee-494b-9c1f-3c6dd9bd4d13` 承载阶段与验收。
- Confirmed decisions:
  - 设计方向「克制的活力」；技能只作候选，不照搬色板与字体。
  - 五组入口与主要业务动作保持可达，只允许页内重排与二级合并。
  - 验收策略 `selected_stages`，checkpoint 在 `design` 与 `delivery`。
  - 交付 `review_branch` → `feat/ui-redesign-uupm`，不推送、不发 PR、不装 profile、不发 npm。
  - 版本 0.7.0，不产出交付用发行归档；仅允许 `.cache/` 内临时打包用于渲染证据。
- Output: 9 个 Story 的设计规范、呈现层实现、场景 A–G 证据与 0.7.0 文档。

## Change Relations

| change | type | reason |
|---|---|---|

Record dependencies, conflicts, and ordering constraints with other changes.
Write rows with `harness-change-doc relation`; allowed types and validation are
defined in `schemas/change-workspace.schema.json`. Leave the table empty for a
standalone change.

## Current Phase

- Phase: design checkpoint 已由用户批准（2026-11-11，事件 `gate.decided` revision 11）；Story 1 implementation 进行中。
- Owner: lead。
- Story 1 **completed**（2026-11-11）：绑定工作区后重交付并重报，8 项 Story 级验证在当前版本记录；教训与恢复过程见 [binding-recovery](evidence/binding-recovery.md)。
- Story 2 **completed**：implementation/validation 均 completed（report-73d8987a、report-3a85f7ae），8 项 Story 级验证通过，`complete_story` revision 88。
- 产出索引：[design-system](design-system.md)、[test-report](evidence/test-report.md)、[baseline](evidence/baseline/README.md)、[tokens](evidence/tokens.md)。
- Next checkpoint: delivery（证据与结果）。

## Task Tag Registry

| tag | description |
|---|---|
| `change-scope` | Evidence and decisions specific to this change. |

## Artifact Index

| Artifact | Status | Purpose |
|---|---|---|
| [requirements](requirements.md) | draft | 范围、成功信号、约束、验收办法与风险 |
| [design](design.md) | approved | 信息架构、视觉系统、令牌映射、组件与页面设计、Story 归属与验证缝 |
| [design-system](design-system.md) | draft | 实施规范：令牌实测约束、排版/间距、组件状态、差距清单 |
| [evidence/baseline](evidence/baseline/README.md) | draft | 0.6.5 基线矩阵与对比度实测 |
| [evidence/tokens](evidence/tokens.md) | draft | 宿主令牌存在性审计 |
| [specs/ui-refresh-requirements.md](specs/ui-refresh-requirements.md) | reference | 用户提供的需求提案原文（0.6.0 时点） |
| [research](research.md) | draft | Story 1 填写：技能输出与令牌审计证据 |
| [proposal](proposal.md) | draft | 方案摘要，随 Story 1/2 补齐 |
| [plan](plan.md) | draft | 实施顺序与验证步骤 |
| [tasks](tasks.md) | draft | Story 级任务分片与证据 |
| [decisions](decisions/README.md) | draft | checkpoint 决定与取舍记录 |
| [timeline](timeline/README.md) | draft | 阶段时间线 |
| [reviews](reviews/README.md) | draft | 三视角独立复审记录 |
