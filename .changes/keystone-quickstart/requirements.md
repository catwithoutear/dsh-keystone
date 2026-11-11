---
artifact: requirements
status: draft
tags: [requirements, ux]
description: "一句话启动工程的目标、约束与成功信号"
---
# Requirements

## Motivation

当前启动工程要求用户理解并填写目标、范围、非目标、验收、质量检查、确认策略、交付目标等字段。对第一次使用的人，这既长又要求他们先懂 Keystone 的模型；`/keystone` JSON 更不是用户入口。用户希望从一句原始需求开始，由 Agent 分析，再快速确认启动。

## Problem

- 新建工程表单字段多，用户不知道该写到什么程度。
- 用户需要先理解 Story、阶段合同、确认策略等概念。
- 一句话需求通常不完整，直接创建会把猜测写成事实。
- requirement 和 Story 分多次写入会产生半成品工程。
- 现有 `/keystone` 只接受 JSON，不能作为普通用户入口。

## Success Signals

1. 用户只需提供一段原始需求，就能看到可读的工程草案。
2. 草案确认时间明显短于从零填写长表单；用户只需要改关键处。
3. 用户不需要看到 `expectedRevision`、`requestId`、`criterionId` 等内部字段。
4. 启动失败不会留下半个工程。
5. AI 的假设和未决问题可见；没有伪造用户验收或人工确认。
6. 用户仍可回到手动填写和高级 JSON，但它们是次要入口。

## Goal

把新建工程的主路径改成：

**自然语言需求 → Agent 分析 → 可编辑草案 → 用户确认 → 原子创建工程与初始 Story → 打开概览。**

## Constraints

- 插件不内嵌 LLM；分析由 Host Agent 完成，插件只提供合同、校验和事实写入。
- 页面启动优先复用 Host 公开的 `sessionController` / `workspaceRegistry`，仿便签插件新开草稿会话；不可用时降级为复制提示/手动填写。
- `user_acceptance`、`checkpoint_decide`、`transfer_leader` 仍只接受真实用户命令。
- AI 建议的验收条件和质量检查是草案，不是已验证事实。
- 默认不自动创建 Task。
- 工作区由用户从当前/最近会话目录中显式选择；不能由 AI 编造，也不能静默使用当前目录。
- 确认策略和交付目标必须让用户看到并确认，不能静默使用默认值。
- 创建必须原子：requirement、选中的 Story 和它们的依赖关系要么全部成功，要么全部不写。
- 草案阶段不写数据库；关闭页面或分析失败不能留下工程。
- 0.5.x 仍是预 1.0 版本，不把这次改动描述为正式版能力。

## Non-goals

- 不让 AI 自动验收、自动批准 checkpoint、自动交付。
- 不自动创建完整 Task 树。
- 不在第一版做服务端草案持久化、多人协作或模板市场。
- 不替代手动表单和高级 JSON；它们保留为精确控制和调试入口。
- 不在插件 UI 内直接调用模型或嵌入独立对话。

## Open Questions

- Host 是否提供安全的“把原始需求交给当前 Agent 会话”的 UI 接缝？如果没有，第一版以对话入口为主，页面只保留手动快进入口和提示。
- 草案是否需要在页面刷新后保留？第一版建议不持久化，确认前可重新分析。
- 默认 `design`/`delivery` 两个 checkpoint 是否足够，还是需要把 `validation` 也纳入。
- 初始 Story 的依赖用草案本地 key 表达，还是要求用户先建 Story 再加依赖；本设计推荐本地 key。
