# 技术设计：`keystone-autopilot-gate`

## 模块划分

- `src/contracts.js` / `src/events.js` / `src/insight.js`：增加 `host_run` 证据来源、可选 `verifyCommands`、`provision_workspace`、`conclude_stage`、`_record_host_verification`、`gitSnapshot`（含 `fastForward`）以及 `run`（`verify`/`autopilot`/`autopilot_stop`）与 `query`（`conductor`/`diff`）契约。
- `src/git.js`：新增 `provisionWorkspace`、`captureWorkspaceDiff`、`isStrictOrEqualAncestor`、`isWorkspaceDirty`、`storyDiffBaseHead`。
- `src/engine.js`：强制 `host_run` 仅 `actor.kind === 'runtime'` 可写；扩展 `report_stage` 缺省自动收集；实现 `conclude_stage`、`provision_workspace` 宿主接缝与 `_record_host_verification`，并在 `_settle_attempt` 中原子快进非只读任务的 `workspace.head`。
- `src/verifier.js`：在验证工作区执行命令（POSIX 进程组隔离终止），记录 `gitHead`/`gitDirty`/输出 SHA-256，提交不可伪造的 `host_run` 证据。
- `src/runtime.js`：精简派发专家提示词、附带返工/失败反馈、在 `settle()` 中捕获 diff 并快进 `workspace.head`，并新增只读隔离 `runReadOnlyPrompt()`。
- `src/conductor.js`：有界状态驱动推进循环 + 独立 Diff Reviewer JSON 解析校验 + Checkpoint Packet 构建。
- `src/service.js` / `src/tools.js` / `client.src.js`：接线、`KEYSTONE_PROMPT` 更新与工作台 UI。
