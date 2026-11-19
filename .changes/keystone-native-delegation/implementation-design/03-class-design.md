---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Class/interface design, responsibility table, ownership, lifecycle, and test seams."
---
# Class and Interface Design

## Class Diagram

KeystoneRuntime 持有一个 DelegationCoordinator；每个 record 持有一个原生 activation 或适配后的 Workflow activation。N/A 图形类继承：不新增类层次。

## Responsibility Table

| Class or interface | Source anchor | Single responsibility | Forbidden responsibility | Lifecycle / test seam |
|---|---|---|---|---|
| KeystoneRuntime | src/runtime.js | 预约、绑定、保存结果、停止与恢复 | Team 完成即验收 | dispatch→settle/unknown→close；真实 SQLite 夹具 |
| DelegationCoordinator | src/delegation.js | 服务能力与协作接入 | 持久业务状态、模型驱动 | 每 Runtime 一个，无独立缓存库；假原生服务 |
| activation adapter | delegation.js:workflowActivation | result/ready/dispose 对齐原生约束 | 推测子会话结束 | 每 run 一个，finally 退监听/等清理 |

## Interface Drafts

route(parent,cwd) 返回 mode/reason，并要求公开registerProvider和pinned spawn.prepareContinuable；prepareTeam(record,parent) 返回实际任务关联；startWorkflow(record,parent,prompt) 持有局部provider同步disposer与run，首次创建前guard immutable cwd/parent/provider后原样call prepare，返回 holder-owned activation（含 publication ready）；assign/finish 使用真实 Team CAS，运行时唯一 reassign，专家 get 确认而不重复 claim，冲突不覆盖人工变动，已完成不重复 complete。内部 _link_delegation 输入 attempt ID、真实关联与诊断：身份 field-once 且仅active；只有 coordinationError 可在terminal追加。沿原 attempt parent 授权、幂等回执。Team finish 在同步工程结算之后执行，失败不改变工程终态，只追加该诊断。coldSnapshot 的默认 false 内部 holderSettled 参数只由已观察本次 Workflow result/dispose 的 settle 调用，其他检查不变。

## Caller Service Ownership

Workflow查找以公开agentPresets.serviceFor的保留composition为权威，不能将普通Agent.ctx.get或当前默认preset当作隔离组。绑定缺失不回退Host；未绑定与旧SDK沿实际可用公开Context兼容。Team仍是以caller树为界的共享服务，经caller ctx读取并isEnabled，不套preset-only selector。

公开Host ctx.on的global选项只作精确run.id事件观察，由Host fiber持有并随本activation释放；服务的protected ctx不访问。原始parent/cwd/provider/child证明继续负责准入与身份，不因全局观察而放宽。run/result/dispose与off/guard由同一record生命周期固定，不新增Realm缓存/新持久字段。

## Rejected Alternatives

每服务一个持久 Manager 或 registry 拒绝：Runtime 已拥有 record 集合，无需第二运行表。JS 没有 copy/move 规则，身份和值按公共 API 的借用不可变约定，不把运行句柄存入 SQLite。
