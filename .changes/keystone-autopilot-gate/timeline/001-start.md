# 2026-11-30 启动记录

- 基于 `origin/main`（`63e2d25`）创建分支 `feat/keystone-autopilot-gate` 与独立 worktree `.worktree/feat/keystone-autopilot-gate`。
- 基线核对：`node scripts/check.mjs` 与 `node scripts/build-client.mjs --check` 通过；`node --test test/*.js` 在主检出沙箱环境下 491 通过 / 31 跳过 / 0 失败（`test/browser/insight-graph-click.mjs` 未纳入 `node --test` 默认通配，且受沙箱只读与无运行中 DSH 页面限制）。
