---
artifact: decision-record
status: draft
tags: [decision]
description: "归档到期采用软清理，只删 outputs 大文件"
---
# 归档清理决策

## Decision

归档到期采用软清理：只删除 `projects/<id>/outputs` 并写 `archive.purgedAt`，保留 requirement 聚合、领域事件、历史、回执与验收证据。

## Rationale

事件是 append-only 的一等事实；产品要求清理后历史仍可查。硬删除会破坏事件与验收证据的连续性，也需要绕过触发器。

## Consequences

- 磁盘只回收大文件，数据库记录继续增长；后续如需硬删除需单独设计。
- 清理失败不标记，下一轮重试；不触碰事件表。
