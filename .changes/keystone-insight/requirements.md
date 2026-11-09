---
artifact: requirements
status: draft
tags: [requirements]
description: "工程洞察的事实层目标、约束与非目标"
---
# Requirements

## Motivation

当前 Keystone 能证明“当前状态是否失效”，但历史只有 revision 前后的审计快照，缺少可解释的领域事件、验收项身份和语义关系。图表若直接建在这些快照上，只能做视觉包装。

## Goal

建立可长期演化的事实层：领域事件、稳定身份、语义关系、当前状态投影；Insight 视图只读消费投影。

## Success Signals

- 每次业务写入在同一事务中产生一条可查询的领域事件，重放不重复产生事件。
- 事件包含 actor、occurredAt、recordedAt、correlationId、idempotencyKey、schemaVersion。
- 事件查询可按需求分页；历史 `history` 在迁移期仍可读。
- Phase A 完成后，验收项有稳定 ID，语义关系不再依赖对象字段的隐式约定。
- Insight 不直接改状态；所有写入走既有领域命令。

## Constraints

- 插件未发布，不做向后兼容；schema 可以升级到 3 并重建投影。
- 事件与当前状态必须同事务提交；不能双写漂移。
- 事件类型是领域语义，不是命令名；A1 允许先由命令映射，A2/A3 细化。
- 图渲染器不进入领域模型；G6/Mermaid 通过适配层接入。
- 导航只增加一个 Insight 顶级页签，不加六套分区。

## Non-goals

- 纯事件溯源的命令重建（Phase A 保持状态为命令校验权威）。
- 对象级 ACL、外部系统同步、CFD/燃尽/甘特。
- 首期原生渲染 C4/UML/BPMN。
- 从图直接改状态。
