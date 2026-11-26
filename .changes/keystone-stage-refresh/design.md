# 设计：refresh_stage

## 动作合同

```js
define('refresh_stage', '...', { stageId: id }, ['stageId']);
```

只接受 `stageId`，不接收 artifactIds/verificationIds。理由：重新固化必须基于**当前**事实，
由内核自行从既有 current 产物与既有 current verification 中选取，调用方无法指定"挑哪些"，
因此不能借此把不满足的阶段刷成满足。

## 前置条件（assertStageRefresh）

1. `requireActive(r)`：工程未归档、未取消。
2. `s.status === 'completed' && !s.skipRequested`：只对已完成且非 N/A 的阶段生效。
   - pending/active/waiting_confirmation/skipped 一律 `STAGE_BLOCKED`。
3. `!freshReport(r, s)`：只对**已经过期**的汇报生效，否则 `STALE_REPORT`。
   - 无意义的重新固化会改写 `stage.reportId`；而跨 Story 的里程碑依赖会把 reportId 固化进
     依赖方任务的输入版本，改写会让它们静默失效。因此"新鲜就不许刷"。
4. 该阶段每个未取消任务：
   - 无活动中执行（`noActiveAttempt`）；
   - `task.status === 'accepted' && !task.needsReassessment`，否则 `DEPENDENCY_UNMET`。
5. 证据闸门：`assertCriteria(r, 'stage', s, s.checks, [])`，且 `verificationsForStage` 中
   每一条都必须 `passing`，否则 `CHECK_FAILED`（复用 `readiness.stage_verification_not_passed`）。
   - 这是关键：已完成阶段永远不会再走 `assertStageExit`，若不在刷新时复用同一闸门，
     `refresh_stage` 就会成为"把失败的阶段检查洗掉"的通道。

第 3 条排除误用，第 4 条守住验收结论，第 5 条守住证据结论。三者都成立才允许重新固化。

## 执行

1. `currentStageArtifacts` 用 `reportableArtifact` 收集**全部** current 且 current submitted 的产物
   （与 `report_stage` 的校验共用同一个谓词）。不按任务去重：一个任务登记多份成果时，
   模板要求的第二种类别（例如 `test-report`）不能被丢掉，否则合法场景会被 `MISSING_ARTIFACT` 误拒。
2. `assertRequiredArtifacts` 复核模板合同（例如 validation 需要 `test-report`）。
3. `saveReport` 生成新 report：
   - `artifactIds` / `verificationIds` 用当前值重新计算（此时已验证全部 `passing`）；
   - `summary` / `results` / `risks` / `nextSteps` 沿用上一份 report，保留人工书写内容；
   - 调用方可选 `reason` 写入 report，并进入事件 payload；
   - 版本、contentVersion、evidenceVersion、iteration 由 `saveReport` 按当前阶段值写入。
4. `report.refreshedFrom = { reportId, version, contentVersion, evidenceVersion, iteration }`：
   审计线索，说明它替换了哪一份汇报。
5. `s.needsReassessment = false`。
6. **不**清除 Story 的 `needsReassessment`：Story 自身验收证据是否仍有效由
   `complete_story` 的 `assertStoryLocalResults` 判定，阶段证书不能替代它。

## 不变式

- 不改 `contentVersion`：阶段内容没有变化。
- 不改 `iteration`：不进入新一轮执行，既有产物保持 current。
- 不改 `status`：不推进、不触发确认、不写 `completionBasis`。
- 历史 report 全部保留；`s.reportId` 只指向最新一份。

## 事件与本地化

- 事件类型 `report.refreshed`（`src/events.js`），与 `report.recorded` 区分，便于活动流区分
  "首次汇报"与"重新固化"。
- 两个 reason key：`readiness.stage_not_refreshable`、`readiness.refresh_task_not_accepted`，
  中英文各一条（`locale/*.json` 与 `client.src.js` 的 MESSAGES）。

## 被否方案

- **放宽 `freshReport`**（不要求版本全等）：会让"完成后偷偷加证据"完全不可见，削弱证据冻结保证。
- **`reopen_stage` 不递增 iteration**：会让重做与重新固化共用一条语义，历史迭代身份丢失。
- **手工改库/伪记 iteration**：破坏事实完整性，拒绝。
