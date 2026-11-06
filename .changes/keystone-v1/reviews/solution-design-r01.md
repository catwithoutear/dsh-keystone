---
artifact: review-round
status: reviewed
tags: [review, design]
description: "普通独立方案评审：三个阻塞已修复，可进入实现设计"
---
# Solution design review r01

## Decision

`READY_WITH_NOTES`。评审者 runtime-scout，协调者 lead。普通独立设计评审，不声称 formal review-run 覆盖保证。全部九个 design lens families 已检查，无剩余阻塞。不得以此代替实现后的代码/运行验证。

## Findings

| ID | Severity | Resolution |
|---|---|---|
| B1 | blocking | resolved：Requirement 稳定 version；Stage 内容与 evidenceVersion 分开，Verification 不再使自身过期，Report/Checkpoint 双绑。design.md:36,41,46-47,95 |
| B2 | blocking | resolved：optional/N/A 汇报、必需/活跃任务约束、选中节点仍须确认；只有放行后的 skipped 满足依赖。design.md:68,91 |
| B3 | blocking | resolved：child 受信绑定原 canonical projectRoot/store，持久 parentSessionId/projectRoot；重启原工程恢复；未绑定 PROJECT_NOT_OPEN，不按 worktree 另开库。design.md:30,43,83-85 |
| N1 | note | 纳入 pack：overview/history 明确 offset/limit/hasMore 续页，不能只能看到第一页。 |
| N2 | note | 纳入 pack：明确输入/内容/输出上限、超限拒绝或完整输出落盘，不静默截断。 |
| N3 | note | 纳入 pack：启动返回时 child 可能已结束，live 缺失应冷核对，不误判 cwd 错。 |

## Coverage and capability comparison

- design_quality、boundary_contracts：业务/运行/数据责任清楚；B1-B3 修复后满足版本与工程路由不变量。
- over_engineering：research 的实际操作比较有效。Notes/config 无工程验收语义；storageDomain KV 无多写事务保证；node:sqlite 满足 reserve/CAS/receipt/audit；原生 Subagent 满足运行；固定只读 Git 命令不复制 merge；Slots 不起第二个服务。保留 engine 守卫有当前消费者，无需抽象工厂、ORM 或另一套调度器。
- topology_readiness、implementation_readiness：方案已映射文件与模块，pack 应补生命周期、内部方法与测试缝；这是下一阶段，不把未实施测试当方案 blocker。
- control_lifecycle、failure_recovery：运行成功与任务 accepted 分离，取消未知不释放责任，迟到结果归原 Attempt，冷观察释放租约；仅支持本地 spawn 恢复是明确范围。
- verification_observability：AC-01 至 AC-25 与测试层次有映射；实际 GUI/LLM 待实现后验证，不冒称通过。
- artifact_chain：原始需求、三策略、五类默认活动和手动 Git 边界一致，B1/B2/B3 身份均保留为 resolved，无遗漏的 N/A 家族。

## Source navigation and evidence

固定根 `/home/scutech-yyh/WORKSPACE/harness/dsh-keystone`。调用既有 `review-target-digest.mjs source-snapshot/source-inventory/source-read/source-check`；全局 skill 投影未带 scripts，使用已安装源工具，绝不进入插件发行依赖。目标 design/proposal，显式 includes 为这两份与 requirements/terminology/research/原文 docs/requirements。

r01 的 SOURCE_OUTSIDE_SCOPE 因漏 include target；r01b 保留原源身份。r02 source-check `status=ok, source_identity_verified=true, semantics_verified=false,gaps=[]`，digest `sha256:019c5059baf50cef3b955468611183d5fc0b602f47dd1564e51bed8c5e7df781`，B1/B2 关闭、B3 打开。r03 同样通过，digest `sha256:c7cdf3b579d25c327b0a7cc8bfd5ab92c156a6b595252e5329e1c4fb3358a381`，当前 design hash `sha256:b2c4ebcbfa98518336876e1802d0710b5bccdba85588a119d782c19b88059e3f`，B3 关闭。原始评审和完整 READ_RECEIPTS 保留在本会话 runtime-scout 的工具/消息事件；不把临时 /tmp 跨 shell 不可见说成持久文件证据。

## Residual risks

现有浏览器无可连接 Chrome；实际视觉验收可能受限。需要在 pack/tasks 保留，不准以 mock 页面补证。SQLite/模型/宿主版本兼容与 UI 交互均须实现后验证。
