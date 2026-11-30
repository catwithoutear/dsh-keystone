# keystone-autopilot-gate

## 概述

本变更解决 Keystone “底座严谨但维护税重、缺乏主动推进与真实物理验真”的结构性短板，在不破坏任何已有 SQLite / CAS / 领域事件 / `USER_ONLY` / 未知执行保留不变量的前提下，补齐三项互为支撑的能力：

1. **零维护税执行**：支持 `report_stage` 自动收集当期成果与验证、原子化 `conclude_stage`、宿主自动创建并绑定 worktree（`provision_workspace`）、任务完成自动捕获 Git diff 并在 `_settle_attempt` 中严格快进工作区 `HEAD`，并将子会话提示词从记账流程中解放。
2. **宿主实跑门禁（`src/verifier.js`）**：由 Keystone 宿主在绑定工作区直接执行真实命令，锁定 `exitCode` / `gitHead` / `gitDirty` / 输出 SHA-256 形成不可伪造的 `basis: 'host_run'` 证据（`_record_host_verification`）。
3. **自动推进到人工确认点（`src/conductor.js`）**：提供 `keystone_run` `autopilot` / `autopilot_stop`、`keystone_query` `view=conductor` / `view=diff` 与 UI 入口，自动编排就绪工作、并行派发、实跑验真、独立只读 Diff 复审、有限次数自动打回修复，并在人工节点停下展示包含真实 diff 与宿主实跑证据的审阅包。

## 文档索引

- [requirements.md](requirements.md)
- [proposal.md](proposal.md)
- [design.md](design.md)
- [plan.md](plan.md)
- [tasks.md](tasks.md)
- [decisions/001-autopilot-and-host-verification.md](decisions/001-autopilot-and-host-verification.md)
- [reviews/independent-review.md](reviews/independent-review.md)
- [reviews/multi-lens-pr-review.md](reviews/multi-lens-pr-review.md)
- [timeline/001-start.md](timeline/001-start.md)
- [timeline/002-verified.md](timeline/002-verified.md)
- [timeline/003-multi-lens-review.md](timeline/003-multi-lens-review.md)
