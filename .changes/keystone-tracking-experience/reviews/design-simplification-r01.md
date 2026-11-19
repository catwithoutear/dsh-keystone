---
artifact: review-round
status: draft
tags: [review]
description: "workflow agent-2 独立设计简化审阅原始结论与源码回执"
---
# design-simplification Review Round 1

## Decision

`READY_WITH_NOTES`

## Provenance

- Workflow: `workflow-335e789493394096`
- Role: 设计简化审阅者；独立、只读、opportunities 模式
- Review task: `task-2`；owner=`agent-2`；已完成，revision=`3`。
- Archive task: `task-5`；Timeline tree=`tree-822f14750428c705`；tasks=`review-record`。
- 下列 Report、Findings、Coverage 保留本代理已返回的原始内容；归档不代表重审或改变设计结论。
- 原始 source-read 回执的无源码文本 metadata 见 [design-simplification-r01-receipts.json](materials/design-simplification-r01-receipts.json)。

## Report

独立结论为 READY_WITH_NOTES：本次简化审阅没有发现需要重开已采纳产品方向的阻断，四项意见应带入当前设计收敛。本结论不代表用户批准、设计冻结或启动实施；设计保持 active。固定页内展开、详情返回和“当前有效已验收任务/未取消任务”口径，没有把本轮尚无实现当作缺陷。

使用 multi-lens-design-review 完整原则基线，以及 simplify、minimal-implementation 的顺序比较法。作用域为四份规划材料及验证其可复用能力所需的源码；禁止编辑，未调用 Keystone 写入或运行工具。Team task-2 成功以 agent-2 领取并完成，没有领取拒绝或负责人伪造。主代理负责保存报告。

需求入口具备真实动机和可观察成功信号：[需求:11](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/requirements.md#L11)、17到26描述跨视图追查成本、同 actor/revision 一致性及事件定位。[DR-001:25](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/decisions/DR-001-readiness-read-seam.md#L25)到32已有 insight 扩展、独立 view、客户端判断、dry-run、policy 框架及实施顺序比较，40到42记录假设和重开条件。比较支持当前选型，不需再请求用户选择已采纳的交互或计数。

以下必要性比较均保持权限、事实、错误、生命周期和资源边界不变。keep 只表示当前证据支持保留，不声称绝无其他安全写法。

1. Story 阅读和详情返回：essential / keep。目的为在 Story 上连续读当前阶段、成果、待办，返回保留阅读位置。[设计:54](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L54)已冻结行为。现有[open:3976](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/client.src.js#L3976)到4006可复用表单快照和焦点恢复，[onNavigate:4079](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/client.src.js#L4079)仅保存 tab/scope。更简单候选是复用这些入口，加最小阅读上下文和对象引用；完全删掉返回状态会失去已采纳行为。保留局部状态，不需要新路由框架或后端导航存储。验证展开、详情返回、对象消失后的焦点回退及键盘路径。

2. 当前有效 n/m：essential / keep。目的为投影当前有效性并保留历史 accepted。[设计:56](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L56)对应[noActiveAttempt:50](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L50)、[currentTaskInput:74](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L74)和[assertTaskAccepted:210](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L210)。最简单候选是复用[projectCounts:1288](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/client.src.js#L1288)、[ProjectOverview:3277](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/client.src.js#L3277)的状态计数或 trace.current；前者缺输入、成果、criterion、Issue 检查，后者在[trace:486](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L486)仅表示验证记录当前性。候选不满足冻结语义，必须保留同源有效性判断；无需新持久状态。取消移出分母、advisory 不降分子、历史不回写都应验证。

3. 独立 readiness view：essential / keep。目的为 UI/Agent 共用 actor 相关事实并保留旧 insight 默认行为。现有[query:421](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L421)和[buildInsight:12](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/insight.js#L12)可复用链路与投影模式，但不是 actor 准入接口。构造较小候选 query({view:'insight',parts:['readiness']})，会涉及现有枚举、构建后过滤和默认全节；另建 Host Service/HTTP 路由则重复 service。采用既有 query 入口、一次聚合及可信 actor/binding/nativeAvailable 的局部评估即可。保留独立边界，不扩成任意动作 dry-run。

4. 同源守卫提取：essential / keep。目的为一处维护业务知识并保留短路顺序、code/details。[设计:66](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L66)选择在原职责区提取符合当前复杂度。已有 assertTaskReady/assertStagePrerequisites/assertStageExit；可提取前置见[start_stage:871](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L871)到875、[reopen_stage:882](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L882)到885。复制客户端条件会制造第二套知识；execute/replay/克隆聚合也不等价：[transact:423](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/store.js#L423)仍进入事务并处理授权/CAS/回执。保留纯前置复用，不需要泛用 policy 类、插件层或全面拆模块；内部异常不能吞成无阻塞。

5. 动作范围：essential / keep，输入边界按 SIM-02 澄清。已检查 acknowledge、start/reopen、submit/review、report/advance/checkpoint、dispatch、集成、完成/交付及 cancel/reconcile。现有 PUBLIC_ACTIONS/USER_ACTIONS 能复用动作身份，不能自动证明每个公共动作都已评估。缩成单一“下一条”会丢失对象表单/补救消费者；扩成全部动作则超过确认范围。保留显式首批集合及其他动作的原表单路径；输入相关检查停在共同前缀，避免隐含变体矩阵。

6. business/actor/user command/Host 维度：essential / keep，冗余派生状态不新增。目的分别是业务覆盖度、当前 actor 权限、真实用户入口及待 Host 核对。[capabilities:216](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/service.js#L216)到224证明 canDecide 与 canMutate 不等价；[authorize:550](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L550)要求真实 user+commandId，child 另受任务绑定限制。合并一个 allowed/ready boolean 会丢失区别，保留理由成立。不必增加 persistedReady/overallAllowed 等状态。firstOnly=true 可在结果契约集中说明；reasonKey 由共享守卫分支提供，不能按 message 猜测。

7. 对象层级和作用域：essential / keep。扁平 item+原始引用已比复制嵌套树小，覆盖 requirement/Story/shared stage/stage/task。现有[context:515](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L515)到532可复用定位思想，但其边界文本和邻接 Story 不能替代有界动作页；[service:388](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/service.js#L388)到390的 child 工程范围必须保留。整份 context 塞进 facts 会扩大契约；每个 Story 复制共享阶段会重复状态。保留精确 ID、冲突检查、共享引用，展示层组成既定阅读结构。

8. requiredFields：optional 表达 / simplify，详见 SIM-01。已有 getContract.schema.required 和 schema 表单足以承担字段知识；最终调用形态是读取原合同并扣除可信 seed 已满足的字段。不能删掉真实输入要求，也不能为短提示新增第二套 schema。

9. 分页和字节预算：essential 防护 / simplify owner，详见 SIM-03。[设计:116](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L116)到120的稳定顺序、整行截取、实际 nextOffset、单行失败都是必要约束。现有 relations/events 分页可复用页形状和数组切片，现 modelText 可复用 UTF-8 处理；但 insight 的删 graph/coverage 策略不能删 readiness 的动作事实。直接返回全聚合或截断 action 会破坏预算/事实，保留防护。集中一次有界构造，按最终输出计量，验证长中文、外层元数据、单行超限和混 revision。

10. 快照和缓存：essential / keep。一次聚合、同步评估、请求级 validationPass 使规则结果有明确所有者；[validationPass:73](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L73)已有 tasks Set/stories Map，适合复用。跨请求缓存会增加失效状态；每个子判定重新读库会破坏同快照假设。现有[请求生命周期:1948](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/client.src.js#L1948)到2073、[insight effect:4045](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/client.src.js#L4045)到4060提供 abort/sequence 先例。保留请求内 memo 和过期结果丢弃，不增加跨会话持久缓存；换 session/工程/范围/revision 时应清除过期页。已有初始化/维护副作用按设计明确，不误称整个 Host 请求零文件系统副作用。

11. Host/Git 与执行补救：essential / keep。目的为查询不预约、不观察并释放执行责任。现有[runtime.available:67](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L67)只证明 provider 存在；[dispatchAdmitted:119](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L119)后还查目录/工作区并预约；[预约:1266](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L1266)到1278核对跨工程写目录；[Git:112](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/git.js#L112)到155核对冻结目标和祖先。provider 存在即 eligible 不等价，在查询里调用异步探测又扩大副作用。cancel 也不能简化成 stopped，[runtime:287](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L287)到300明确 settle 拥有终态。保留 needs_host_check、unknown/cancelling 和显式补救，不引入自动 reconcile/retry。

12. 事件历史：essential 功能 / simplify 接缝，详见 SIM-04。现事件已保存历史实体，seq/page 已有，不需新 schema/回填。最小新增量是一个纯标量摘要投影、未知/legacy 回退及当前导航引用。UI/工具各写一套历史解释会分裂知识 owner；现 insight 又缺历史标题，不能把“已有查询”当成“已有全部所需结果”。先明确唯一生产与消费路线。

13. Story 共享职责与顺序：essential / keep。[设计:141](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L141)到147把 S3 负责计数/守卫/旧提示消费、S1 负责布局、S2 负责事件，并采用 S3→S1、S2 独立。候选 S1 先实现临时计数会产生可丢弃规则；新增共享框架 Story 则增加交付依赖。保留现顺序和职责；实现前统一登记结构依赖符合当前不实施边界，没有必要现在改变业务版本。

14. 兼容与验证：essential / keep。[设计:151](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L151)要求同步 contracts/tools/modelText，不改数据库、模板和既有状态机；这已是最小兼容路径。现有[权限测试:102](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/service.test.js#L102)、[预算测试:324](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/service.test.js#L324)、[只读测试:548](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/core.test.js#L548)、[依赖缓存测试:1213](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/core.test.js#L1213)提供后续接缝，本次仅阅读。8项既有测试通过是任务提供的基线，64项离线原型只支持原型层；都不证明新 API、真实页面、最大规模性能或提取后行为。设计列出的新对照/只读/计数/预算测试应留在实施验证中，不能因追求简短删掉。

剩余工作交主代理处置 SIM-01..SIM-04，再准备必要实施设计和分片。未建议新依赖、新持久模型、ACL、自动推进或综合完成百分比。Team 完成、源码身份检查与本次 READY_WITH_NOTES 均不改变设计 active 状态。

## Findings

### SIM-02

- severity: 中；非阻断的评估范围澄清建议，实施分片前应收敛
- title: 缺少 decision 的动作只评估公共前缀，避免隐式分支预演

设计原句在[设计:81](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L81)：submit/review“显示当前状态、输入和成果前置”；[设计:108](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L108)规定“已知业务阻塞 → 缺输入 → 待宿主检查”。现有[review_task:1051](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L1051)到1053是共同前置，1055到1063依赖 checks，1064到1070的成果、全项通过及 Issue 检查仅属于 accepted 分支；[checkpoint_decide:1175](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L1175)也仅在 approved 时执行 assertStageExit。影响：无 data 的读取若提前执行成功分支检查，可能将 accepted 专属拒绝显示成 changes_requested 的业务阻塞。这里指出需要写清的评估范围，不认定尚未实现的代码已经出错。

最小修订：明确缺少 decision/checks 等输入时，只运行不依赖该输入的共同前缀，然后返回 needs_input；条件分支检查留给原表单和真实写端。不增加 decision 查询参数、默认 accepted/approved、变体动作注册表或克隆聚合预演。验证建议：同一 current submitted 任务分别提交 accepted 和 changes_requested 对照；读取不得将 accepted 专属拒绝投射给另一分支。checkpoint 的 approved/deferred/changes_requested 同样检查公共前缀与专属检查边界。

### SIM-01

- severity: 低；非阻断的共享职责简化建议
- title: requiredFields 应从现有动作合同派生

设计原句在[设计:102](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L102)：action 返回“requiredFields、hostChecks、只含已知 ID 的 seed”，尚未说明 requiredFields 的权威来源。现有[getContract:144](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/contracts.js#L144)返回动作 schema 的克隆；[动作合同:68](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/contracts.js#L68)到112已声明相关字段；[表单:2596](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/client.src.js#L2596)和[表单:2622](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/client.src.js#L2622)使用同一 contract.schema 做必填检查和表单生成。影响：若 readiness 再手写清单，合同变化就要维护多处，下一步提示可能指向不完整表单。这是设计缺少派生约束的机会，不是证明其已打算复制 schema。

最小修订：注明 requiredFields 是既有 getContract(action).schema.required 扣除本次可信 seed 已满足字段后的摘要；嵌套 checks、真实 evidence 和条件业务校验仍由原合同/守卫负责。保留给 Agent 的简短提示，不新增字段注册表或表单框架。验证建议：逐动作核对提示字段属于原合同；合同新增必填项后提示随之变化；seed 不得制造 review result、检查通过值或人工确认。

### SIM-03

- severity: 低；非阻断的预算责任简化建议
- title: 指定一次有界构造的 owner，并按最终输出计算 128 KiB

设计原句在[设计:118](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L118)：“序列化最多 128 KiB，超限优先减少整行并以实际返回行数推进 nextOffset”，同时要求 modelText 单独处理。现有[service.response:194](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/service.js#L194)到207会在结果外附加 storage、archivePolicy、project、capabilities；[modelText:139](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/tools.js#L139)按带外层字段、note、bounded 和缩进的最终 JSON 计字节；[测试:341](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/service.test.js#L341)到350也检查最终 render 字节。影响：若 engine 先裁一次、tool 再独立裁一次，HTTP/Agent 可能得到不同动作行或分页；仅测紧凑 result 不能保证最终文本预算。

最小修订：指定一个小型只读有界结果构造 owner，预算按最终交付的 envelope/序列化格式计算，nextOffset 只由实际返回整行数决定；tool 分支负责形状识别和序列化，不第二次删动作或改分页。可复用 clipBytes 的 UTF-8 处理，不搬用 insight 的多轮 graph/coverage 降级策略。验证建议：同时测 HTTP JSON 与 Agent render 的最终字节、长中文及长外层元数据；两者返回目标行和 nextOffset 保持约定一致；单行超限失败，不能变为 eligible。

### SIM-04

- severity: 低；非阻断的数据接缝与单一知识 owner 建议
- title: S2 明确一个有界历史摘要生产者

设计原句在[设计:145](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L145)：“历史说明以 event.payload.after/before 的当时标题/summary/对象 ID 为依据”；[设计:62](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L62)又承诺旧 insight 返回形状不变。现有[eventPayload:51](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/events.js#L51)到58保存历史事实，[store.events:403](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/store.js#L403)到414提供 seq 分页；但[buildInsight:91](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/insight.js#L91)到96仅输出 action/entityId/reason 等标量，[InsightTimeline:3787](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/client.src.js#L3787)消费的正是这份结果，[工具投影:180](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/tools.js#L180)到193也排除了 before/after。影响：接缝不明容易造成 UI 另取原事件、工具另写摘要，或为了历史标题破坏已声明的旧 insight 边界。现 insight 字段不足以原样产生承诺的历史标题。

最小修订：在 S2 职责中指定唯一纯历史摘要生产点和消费路线。优先比较复用既有 events 页输出有界标量摘要；若选择扩展 timeline，明确这是 S2 的 additive 契约例外并同步消费者。不要新建事件存储、以 history 替代 events 或把全量 before/after 送入模型。验证建议：对象随后改名、失效、legacy 缺字段时，UI/Agent 使用同一事件历史；当前导航名独立标为当前；未知类型回退原 type/id，seq 和分页不变。

## Coverage

全部4份指定规划材料已读；全部10份指定生产源码均有关键范围 source-read：engine/service/insight/runtime/contracts/tools/git/store/events，以及 client.src.js；读取 core/service 相关测试。固定 root 与 cwd=/home/scutech-yyh/WORKSPACE/harness/dsh-keystone；HEAD=b49c9ab6a5c7ef884d2e3497da6ab10430082997。edit_authorized=false，requested_mode=opportunities。目标设计在未跟踪变更目录中，未将空 git diff 当作无目标；另一未跟踪变更目录排除。已筛查完整 CQ-01..CQ-12、AQ-01..AQ-11，重点核对职责、契约、依赖、所有权、状态、并发、失败、简洁性、复用、可测性、权限、数据一致性、预算和兼容。9个设计维度家族全部筛查：design_quality、over_engineering、boundary_contracts、topology_readiness、control_lifecycle、failure_recovery、verification_observability、implementation_readiness、artifact_chain；在简化分工内完成14个关键块比较。新增继承、第三方运行依赖、网络分布式补偿、ACL、数据迁移为有依据的 N/A，因为设计未引入这些机制；既有 CAS/幂等/权限继续适用。未读原型实现、未重跑测试、未验证新 API/真实宿主/性能，不声称整体正确性验收。codegraph 无索引，未初始化。末次 source-inventory 校验18个冻结文件全部匹配 snapshot_digest=sha256:69d690cd5b07f375f536c7018a8e50dcf8479ad9e8afde1af0527352ee99a13e，未观察到漂移。source-check 首次缺 --evidence 返回 SOURCE_EVIDENCE_GAP，随后把真实 source-read 结果经内存传入 --evidence /dev/stdin，返回 status=ok；没有写临时文件。36项去除源码 lines 的真实回执 metadata 随附。

## Independent Recheck — SIM-01..SIM-04 Design Closure

本次复核由原独立审阅者 agent-2 执行，Team task=`task-8`，Timeline tree=`tree-822f14750428c705` / tasks=`review-record`。只核对四项建议在修订设计中的闭合及其紧邻一致性；没有扩审、重新评价已采纳产品方向或修改设计/源码。以上原始报告、原始 Findings、Coverage、初次 `READY_WITH_NOTES` 结论和原36项回执均保留，不以本节覆盖历史。

**局部复核结论：READY，仅限 SIM-01..SIM-04 的设计层闭合。** 四项均为 `resolved with evidence`，不等于代码已实现、守卫等价性已测试、真实宿主已验证或用户已批准。整体设计阶段仍保持 active；本节不授权启动实施，不改变主代理掌握的其他复审或检查点。

### Target And Evidence

固定 code root 与 cwd 为 `/home/scutech-yyh/WORKSPACE/harness/dsh-keystone`。新快照为 [design-r02-revised-source.json](materials/design-r02-revised-source.json)，snapshot_digest=`sha256:e55f1f425aa7dce6201a43f9e988df2e08a9d213e9b950643346eeb29499d20f`；修订设计 sha256=`sha256:a5ecabc0e987004b8a83a97653688c1ca820181c140226a1dc9475ab87be25dd`。执行固定 root 的 `source-inventory` 后，用同一 helper/snapshot 的 `source-read` 读取设计60–120、139–155、167–183行。新快照中相关源码字节身份与初次审阅一致，复用原源码语义证据，没有重跑实现测试。

归档原文追加前为21111 bytes，SHA-256=`6f8808721bb2e2e862cc54560c2cbb9d7e03d4cf0f20a33a0daf94e503d15288`；原回执文件SHA-256=`8766b98ec45b3d1ddbfb098c7578ad422b9e582c803f43854ed709e988cfb1a6`。这些值用于检查仅追加、原文与原回执不变，不代表设计正确性测试。

### Finding Dispositions

**SIM-01 — resolved with evidence（设计层）。** [修订设计:108](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L108)明确 requiredFields 从 `getContract(action).schema.required` 扣除可信 seed 已满足字段派生，不维护第二份字段/表单注册表，嵌套 checks 和条件校验仍归原合同/守卫；run 使用现有 run schema 的同一派生规则。紧邻[契约:97](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L97)仍拒绝调用者 actor/commandId/data 预演参数，[动作:102](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L102)保留已知 ID seed 与无自动执行授权，未用字段派生替代业务守卫。与原源码 getContract 和现有 schema 表单的共享职责一致。合同新增必填项后提示自动变化、seed 不制造 checks/决定等验证仍留实施阶段。

**SIM-02 — resolved with evidence（设计层）。** [修订设计:69](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L69)明确缺 form data 时只评估公共前置，遇到 decision/checks/选择集合边界即返回 needs_input，不运行默认 accepted/approved，也不把其阻塞施加于 changes_requested/deferred。[优先级:108](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L108)同步限定为“已覆盖公共前置中的业务阻塞”，禁止越过输入边界；[验证意图:171](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L171)加入 submitted+blocking Issue 下 changes_requested 合法而 accepted 拒绝，以及 checkpoint 三种决定分别验证。相邻动作表的 submit/review/report/checkpoint 描述应按这项统一停止规则解释，没有新增分支矩阵或扩大查询参数。与初审已读的 review_task/checkpoint_decide 条件分支相符；尚未运行对照测试。

**SIM-03 — resolved with evidence（设计层）。** [修订设计:118](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L118)指定 service 的唯一只读有界响应构造点，分别计算最终 HTTP envelope 和 Agent modelText 的 UTF-8 bytes（包含外层字段、note/bounded、缩进），选择同时满足预算的同一行集；按实际行数推进 nextOffset，外层或单行超限失败。tool 只识别新 view 并序列化同一结果，不再独立裁行动作或修改分页。[分页:116](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L116)仍要求完整行与不同 revision 不拼接，[性能:120](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L120)仍不承诺 O(limit)，没有借统一预算丢掉事实或引入未经测量的性能声明。设计层责任和计量口径已明确；最终序列化、中文边界、外层超限及两入口分页一致性仍待实现验证。

**SIM-04 — resolved with evidence（设计层）。** [修订设计:145](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L145)选定 `src/insight.js` 从同一 events 页生成有界标量历史摘要，UI/工具共同消费，禁止客户端另取全事件或工具另写历史格式化；明确采用 S2 对 timeline 的 additive 字段扩展及其有限兼容例外。[职责表:142](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L142)覆盖 insight/tools/client timeline 消费者，[读取接缝:62](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L62)同步限定“不改旧 insight”为 S3，不再与 S2 扩展冲突；[兼容:151](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/design.md#L151)保留原 action schema/状态机。原字段、seq/分页、未知回退、历史名称与当前导航名称分离以及不暴露 before/after、不迁移事件均保留。准确字段细节可由后续实施设计承接；当前已消除初审指出的双重生产者和接缝歧义，不证明新消费链路已工作。

### Scope And Remaining Verification

紧邻检查只涉及以上四项对应的输入契约、动作表、读取/分页约束、S2职责、兼容与验证意图。没有改原发现为“从未存在”，没有评价其他审阅者发现是否关闭。四项设计处置没有重开页内交互或有效验收口径，也没有引入新表、公共 dry-run、默认成功决定或额外权限。实现/浏览器/性能测试未执行；原型64项与既有8项基线仍不能替代新API证明。冻结、实施设计包和真实用户设计检查点继续由主代理按现有边界处理。

### Recheck Source-read Receipt Metadata

以下为本次三次实际 `source-read` 回执的无源码文本字段，绑定本次新快照；不替换初次36项回执。

```json
[
  {"format":"review-source-read","snapshot_digest":"sha256:e55f1f425aa7dce6201a43f9e988df2e08a9d213e9b950643346eeb29499d20f","path":".changes/keystone-tracking-experience/design.md","sha256":"sha256:a5ecabc0e987004b8a83a97653688c1ca820181c140226a1dc9475ab87be25dd","start_line":60,"end_line":120},
  {"format":"review-source-read","snapshot_digest":"sha256:e55f1f425aa7dce6201a43f9e988df2e08a9d213e9b950643346eeb29499d20f","path":".changes/keystone-tracking-experience/design.md","sha256":"sha256:a5ecabc0e987004b8a83a97653688c1ca820181c140226a1dc9475ab87be25dd","start_line":139,"end_line":155},
  {"format":"review-source-read","snapshot_digest":"sha256:e55f1f425aa7dce6201a43f9e988df2e08a9d213e9b950643346eeb29499d20f","path":".changes/keystone-tracking-experience/design.md","sha256":"sha256:a5ecabc0e987004b8a83a97653688c1ca820181c140226a1dc9475ab87be25dd","start_line":167,"end_line":183}
]
```
