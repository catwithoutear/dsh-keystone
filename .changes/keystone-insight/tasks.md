---
artifact: tasks
status: draft
tags: [implementation, validation]
description: "Phase A1 事件日志任务清单"
---
# Tasks

## 1. Implementation

### A1 事件日志

- [x] schema 3：events 表、索引、从 schema 2 迁移并回填 legacy 事件
- [x] 每次事务写领域事件；重放/失败不重复/不残留
- [x] `query view=events` 分页读取
- [x] 历史 `history` 保持可读（迁移期投影）
- [x] 导入快照时生成 legacy 事件

### A2 身份（下一片）

- [ ] Criterion/Check/StageRun 稳定身份
- [ ] Verification 引用 criterionId + revision
- [ ] 覆盖关系

### A3 关系（后续）

- [ ] 语义边记录
- [ ] 依赖迁移与环校验
- [ ] 图投影

## 2. Validation

- [x] `node scripts/check.mjs`
- [x] `node --test test/*.js`（265 项）
- [x] 事件/迁移/幂等测试
- [x] 独立复审（r02 SHIP，P3 已处置）
- [x] 最终归档 Docker 门禁（23 成员，SHA `4c77ddd8f3438ff093e3d4a89715a677964d94ca000e3db177aea5c13f9755e2`）
