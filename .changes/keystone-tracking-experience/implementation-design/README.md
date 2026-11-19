---
artifact: implementation-design-index
status: draft
tags: [design, implementation]
description: "三Story实施设计准备，保持设计active与未实施"
---
# Implementation Design

## Purpose

本包把已采纳的[方案](../design.md)和[DR-001](../decisions/DR-001-readiness-read-seam.md)映射到后续代码、接口、失败路径和验证。当前只补设计，不实施 S1/S2/S3，不创建 Keystone 执行 Task，不改变三 Story 的 planned 或共享 design active 状态。

业务源码初始采样基线为 `58fe351`、版本 `0.7.6`，不是原方案引用的旧 `b49c9ab6`。随后独立原生caller scope修复已合并为`c77f63c`并实际安装，包成员与该提交一致、实际Workflow/Team均true；本包的业务守卫、传输及Client源码未因此改变。r02按当前工作区重新冻结上下文。上游设计文件保持SHA-256 `4491e2178c660b5e65bcdcb817454c9c04a1a6f1814b1382661186ae813e47fa`。“现有”仅指已读取源码；“拟议”表示后续实现名称/字段，当前不可调用；后续实质源码变化仍需实施前核对。

原设计深审的首轮 `NOT_READY` 与简化首轮 `READY_WITH_NOTES` 是历史；[agent-1 具名复核](../reviews/design-deep-r01.md#L73)仅关闭 D-01/D-02/D-03 的设计缺口，[agent-2 具名复核](../reviews/design-simplification-r01.md#L104)仅关闭 SIM-01..04。两者均未证明新功能已经实现。新增实施设计r01深审/简化均为READY_WITH_NOTES，三处契约精确性note已在03/04/06作局部修订，原提出者的有界复核另存r02；原始报告不覆盖。本包仍为draft，设计审阅与真实用户确认、正式实施分别记录。

## Readiness Trace

| 上游要求/复核 | 实施责任与不变量 | 本包位置 | 后续验证 |
|---|---|---|---|
| S1 页内展开、详情返回、有效 n/m | S3 提供计数；S1 只展示与保存阅读位置 | [拓扑](02-code-topology.md)、[接口](03-class-design.md)、[流程](04-runtime-flow.md) | V-01、V-08 |
| D-01 / SIM-02 | 同一写守卫公共前缀；到未知输入立即停止 | [公共前缀表](03-class-design.md#common-prefix-contract) | V-02 |
| D-02 | 可信 actorScope 与 managedCancel 同请求快照；无公共覆盖参数 | [身份接口](03-class-design.md#trusted-context)、[读取时序](04-runtime-flow.md) | V-03 |
| D-03 | 必需引用闭包损坏失败，正常过期 blocked，历史失链回退 | [引用分层](03-class-design.md#reference-integrity)、[错误](05-error-model.md) | V-04 |
| SIM-01 | requiredFields 从原合同派生，不建第二表单表 | [声明](03-class-design.md#interface-drafts) | V-02、V-05 |
| SIM-03 | service 单点按两种最终序列化预算选同一完整行集 | [预算](03-class-design.md#response-and-budget) | V-05 |
| SIM-04 / S2 | insight 唯一历史摘要生产者；精确定位，不改 seq/历史 | [事件与导航](03-class-design.md#event-and-navigation-contract) | V-06、V-07 |
| 原生委派已进入 0.7.6 | Workflow/Team 完成不替代任务 accepted；unknown 保留责任 | [边界](01-problem.md)、[约束](07-constraints.md) | V-01、V-03 |

V 编号均是[实施验证计划](06-implementation-plan.md)，不是已执行结论。

## Detailed Design Index

| File | Purpose | Required content |
|---|---|---|
| [01-problem.md](01-problem.md) | 问题、目标及范围 | 三 Story、既定选择、证据时效与非目标 |
| [02-code-topology.md](02-code-topology.md) | 子系统与模块 | 调用链、文件责任、依赖与禁止边界 |
| [03-class-design.md](03-class-design.md) | 类/纯函数与接口 | 现有/拟议符号、公共前缀、身份、引用、预算、导航 |
| [04-runtime-flow.md](04-runtime-flow.md) | 时序与生命周期 | 读、写、分页、事件导航、取消事实刷新与返回 |
| [05-error-model.md](05-error-model.md) | 错误与退化 | 错误身份、显式刷新、旧 Host、局部失败和回退 |
| [06-implementation-plan.md](06-implementation-plan.md) | 分层次序与验证 | S3→S1 / S2 独立、矩阵、回滚和阶段门槛 |
| [07-constraints.md](07-constraints.md) | 约束、风险与自查 | 原则适用性、证据分层、待用户设计确认 |

## Readiness Gate

资料级完成标准是：八文件非空；既定方向逐项映射；拟议接口未冒充现有；本地链接/锚点/格式和变更校验完成；原设计哈希保持。root 的独立复审、用户完整设计确认、正式任务与实施验证仍是后续关口。此处不建立正式 review-run、代理签名或替用户验收。
