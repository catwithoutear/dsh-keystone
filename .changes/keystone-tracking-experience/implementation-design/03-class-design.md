---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Class/interface design, responsibility table, ownership, lifecycle, and test seams."
---
# Class and Interface Design

## Class Diagram

N/A — 继续使用现有 `KeystoneEngine/KeystoneService/KeystoneRuntime` 与模块纯函数，不新增继承、Manager 或类层次。下表说明现有方法、拟议纯函数及短时值对象；不为表格制造类图。

## Responsibility Table

| Class or interface | Source anchor | Type | Single responsibility | Forbidden responsibility | Dependencies | Lifecycle | Thread safety | Error model | Test seam |
|---|---|---|---|---|---|---|---|---|---|
| KeystoneEngine | [query/guards](../../../src/engine.js#L430) | 现有类，拟扩展 | 同一聚合的业务判断与有效计数 | Host 探测/事务 dry-run | contracts、criteria、relations | 同步调用 | r 借用只读，memo 每请求独享 | KeystoneError 原 code/details | 真实 Engine+SQLite |
| KeystoneService | [handleAdmitted/response](../../../src/service.js#L340)、[assertChildWrite](../../../src/service.js#L231) | 现有类，拟扩展 | 可信上下文、同源纯child-scope判定、唯一预算 owner | 任一source绕过binding、接受任意actor/managedCancel、二次读改结论 | engine/runtime/纯序列化 | 一次请求 | await 完成后采样，计算段无 await | 原失败 envelope及拒绝顺序 | Service入口与读取权限对照，含bound child真实user |
| KeystoneRuntime.readRunFacts | [records/cancel](../../../src/runtime.js#L368) | 拟议内部方法，尚不存在 | 返回 available 与相关 attempt 的 managedCancel bool/unknown | 返回 record、调用 cancel/reconcile 或持有者 | 既有 records、available | 一次同步快照 | 复制标量，无 handle 共享 | 不可得标 unknown | 同 revision 移交/record 有无 |
| assertReadinessReferences | [entity/currentTaskInput](../../../src/engine.js#L23) | 拟议纯校验 | 在布尔封装前验证本次所需引用闭包 | 将历史可选 refs 当业务必需引用 | entity、原依赖图、请求索引 | 一次请求 | visited Set 只在该请求 | 缺实体原 NOT_FOUND；结构异常失败 | 真实 SQLite 故障行 |
| evaluateActionPrefix | [动作前半段](../../../src/engine.js#L1060) | 拟议局部纯评估 | 调同源守卫，止于首输入/Host 边界 | 通用策略 DSL、默认成功决定 | 原 guard、合同、actorScope | 每候选动作 | 不写 r，不触发 getter 副作用 | 仅已声明业务拒绝可转 reason | 公共前缀与真实写端对照 |
| getRunContract | [validateRunRequest](../../../src/contracts.js#L260) | 拟议纯 getter | 将现有 inline run schema 供写校验/requiredFields 共用 | 新建另一份 run 必填字段表 | 原 object/schema builder | 按 action 调用 | 返回隔离 schema 值 | UNKNOWN_ACTION/原输入错 | 合同新增字段自动反映 |
| boundReadinessResponse | [response](../../../src/service.js#L184) | 拟议 service 方法 | 冻结外层元数据后按两种最终字节选择完整行 | 删动作/阻塞、改 total 或重复取 r | 纯 clip/序列化 | 一次响应 | 只裁输出副本 | INPUT_TOO_LARGE | 长中文/外层/单行边界 |
| serializeReadinessText / serializeUiActionEnvelope | [modelText](../../../src/tools.js#L93)、[HTTP 包装](../../../index.js#L32) | 拟议 tools 纯导出 | 唯一最终序列化，与现有传输形状一致 | 再裁 readiness 行、重新业务评估 | contracts、JSON、clipBytes | 按需调用 | 不访问 service | 序列化异常失败 | service 预算与实际输出逐字比较 |
| buildEventDescription | [buildInsight.timeline](../../../src/insight.js#L91) | 拟议同模块纯函数 | 同页事件→有界历史标量及 refs | 另取全事件或推算当前验收 | 同页 payload、可选当前索引 | 每 events 页 | 不改事件/聚合 | legacy/未知回退 | 改名/失链/跨页 |
| useReadiness / resolveObjectLocation | [Workbench/onNavigate](../../../client.src.js#L3950) | 拟议 hook/纯 helper | 请求状态/消费、引用到现有视图定位 | 再实现业务 guard/新路由数据库 | rpc、已有详情、req | UI 挂载/请求 | 序号与 AbortController 防迟回 | stale/unavailable/missing UI | 执行真实 helper+浏览器 |

JS 不涉及 C++ copy/move。r、actorScope、事件页均借用只读；输出是新标量/对象，数组和 Map 不与持久聚合共享可变所有权。不得让 validationPass 跨请求复用。

## Interface Drafts

以下均为**拟议声明**，不是现有可调用 API，也不是本轮要写的函数实现：

```text
KeystoneRuntime.readRunFacts(attemptIds) -> { nativeAvailable, managedCancelByAttempt }
KeystoneEngine.readiness(r, query, actorScope) -> readiness result
assertReadinessReferences(r, targets, requestIndex) -> void / throws
assertActionCommonPrefix(r, action, target, context) -> prefix boundary / throws
getRunContract(action) -> exact existing run schema
KeystoneService.boundReadinessResponse(result, frozenMetadata) -> final envelope
serializeReadinessText(envelope) -> exact Agent text
serializeUiActionEnvelope(envelope) -> string (final HTTP response body, existing JSON shape)
buildEventDescription(event, currentIndex) -> { description, refs }
resolveObjectLocation(ref, requirement) -> existing-view location / missing
```

`assertActionCommonPrefix` 是提取点的统称：实际按原动作职责命名若干小 guard，不建按配置解释条件的框架；`evaluateActionPrefix` 只做有限候选分派。写端在原位置调用提取结果，保留后续 data 分支及副作用。

### Trusted Context

内部 `actorScope` 不是公共查询字段，内容如下：可信 `actor.kind/sessionId`、真实 invocation 的 commandId 是否存在、当前 leader/child binding（requirement/task/attempt ID）、`nativeAvailable`、本页候选及计数依赖所需 attempts 的 `managedCancelByAttempt`。这些字段从实际 service/runtime 得到，不能由 query 覆盖；commandId 不返回结果，也不为 Agent 合成。

先完成 `entryFor`、绑定 requirement 范围与请求校验，再取一次 r；同步列出本次相关 targets/attempt IDs，调用内部只读 getter，并同步评估。getter 从 `records.has(id)` 复制 boolean；无法可靠读取时为 unknown，不把 unknown 当 false 的确定事实。禁止拿 `capabilities.canDecide` 或 `nativeExecution` 代替授权。

按[IDEEP-01](../reviews/implementation-design-deep-r01.md#L26)补明：mutate权限必须包含[service在写前的binding门禁](../../../src/service.js#L423)。拟从 `assertChildWrite` 原位提取共享纯child-scope判定，由原写端与readiness共用，仍归service；所有source均受binding限制，真实user、commandId和canDecide都不能绕过它。保持原顺序：已知的[入口action/USER_ONLY及schema检查](../../../src/service.js#L356)、requirement范围核对 → binding的requirement/CHILD_WRITES → 当前task及latest attempt/child身份 → 目标task/stage/story与submit attempt限制 → 原mutate及engine.authorize。绑定已被新attempt替代时仍拒绝，不能借用engine的真实用户快捷分支放行。

查询仅凭已知目标/合法ID seed检查上述共同前缀；首次依赖未提交的targetType/targetId、task/stage/story或attempt选择时即保留needs_input，不伪造data，也不把未知字段假作匹配。完整提交时原写端仍按原顺序核对全部data。actorAllowed和userCommandAvailable均组合此binding结果；bound child的真实user checkpoint/整体动作也不可用，不能因有真实command入口就显示可代办。

取消的共享纯权限顺序必须保留 [acceptRun](../../../src/engine.js#L579)：当前 leader 才能组织 run；对 active attempt，managedCancel=true、可信真实 user、原 parent 任一满足才允许记录停止意图。新 leader Agent 在 record 有/无时结果可不同；原 parent 若已不是当前 leader，也不能绕过第一层 leader 检查。child 不获 run 权限。相同 revision 下 record 可消失，不能仅以 revision 缓存权限；缺事实则 actorAllowed=false 并明确“尚未核对”，不是伪装确定的 FORBIDDEN。

公共结果只返回方案规定的 audience `{kind,sessionId,isLeader,boundTaskId}`，不暴露内部 record 或新增公共 actorScope 参数。观察身份由 revision、该 audience、scope 与本请求运行时快照共同构成；Client 用请求 generation 隔离响应，运行时通知/新请求即使 revision 相同也重新读取。旧 envelope capabilities 保持兼容，但不能覆写 readiness 自身的结论。

### Response And Budget

公共输入、信封与 action 字段以[设计契约](../design.md#L91)为准：拟新增 `view='readiness'`、requirementId、可选 storyId/stageId/taskId（stageId/taskId 互斥、所属须匹配）、offset/limit。禁止 actor、commandId、data、action 预演。storyId 未指定不意味着允许 child 跨 requirement；绑定范围核对先于评估。

结果含 `view='readiness'`、schemaVersion=1、requirementId/requirementRevision/generatedAt/audience、items 及 total/offset/limit/hasMore/nextOffset。类型顺序 requirement→story→stage→task，同类型按稳定 ID 排；Story 页只含该 Story 及所属 stage/task，共享 stage 只保留原始引用。计数依赖全闭包，不能用当前分页行数算分母。

item 带 targetType/targetId/storyId、title、原生命周期及版本、facts、actions；Story facts 明确为 acceptedCurrent/totalNonCancelled，不能塞入整份聚合。action 带 type='mutate'/'run'、原 action 名与目标引用，并分别保存 business、actorAllowed、userCommandAvailable、firstOnly=true、businessReason/authorityReason、requiredFields、hostChecks、known-ID seed。`eligible` 仅表示本次已覆盖业务前置无需额外输入/Host 检查，仍不保证 CAS 或未来成功。权限拒绝不改写业务事实，补救动作独立求权限。

mutate 的 requiredFields 从 `getContract(action).schema.required` 扣除合法 known-ID seed 得出；run 使用从原 validateRunRequest 提取的同一 data schema。不得在读取端重列第二份必填表。seed 不含 fabricated decision/checks、验证结果或成功值；reportVersion/targetVersion 等展示事实不因此偷偷作为用户提交输入。原合同仍校验嵌套 checks 和条件约束。

预算流程由 service 独占：冻结外层 storage/archivePolicy/project/projectRoot/capabilities 一次，clip 仅用于展示文字（title 256、说明 512 UTF-8 bytes），每个理由 refs 最多20并保留 total/truncated 与精确详情入口。ID、status、code、reasonKey、分页元数据不截断。按最终 HTTP 与 Agent 文本分别计算 UTF-8 bytes，选择同时≤128KiB 的同一完整行集；减少行后 nextOffset=offset+实际返回数，total 不变。空结果 total=0 是正常空态；非空作用域若一行都容纳不下则失败，不返回空页无限续读。

按[N-01](../reviews/implementation-design-simplification-r01.md#L27)固定调用形式：拟议 `serializeUiActionEnvelope(envelope) -> string` 返回**最终HTTP body字符串**，外层仍为 `{ok:true,value:{result:{kind:'success',text:JSON.stringify(envelope)}}}`。service按该字符串的UTF-8 byteLength计量，计入外层及text的二次JSON转义；[handleUiAction](../../../index.js#L32)的readiness成功路径调用同一tools纯函数，直接以该字符串构造 `new Response(body, ...)`，保留原status=200、`content-type: application/json; charset=utf-8`及`cache-control: no-store`。不得再把它传给会JSON.stringify的[jsonResponse](../../../index.js#L13)，也不加另一层JSON.stringify；错误及其他请求仍沿原helper，旧传输形状不变。

V-05须从真实入口取得 `await response.text()`，逐字等于service所量字符串；一次JSON.parse得到外层对象，再解析 `value.result.text` 得到service信封，而非多一层顶层JSON string。Agent仍用[原render通路](../../../src/tools.js#L255)的最终modelText（含note/bounded/缩进）测量。tools新readiness分支先于现有schemaVersion=1的insight判断，只序列化已选行；不得再次降级、删动作或重算分页。单行或外层仍超限返回INPUT_TOO_LARGE，不删阻塞制造eligible。

### Common Prefix Contract

| 动作/指标 | 同源公共前缀，按现有顺序 | 第一未知输入边界 / 未覆盖后缀 |
|---|---|---|
| 所有 mutate | 保持service入口action/USER_ONLY及schema、requirement范围检查 → [assertChildWrite同源纯binding前缀](../../../src/service.js#L231)（任一source均适用，先于mutate）→ [authorize](../../../src/engine.js#L547) → [execute 的 archived/cancelled/delivered 限制](../../../src/engine.js#L610) → 各动作原位置的 requireActive | binding目标限制遇未知data即保留输入边界；不重排已有拒绝、不新增“一律必须 active”，不拿读取代替通用envelope/data校验 |
| 当前有效任务 | `noActiveAttempt` → `assertTaskAccepted`（accepted/重评/currentTaskInput/适用submittedArtifact/criteria/Issue） | 正常失败不计分子，保留历史；不修改状态 |
| start_stage | requireActive → entity stage → fresh pending/非重评 → assertStagePrerequisites → assertStoryWorkspaceReady | 无额外表单字段时业务可到 eligible；绑定记录不证明真实 Git |
| reopen_stage | 原可重开状态 → assertStoryWorkspaceReady → 相关 task 的 noActiveAttempt | reason 是缺输入；不传播重评、不增 iteration |
| dispatch | 当前 leader/非child → 已知 provider 可用性 → assertTaskReady 及记录层前置 | 真实目录/Git/跨工程写锁/原生路由为 hostChecks；不调用 _reserve_attempt |
| acknowledge_task | stage 可编辑 → noActiveAttempt → needsReassessment → 非cancelled | reason 缺输入；不接受旧结果 |
| submit_task | entity → editableStage(active) → 状态/重评 | attemptId/成果集合未选即停止；不默认最后attempt或所有成果 |
| review_task | entity → editableStage(active) → noActiveAttempt → submitted/currentTaskInput | 到 checks 解析即 needs_input；accepted 的成果/全check/Issue 不在未知decision下运行 |
| report_stage | entity → editableStage(active) | artifactIds/verificationIds/正文缺输入；不能用全体已有成果假装用户选择 |
| advance_stage | requireActive → stage为active或waiting_confirmation且无重评 → assertStageExit（依赖、Issue、freshReport、任务、必需成果、合同check、当前验证覆盖） | 命中needsHuman时，真实advance按stageId/reportId/contentVersion/evidenceVersion复用当前pending/deferred checkpoint；没有匹配项才创建。查询只描述该分支，不创建/改写checkpoint或事件，见[IDEEP-02](../reviews/implementation-design-deep-r01.md#L42) |
| checkpoint_decide | 真实user权限与requireActive → checkpoint/stage → waiting/current pending或deferred | reportId/reportVersion 尚未提交前止步；提交精确绑定后 decision='approved' 才检查 assertStageExit；changes_requested 有其工作区分支 |
| queue_integration | service 当前 Host 动作权限，原 Story/workspace/依赖/本地结果公共前置 | sourceCommit/targetBranch 缺输入；Git冻结目标留hostChecks；不改旧integration状态 |
| record_integration | 原 Story/queue/版本等与选择无关前置 | 验证集合/提交选择缺输入；真实祖先与目标事实待Host |
| complete_story | requireActive → Story非cancelled → 依赖 → 本地结果/criteria/Issue → 既有集成条件 | summary 缺输入；不写 completed |
| deliver_requirement | requireActive → required Story有效完成 → 共享阶段 → Issue/整体criteria | artifactIds/verificationIds/summary 缺输入；release或代码Git后缀仅按实际data/Host检查 |
| cancel / reconcile | 非child、当前leader、可信 cancel 受管/原parent/user 条件 | cancel只请求停止；reconcile的真实观察始终 hostChecks，不因查询调用 |

此表不是新的规则表供程序解释执行；权威始终是原写方法的共享 guard。共同首拒绝对照只覆盖同一业务前缀，不能扩大为完整Host链路首拒绝承诺：[service.mutate](../../../src/service.js#L295)对代码交付先做Git基线、对集成先取得Host事实；[dispatchAdmitted](../../../src/runtime.js#L133)也先观察目录再预约。读取保持原业务guard内顺序，明确未覆盖Host检查；即使业务blocked，也不声称未执行的Host不会先拒绝。若表述与采样后新源码不一致，实施前修正本包并通知负责人，不复制旧条件。`review_task` 可在 submitted+blocking Issue 下允许 changes_requested 而拒绝 accepted；`checkpoint_decide` 的 approved/deferred/changes_requested 亦不同。缺输入时不得越过这些分叉。表单尚未提交的 ID 即使能从当前对象推测，也不能伪装实际 data 已校验。

### Reference Integrity

先对当前作用域及其有效计数/动作所需引用闭包建立请求索引和 visited 集合；依赖闭包不受页面 limit 截断。至少覆盖：task→stage/story；task/Story依赖及 stage template key；submitted/inputVersion 中用于比较的 task/Story/stage/report；适用 artifact→task/stage/attempt；当前 report/checkpoint→stage/report/成果/验证；参与判定的 criterion owner/revision、Issue target、integration/workspace。只核验本次所需闭包，不能让无关 Story 的历史可选引用使窄范围查询失败。

缺失实体用原 entity/criterion/关系解析的原始错误身份传播（如内部 NOT_FOUND），附准确 ID 和引用路径便于诊断；模板必需定义不存在等结构错误显式失败。不得先调用会吞错的 `currentTaskInput/validStoryCompletion` 再靠外层 catch 猜原错误。保留既有布尔写端兼容；严格预核是 readiness 入口的前置，不插到所有写动作之前改变写端错误顺序。

分层规则：请求未知目标 NOT_FOUND、范围冲突 INVALID_INPUT；内部必需 stage/report/依赖实体缺失是失败 envelope；实体存在但 input/criterion revision旧、成果superseded、未完成依赖/当前报告缺失是原业务 blocked。没有 reportId 是合法“尚未汇报”；有 reportId 却找不到 report 是结构损坏。历史事件里的可选失链另按下一节回退，不能用它放宽当前业务完整性。非预期 KeystoneError 或非业务异常都失败；只把明确来自相应同源业务守卫的预期拒绝转 reason，不设 catch-all→blocked/eligible。

### Event And Navigation Contract

S2 拟为现有 timeline 每行添加 `description` 和 `refs`，不移除旧 seq/eventId/type/action/revision/actor/time/entity/reason：description 仅包含稳定 reasonKey、白名单标量 params、titleAtEvent/summaryAtEvent（无则null）；refs 仅含 type/id/title（当前名称或null）、available。文本统一按256/512 bytes限制，refs≤20并有total/truncated/查询入口。字段是拟议 additive 设计，当前尚不存在。

唯一生产点是 [buildInsight](../../../src/insight.js#L91) 的同页纯函数。历史说明只从 event.payload.after/before 的显式 title/summary/状态与原 ID 取值，不向过去补当前名称、不在工具取全事件再格式化。legacy/schema0、未知type、缺payload字段使用原type/entityId/seq回退；未知事件不丢行。refs 的当前标题明确标“当前”，不作为历史叙述参数。事件中的 accepted 只证明当时记录，当前有效性另由 readiness 给出，不由 S2 再算。

| ref 类型 | 拟议精确定位，复用现有视图 | 读取/失链回退 |
|---|---|---|
| requirement / story | projectOverview / stories，以原ID选中并展开 | 当前req查找；消失显示原ID与事件，不随意选同名对象 |
| stage / task | stages 的精确stage详情 / tasks 精确task详情 | 当前req或context；补 onNavigate 的目标ID参数，不能只切Story过滤 |
| artifact / attempt / report | evidence / task的attempt详情 / reports 精确ID | 复用已有 artifact/attempt/report detail query；核对所属责任再聚焦 |
| checkpoint / issue / decision | reports 下精确条目/关联stage | 当前requirement已有集合；不假称有新 checkpoint/issue detail query |
| criterion / verification | traceability 对应criterion/verification，或关联对象详情 | trace/requirement；同文本多项按criterionId，不能字符串猜测 |
| integration / workspace | integration 对应条目/Story绑定 | requirement现有集合；详情缺失保留原始引用 |
| relation | dependencies或traceability内精确relation | 原relations分页查找；不存在则标不可定位，不猜from/to |
| 未知type / dangling历史引用 | 保留历史事件详情和原type/id | 不创建对象、下载失败不显示成功 |

`resolveObjectLocation` 只把已解析的ref映射为已有view/scope/targetId/详情类型；新内部位置值不需要新公共路由或后端导航存储。Workbench 拟为 onNavigate 增加可选目标ref与返回阅读上下文，旧两个参数调用保持可用。共享入口按先获授权的S3/S2/S1切片补齐其必需目标，始终只有一份映射；S2负责事件全部ref覆盖，S1负责Story展开/返回，不以S2整体交付为前置，也不复制导航算法。

## Rejected Alternatives

| Alternative class/interface shape | Why rejected | Tradeoff kept |
|---|---|---|
| ReadinessManager/策略配置语言 | 原 engine/guard 和少量纯函数足够，易形成第二规则源 | 保留按原动作命名的小函数 |
| 跨请求的权限/验收缓存 | 同revision受管事实、输入/Issue与证据可能变化 | 请求内索引/memo，刷新多一次只读调用 |
| 两套HTTP/Agent分页器 | 外层开销和转义不同，会切出不同行集 | service单owner，共用纯最终序列化 |
| Client/Tool各自历史格式器 | 容易把当前名当过去、丢字段或分页 | insight同页单生产点，消费者只本地化和导航 |
