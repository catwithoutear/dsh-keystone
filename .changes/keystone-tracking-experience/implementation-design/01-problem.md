---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Detailed design problem, goals, non-goals, and boundaries."
---
# Problem, Goals, and Boundaries

## Goal

用户目前需要跨概览、阶段、任务、成果和事件拼接一个 Story 的进展。[需求](../requirements.md#L15)要求降低追查成本，同时保留权限、当前证据与历史的区别。沿用[已采纳方案](../design.md#L25)，不重新选择布局、计数口径或读取入口。

| Story | 后续可交付结果 | 不拥有的职责 |
|---|---|---|
| S1 `story-24ca94ec-e701-49db-a179-e1ab896f447a` | Story 紧凑阅读、展开阶段/任务/成果、精确对象详情与返回位置 | 不计算有效验收或复制准入规则；不以任务 n/m 代表 Story 交付 |
| S2 `story-dd9e0370-016b-4352-afe5-30c7a104b36c` | 从同一 events 页产生业务说明与对象/证据引用，保持历史名与当前名分离 | 不改事件存储、不按当前名字补历史、不从事件猜当前验收 |
| S3 `story-48b31273-b390-4d41-b169-f7263e756ea8` | 独立 readiness 只读投影、可信权限、首阻塞和有效计数；既有阶段/任务提示共用 | 不做任意 data dry-run、不预约执行、不代做人工确认、不拥有 S1 布局 |

成功信号和 A-H 场景来自[需求](../requirements.md#L21)，后续检查见[验证矩阵](06-implementation-plan.md)。当前阶段只形成可审阅实施设计。

## Non-goals

不新增数据库表、schema 迁移、持久计数/权限缓存、ACL、评论库、模型解释、综合百分比、权重/ETA、自动推进、批处理调度、Timeline 双向同步或发布系统。不新建 Host Service/HTTP endpoint，不修改 DSH、支持版本或运行时依赖。不实施三 Story，不创建工程执行 Task/attempt、结构 depends_on，不 report/advance 或生成用户 commandId。

离线[原型](../evidence/story-overview/README.md)及其 64 项检查是交互参考，不可作为产品读取、有效计数、真实宿主或性能证明。原生委派已单独实现/合并安装的事实，也不证明本需求已实施。

## Boundary Conditions

1. 只读计算接收单一聚合和可信请求上下文；业务表及 revision 不变。既有 initialize/prepareProject/归档维护可能做文件系统或独立维护写，不能扩大承诺为整个 Host 请求零副作用。
2. 分母是 Story 未取消任务；分子逐任务运行 `noActiveAttempt` 后复用 `assertTaskAccepted`。旧 accepted、`trace.current`、Team completed、Workflow completed 均不足以计入当前有效分子。提交后的任务仍为 submitted，尚需真实 review。
3. `unknown/cancelling/dispatching/running` 均保留执行责任；Workflow 预约的 null child 不等于无执行。协调 pending 或 Team 错误是协作事实，不是验收证据；S3 只展示已保存事实，不自动收尾。
4. 可信 actorScope 是内部短时输入，不是新公共 actor 参数。相同 revision 也可能有不同 `managedCancel`；查询不能因缺受管事实假装已确定授权。
5. 公共前缀遇到 decision/checks/选择集合的缺失输入即停止。阻塞、缺输入、待 Host 检查与权限分别表达；不将 accepted/approved 分支施加于 changes_requested/deferred。
6. 必需业务引用损坏必须失败；正常旧版本/未通过 criterion 是业务阻塞；历史事件的可选失链采用 type/id 回退。三者不能混用。
7. 技术依赖为 S3→S1，S2 独立；当前只作设计关系说明。整体设计仍须独立复审和真实用户确认，不能从 Team 任务完成推断阶段已退出。

## Source Artifacts

| Source | Anchor | Decision or fact | Used by |
|---|---|---|---|
| [design](../design.md) | Reading Flow、Reuse Seam、Ownership | 已选行为、公共契约、三 Story 边界 | 全包 |
| [DR-001](../decisions/DR-001-readiness-read-seam.md) | Decision、Alternatives、Consequences | 独立 view、原职责区复用、重开条件 | 拓扑与分层 |
| [原深审复核](../reviews/design-deep-r01.md#L73) | D-01..03 | 公共前缀、managedCancel、引用错误保真 | 接口/错误/验证 |
| [原简化复核](../reviews/design-simplification-r01.md#L104) | SIM-01..04 | 字段派生、预算 owner、唯一事件生产者 | 接口/预算/S2 |
| [engine](../../../src/engine.js#L219) | assertTaskAccepted、validStoryCompletion、acceptRun、_settle_attempt | 当前验收、布尔捕获、取消授权与 submitted 语义 | S3 |
| [service](../../../src/service.js#L340) / [tools](../../../src/tools.js#L93) | handleAdmitted、response、modelText | 身份、外层元数据和有界输出现状 | 读取与传输 |
| [insight](../../../src/insight.js#L91) / [客户端](../../../client.src.js#L3784) | buildInsight.timeline、InsightTimeline、onNavigate | 现有标量事件与粗粒度导航，尚无本包接口 | S2/S1 |

源码采样为 `58fe351`、[package](../../../package.json#L3) 的 `0.7.6`。原设计与复审保留旧基线叙述和原始结论，不覆盖历史；当前新资料未独立复审。

## Rejected Alternatives

| Alternative | Why rejected | Tradeoff kept |
|---|---|---|
| insight.parts 新增 readiness | 改变默认全节与 actor 边界，已被 DR-001 拒绝 | 独立 view 多一处显式 schema，但兼容边界清楚 |
| 客户端状态计数/本地猜阻塞 | 不含输入、criterion、成果、Issue 完整检查 | 需要 S3 先形成共享事实 |
| execute/replay/克隆聚合模拟 | 牵涉事务、回执、Host 运行，且不等于真实写前提 | 只承诺公共前缀而非完整预演 |
| policy 框架/新导航服务 | 现有模块足以承载局部守卫与阅读上下文 | 保留少量显式 action/引用映射，不建第二业务真源 |
