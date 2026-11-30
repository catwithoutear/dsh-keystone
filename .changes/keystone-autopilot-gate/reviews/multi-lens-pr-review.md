# Multi-Lens PR Review & Remediation (`feat/keystone-autopilot-gate` / PR #44)

日期：2026-11-30。范围：`origin/main...HEAD` 全量代码、测试、UI/双语、包合同与文档（`.changes/`、`.rules/`、`docs/`）。

## 并行独立审阅

1. **纯代码审阅（Code-Only Pass）**：无需求/设计偏置，仅检查 `src/` 与 `test/`，初判 `NEEDS_FIX`（6 P1 + 8 P2 + 6 P3）。
2. **UI、合同与文档审阅**：检查 `client.src.js`、`client.js`、`locale/{en,zh}.json`、`package.json`、`scripts/check.mjs`、`README.md`、`CHANGELOG.md`、`docs/` 与 `.changes/`，初判 `NEEDS_FIX`（1 P1 + 5 P2 + 3 P3）。

## 全部 P1/P2 与主要 P3 修复摘要

### 1. 代码与契约层
- **已提交工作区 Diff 真实呈现（P1）**：`engine._bind_workspace` 保留初始 `baseHead`；`service.js` `view=diff` 与 `conductor.buildCheckpointPacket` 通过 `storyDiffBaseHead` 传入真实基线，避免已提交 worktree 返回空 diff；同步增强 `test/conductor.test.js` 断言非空 `commitsAhead` / `changedFiles` / `diff`。
- **多 Story 依赖图编排与状态门禁（P1 + P2）**：`conductor.js` `readyPending` 引入 `relations.js` 的 `storyDependencies`、`stageSatisfied`（含 `freshReport` 校验）与 `storySatisfied`，不再对未解锁下游 Story 提前建 worktree 或触发 `DEPENDENCY_UNMET`；`complete_story` 筛选不再误跳过重新激活后的 `needsReassessment` Story；`readyTasks` 检查 `taskDependencies` 与 open blocking issues；`maxSteps` 在批内循环同步守卫；`review_task` 异常分支同时捕获 `STAGE_BLOCKED` 与 `CHECK_FAILED` 并映射 `autopilot.stopReason.blocked`；shared-root 跨 Story writer 忙碌时不再误停 `idle`。
- **默认模板 v2 `validation` 阶段实跑收敛（P1）**：移除死分支 `stage.verifyCommands`，用 `verifiedStages` 按 `(stage.id, iteration, story.version)` 去重，并在无法满足阶段级检查/报告合同时优雅停在 `needs_review`，避免每轮循环重复跑命令。
- **并发与 `STALE_REVISION`（P1）**：`conductor.js` 外层循环对并发 settle 导致的 `STALE_REVISION` 提供有界重试（最多 5 次）；`runtime.js` `settle()` 与 `engine._settle_attempt` 禁止 `readOnly: true` 任务快进 `workspace.head`。
- **前置校验避免副作用残留（P1）**：`runHostVerification`（`src/verifier.js`）在派生进程或写 `outputs/` 前先校验 `ARCHIVED`、`active` 工程状态、`cancelled` 目标与 `criterionId` 有效性，并裁剪 `cmdText`/`evidence` 不超过 `LIMITS.textBytes` 且修复跨块 UTF-8 截断；`service.mutate` 对 `provision_workspace` 在磁盘创建分支/worktree 前校验 `expectedRevision`、Story 存在/未取消及 `WORKSPACE_BUSY`。
- **Diff / Runtime / Tools 鲁棒性（P2 + P3）**：`git.js` 新增 `gitBounded` 处理 >1 MiB diff 保留前缀与 `diffTruncated: true`，新增 `isWorkspaceDirty` 并消除重复 `inspectWorkspace`/`captureWorkspaceDiff`，所有 catch 块正确重抛 `CANCELLED`；`runtime.runReadOnlyPrompt` 将 `disposeOnce` 幂等绑定到 `controller.signal`、纳入 `this.launches` 排空并在 abort 后不写产物；`service.wait()` 忽略无 revision 变更的 `notify()`（杜绝 `WAIT_RETURNED_EARLY`），`conductor` 移除非版本推进的 `notify()`；`autopilot_stop` 校验 `data.runId`；`verifiedAttempts` 键纳入 `task.version`；`parseReviewerJson` 支持多代码块匹配；`engine.query` 直接拒绝 `conductor`/`diff` 视图；`tools.js` 导出 `modelText`、在 >128 KiB 工程回退时保留摘要化 `conductor`/`verify` 结果并严格约束 `view=conductor`/`view=diff` 输出体积 <= 128 KiB。

### 2. 客户端 UI、双语与文档
- **Workbench 协同与 `AutopilotBar` 生命周期（P1 + P2）**：`AutopilotBar` 在 `running` 时每 2s 轮询 `view=conductor` 并在结束边沿回调 `onRefresh?.()`，修复页签切换/`autopilot_stop` 卡死与非负责人停止按钮未禁用问题，并加 `mounted.current` 保护。
- **可观察性与防御性呈现（P2 + P3）**：补充 `_record_host_verification`（`actionLabel.recordHostVerification`）与 `autopilot.stopReason.blocked` 中英双语；补充 `field.{label,command,args,timeoutMs}`；移除未使用的 `verify.gitDirty`；`CheckpointEvidencePacket` 仅在 `typeof item.dirty === 'boolean'` 时渲染工作区干净/脏状态；`EvidenceView` 拼接展示 `hostProof.args`。
- **文档与变更记录对齐（P2 + P3）**：同步更新 `README.md`、`docs/usage.md`、`docs/verification.md` 与 `.changes/keystone-autopilot-gate/{README,design,requirements,timeline/002-verified}.md`。

## 复验结论
- `npm run build:client`（`client.js` 1,935,228 bytes，`@antv/g6 5.1.1`）& `node scripts/build-client.mjs --check`：通过
- `node scripts/check.mjs` & `git diff --check origin/main...HEAD`：通过
- Node 22.22.3 与 Node 24.22.3 离线容器：`node --test test/*.js` **538 项：507 通过、0 失败、31 跳过**（可选 DOM `mountTest` 基线跳过）
- `0.2.2-rc.3` 离线 Web UI 容器（归档 SHA-256 `17987f6d…`，30 成员）：`ok: true`，0 页面错误、0 宿主日志兼容错误
