---
artifact: terminology
status: frozen
tags: [terminology]
description: "领域概念和业务完成语义"
---
# 术语与状态

| Term | Meaning | Scope |
|---|---|---|
| Project / 工程 | 当前真实目录、仓库与 SQLite 的容器 | 一个工作区根 |
| Requirement / 需求 | 完整目标、共享约定、有效 Teamleader、流程与验收策略 | 工程中的事项 |
| Story | 有身份、目标、范围、非目标和验收条件的增量 | 需求内独立推进 |
| Stage / 阶段 | 有 scope 与 stageKey 的活动实例，不是全局大闸门 | 需求共享或单 Story |
| Task / 任务 | 有当前负责人、输入输出和验收条件的分工 | 一个阶段 |
| Attempt / 执行尝试 | 一次有稳定 child id、输入版本、cwd、结果和终止原因的实际运行 | 原任务，不覆盖旧尝试 |
| Artifact / 产物 | 有版本、入口、来源和归属的内容 | 可引用成果 |
| Verification / 验证 | 对明确对象/版本/检查项的 passed、failed、not_run 或 not_applicable 记录 | N/A 必须说明原因 |
| Report / 阶段汇报 | 阶段成果及输入版本的不可变快照 | 每阶段每次迭代 |
| Checkpoint / 人工验收点 | 针对确切 Report 版本的可信用户决定 | 不可由 Agent 创建批准 |
| Workspace / 工作区 | 已核对的真实目录、Git commonDir、分支和基线 | 可选的已有 worktree |
| Integration / 集成 | 来源提交进入真实目标基线并完成组合验证的证据 | 不等于局部测试通过 |
| revision | 需求聚合并发版本，所有写请求使用 expectedRevision | CAS，不作为所有内容的失效条件 |
| contentVersion | 单个阶段/边界的有效输入版本 | 报告与确认的新鲜度 |
| requestId | 一次业务意图的幂等键，同键异参拒绝 | 包括运行预约 |

Task 的 submitted 是待检查；accepted 才通过业务验收。Attempt 的 completed 只表示正常结束。Stage 的 completed 记录 `policy` 或 `user` 推进依据，不能统一显示“用户已批准”。unknown/cancelling Attempt 保留受管写责任，直到真实核对证明执行结束。
