---
artifact: evidence
status: draft
tags: [evidence]
description: "工作区绑定导致阶段内容版本递增的事件与恢复计划"
---
# 工作区绑定与阶段失效

## 发生了什么

1. Story 1 的 implementation / validation 阶段已完成后，`complete_story` 返回 `WORKSPACE_MISMATCH`：代码交付型 Story 必须绑定真实工作区。
2. 创建分支 `feat/ui-redesign-uupm` 并 `bind_workspace` 成功（`workspace-db68814d`）。
3. 绑定使该 Story 的**所有阶段内容版本递增**，且重开阶段时**迭代号递增**：
   - implementation contentVersion 4 → 5（绑定）→ 6（重开），iteration +1；
   - validation contentVersion 2 → 3（绑定）→ 4（重开）。
4. 结果：旧阶段汇报与旧 artifact 不再 current（`MISSING_ARTIFACT`），`complete_story` 报 `STAGE_BLOCKED`（阶段汇报过期）。

## 原因

`bind_workspace` 会 `touchContent` 该 Story 的所有阶段，而 `currentArtifact` 同时比较 `artifact.iteration === stage.iteration`；`reopen_stage` 又递增 iteration。因此「先完成阶段、后绑定工作区」会让已登记成果与汇报整体失效——这是引擎现有语义，不是数据损坏。

## 恢复计划（按序）

1. 重新登记两个成果（带 `supersedes`，并带新 iteration）：`artifact-8bc9d5fe…`、`artifact-9c9a797d…`。
2. `submit_task` 用新 artifactIds；任务会回到 `submitted`。
3. `review_task` 重做 8 项检查（产生新的 task 验证，依据仍为 review/agent_report）。
4. `report_stage` + `advance_stage` 收口 implementation。
5. 重开 validation → 在当前 contentVersion 记录检查验证 → 重报 → 推进。
6. `complete_story`。
7. 之后 Story 2 才能启动（Story 依赖已生效：未完成时 `start_stage` 返回 `DEPENDENCY_UNMET`）。

## 教训（供后续 Story）

- **先绑定工作区，再推进阶段**；绑定后再完成阶段汇报。
- 每个 Story 启动时就绑定分支，避免事后绑定把已完成阶段作废。
- 本次恢复还会重做 Story 1 的 task 验收，历史保留，不做删除。
