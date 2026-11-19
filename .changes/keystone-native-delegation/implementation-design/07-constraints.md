---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Design constraints, anti-pattern checks, and readiness self-review."
---
# Constraints and Self Check

## Constraints

公开 API/零新依赖/不改 Team 模式与父 cwd/预约与 CAS/停止未知语义/协作完成不等于工程验收。由 source/Inspect、Engine 守卫、Runtime 清理与测试验证。

## Self Check

| Check | Result | Evidence | Follow-up |
|---|---|---|---|
| 需求到实施 trace | 已写 | 01/06与上游需求 | 独立核对 |
| 稳定源码锚点 | 已写 | 02，现有职责+拟新增名有标识 | 实施后刷新 |
| 验证计划/已执行分开 | 已写 | 新接入尚未实现 | 测试后记结果 |
| 完整文档/索引 | 待校验 | 工具生成并保持描述 | 收口跑校验 |
| 无环/无泛用框架 | 方案满足 | adapter→callback，Engine不引宿主 | code review |
| 类和文件/测试映射 | 已写 | 03/06 | 独立核对 |
| 生命周期/回退 | 已写 | 04/05 | 故障测试 |
| 可增量验证 | 已写 | 06 | 每步运行聚焦检查 |
| 独立方案/pack 审阅 | 待执行 | Team task-3 | 必须完成后编码 |
