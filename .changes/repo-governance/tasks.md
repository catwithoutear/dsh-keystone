---
artifact: tasks
status: in_progress
tags: [tasks]
description: "仓库治理的实际完成项与剩余项"
---
# 任务与证据

| # | 任务 | 状态 | 证据 |
|---|---|---|---|
| 1 | 创建 GitHub private 仓库并推送 0.4.2 基线 | done | `gh repo view catwithoutear/dsh-keystone`；`main` 提交 `7f4e4e0` |
| 2 | 仓库设置 squash-only、关 merge/rebase、自动删分支 | done | GitHub repo settings |
| 3 | 治理分支与 AGENTS/docs/.rules/CHANGELOG/workflows | done | `docs/repo-governance` 提交 |
| 4 | 文档 allowlist 保持 22 成员 | done | `package.json files`、`npm pack --dry-run` |
| 5 | 独立复审与处置 | done | `reviews/r01-governance.md` |
| 6 | PR、CI、squash 合并 | done | PR #1；verify(22/24) 通过；squash `920d486` |
| 7 | 分支保护（需 Pro/public） | blocked | GitHub API 403；`.rules/merge-policy.md` 记录，PR 规则由维护者执行 |

## 未覆盖

- 本变更不改运行时，未重跑精确 desktop Docker 门禁。
- 免费 private 仓库无法服务器端保护 `main`；不影响 PR 流程，但需要维护者自律。
- 未创建 tag/Release；发版策略仅落地流程与工作流。
