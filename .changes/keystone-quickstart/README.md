---
artifact: change-index
status: draft
tags: [workflow, ux]
description: "一句话启动工程：原始需求分析、工程草案确认与原子创建"
---
# Change Workspace: Keystone Quickstart

## Task Summary

- Task: `keystone-quickstart`
- Source: 老杨要求让用户用一句话从原始需求启动工程，简化新建工程页面；先设计，不改代码。
- Status: **design draft only**。没有修改 `src/`、`client.src.js`、schema、命令或测试。

## Confirmed Decisions

1. 一句话入口是**自然语言 + Agent 分析**，不是 `/keystone` JSON 命令。
2. 流程是“原始需求 → 工程草案 → 用户确认 → 启动”，不是无确认自动落事实。
3. 启动时**原子创建 requirement + 用户选中的 Story**；不自动创建 Task。
4. 默认确认策略：**指定阶段确认**，默认勾选 `design` 与 `delivery`；用户可改。
5. 新建工程页只保留原始需求输入、工作区确认、分析/手动入口和草案确认；高级字段折叠。
6. 页面可仿便签插件，通过 Host `sessionController` 新开 quickstart 草稿会话；插件 UI 不内嵌模型。
7. 创建工程前不存在 leader；创建时 quickstart 会话成为首任 leader。AI 只起草；用户验收、人工确认、交付结论仍只接受真实用户命令。

## Current Phase

- Phase: implementation (contract/engine complete)
- Owner: lead
- Next checkpoint: quickstart 会话启动与页面 launcher

## Artifact Index

| Artifact | Purpose |
|---|---|
| [requirements](requirements.md) | 目标、成功信号、约束与非目标 |
| [proposal](proposal.md) | 为什么改、影响与回滚 |
| [design](design.md) | 交互流程、页面文案、草案模型与原子创建 |
| [plan](plan.md) | 实施顺序与验证门禁 |
| [tasks](tasks.md) | 待拆任务清单 |
