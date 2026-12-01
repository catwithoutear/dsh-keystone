# 实施计划

1. 建立独立 worktree 与 `.changes/keystone-autopilot-gate` 变更记录。
2. 更新 `contracts.js`、`events.js`、`insight.js`。
3. 扩展 `src/git.js`（worktree 创建/绑定、diff 捕获、祖先检查）。
4. 扩展 `src/engine.js` 事务内核并保持已有测试全绿。
5. 实现 `src/verifier.js` 宿主可执行验真模块。
6. 更新 `src/runtime.js` 实现零记账提示词、diff 快照、HEAD 快进与只读 Reviewer 执行。
7. 实现 `src/conductor.js` 并接入 `src/service.js` 与 `src/tools.js`。
8. 更新 `client.src.js`、`locale/en.json`、`locale/zh.json` 并重新构建 `client.js`。
9. 新增 `test/verifier.test.js`、`test/conductor.test.js` 并同步契约/事件/客户端测试。
10. 更新文档、跑全量验证并在独立复审后提交分支。
