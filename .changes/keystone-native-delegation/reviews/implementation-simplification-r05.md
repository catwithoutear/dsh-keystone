---
artifact: review-round
status: draft
tags: [review]
description: "真实收尾signal默认与严格夹具独立简化"
---
# implementation-simplification Review Round 5

## Decision

`READY_WITH_NOTES`，仅指本次七个 target 的源码/测试/文档 delta 已完成独立普通简化与一致性审阅。未确认新增阻塞缺陷，也未找到保持相同不变量的实质更小实现。默认参数、严格 state seam、两项回归和原 queue wrapper 的参数转发均建议 `VERIFIED_KEEP`。该结论不是全实现“已最简”的证明。

**真实端到端仍是 failed；旧 live holder 仍 unknown。** 新修复尚无安装后真实成功/取消复验，旧责任尚未重核；这些是后续实施准入的实质缺口，不因本报告或 390 项绿测而关闭。正确的模型 JSON、Task submitted、Team 完成都不等于实际停止或工程验收。本次未操作旧 Host、工程状态、profile、安装、取消、核对、派发或 commit。

## Findings

| ID | Severity | Resolution |
|---|---|---|
| 本次新增代码缺陷/实质简化机会 | 无确认项 | `VERIFIED_KEEP`，逐块更小候选与最强保留理由见 C-1～C-7；不提出仅缩短字符的改写。 |
| 已知真实 E2E 缺口（非新发现） | blocking for implementation admission | 保留 issue-f176d450 / 旧 attempt unknown；由 lead 后续真实处置与复验，本轮不关闭、不代填验收。 |

## Scope And Authority

Timeline=`tree-360b57504c26abfd`；task=`runtime-signal-reviews`；Team=`task-31`；reviewer=`agent-7`。已 get/claim 后执行，普通独立 review、`edit_authorized=false`，未启动 formal review-run。沿用已加载 simplify、multi-lens-review、review-packet-gate、workflow-control、dsh-doc 及实际读取的 minimal-implementation reference；旧 r01～r04 未变部分不重开。

本轮实测 cwd/codeRoot=`/home/scutech-yyh/WORKSPACE/harness/dsh-keystone`，branch=`test/managed-model-e2e`，显式 base=HEAD=`15e237a5ecdafa98915e5760cbf903263f835b54`；因此没有新增 base..HEAD 提交区间，本次是该基线上的 worktree delta。snapshot_digest=`sha256:c4f0cdb53640fd63edd80b195d900e0cc7c8ece97645b20952e6cd4cae2777a4`，没有以旧轮 hash 代替当前身份。

完整七 target：生产 [Runtime](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js)、[宿主夹具](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js)、[委派测试](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js)，以及 [CHANGELOG](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/CHANGELOG.md)、[verification](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/docs/verification.md)、[Native change README](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/README.md)、[Task003](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/tasks/slice-003-live-managed-model-e2e.md)。完整 diff 与 snapshot source-read 均已对照，包含 Task003 全文和 queue wrapper 的一行变化，未仅检查生产默认参数。

唯一写入是本报告，保留原 description；未编辑源码、其他报告、索引或历史证据。未触碰既有 demo、本机配置、SDK 或数据库；本轮验证只运行临时 fixture 与不访问 live Host 的本地纯对象断言，没有新建遗留脚本或临时归档。

不变量：SDK 的被动 state 读取始终收到真实 AbortSignal；省略/显式 undefined 时获得新读取信号，显式 caller signal 保持对象与取消原因；不借已经 abort 的执行 controller 去核对停止。原 result/dispose 证明、holderSettled 限定、epoch、parent/cwd、后代、队列/活跃实例、cursor、最后 turn/end、输出提取、两次稳定快照和最终同步事务全部保留。不能用“有输出”推断已经停止，不能为消除 unknown 而放松写责任。

## Unit Inventory

| Unit / block | Purpose and necessity | Disposition / evidence |
|---|---|---|
| [coldSnapshot 默认参数](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L419) | 单一边界将缺省 signal 转成新的 passive-read AbortSignal，不改显式参数 | essential；keep C-1/2 |
| [settle 的两次 undefined 调用](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L309) | 原 holder 已等待 result/dispose 后执行两次被动证明，保存前后核对 | unchanged final consumers；keep C-1/3 |
| [reconcileOne 两次显式 signal 调用](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L480) | 外部读取取消贯穿第一次/最终核对，不被默认值替换 | unchanged consumers；keep C-2/3 |
| [fixture state 参数与 instanceof 断言](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js#L142) | 将公开 SDK 必填真实 signal 合同变为 seam 约束，补旧夹具漏检 | essential；keep C-4 |
| [fixture throwIfAborted](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js#L144) | 与 SDK passive read 的取消检查一致，不只检查对象存在 | essential；keep C-2/4 |
| [正常回归 setup/instrumentation](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L71) | 当前 nativeShape、真实 writer、Team 和 state 参数原样转发 | essential setup；keep C-5 |
| [正常回归的两次 signal / execution signal 隔离断言](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L88) | 两快照都到达严格 API，收到未取消的读取信号且不借 execution signal | essential boundary observation；keep C-2/5 |
| [正常回归 persisted output / submitted / Team / holder / listeners](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L91) | 核对真实 SQLite/输出 bytes/现有回收，非只数调用 | essential final consumer；keep C-3/5 |
| [显式取消回归 cold reserve / native finished setup](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L101) | 创建 previous-host 的已结束原生输入和真实写责任，避免 epoch guard 抢先掩盖取消 | essential setup；keep C-2/5 |
| [显式取消的相同 reason/object 与 reconcile](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L123) | 直接 coldSnapshot 拒绝相同原因，reconcileOne 原样收到取消 | essential；keep C-2/5 |
| [unknown/endedAt/output/诊断/WORKSPACE_BUSY 断言](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L130) | 被取消的核对不释放原 writer，也不派发第二个 child | essential final consumer；keep C-3/5 |
| [原 queue wrapper 的 request,signal 转发](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L219) | 注入 parked queue 前合法调用原 state，避免负例因缺参而假绿 | essential one-line seam repair；keep C-6 |
| [CHANGELOG Fixed 一行](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/CHANGELOG.md#L17) | 准确描述源码修复及 caller 取消/停止守卫保留 | essential doc delta；keep C-7 |
| [verification 新段](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/docs/verification.md#L26) | 正确成果、真实收尾 failed、局部红/候选绿和 live 剩余分别记录 | essential evidence boundary；keep C-7 |
| [Native README checkpoint 一行](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/README.md#L29) | 指向阻塞及未满足准入，不把旧 caller 修复等同本次生命周期修复 | essential index/consumer；keep C-7 |
| [Task003 全 68 行](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/tasks/slice-003-live-managed-model-e2e.md#L1) | 原验证边界/步骤、产出、失败假设、task-29 小修授权/范围、临时目录归属与恢复条件 | essential full new artifact；keep C-7 |

## Capability Comparison Evidence

### C-1 — 默认参数是所需操作的直接表达

这条生产行解决的操作是“在 coldSnapshot 入口补齐 state 必填 signal，并沿用该读取信号；调用方不提供时才创建”，不是“延长执行”或“宽免停止证明”。当前公开 [SessionController.state](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-api-session-controller/src/index.ts#L578>) 必填 `signal: AbortSignal`，实际 [state read](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-api-session-controller/src/state/controller.ts#L134>) 直接 `signal.throwIfAborted()`，并将同一 signal 用于历史 observation。相比之下，公开 [Subagents.listDescendants](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-subagent/src/index.ts#L427>) 的 signal 可选；这解释了为什么较早一层未报错、到 state 才暴露，而不是 subagents 的兼容问题。

实际比较的小候选：

| Candidate | Same-invariant comparison | Decision |
|---|---|---|
| 保留 undefined，捕获 SDK TypeError 后继续或改为宽松状态 | 必填合同仍未满足，错误类型可能来自其他原因；不能把未读成无活动 | reject |
| 仅在 controller.state 调用点补新 signal | 当前 SDK 下可成立，显式 signal 仍能转发；只是把相同默认表达式移到下游，其他可选读取继续 undefined，没有减少创建、调用或控制流 | viable alternative placement; current entry is clearer |
| 在 settle 两个调用点各 new controller，再补未来其他缺省调用者 | 当前至少重复两次创建表达式，其他 reconcileOne 的可省略路径仍需决定；分散同一适配 | current default is smaller |
| 函数体 `if (signal === undefined) signal = ...` | 有效输入上等价，但多一条显式分支，默认参数已经表达同条件 | keep current |
| `signal ??= ...` / `signal ||= ...` | typed AbortSignal 输入下并未减少工作，还会改变 null/其他非法输入的处理；没必要扩大归一化范围 | keep current |
| 共享一个模块级 signal / 新 helper、signal manager、缓存 | 增加跨调用寿命/命名/状态；本轮没有跨快照共享身份或额外取消所有者的需求 | reject unnecessary scope |
| `AbortSignal.abort()` / timeout 信号 | 前者开始即取消；后者引入未经要求的计时取消，不是“默认未取消读取” | reject |
| `AbortSignal.any([])` | 当前 Node 中实际断言可产生未取消 signal；字面更短但没有合并源，未减少分支、状态或公共能力数量，反而隐去“创建独立读取信号”的直观意图 | equivalent spelling, not a material simplification |

所选 `new AbortController().signal` 是当前 Node/SDK 原生已有能力，不新增依赖或产品 API；该一行没有配置、缓存、模型、数据结构或持久字段变化。这里的 keep 是对操作与可读性的比较，不声称不存在其他等价 JS 写法。

### C-2 — 显式取消必须原样保留，执行取消不能替代读取取消

默认参数只在 missing/undefined 时求值。显式传来的 signal 不被替换，已取消 signal 的 reason 仍由 SDK 检查原样抛出。新负例不是简单看 `.aborted`：先有真实 SQLite writer 与已结束原生输入，再直接 coldSnapshot 验证同一 Error reason、经过 reconcileOne 后检查所有传入对象均为 caller.signal，最终 unknown/endedAt=null/无 outputUri/保留 running Task/第二 writer WORKSPACE_BUSY。

候选无条件 `signal = new AbortController().signal` 会抹掉 caller 已发出的取消；候选把 `record.controller.signal` 填入两个 settle 调用，会在已经取消执行时使“证明执行已经停止”的读取立即失败。执行 signal 表达停止请求；被动读 signal 表达是否继续本次核对，两者不是同一寿命。

本审阅另用无 live 副作用的纯对象 seam 直接调用当前实际 `KeystoneRuntime.prototype.coldSnapshot`：两个 undefined 调用实际捕获不同、未取消的 AbortSignal；第三个调用捕获原先已取消的 caller.signal，并抛回同一 reason。不是仅把候选表达式放在独立函数里测 JS 默认参数。此补充不绕过生产守卫释放真实责任，seam 在 state 处主动终止，从未访问真实 Session。

### C-3 — 最终消费链与停止 guard 没有被 signal 修复缩减

实际 source-read 的路径是：activation.result→validation→原 activation.dispose→第一次 coldSnapshot→outputRecord→第二次 coldSnapshot→assertStableSnapshot→无 await 的 _settle_attempt 事务→Team finish。coldSnapshot 仍核对 child 非空、同 epoch 必须有本 holder 的 result/dispose 证明、后代无活动或诊断且数量受限、controller 存在、所有 session 不 active/running/queue/pending、真实 parent/cwd、继承事件边界、最后 turn/end 后没有新工作、cursor 与被动 state 同版、结束原因与实际 assistant output、最终无 live instance。observation 仍在 finally dispose。

reconcileOne 继续转发 caller signal 两次，稳定性/最终实例 guard 和同步 settle 边界不变。失败仍追加 unknown；Workflow passive proof 失败仍保留 cleanupFailure/holder。不能为了让模型有结果就删双快照、epoch、queue、cursor 或 instance 检查，也不能把 holderSettled 的默认值改为 true。

最强删减候选是“result/dispose 已经完成，删 passive proof 或只读一次”。当前公开 Workflow 组合可能吞 child disposal 失败的既有证据未变；两次 snapshot 防止 output 保存期间事实改变。这次只补必填参数，不能借机撤掉旧证明。自跑 F1 的 disposal、queue、descendant、缺 controller、cursor、instance、cold recovery 和 late cancellation 路径仍保守 unknown 或精确完成。未据此重审旧 r01～r04 全范围。

### C-4 — 严格 fixture 应暴露合同，不应替产品补信号

旧 fixture 的 state 仅解构 request，即使产品漏 signal 也能“读取成功”。新 seam 加必填第二参数、真实 AbortSignal 断言和 throwIfAborted，使正常读取及取消读取都遵守本次相关 SDK 合同。fixture 的 assert 让缺参数错误定位明确；throwIfAborted 则保留取消行为，删任何一个都会缩减测试所验证的边界。

候选 fixture 自带 `signal = ...` 会掩盖产品遗漏；候选 `signal?.throwIfAborted()` 又容许漏参；候选只校验 truthy 无法拒绝错误形状；只 instanceof 不执行取消检查会让 canceled read 被当作成功。产品 default 与 fixture strict 各在不同边界，不能合成“双方都容错”。

这是 required-argument 与 abort behavior 的小范围忠实 seam，不是完整 SDK state 实现。SDK 本身不要求通过同一个断言函数报出同样文本；它还有真实持久读、上下文和 live/historical 竞争。fixture 在 native JS realm 中作 instanceof 检查，不作为跨 realm 合同的新产品限制。

### C-5 — 两项测试验证相反的不变量，不能压成单个 happy path

正常 case 观察两次 state 实际到达、每个 signal 真实且未取消、都不等于 execution signal，实际 outputUri bytes 与 child output 一致；attempt completed/endedAt、Task submitted、Team completed、零 holder 与零监听同时成立。显式取消 case 则验证原 signal/reason、unknown/endedAt null/无输出、写责任仍忙、没有第二 child。这是修复“缺省应可核对”与保护“显式取消不可被吞”两条相反分支。

候选仅断言 `attempt.status === completed` 会漏双快照、错误结果来源或 holder 泄漏；仅断言 canceled signal 字段相等会漏错误释放 writer；把两个 test 合在一个共享 controller 场景会增加先后状态依赖。当前两个本地 instrumentation wrapper 原样转发 request/signal，分别收集参数，没有改生产调用、重新实现 settle 或加全局 fake。setup 保留在各测试，未为 2 个 case 新建抽象工厂。

正常测试仅通过参数断言证明 signal 不借 execution controller，不显式断言“两次读取对象彼此不等”；源码的默认参数与本审阅额外实际方法调用已核实每次默认分配。没有把一项未写出的 test assertion 说成已存在。

### C-6 — queue wrapper 一行转发是必需配套，不是顺手改旧范围

原 F1 queue wrapper 给 state 返回值加 parked queue。strict seam 后，如果它只写 `state(request)`，会在设置 queue 前因 signal 缺失失败；该负例只断言 unknown/未提交/监听清理，可能因错误原因仍然绿。现在 `async (request, signal) => ({ ...await state(request, signal), queue: ... })` 使原 controller 先收到合法参数，再验证队列真正阻止释放。

最小候选删 wrapper 会删去 queue guard 覆盖；wrapper 内另造 signal 则断开 caller 取消；宽松化 fixture 则恢复根因漏检。只接受并转发已有参数的这一行是最小必要适配，没有扩大旧测试目的或改停机逻辑。F1 负例的原断言没有新增逐原因文本检查，本轮依据实际源码数据流与聚焦执行确认该 seam；不夸称这些旧负例已在真实 SDK 中逐一运行。

### C-7 — 文档/原始材料的一致性与阶段区别

已读 [原始输入](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/live-e2e-20261119-input.json)、[结果 JSON](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/live-e2e-20261119-result.json)、[父验证](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/live-e2e-20261119-parent-verification.json)：字段、nonce、sum 44、排序与绑定相互一致，父记录的 result SHA 与固定 snapshot 一致。这是 lead 留存的真实模型成果核对，本审阅没有重跑模型，也没有以文件存在独立推断真实 child 已停止。

已读 [缺参红测](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/live-e2e-20261119-required-signal-repro.json)：期望 completed 而实际 unknown，diagnostic throwIfAborted，holder retained，exit1。已读 [隔离候选](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/live-e2e-20261119-signal-candidate.json)：只在测试进程 wrapper 补 signal 后双快照/输出/零 holder，exit0。该材料的 remaining 是其 recordedAt 时尚未做源码 patch/review/full regression 的历史事实；不能因后来已有工作树与 root 390 项，就改写它为当前运行成功。

[Task003](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/tasks/slice-003-live-managed-model-e2e.md#L20) 具体区分原只验证阶段与后来独立 task-29 小修，61/68 行记录其授权/实际范围和后续复核。标题/自审中“不改产品”描述原真实验证与隔离候选阶段，不能抽离上下文宣称整个当前 worktree 未改源码。其未完成的收尾/取消/准入检查没有被正确 JSON 或 Team completed 自动勾过；rollback 也未删除真实历史。

[verification](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/docs/verification.md#L26) 和 [README checkpoint](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/README.md#L29) 均保留 E2E failed、旧 unknown、未实装新 signal 修复/取消复验以及不推进三 Story。CHANGELOG 是未发布源码修复记录，没有把旧 c77f63c 安装等同本 worktree 已应用。没有确认跨文档状态矛盾。

[fixture cleanup](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/live-e2e-20261119-fixture-cleanup.json) 明确该记录仅清理已退出红测的已核对临时目录，保留其他目录；不是删除旧真实 holder。本审阅没有执行该清理脚本或接管缓存 oracle。没有必要为了压缩文字而删去这些阶段、归属和证据限制。

## Validation And Coverage

本轮实际独立执行并检查 exit 0：

```text
pwd
git rev-parse HEAD
git branch --show-current
git status --short
git diff --stat
git diff --unified=5 -- src/runtime.js test/host-fixtures.js test/delegation.test.js
git diff --unified=4 -- CHANGELOG.md docs/verification.md .changes/keystone-native-delegation/README.md
node --test --test-reporter=spec --test-name-pattern='required read signal:|F1:|late publication|cold Workflow recovery|Workflow dispose rejection' test/delegation.test.js
```

聚焦共 **13/13 passed，0 failed/cancelled/skipped/todo，5800.441702 ms**；含两个新 case、7 项 F1、两项 late publication/cancel、dispose rejection 与 cold recovery。没有只凭 root 的全量结果认领独立测试。

额外 `node --input-type=module` 直接调用实际 coldSnapshot，在只读 synthetic ctx 的 state seam 主动抛 sentinel，实际输出：

```json
{"actual_method":true,"undefined_produces_new_nonaborted_signal_each_call":true,"explicit_aborted_identity_and_reason_preserved":true,"empty_any_is_available_but_not_a_control_flow_simplification":true,"live_host_touched":false}
```

只补了参数身份/候选比较证据，不代替完整持久化测试或真实 Host 复验。

上游 [unit-r05](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/unit-r05.json) 已通过 frozen helper 读取，解析原始 full-regression stdout 的总计与 counts 相符：390/390，0失败取消跳过，26493.345928 ms。static 18 模块、client-current、28 成员 pack dry-run、whitespace 均 exit0；三个 code/test 的 before/after SHA 相同且匹配当前 snapshot。这里是 lead 的 exact command record，不冒充我再次执行；hash 相同也不能推出语义正确。

| Review dimension | Actual evidence / disposition | Limits |
|---|---|---|
| 正确性/数据流 | mandatory state signal、默认/显式分支、两 snapshot 最终 output 和状态；C-1～3/5 | checked delta；非旧全部功能重审 |
| API/兼容 | Inspect Service 合同 + 当前 ASAR public state/optional descendants；fixture strict；C-1/4 | 未覆盖完整历史 SDK、跨 realm native 实现 |
| 所有权/寿命/并发 | per-call 默认新信号、caller 原样、execution 取消隔离、双快照、最终事务/写锁；C-2/3 | 真实旧 holder 尚未恢复；实际 HMR 矩阵未运行 |
| 错误/安全/责任 | abort reason 保留、未知/持有清理失败与 WORKSPACE_BUSY；guard 未缩减 | 不改记录清 unknown，不把“有结果”当停止 |
| 性能/规模 | 每次缺省只建一个原生 controller，无新 cache/router/timer；同快照内共享 signal | 无规模基准；本轮无新增循环/持久状态 |
| 必要性/公开能力/最小改动 | 默认参数 vs 两处补参/共享 controller/下游默认；两种 SDK signal 合同；C-1/2/4 | 等价短拼写不等于结构简化 |
| 控制流/命名/模式 | 保留 coldSnapshot 单边界；两个测试独立正反目的；queue wrapper 精确转发 | 无不必要 helper/新 API/依赖 |
| 测试/观测 | 13 项独立绿测 + state strict + 原红/候选/390 stdout，最终消费者断言；C-5/6 | F1 原负例不逐条断言诊断文本，native seam 仍受控 |
| 文档/范围/来源 | 4 个文档 target 全 delta + 7 个 live/root 材料；C-7 | 真实运行事实依据 lead 保存记录，未访问当前业务状态重核 |
| UI/Slot/渲染 | 无本次客户端/Slot 代码，生成物 check 仅采信 root exact command | N/A 实现内容；HTTP/Electron 未验证 |

simplify 全部适用维度均覆盖：ordered ladder/shared owner=C-1/2/3；操作级公开能力=C-1/4；数据形状/所有权/寿命=C-2/3；控制流=C-1/3/6；API/命名=C-1/4；重复/局部模式=C-1/5/6；错误/观测=C-2/3/7；测试可读性=C-4/5/6。未以一行代码、函数尺寸、hash 或绿测推断“无须分析”。

**Residual / admission boundary**：修复安装、旧 unknown holder 的真实重新核对/处置、真实成功/取消再验证仍未发生，本轮不能关闭 issue 或推进原三 Story。真实完整模型能力、HTTP/Electron、旧 SDK/Loader/HMR/并发性能矩阵未覆盖。当前 fixture 的 listDescendants 不完全实现真实 SDK 的所有 abort 检查，显式取消在真实 Host 可能早于 state 被拒绝；本测试对 state 的两次调用计数只属于受控 seam，产品同一 signal 转发与保留 unknown 才是所验证不变量。

## Source Identity And Read Evidence

固定 helper：

```text
node /home/scutech-yyh/.agents/skills/review-packet-gate/scripts/review-target-digest.mjs source-inventory --code-root /home/scutech-yyh/WORKSPACE/harness/dsh-keystone --snapshot .changes/keystone-native-delegation/reviews/materials/implementation-r05-source.json --json
node /home/scutech-yyh/.agents/skills/review-packet-gate/scripts/review-target-digest.mjs source-read --code-root /home/scutech-yyh/WORKSPACE/harness/dsh-keystone --snapshot .changes/keystone-native-delegation/reviews/materials/implementation-r05-source.json --path <relative-path> --start <N> --end <M> --json
```

以下为实际 stdout 的 metadata；共同 snapshot_digest 如 Scope；SHA 共同前缀 `sha256:`。较大 batch 被截断的必要语义范围已用单文件 source-read 续读，未以不可见日志充当已审内容。unit 原始 stdout 长字段从实际 receipt 解析出 counts，而非从截断展示猜计数。

| File | Source-read ranges (inclusive) | Whole-file SHA |
|---|---|---|
| [Runtime](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js) | 293–328；326–342；419–500（完整单独续读） | b81b923776080368c8ecf0e68a9968cb6d63ab37abfc9074be6b9025ed18ab3a |
| [fixture](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js) | 137–151 | 529a697e6a775a2b985fb480847c3c249ed799f63908fd2ae3e6480f9368e76f |
| [tests](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js) | 71–141（完整单独续读）；210–239；209–235 | ebf99f4bfc87fe06293b523a5e21c49017c061b7cc4c49b5d444dd884a468f1d |
| [Native README](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/README.md) | 35–51；24–32 | 09f20a0b8651ab5080088f486229934c045f981da1f28ce26069e358eae393d2 |
| [Task003](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/tasks/slice-003-live-managed-model-e2e.md) | 1–68（完整单独续读） | da99a66c858d6010661d0bf1c22998e8da172041ec6a25a7efa0687f953b147e |
| [CHANGELOG](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/CHANGELOG.md) | 1–23 | 7c87ee28aba8e27388f5b8f7a7a3d851e7532f167ad17455aff66d85d6923e4f |
| [verification](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/docs/verification.md) | 1–33；26–36 | eacdebc3d46a060f8fd898c077fa20fdab3492c724c0c3e602f79f202aa47335 |
| [red reproduction](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/live-e2e-20261119-required-signal-repro.json) | 1–13 | 01c1653f550e39e9a0fcf990b319a79c6d6426d182127e628fe15036e8fa0625 |
| [isolated candidate](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/live-e2e-20261119-signal-candidate.json) | 1–12（解析原始完整 JSON 续读） | da7b27df00813119212415b249c9bc5d6c3be3e5db7b963968356229f2ccfb35 |
| [parent verification](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/live-e2e-20261119-parent-verification.json) | 1–40 | c6054e05bc2db6f30199b00d5bb91e96538146ebe32d8a31bf41cb9ff87f79ce |
| [cleanup record](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/live-e2e-20261119-fixture-cleanup.json) | 1–14 | 655a113f3a483c4bc123739e821657b6df7dc765ae363850c1ff8e891b6924ce |
| [input](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/live-e2e-20261119-input.json) | 1–26 | 454866fd6102f7bf2e78c867d6d645e21afe12dcc2e93355ef8e7fea60dc6afc |
| [result](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/live-e2e-20261119-result.json) | 1–20 | b06097bc5707e6bae6c056a141ab7046c4cb679abb920a3871e2a866c345df6c |
| [root checks](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/unit-r05.json) | 1–63；完整 stdout counts 解析续读 | 4c8b6334228a528dcd36b890b5b6706483922a5de7e7977b36e75443432eedf3 |

### SDK / public contract（不纳入 worktree snapshot）

先 `cordis_inspect_list`，再以其真实 manifest 调用 Host Service.listService(sessionController)。实际通过 read tool 阅读当前安装的公开合同/相关实现：

- [SessionController](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-api-session-controller/src/index.ts#L568>) 568–589，state 的 mandatory signal。
- [State read](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-api-session-controller/src/state/controller.ts#L124>) 124–158，直接 throwIfAborted 与历史读取转发。阅读内部实现用于核对公开行为，产品未调用 private readState 或 protected API。
- [Subagents](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-subagent/src/index.ts#L417>) 417–436，listDescendants 的 optional signal。

不把这些 SDK 文件冒充 frozen worktree target，不宣称其他版本逐字身份或所有原生行为已验证。

## Original Material Receipts / Final Check

以下由最后真实 source-read 返回自动写入，保存 metadata+lines，并调用 helper 导出的 checkSourceEvidence 核对 snapshot 与 material。identity 结果与上文语义判断分开：check 不会替 reviewer 证明停止或准入。

最终补读切片的完整 metadata+lines（前文其他读取范围仍保留）：

```json
[{"format":"review-source-read","snapshot_digest":"sha256:c4f0cdb53640fd63edd80b195d900e0cc7c8ece97645b20952e6cd4cae2777a4","path":"src/runtime.js","sha256":"sha256:b81b923776080368c8ecf0e68a9968cb6d63ab37abfc9074be6b9025ed18ab3a","start_line":419,"end_line":434,"lines":[{"number":419,"text":"  async coldSnapshot(attempt, signal = new AbortController().signal, holderSettled = false) {"},{"number":420,"text":"    ensure(attempt.childSessionId, 'RUNTIME_UNCONFIRMED', '没有真实子会话身份，不能核对空身份。');"},{"number":421,"text":"    ensure(holderSettled || attempt.runtimeEpoch && attempt.runtimeEpoch !== RUNTIME_EPOCH, 'RUNTIME_UNCONFIRMED',"},{"number":422,"text":"      '同一宿主进程内失去 activation 句柄不证明整次执行已结束；请继续核对或显式停止。');"},{"number":423,"text":"    const descendants = await this.ctx.subagents.listDescendants(attempt.childSessionId, signal);"},{"number":424,"text":"    ensure(!descendants.some(row => row.kind === 'diagnostic' || row.activity === 'running'),"},{"number":425,"text":"      'RUNTIME_UNCONFIRMED', '执行后代仍活动或存在无法核对的分支。');"},{"number":426,"text":"    const identities = [attempt.childSessionId, ...descendants.filter(row => row.kind === 'child').map(row => row.id)].sort();"},{"number":427,"text":"    ensure(identities.length <= 100, 'RUNTIME_UNCONFIRMED', '后代较多，需要分开核对，未推定整次运行已停止。');"},{"number":428,"text":"    const controller = typeof this.ctx.get === 'function' ? this.ctx.get('sessionController') : this.ctx.sessionController;"},{"number":429,"text":"    ensure(controller, 'RUNTIME_UNCONFIRMED', '宿主没有被动队列核对能力，继续保留未知状态。');"},{"number":430,"text":"    const stamps = [];"},{"number":431,"text":"    for (const sessionId of identities) {"},{"number":432,"text":"      const state = await controller.state({ sessionId }, signal);"},{"number":433,"text":"      ensure(!state.active && !state.running && !state.queue?.length && !state.pendingInput.length,"},{"number":434,"text":"        'RUNTIME_UNCONFIRMED', '会话仍驻留、正在运行或有待处理输入，不能从单个结束事件推定完成。', { sessionId });"}]},{"format":"review-source-read","snapshot_digest":"sha256:c4f0cdb53640fd63edd80b195d900e0cc7c8ece97645b20952e6cd4cae2777a4","path":"src/runtime.js","sha256":"sha256:b81b923776080368c8ecf0e68a9968cb6d63ab37abfc9074be6b9025ed18ab3a","start_line":293,"end_line":319,"lines":[{"number":293,"text":"  async settle(record) {"},{"number":294,"text":"    const { entry, requirementId } = record;"},{"number":295,"text":"    const attemptId = record.attempt.id;"},{"number":296,"text":"    try {"},{"number":297,"text":"      let result = await record.activation.result;"},{"number":298,"text":"      try { await record.validation; } catch (cause) {"},{"number":299,"text":"        if (record.activation.workflow && !result.notStarted) throw cause;"},{"number":300,"text":"        if (!result.notStarted) result = { ...result, stopReason: 'error', diagnostic: `实际目录/身份核对失败：${cause.message}` };"},{"number":301,"text":"      }"},{"number":302,"text":"      record.cancelPromise ??= record.activation.dispose();"},{"number":303,"text":"      await record.cancelPromise;"},{"number":304,"text":"      const attempt = record.attempt;"},{"number":305,"text":"      let observed;"},{"number":306,"text":"      if (record.activation.workflow && !result.notStarted) {"},{"number":307,"text":"        // Workflow may swallow child.dispose errors. Only this exact holder has"},{"number":308,"text":"        // observed result + dispose; all passive stopping checks still apply."},{"number":309,"text":"        observed = await this.coldSnapshot(attempt, undefined, true);"},{"number":310,"text":"        result = { ...observed.result, stopReason: result.stopReason === 'completed'"},{"number":311,"text":"          ? observed.result.stopReason : result.stopReason,"},{"number":312,"text":"        ...(result.diagnostic ? { diagnostic: result.diagnostic } : {}) };"},{"number":313,"text":"      }"},{"number":314,"text":"      const saved = await outputRecord(entry, requirementId, attempt, result);"},{"number":315,"text":"      if (observed) {"},{"number":316,"text":"        const final = await this.coldSnapshot(attempt, undefined, true);"},{"number":317,"text":"        this.assertStableSnapshot(observed, final);"},{"number":318,"text":"      }"},{"number":319,"text":"      // No await from the final snapshot/instance guard to this transaction."}]},{"format":"review-source-read","snapshot_digest":"sha256:c4f0cdb53640fd63edd80b195d900e0cc7c8ece97645b20952e6cd4cae2777a4","path":"test/host-fixtures.js","sha256":"sha256:529a697e6a775a2b985fb480847c3c249ed799f63908fd2ae3e6480f9368e76f","start_line":141,"end_line":148,"lines":[{"number":141,"text":"    sessionController: {"},{"number":142,"text":"      async state({ sessionId }, signal) {"},{"number":143,"text":"        assert.ok(signal instanceof AbortSignal, 'sessionController.state requires an AbortSignal');"},{"number":144,"text":"        signal.throwIfAborted();"},{"number":145,"text":"        const live = agents.get(sessionId);"},{"number":146,"text":"        const observation = observations.get(sessionId);"},{"number":147,"text":"        return { cursor: observation?.events.at(-1)?.seq ?? -1, active: Boolean(live),"},{"number":148,"text":"          running: live?.status === 'running', queue: live ? [] : null, pendingInput: [] };"}]},{"format":"review-source-read","snapshot_digest":"sha256:c4f0cdb53640fd63edd80b195d900e0cc7c8ece97645b20952e6cd4cae2777a4","path":"test/delegation.test.js","sha256":"sha256:ebf99f4bfc87fe06293b523a5e21c49017c061b7cc4c49b5d444dd884a468f1d","start_line":217,"end_line":220,"lines":[{"number":217,"text":"  if (fault === 'queue') {"},{"number":218,"text":"    const state = f.ctx.sessionController.state;"},{"number":219,"text":"    f.ctx.sessionController.state = async (request, signal) => ({ ...await state(request, signal), queue: [{ id: 'parked' }] });"},{"number":220,"text":"  } else if (fault === 'descendant') f.ctx.subagents.listDescendants = async () => [{ kind: 'diagnostic', id: 'unreadable' }];"}]},{"format":"review-source-read","snapshot_digest":"sha256:c4f0cdb53640fd63edd80b195d900e0cc7c8ece97645b20952e6cd4cae2777a4","path":"test/delegation.test.js","sha256":"sha256:ebf99f4bfc87fe06293b523a5e21c49017c061b7cc4c49b5d444dd884a468f1d","start_line":123,"end_line":139,"lines":[{"number":123,"text":"  const caller = new AbortController();"},{"number":124,"text":"  const reason = new Error('caller cancelled the passive read');"},{"number":125,"text":"  caller.abort(reason);"},{"number":126,"text":"  await assert.rejects(f.service.runtime.coldSnapshot(reserved.result.entity, caller.signal), cause => cause === reason);"},{"number":127,"text":"  await f.service.runtime.reconcileOne(entry, r.id, reserved.result.entity, 'explicitly-aborted-read', caller.signal);"},{"number":128,"text":"  assert.equal(signals.length, 2);"},{"number":129,"text":"  assert.ok(signals.every(signal => signal === caller.signal));"},{"number":130,"text":"  const current = await f.read();"},{"number":131,"text":"  const attempt = current.attempts[0];"},{"number":132,"text":"  assert.equal(attempt.status, 'unknown');"},{"number":133,"text":"  assert.equal(attempt.endedAt, null);"},{"number":134,"text":"  assert.equal(attempt.outputUri, undefined);"},{"number":135,"text":"  assert.match(attempt.diagnostic, /caller cancelled the passive read/);"},{"number":136,"text":"  assert.equal(current.tasks.find(item => item.id === task.id).status, 'running');"},{"number":137,"text":"  const denied = await f.run('dispatch', { taskId: other.id });"},{"number":138,"text":"  assert.equal(denied.error.code, 'WORKSPACE_BUSY');"},{"number":139,"text":"  assert.equal(f.controls.length, 1);"}]}]
```

helper 原始核验结果：

```json
{"status":"ok","snapshot_digest":"sha256:c4f0cdb53640fd63edd80b195d900e0cc7c8ece97645b20952e6cd4cae2777a4","source_identity_verified":true,"semantics_verified":false,"gaps":[]}
```

本报告之外不写文件；完成后停止源码/快照读取，以最新 revision get/complete task-31，并告知 lead 可继续修改。
