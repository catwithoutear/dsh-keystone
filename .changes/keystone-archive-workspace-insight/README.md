---
artifact: change-index
status: draft
tags: [workflow]
description: "归档、工作区范围过滤与洞察时间线/依赖图重做"
---
# Change Workspace

## Task Summary

- Task: `keystone-archive-workspace-insight`
- Source: 用户 2026-11-13 提出四项要求：归档已完成工程并可配置过期清理；会话进入时默认展示当前工作区工程并支持过滤；AI 工具可按工作区查找；洞察移除流动、时间线改为时间轴、依赖图支持点选/层级展开/详情/居中与更丰富图形。
- Confirmed decisions:
  - 归档到期采用软清理：只删除 `projects/<id>/outputs` 大文件并标记 `archive.purgedAt`，保留聚合、事件、历史、回执与验收证据。
  - 彻底删除“流动”：移除 UI 子页、`view=flow`、`src/analytics.js` 与相关测试/文档。
  - 版本记录为 0.8.0；不打包交付、不安装 profile、不推送、不打 tag。
- Output: Host 归档/工作区范围/清理、客户端目录与设置、洞察时间轴与依赖图交互、测试与容器渲染证据。

## Current Phase

- Phase: implementation complete，独立复审 r01 READY_WITH_NOTES。
- Owner: lead。
- Next checkpoint: 交付决定（本轮不提交/不发布）。

## Task Tag Registry

| tag | description |
|---|---|
| `change-scope` | Evidence and decisions specific to this change. |

## Artifact Index

| Artifact | Status | Purpose |
|---|---|---|
| [requirements](requirements.md) | complete | 四项要求、边界与验收 |
| [research](research.md) | complete | 现有查询/客户端/G6 约束与实测 |
| [proposal](proposal.md) | complete | 方案摘要与取舍 |
| [design](design.md) | complete | 数据、契约、客户端与交互设计 |
| [plan](plan.md) | complete | 实施顺序与验证 |
| [tasks](tasks.md) | complete | 工作分片与结果 |
| [reviews](reviews/README.md) | reviewed | 独立复审记录 |
