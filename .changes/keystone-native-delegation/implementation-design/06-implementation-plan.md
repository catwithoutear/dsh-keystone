---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Smallest verifiable implementation steps mapped to subsystems, modules, files, and tests."
---
# Implementation Plan

## Implementation Order

| Step | Subsystem / Module | Source anchors | Behavior | Validation / Rollback |
|---|---|---|---|---|
| 1 | Engine/contract/event | _reserve_attempt、_link_delegation | 新模式无 child 预约与 field-once 关联 | core/contracts 负向测试；不启动原生 |
| 2 | Runtime/adapter/service | launch、settle、restoreBindings | 固定 Workflow、Team CAS、真实成员/清理 | 新原生服务夹具与原 runtime 回归；可选能力回退 |
| 3 | Public docs/tools | KEYSTONE_PROMPT、usage/architecture/verification | 如实声明能力/限制/结果等级 | 静态合同与未改客户端检查 |
| 4 | 独立复审 | 全部 diff 与调用链 | 处理深审与简化意见 | 聚焦→全量测试，保持原设计 active |

## Design-to-Code Traceability

[requirements](../requirements.md) 的真实 API、归属、验收分离、兼容、未知恢复分别由步骤2、1/2、2/3、2/4、1/2/4覆盖。详细状态和错误见04/05。

## Coding Guardrails

只改 src/delegation/runtime/service/engine/contracts/events/tools、相关测试与 docs。不得写客户端新总览、readiness 或事件阅读功能；不得更改原追踪工程阶段。源码改动必须等待当前冻结源的两位设计审阅者结束，避免污染其快照。独立方案/pack 核对就绪后才编码，发现生命周期设计变化先改上游方案。
