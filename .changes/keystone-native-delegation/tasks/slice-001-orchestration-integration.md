---
artifact: task-slice
status: draft
tags: [implementation]
description: "实现并验证原生 Workflow、Team 和精确尝试责任映射"
---
# Slice: orchestration-integration

## Objective

一次 dispatch 在适用时真实使用 Workflow agent() 与已启用 Team，将真实成员和协作记录绑定到预约责任，结果只提交待验收；失败/未知不释放责任或重复启动。

## Scope

- Source design: [design](../design.md) 与 [实施 pack](../implementation-design/README.md)，[独立复核](../reviews/delegation-design-r01.md#L111) READY_WITH_NOTES。
- Goal: 需求 Success Signals 的单一委派集成结果。
- Non-goals: 追踪体验产品三 Story、通用编排器/任意脚本、配置/依赖/支持区间变更、提交发布安装。
- Scope: Engine/Store 管工程事实，Runtime 管 holder，DelegationCoordinator 管公开原生接缝。
- Subsystem: Keystone 持久责任与 DSH 原生执行/Team 之间的适配。
- Module: src/engine/contracts/events；src/runtime/delegation；src/service/tools；相关 test 与 docs。
- Changed surfaces: 按 plan 的分工，新增 runtime-only _link_delegation，不新增公共动作/存储表。
- Prerequisites: F1/F2 设计处置及原提出者复核已完成；所有初轮设计 source 阅读已结束，源码允许变化。

## Steps

- [x] 内核允许 workflow 未绑定真实 child 的预约；原 parent field-once 链接，子身份跨工程查重，旧 spawn 兼容。
- [x] 真实 Workflow 固定 agent 脚本、精确 run 事件、Team CAS、holder-only 双被动快照与默认冷恢复约束；补首次创建前公开guard、原子人工pending与有界诊断及终态后记账归属。
- [x] 服务空 child 保护/能力、专家指导、用户/架构/兼容/验证文档。
- [x] 聚焦与全量验证，独立代码深审/简化，修复及复核；D1/D2及R2-D3具名闭合，原始意见保留。

## Validation

[plan](../plan.md) 声明命令/故障矩阵。r03源码全量380通过、静态/生成物/diff检查通过，原始结果见[unit-r03](../reviews/materials/unit-r03.json)；原生边界为受控替身，真实SQLite/文件/Git及业务history查询。完整独立r01、修复r02均保留，r03原提出者与独立简化已就诊断边界给出有界READY_WITH_NOTES，主代理核实接受；不以调用次数或测试通过冒充模型/安装证明。

## Review

- Review packet: 已选源码/diff/设计/源快照、实际命令与限制，所有受影响调用链和测试。
- Review owner: 主代理协调独立代码深审及独立简化；主代理核实再接受。

## Rollback

先处理所有活跃新模式 attempt，再回退代码，保留事实；未知不释放。不改变继续 leader 的子代理准入。

## Open Decisions

无需用户再确认的方向选择；若公开 API 增加 cwd/预定child或清理契约变化，可重开当前受限适配；当前不为猜测预建扩展点。
