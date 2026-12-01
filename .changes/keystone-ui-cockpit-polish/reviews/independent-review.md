# 独立复审与闭环记录（`feat/ui-cockpit-polish`）

- 复审角色：`Independent UI & Contracts Reviewer`（只读 `research` 子代理，独立审查 `.worktree/feat/ui-cockpit-polish` 相对 `origin/main` 的全部变更）

## 发现与处置汇总

| 级别 | 发现摘要 | 处置 | 回归验证 |
|---|---|---|---|
| P1 | `autopilotPipelineSteps` 在 `scope !== '*'` 时泄露全局 `conductor.stopReason` / `conductor.trace`，且未在手动重新通过后覆盖旧 `verification_failed` | 改为仅当 `conductorApplies`（`scope === '*'` 或 `conductor.storyId === scope`）才读取 `conductor.stopReason`/`trace`，且当前 `host_run` 实跑结果优先判定 | `test/client-data.test.js`：`s2` 隔离用例、`''` 共享工作用例、旧 `v1` 失败 + `v2` 通过用例 |
| P1 | `autopilotPipelineSteps` 未校验 `host_run` 验证的 `targetVersion` 时效，且未过滤已取消 Story 所属 stage/task 与全局工作区 | 新增 `isCurrentVerification(req, v)` 核对目标当前版本；按 `cancelledStories` 过滤 stages/tasks；`scopedWorkspaces` 严格按 scope 匹配；不再将 `skipped` 计为已准备 | `test/client-data.test.js` 版本时效、已取消 Story 与 `skipped` 用例 |
| P2 | `classifyDiffLines` 在 diff hunk 内将 `--- ` / `+++ ` 正文行误判为 `meta`，且 `maxLines = 0` 回退 400 | 跟踪 `inHunk` 状态（仅在 `diff --git` 与 `@@` 之间判定文件头 `meta`），修复 `maxLines = 0` 边界处理 | `test/client-data.test.js`：CRLF、多文件、hunk 内 `---`/`+++` 与 `maxLines = 0` 用例 |
| P2 | `AutopilotBar` 流水线胶囊仅靠颜色/图标区分状态，缺无障碍状态文本 | 新增 `autopilot.state.{done,active,waiting,failed,idle}`（中英 1:1），为激活/等待节点设置 `aria-current="step"` 并附加 `.ks-sr-only` 状态文本 | `check.mjs` 双语校验 + DOM 检查 |
| P2 | `ReportsView.openDecision` 仅查 `observation.items[0]?.actions`，在多条目 Story 观测中会漏掉阶段的 `checkpoint_decide` 投影 | 改为 `arr(observation.items).flatMap(row => arr(row?.actions))` 全表匹配 | `test/client-data.test.js` 多条目 `ReadinessContext` 投影挂载用例 |
| P2 | `EvidenceView` 宿主验证徽章计入历史版本失败记录 | 使用 `isCurrentVerification` 仅按当前有效目标版本统计 `hostGateBadge` 通过率与色调 | `test/client-workbench.test.js`：`v1` 失败 + `v2` 通过时徽章保持 `success` |
| P2 | 新增单元测试与组件探针覆盖不足 | 全面补齐范围隔离、版本失效、diff 边界、禁用/归档/终止态、溢出与截断、加载/空/错误态探针 | `node --test test/*.js`（546 项：515 通过、0 失败、31 缺省 `linkedom` 跳过） |
| P3 | `CheckpointEvidencePacket` 与 `EvidenceView` 字段一致性、`chip` React key 与 `ks-readiness-status` 展开换行 | 统一 `v.basis === 'host_run' || Boolean(v.hostProof)`、补齐 `verify.timedOut`、改用 `fileIndex + ':' + file`；`.ks-readiness-status` 改用状态开关按钮 + 独立提示行，展开说明时不再把刷新按钮挤到下一行 | `check.mjs` + `0.2.2-rc.3` 容器实渲染与截图检查 |
