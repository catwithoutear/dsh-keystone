---
artifact: design
status: draft
tags: [design]
description: "事件日志、状态投影、身份与关系模型"
---
# Design

## Detailed Design Index

- Fact layer: events + current aggregate projection
- Identity: Criterion / CheckDefinition / StageRun (A2)
- Relations: semantic edges + ownership containment (A3)
- Insight projection and renderers

## Fact Layer

- `events`：append-only，`seq`、`event_id`、`requirement_id`、`revision`、`type`、`payload`、`actor`、`occurred_at`、`recorded_at`、`correlation_id`、`causation_id`、`idempotency_key`、`schema_version`。
- 当前聚合仍是命令校验的权威投影；事件与聚合在同一 SQLite 事务提交。
- `history` 在 A1 保留为迁移期审计投影；后续删除或由 events 派生。
- 事件类型是领域语义；A1 用 action 映射，payload 保存实体 before/after；A2/A3 细化为 criterion/relation 事件。

## Identity

- A2：Criterion（验收/质量项）与 CheckDefinition 有稳定 ID、文本、revision、owner、status。
- StageDefinition 是模板；StageRun 是一次执行，带 definitionKey、templateVersion、iteration、scope。
- Verification 引用 criterionId + criterionRevision；文本只作展示。

## Relations

- 语义边：`id/kind/from/to/condition/status/source/reason/revision/validFrom/validTo`。
- 包含关系保留对象所有权（Requirement→Story→StageRun/Task）；图投影派生 contains。
- 硬依赖查环；只有领域命令可写；事件记录 relation.added/removed。

## Insight Projection

- 只读 `insight` 查询返回 entities/relations/events 的 view model，带 `requirementRevision`、`generatedAt`、分页。
- 图渲染器只消费 view model；G6 为依赖图 renderer，时间线用 DOM，设计图用 Mermaid 源+成品。
- 授权在服务边界过滤，不在实体上存 visibility。

## Navigation / Rendering

- 顶级：Overview/Work/Delivery/Records/Insight；Insight 子视图 Dependencies/Traceability/Timeline。
- 构建：esbuild 打包 G6；Mermaid 懒加载或只存成品；禁止 CDN。
