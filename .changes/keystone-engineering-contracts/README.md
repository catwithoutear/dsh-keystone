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

- Phase: P0（`e5ff45b`）、P1（`8b96a1c`）已合并；P2/P3 在 PR #5（`644ec9f`）合并。
- Docker: 最终 1.0.0 归档 `dist/dsh-keystone-1.0.0.tgz`，SHA-256 `35fb4f37dbffe2f6d52660558da1cbbc546470427ee0578672186a0c59d1b8e1`；同源 desktop 镜像安装无 exemption，面板/设置渲染通过。
- Review: P2/P3 复审 findings 已全部处置；独立闭环复审 r03 结论 **SHIP**，无未关闭 P1/P2。
- Next: 稳定 ID 追踪与类型化覆盖留下一切片；tag/Release 等发版指令。

## Docker Gate

- 镜像 `dsh-keystone-verify:0.2.2-rc.1-desktop`；运行时取自 `/opt/DeepSeek Harness/resources/app.asar` 的 `dsh/` 子树。
- 运行参数：`--network=none --read-only --user 1000:1000 --cap-drop=ALL --pids-limit=512 --memory=4g --cpus=4 --tmpfs /tmp:rw,size=2g`。
- 必需环境：`NARB_DISABLE_NATIVE_CACHE=1`（tmpfs 默认不可执行，缓存 native binding 会 `failed to map segment`）。
- 本机 `agent-browser` 只读挂载并在 PATH 暴露；证据在 `.cache/compat/1.0.0-out/`。
- 镜像 ID `sha256:1745b7c74f44f8609a3137bc0fc107bd4142c283e73ffe88bf7127debf829bc4`；容器 exit 0。
- 独立闭环复审 r03：**SHIP**；P1/P2 无未关闭项，P3 文档/证据项已在本轮修正。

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
