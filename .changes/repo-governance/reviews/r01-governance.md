---
artifact: review-round
status: reviewed
tags: [review]
description: "独立复审仓库治理文件与工作流"
---
# 独立复审 r01

只读 subagent 复核 `AGENTS.md`、`docs/architecture.md`、`docs/compatibility.md`、`.rules/*`、`CHANGELOG.md`、README、`package.json` allowlist 与两个 workflow。

## 结论

READY_WITH_NOTES。无 P1；槽位、模块、事务、限额、状态与 allowlist 事实核对通过，分支保护限制披露真实。P2 已处置：

- `AGENTS.md` 的 `package.json`、`store.js` 行号引用修正；新增 docs allowlist 的 `check.mjs` 断言，避免 CI 静默漏掉发行文档变化。
- `verify.yml` 的 `git diff --check` 改为相对 `origin/<base>` 检查，避免空 diff 假绿。
- `release-policy.md` 增加“0.1.0–0.4.2 是策略前本地归档、没有历史 tag”的祖父条款；本轮不创建 tag。
- 补本 `.changes/repo-governance` 记录，遵守仓库变更纪律。

## 保留项

- 精确 desktop 门禁驱动仍在本地 `.cache/compat/`（app.asar 与隔离镜像只在本机）；策略明确 CI 不覆盖桌面，后续可把脱敏驱动移入仓库。
- 发行 README 链接到仓库文档；已用“仓库文档，不随发行包分发”标明。
