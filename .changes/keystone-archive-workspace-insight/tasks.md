---
artifact: tasks
status: draft
tags: [implementation, validation]
description: "本变更的工作分片与结果"
---
# Tasks

## 1. Implementation

- [x] H1 archive 元数据、`set_archived`/`_purge_archive`、事件、目录筛选
- [x] H2 软清理存储与 service sweep、config、capabilities
- [x] H3 overview 工作区范围、workspaces 候选
- [x] C1 目录筛选、归档卡片/横幅、设置
- [x] C2 删除 Flow，时间线日期轴
- [x] C3 依赖图点选/展开/详情/居中/图形/动画
- [x] C4 真实鼠标点击依赖图节点展开/收起回归（`test/browser/insight-graph-click.mjs`）
- [x] D1 文档、CHANGELOG、0.8.0

## 2. Validation

- [x] Host 与客户端测试（300 通过）
- [x] `node scripts/check.mjs` 与客户端 build check
- [x] 容器渲染与截图（`.cache/verify-0.8.0/out/`）
- [x] 真实鼠标图节点展开/收起：11→12→11
- [x] 独立复审 r01（READY_WITH_NOTES；P2 已修复）
