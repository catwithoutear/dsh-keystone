---
artifact: proposal
status: draft
tags: [proposal, ux]
description: "为什么从表单改为一句话草案确认流程"
---
# Proposal

## Why

当前新建工程把“业务分析”和“表单填写”混在一起：用户必须先想清楚目标、范围、非目标、验收、质量检查、Story 拆分、确认策略和交付目标，才能启动。对普通用户，这等于要求他们先学会 Keystone 的概念。

一句话入口的价值不是“少点几个按钮”，而是让 Agent 先承担理解和结构化的工作，用户只做确认与修正。

## What Changes

### User-facing

- 新建工程主路径变成“原始需求 → 草案 → 确认 → 启动”。
- 新建页第一屏只保留原始需求、当前工作区、分析/手动入口。
- 草案页用摘要卡展示标题、目标、范围、验收、Story、假设与风险；字段可内联修改。
- 默认确认策略为“指定阶段确认”，默认 `design`/`delivery`，用户可改。
- 不自动创建 Task。
- `/keystone` 不再是普通用户主入口；复杂 JSON 只作为高级调试。

### Contract/engine

- `create_requirement` 增加可选的 `initialStories` 输入。
- 每个初始 Story 有草案本地 `clientKey`、标题、目标、范围、非目标、验收、质量检查、required 和 `dependsOnKeys`。
- 服务端在一次事务中创建 requirement、Story 和依赖关系；任何一条不合法则全部回滚。
- 不新增数据库表；只扩展动作输入和创建事务。

### Client

- 新增快速启动入口和草案确认视图。
- 保留“手动填写”入口。
- 不在 UI 内嵌模型；分析由 Agent/对话完成。若宿主没有安全的 UI→Agent 接缝，第一版以对话入口为主，页面保留手动快进和提示。

## Impact

- `src/contracts.js`：`create_requirement` 输入 schema 扩展。
- `src/engine.js`：创建事务中构造初始 Story 与依赖。
- `src/tools.js`：prompt/说明补充 quickstart，不新增公开工具。
- `client.src.js`：新建页、草案页、文案与样式。
- 测试：原子创建、依赖本地 key、非法 Story 回滚、默认策略、用户确认边界。
- 文档：usage/README，说明一句话入口与 AI 只起草的边界。

## Validation

- 282+ 测试；新增原子创建和回滚测试。
- `check.mjs`、`build-client --check`。
- 精确 desktop Docker：新建页、草案页、启动后概览、失败回滚。
- 人工走查：一句话启动、修改草案、取消、刷新丢失草案、手动填写回退。
- 独立复审：重点看 AI 是否可能伪造验收、是否存在半成品工程。

## Rollback

- 保留手动新建表单；关闭 quickstart 入口即可回到旧流程。
- 合同扩展是向后兼容的可选字段；回滚客户端不影响旧调用。
- 已创建的工程不删除；不提供自动回滚业务事实，失败只在创建事务内回滚。
