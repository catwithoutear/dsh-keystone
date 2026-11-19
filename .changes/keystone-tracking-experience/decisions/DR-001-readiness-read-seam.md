---
artifact: decision-record
status: draft
tags: [decision]
description: "S3 准入读取复用缝与首批依赖选择"
---
# DR: readiness-read-seam

## Context

2026-11-19 用户采纳 Story 总览页内展开/对象详情返回及当前有效任务验收 n/m，并授权收敛 S3 方案与设计合同，明确暂不实施。此前交互原型和有效计数是合成展示；本记录将后续生产语义映射到源码，不冒充已经实现。

判据：UI/Agent 同 actor 和 revision 的事实一致；纯读取不走业务事务；不得泄漏或提升 user-only 权限；结果有界、可定位对象；旧调用保持兼容；最少共享模块和零运行时依赖。基线 HEAD b49c9ab6a5c7ef884d2e3497da6ab10430082997。

## Decision

1. 已采纳的产品方向：三段紧凑 Story 单元、页内展开与既有对象详情；有效分子/未取消分母，无任务不显示百分比，任务验收、Story、集成、交付分别表达。完整计数条件复用 noActiveAttempt + assertTaskAccepted，见[设计](../design.md)。这项采纳不是整个设计阶段批准。
2. 技术选型：拟新增 view=readiness，仍通过现有命令、HTTP action route 和 keystone_query；不新增 Host Service/HTTP endpoint、持久模型或 insight 默认节。query 参数不可指定 actor；service 从真实 source、session、binding 形成内部上下文。
3. 规则复用：已有纯守卫保留在 engine.js；需要的动作前置在同一职责区提取，读写共用，保持原有短路顺序/错误码。读取只返回首阻塞及覆盖范围，绝不调用 execute/replay/transact 来模拟动作。
4. 可信权限、business 条件、表单输入和 Host/Git 检查分开。HTTP 与 Agent 的 source 均为 agent；真实用户命令入口仅作可用性提示，Agent 不得代办。dispatch/集成/代码交付即使业务条件满足也留 needs_host_check。
5. 技术前置为 S3→S1；S2 可独立。此前计划 S1→S2→S3 是待收敛执行顺序，本选择保留产品改善优先级，但避免 S1 先复制计数与守卫。S3 在既有阶段/任务视图交付通用消费，故不反向依赖 S1。此轮只保留设计/contract_with 关系，结构 depends_on 和 Task 留待实施计划获授权后登记。

## Alternatives Considered

| 选择 | 当前源码证据与代价 | 结论 |
|---|---|---|
| 扩展 insight.parts 加 readiness | [engine.query](../../../src/engine.js#L421) 不接收 actor；[buildInsight](../../../src/insight.js#L12) 纯聚合渲染全部节后过滤。需把 actor、scope 分页和新动作语义引入现有全量视图；省略 parts 的老调用也承受新内容。 | 暂拒：输出边界和 actor 职责判据较差。只复用投影风格，不改其默认行为。 |
| 独立 readiness view，共用现有查询链路 | [service.handleAdmitted](../../../src/service.js#L339) 已持有可信 actor/binding；[contracts](../../../src/contracts.js#L238) 集中枚举；[tools.modelText](../../../src/tools.js#L93) 有明确的有界投影先例。新增 view/参数/投影分支需要同步。 | 选择：可以显式收敛 actor、scope 和页预算，同时保持旧 insight 形状；公共契约尚未用户批准实施。 |
| 客户端自行判断 | [knownStageBlockers](../../../client.src.js#L1346) 已有局部近似，但不检查完整 freshReport/currentTaskInput/criteria/Issue。Agent 还需另一套。 | 拒绝：违反同源和完整准入语义。 |
| 调用 execute/replay 或克隆聚合跑写方法作为 dry-run | [execute](../../../src/engine.js#L601)、[transact](../../../src/store.js#L418) 关联事务/CAS/回执；[runtime](../../../src/runtime.js#L115) 有真实目录/原生执行；报告与预约方法生成 ID/时间并改变对象。replay 只探测已有回执，不验证业务 action。 | 拒绝：无法保证只读且并非完整预检；克隆状态也不能覆盖 Host 事实。 |
| 拟单独新建泛用 policy 框架 | 现有 helper 在 [engine.js](../../../src/engine.js#L49) 内互相依赖 entity、输入、成果、criterion、阶段和 Story。全面拆分会扩大本批跨模块重构。 | 暂拒：先在现有职责区提取同源守卫；没有证据需要新框架/依赖注入层。 |
| 先完成 S1 展示再接 S3 | S1 当前按 accepted 字段计算，无法证明新“当前有效”口径；会出现临时逻辑或不可验收的产品。 | 拒绝该交付顺序；原型已先验证阅读，产品实现技术上 S3 为前置。 |

页内展开 vs 侧栏、任务计数 vs 综合百分比已由用户采纳前者，不重新要求选择。保留旧看板和详情入口，所有模拟数据仍只在原型中。

## Consequences

新 API/字段仍是待实施设计，既有 action/数据库/模板合同不改。S3 拟覆盖业务首阻塞而不是全动作预演；缺输入、待宿主核对、无权限必须可区分。页内采用 request-local 验证 memo，不做持久缓存；查询不能预约 attempt、写 stale 集成或创建 checkpoint。

假设：当前单真实用户、leader/child 权限模型、HOME 聚合和 Command/HTTP 来源语义继续有效。用户明确本轮不实施，因此记录 design 合同检查不等于启动下游工作。

重开条件：需要全量阻塞枚举/真正任意参数预检；actor/ACL 模型变化；大聚合测量表明同进程读取代价不可接受；或源码证明在 engine 原职责区提取会造成循环/不可维护耦合。若出现这些情况，回到本决策比较；不在实施时静默换方向。

独立设计复审和独立简化审阅当前未执行（缺少子代理创建工具）。本记录是主代理选型与用户产品采纳的分开登记，不是独立评审通过。
