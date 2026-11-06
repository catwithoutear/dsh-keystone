---
artifact: change-index
status: reviewed
tags: [workflow]
description: "0.4.2 基线之上的仓库治理：AGENTS、docs、合并与发版策略、CI 和首次 GitHub private 仓库"
---
# Change Workspace

## Task Summary

- Task: `repo-governance`
- Source: 用户要求委派 teammate、为插件库创建 repo、创建 AGENTS.md、创建 doc 目录并写入文档、制定合并策略与发版策略；确认 private 仓库、test/ 入库、squash-only、策略放 `.rules/`、AGENTS 与 docs 同一次提交。
- Inputs: 0.4.2 基线、`dsh-prompt-assist` 的 AGENTS/政策/工作流先例、当前 GitHub 账号 `catwithoutear`。
- Output: GitHub private `catwithoutear/dsh-keystone`、baseline 导入、治理分支与 PR、AGENTS/docs/.rules/CHANGELOG/workflows。

## Current Phase

- Phase: 治理文件已通过 PR #1 squash 合并到 `main`（`920d486`）；仓库与策略就绪，未打 tag/Release。
- Release: 本次不创建 tag 或 GitHub Release；0.4.2 本地归档仍是已验证发行物；第一个受策略约束的 tag 是下一个版本。
- Constraints: 免费 private 仓库无法启用 GitHub 分支保护（API 403）；`main` 的 PR 规则在转 public/Pro 前由维护者执行。

## Artifact Index

| Artifact | Status | Purpose |
|---|---|---|
| [plan](plan.md) | reviewed | 治理范围、执行顺序与验收 |
| [tasks](tasks.md) | in_progress | 实际完成与未覆盖项 |
| [reviews/r01-governance](reviews/r01-governance.md) | reviewed | 独立复审 READY_WITH_NOTES 与处置 |
| [timeline](timeline/README.md) | draft | 仓库/PR/保护事实 |
