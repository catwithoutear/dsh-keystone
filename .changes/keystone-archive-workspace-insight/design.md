---
artifact: design
status: draft
tags: [design]
description: "数据、契约、客户端交互与验证设计"
---
# Design

## Detailed Design Index

- Data: archive metadata and query filters
- Contracts: actions and query fields
- Client: catalog, settings, timeline and graph
- Verification: host tests, client helpers and container screenshots

## Data

```js
archive: { archivedAt, archivedBy, reason, purgedAt }
```

- 只有 delivered/cancelled 且无活动执行可归档；归档后只允许 `set_archived(false)` 与 `_purge_archive`。
- `purgedAt` 表示 outputs 已清理；取消归档保留该字段。
- 策略：`archive.cleanup`（默认 false）、`archive.retentionDays`（默认 30，0 表示不清理）；volatile 配置。

## Query

- `overview`：`scope=workspace|all`、`workspaceRoot`、`archive=exclude|include|only`、`status`；默认当前工作区 + exclude。
- `directory` 返回筛选后的 `total`、未筛选 `allTotal`，行带 `archivedAt/archiveReason/purgedAt`；service 计算 `expiresAt`。
- `workspaces` 返回 path/title/current，追加项目绑定路径。

## Client

- 目录：三个筛选 + 搜索；默认当前工作区；卡片显示归档/到期/清理状态；空状态区分“本工作区为空”与“筛选无匹配”。
- 设置：外观 + 归档清理同一草稿保存。
- 归档工程：只读横幅、取消归档按钮（仅 leader；`canUnarchive`）。
- 时间线：按 UTC 日期分组，横向日期轴，`<details>` 详情，分页保留。
- 依赖图：默认 requirement+Story 展开；点击节点选中并在收起时展开；详情面板提供展开/收起、居中、跳转；搜索命中展开祖先；展开全部/收起全部；dagre `nodeSize`；类型化图形/颜色；G6 不可用回退边表。

## Verification

- Host 单测覆盖状态/清理/查询/存储；客户端纯函数测试覆盖展开、边过滤、祖先与日期分组；容器渲染覆盖目录、归档、图、时间线、设置。
