---
artifact: review-round
status: draft
tags: [review]
description: "O-01实施及修复后关键块必要性复核"
---
# implementation-simplification Review Round 2

## Decision

`READY_WITH_NOTES`，有界复核完成。r01 的 O-01 已按实际最终消费者完成简化；本轮 D1/D2 新增关键块有对应不变量与公开能力比较依据，未发现需要继续删减或阻塞修复的缺陷。本轮没有改产品或设计，没有扩审其他模块，也不以本结论代替整体工程验收。

`edit_authorized=false` / `requested_mode=opportunities`。r01 原报告与完整范围覆盖保留；本报告只增量判断 O-01 删除、D1 首次创建守卫、D2 终态后的 Team 协调责任。没有把“没有新增简化建议”声称为整个实现不可再简化。

## Findings

| ID | Severity | Resolution |
|---|---|---|
| r01 O-01 | 原非阻塞机会 | `RESOLVED`：Workflow activation 不再构造无最终消费者的 output/structured，真实 child 原始多块结果仍被保存。 |
| D1 必要性复核 | 非新增缺陷 | `VERIFIED_KEEP`：公开 prepare 前置守卫、pinned spawn 与前/后委托事实区分保留。 |
| D2 必要性复核 | 非新增缺陷 | `VERIFIED_KEEP`：原子 pending 通知、唯一 formatter、boolean 成功、最新 attempt 的精确行清除与旧错误保留。 |

这些判定来自源码及聚焦执行结果，不是仅凭身份核验或主代理全量通过。没有向其他审阅者传递假设，也没有等待其结论。

## Bounded Scope Packet

Timeline：`tree-822f14750428c705` / `code-reviews-r2`；Team：`task-16`；独立审阅者：`agent-7`。实测 cwd/root 为 `/home/scutech-yyh/WORKSPACE/harness/dsh-keystone`，branch 为 `feat/tracking-experience`，HEAD/base 仍为 `b49c9ab6a5c7ef884d2e3497da6ab10430082997`。源码冻结身份为 `sha256:dd428d62fe0b5c63c873a680df1558b409af5498389acf854eb1ee1771824bfa`。

本轮只对以下关键变更及必要消费者作语义复核：[delegation](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js)、[Runtime](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js)、[terminal Engine](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L1328)、[formatter](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/contracts.js#L6)、[新增 host 测试](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L381)、[新增 core 测试](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation-core.test.js#L281)、[对应 fixture](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js)。untracked 源码/测试依旧包含在 snapshot，不靠 git diff 判断其是否存在。

意图采用 r02 [D1/D2 设计补全](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/design.md#L34) 与 [错误/清理合同](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/implementation-design/05-error-model.md#L30)。已加载的 simplify、multi-lens-review、review-packet-gate、workflow-control、dsh-doc 和实际 minimal-implementation reference 继续适用。原追踪体验设计、其 active 状态及其他产品块不在本轮重做范围；未调用 Keystone 业务写入。

不变量：不能在错误目录创建首个真实 child；不换 parent、模型、权限或原 spawn；委托前有证据拒绝与原生启动不明不能合并；正常/取消/错误仍遵守真实停止证明；Team 可见不等于 durable；工程终态不会隐去未完成 Team 协调责任；不使用冷读最新 Team 值伪装旧 expected snapshot；不改派、不抢回、不自动验收；清除 pending 只在明确成功后作用于当前 attempt 的精确通知行。

## Incremental Unit Inventory

| Unit | Purpose | Necessity / disposition | EvidenceRef |
|---|---|---|---|
| [route 的 guard 能力探测](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L24) | 无公开 register/prepare 接缝时选一次显式 cwd spawn，并记录原因 | essential / keep | C-D1a |
| [Runtime record.spawnProvider](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L166) | 预约后冻结实际准备委托对象，不在 Team await 后猜 provider | essential / keep | C-D1b |
| [workflowGuard 方法及 registration/disposer](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L123) | 本 attempt 的局部公开接缝，捕获原生能力/defaults，不实现 driver | essential / keep | C-D1a / C-D1d |
| [guard.prepareContinuable 的 parent/cwd/provider/signal 四类检查](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L132) | 在 child 创建前验证 manager 实际捕获的输入 | essential / keep | C-D1b |
| [guard.rejection/delegated 与原样 call(spawn,request)](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L140) | 区分本地拒绝和原生准备已被调用，保持 this/seed/配置 | essential / keep | C-D1c |
| [startWorkflow 注册→监听→start 的 catch](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L179) | 同步失败清理自身注册和监听，不重发 | essential / keep | C-D1d |
| [Workflow result.notStarted 分支及 readyReject](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L189) | 仅有守卫拒绝证据才允许无 child 结算 aborted | essential / keep | C-D1c |
| [activation.dispose 嵌套 finally](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L205) | run/publication 清理之后注销局部 provider；失败仍走 finally | essential / keep | C-D1d |
| [settle 对 notStarted 的 validation/snapshot 分流](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L281) | 已证没有 child 的结果不请求空身份快照；其他结果保留原被动证明 | essential / keep | C-D1c / C-O1 |
| [result 删除 output/structured 后的 stop/null/计数/错误路径](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L197) | 只生产消费者需要的状态与诊断 | 原 redundant 字段已移除；剩余 essential / keep | C-O1 |
| [Runtime outputRecord 与真实 snapshot 合并](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L290) | 多块原始输出与 inline preview 不依赖 Workflow aggregate | essential consumer / keep | C-O1 |
| [teamFinalizationNotice 纯 formatter](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/contracts.js#L6) | 同一 attempt/task/parent 生成一条稳定且标识转义的通知 | essential / keep | C-D2a |
| [Engine 首次 terminal append](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L1346) | 与终态同一事务保存 Team 待协调责任 | essential / keep | C-D2b |
| [transitionTeam 明确 true/false 返回](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L74) | 区分没有操作、协调失败、已证同目标与 CAS 成功 | essential / keep | C-D2c |
| [Runtime refreshAttempt 及 callback 注入](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L66) | 不拿历史 receipt 或 await 前 attempt 覆盖新事实 | essential / keep | C-D2d |
| [diagnostic 的 current/Set/追加](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L34) | 追加原错误而非覆盖 pending；同一行不重复 | essential / keep | C-D2d |
| [finish 成功闸门、refresh、精确 includes/filter/link](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L114) | 仅真实 live Team 成功后移除自身 pending 行 | essential / keep | C-D2c/d |
| [launch not-started 与 settle 结束后的 refresh/finish](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L235) | 所有首次 terminal owner 使用相同通知/清除规则 | essential / keep | C-D2b/d |
| [D1 fixture registry/pinned preparation](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js#L17) | 新增 providers/registerProvider/disposer、spawn.prepareContinuable、workingDirectory.ensure、beforeNativePrepare/onPrepare；manager 式先捕获 cwd 再 prepare；不改生产源码 | essential test seam / keep | C-D1 / C-T |
| [D1 7 个新 case](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L381) | Team await 漂移、ensure 排队漂移、prepare 后 parent 改变、spawn removed/replaced 两种、缺 API/注册失败、原生准备失败 | essential / keep；含两个参数化 provider case | C-T |
| [D2 core 新 10 个 case](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation-core.test.js#L281) | formatter 1；completed/failed/cancelled 首次事务 3；unknown/unlinked/history 1；cold none/edit/reassign/reopen/delete 5 | essential / keep；逐类审阅事件、幂等、归属与无 Team CAS | C-T |
| [D2 live 新 3 个 case](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L491) | 成功时保留新旧错误并精确清除、missing record.team、可见完成但 flush 未明 | essential / keep | C-T |
| [O-01 新 consumer case](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L545) | aggregate 故意不同，仍保存原始两块输出，无 structured | essential / keep | C-O1 / C-T |
| [原 null/cancel/dispose 三个选中回归](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js) | 保护未删除的状态与清理边界，不把新 guard 当成功捷径 | essential regression / keep | C-T；非重新审阅全文件 |

## Capability Comparison Evidence

### C-O1 — 已删字段与实际最终消费者

本轮 [result 转换](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L197) 已只返回 stopReason/diagnostic；null→error、cancelled→aborted、publication/真实身份/计数和 rejection consumer 均保留。最终 [settle](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L290) 仍以真实 child coldSnapshot.result 构建输出，再调用 [outputRecord](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L25)。因此无需再用一套手写 string→blocks/structured 转换；这正是 ladder 的“不实现消费者不需要的转换”。

最强 keep 理由“统一 activation 输出形态并保留模型结果”已被真实消费路径否定。新测试令 Workflow value 为 `different Workflow aggregate`，而 child 输出为两个 text blocks `原始甲`、`原始乙`；同时断言 inline 是换行连接、文件中的 raw.output 与输入数组逐值相等、无 structured、attempt completed。该 case 已实际执行通过。notStarted 新分支不构造不存在的 child 输出；outputRecord 的既有 `result.output ?? []` 能直接表达空结果，无需为 guard 另建输出转换。

### C-D1a — 首次创建 guard 是否可以不实现或只在 Team await 后检查

要求的完整操作是“在创建首个 child/模型效果之前，保证其实际 cwd 等于已预约 cwd，同时继续使用公开 Workflow”。公开 WorkflowStartRequest 仍没有 cwd/childId/创建前 hook；把 cwd 填 args 不控制 manager 创建。候选在 prepareTeam 之后重查父 cwd 更短，但 Workflow 的 ensure 和后续 manager.resolveDirectory 都可以有 await，不能封闭 check→create 时间窗。新 Team drift/queued ensure 两例实际证明这一差异。

公开 Inspect 的 `subagents.registerProvider(provider):()=>void` 与 `SubagentProvider.prepareContinuable(request)` 正好提供创建前接缝，不需要私有 patch、第二执行器或新依赖。直接显式 cwd spawn 是更小路线且被保留为缺 guard 能力 fallback，但它不满足当前已定的 Workflow 集成要求，因此不能替换所有 Workflow 调用。公共 Workflow 只能选 provider 名；本 attempt 的小 provider 是在这些约束下可用的最小接缝。

### C-D1b — 完整 request/result 与 pinned provider 比较

新 guard 借用 pinned spawn 的 capabilities、inheritsParentContext、可选 agentRouteDefaults；不发明执行方法，只实现同步 precheck 后 `spawn.prepareContinuable.call(spawn,request)`，原 Promise/seed 透明返回。没有复制完整 provider、注入新模型选择或重写 request。

实际读取的当前 ASAR [SubagentRuntime.startActivation](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-subagent/src/index.ts#L267>) 先捕获被选 guard，并在真正 prepare 前检查其仍注册；这并不检查 guard 内借用的原 spawn。因此内部 pinned spawn identity 检查不是同一个断言的重复。parent exact live 检查包含与 attempt.parentSessionId 的关系；native exact-live-parent 检查不知道预约身份，不能单独替代它。

[Manager.startLocalNamed](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-subagent/src/manager.ts#L356>) 先 `const cwd=await resolveDirectory(...)`，传同一 cwd 给 prepare，随后 materialize.create 使用闭包里的该 cwd；创建不是再次读取 parent cwd。guard 检查 request.cwd 后到原生 prepare 之间没有 await，后续 parent 切换不会改变已捕获值。该保证依赖已读源码中的 const 数据流，不依赖 fixture 的 Object.freeze。fixture 冻结 request 更强，但报告没有把真实宿主说成进行了 Object.freeze。

### C-D1c — delegated/rejection/notStarted 是否可合并

所需结果不仅是 run completed/error，而是“本地拒绝、尚未调用原生 prepare”的正证据与“原生准备已进入、结果不明”的区分。候选只凭 agentsStarted、seenChild 为空或 run error 判未启动不等价：native startup 可以在 child 发布前产生部分效果。

当前 guard 只在 delegated=false 的 precheck catch 保存 rejection，并在调用原 prepare **之前**置 delegated=true；原 prepare 的失败不会被标本地拒绝。result 还同时要求 `guard.rejection && !guard.delegated && !seenChild` 才返回 notStarted。这使 Runtime 仅在已证无真实 child 的路径跳过 child validation/coldSnapshot，仍等待 holder.dispose；其他 publication/原生 prepare 不明保留 unknown 及既有 cleanupFailure。对应原生 prepare 失败测试已证 preparations=1、零已发布 control、attempt 仍 unknown，而不是盲目 released。

所以不能删除 delegated、用零 child 推导 notStarted，或让所有 run error 共享 aborted。guard 的 signal 检查与 native 的后续 signal 检查处在原 prepare 前后两个不同位置；当前保留能保证本地守卫拒绝证据边界，不另建 cancel policy。

### C-D1d — provider 名称、disposer 与原生恢复所有者

Runtime 不以 provider 名建立新任务数据库；名称只让这次 Workflow 选到这个同步 guard。注册成功后的同步 start/监听错误立即 off/dispose；有 holder 后 run.dispose 的 finally 再 await publication，并以嵌套 finally 执行 off 与 guard.dispose，即使 run dispose 拒绝仍注销本地接缝。不能为了缩短 wrapper 直接只暴露原 run.dispose，后者不拥有这个注册。

当前公开 registry disposer 是 effect-scoped；移除 provider 不撤销已经交付的 holder。当前 [manager continuable 恢复](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-subagent/src/manager.ts#L1237>) 从持久 descriptor materialize local child；其路径未重新 get 这个局部 guard。保留 native manager 作为创建/恢复 owner，比持久化 guard registry 或新增 start/resume driver 更小。这里只对已读当前宿主源码作结论，未据此承诺所有旧宿主。

### C-D2a — shared formatter 与单行精确标识

所需结果是可重复重建、可精确匹配、带 task/attempt/原 parent 的一条通知。标准 `JSON.stringify` 已能转义标识中的换行/引号，无需自写 escape；formatter 放在既有共享 contracts 中，Engine 与 adapter 均可同步使用，避免 engine 导入宿主 coordinator 或重复消息字符串。formatter 单测也实际验证含换行 taskId 仍为单行。

候选只有 prefix 或 `coordinationPending=true` 不含可行动的原 parent/task 路径；新字段还会增加数据模型。候选复制两份字符串在生产者/清除者之间引入不一致。当前纯函数是共享所有权下的一处最小实现，不是新通知框架。

### C-D2b — pending 首次 terminal 事务的必要性

第一处持久终态在 [_settle_attempt](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L1328)。在同一既有事务里设置 endedAt 和有 teamTaskId 的 pending 文本，终态 receipt/event 与责任一起保存；旧 coordinationError 仍保留。late 分支不再 append；unknown endedAt=null 且不 append；未关联 Team 的 attempt 不 append。

最强较短候选是“Runtime terminal 后再追加 pending”或“live Team finish 报错才记录”。两者都留出终态已经 durable 而进程退出/record.team 缺失之前没有责任记录的窗口，并且 cold reconcile/cancel 不持有旧 snapshot。公共 Team get/list 只给当前状态，没有原 attempt 的预期 revision/内容，更不提供 Keystone+Team 跨库事务。因此冷恢复不能用最新 Team 值自动 CAS；原子通知是无需新 schema/持久 Team 快照的最小安全责任转交。

核心测试在 completed/failed/cancelled 三种首次 terminal 中直接检查 receipt、当前 Store 数据、最后 attempt.settled event 的同 revision/actor/前后值、重放事件数不变，且 review/verifications 不被伪造。五个 cold case 保留人工修改前后 Team 完整 snapshot/call count，记录通知但不自动 CAS。历史 terminal 无迁移回填；已清通知的终态重放不重新制造 pending。

### C-D2c — boolean 成功比只 await 更精确

transitionTeam 以前的 fulfilled Promise 不能区分没有 live Team、已有 coordinationFailed、明确同目标、真正 CAS 成功或 catch 后已记录错误。下游 finish 现在必须知道哪种结果允许清通知；显式 true/false 正好提供所需 Boolean，没有引入结果类、异常枚举或额外状态机。

只有同一 expected snapshot 的精确下一版 reached、updateTask 正常成功或非 flush 错误下有证据 reached 才返回 true；missing/failed 返回 false。flush unconfirmed 即使当前 Team 显示 completed 仍 false/pending。候选无条件 await 后清通知、按 status alone 清通知，都与 missing/live flush 测试相反。现有 sameContent、owner、expectedRevision 与单次 CAS 不减少，避免建议去掉责任边界。

### C-D2d — latest attempt、精确删除与旧错保留

finish 在 await Team 之后通过 current(record) 读取最新 attempt；通知的生成、split/includes/filter 和 link 都在其后的同步片段完成。diagnostic 在追加前也 refresh，Set 只去重相同行并保留其他已有行。Runtime.linkDelegation 仍执行原 parent 内部 CAS 并 refresh，不把历史 receipt 赋回 record。

最强短候选是清空 coordinationError 或过滤所有 `TEAM_TASK_FINALIZATION_PENDING:` prefix。新 live 测试故意放一个相同 prefix 的 unrelated diagnostic，并在 complete await 内写入 DURING_FINISH；清除后两者和 ORIGINAL_ERROR 均保留，精确本次 notice 消失。当前用共享 formatter 后 `line !== notice` 即可，不需要泛用 parser/notification registry。直接修改 await 前 record.attempt 会丢 DURING_FINISH；只覆盖诊断为新 native error 会丢 pending。相应 flush 测试保留 prior native error、当前 pending 和新 persistence code，且只有一次 complete。

## 测试、验证与覆盖边界

本审阅实际执行以下聚焦命令，exit 0，24/24 pass，0 fail/cancelled/skipped/todo，6041.639257 ms：

```text
node --test --test-reporter=spec --test-name-pattern='D1:|D2:|O-01:|Team finalization notice|first .* settlement atomically|unknown, unlinked|cold .* preserves Team|Workflow null|late publication after cancellation|Workflow dispose rejection' test/delegation-core.test.js test/delegation.test.js
```

其中新增 21 个 case（7 D1、10 D2 core、3 D2 live、1 O-01），加原 null/cancel/dispose 3 个回归；未选中的其他测试不据此重复宣称通过。受控外部边界保留，真实 Service/Engine/SQLite/FS/输出链参与执行。

主代理 [unit-r02 执行记录](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/unit-r02.json#L1) 已读：command 为全量 node:test，node v22.22.3，exitCode=0，377 tests/377 pass、0 fail/cancelled/skipped/todo。静态 exit0 是 lead 提供事实；没有冒充本审阅重跑全量/静态。这些均不是模型或安装证据。

| 维度 | 本轮适用与实际证据 | 结论/缺口 |
|---|---|---|
| 行为/正确性 | O-01 消费者与 D1/D2 正反 case | 已检查；无新增阻塞发现 |
| 兼容/迁移 | guard API 缺失 fallback、原生 prepare 透明委托、未知/历史 terminal | 已检查当前源码/fixture；完整旧宿主矩阵未跑 |
| 数据完整性/持久化 | 首次 terminal 原子通知、event/receipt/replay、旧错保留 | 已检查；不构造跨库原子成功 |
| 并发/生命周期 | Team await/ensure/prepare 窗口、pinned provider、delegated 边界、注册 disposer、await 后 refresh | 已检查；只证明首次创建与当前公开 manager 顺序 |
| 安全/信任 | exact parent 与预约 parent、cwd、原 spawn、signal；冷恢复不抢 Team owner | 已检查；权限/目录边界未缩减 |
| 性能/规模 | 每 run 一注册与一小 guard、几次字符串线性处理；无新依赖/调度框架 | 已检查 shape；未跑规模基准，不宣称指标 |
| 观测/运维/回退 | 有限 pending notice、可行动原 parent/task、未知与 flush 不明不误清 | 已检查；当前负责人仍可能需要用户回原 parent 处理 |
| 文档/测试/合同 | r02 D1/D2 设计补全与实际实现对照；输出测试到最终文件 | 已检查有界意图；不重新覆盖四份产品文档全部变化 |
| 公开能力复用/必要性 | 对比 Workflow 参数、Subagents prepare/manager、Team CAS、Store terminal owner | C-O1/C-D1a～d/C-D2a～d；无额外删减建议 |
| 惯例/命名/API/可维护性 | 一个纯 formatter、Boolean 而非结果框架、借原 spawn 只加同步守卫 | 已检查；不引新机制 |
| UI/视觉/Slot/新依赖 | 这些本轮无对应实现变更 | N/A；不据此推导 Electron/浏览器通过 |

八项 simplify 维度均对应上述比较：ladder/shared owner 为 C-D1a/D2a/b；操作级能力复用为全部 C；shape/ownership/lifetime 为 C-D1b/c/d 与 D2b/d；控制流为 D1c/d、D2c；API/命名为 D1b、D2a/c；重复/局部模式为 O-01、D2a/d；错误/观测为 D1c、D2b/c/d；测试可读性为明确时间窗与最终消费者的 24 case。没有靠尺寸小、测试通过或方法数少免除必要性比较。

未覆盖：真实模型、当前 profile 是否安装这份源码、Electron shell/视觉、精确 Desktop 容器及完整旧宿主矩阵、性能极限。新 guard 只阻止首次 child 错目录创建，不声称 Team/Workflow/PTC 完全无外部效果；委托后的未知仍须旧清理证明。当前 ASAR provider/manager 读取支持当前实现语义，不能把它当其他发行版身份。r01 的其他残余边界继续存在，本轮未复审整个实现，也不宣称所有维度的所有运行环境都已完成。

## Source-read Metadata 与原始回执

固定调用仍是 source-inventory 后 source-read，code-root 显式固定，不初始化 CodeGraph。以下 metadata 来自实际 helper stdout；长批输出中未显示的部分使用工具保存的原始 stdout 继续 read，没有用截断片段作语义结论。

```text
node /home/scutech-yyh/.agents/skills/review-packet-gate/scripts/review-target-digest.mjs source-inventory --code-root /home/scutech-yyh/WORKSPACE/harness/dsh-keystone --snapshot .changes/keystone-native-delegation/reviews/materials/implementation-r02-source.json --json
node /home/scutech-yyh/.agents/skills/review-packet-gate/scripts/review-target-digest.mjs source-read --code-root /home/scutech-yyh/WORKSPACE/harness/dsh-keystone --snapshot .changes/keystone-native-delegation/reviews/materials/implementation-r02-source.json --path <relative-path> --start <N> --end <M> --json
```

全部读取的 snapshot_digest 均为 `sha256:dd428d62fe0b5c63c873a680df1558b409af5498389acf854eb1ee1771824bfa`：

| path | 实际 start_line–end_line（保留重叠的独立读取） | whole-file sha256 |
|---|---|---|
| src/delegation.js | 1–223；1–122；134–147；114–120；197–201 | d944d808b2486aa84ef6928f8a7a8f99ecaa065159f64ce32733cea82795459c |
| src/runtime.js | 170–330；1–169；57–90；145–169；17–55 | 02f84e336361f4fd0a2cdd16957a5d86c6056e31f316a3cea580a7879d69baab |
| src/contracts.js | 118–140；1–26；1–24 | c739a8815eb480c0c80263ce7fa8fcd76afa5e91e52bfa92a627992953817be5 |
| src/engine.js | 1295–1318；1328–1360；1314–1339；1328–1373；610–637；1346–1349 | d33526636c9750a24736da1f3f79ff40ee02f484e1fe07f408d2d57f62395552 |
| test/delegation.test.js | 374–567 | d895dec86a8338b9a17a87b21236e5661d7a8cd21ba212a9258b1d090359989b |
| test/delegation-core.test.js | 278–412；354–412 | 745b70c32d8cf7dc436b2bc50145d7a5dc3670cb2a91e841322fe6fed0f59796 |
| test/host-fixtures.js | 90–245；1–95 | 75738fa451c93886aa9bfb8e2805aa10b33ee09e0946cb451672091b20002e8c |
| .changes/keystone-native-delegation/design.md | 34–82 | 36a9a5d887698a6f36a8ce772e6cbfe7c1955aa670890248051ae616222d8e6d |
| .changes/keystone-native-delegation/implementation-design/05-error-model.md | 25–36 | b00d7c5958467202344d09e333fa078703c5302618c9e3eecec0df7f649bf98e |

本轮再次 cordis_inspect_list 后选 manifest 中的 Host Service.listService / subagents，读取 registerProvider、prepareContinuable、request 与 provider 字段的精确合同。ASAR（不属于 r02 snapshot 身份断言）只补读：[PTC host](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-workflow-ptc/src/host.ts#L200>) 200–244；[Subagent index](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-subagent/src/index.ts#L249>) 249–292；[manager](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-subagent/src/manager.ts#L308>) 308–418 与1225–1271。路径由已验证当前 ASAR 安装 anchor 经其 Electron runtime 解析；没有复制到其他 checkout 或安装产品。

下面四份是最后一次 helper 返回的原始 material receipts。已通过同 helper 导出的 `checkSourceEvidence(root,snapshot,receipts)` 核验当前整个 snapshot corpus 和切片：`status=ok / source_identity_verified=true / semantics_verified=false / gaps=[]`，exit 0。identity 不替代上述语义比较。

```json
[{"format":"review-source-read","snapshot_digest":"sha256:dd428d62fe0b5c63c873a680df1558b409af5498389acf854eb1ee1771824bfa","path":"src/delegation.js","sha256":"sha256:d944d808b2486aa84ef6928f8a7a8f99ecaa065159f64ce32733cea82795459c","start_line":134,"end_line":147,"lines":[{"number":134,"text":"          ensure(!guard.delegated && request.parent === parent && parent.id === record.attempt.parentSessionId"},{"number":135,"text":"            && this.ctx.agents.get(parent.id) === parent,"},{"number":136,"text":"          'WORKSPACE_MISMATCH', 'Workflow 创建前的实际父身份与预约不符。');"},{"number":137,"text":"          ensure(request.cwd === record.attempt.cwd, 'WORKSPACE_MISMATCH', 'Workflow 捕获的执行目录与预约不符；未创建子会话。');"},{"number":138,"text":"          ensure(subagents.getProvider('spawn') === spawn, 'PROVIDER_CHANGED', '原生 spawn 已被移除或替换；未创建子会话。');"},{"number":139,"text":"          ensure(!request.signal.aborted && !record.controller.signal.aborted, 'CANCELLED', 'Workflow 创建前已取消；未创建子会话。');"},{"number":140,"text":"        } catch (cause) {"},{"number":141,"text":"          if (!guard.delegated) guard.rejection = cause;"},{"number":142,"text":"          throw cause;"},{"number":143,"text":"        }"},{"number":144,"text":"        // The manager already captured cwd; original preparation cannot change it."},{"number":145,"text":"        // After delegation, failures belong to native startup and remain unknown."},{"number":146,"text":"        guard.delegated = true;"},{"number":147,"text":"        return spawn.prepareContinuable.call(spawn, request);"}]},{"format":"review-source-read","snapshot_digest":"sha256:dd428d62fe0b5c63c873a680df1558b409af5498389acf854eb1ee1771824bfa","path":"src/delegation.js","sha256":"sha256:d944d808b2486aa84ef6928f8a7a8f99ecaa065159f64ce32733cea82795459c","start_line":114,"end_line":120,"lines":[{"number":114,"text":"  async finish(record, success) {"},{"number":115,"text":"    if (!await this.transitionTeam(record, success ? 'complete' : 'delete')) return false;"},{"number":116,"text":"    const attempt = this.current(record);"},{"number":117,"text":"    const notice = teamFinalizationNotice(attempt);"},{"number":118,"text":"    const lines = String(attempt.coordinationError || '').split('\\n');"},{"number":119,"text":"    if (lines.includes(notice)) this.link(record, { coordinationError: lines.filter(line => line !== notice).join('\\n') });"},{"number":120,"text":"    return true;"}]},{"format":"review-source-read","snapshot_digest":"sha256:dd428d62fe0b5c63c873a680df1558b409af5498389acf854eb1ee1771824bfa","path":"src/delegation.js","sha256":"sha256:d944d808b2486aa84ef6928f8a7a8f99ecaa065159f64ce32733cea82795459c","start_line":197,"end_line":201,"lines":[{"number":197,"text":"      if (!seenChild) throw new KeystoneError('RUNTIME_UNCONFIRMED', 'Workflow 已结束但没有可核对的真实子身份。');"},{"number":198,"text":"      ensure(value.agentsStarted === 1, 'RUNTIME_UNCONFIRMED', 'Workflow 启动数不符合固定单专家合同。');"},{"number":199,"text":"      return { stopReason: value.stopReason === 'cancelled' ? 'aborted'"},{"number":200,"text":"        : value.stopReason === 'completed' && value.value !== null ? 'completed' : 'error',"},{"number":201,"text":"      ...(value.error ? { diagnostic: `${value.errorCode || 'WORKFLOW_ERROR'}: ${value.error}` } : {}) };"}]},{"format":"review-source-read","snapshot_digest":"sha256:dd428d62fe0b5c63c873a680df1558b409af5498389acf854eb1ee1771824bfa","path":"src/engine.js","sha256":"sha256:d33526636c9750a24736da1f3f79ff40ee02f484e1fe07f408d2d57f62395552","start_line":1346,"end_line":1349,"lines":[{"number":1346,"text":"      attempt.endedAt = status === 'unknown' ? null : now();"},{"number":1347,"text":"      if (status !== 'unknown' && attempt.teamTaskId) {"},{"number":1348,"text":"        attempt.coordinationError = [attempt.coordinationError, teamFinalizationNotice(attempt)].filter(Boolean).join('\\n');"},{"number":1349,"text":"      }"}]}]
```

唯一写入为本报告，原 frontmatter description 和索引未修改。报告保存后停止本轮 snapshot 读取，任务按 get/complete 交回 lead；以上结论不受其他审阅者意见驱动。

## 冻结后边界通知

源码读取完成后，lead 另告相邻 R2-D3：合法 64 KiB 旧错误与 pending/新原生错误合并回写可能超过输入上限，导致已停 holder 留下 cleanupFailure。本轮未独立复现或审阅该新增议题，未修改冻结源码，也不将上述有界结论当作其关闭证据；由 lead 在本轮读取结束后另作最小修复和复核。原始判断与必要性比较保持，后续新快照不得冒用 r02 源身份。
