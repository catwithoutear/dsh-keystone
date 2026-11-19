---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Subsystem and module topology, dependency direction, and forbidden dependencies."
---
# Code Topology

## Subsystem Topology

调用者 → KeystoneService → KeystoneRuntime → DelegationCoordinator → 可选 Workflow/Team 及原有 Subagents。Engine/Store 拥有工程状态，原生服务拥有成员运行与 Team 记录。

## Module Topology

拟新增 src/delegation.js，向 Runtime 提供能力/路由、Team 准备与归属、Workflow activation 适配；只通过传入 link/bind callback 记录关联，不直接导入 Engine/Store。Runtime 导入适配，Engine 不依赖异步宿主。service/contract/event 是既有模块的有限扩展。D1修订仅在adapter内注册本次attempt的公开数据provider：manager先捕获不可变cwd，guard核对exact parent/cwd/pinned spawn后原样调用spawn.prepareContinuable，不拥有Agent/运行/恢复；缺接缝走原spawn，所有出口注销。D2的精确pending通知由contracts纯formatter统一生产、Engine首次终态事务附加、adapter明确成功后移除；不新增状态表。

## Dependency Rules

| Rule | Allowed | Forbidden | Rationale |
|---|---|---|---|
| 执行 | Runtime→公开 Workflow/Team/Subagents | 私有包 import/第二 VM | 原生持有清理 |
| 事实 | callback→内部动作→Store事务 | 协作服务直接改验收 | 单一验收真源 |
| 客户端 | 沿用现有 attempt 查询 | UI 创建新调度状态 | 不需客户端构建变更 |

## Source Anchors

| Boundary | Source anchor | Notes |
|---|---|---|
| 委派 | src/runtime.js:KeystoneRuntime | 生命周期主所有者 |
| 适配 | src/delegation.js:DelegationCoordinator（拟新增） | 公开接缝复用 |
| 状态 | src/engine.js:_reserve_attempt/_link_delegation（后者拟新增） | 同步可信事实 |
| 约束 | src/contracts.js、src/events.js | 限定内部字段与可读事件 |
