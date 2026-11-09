---
artifact: proposal
status: draft
tags: [proposal]
description: "以事件日志为事实层，分阶段接入身份、关系与只读洞察"
---
# Proposal

## Why

图表的价值取决于事实是否可解释。当前 revision history 能回答“改了什么”，不能回答“为什么、哪些结论失效、哪条验收项覆盖在哪里”。先把事实层做对，UI 才有意义。

## What Changes

- A1：schema 3 增加 `events` 表；每次事务写领域事件；`query view=events` 分页读取；history 保留为迁移期投影。
- A2：Criterion/Check/StageRun 稳定身份；验收项对象化；覆盖关系。
- A3：语义关系记录（depends_on/verifies/implements/supersedes/contract_with/references/blocks）；包含关系保留所有权。
- A4：只读 `insight` 投影与 view model。
- B：构建管线 + G6 + 三个视图；C：设计图中心；D：统计/权限。

## Impact

- 数据：schema 2 → 3；事件日志增长；需要归档策略。
- 契约：新增 events 查询；A2/A3 会改验收项与关系写入。
- 测试：新增事件完整性、幂等、迁移、投影测试。
- 文档：架构、验证、AGENTS、CHANGELOG。

## Validation

- `node scripts/check.mjs`
- `node --test test/*.js`
- 事件在重放/重复请求下不重复；事务失败不留下事件。
- 独立复审 + 最终 Docker 同源门禁。

## Rollback

Phase A 未发布；可整体回退 schema 与代码。A1 的 events 表不影响现有命令语义，回退到 schema 2 需显式迁移。
