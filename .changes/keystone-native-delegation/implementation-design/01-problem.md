---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Detailed design problem, goals, non-goals, and boundaries."
---
# Problem, Goals, and Boundaries

## Goal

把[需求](../requirements.md)中的 Workflow/Team 能力接入现有 attempt 委派，守住先预约责任、后真实启动及待验收输出。

## Non-goals

不实现追踪体验 S1/S2/S3，不写私有调度器或通用脚本 API，不改用户 Team 模式和父 cwd。

## Boundary Conditions

同父 cwd 且公开接缝可用才用 Workflow，否则走精确目录 spawn；Team 可用且启用才创建任务。未知启动或无 child 的丢句柄尝试不得重派。

## Source Artifacts

| Source | Anchor | Decision or fact | Used by |
|---|---|---|---|
| src/runtime.js | dispatchAdmitted/launch/settle | 现有生命周期与目录锁 | 编排接入 |
| src/service.js | restoreBindings | 子任务绑定恢复 | null child 处理 |
| src/engine.js | _reserve_attempt | 持久责任预约 | 新模式与回链 |
| design.md | Normal Sequence | 用户授权范围内方案 | 所有步骤 |

## Rejected Alternatives

| Alternative | Why rejected | Tradeoff kept |
|---|---|---|
| 只加提示词 | 无真实宿主调用 | 真实 API 适配 |
| 私有 provider 或改父 cwd | 违反公开边界与工作区约束 | 不适用目录保留 spawn |
