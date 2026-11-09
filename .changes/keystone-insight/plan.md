---
artifact: plan
status: draft
tags: [workflow]
description: "Phase A 分片实施，先事件日志"
---
# Plan

## Goal

先让事实可解释，再接视图；A1 不改变现有命令语义。

## Approach

1. A1：schema 3 + events 表 + 事件写入/查询 + 迁移与幂等测试 + 文档。
2. A2：Criterion/Check 身份、验收项对象化、覆盖关系。
3. A3：语义关系记录与依赖迁移。
4. A4：insight view model。
5. B/C/D：按路线图推进。

## Validation

- [x] `node scripts/check.mjs`
- [x] `node --test test/*.js`（278 项）
- [x] 事件事务失败回滚、重放不重复、分页正确
- [ ] 独立复审
- [ ] 最终归档 Docker 门禁
