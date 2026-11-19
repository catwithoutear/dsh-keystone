---
artifact: review-round
status: draft
tags: [review]
description: "三Story实施设计职责与简化审阅"
---
# implementation-design-simplification Review Round 1

## Decision

`READY_WITH_NOTES`

这是 agent-2 对完整八文件 implementation-design 的普通独立设计简化审阅。未发现需要改变已采纳方案、三 Story 职责或技术次序的阻断；保留一项低优先级接口精确性建议 N-01。它不是正式 review-run、签名、用户批准或实现验收，不改变旧报告结论、具名处置及设计 active 状态。新符号、P1–P6 与 V-01–V-09 均为拟议或 planned，不能按已经实现/通过处理。

## Scope And Evidence

- Team task: `task-24`，owner=`agent-2`；Timeline tree=`tree-9987b71b43c423dd`，tasks=`tracking-pack-review,continue-design`。
- `edit_authorized=false`、`requested_mode=opportunities` 针对设计包/产品代码；唯一获准写入是本审阅记录。没有修改 pack、原设计、DR、旧审阅、产品、配置或 Keystone 业务事实。
- 固定 code root/cwd：`/home/scutech-yyh/WORKSPACE/harness/dsh-keystone`。当前 HEAD：`58fe351c641cfe035ea3565b2aabb6f4af232047`。作用域由明确八文件及冻结快照决定，不由整个工作区 diff 推断；没有将并行原生 caller-scope 任务纳入修改或重新设计。
- 固定 [source snapshot](materials/implementation-design-r01-source.json)：`sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0`。首末 `source-inventory` 均成功，末次验证44个冻结文件匹配；未观察到漂移。
- 八个目标完整覆盖：[README](../implementation-design/README.md)、[01 问题](../implementation-design/01-problem.md)、[02 拓扑](../implementation-design/02-code-topology.md)、[03 接口](../implementation-design/03-class-design.md)、[04 流程](../implementation-design/04-runtime-flow.md)、[05 错误](../implementation-design/05-error-model.md)、[06 计划](../implementation-design/06-implementation-plan.md)、[07 约束](../implementation-design/07-constraints.md)。长输出的关键中段另按较小范围读取，不以收到调用成功代替语义覆盖。
- 比较采用已加载的 multi-lens-design-review 完整原则基线及 simplify/minimal-implementation：先核对目的、不变量和现有能力，再构造更小候选，检查最强保留理由和最终调用点，最后给出处置。固定原设计 SHA-256=`4491e2178c660b5e65bcdcb817454c9c04a1a6f1814b1382661186ae813e47fa`；DR-001、已采纳原型和 SIM-01..04 具名关闭不重开。
- 本轮实际执行的是源码/资料读取和身份核验。作者提供的结构校验 errors=0/warnings=14、链接锚点通过属于既有资料级证据，本轮未把这些结果升级成行为验证，也未另跑产品测试或浏览器。已读取真实 HTTP fixture 的测试代码，仅据此选验证接缝。

## Findings

### N-01 — 明确 HTTP serializer 返回类型与最终 Response 的连接方式

优先级：低；非阻断的接口精确性建议，不要求新模块、框架或新协议。

设计锚点：[03:42](../implementation-design/03-class-design.md#L42)把拟议签名写为 `serializeUiActionEnvelope(envelope) -> exact existing HTTP JSON shape`；[03:24](../implementation-design/03-class-design.md#L24)称其为唯一最终序列化，[03:71](../implementation-design/03-class-design.md#L71)要求 service 与 HTTP 入口共用并计算实际二次转义字节。这已明确目标，但“JSON shape”没有钉住返回对象还是最终字符串，以及入口是否继续调用原 jsonResponse。

可验证源码：[index:13–14](../../../index.js#L13)的 jsonResponse 会对传入 body 再 JSON.stringify；[index:32–33](../../../index.js#L32)当前先把 service result 序列化为 text，再由 jsonResponse 序列化外层。若未来 serializer 已返回最终字符串却仍传给 jsonResponse，会意外多做一层转义、把响应顶层变成 JSON string；若返回对象，预算方必须使用与入口完全相同的外层 JSON.stringify。这里是拟议接口可以更精确，不是认定尚无实现已经有此错误。

最小修订：任选并固定一种局部调用形式。建议将该拟议签名明确为 `-> string`（最终 HTTP body），service 用该字符串的 UTF-8 byteLength 计量，index 成功路径以同一字符串构造 Response，沿用现有 status、Content-Type 和 no-store headers；错误/其他请求可继续使用原 jsonResponse。若保留 `-> object`，则明确唯一最终字符串构造函数及两方共同调用的位置。不要新增 serializer 注册表、第二预算器或为此另建 transport manager。

验证：沿 [test/host-actions:6–12](../../../test/host-actions.test.js#L6)及[实际路由 fixture:16–40](../../../test/host-actions.test.js#L16)执行真实入口；`await response.text()` 必须逐字等于 service 用来计量的字符串。随后一次 JSON.parse 得到原外层对象，再解析 value.result.text 得到 service envelope；加入引号、反斜线、中文/emoji、长外层字段及临界页，核对 actual bytes、同行与 nextOffset。现有[测试:69–73](../../../test/host-actions.test.js#L69)已经体现该两层解码协议；V-05 是合适的承接点，不需增加独立测试体系。

## Unit Inventory And Capability Comparisons

以下 keep 是检查具体候选后支持保留，不是仅因没有发现缺陷而宣布最简。所有拟议函数名均尚不存在于当前产品。

1. **需求、三 Story 和交付图：essential / keep。** 目的为降低跨视图追查成本，同时保留有效验收与交付区别。[01:11–19](../implementation-design/01-problem.md#L11)承接原请求/成功信号，[06:11–23](../implementation-design/06-implementation-plan.md#L11)映射可增量验证的步骤。更小候选“仅改概览本地计数”被当前客户端状态计数不含输入/证据/依赖有效性这一事实排除；“新共享框架 Story”又无独立交付需要。保留 S3→S1、S2 独立；不要求现在创建 Task/depends_on。

2. **独立 query 与现有入口：essential / keep。** 新能力需要可信 actor 与有限动作事实；现有 Tool schema 和 query 校验仍无 readiness，见[tools:3–20](../../../src/tools.js#L3)、[contracts:274](../../../src/contracts.js#L274)。不用新实现就无法提供冻结行为。候选扩充 insight.parts 会重开已拒绝的默认各节/actor 边界；新 Service/HTTP endpoint 重复现有入口。采用[02:14–24](../implementation-design/02-code-topology.md#L14)的原入口→service→同步读取→原传输链即可。schema、工具和消费需要同批可用，不另建兼容驱动层。

3. **公共前缀与有限分派：essential / keep。** [03:47](../implementation-design/03-class-design.md#L47)明确 assertActionCommonPrefix 只是原动作小 guard 提取点的统称，不是 DSL；[03:75–94](../implementation-design/03-class-design.md#L75)止于真实未知输入。现有 engine 的授权/acceptRun 与业务 guard 是可复用能力；调用 execute/replay/transact 或复制整份写方法不是等价候选。[原设计:69](../design.md#L69)已经要求同源短路，不能以少几个函数换回两套知识。按原职责命名的局部 guard + 有限 switch 即足够；不需要条件解释器、策略注册表或通用 dry-run。V-02 应以真实独立 SQLite 写 fixture 对照公共前缀，不能用 mock 的同一份条件自证。

4. **当前有效 n/m：essential / keep。** 目的不是重写 accepted，而是判断此刻仍有效。[01:30](../implementation-design/01-problem.md#L30)和[03:78](../implementation-design/03-class-design.md#L78)复用 noActiveAttempt→assertTaskAccepted；当前[engine:50–52](../../../src/engine.js#L50)保留活动/未知执行责任，后续 input/成果/criteria/Issue 检查参与有效性。只看 accepted、trace.current 或 Workflow/Team completed 的候选都缺语义。分母必须是完整 Story 未取消任务，不能用分页行数；请求内 validationPass 索引可复用，不新增计数表或完成状态。V-01 覆盖零任务、取消、重评、旧输入、superseded、unknown、blocking/advisory 和未集成交付。

5. **requiredFields 与 run schema getter：essential 单真源 / keep。** 当前 validateRunRequest 在[contracts:260](../../../src/contracts.js#L260)持有 inline run schema，getContract 已负责 mutate schema。提取 `getRunContract(action)` 让写校验与提示共享 data schema，是匹配操作结果的最小仓库复用；少写 getter 而另列 required 字段会重新制造第二表。[03:67](../implementation-design/03-class-design.md#L67)只扣合法 known-ID seed，不把推测的 reportVersion 或默认决定当实际输入。无需新 schema 系统/表单 registry。V-02/05 的新增必填项反映、真实 checks 不被制造应保留。

6. **可信 actorScope 与 readRunFacts：essential / keep。** 现有[runtime:62](../../../src/runtime.js#L62)拥有 records；[cancel:368–370](../../../src/runtime.js#L368)把 records.has 传给[acceptRun:585–592](../../../src/engine.js#L585)的 leader/managed/user/parent 边界。仅复用旧 envelope canDecide/nativeExecution 不具备这些事实。直接把 runtime 或 record 传入 engine 虽少一方法，却泄漏 handle、生命周期与异步能力；只复制相关 attempt 的 bool/unknown 是较小稳定输入。[03:51–57](../implementation-design/03-class-design.md#L51)已限定权限与观察身份，getter 不需额外状态机。unknown 保守策略沿用上游 D-02，不在此重开；V-03 应区分确定有/无、未知和旧 parent 非 leader。

7. **一次 r、元数据冻结和同期快照：essential / keep。** 当前[service.response:194–207](../../../src/service.js#L194)会读取 current 并附加项目/capabilities，[handleAdmitted:340](../../../src/service.js#L340)还承担可信 actor/binding/初始化。若新计算复用任意后读结果，可能把不同时点身份带入同页。[04:25–31](../implementation-design/04-runtime-flow.md#L25)在 await 结束后单次取 r，并在同步段采样内部运行事实，是明确的生命周期。候选增加全局版本/缓存或重复重读，不比局部冻结更简单且不能保证同观察。业务只读承诺也没有扩大成初始化/维护零文件系统副作用。V-03/09 应检验保存事实与无并发/cleanup 关闭时业务表不变。

8. **引用预核与布尔业务 guard：essential / keep。** 当前 entity 在[engine:23–29](../../../src/engine.js#L23)保留 NOT_FOUND，currentTaskInput/validStoryCompletion 中的业务布尔包装会吞部分 KeystoneError。仅外层 catch 或把所有 false 当过期不能实现已关闭的 D-03。[03:98–102](../implementation-design/03-class-design.md#L98)限定本请求所需闭包并区分合法无报告与 reportId 失链，避免无关历史污染窄 scope。预核与有效性虽然都访问依赖，但回答的问题不同；可共享请求索引/visited/memo，不能删除其中一个保护，也不把严格读取检查插到所有旧写动作之前。V-04 应用真实故障行证明触发路径，而非重写校验器作测试。

9. **单预算 owner 与完整行分页：essential / keep。** 目前 HTTP 的实际二层 text 包装见[index:32–33](../../../index.js#L32)，Agent render 另有 modelText 降级路径。只量内部对象或让两方各自减页会产生不同结果；简单的 slice(limit) 也不约束字节。[03:69–71](../implementation-design/03-class-design.md#L69)让 service 用两种最终序列化选同一完整行集，按实际行数推进、空作用域与零可容纳行区别处理，满足冻结合同。保留边界，不用 insight 的删图/覆盖降级剪 action；也不为小页引入流式游标/通用分页框架。N-01 仅要求写清最终返回值，不能借此改变单 owner。

10. **serializer 放 tools 被 service/index 消费：essential 能力 / keep 当前局部位置，N-01 精确接口。** 已验证[tools:1](../../../src/tools.js#L1)仅 import contracts，[tools:239–267](../../../src/tools.js#L239)的工具注册是显式函数，不是加载副作用；[index:1–4](../../../index.js#L1)本已同时引用 service/tools。故新增 service→tools 的纯技术导出不会在当前图中形成环，也不把工具业务执行权交给 service。较简单候选是 service 再写一次 JSON 包装，但会复制计量知识；另建 serialization 模块目前只改变文件布局，尚无独立生命周期或复用面收益。最终调用形式应为 service 计量纯最终文本、render/index 调用同一纯函数，不能调用 registerTools/model 服务。若今后反向 import 出现，按[02:58](../implementation-design/02-code-topology.md#L58)的小范围重定位即可；不提前增加抽象层。

11. **Client 观察失效和请求状态：essential / keep。** 当前[client:4045–4060](../../../client.src.js#L4045)已有 AbortController/sequence 的局部生命周期模式；readiness hook 可直接采用，没证据需要 query manager。更小候选仅凭 revision 缓存，无法处理同 revision records 变化。[04:31](../implementation-design/04-runtime-flow.md#L31)允许同 revision 业务 facts 拼页，但旧页 action 不合成同一授权观察，进入目标重新读 scope；这次额外读取有权限不变量支撑。[05:24–26](../implementation-design/05-error-model.md#L24)保留旧 Host/失败的建议区退化与原成果浏览，不能为减少状态而失败即显示 eligible。V-03/08 覆盖迟回、切工程和运行事实更新；无额外持久缓存/后台循环。

12. **S2 历史单生产与有界文本：essential / keep。** 当前[eventPayload:52–59](../../../src/events.js#L52)已经保存历史实体，[insight.timeline:91–96](../../../src/insight.js#L91)只是原标量页；工具[events 摘要:176–193](../../../src/tools.js#L176)有独立原视图裁剪，但不应成为 S2 第二历史格式器。候选 Client 另取全事件或模型重新叙述会复制/猜历史。`buildEventDescription` 在 insight 从同页 payload 生成白名单标量，工具仅保留/有界传输，UI 仅本地化和定位，新增量足够且无迁移。[03:106–108](../implementation-design/03-class-design.md#L106)限定新增 description/refs、历史名与当前名、unknown/legacy 回退；V-06 保留有界裁剪可见和不丢 seq/行，不用源码已有页就宣称新描述已工作。

13. **逐类导航与详情消费：essential / keep。** 当前[onNavigate:4079](../../../client.src.js#L4079)只切 tab/scope，[panels:4089–4100](../../../client.src.js#L4089)证明已有 evidence/stages/tasks/reports/integration/dependencies/traceability 可复用；[InsightTimeline:3784–3823](../../../client.src.js#L3784)尚无精确目标入口。仅将引用变成 Story 过滤不满足定位需求。`resolveObjectLocation` 可用一个局部 switch 返回现有 view/scope/targetId/详情类型，不需新路由服务；[03:112–119](../implementation-design/03-class-design.md#L112)分别限制 requirement/story、stage/task、artifact/attempt/report、checkpoint/issue/decision、criterion/verification、integration/workspace、relation 和未知 ref 的解析/退化，未伪造后端 detail query。V-07 逐类用真实 ID，relation 分页和失链回退不能被只测三种常见对象替代。

14. **S1 阅读返回与共享写者：essential / keep。** 当前[open:3976–4006](../../../client.src.js#L3976)的 snapshot/焦点恢复只覆盖表单，不等于 Story 阅读返回。[04:44–48](../implementation-design/04-runtime-flow.md#L44)的展开集合、来源/焦点/必要滚动是本地短时值；候选不保存上下文会丢已采纳交互，保存到 HOME 又多出无需求的持久层。`resolveObjectLocation` 只有一份，但[03:121](../implementation-design/03-class-design.md#L121)、[06:20–23](../implementation-design/06-implementation-plan.md#L20)允许先获授权切片实现必需增量，S1不等待S2整体。共享块的单写者是后续正式计划职责，不需现在造 Manager/共享框架 Story。S1 的最近成果直接复用 requirement/artifactRecordContext，不增加隐性事件依赖。V-08 需真实页面验证返回、目标删除和键盘/reduced-motion。

15. **错误、取消责任、回退与局部退化：essential / keep。** 业务 blocked、needs_input/needs_host_check、结构失败和历史可选失链的结果不同，不能为少几种状态合并。[runtime.cancel:374–395](../../../src/runtime.js#L374)证明受管 holder/冷恢复/实际释放各有所有者；查询不应调用这些机制，也不能把取消意图当停止。[05:38–44](../implementation-design/05-error-model.md#L38)把建议区失败与成果浏览隔离，代码回退不回滚历史或隐藏 attempt；没有第二任务系统、cleanup 服务或新指标框架。V-03/04/08 应在各真实边界验证，不能用 Team completion 充当任务 accepted。

16. **分层计划与验证成本：essential / keep。** [06:15–21](../implementation-design/06-implementation-plan.md#L15)先保持旧写端，再接可信读取/传输和原视图，P4 独立，P5消费事实；每步都有回退。把整包一次实现会降低故障定位能力，新增各层独立框架又无需求。[06:42–57](../implementation-design/06-implementation-plan.md#L42)明确所有新行为 planned/not run，真实 Engine/SQLite、受控 Host、VM helper、HTTP/render、真实 GUI 属不同证据层。复用现有测试文件/fixture比另建测试驱动小；仅跑静态链接或旧测试又无法证明新状态。V-09 记录规模时间/内存，不用16MiB或 limit 推断 O(limit)/SLA。此次没有运行这些计划或执行真实用户验收。

## Dimension Coverage And Limits

完整设计原则基线已筛查，调查范围是本八文件及其必要消费者/现有能力，不是整个仓库审计。职责/内聚/信息隐藏、数据形状/所有权/生命周期、状态一致性/并发、错误恢复/观察、复用/复杂度、性能预算、兼容/部署、安全权限、测试/演进均有以上具体比较；不能从“无新类”推断没有状态或依赖风险。

| Design family | 本轮结论与证据 |
|---|---|
| design_quality | 现有三类+局部纯函数可承载；接口、所有权、作用域与消费者具名；N-01是返回类型进一步明确的note。 |
| over_engineering | 已逐操作比较 no implementation / 仓库能力 / 标准 JSON、Map、Set、AbortController / 最小自定义；未发现新 Manager、DSL、schema、任务系统或持久缓存的必要性。 |
| boundary_contracts | 检查公共前缀、合同字段派生、actorScope、两传输、S2 additive例外和实际响应包装；没有静默放宽上游契约。 |
| topology_readiness | 检查 service→纯serializer 无环的具体当前 import 图；S3→S1、S2独立及共享Client单写者均明确。 |
| control_lifecycle | 一次r/短时runFacts/memo、缺输入止步、点击重查、同revision运行事实变化、分页观察与阅读返回均已核对。 |
| failure_recovery | 三层引用错误、非预期异常失败、旧Host/网络退化、unknown取消责任、回退不删事实均保留。 |
| verification_observability | V-01..09可证伪输入/边界与现有测试接缝明确；只读表比较、两种最终字节、逐类导航、真实GUI未被静态检查替代。 |
| implementation_readiness | P1/P2/P3可增量形成S3，P4独立，P5消费；拟议符号和planned证据均标识；后续源码变化需重核，本轮不宣称实现就绪。 |
| artifact_chain | 八文件与原设计/DR及原SIM处置的责任相连；作者的errors0/warnings14只按资料层记录，本轮没有formalrun/签名或阶段写入。 |

N/A经过筛查：新继承/手动内存线程、网络分布式事务、持久模型迁移、新依赖安装及发布策略，因为本包不引入这些变化；JS共享可变值、权限、CAS、事件事实和资源生命周期仍是适用约束，不能随N/A省略。完整实现前的用户检查点、正式执行任务/工作区安排、代码复审与产品验证归root；本审阅不代办。

本轮没有识别出需退回上游产品选型的冲突。N-01可由设计作者/实施者在不改协议和预算owner的前提下明确；这里没有据此宣称全仓或未来代码 `NO_SAFE_SIMPLIFICATION`。

## Source-read Receipts

以下为本轮34个不同读取范围的真实 `source-read` 回执字段，仅省略源码 lines。重复读取同一路径同一范围的相同metadata合并保留一项。它们证明读取身份/范围，不证明设计语义或拟议功能通过。

```json
[
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":".changes/keystone-tracking-experience/implementation-design/README.md","sha256":"sha256:fa53bff8c5e5fd4ac248481dfcc9a0d4f2e10e2bf52a6ba92b8a7b60712695d7","start_line":1,"end_line":46},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":".changes/keystone-tracking-experience/implementation-design/01-problem.md","sha256":"sha256:afa33aa05037a79440a920eb0ba74fa6b3ca0ffbd67be09e09afaa7940ab2ab0","start_line":1,"end_line":58},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":".changes/keystone-tracking-experience/implementation-design/02-code-topology.md","sha256":"sha256:abeefcda40194751f426837efad318a9987f1f92cbacb4f8f9581e3d8a58aa3e","start_line":1,"end_line":62},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":".changes/keystone-tracking-experience/implementation-design/03-class-design.md","sha256":"sha256:42c78d0615363907aadcabdef0420a859c433ce9a39bdb77ade1c5315872824b","start_line":1,"end_line":130},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":".changes/keystone-tracking-experience/implementation-design/04-runtime-flow.md","sha256":"sha256:5c10e7c05bbf0727bc10eae089975161ec7e05b60aa4bc63612e849496f7e925","start_line":1,"end_line":93},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":".changes/keystone-tracking-experience/implementation-design/05-error-model.md","sha256":"sha256:e3663a109b46e432a2e18f8e53aba6b776f0dae921469e3d04b8acf72f35290e","start_line":1,"end_line":52},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":".changes/keystone-tracking-experience/implementation-design/06-implementation-plan.md","sha256":"sha256:27f1d8e2c901ca77c66a57f79c15e82642a4f7525880e4edd69f083bbf1cbd04","start_line":1,"end_line":63},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":".changes/keystone-tracking-experience/implementation-design/07-constraints.md","sha256":"sha256:fa086c5f8bf79c1e022da6dedcabde3d9c8073c52ea11835f441d66ae6f2e932","start_line":1,"end_line":72},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":"index.js","sha256":"sha256:993a14e1531d0cbdc69b8c1ef78a2ffb3da60a4b2ca8a9f50d88b95c39e345c7","start_line":1,"end_line":70},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":"src/service.js","sha256":"sha256:6172c24cbfaacab093a7a0fe4980085603ee82698624f3f61e4c459dfd63ad55","start_line":184,"end_line":247},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":"src/service.js","sha256":"sha256:6172c24cbfaacab093a7a0fe4980085603ee82698624f3f61e4c459dfd63ad55","start_line":340,"end_line":442},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":"src/tools.js","sha256":"sha256:34faf4006e2baaebc47c4c990659ef1969777fdfcf9299675fa290aeb48e17ff","start_line":1,"end_line":164},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":"src/tools.js","sha256":"sha256:34faf4006e2baaebc47c4c990659ef1969777fdfcf9299675fa290aeb48e17ff","start_line":239,"end_line":267},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":"src/engine.js","sha256":"sha256:c7b79a69257b54cceaa3f3abe518ef5d96a2c4b56e93b837a3bff578730801bd","start_line":23,"end_line":285},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":"src/engine.js","sha256":"sha256:c7b79a69257b54cceaa3f3abe518ef5d96a2c4b56e93b837a3bff578730801bd","start_line":547,"end_line":641},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":"src/runtime.js","sha256":"sha256:7c4810081b44592c9cbb9e129673f6e00a1ee5abc1402699d9ae0bbaa229f3b5","start_line":56,"end_line":95},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":"src/runtime.js","sha256":"sha256:7c4810081b44592c9cbb9e129673f6e00a1ee5abc1402699d9ae0bbaa229f3b5","start_line":133,"end_line":174},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":"src/runtime.js","sha256":"sha256:7c4810081b44592c9cbb9e129673f6e00a1ee5abc1402699d9ae0bbaa229f3b5","start_line":368,"end_line":418},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":"src/contracts.js","sha256":"sha256:22248fabe1c81b97dfc4fff81e92b48b4b9f072e35e27a2755eb9cc26abb4e48","start_line":236,"end_line":290},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":".changes/keystone-tracking-experience/implementation-design/03-class-design.md","sha256":"sha256:42c78d0615363907aadcabdef0420a859c433ce9a39bdb77ade1c5315872824b","start_line":32,"end_line":85},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":".changes/keystone-tracking-experience/implementation-design/03-class-design.md","sha256":"sha256:42c78d0615363907aadcabdef0420a859c433ce9a39bdb77ade1c5315872824b","start_line":86,"end_line":122},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":"client.src.js","sha256":"sha256:7dba264278c7ba36856a9dc5687f9d7e07421ea601969d02dda33bb44ddbe218","start_line":3784,"end_line":3844},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":"client.src.js","sha256":"sha256:7dba264278c7ba36856a9dc5687f9d7e07421ea601969d02dda33bb44ddbe218","start_line":3976,"end_line":4100},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":"src/insight.js","sha256":"sha256:fa42c04b8147e5bfe56cf7554bb99d54e053ea9095e8ee2b8ba2dc7587f3584a","start_line":73,"end_line":98},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":"src/events.js","sha256":"sha256:85f38b1954845bfaa757a11d7d733fcda8c3401c8933aef6593f965e7e363e78","start_line":45,"end_line":61},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":".changes/keystone-tracking-experience/implementation-design/04-runtime-flow.md","sha256":"sha256:5c10e7c05bbf0727bc10eae089975161ec7e05b60aa4bc63612e849496f7e925","start_line":41,"end_line":93},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":"src/engine.js","sha256":"sha256:c7b79a69257b54cceaa3f3abe518ef5d96a2c4b56e93b837a3bff578730801bd","start_line":547,"end_line":605},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":"src/runtime.js","sha256":"sha256:7c4810081b44592c9cbb9e129673f6e00a1ee5abc1402699d9ae0bbaa229f3b5","start_line":368,"end_line":398},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":".changes/keystone-tracking-experience/implementation-design/06-implementation-plan.md","sha256":"sha256:27f1d8e2c901ca77c66a57f79c15e82642a4f7525880e4edd69f083bbf1cbd04","start_line":37,"end_line":63},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":".changes/keystone-tracking-experience/design.md","sha256":"sha256:4491e2178c660b5e65bcdcb817454c9c04a1a6f1814b1382661186ae813e47fa","start_line":64,"end_line":118},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":".changes/keystone-tracking-experience/design.md","sha256":"sha256:4491e2178c660b5e65bcdcb817454c9c04a1a6f1814b1382661186ae813e47fa","start_line":139,"end_line":155},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":".changes/keystone-tracking-experience/implementation-design/06-implementation-plan.md","sha256":"sha256:27f1d8e2c901ca77c66a57f79c15e82642a4f7525880e4edd69f083bbf1cbd04","start_line":25,"end_line":38},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":"src/tools.js","sha256":"sha256:34faf4006e2baaebc47c4c990659ef1969777fdfcf9299675fa290aeb48e17ff","start_line":165,"end_line":238},
  {"format":"review-source-read","snapshot_digest":"sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0","path":"test/host-actions.test.js","sha256":"sha256:407b7861ca06e7de9cbb90cf105c4472a9e0684cd8ef7f3f1195082aa4794d20","start_line":1,"end_line":75}
]
```
