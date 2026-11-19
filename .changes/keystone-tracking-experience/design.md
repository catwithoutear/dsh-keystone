---
artifact: design
status: draft
tags: [design]
description: "首批三项 Story 的交互、准入读取契约与归属依赖；待独立评审，不启动实施"
---
# Design

## Status

2026-11-19 用户明确采纳 Story 页内展开、对象详情返回的交互方向，以及“当前有效验收 n/m”的展示口径，并要求继续收敛 S3 源码方案和设计阶段合同，暂不启动实施。此确认不等于批准本文新增只读 API 或通过整个设计检查点。

本文是基于 HEAD b49c9ab6a5c7ef884d2e3497da6ab10430082997 的方案。下文标为“拟新增/拟提取”的接口均未实现。现有离线原型与 64 项浏览器检查见[原型证据](evidence/story-overview/README.md)；源码事实和本轮已执行检查见[research](research.md)，选型见[DR-001](decisions/DR-001-readiness-read-seam.md)，合同核对及独立复审缺口见[设计核对](reviews/solution-design-r01.md)。设计阶段继续 active，不申报实施就绪。

## Detailed Design Index

| 材料 | 职责 |
|---|---|
| [requirements](requirements.md) | 用户请求、首批范围与 A-H 验收 |
| [research](research.md) | 当前源码证据与既有基线验证 |
| [DR-001](decisions/DR-001-readiness-read-seam.md) | 方案比较、选择与重开条件 |
| [设计核对](reviews/solution-design-r01.md) | 模板合同逐 Story 检查及独立性缺口 |
| [plan](plan.md) | 冻结前工作与暂不实施边界 |

## Behavior Summary

用户围绕一项 Story 读到当前阶段、最近成果和待处理原因，展开看阶段与任务，进入对象详情后能回到原阅读位置。当前有效任务验收计数与 Story 生命周期、集成、工程交付分别显示。

下一步来源于服务端同一只读准入投影。它说明“当前业务条件是否满足”“当前调用者能否做”“还缺表单输入或宿主检查”，不会把停止请求当成已停止，也不会把 Agent 的等待事项显示成它能执行的人工确认。

一次读取反映某个工程 revision 和可信调用上下文。点击后的写动作仍使用既有服务、CAS、权限与内核守卫；只读结果不预约执行或保证稍后成功。

## Background And Scope

用户目前需要跨概览、阶段、任务和事件拼接进展。客户端还有局部前置判断，与引擎的报告有效性、依赖和验收规则不完全同源。首批交付 S1 总览、S2 事件阅读定位、S3 下一步/阻塞投影；具体成功信号与 A-H 验收见[requirements](requirements.md)。

不新增 ACL、数据库 schema、双向同步、自动推进、完整任意动作 dry-run、模型解释、权重/ETA 或发布系统。保留原有业务入口，不修改 DSH 源码、profile 和宿主兼容范围，零运行时依赖。本轮没有实现、实施 Task、提交或安装。

## Current Behavior

| 当前入口 | 核对到的职责及限制 |
|---|---|
| [service.handleAdmitted](../../src/service.js#L339) | 从可信 source/agent 形成 actor；解析工程与子任务绑定。query 分支目前调用不带 actor 的 engine.query。 |
| [service.capabilities](../../src/service.js#L210) | canDecide 是真实用户 UI 入口提示，独立于查询 actor.kind；不可作为 Agent 授权。 |
| [engine.query / buildInsight](../../src/engine.js#L421) | insight 聚合 summary/status/graph/coverage/timeline，不承载 actor 判断；parts 是构建后过滤，不会减少全部构建开销。 |
| [任务与阶段守卫](../../src/engine.js#L210) | assertTaskAccepted、assertTaskReady、assertStagePrerequisites、assertStageExit 已集中主要确定性准入。未形成可公开读取的动作评估。 |
| [runtime.dispatchAdmitted](../../src/runtime.js#L115) | 检查 spawn、真实工作区，再用 _reserve_attempt 预约；跨工程写目录互斥在事务中检查。 |
| [客户端局部提示](../../client.src.js#L1325) | stagePrerequisites、knownStageBlockers、nextStageInScope；projectCounts/ProjectOverview 主要按状态字段计数，没有完整有效验收计算。 |

## Proposed Design

### Reading Flow And Count

已采纳：Story 紧凑行三段阅读、页内展开阶段/任务/成果、复用对象详情；返回保留展开、来源焦点与必要滚动。无成果显示“尚无登记成果”，没有任务显示“尚无执行任务”，不显示 0%/100%。

计数由 S3 供给、S1 展示：分母为该 Story 未取消任务；分子必须是当前输入上有效的已验收任务。精确映射到现有规则：复用 noActiveAttempt 与 assertTaskAccepted 的只读判定，包含 accepted、非需重评、当前 submittedInputVersion、适用已提交成果、当前 criterion/revision 检查、适用 blocking Issue。历史 accepted 字段不会因此改写；过期、待核对或阻塞的任务不计入分子，并可定位原因。advisory Issue 不降低计数。若输入变化、成果被替代或新 blocking Issue 使计数下降，仍保留历史验收记录，不静默变成“未曾验收”。

该计数不增加引擎验收规则，也不用于决定 Story/交付完成；整体完成继续由原有阶段、Story、集成与交付判定负责。只有状态字段 accepted 的历史计数不得标成“当前有效”。

### S3 Reuse Seam

选用**拟新增独立 query view=readiness**，复用现有 /keystone 命令及 HTTP/Agent 工具入口，不另建 Host Service、HTTP endpoint 或存储。S3 不扩充 insight.parts，也不改变旧 insight 返回及默认全节行为；S2 的受控 additive timeline 字段另在其职责中明确。

复用分两层：

1. **确定性业务规则**留在 engine.js 的同一职责区域。现有纯读取守卫直接复用；动作方法中“校验后写入”的前半段拟提取成无副作用守卫，原写动作与读取共同调用，保持原检查顺序、错误码和 details。不要先复制一套规则再靠测试追赶，也不提前另建泛用策略框架或引入模块循环。
2. **调用者边界**由 service.js 形成可信上下文；拟提取当前 leader、child binding、user-only 与 run 限制中的纯判定供读写复用。内部 runtime 身份不暴露为公共选项。读入口不能调用真实 mutate、execute、replay、acceptRun、transact、Git 探测、reconcile 或 spawn。

每个候选动作只显示**按现有顺序遇到的首个阻塞**；返回 firstOnly=true，清除后刷新可能出现下一项。不承诺枚举所有阻塞，不为收集列表跳过短路条件或猜测后续守卫。没有表单 data 时，只评估不依赖缺失输入的公共前置；遇到首个依赖 decision、checks 或选择集合的分支即停止为 needs_input，附尚未检查的字段，不执行默认 accepted/approved 分支，不将该分支的阻塞施加于 changes_requested/deferred 等其他决定。原写端按用户实际输入检查剩余分支。附带的历史/状态事实与准入阻塞分开。

### Guard And Action Coverage

下表是首批投影的明确范围；未列出的编辑类动作仍通过原表单和写端校验，不伪装成完整预检。

| 候选或指标 | 共享的源码依据 | 读取承诺与剩余条件 |
|---|---|---|
| 当前有效任务验收 / Story 依赖 | [assertTaskAccepted / validStoryCompletion](../../src/engine.js#L210)、[currentTaskInput](../../src/engine.js#L74) | 只读运行同一验收有效性判定；不拿 trace.current 等同验收通过，不绕过被依赖 Story 的验证与集成。 |
| start_stage / reopen_stage | [start_stage](../../src/engine.js#L870)、[reopen_stage](../../src/engine.js#L881) | 拟提取写入前置，包括工作区绑定记录和活动执行；重开传播与 iteration 递增不执行。 |
| dispatch | [assertTaskReady](../../src/engine.js#L277)、[预约校验](../../src/engine.js#L1255)、[runtime](../../src/runtime.js#L115) | 业务与可信 actor 可检查，已知 spawn 不可用可拒绝；Git、真实目录、跨工程互斥和原生调用标为待宿主检查，不能宣称已可执行。 |
| acknowledge_task | [acknowledge_task](../../src/engine.js#L858) | 只检查适用重评与活动执行，原因文字需要输入；不把旧结果自动重新接受。 |
| submit_task / review_task | [submit_task](../../src/engine.js#L1002)、[review_task](../../src/engine.js#L1049) | 显示当前状态、输入和成果前置；必须选择成果/attempt 或录入真实 review checks/decision；不能制造“检查全通过”表单。 |
| report_stage | [report_stage](../../src/engine.js#L1094) | 根据当前成果与验证提示缺口；没有提交者选择的 artifactIds/verificationIds 和汇报正文，只能是 needs_input，不等同有效阶段汇报。 |
| advance_stage | [assertStageExit / advance_stage](../../src/engine.js#L1111) | 同一 freshReport、任务、必需成果、合同检查及全量当前验证覆盖；无报告返回 STALE_REPORT。用户策略只读预示会等待确认，不创建 checkpoint。 |
| checkpoint_decide | [checkpoint_decide](../../src/engine.js#L1167)、[authorize](../../src/engine.js#L538) | 只对已有 current pending/deferred checkpoint 给真实用户入口，绑定精确 reportId/reportVersion/content/evidence；Agent.allowed=false，不生成 commandId。批准后仍复查退出规则。 |
| queue_integration / record_integration | [集成内核](../../src/engine.js#L1351)、[Host 真实核对](../../src/service.js#L311) | 现有任务/Story 与队列事实可检查；来源提交/目标分支、验证集合需输入，Git 冻结基线和祖先关系待写时核对，不在读路径标记 stale。 |
| complete_story / deliver_requirement | [完成和交付](../../src/engine.js#L1393)、[assertDeliveryBaseline](../../src/git.js#L133) | 复用本地结果/依赖/criterion/集成与全局成果约束；summary/成果/验证集合需输入，代码交付仍待 Git 核对。 |
| cancel / reconcile 作为补救 | [acceptRun](../../src/engine.js#L570)、[service run](../../src/service.js#L425) | unknown/cancelling 保留责任；cancel 仅请求停止。复用 leader/parent/真实用户边界，外部观察待显式操作，不因查询自动核对或重派。 |

通用 envelope 校验、archived/cancelled/delivered 限制及每个动作自己的 requireActive 要按原调用位置共享。不得为了 UI 整齐新增“所有动作都要求 active”的规则；当前并非每个写动作都有此条件。

### Proposed Query Contract

以下是**设计提案**，当前工具 schema 不接受 readiness 或 stageId；只有未来批准并实施后才会可用。

| 面 | 拟定契约 |
|---|---|
| 输入 | view='readiness'，必填 requirementId；可选 storyId、stageId 或 taskId，stageId/taskId 互斥，storyId 与细项同传须匹配责任范围。offset 默认 0，limit 默认 50、范围 1..100。拒绝 actor、commandId、任意 data 和 action 预演参数。 |
| 责任范围 | 无细项时是 requirement + 全部 Story 摘要行 + shared stage 行；storyId 时返回该 Story 行及其 stage/task 行；stageId 时该阶段与所属 task；taskId 时精确任务行。未知 ID 返回 NOT_FOUND，范围冲突 INVALID_INPUT，子会话请求其他 requirement FORBIDDEN。 |
| 信封 | 仍用 ok/result/requirementId/revision；result 含 view='readiness'（与 insight 形状区分）、schemaVersion=1、requirementId、requirementRevision、generatedAt、audience、items 及 total/offset/limit/hasMore/nextOffset。result 中所有业务字段来自同一聚合快照，generatedAt 仅采样时间。 |
| audience | 可信 source kind/sessionId、isLeader、boundTaskId（无则 null）；不接受调用者覆盖。UI 与 Agent 对比须在相同 kind/session/binding、运行时可用性和相关 attempt 受管事实下，排除 generatedAt 后比较。 |
| item | targetType/targetId/storyId、title、生命周期与版本、facts、actions。Story facts 含 acceptedCurrent/totalNonCancelled；非当前原因可进入任务详情，不将整份聚合塞进 facts。 |
| action | type='mutate'/'run'、现有 action 名、目标引用、business（blocked/needs_input/needs_host_check/eligible）、actorAllowed、userCommandAvailable、firstOnly、businessReason/authorityReason（各自可为 null）、requiredFields、hostChecks、只含已知 ID 的 seed。无自动执行授权。 |
| reason | 既有 code + 新增稳定 reasonKey（按守卫分支区分同码原因）、必要参数和 refs； refs 只含 type/id/title 与原始 ID。reasonKey 与本地化表保持中英一致；原错误 message 可二级追查，不作为客户端 if 判断依据。 |
| 补救 | reason 附已有对象/表单的导航目标；若指向另一动作，其 allowed 必须独立评估，不能因是补救而越权。未知原因保留原 code/对象并提供详情，不从宽放行。 |

business 只描述业务检查覆盖度；actorAllowed 单独表明当前 actor 的权限。例：真实用户 checkpoint 可能业务条件满足且 userCommandAvailable=true，而 Agent 的 actorAllowed=false。UI 需要走原有真实 command 通道；HTTP 与 Agent 同为 source='agent'，不授予用户权力。

对于需要提交的人工文字、成果选择与 review checks，不填默认成功值。requiredFields 从 getContract(action).schema.required 扣除本次可信 seed 已满足字段派生；不维护第二份字段/表单注册表，嵌套 checks 和条件校验仍由原合同/守卫拥有。run 动作采用现有 run schema 的同一派生规则。优先级为已覆盖公共前置中的业务阻塞 → 到达未知输入边界 needs_input → 待宿主检查 → 已检查业务条件通过；绝不越过未知输入边界执行分支守卫。actorAllowed=false 始终不可由当前调用者执行。eligible 仅出现在完全覆盖的无额外输入业务前置，仍不是 CAS 保证。

### Snapshot, Read-only And Pagination

service 拟在 entryFor 和子任务范围核对后，一次取当前 requirement，形成 actor/binding/运行时可用性及本页相关 attempt 的 managedCancel（runtime.records.has(attemptId)）只读快照，传入内部评估。受管事实由 runtime 内部只读方法提供，不公开 handle，不接收查询者覆盖；actorAllowed 的 cancel 判定必须复用 managedCancel、原 parent 或真实 user 的现有分支，不能只看 leader/spawn。相关运行时事实连同读取 revision/audience 构成本次观察身份；同 revision 不保证该事实不变。客户端结果只在这次观察内成立，运行时通知或新请求须刷新，不跨请求缓存确定权限；事实不可取得时 actorAllowed 保守为 false，authorityReason 表明权限尚未核对，不伪装为已确定拒绝。整个业务计算同步完成、使用当前请求独享的 validationPass 缓存，不在结果计算中 await。输出不复用 response 二次读取的 capabilities 来改变该快照内结论；旧 envelope capability 保持兼容，新的结果绑定自身 revision/audience。

无持久缓存、无结果回写、不增加 requests/history/events/revision，也不将 userCommandAvailable 存回工程。已有 initialize 会打开/迁移库并启动 archive 维护，entryFor 可能 prepareProject 创建目录；这不是新投影的业务写入，也不能声称整次 Host 请求零文件系统副作用。只读验收应在已初始化服务、无并发业务写、cleanup 关闭的隔离环境测业务表不变；另测已有维护并发可产生独立 runtime 事件，不错误归因给查询。

对象行顺序固定：类型顺序 requirement/story/stage/task，同类型按稳定 ID 排序。分页仅输出完整行，total 是当前作用域对象数。共享阶段不复制到每个 Story，而通过原始 stage 引用定位。前后页 revision 不同则丢弃拼接重新加载；页内分页不会截断同一行的动作事实。

返回限制沿用有界工具思想：每个理由只返回首项，title/展示文字限 256/512 UTF-8 bytes，长 refs 最多 20 并带 total/truncated 与精确查询入口。事实状态、code、reasonKey、目标 ID 和分页元数据不得被截断。由 service 的一个只读有界响应构造点统一决定完整行数和 nextOffset：按最终 HTTP envelope 与 Agent 实际 modelText 序列化（含外层 storage/archive/project/capabilities、note/bounded 和缩进）各自计 UTF-8 bytes，取满足二者的同一行集，最多 128 KiB。超限减少整行并以实际行数推进 nextOffset；外层或单行仍超限则 INPUT_TOO_LARGE，不删除阻塞后显示 eligible。复用现有 clipBytes，不搬用 insight 的 graph/coverage 降级链。Agent modelText 按 view/形状识别后只序列化同一结果，不进行第二次行/动作裁剪或改分页；不能误套现有 schemaVersion=1 的 insight 分支。

分页不保证只做 O(limit) 计算：Story 有效分子仍依赖完整任务/依赖闭包，使用请求内索引和现有验证 memo 避免反复求值。16 MiB 聚合上界不是延时证明；最大规模与深依赖压测留实施验证，不增加未经测量的性能承诺。

### Failure And Recovery

| 情况 | 展示与处理 |
|---|---|
| 未绑定工作区 | WORKSPACE_MISMATCH + Story/stage/task 引用；打开已有 bind_workspace 表单。文档/只读执行按原分支处理，不无差别要求 Git。 |
| 依赖、输入或证据失效 | 原 DEPENDENCY_UNMET / STALE_EVIDENCE / CHECK_FAILED / STAGE_BLOCKED，附目标和 remedy；旧验收保留，修复输入后重新查询。 |
| 当前汇报缺失/过时 | STALE_REPORT 及版本差异，定位阶段与当前 report；录入/重报后再读，不用旧报告替代。 |
| unknown/cancelling | WORKSPACE_BUSY 或既有 run 限制，列精确 attempt 入口；状态核对仍是显式 run 操作。 |
| 不是主会话 / 人工确认 | NOT_LEADER / FORBIDDEN / USER_ONLY；Agent 不出现可代办批准。用户入口仍要求可信 invocation.commandId。 |
| 宿主事实未核对 | needs_host_check + hostChecks；不捏造 BASELINE_CHANGED 或假装 Git 已通过。实际写动作可能拒绝 WORKSPACE_MISMATCH / BASELINE_CHANGED / NOT_INTEGRATED / PROVIDER_UNAVAILABLE。 |
| 读后状态变化 | 点击保留读取 revision，写端仍按实际 request 与 expectedRevision 拒绝 STALE_REVISION；身份与 Git 也会重查。刷新建议，不能静默更换 requestId 重发未知写入。 |
| 结构损坏/未知异常 | 非预期 KeystoneError、损坏内部引用、非业务异常返回失败信封，保留诊断。现有 currentTaskInput/validStoryCompletion 的布尔封装会将部分 KeystoneError 变 false，因此实施设计须在遍历前核验所需引用闭包、由同源诊断保持内部 NOT_FOUND 等错误身份；正常过期输入/criterion/未完成依赖才是业务 blocked。保留既有布尔写端兼容，不只依赖外层 catch，不 catch-all 变“无阻塞”。只读查询可显式重试，不产生重复业务意图。 |

## Ownership And Dependencies

职责指的是 Story 可交付边界，不是代理会话。正式实施 Task 与工作区绑定另待授权。

| Story | 接口输入/输出 | 归属区域与测试责任 | 依赖与不拥有的职责 |
|---|---|---|---|
| **S1** story-24ca94ec-e701-49db-a179-e1ab896f447a | 输入现有 requirement/对象、S3 readiness Story 摘要与展开页；输出总览、展开/详情导航及焦点/滚动状态 | client.src.js 的 ProjectOverview、既有对象详情/导航；中英 locale；client-data 与真实浏览器场景 A-E/G/H。共享客户端消费函数由 S3 定义，S1 只调用。 | 消费 S3 契约，因此最终交付前需 S3 完成；不自己计算准入/有效验收，不依赖 S2 实施后才可展示最近 artifact。 |
| **S2** story-dd9e0370-016b-4352-afe5-30c7a104b36c | 输入 events 当前页和可选当前引用解析；输出 insight.timeline 的新增受控说明字段与对象/证据 refs，保留原 seq/type/revision/actor | src/insight.js、src/tools.js 的 timeline 投影、client.src.js 的 InsightTimeline/导航及 locale；events/core/client-data、改名/取消/旧证据/未知类型/跨页场景 F | 无结构前置 Story；复用现有对象详情，不创建第二套导航。只读历史叙述与 S3 当前适用性通过对象引用组合，不相互循环调用。 |
| **S3** story-48b31273-b390-4d41-b169-f7263e756ea8 | 输入可信 actor/binding/运行时能力和单一 r 快照；输出上述 readiness、有效验收计数及稳定原因/refs | engine.js 守卫复用；service.js 调用者边界；contracts.js/tools.js schema 与有界投影；客户端请求缓存和既有阶段/任务提示消费；locale；core/contracts/service/runtime/client-data 一致性与只读测试 | 无 S1/S2 前置；不修改事件存储或 S1 布局。对既有阶段/任务视图的准入提示替换由 S3 负责，避免只改新总览却留下旧规则漂移。 |

S2 历史说明以 event.payload.after/before 的当时标题/summary/对象 ID 为依据；未知/legacy/缺字段用原始 type/id 回退。唯一历史摘要生产点由 src/insight.js 的纯投影从同一 events 页提取有界标量，再供 UI 与工具共同消费；不能让客户端另取全事件、工具另写历史格式化。采用 S2 对 insight.timeline 的 additive 字段扩展，明确作为本变更“旧 insight 形状不变”的有限例外：已有字段、默认各节、seq/分页与旧消费行为不变；S3 不借此改变 insight.parts。当前导航目标名称明确标为当前，不补写到过去，并由 S2 补齐现有 onNavigate 尚缺的精确对象定位映射。event payload 全量 before/after 不进入新工具输出，不修改 events schema 或回填历史。S1 最近成果也采用当前适用事实与历史入口分离。

技术准备顺序为 **S3 → S1，S2 可独立**；产品优先级仍先改善 Story 阅读。旧计划中的 S1→S2→S3 是待精化安排，本方案避免 S1 先造临时计数与规则。此依赖当前只在设计决策/contract_with 中登记；不在本轮 add_dependency，因为该动作会使 planned Story 版本递增并标记需重评，正式任务与结构依赖在实施计划准备时统一登记。无循环、无隐藏的“共享框架 Story”。

## Compatibility, Rollout And Rollback

新 view 是 additive，但必须同步 contracts.js 的枚举、输入校验、tools.js 的参数及 modelText 分支；旧调用方省略新 view 的行为不变，不更改已有 action schema 或验收状态机。不做存储迁移，不修改 template 合同。运行时注入仍是现有公开服务，DSH 支持区间不变。

客户端对旧 Host 的 UNKNOWN_ACTION/INVALID_INPUT 或新 view 不可用明确显示“下一步暂不可用”，保留原操作入口与服务端实际校验；不能退回本地猜测并显示可执行。读取失败/过时只影响建议区，保留上次结果并标旧；不阻塞查看已存成果。host/client 原子随同插件版本交付，发布版本、安装和兼容实测待后续。

回退只读投影及消费改动后沿用既有业务入口，不迁移或删除工程事实；守卫提取的回退必须恢复原写行为与错误顺序。保留通用布局工具对原型证据附件的既有警告，不放宽全局 schema 作为此功能的一部分。

## Ambiguities And Readiness

| 项 | 状态及后续处理 |
|---|---|
| 原型交互与计数口径 | 用户已采纳；不重开该选择。 |
| S3 读取形状与复用位置 | 本文已选定并给出源码依据，仍是待批准的新公共契约，不是现有 API。 |
| 独立深度设计复审 + 简化审阅 | 2026-11-19 已按用户授权用 workflow.agent() 启动两个独立任务，agent-1 深审 NOT_READY（D-01/D-02），agent-2 简化 READY_WITH_NOTES（SIM-01..04）；原文/快照另存 reviews。本版据此修订共同输入边界、managedCancel、字段派生、字节 owner、历史摘要及错误保真约束；原提出者已针对具名修订追加独立复核：agent-1 READY_WITH_NOTES，D-01/D-02/D-03 reviewer_resolved 仅设计层；agent-2 对 SIM-01..04 局部 READY。原始 NOT_READY 保留；实现验证与用户设计确认仍待后续，Team 任务完成不代表工程设计批准。 |
| 详细实施设计 | 本方案触及跨模块准入/actor/客户端契约；独立方案评审通过后需要实施设计包，再准备正式任务。用户本轮明确暂不实施。 |
| 真实 A-H 与性能/兼容行为 | 尚未实现，全部留实施验证；原型 64 项不能作为这些验收通过。 |

## Validation Intent

| 目标或风险 | 后续证据与成功条件 | 本轮已证明的范围 |
|---|---|---|
| 同源守卫 | 仅对不依赖缺失 form data 的公共前缀比较读取首阻塞与实际写拒绝；在 decision/checks/选择边界返回 needs_input。submitted + blocking Issue 下读取不得阻止合法 changes_requested；accepted 仍由原分支拒绝。checkpoint 的 approved/deferred/changes_requested 分别验证。正常过期依赖为 blocked，缺 stage 等损坏引用为失败信封 | 两位独立源码审阅及本版设计修订，未实现新 view，不能运行新对照测试。 |
| 同 actor 同 revision 一致 | 同 actor/revision/binding/运行时受管事实的 HTTP 与 tool 结果一致；已移交工程中同一新 leader/活动 attempt 分别在 record 有/无时与实际 cancel 接受路径对照；原 parent、真实用户、child 与不可取得的受管事实均测。user 命令 query 差异仅来自明确权限，读取不触发停止 | 已执行既有基线 8 项通过；D-02 为独立源码审阅发现，不证明新 API。 |
| 查询只读 | 隔离已初始化服务里连续查询，聚合 JSON/revision/requests/history/events 完全相同，无 transact/运行/Git 调用；读维护并发单独核对来源 | 既有 core insight 无状态变化测试通过；新 readiness 尚未执行。 |
| 有效计数 | worked cases：零任务、取消移出分母、submitted 不计、accepted 当前计入；旧输入/criteria revision/成果 superseded/unknown/适用 blocking Issue 不计；advisory 不影响 | 原型模拟与源码规则核对，尚非产品计算。 |
| 合同退出 | 缺 design 成果、检查 not_run/N/A、旧 content/evidence、report 漏验证分别拒绝；完整当前版本方可进入真实用户 checkpoint | 本轮仅核对模板合同与设计逐 Story 映射，不调用 advance 或人工确认。 |
| 边界与性能 | 大聚合/长中文/深依赖/分页混 revision/单行超限，无丢失阻塞、无伪造 eligible、返回≤128KiB，记录时间与内存 | 仅设计预算，无性能测量或 SLA。 |
| S1/S2 产品体验 | A-H，亮暗/窄屏/键盘/reduced-motion、事件历史与当前名字分离、失效引用回退，原有入口回归 | 离线原型有 64 项；新客户端与真实宿主尚未实现或验证。 |

## Design Exit Conditions

默认模板 v2 的 design 合同要求 kind=design，且“Design names interfaces, ownership and dependencies for every planned Story”在当前阶段 contentVersion 上通过。本文给出三项映射后可以单独核对该条，不能将其当作独立评审或整体设计验收。

正式冻结还须独立设计复审和简化审阅、处置阻塞、必要实施设计包，并通过真实用户设计确认。当前无实施 Task，无执行/集成/交付事实；不 advance 设计阶段，也不请求用户重复确认已采纳的原型方向。
