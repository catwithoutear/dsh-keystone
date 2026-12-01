# 独立代码复审记录（`research` subagent）

- **复审范围**：分支 `feat/keystone-autopilot-gate` 相对于 `origin/main` 的全部源码、测试、客户端源码、双语词表与文档改动。
- **初审结论**：`NOT_READY`（发现 1 个 P0、2 个 P1、3 个 P2 与 6 个 P3）。

## 发现与处置闭环

| 级别 | 问题摘要 | 处置状态 | 修改位置 |
|---|---|---|---|
| P0 #1 | `ProjectOverview` 引用了未定义的 `AutopilotBar`（纯单元测试因无 `ctx` 短路而漏测），在真实 UI 会报 `ReferenceError`；且 `action: 'autopilot'` 不应绑定 tab 卸载 `AbortSignal`。 | **已修复** | [client.src.js](../../../client.src.js)（定义 `AutopilotBar`，用 `mounted` ref 与独立信号，并在 `test/client-data.test.js` 补测） |
| P1 #2 | `src/verifier.js` 的 `executeCommand` 在 `onAbort` 时立即清除了 2000ms `SIGKILL` 升级定时器，可能泄漏忽略 `SIGTERM` 的子进程。 | **已修复** | [src/verifier.js](../../../src/verifier.js)（`onAbort` 保留 `killTimer` 直至 `close`/`error`） |
| P1 #3 | `src/runtime.js` 的 `runReadOnlyPrompt` 在等待 `activation.result` 期间若 `signal` 中止未立即调用 `activation.dispose()`，可能导致关闭/取消挂起。 | **已修复** | [src/runtime.js](../../../src/runtime.js)（中止监听触发 `activation.dispose()` 并在 `startActivation` 返回后立即二次检查） |
| P2 #4 | `src/git.js` 的 `git()` 统一调用 `.trim()`，吞掉了 `git status --porcelain` 首行前导空格（如 `' M app.js'`），导致 `changedFiles` 截掉首字母。 | **已修复** | [src/git.js](../../../src/git.js)（支持 `preserveLeading` 并按 `status --porcelain` 与重命名语义解析；`test/verifier.test.js` 补测） |
| P2 #5 | `provisionWorkspace` 在 `mkdir` 前按未解析路径检查 `.git`，且未把显式 `path` 限制在仓库目录内。 | **已修复** | [src/git.js](../../../src/git.js)（`resolveExistingAncestor` 解析祖先真实路径 + `insideDirectory(project.repository, targetDir)` 校验；`test/verifier.test.js` 补测） |
| P2 #6 | `KeystoneConductor` 对手动提交（`attemptIds.length === 0`）任务在 `maxRetries === 0` 时产生 off-by-one。 | **已修复** | [src/conductor.js](../../../src/conductor.js)（改用 `Math.max(1, task.attemptIds.length)`） |
| P3 #7 | `mode: 'step'` 在 `conclude_stage` 进入 `waiting_confirmation` 时检查 `entity?.status`，而返回实体是 `checkpoint` 导致误停为 `step_complete`。 | **已修复** | [src/conductor.js](../../../src/conductor.js)（改为检查 `entityType !== 'checkpoint'`） |
| P3 #8 | 存在未关闭阻塞问题时 `review_task` 抛 `STAGE_BLOCKED` 未捕获，使 conductor 以 `failed` 退出。 | **已修复** | [src/conductor.js](../../../src/conductor.js)（捕获 `STAGE_BLOCKED` 转为 `blocked`） |
| P3 #9 | `modelText` 对 `view=conductor` 未做 128 KiB 投影截断。 | **已修复** | [src/tools.js](../../../src/tools.js)（增加 `view === 'conductor'` 有界裁剪） |
| P3 #10 | 未使用的内部动作 `_advance_workspace_head`（已合并入 `_settle_attempt` 同一事务）。 | **已清理** | [src/contracts.js](../../../src/contracts.js)、[src/events.js](../../../src/events.js)、[src/engine.js](../../../src/engine.js) |
| P3 #12 | 审阅包汇总 `host_run` 验证时未按当前 `targetVersion` 过滤，可能混入历史版本记录。 | **已修复** | [src/conductor.js](../../../src/conductor.js)、[client.src.js](../../../client.src.js) |
| P3 #11 | `verify`/`autopilot`/`autopilot_stop` 的可选 `expectedRevision`/`requestId` 未强制做 CAS/回放。 | **已知保留** | 设计如此：上述三项为无版本仪式感的运行时动作，保持现状并在后续按需收紧 |

## 复核范围说明

- 独立 `research` 子代理对初版提交前范围执行了完整只读复核，所有 P0/P1/P2 及 P3 #7/#8/#9/#10/#12 均已完成修复；最终全量检查、`build-client --check`、`npm pack --dry-run`、`git diff --check` 与 `node --test test/*.js` 均在修复后实跑通过。
