---
artifact: task-slice
status: draft
tags: [implementation]
description: "S3 P2可信只读投影与同源权限及共同最终传输预算"
---
# S3 P2：可信只读投影与共同传输预算

## Objective

将已批准readiness契约接入真实Host/Agent查询：复用原业务前缀、可信service/binding/runtime事实，一次采样后同步计算；service独占最终HTTP/Agent共同预算。本片仍是整个S3中的Host实施，不是Client或可发布整体验收。

## Scope

- Source design: [查询契约](../design.md#L91)、[接口/权限/公共前缀/引用闭包](../implementation-design/03-class-design.md)、[运行流程](../implementation-design/04-runtime-flow.md)、[错误模型](../implementation-design/05-error-model.md)、[P2及V01..05/09](../implementation-design/06-implementation-plan.md)。冻结设计不改写，本片承接P1明确后置且需要真实消费者的读专用预核/有限拒绝映射，方向不变。
- Goal: query新view、严格必需引用闭包、有效n/m与有限action投影、同源child-scope/权限、runtime只读标量采样、唯一最终共同预算及原入口传输，完整可定向验证。
- Non-goals: 不改数据库/schema/旧事件、状态机/CAS/幂等、旧错误code/message/details与先后次序；不干预旧native生命周期，不创建Manager/规则DSL/影子必填表，不预演execute/transact，不调用Git/模型/停止/Team CAS。不写Client功能或安装、提交、发布。
- Scope: 按原契约增加readiness及stageId等已批准输入；原其他view/入口行为保留。所有字段/范围/排序/错误/预算以设计原文为准，不维护另一份协议定义。P1最终接口须先按独立审阅结论确认。
- Subsystem: 业务只读准入、可信Host上下文与有界传输。
- Module: [engine](../../../src/engine.js)、[contracts](../../../src/contracts.js)、[service](../../../src/service.js)、[runtime](../../../src/runtime.js)、[tools](../../../src/tools.js)、[HTTP入口](../../../index.js)。必要诊断标记若影响其他模块先报lead；不得复制业务条件靠message分支猜reasonKey。
- Changed surfaces: 上述六个源码及对应既有core/contracts/store/service/runtime/host-actions/delegation-core测试；允许必要的新readiness-core/readiness-service测试文件，复用现有真实SQLite与Host fixture，不再建平行fixture框架。不编辑Client/locale/生成物/包配置/文档，由lead后续组织整批消费与交付。
- Prerequisites: P1四文件独立深审+简化闭环、lead正式Task验收且实际attempt终止；P2正式Task/绑定及当前输入已恢复；当前唯一产品writer明确。Timeline tree-31d1ab37436f023f/s3-host，目标仍feat/tracking-experience/HEAD109b173。P1技术前置已r129闭环，待本片正式Task确认当前绑定后派发。

## Steps

- [ ] 恢复最终P1/实际源码，标明每类候选原入口、共享guard、未知输入/Host边界、权限和首拒绝来源；按有消费者的最小局部函数落地，不按配置解释整张前缀表。
- [ ] engine只读方法先按scope/完整计数及动作依赖建立请求索引与visited/memo，严格预核必需引用后才进入currentTaskInput/validStoryCompletion布尔封装；正常旧证据/无report仍为业务阻塞，损坏必需实体/模板/未知异常失败。窄scope不被无关历史可选失链污染。
- [ ] 有效任务分子只经noActiveAttempt+原assertTaskAccepted；取消不入分母，0任务不造百分比。action只消费已知ID seed，业务到首未知form输入即止；requiredFields派生getContract/getRunContract的原schema，不能默认decision/checks/成果或推测已选attempt。每个同码具体拒绝分支有稳定reasonKey及可定位refs，权限拒绝不改写业务事实。
- [ ] service从真实entryFor/binding/actor和实际commandId存在性构造内部上下文；共享纯child-scope供旧写端与读端复用，任一source均不能绕过binding。保留原action/USER_ONLY/schema→范围→binding→engine授权的顺序。未知data保留needs_input；root真实用户通道和当前actor权限独立，不采信旧capabilities代替结论。
- [ ] runtime只按相关attempt IDs同步复制available/managedCancel bool或unknown，不返回record/handle；cancel保留leader前提及managed/parent/user分支，同revision的record变化必须重新采样。无法可靠核对时保守不可执行且明确尚未核对，不能伪造确定FORBIDDEN/停止成功。
- [ ] await入口准备后只取一次用于本次计算的requirement及相关运行事实，计算段同步；冻结外层metadata一次，避免通用response再次get改变观察身份。service唯一选完整行集，同时度量两种最终UTF-8序列化≤128KiB；只裁展示文字/有界refs，不能删动作/阻塞、改total或截断code/ID/分页。
- [ ] tools的readiness分流先于schemaVersion=1 insight，只序列化选定行；HTTP成功直接Response同一serializeUiActionEnvelope最终字符串，不再jsonResponse/JSON.stringify。错误和其他请求仍旧通路；保留status/content-type/no-store及原两层JSON形状。
- [ ] 递交当前源码/真实验证/范围未覆盖与完整hash，正常受管收尾；lead冻结后另派独立深审+只读简化。P3随后补齐reasonKey双语资源、Client消费和真实渲染；整个公共契约最终与Tool/Client同批交付，本片不得声称已可发布。

## Validation

- [ ] V01/02：真实SQLite对照有效计数（旧输入/criterion/superseded/unknown/取消/Issue/无任务）；候选和实际写只比较同一公共前缀，不以clone/dry-run替代。review不同decision、checkpoint三决定及active/waiting matching checkpoint复用保留原分支，查询不创建checkpoint。
- [ ] V03：真实Service入口的leader/child/user、真实commandId、stale/跨需求/异目标binding及自身合法正例；同revision受管record有/无/unknown、新旧leader/parent差异。未知data须止步；读不cancel/reconcile/spawn/Team CAS。
- [ ] V04：从真实SQLite读回注入的task/stage/Story依赖、适用artifact.attempt、report/checkpoint、criteria/Issue/integration/workspace必需失链；精确NOT_FOUND/结构失败不被布尔封装吞掉，合法无report/旧version仍业务blocked，无关历史引用不伤窄scope。
- [ ] V05：拒绝伪造actor/commandId/data/action及互斥/不匹配scope；旧insight默认/parts不变。真实route的Response.text逐字等于service所量serializer，一次JSON.parse是外层对象，再parse value.result.text是信封；Agent实际render最终text同行/同nextOffset，两者含外层均≤128KiB。
- [ ] V05预算边界：引号/反斜线/中文/emoji、长外层、临界多行、单行过大、refs截断带total/truncated/精确入口，整行减页后nextOffset=offset+实返数且total不变；非空scope放不下一行明确INPUT_TOO_LARGE，不给空页死循环。合同新增required自动反映，不新增静态必填表。
- [ ] V09：初始化后cleanup关闭/无并发对照，读取前后聚合JSON/revision/requests/history/events完全同一，spy禁止所有业务写/Git/native；维护并发事件另归因，不声称整次Host无FS副作用。接近16MiB、深/菱形依赖、100行与巨量refs记录实际时/内存及未覆盖，不预设O(limit)/SLA。
- [ ] 先跑对应最小命令，稳定后全量与静态一次；保留确切命令/Node/计数/结果，fixture不当真实模型或GUI。reasonKey资源与Client消费仍P3，最终S3验收需补齐三处双语/生成物和交互证据。

## Review

- Review packet: 本片完整源码delta、设计对应表、权限/业务前缀对照、原始command结果、严格引用与预算/零写证据及未覆盖；完整source snapshot/inventory由lead在实际settle后冻结。
- Review owner: 两名独立深审/简化，lead核实际source、read回执/比较证据、业务与native结果后决定本片Task；不得把P1或一项静态检查扩大成S3验收。

## Rollback

- 撤本片readiness入口/投影/纯序列化及必要提取，恢复原service入口和旧顺序；保留P1已核同源接口与旧native委派。无DB迁移、不删除工程事实/事件/输出，不将仍在执行的attempt伪装终止。

## Open Decisions

- 无新方案选择。遇已审方向与真实源码实质矛盾，向lead报告并暂停受影响实施，不静默改权限、输入协议或错误语义。

## P2 r01诊断与最小修复

r179/r180仅验收两独立审阅交付物，P2代码因DEEP-P2-01已r178 changes_requested，原Task进入v2/planned；下一版收窄责任后再受管派发。完整原文、probe和父核见[P2 r01包](../reviews/implementation-p2-r01.md)，旧54源snapshot为此轮当时身份，不能把下面任务材料及后续代码变动当原始证据作废或仍是当前校验。

诊断已就绪：合法scope(requirement)→work(story)→gate(requirement) custom模板、gate.requiresStoriesCompleted=false、两required/noncancelled Story；第一work已满足、第二pending原为blocked。仅在自清理SQLite夹具删失第二work实例后，对同一受损revision的stage query误eligible而第二Story query为STORAGE_CORRUPT。独立实际probe原stdin/输出artifact-d0fb3090，主原文7d60c3e7；父已实际读engine276–297/612–615/700–725确认stage()共享→Story依赖缺else，existing非空掩盖另一个缺失，非未知输入/权限问题。反例是已有story(full)对完整实例集合的检测，假设“由Store或原prerequisiteStages已保证实例齐全”被实际反例否定。准备/显式UPDATE是故障注入写，四表不变只夹随后查询。

- 最小表面：下一attempt**只可写**[engine](../../../src/engine.js)的readiness严格预检、[readiness-core测试](../../../test/readiness-core.test.js)的对应真实fixture回归；其余9个累计目标继续保留原字节。需扩大先给lead必要性，不能顺带简化/重排旧write guard或全局扫描所有Story历史。
- 最小修改：在shared stage解析story-scope依赖key时，对required且非cancelled Story逐个用现有stageInstance核必需实例，沿原局部stage/已有guard验证其所需引用。保留零required/all-cancelled集合的共享祖先fallback；不新增API/reason/配置/权限政策/委派流程。
- 最小反馈：先用原真实Service/SQLite夹具写“缺实例应STORAGE_CORRUPT”的回归并在当前码观察red；只改生产预检，再green。不能复制生产walker作expected，不能只测Story宽scope或克隆数据。
- 必须控制：全部实例存在但一pending仍DEPENDENCY_UNMET；全部当前满足可eligible；至少一实例存在而另缺必失败；零required与排除cancelled/非required及共享祖先回退不误判；窄stage/task相关路径不拉无关历史。每次读前后四业务表/聚合r相同，故障注入单列。
- 回归：修复定向→适用readiness/contract/实际route+原P1拒绝边界→全量与static/diff一次，记准确命令/Node/计数与诊断。原423不是修复后的结论；未跑GUI/Node24/候选真实加载照实留空。
- 交付：恢复当前Task/current criterionId/新attempt归属，4项当前检查与新inline implementation-report、完整当前hash、红绿及原场景结果和未覆盖，同attempt完整submit后正常返回。只写自身记录，不能resolve Issue/自验收/推进/清重评/写MD/再派同事；lead实际settle后新冻结累计11文件重新独立深简。
- 问题事实：真实缺陷仍open于issue-7cab649f-1f24-4c3b-9941-0b9e07bda7c4。lead最初blocking条d9305fbf会按原Issue准入阻止整个阶段及依赖，连修复派发/退回也受阻；已先r175保存明确failed验收，再r176保留开放替代跟踪、r177仅行政supersede错误分类、r178正式退回代码。此更正不表示修复，P3仍NOT_READY，不改原规则或走非受管旁路。
- 简化处置：SIM-P2-01/02/03是真实optional机会，本轮保留现状，仅做闭包故障单变量红绿；不称这些操作必需/无安全简化或已实施，不承诺将来一定采纳。SIM03还在原delta外的必要支持helper，不扩大本次写范围。

## P2 r02：完整必需回退链修复

r02两独立审阅已实际completed，r225/r226仅接受审阅交付（含具名纠正/补查）；代码v3因SIM-P2-R02-01已r224 changes_requested/v4 planned。新缺陷仍open于issue-60d80d70-c2d3-46d8-b6a2-16940d7f6200，旧DEEP-P2-01跟踪7cab649f暂保留。严重度P2/代码验收阻塞；Issue用advisory仅避免原全阶段执行阻塞语义，不是可延期交付。r02 source20db4598/55文件是当时冻结身份，父在更新本片前重核全部匹配；此后旧check不当最新来源。完整两原文及纠正见[r02包](../reviews/implementation-p2-r02.md)。

### 当前故障与验证缺口

- 正式原文artifact-e1a8acd7-e99a-4294-ae21-d4a8b78f4182含完整实际stdin/原stdout：合法scope(req)→work(story)→gate(req,false)，无Story；正常scope pending为DEPENDENCY_UNMET，临时SQLite删scope实例后stage窄query误eligible，根query STORAGE_CORRUPT(scope, requirement.activities)。同一损坏revision查询前后四表/聚合不变；准备/UPDATE单列。Node22.22.3/probe1/1是缺陷复现，父读engine276–289/604–615/700–721核因果，未冒充父重跑。
- 原三行只补直接Story实例，零required跳过；原prerequisiteStages沿模板回退，requirement key的filter空会吞缺失，stage(previous)无可访对象。模板definition存在不能替代实例存在。lead上次范围和测试矩阵只覆盖祖先存在的fallback，对缺祖先对照不足明确负责；不改已批准契约。
- fde3d7de深审六次stdin都两required Story，不覆盖此空集；其把262–293三正常fallback测试误述“祖先report损坏已验证”，作者已消息撤回/not run。只真实验证pending→正常满足和零写，不能挪用243–247非空required work报告失链。原文与纠正保留，旧job重取unknown原因未核，不补跑作历史证据。
- 简化原55读回执漏contract-test第3行导入，父检查exit1后明确诊断；原作者承认当时来源不足，后续实际source-read1–8单独补核，父保存[补充receipt](../reviews/materials/implementation-p2-simplification-r02-followup-read.json)，原55/报告/提交不改。不能以机械identity或gap[]声称读全/语义完备。

### 下一attempt两文件边界

1. 仍仅[engine](../../../src/engine.js)内readiness strict owner及[readiness-core](../../../test/readiness-core.test.js)的对应真实回归可写。其余9累计产品目标保持原字节；不再限定只能再添某个else/固定三行。沿当前所需引用映射整体核对，使用既有stageInstance、template/definitions、局部stage递归与visited语义；不复制业务守卫/新DSL，不全工程盲扫、不硬编码scope等模板key，不增加协议/权限/配置/运行时依赖。若必须改此owner之外先报lead具体必要性。
2. Required-reference walk在直接或回退路径均不得因lookup为空而丢失必须存在的共享实例。保留原prerequisiteStages及旧write guard字节、首错与全部后缀/Runtime行为；正常零required仍按原共享祖先条件blocked/eligible，无关optional/history失链不拉入窄scope。只核当次scope真正需要的闭包，不因validStoryCompletion Boolean吞错。
3. 最小红绿：原no-Story缺scope实例场景先新增真实Service/SQLite回归并观察当前v3码red，再仅改strict prepass后同命令green。勿复制生产walker作expected，勿用全工程query替窄stage/task。all cancelled/all nonrequired的缺共享祖先、零集合的gate task、多级Story模板回退/共享祖先、多个共享依赖/共享祖先、缺祖先report的已有严格拒绝做适用矩阵；合理复用已有fixture/参数化，不建第二框架。报告失链控制是否修前已过以实际为准，不预设所有项都red。
4. 保留原非空required一缺/全缺、pending/全满足、只读四表+聚合、非required/取消排除、normal fallback/no history与宽requiresStoriesCompleted语义。每个损坏实例错误须准确到缺失key/Story或共享scope/referencePath，正常未完成仍原DEPENDENCY_UNMET，未知异常原样失败；不把用户真实DB用于注入。
5. 修复相关最小命令稳定后适用readiness/合同/route/P1边界，再全量/static/diff各一次；当前428是修前v3历史，不冒充v5结果，不凑重复次数。取当前全部11目标hash并证明其余9及owner外旧write无漂移。真实模型/GUI/Node24/CI/profile加载未覆盖照实留空，目录/Config探测不当前置、不重试拒绝。
6. 新Task/current criterionId/新attempt输入先恢复、自动Team get归属不claim。只登记自身新inline implementation-report（红绿/矩阵实证/准确命令计数/完整hash/副作用分界/未覆盖）、四项当前检查和同新attempt完整submit正常返回。不写MD/.changes或调试文件，不自行review/resolve Issue/advance/清Story重评或另派；lead核实际终止后新累计冻结并独立深简，P3仍不开。

### v5正式提交与待独立复核

r237同Taskv5/ordinal3已完整submitted新inline artifact-fd67f80c-c2e3-4f18-9384-1252b0e17c79；r238四criterion revision1/currentVersion5/passed/tool_run，父r240正式query全文/trace/无active。实际Team44已completed后仅补两文件scope，native原输出/精确attempt与child另经父read/hash核。Story重评保持，Issue未关，非代码验收。

当前Node22.22.3唯一全量434/434（顶层402，fail/cancel/skip/todo0，30976.500901ms），相关49/49、P1九项9/9、fallback11/11及原case red→green、report引用控制修前已绿，static18/diff，完整命令/新11hash/零写边界/限制见原文。父已读新helper/真实矩阵并独立内存逆变换验证去仅新helper/恢复直接loop使engine恰回r02，另9目标保持。当前engine d81d499e5433a46f7e0c35d04c7efafb663a1ce8086aefbdbdd3d0db39d17e8f，readiness-core114ca63a200625ecb1fa0b12f0c6bddda6e8e429cf0a24666a9f983ea77849db。这个局部身份/验证不是独立语义完备证明，下一步须新累计冻结并独立深简。

本轮一次cordis_inspect_list自动审批拒绝无理由、未执行未重试；既有本地源码足够本次不新增Host接口的修复。一次仅stdout source-snapshot因缺include target参数被SOURCE_OUTSIDE_SCOPE校验拒绝，补齐参数后成功，无材料写，非权限拒绝/绕过。两情况及自身操作/未覆盖均在原文，不把writer小scope digest代完整新上下文冻结。

Gate decision: READY_WITH_NOTES — 仅新累计范围的只读独立深审/简化可准备派发；v5修复已正式提交且实际执行结束，代码/Issue仍待独立r03与父合并证据，当前不派Client写者。原始材料/具名纠正/补查保留，修复未改变批准方向；P3/GUI/整体交付及发布/真实用户门禁仍后置。
