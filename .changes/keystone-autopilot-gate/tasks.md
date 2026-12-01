# 任务清单

- [x] 建立隔离 worktree 与变更目录
- [x] 更新契约、事件与 Insight schema
- [x] 实现 Git worktree 创建、diff 捕获与祖先核对
- [x] 扩展事务内核（`report_stage`、`conclude_stage`、`provision_workspace`、`_record_host_verification`、`_settle_attempt` 原子快进 HEAD）
- [x] 实现宿主实跑验证器 `src/verifier.js`
- [x] 更新 `src/runtime.js`（零记账提示、diff 捕获、只读 Reviewer）
- [x] 实现自动推进器 `src/conductor.js` 并接入 `service.js` / `tools.js`
- [x] 更新工作台 UI、双语词表与 `client.js` 构建产物
- [x] 编写 `test/verifier.test.js`、`test/conductor.test.js` 与回归用例
- [x] 更新文档、运行全量验证与独立复审并修复发现
