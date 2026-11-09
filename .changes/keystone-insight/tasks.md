---
artifact: tasks
status: draft
tags: [implementation, validation]
description: "Keystone Insight A1–B 任务清单"
---
# Tasks

## 1. Implementation

### A1 事件日志

- [x] schema 3：events 表、索引、从 schema 2 迁移并回填 legacy 事件
- [x] 每次事务写领域事件；重放/失败不重复/不残留
- [x] `query view=events` 分页读取
- [x] 历史 `history` 保持可读（迁移期投影）
- [x] 导入快照时生成 legacy 事件

### A2 身份

- [x] Criterion/Check/StageRun 稳定身份
- [x] Verification 引用 criterionId + revision
- [x] schema 4 回填 criteria，StageRun 定义元数据
- [ ] 覆盖关系（归 A3 语义关系）

### A3 关系

- [x] 语义边记录（depends_on/implements/references/contract_with/blocks/supersedes）
- [x] 依赖迁移与环校验（关系为图算法来源，字段为投影）
- [x] 覆盖关系与 trace coveredBy
- [x] relation 查询/添加/退役

## 2. Validation

- [x] `node scripts/check.mjs`
- [x] `node --test test/*.js`（280 项）
- [x] 事件/迁移/幂等测试
- [x] A1 独立复审（r02 SHIP，P3 已处置）
- [x] A2 独立复审（4 轮；最终 SHIP）
- [x] A3 独立复审（2 轮；最终 SHIP）
- [x] A4 独立复审（多轮；最终 SHIP）
- [x] B 独立复审（NOT SHIP → 修复 → SHIP）
- [x] 最终归档 Docker 门禁（27 成员，SHA `57898a3d2175a5212000c312e31c89a93ba02ccd7fae3a1cb007fd9eff06956c`）
