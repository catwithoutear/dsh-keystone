---
artifact: requirements
status: draft
tags: [requirements]
description: "阶段合同与证据可信度的目标、约束和非目标"
---
# Requirements

## Motivation

Keystone 已经能保证“谁在什么时候做了什么、结果是否失效”，但默认流程只强制结构，不强制内容：阶段可以带着任意一个成果完成，阶段检查为空，验证结果只是一句自述。

## Problem

1. 默认模板的 `requiredArtifacts` 与 `checks` 都是空数组，阶段门禁只证明“有东西”，不证明“该有的东西存在”。
2. `record_verification` 无法区分 agent 自述、工具输出、CI 结果、独立评审和用户验收。
3. 需求基线变更的影响范围由调用方枚举，漏掉的 Story 会静默保留旧基线。

## Success Signals

- 默认流程的范围、设计、验证与交付阶段都有非空成果合同；实施阶段由已验收任务承担；自定义模板的 requirement 作用域阶段也不能为空。
- 阶段合同检查只能以 `passed` 满足；整段不适用必须走 `skip_stage` 并留下理由。
- 每种验证记录都带来源类型；高风险结论可以按来源筛选。
- 需求变更时，已有进展的 Story 默认失效；保留旧基线必须逐条记录理由。
- 自动化检查与全量测试覆盖上述行为，静态检查防止默认合同被清空。

## Goal

把“阶段应该完成什么、如何证明、上游变化后哪些结论不再可信”变成可检查的内核规则，而不是提示词约定。

## Constraints

- 插件尚未启用，旧数据可丢弃；不保留 schema 兼容层。
- 不引入运行时依赖，不增加构建步骤。
- 仍以“会话级事实与失效”为中心，不把 Keystone 改造成通用项目管理或部署系统。
- 现有 `requiredArtifacts` / `checks` / `report_stage` 机制优先复用。

## Non-goals

- 部署编排、环境状态机、回滚执行。
- 语义级影响推断（例如从代码差异推断接口耦合）。
- 完整需求管理图（REQ/AC/DESIGN/TC 全量实体）在 P0-P2 不实现。
- 发布到 npm 或修改 DSH 源码。

## Open Questions

- P1 的来源类型是否需要按对象类型设置最低要求，还是先只记录与展示。
- P3 的需求项身份（稳定 ID）是否会改变现有验收文本匹配方式。
