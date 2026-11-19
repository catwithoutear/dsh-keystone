---
artifact: review-round
status: draft
tags: [review]
description: "三Story实施设计完整范围独立深审"
---
# implementation-design-deep Review Round 1

## Decision

`READY_WITH_NOTES`

此结论只覆盖本次冻结的三 Story 实施设计包。未发现阻止该包进入后续设计确认/正式任务准备的设计阻塞；两项非阻塞 should-fix 应在实施切片前写清。不是用户批准、阶段验收、任务实施或产品新行为通过，原上游设计及具名复核结论保持不变。

## Provenance And Scope

- Reviewer: agent-1；普通独立 design-readiness review，不建立 formal review-run、签名或用户验收。
- Timeline: tree-9987b71b43c423dd；tasks=tracking-pack-review,continue-design；Team task-23。
- 固定 sourceNav：[implementation-design-r01-source.json](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/reviews/materials/implementation-design-r01-source.json#L1>)；digest=sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0。完整读取八文件目标，按风险读取必要入口/守卫/传输/客户端/测试；不是逐行审计全部产品代码。
- 当前来源以该快照为准；本包自述采样58fe351/0.7.6，原生caller-scope修复为另一任务，本审阅不触碰其实现。
- 上游 design SHA-256=4491e2178c660b5e65bcdcb817454c9c04a1a6f1814b1382661186ae813e47fa，DR-001、需求A-H和原具名D/SIM设计闭合沿用；不重新选择页内展开、详情返回、有效n/m或独立readiness入口。
- 唯一写入为本文件；未改pack、设计、源码、配置、旧报告或Keystone业务状态，未调用keystone_mutate/run。

## Findings

### IDEEP-01 — mutate 的可信权限合同应显式包含 service.assertChildWrite，而不只列 engine.authorize

Severity: 中／非阻塞 should-fix：实施切片前补明已有权限边界

设计证据：[03-class-design.md:51](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/implementation-design/03-class-design.md#L51>)列出可信 binding，[03-class-design.md:77](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/implementation-design/03-class-design.md#L77>)却将“所有 mutate”的公共入口写成 authorize→生命周期限制；[04-runtime-flow.md:25](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/implementation-design/04-runtime-flow.md#L25>)明确了 child 的 requirement 范围，但没有把候选动作的 assertChildWrite 规则写进该表或 V-03 的具体对照。拓扑虽在稳定符号中列了该方法，仍宜明确它在读取权限中的责任和顺序。

源码证据：[service.js:423](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/service.js#L423>)在真正 mutate 之前对所有 binding 调用 assertChildWrite；[service.js:231](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/service.js#L231>)至247包含 CHILD_WRITES、当前绑定 task/attempt、目标责任及 submit attempt 限制。[engine.js:559](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L559>)至561的 authorize 对带 commandId 的真实 user-only 动作直接返回；它不等价于完整服务边界。[service.js:515](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/service.js#L515>)也确实可以从真实命令形成 user 来源。

具体反例：在已绑定专家子会话中，真实用户 command 的 checkpoint_decide 满足 engine.authorize 的 USER_ACTIONS 分支，却仍被 service.assertChildWrite 的 CHILD_WRITES 限制拒绝。仅保证 actor/commandId 可信或仅调用 engine.authorize，不足以给出正确 actorAllowed/userCommandAvailable。类似地，不能跳过被新 attempt 替代的 binding 或 submit_task 的绑定 attempt 校验。

影响与限度：风险是未来读取投影错误展示权限，不是已发生产品越权；实际写端仍会拒绝。当前全包已承诺复用可信 binding 和原权限，因此此处属于把已有规则写进实施归属与用例的澄清，不要求改变权限方向。

最小修订：在 Trusted Context/Common Prefix 表明确：先由 service 所有的同源纯 child-scope 判定应用 assertChildWrite 等价限制，所有 source 均受 binding 限制，再组合 engine.authorize；依赖尚未提交 data 的权限部分只检查已知共同前缀并保留输入边界。不要直接调用写入口、伪造 data 或给 child 借用真实 user 权限。

验证建议：V-03 增加 bound child+真实 user command 的 checkpoint/整体动作拒绝、stale binding、其他 task/attempt，以及当前自身允许动作的正例；在同一 r/可信上下文/完整合法提交数据下与真实 Service 入口的 code 和权限结果对照。

### IDEEP-02 — advance_stage 公共前缀应明确也允许 waiting_confirmation

Severity: 低／非阻塞 should-fix：表格状态写精确

设计证据：[03-class-design.md:86](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/implementation-design/03-class-design.md#L86>)写“active且无重评”，容易被当作只允许 status===active。

源码证据：[engine.js:1159](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L1159>)实际允许 ['active','waiting_confirmation']，[engine.js:1163](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L1163>)会复用当前 pending/deferred checkpoint，而不是拒绝 waiting_confirmation。

具体反例：阶段已 waiting_confirmation、当前报告/证据完整且不存在其它阻塞时，再次 advance_stage 可以返回既有 checkpoint。若按表格字面重写 active-only 条件，readiness 会给出实际写端没有的 STAGE_BLOCKED。

影响与限度：本包同时要求以原共享 guard 为权威，因此没有证明实施者会复制错误条件；但精确状态表是本实施设计的任务，宜消除该歧义。

最小修订：仅将表格改成 active/waiting_confirmation 且无重评，并写明可复用既有 current checkpoint；保持既有源 guard、短路顺序与不在查询创建 checkpoint 的约束。

验证建议：V-02 加 current waiting_confirmation+完整报告的读取/真实 advance 对照，并断言真实写复用 checkpoint，readiness 本身不新增 checkpoint/事件。

## Complete-Scope Assessment

需求与方向：八文件把 S1/S2/S3、需求A-H及原D/SIM复核分别映射到P/V矩阵。[01-problem.md:15](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/implementation-design/01-problem.md#L15>)至17区分用户可交付结果与不拥有职责；[06-implementation-plan.md:29](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/implementation-design/06-implementation-plan.md#L29>)至38覆盖空态、submitted/accepted、重评、未知执行、人工决定、历史/当前分离、未集成交付以及可访问性。有效分子继续 noActiveAttempt→assertTaskAccepted，未以Team/Workflow完成或trace.current代替验收。未发现重开已采纳方向的必要。

公共业务前缀与Host边界：[03-class-design.md:94](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/implementation-design/03-class-design.md#L94>)结合[04-runtime-flow.md:29](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/implementation-design/04-runtime-flow.md#L29>)明确只保持原业务 guard 内顺序，不声称预测先执行的Git/真实目录/跨工程互斥首拒绝。该限定与上游业务前置/hostChecks分离相容：[service.js:295](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/service.js#L295>)确实在complete/deliver内核之前做Git观察，[runtime.js:143](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L143>)也在预约前观察目录。读取可报告已知业务blocked，同时标明尚未执行Host；不得把它描述成整个真实写链路的第一错误。V-02使用core/contracts的共同业务前缀对照，而V-03/05另测Service/Host，范围清楚；不将此作为方向矛盾。

输入边界与错误保真：[03-class-design.md:83](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/implementation-design/03-class-design.md#L83>)至91分别列submit、review、report、checkpoint和交付的未知输入位置；checks解析前停止，未默认accepted/approved、全成果或最后attempt。原[engine.js:1066](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L1066>)至1081及[engine.js:1183](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L1183>)至1196支持这些分支边界。严格引用预核在布尔封装之前，且[03-class-design.md:100](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/implementation-design/03-class-design.md#L100>)明确不插到所有旧写动作之前改变原错误顺序。原[engine.js:95](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L95>)、[engine.js:250](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L250>)的吞错行为确实要求单独处理；[03-class-design.md:98](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/implementation-design/03-class-design.md#L98>)至102与V-04区分内部必需引用、正常过期/合法无report、无关历史可选引用，足以作为后续实现合同。闭包覆盖仍须真实故障行证明，方法名存在不能证明已完成。

可信上下文与并发：单r、同步相关attempt枚举、readRunFacts标量复制、managedCancel bool/unknown、当次actorScope与公共audience分开，均有明确owner。[runtime.js:368](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L368>)与[engine.js:585](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L585>)至592支持新leader、原parent和真实user的实际cancel条件；原parent若已非leader不能绕过外层。[04-runtime-flow.md:31](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/implementation-design/04-runtime-flow.md#L31>)特别禁止把同revision的多页权限当成同一次观察：只拼业务facts，旧页actions标旧并禁用，进入对象重读。不存在以revision永久缓存权限的设计承诺。IDEEP-01补明服务child边界后，原权限路径更易逐项验收。

只读、预算和依赖方向：service选共同整行集、冻结外层元数据、同时测最终Agent与HTTP，[03-class-design.md:71](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/implementation-design/03-class-design.md#L71>)已包含HTTP text字段二次JSON转义。原[index.js:33](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/index.js#L33>)及[tools.js:139](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/tools.js#L139>)证实这项预算不能仅测内部result。[02-code-topology.md:53](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/implementation-design/02-code-topology.md#L53>)及58允许service仅import tools纯clip/serializer；当前tools只import contracts、函数无Service实例或注册副作用，因此该单向技术依赖有限且无环，不是必须重拆模块的缺陷。若未来tools增加反向依赖，包内已有回到同模块小范围重定位的触发条件。单行/外层超限失败、完整行与nextOffset一处决定、view优先分流同schemaVersion旧insight，均有可执行验证边界。

S2历史与精确导航：[03-class-design.md:106](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/implementation-design/03-class-design.md#L106>)至121定义唯一insight生产点、受控标量/refs及各类型位置，不为历史回填当前名；[events.js:52](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/events.js#L52>)保存当时before/after，[store.js:403](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/store.js#L403>)保持seq分页。源[client.src.js:3105](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/client.src.js#L3105>)、[client.src.js:3164](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/client.src.js#L3164>)证实reports内已有Issue/decision；[client.src.js:3180](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/client.src.js#L3180>)有workspace/integration；artifact/attempt/report已有exact-ID查询（[engine.js:457](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L457>)）。criterion/verification、relation等新增精确聚焦被明确标为拟议，未冒充已存在。当前onNavigate仅tab/scope的缺口由新targetRef/helper补齐，V-07逐类真实对象/失链证明，属于计划中的实现而不是本轮产品缺陷。

切片和生命周期：[06-implementation-plan.md:16](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-tracking-experience/implementation-design/06-implementation-plan.md#L16>)至23将S3守卫/传输/旧视图消费先分层，S2独立，S1只消费S3；导航共享块先指定唯一写者和接口，再由其他Story扩展同一映射，不暗加S2整体为S1前置。AbortController/generation、返回焦点/滚动、迟回丢弃、旧Host不可用和读后CAS/未知回执边界在04/05有落点。不新增数据库、后台worker、权限缓存、路由服务或执行状态，回退也不抹除历史和未停止责任。

## Coverage And Applicability

已按multi-lens-design-review完整基线筛查CQ-01..CQ-12、AQ-01..AQ-11，以及项目既有边界。以下覆盖是本次独立检查，不以作者自查表代替：

| 维度 | 本次核对结果 |
|---|---|
| design_quality | 检查职责、合同、信息隐藏、状态与错误顺序；两项非阻塞明确性建议，其余与源码相符。 |
| over_engineering | 比较既有query/guards/schema/serializer/导航与新增纯局部接缝；独立view、一次预算、单生产者有必要，无新框架/注册表/持久模型。 |
| boundary_contracts | 检查可信actorScope、绑定、commandId、managedCancel及HTTP/Tool形状；IDEEP-01明确现有child门禁。 |
| topology_readiness | 文件/符号/owner/test seam和禁依赖已给出，拟议名与现有名分列；service→tools纯导入无当前循环。 |
| control_lifecycle | 单r/同步段/请求memo、动态权限、分页、写时CAS、未知attempt责任与原用户决定通道已区分。 |
| failure_recovery | 结构失败/业务blocked/历史退化三层、单行超限、旧Host与显式重读、原requestId和无迁移回退有具体路径。 |
| verification_observability | V-00..09具输入、反例、oracle和生产测试接缝；运行事实、故障行、实际wrapper及真实UI分层，不以资料校验冒充产品通过。 |
| implementation_readiness | 可按P1/P2/P3逐层验证，P4独立/P5消费；正式Task/workspace/用户确认后置，非本轮授权。 |
| artifact_chain | 八文件与上游需求/DR/已关闭发现映射完整，原历史结论未被覆盖，资料完成与实现/验收保持分开。 |

有依据的N/A：新增继承层次/C++资源复制、分布式提交补偿、新数据库迁移、新ACL、新长期进程清理，因本包没有这些变化；不因此省略JS并发、权限或资源预算。

## Accepted Risks And Verification Limits

- 新行为V-00..09均按planned/not run处理；未运行新API、A-H、性能、真实Host/模型/desktop或新安装。当前文件/方法存在只证明实现接缝可选。
- 大聚合和深依赖仍需V-09测时间/内存；请求内索引/memo、16MiB上限和limit均不证明O(limit)或SLA。
- managedCancel无持久版本，通知/重读与点击重查只保证当次观察，不承诺读取后状态不变；跨页facts/权限区别已有合同。
- 引用预核不能只跑一条损坏fixture宣称全闭包覆盖；需保留V-04列出的task/stage/依赖/artifact/report/checkpoint及正常过期对照。
- S2各类型精确聚焦与S1键盘/返回必须经真实页面验证；VM helper只证明生产helper逻辑，不能代替挂载与视觉。
- 资料级八文件/128链接/51行锚点/15标题锚点与errors0、原附件warnings14为任务/作者提供的既有机械证据；本审阅未重跑它们，也不将其视为独立语义或产品验证。

## Evidence Receipt

执行了source-inventory和上述目标/上下文source-read；最终对快照全部44文件与35条完整原始读取回执调用helper导出的同一checkSourceEvidence（内存，不写临时证据文件）。status=ok、source_identity_verified=true、semantics_verified=false、gaps=[]。快照身份验证不能自动证明评审语义；结论由上文逐项源码推理承担。无漂移、无formal gate或用户批准声明。

```json
{
  "sourceCheckMethod": "helper exported checkSourceEvidence (same checker as source-check CLI)",
  "sourceCheck": {
    "status": "ok",
    "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
    "source_identity_verified": true,
    "semantics_verified": false,
    "gaps": []
  },
  "sourceReadReceipts": [
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": ".changes/keystone-tracking-experience/implementation-design/README.md",
      "sha256": "sha256:fa53bff8c5e5fd4ac248481dfcc9a0d4f2e10e2bf52a6ba92b8a7b60712695d7",
      "start_line": 1,
      "end_line": 46
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": ".changes/keystone-tracking-experience/implementation-design/01-problem.md",
      "sha256": "sha256:afa33aa05037a79440a920eb0ba74fa6b3ca0ffbd67be09e09afaa7940ab2ab0",
      "start_line": 1,
      "end_line": 58
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": ".changes/keystone-tracking-experience/implementation-design/02-code-topology.md",
      "sha256": "sha256:abeefcda40194751f426837efad318a9987f1f92cbacb4f8f9581e3d8a58aa3e",
      "start_line": 1,
      "end_line": 62
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": ".changes/keystone-tracking-experience/implementation-design/03-class-design.md",
      "sha256": "sha256:42c78d0615363907aadcabdef0420a859c433ce9a39bdb77ade1c5315872824b",
      "start_line": 1,
      "end_line": 130
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": ".changes/keystone-tracking-experience/implementation-design/04-runtime-flow.md",
      "sha256": "sha256:5c10e7c05bbf0727bc10eae089975161ec7e05b60aa4bc63612e849496f7e925",
      "start_line": 1,
      "end_line": 93
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": ".changes/keystone-tracking-experience/implementation-design/05-error-model.md",
      "sha256": "sha256:e3663a109b46e432a2e18f8e53aba6b776f0dae921469e3d04b8acf72f35290e",
      "start_line": 1,
      "end_line": 52
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": ".changes/keystone-tracking-experience/implementation-design/06-implementation-plan.md",
      "sha256": "sha256:27f1d8e2c901ca77c66a57f79c15e82642a4f7525880e4edd69f083bbf1cbd04",
      "start_line": 1,
      "end_line": 63
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": ".changes/keystone-tracking-experience/implementation-design/07-constraints.md",
      "sha256": "sha256:fa086c5f8bf79c1e022da6dedcabde3d9c8073c52ea11835f441d66ae6f2e932",
      "start_line": 1,
      "end_line": 72
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": ".changes/keystone-tracking-experience/design.md",
      "sha256": "sha256:4491e2178c660b5e65bcdcb817454c9c04a1a6f1814b1382661186ae813e47fa",
      "start_line": 50,
      "end_line": 133
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "src/engine.js",
      "sha256": "sha256:c7b79a69257b54cceaa3f3abe518ef5d96a2c4b56e93b837a3bff578730801bd",
      "start_line": 540,
      "end_line": 646
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "src/service.js",
      "sha256": "sha256:6172c24cbfaacab093a7a0fe4980085603ee82698624f3f61e4c459dfd63ad55",
      "start_line": 184,
      "end_line": 247
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "src/service.js",
      "sha256": "sha256:6172c24cbfaacab093a7a0fe4980085603ee82698624f3f61e4c459dfd63ad55",
      "start_line": 278,
      "end_line": 413
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "index.js",
      "sha256": "sha256:993a14e1531d0cbdc69b8c1ef78a2ffb3da60a4b2ca8a9f50d88b95c39e345c7",
      "start_line": 1,
      "end_line": 70
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "src/tools.js",
      "sha256": "sha256:34faf4006e2baaebc47c4c990659ef1969777fdfcf9299675fa290aeb48e17ff",
      "start_line": 1,
      "end_line": 169
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "src/tools.js",
      "sha256": "sha256:34faf4006e2baaebc47c4c990659ef1969777fdfcf9299675fa290aeb48e17ff",
      "start_line": 239,
      "end_line": 267
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "src/runtime.js",
      "sha256": "sha256:7c4810081b44592c9cbb9e129673f6e00a1ee5abc1402699d9ae0bbaa229f3b5",
      "start_line": 115,
      "end_line": 206
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "src/runtime.js",
      "sha256": "sha256:7c4810081b44592c9cbb9e129673f6e00a1ee5abc1402699d9ae0bbaa229f3b5",
      "start_line": 368,
      "end_line": 410
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "client.src.js",
      "sha256": "sha256:7dba264278c7ba36856a9dc5687f9d7e07421ea601969d02dda33bb44ddbe218",
      "start_line": 3099,
      "end_line": 3203
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "client.src.js",
      "sha256": "sha256:7dba264278c7ba36856a9dc5687f9d7e07421ea601969d02dda33bb44ddbe218",
      "start_line": 3748,
      "end_line": 3825
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "client.src.js",
      "sha256": "sha256:7dba264278c7ba36856a9dc5687f9d7e07421ea601969d02dda33bb44ddbe218",
      "start_line": 4078,
      "end_line": 4125
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "src/engine.js",
      "sha256": "sha256:c7b79a69257b54cceaa3f3abe518ef5d96a2c4b56e93b837a3bff578730801bd",
      "start_line": 23,
      "end_line": 328
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "src/engine.js",
      "sha256": "sha256:c7b79a69257b54cceaa3f3abe518ef5d96a2c4b56e93b837a3bff578730801bd",
      "start_line": 879,
      "end_line": 889
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "src/engine.js",
      "sha256": "sha256:c7b79a69257b54cceaa3f3abe518ef5d96a2c4b56e93b837a3bff578730801bd",
      "start_line": 1011,
      "end_line": 1201
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "src/engine.js",
      "sha256": "sha256:c7b79a69257b54cceaa3f3abe518ef5d96a2c4b56e93b837a3bff578730801bd",
      "start_line": 1379,
      "end_line": 1472
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "test/host-actions.test.js",
      "sha256": "sha256:407b7861ca06e7de9cbb90cf105c4472a9e0684cd8ef7f3f1195082aa4794d20",
      "start_line": 1,
      "end_line": 75
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "test/client-data.test.js",
      "sha256": "sha256:4fcd5627a86a919cdc6f40bd6849161012eec623202276b82c0681b6f2154302",
      "start_line": 1,
      "end_line": 61
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "test/service.test.js",
      "sha256": "sha256:0db86abe9718db22c90e3a5653f48431200c5b59d3ad2d88693708e8f75a3023",
      "start_line": 299,
      "end_line": 354
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "src/contracts.js",
      "sha256": "sha256:22248fabe1c81b97dfc4fff81e92b48b4b9f072e35e27a2755eb9cc26abb4e48",
      "start_line": 260,
      "end_line": 290
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "src/engine.js",
      "sha256": "sha256:c7b79a69257b54cceaa3f3abe518ef5d96a2c4b56e93b837a3bff578730801bd",
      "start_line": 430,
      "end_line": 461
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "src/insight.js",
      "sha256": "sha256:fa42c04b8147e5bfe56cf7554bb99d54e053ea9095e8ee2b8ba2dc7587f3584a",
      "start_line": 1,
      "end_line": 98
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "src/service.js",
      "sha256": "sha256:6172c24cbfaacab093a7a0fe4980085603ee82698624f3f61e4c459dfd63ad55",
      "start_line": 420,
      "end_line": 449
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "src/service.js",
      "sha256": "sha256:6172c24cbfaacab093a7a0fe4980085603ee82698624f3f61e4c459dfd63ad55",
      "start_line": 497,
      "end_line": 519
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "src/events.js",
      "sha256": "sha256:85f38b1954845bfaa757a11d7d733fcda8c3401c8933aef6593f965e7e363e78",
      "start_line": 1,
      "end_line": 61
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "src/store.js",
      "sha256": "sha256:5721852d9a944ae3d6c77c16d0cbd5e241a2e4f0dbc68a258deb652692520297",
      "start_line": 33,
      "end_line": 81
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:5bb74cc5d2ac402346f0d940fa83115cd6418bebae2ce90c411fe88b0683edc0",
      "path": "src/store.js",
      "sha256": "sha256:5721852d9a944ae3d6c77c16d0cbd5e241a2e4f0dbc68a258deb652692520297",
      "start_line": 403,
      "end_line": 415
    }
  ]
}
```
