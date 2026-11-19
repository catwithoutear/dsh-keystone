---
artifact: design
status: draft
tags: [design]
description: "Change design."
---
# Design

## Detailed Design Index

| 材料 | 职责 |
|---|---|
| [requirements](requirements.md) | 用户授权与可观察行为 |
| [research](research.md) | 公开 API 与当前调用链证据 |
| [implementation-design](implementation-design/README.md) | 生命周期、身份、模块与错误契约 |
| [plan](plan.md) | 验证及独立评审顺序 |

## Behavior

dispatch 在预约任务责任后，能使用原生 Workflow 启动一次真实 agent()；Team 开启时同步创建/分配该尝试的共享任务。attempt 保存协作关联，原生进度和 Team 面板可显示；工程验收仍由 Keystone 的既有流程执行。

当前 run API 不新增用户脚本参数。固定脚本只接收 JSON args，并执行 `return await agent(args.prompt, { label: args.label })`；maxTotalAgents=1，subagentProvider='spawn'，不覆盖模型/权限。此接入针对现有单任务 dispatch；多项任务仍由调用者按既有依赖安排，不额外建立批处理状态机。

## Reuse And Selection

| 选择 | 依据与取舍 |
|---|---|
| 仅加提示词 | 不满足真实接入，拒绝。 |
| workflowEngine.start + 公开 agent-start 事件 | 选择；复用宿主脚本、Agent 执行、进度、取消/清理。先保存无 child 的预约责任，再用真实事件回链。独立代码D1发现父cwd捕获有异步窗口，补充下述公开prepare前置守卫；事件后验证不能代替首次创建前保证。 |
| 包装私有 provider/修改 workflow 内部 | 拒绝；重复驱动、权限/cwd 变化、兼容成本高。 |
| 每项使用 parent cwd 的 Workflow | 仅在 parent cwd 与已验证绑定 cwd 相同、Workflow/Event 和公开 registerProvider/spawn.prepareContinuable 接缝齐备时适用；否则原 spawn，不改父cwd。初次相等只作路由，创建前还须 immutable request.cwd 守卫。 |
| agentTeams 服务直接 CAS 操作 | 选择；使用用户已选 Team 模式，create/get/update/list；不自动启用，不复制其持久任务板。 |

## First Creation Guard（独立代码 D1 修订）

每个 Workflow 仅注册一个本 attempt 的局部公开 SubagentProvider，逐一借用 pinned spawn 的 capabilities/inheritsParentContext/agentRouteDefaults。其 prepareContinuable(request) 是同步前置守卫：要求 exact parent、manager 已捕获的 absolute request.cwd 等于预约 cwd、pinned spawn 仍为注册的同一对象；然后原样 `spawn.prepareContinuable.call(spawn, request)`。不更改request/cwd/seed/模型/权限，不持有Agent、不实现运行或恢复驱动。公开源码保证该绝对cwd先捕获成const，再prepare，之后用同一个值创建child；后续parent再变不改变该值。

固定Workflow只选择此局部provider，maxTotalAgents仍为1。捕获同步disposer早于后续可抛错步骤，注册后start同步失败、run/link/publication失败、取消、close、正常结算均注销自己，不动原spawn。manager负责后续continuable冷恢复，不依赖局部名字仍注册。缺能力回到一次显式cwd spawn；已调用后不换形状或路线重试。Team await后可快速复查cwd，保证来自prepare而非该复查。

仅本地守卫在首次delegate之前拒绝时，才有已证无child创建的事实，可记录aborted并清理自有未变Team任务；delegate之后或未知publication仍按既有unknown语义。此保证限首次child创建/模型效果前，Team、Workflow run/PTC可能已有外部效果，不声称整个调用零副作用。独立原发现者认可该有界方向；实际修复仍须具名代码复核。

## Ownership And Data

新增 src/delegation.js 的 DelegationCoordinator（拟新增）只负责可选宿主接入，不拥有工程验收或第二套持久数据库。KeystoneRuntime 保持 attempt 生命周期、CAS/恢复/输出归属；engine 只记录可信运行时提交的关联。

拟扩展 _reserve_attempt 的 executionMode='spawn'|'workflow' 与 delegationReason；spawn 默认兼容旧数据。workflow 预约仍冻结输入和目录责任，但真实 childSessionId 在未发布前为 null，不冒充已存在成员。拟新增 runtime-only _link_delegation：attemptId、workflowRunId、teamTaskId、真实 childSessionId、可选 coordinationError；run/team/child 一旦绑定不得换身份；这些身份字段只能在 active 尝试上记录。child 仅在 workflow 模式下可由 null 绑定，并跨工程查重。实施补全（2026-11-19）：只有 coordinationError 诊断可由原 attempt parent 在 terminal 之后追加，便于真实停止和同步结算后再完成 Team；不允许此例外更换任何身份或验收事实。归档/交付后的原执行诊断按既有运行时事实原则保留。业务数据存于已有聚合，不新增数据库表或 schema 迁移。

service.restoreBindings 跳过未绑定 child 的预约；child 写入依旧必须匹配最新 attempt 和有效输入。服务 capability 提供实际 Workflow/Team 能力，不把它们的存在或完成当作验收。

## Normal Sequence

1. 按原路径检查 leader、task、expectedRevision、真实目录与目录锁，然后写 _reserve_attempt。重复 requestId 先重放，不重复创建 Team 或 Workflow。
2. 若 Team 开启，createTask description 带 requirement/task/attempt 标识和责任界限；立即把实际 teamTaskId 记录到 attempt。失败发生在模型启动前时不得启动模型，不盲目重试 create；持久化不明时从 list/get 精确定位已附加记录并保留诊断。
3. 生成专家输入，明确任务/Story 边界、只读与验收语义及 Team task ID。自动任务由运行时唯一 reassign 分配，专家先 get；已归属自己且 in_progress 时直接执行，不重复 claim；未就绪时只回报协调状态，不抢占任务。按路由启动：native 仍预约精确 childID；Workflow 先装载本 run 的事件监听，再 start 固定脚本；记录 run ID，立即持有 result/dispose。
4. agent-start 只接受本 run 的 seq=1，验证真实 child 的 parent 和 cwd（快速结束时复用 verifyChild 的冷证据），调用 _link_delegation、bindChild，再用 Team CAS 分配。新增 link 沿 attempt 原 parent 授权，负责人移交后旧 holder 仍能保存原执行事实，不允许新 leader 更换 child。监听不得绑定其他 run；早到的 child 业务请求未绑定时 fail-closed。CAS 冲突回读：同一 owner/in_progress 或已同目标完成仅视为已实现；外部 owner、deleted、重新打开或人工编辑等记录诊断，不重试抢回。
5. Runtime 立即观察 result 和 publication/目录验证，防止已结束 Agent 或启动失败的 promise 漏处理。Workflow null 不是成功；公开结果未提供真实 child 时不能伪造归属。Team finish 对已 completed 不重复 complete；只在状态仍符合本次自动任务时提交一次 CAS。
6. 最终等待 result/dispose 后仍不能仅据 Workflow holder 返回释放责任：安装实现会吞掉 child.dispose 失败。仅该精确 holder 正常结算路径可以给既有 coldSnapshot 一个默认 false 的内部 holderSettled 参数，跳过 epoch 差异前提，保留其余后代/诊断/驻留/队列/待输入/父身份/cwd/结束事件/cursor/输出检查；普通冷恢复不传。按 reconcileOne 既有模式取得两次快照、保存输出、核对 stamps/cursor 相等、最后实例不存在，到同步 _settle_attempt 之间无 await。空 child、缺 controller、仍活动/排队或事实变化均 unknown。确认结束并同步写入工程结果后才进行 Team finish，期间的协调失败仅追加诊断，不改工程终态；Team completed 仅协作交付。确认失败清理本次未受人工改动的自动任务为 tombstone，unknown 不清理/重派。

## Failure And Recovery

- before invocation：已证实没有调用模型，预约可记 aborted；若 Team create 已附加则绑定诊断和清理自己的记录，不触碰用户任务。
- start 同步拒绝：Workflow 保证验证失败在 run 发布前抛出，记录无运行失败；一旦持有 run 就必须 dispose，不能因 start 返回就认定 child 已启动。
- publication 与 result：公开事件缺失、陌生/多个 child、绑定写入失败或已启动数大于零但没有真实 child，结果保持 unknown，保留写责任。
- Team 归属/flush 失败：记录 code/诊断，不误报协作成功，不创建第二条任务。模型已经启动时不得把可用性故障改写成模型成功/失败；工程结果仍按真实执行结束处理。
- cancel/close：通过 holder 的 Workflow dispose/cancel 和原生 activation dispose 等待清理。取消意图不等于停止。没有句柄且 child 为空时返回/保留 RUNTIME_UNCONFIRMED，不发送 null 身份中断。
- cold：已绑定真实 child 沿既有 verifyChild/coldSnapshot 恢复；未绑定 child 且失去 holder 的尝试保留 unknown，因为公开 Workflow 服务没有可恢复的运行查询。不能因插件重载/Workflow UI 消失释放目录。

## Team Recovery Responsibility（独立代码 D2 修订）

不新增持久Team CAS快照，也不拿冷读取的最新Team值当作旧holder预期。首次确定终态时，若attempt有teamTaskId，在同一_settle_attempt事务把本次 TEAM_TASK_FINALIZATION_PENDING 通知附到coordinationError，保留原真实错误；通知含原Team ID/parent和操作路径，当前工程负责人协调用户回原父会话核对owner/人工改动后完成或删除Team任务。冷恢复、冷取消，以及终态已提交而live finish前进程退出，均有持续可见的人工责任；不改变已证明的工程终态，不扩张新leader在旧Team的权限，不自动启Team或更换parent。

live transitionTeam 必须返回明确CAS成功或有证据同目标完成；只有仍持有本次预期快照并证实成功时，才能删除本次精确pending通知行，保留所有原诊断。missing record.team、人工改动、CAS冲突、flush不明均不可误清；替换/新增真实错误也保留pending。通知由contracts中的纯formatter单一生产，避免仅按prefix删除外部错误。重放、同值再次settle、lateResults不重新制造已清通知或污染新attempt；unknown不假装终态。既有历史terminal不回填，原parent不可恢复/Team关闭时由当前leader继续持有协调责任。

## Bounded Diagnostics（独立代码 R2-D3 修订）

coordinationError 当前字段保持既有64KiB UTF-8上限；contracts中的纯 mergeCoordinationError 同时负责Engine首次终态追加和adapter后续合并。预留完整精确pending行、最新原生code/message的有标记16KiB摘要与历史截断标记，再在UTF-8字符边界裁较早的当前视图；未超预算的旧串原样保留。标记引用attempt ID、此前history/events/回执的coordinationError before/after原始记录；旧全文已由现有事务历史保留，业务原始history查询回归验证全文存在，Tool摘要可能省略，不声称所有投影返回全文。不新增字段/限额/诊断队列。

已经证明停止并提交确定终态后，纯Team收尾或诊断记账失败由局部finishTeam边界记录宿主日志，保留同事务已提交的pending责任；不把它升级成Workflow cleanupFailure，不重新占用已停止holder。真正的停止证明/输出/工程终态保存失败仍沿原unknown/持责路径，不扩大该例外。成功Team收尾仍只删formatter的精确通知行，保留真实诊断与历史截断标记。

## Caller Composition And Event Observation（实装反馈修订）

初次真实profile使用显示Host查找的Workflow=false，而当前Agent有workflow工具。宿主公开agentPresets.serviceFor(parent,'workflowEngine')读取该Agent保留的隔离composition；已绑定时缺服务就是不可用，不回退Host、不按Session声明或当前默认preset重选。普通Agent.ctx.get仍选择Host realm，不能代替此接缝。未绑定/旧SDK只沿经过确认的公开Caller Context能力读取，旧无ctx夹具才Host兼容。

Team是Host共享、以精确caller的root Session选择mode；有caller ctx从其公开get读取，仍由isEnabled(parent)决定，不将preset-only serviceFor错误套给Team。不会为了能力可见性开启全局Workflow或修改用户配置。

Workflow的Service.ctx为protected，不读取或当事件carrier。使用公开Host ctx.on(...,{global:true})观察发布事件并严格匹配所持run.id；同步start前暂存事件在得到run后逐一匹配，其他run忽略。观察不构成启动准入或授权，准入仍是guard的真实parent/cwd/provider与后续child验证。listener由Host fiber拥有，所有startup异常和activation.dispose路径精确off/guard.dispose，不随caller context过早丢失观察，也不扩大停止/未知的例外。服务、run与监听在本holder生命周期固定，真正清理证明仍由原路径承担。

## Compatibility And Rollback

可选公开Workflow/preset/Team能力按调用者真实composition探测，旧宿主无能力时按原spawn路径运行，不为接入抬版本或自动更改preset/Team配置。当前 installed subagents 的启动参数已变为顶层 parent/prompt/cwd；旧支持版本使用 request 嵌套，在公开调用边界保留兼容字段并用新旧宿主夹具验证，不按版本字符串猜测。

回退本功能不删除事实：已完成 attempt 关联保留；所有活跃新模式执行须先停止/核对，再撤销代码，不能让旧运行时误读空 child。运行中缺能力或无法恢复时明确 unknown。

## Validation And Review

真实临时 SQLite/FS/目录锁 + 受控 Workflow/Team/Subagent 夹具，检查实际 start/agent 语义、run ID、child 回链、CAS 归属、结果/失败/取消/无事件/重复/旧宿主与 worktree 分流。全量 node:test、scripts/check、客户端生成物检查；不改客户端无需重建。测试必须同时观察协作调用及工程事实，不只检查方法被调用。独立方案/实施设计核对后编码；代码独立深审和简化审阅后收口。默认测试不证明真实模型、Electron shell 或安装后的代码已热应用。
