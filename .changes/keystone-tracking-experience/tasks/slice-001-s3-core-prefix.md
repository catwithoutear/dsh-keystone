---
artifact: task-slice
status: draft
tags: [implementation]
description: "S3 P1同源内核守卫与运行合同接缝，先保持旧写行为"
---
# S3 P1：同源守卫与精确运行合同

## Objective

为已确认的只读准入投影建立同一规则源，保持原写动作的拒绝顺序、错误和状态行为。本片不声称完整S3、公共查询、UI或整体交付完成。

## Scope

- Source design: design.md、decisions/DR-001-readiness-read-seam.md；implementation-design/03-class-design.md公共前缀表、05-error-model.md、06-implementation-plan.md P1/V01/02/04；完整深简r01及具名r02组合不改。
- Goal: 在原内核位置复用公共纯前缀与必要引用检查，从现有run校验派生精确schema getter，不维护第二份业务规则。
- Non-goals: P2传输与actor采样、P3客户端、新query暴露、S1/S2、Scope证据传播源码修复、任何发布/依赖/配置改动。
- Scope: 公共守卫/合同与保持旧行为的相关回归。
- Subsystem: 业务内核及合同。
- Module: src/engine.js、src/contracts.js；受影响调用者可读不可写。
- Changed surfaces: 仅上述两源文件；test/core.test.js、test/contracts.test.js与必要的新test/readiness-core.test.js。新模块、Client/locale/service/runtime/tools/index/package不在本片写范围。
- Prerequisites: 真实checkpoint cf28ec2d批准，source cmd-3c379f76-2；工程r64已start S3；工作区在任务前绑定feat/tracking-experience/109b173。无需迁移。
- Execution-map row: 当前单目录原生写责任串行，Keystone Task与Team为执行事实；不建立虚构多工作树。Timeline tree-31d1ab37436f023f/s3-core。

## Steps

- [x] 恢复当前Task context、确认自动Team归属，读取全部受影响函数与调用、失败路径；遵守现有索引缺失时不初始化CodeGraph。
- [x] 按已审公共前缀表提取最少纯接缝，原写端消费同一规则；不得execute/transact dry-run，不改短路顺序或造默认成功。
- [x] 从现有run schema派生隔离getter，锁旧写兼容。开工前已明确：无消费者的严格读取闭包预核/有限拒绝映射留有消费者P2；旧写布尔包装仍可能吞内部异常，不能把本步当严格读取已修复。
- [x] 新增能真实触发边界的回归并运行相关命令，提交自身implementation-report与当前检查；不自验收。

## Validation

- [x] 真实SQLite/现有夹具验证原写行为不变和适用V01/02/04；相关core/contracts/新增回归通过，准确说明P2后置部分。
- [x] node scripts/check.mjs、git diff --check；命令/Node/退出码/覆盖与未覆盖保留在Task成果，不用静态代表GUI。

## 当前完成结果

P1 Task4e7526e2已r129由lead验收，作者主a3957f3e/补充4ebb5b42原文及同attemptcede4a78绑定保留；Node22全量401/401、focused137/137/static18通过。独立深度2ed5675d与只读简化9c78605e已分别r127/r128验收其交付物，来源回执及lead判断见[完整审阅包](../reviews/implementation-p1-r01.md)。SIM-P1-01可选去数组机会记录但不应用。

本片源码/SQLite夹具证据不代替候选插件已被实际Host加载或GUI通过。P1历史snapshot在r129验收前仍匹配；此后进度文档/P2源码更改会令它相对当前FS过时，原始read回执保留当时内容，不能重新解释成最新来源。完整S3和交付未完成。

## Review

- Review packet: 源diff/hash、同源规则对应调用、错误顺序回归、真实命令与未覆盖；由lead冻结。
- Review owner: 实施者提交后，独立深度与独立简化审阅；root核对后Task验收。当前完整实施设计已具名复核，非凭文件存在准入。

## Rollback

- 仅反转本片源/测试delta；不回滚HOME工程历史，不重置其他成员文件，不stash/清除既有demo。

## Open Decisions

- 无待用户架构选择。若当前源码与已审协议实质冲突，报告lead并停相关改动，不在实现中更换方案。

Gate decision: READY_WITH_NOTES — P1已r129正式验收，独立代码深简/适用旧写验证闭环；P2严格读取/权限/预算、P3双语/Client/真实渲染及整体S3/交付仍后置。
