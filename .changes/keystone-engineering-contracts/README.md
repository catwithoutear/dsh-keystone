---
artifact: change-index
status: draft
tags: [workflow]
description: "阶段合同、证据来源与影响失效：把工程方法的可验证性落到模板与内核"
---
# Change Workspace

## Task Summary

- Task: `keystone-engineering-contracts`
- Source: 用户要求分析另一份对 Keystone 的评审，并从第一性原理重审两处分歧后按结论推进；插件未启用、无兼容包袱，旧数据可丢弃。
- Confirmed decisions:
  - 阶段是合同：默认模板声明必需成果与硬检查；阶段检查不接受 N/A，N/A 只能整段跳过。
  - 发布只登记为“有来源的外部事实”，不建模部署与回滚执行。
  - 需求变更默认使候选 Story 失效，只有显式记录理由的豁免才保留旧基线；自动发现只负责“谁必须被检查”，不负责判定语义影响。
- Output: 默认模板 v2、阶段硬门禁、证据来源字段、影响候选失效；测试与文档同步。
- Layout: `legacy_proposal`；本变更为 P0/P1 实施切片，故意省略 `design.md`、`specs/` 与决策/时间线子目录，验证器余下 2 个 warning 是预期。
- Known gap: 阶段卡片还没有“登记检查”快捷入口；leader 通过 `keystone_mutate` 的 `record_verification` 完成，UI 种子留给下一片。

## Change Relations

| change | type | reason |
|---|---|---|

## Current Phase

- Phase: P0（`e5ff45b`）与 P1（`8b96a1c`）已合并；P2 默认失效、P3 发布事实/trace/UI 种子已实现，等待复审与 Docker 门禁。
- Next checkpoint: Docker 同版本启用通过 + 独立复审后提交 PR；稳定 ID 追踪留下一切片。
- Owner: lead。
- Next checkpoint: P1 复审处置后提交 PR；随后 P2 默认失效。

## Task Tag Registry

This change uses only global tags; no local tags are declared.

| tag | description |
|---|---|

## Artifact Index

| Artifact | Status | Purpose |
|---|---|---|
| [requirements](requirements.md) | draft | 目标、约束与非目标 |
| [proposal](proposal.md) | draft | P0-P3 变更范围 |
| [plan](plan.md) | draft | 切片、验证与回滚 |
| [tasks](tasks.md) | draft | 实施清单与证据 |
