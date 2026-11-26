# 需求：阶段完成后补记证据不应使 Story 永久无法完成

## 问题

Keystone 的阶段完成判定是 `stageSatisfied = terminal && !needsReassessment && freshReport`，其中
`freshReport` 要求 report 的 `contentVersion`、`evidenceVersion`、`iteration` 与阶段当前值三项全等
（`src/engine.js`）。

阶段完成后，只要再发生下列任一操作，阶段的版本就会前进，既有 report 立即失效：

- 在该阶段的任务上 `record_verification`（例如评审后补录检查）；
- 在该阶段 `record_verification`。

本变更只解决这两条：它们让"汇报过期"，而验收结论与内容都没变。

`bind_workspace`（换绑基线）与 `update_requirement`（基线变更）会经由 `invalidateStages`
把该 Story 未取消任务的 `needsReassessment` 置真，属于"结论作废"，**必须** `reopen_stage` 重做；
`refresh_stage` 遇到这种状态返回 `DEPENDENCY_UNMET`，这是有意的边界，不是缺口。
`review_task` 不可能发生在已完成的阶段上（它要求阶段处于 active/waiting_confirmation），
因此不在本问题的触发路径里。

失败表现：`complete_story` 返回 `STAGE_BLOCKED`，参数里 `status` 仍是 `completed`，看不出原因。

唯一的官方补救 `reopen_stage` 会把 `stage.iteration` 递增，而 `currentArtifact` 要求
`artifact.iteration === stage.iteration`，于是该阶段全部既有产物立即失效，`report_stage` 返回
`MISSING_ARTIFACT`，必须重做所有任务产物才能重建。对已经验收并交付的工程，这是纯形式负担。

## 目标

提供一个受控动作，让已完成的阶段在当前内容与证据版本上重新固化汇报，使阶段重新满足完成判定，
同时不削弱以下保证：

1. 阶段内容不变：`contentVersion` 不动。
2. 迭代身份不变：`iteration` 不动，既有产物继续有效。
3. 深化不绕过验收：要求该阶段所有未取消任务仍处于按当前输入验收通过的状态。
4. 可审计：新 report 记录它替换了哪一份 report 及其版本。

## 非目标

- 不让 `refresh_stage` 推进阶段状态（它不改变 `status`，不触发人工确认，不写完成依据）。
- 不改变 `reopen_stage` 的语义（重做仍走重开 + 新 iteration）。
- 不放宽 `complete_story` 的其他守卫（任务验收、Story 验收项、问题、依赖）。

## 验收

- 汇报已过期时 `refresh_stage` 成功并返回新 report，`stage.reportId` 指向它，`refreshedFrom` 记录来源。
- pending/active/skipped 阶段被拒（`STAGE_BLOCKED`）。
- 汇报本来就新鲜时被拒（`STALE_REPORT`）——避免无意义地改写 `reportId`，那会让依赖该阶段里程碑的其他 Story 任务输入失效。
- 阶段内有任务不再是按当前输入验收时被拒（`DEPENDENCY_UNMET`）。
- 合同检查或任一当前验证未通过时被拒（`CHECK_FAILED`）——重新固化不能洗掉失败证据。
- 一个任务登记多份当前成果时，全部纳入汇报，必需成果类型不会因此丢失。
- 刷新后 `advance_stage` 仍拒绝（已完成阶段不能推进）。
- 刷新后 `complete_story` 在其余条件满足时可通过。
