---
artifact: review-round
status: draft
tags: [review]
description: "独立原生委派代码简化审阅与必要性比较"
---
# implementation-simplification Review Round 1

## Decision

独立审阅原始结论：`READY_WITH_NOTES`，`requested_mode=opportunities`，`edit_authorized=false`。没有确认本范围内的阻塞性正确性缺陷；确认一项有调用者证据的非阻塞简化机会 O-01。未修改产品、设计、配置或 Keystone 业务数据。本结论是独立简化审阅建议，不是整项工程验收、正式 review-run 的 overall gate、安装或真实模型验证。

源码范围与简化比较已按下列 Unit Inventory 完成；兼容性和运行验证的证据层级仍受“未覆盖项”约束。没有把“没有阻塞发现”解释为所有运行环境通过，也没有宣称 `NO_SAFE_SIMPLIFICATION`。

## Findings

| ID | Severity | Resolution |
|---|---|---|
| O-01 | advisory，置信度 10/10 | 开放机会：删去 Workflow activation 结果里没有最终消费者的 `output` / `structured` 组装；本轮不实施。 |

### O-01 — Workflow 输出转换没有到达最终消费者

位置：[适配器结果转换](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L138)，其中 145–146 行生成 `output` 和 `structured`；实际消费者是 [KeystoneRuntime.settle](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L274)。

触发：任意发布了真实 child 并进入正常结算的 Workflow attempt。适配器把 `WorkflowResult.value` 转成 text blocks，并在非 null 时另存同一个值为 `structured`。随后 settle 在 283–289 行针对所有 `activation.workflow`，从 `coldSnapshot().result` **重新构造**结果；原适配器结果只贡献 `stopReason` 和可选 `diagnostic`。`outputRecord()` 在这之后才调用。如果 publication、validation、dispose 或 snapshot 失败，则进入 catch，原 `output` / `structured` 同样没有保存消费者。

影响：当前功能正确，但构造两份无消费者的数据，给维护者造成 Workflow 的聚合值会被持久化的错觉。固定脚本没有 `schema`，公开 `agent()` 的实际返回是 string/null；没有通用 structured workflow 接口需求。公共能力和选择依据见 [Workflow 包的 programmatic runs / source map](/opt/DeepSeek%20Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-workflow/README.md#L49) 与 [WorkflowExecution.agent](/opt/DeepSeek%20Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-workflow-ptc/src/runtime.ts#L213)。这些 ASAR 资料在冻结 snapshot 之外。

最小候选仅删去上述两个字段，保留完整 publication 检查、`agentsStarted === 1`、null 失败分类、错误 code、取消到 aborted 的映射与 result rejection consumer。候选最终结果形态为：

```js
return {
  stopReason: value.stopReason === 'cancelled' ? 'aborted'
    : value.stopReason === 'completed' && value.value !== null ? 'completed' : 'error',
  ...(value.error ? { diagnostic: `${value.errorCode || 'WORKFLOW_ERROR'}: ${value.error}` } : {}),
};
```

最强 keep 理由是“activation 需要统一原生结果形态，并保留完整模型输出”。对照最终调用者后，该理由不能支持这两个字段：Workflow 分支已经必须获取真实 child 快照；`outputRecord` 使用快照中的原始 blocks；普通 spawn 的 `SubagentResult` 完全不变。不得把本机会扩展为删去真实输出保存、双快照、目录/身份核对或 holder 清理。

已执行一次内存内单因素比较：对实际 `DelegationCoordinator.startWorkflow()` 的返回 activation，仅将 `activation.result` 映射为去掉 `output/structured` 的对象，继续走未修改的真实 Runtime/Engine/SQLite/输出文件路径。baseline 与 candidate 分别执行 completed、null、cancel，共六次隔离 fixture；两边 attempt/task/Team 状态、review、inline output、完整 raw output、diagnostic、structured 字段是否存在及 listener 数均相等，exit 0。多 text block 输入仍保存为原始 blocks，inline 为 `原始甲\n原始乙`。实验没有改源码；外部 Workflow/Team/Subagents 仍是受控替身，不等于真实模型验证。命令与结果见“验证”。

建议后续实施时运行现有 delegation 三套测试；如新增覆盖，验证 Workflow value 与原始 child blocks 不同仍保存原始结果，并保持 null/cancel 分类，不为两行删除建立新框架。

## Scope Packet

- Timeline：`tree-822f14750428c705` / `delegation-review`；Team：`task-12`；审阅者：`agent-7`，独立于实现。
- 实测根与 cwd：`/home/scutech-yyh/WORKSPACE/harness/dsh-keystone`；分支：`feat/tracking-experience`；显式 base = HEAD = `b49c9ab6a5c7ef884d2e3497da6ab10430082997`。
- `git diff --cached --stat` 为空；`git log <base>..HEAD` 为空；没有 task commits 可额外纳入。当前 tracked 产品 diff 与 snapshot 的 15 个 target_paths 一致，额外明确纳入四个 untracked 目标：新增 delegation 源码和三套 delegation 测试。没有因为 git diff 不展示 untracked 而漏审。
- 纳入产品目标：[README](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/README.md)、[architecture](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/docs/architecture.md)、[compatibility](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/docs/compatibility.md)、[usage](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/docs/usage.md)、[contracts](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/contracts.js)、[delegation](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js)、[engine](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js)、[events](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/events.js)、[runtime](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js)、[service](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/service.js)、[tools](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/tools.js)、[delegation-core tests](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation-core.test.js)、[delegation-replay tests](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation-replay.test.js)、[delegation tests](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js)、[host fixture](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js)。既有大文件以 changed functions/key blocks 加所需调用链为范围，不把未变更的整个 Engine 当作新的实现任务。
- 意图依据：[requirements](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/requirements.md)、[design](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/design.md)、[implementation-design 总索引与七份详细设计](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/implementation-design/README.md)。按当前设计 38/49 行接受原 parent 在 terminal 后追加 coordinationError；没有把这一明确允许的实施补全误判为身份可变。
- 排除：原 keystone-tracking-experience 设计/原型文档及其实施；其 design active 是本轮输入约束，本审阅不写该工程，不用任何业务动作核验或推进它。未读取其他代码审阅者的报告来形成预期结论。
- 既有变更均为其他实现者的 worktree；只有本报告被授权写入。未提交、安装、发布，未改变 Team 模式。当前项目没有 CodeGraph 索引，未初始化。
- 采用规范：已加载 simplify、multi-lens-review、review-packet-gate、workflow-control、dsh-doc；实际读了 [minimal-implementation reference](/home/scutech-yyh/.agents/skills/workflow-control/references/minimal-implementation.md) 和 [code-simplifier role contract](/home/scutech-yyh/.agents/skills/workflow-control/references/role-contracts/code-simplifier.md)。项目原生基线来自用户提供的 AGENTS 指令及 snapshot 中的 [development 规则](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.rules/development.md)，不另造调度/审核框架。

固定不变量：先冻结输入/预约任务与跨工程写目录责任，再启动；同 requestId 不重复 Team create 或模型启动；child 必须来自实际发布并核对 parent/cwd，身份 field-once；旧 leader 的原 parent 仍可登记原 attempt 事实；子会话只能操作自身当前责任；只读并行不等于多 writer 放行；Team 人工更改不被抢回；flush 可见不等于持久；停止意图不等于停止，未知保留责任；最终事务前无 await；正常执行至多 submitted，真实用户验收/阶段/集成/交付边界保持。

## Behavioral Map 与所有权

第一处持久变化是 [_reserve_attempt](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L1266)，由 [SqliteStore.transact](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/store.js#L418) 的 BEGIN IMMEDIATE/CAS/回执/事件保护。Runtime 随即把 record 加入 records，launch 从调用前检查起拥有其失败处理。Team create 是下一处外部变化；正常返回保存实际 id，抛出时只读定位，不重发。模型调用前失败由 launch 的 not-started 分支终结；spawn 调用后返回不明则 unknown。

Workflow.start 返回 live holder 后，适配器在持久 run link 之前接住 result 并设置 record.activation。真实发布回调验证 child、写 link、绑定权限、分配 Team；publication 错误取消 holder，result/ready 都观察错误。Runtime.settle 在 launch 等待 ready 之前已启动；launch 的 catch 等待 dispose 和 settled。settle 拥有输出保存、终止判定和 record 释放，失败保持 unknown；Workflow 被动证明失败时保留 cleanupFailure，close 不假装清理成功。真正同步结算后才进行 Team finish，协调故障只写原 parent 诊断。

冷恢复与停止沿用原所有者：普通 coldSnapshot 仍需 epoch 变化；只有精确 Workflow holder 完成 result/dispose 的 settle 传 true，其他被动条件未缩减。取消/close 持有 activation 时复用其 disposal；无 holder 且无 child 不能发空身份中断。恢复不拥有 Team board 的持久快照，故没有依据自动重放旧 Team 操作。

## Unit Inventory

`essential` 表示承担合同行为；`optional` 表示可表达得更短但保留有具体可读性/兼容理由，不宣称不可简化；`redundant` 仅指 O-01 指出的两个字段。EvidenceRef C-xx 指向下一节可检查的能力比较；分组数是显式命名单元数，不以行数代替覆盖。

| Unit | Purpose | Necessity | Disposition | EvidenceRef |
|---|---|---|---|---|
| [DelegationCoordinator 类与 constructor](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L9) | 借用 ctx/link，不另建运行库 | essential | keep | C-01 / C-10 |
| [SCRIPT](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L4) | 固定一次 agent，无用户脚本/模型授权扩展 | essential | keep | C-05a |
| [sameContent（含 every 回调）](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L5) | 比较四个持久内容字段，不比派生 readiness | essential | keep | C-04a |
| [service](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L12) | 可选公开服务读取 | essential | keep | C-01 |
| [capabilities（含方法 every 回调）](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L14) | 能力形状与当前 Team 选择 | essential | keep | C-01 |
| [route](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L23) | Workflow 适用目录判定与 spawn 原因 | essential | keep | C-01 |
| [diagnostic](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L29) | 原 code/信息有界写 coordinationError | essential | keep | C-03 / C-02 |
| [prepareTeam 创建/记录](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L34) | 先建唯一带 attempt 标记的协作任务 | essential | keep | C-03 |
| [prepareTeam catch 的 list/filter/唯一性/get/link 与保留原错](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L47) | 创建回执不明时定位已有任务，拒绝重复创建 | essential；额外 get 为 optional | keep | C-03 |
| [teamPrompt](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L62) | 专家 get 确认所有权，不重复 claim | essential | keep | C-04b / C-10 |
| [transitionTeam 的 snapshot / reached](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L66) | 原 task 版本与“目标已达成”分类 | essential | keep | C-04a |
| [transitionTeam 当前值/各 action 准入与单次 update](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L76) | 不覆盖人工变动，提交一次 CAS | essential；同 revision 的重复内容断言为 optional | keep | C-04b |
| [transitionTeam catch 回读/flush 分类/coordinationFailed](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L91) | 不将可见状态当持久成功，不继续抢占 | essential | keep | C-04c |
| [assign、finish（2 个薄包装）](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L102) | 把 Runtime 意图限定到三种 Team action | optional | keep | C-04b；调用点更清楚，没有新策略 |
| [startWorkflow start/事件绑定/run link](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L105) | 持有原生 run 与真实 child 出版通道 | essential | keep | C-05a |
| [ready Promise、receive、publication chain、seenChild、queue](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L107) | 身份验证完成后才 ready，序列化早到/重复/错误事件 | essential；早到 queue 对当前 PTC 为 optional | keep | C-05b |
| [result 的 publication/计数/null/取消/错误判断与 rejection consumer](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L138) | 把原生结果转成 Keystone 执行结论 | essential | keep | C-05c |
| [result 的 output/structured 字段](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L145) | 为无最终消费者的数据建对象 | redundant | remove opportunity | O-01 / C-05c |
| [activation.dispose 的 disposal/finally/off](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/delegation.js#L150) | 保存 run 清理与本适配器 listener 生命周期 | essential；memoized wrapper 为 optional | keep | C-05d |
| [requirementOf、inlineOutput、outputRecord（3 个既有函数）](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L13) | 当前事实、UTF-8 有界预览、不可覆盖输出 | essential context | keep | C-06 / C-07 |
| [KeystoneRuntime constructor、available、delegationCapabilities](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L57) | 唯一 holder owner，原 spawn 门槛与能力投影 | essential | keep | C-01 / C-10 |
| [linkDelegation、internal](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L73) | 原 parent 内部 CAS、确定 requestId、重放后重新读当前 attempt | essential | keep | C-02 |
| [repeated、executionLocation（2 个既有方法）](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L91) | 重放先于效果；真实工作区与只读准入 | essential context | keep | C-02 / C-06 |
| [dispatch 的 controller/abort/finally、dispatchAdmitted 的预检/route/预约/record/bind](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L112) | 卸载截止点、冻结输入及最先持久责任 | essential | keep | C-02 / C-06 |
| [launch 的 prepareTeam/提示词/两种执行分支](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L173) | 协作在模型前，保留工作区和任务边界 | essential | keep | C-03 / C-06 |
| [Workflow publish 回调的 verify/link/bind/assign](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L192) | 持久身份先于子写权限，Team 不替代身份验证 | essential | keep | C-05b / C-06 |
| [spawn 的兼容 request、验证 then/assign](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L201) | 单次启动兼容两种公开形状 | essential | keep | C-06 |
| [launch 的 validation/settled/running 顺序与 catch](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L212) | 快速结果不漏处理，调用前/后失败不同结论 | essential | keep | C-06 / C-07 |
| [verifyChild](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L246) | 空身份拒绝；live/cold parent 与规范 cwd | essential | keep | C-06 |
| [settle 的 result/dispose/Workflow snapshot 合并/保存/最终同步事务](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L270) | 工程终态唯一所有者 | essential | keep | C-07 / O-01 |
| [settle 的 Team finish、catch、cleanupFailure/finally](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L301) | 协作在真实结算后；失败不伪释放 | essential | keep | C-04c / C-07 |
| [interruptChild、releaseColdChild、cancel（3 方法）](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L323) | 空 ID 拒绝、精确停止、持有 holder 与失句柄不同处理 | essential | keep | C-08 |
| [reconcile、reconcileOne（2 方法）](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L383) | 接纳意图/旧快照候选/真实事实分离 | essential | keep | C-07 / C-08 |
| [coldSnapshot、assertStableSnapshot](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L396) | 被动无工作证明、输出期间版本稳定和最终实例检查 | essential | keep | C-07 |
| [close](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L475) | 截止新接纳，等待启动/清理，失败不关库 | essential | keep | C-08 |
| [storedAttempts generator](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L54) | 共享全库分页遍历，返回 aggregate 与 attempt | essential | keep | C-02 |
| [authorize 的内部原 parent 分支](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L547) | 移交后仍归原 attempt parent，不给新 leader 冒充权限 | essential | keep | C-02 |
| [execute 的 delegationDiagnostic/归档/交付检查](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L610) | 仅 terminal 诊断例外；身份不获得例外 | essential | keep | C-02 |
| [_reserve_attempt 的全库互斥、模式默认/null child、冻结结果](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L1266) | 无 child 仍预约 writer，旧 spawn 默认兼容 | essential | keep | C-02 |
| [_link_delegation 的存在性/active/field-once/run先于child/全库查重/assign](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L1295) | 有限字段原子回链，允许诊断不改验收 | essential | keep | C-02 |
| [contracts 的两个内部 schema、validateExecute 的 spawn 条件](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/contracts.js#L119) | 模式相关 child 合同，拒绝公开伪造 | essential | keep | C-02 / C-10 |
| [events TYPES 的 delegation 映射](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/events.js#L39) | 原事务的一级领域事件 | essential | keep | C-10 |
| [Service constructor bind callback、restoreBindings 的两处非空检查](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/service.js#L45) | 不创建 Map(null) 权限绑定，恢复仍核对 projectRoot | essential | keep | C-09 |
| [Service.capabilities](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/service.js#L210) | 公共能力仅为事实提示 | essential | keep | C-09 |
| [modelText fallback metadata](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/tools.js#L218) | 大响应仍给 mode/run/task/原因/诊断入口 | essential | keep | C-10 |
| [registerTools 的 run 描述、KEYSTONE_PROMPT（2 处）](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/tools.js#L250) | 告知 managed delegation/不重复派发/不重复 claim/验收分离 | essential | keep | C-10 |
| [四份产品文档的 changed paragraphs](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/README.md#L50) | 对齐路线、能力与证据限制 | essential | keep | C-10；各文档回执见元数据表 |

### 测试 Unit Inventory

以下每行都检查了测试 setup、行为刺激、关键断言与 cleanup；动态参数没有用一个代表 case 代替其他 case。共同结论为 `essential / keep`，引用 C-11；内部仅搭建数据的 trivial closure 按明确名称合组，不建议抽象成新测试框架。

| Unit / anchor | Purpose、显式分组与检查范围 | EvidenceRef |
|---|---|---|
| [core helpers 1–43](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation-core.test.js#L1) | 两个边界/错误谓词 `boundary/code`；setup 和 8 个命名局部入口 `requestId/r/request/run/task/reserveData/reserve/link`；真实 SQLite 与 request 唯一性；t.after 关库 | C-11 / C-02 |
| [core test 45](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation-core.test.js#L45) | 内部动作隔离、null/省略/默认 spawn 合同及公开 run 拒绝 mode 参数 | C-11 |
| [core test 66](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation-core.test.js#L66) | 无身份预约、冻结输入、跨工程 writer/reader、unknown 仍占责任 | C-11 |
| [core test 88](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation-core.test.js#L88) | 发布前无权限、发布后只自身产物、领域事件、结果至多 submitted | C-11 |
| [core test 121](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation-core.test.js#L121) | 三身份不可替换，混合写入回滚，诊断可更新 | C-11 |
| [core test 139](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation-core.test.js#L139) | spawn/workflow 全工程及 terminal 历史 child 唯一性 | C-11 |
| [core test 157](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation-core.test.js#L157) | dispatching/running/cancelling/unknown 四种发布与 terminal 三身份拒绝、纯诊断允许 | C-11 |
| [core test 179](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation-core.test.js#L179) | transfer 后原 parent、重放与不同事实的幂等冲突 | C-11 |
| [core test 195](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation-core.test.js#L195) | SQLite 三次打开/关闭，陈旧 revision、回执/事件/history 不重复，受控删除临时目录 | C-11 |
| [core test 223 / finish closure](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation-core.test.js#L223) | 完成真实模板合同后 delivered/archived 的 terminal 诊断；不改验收/身份 | C-11 |
| [core test 265](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation-core.test.js#L265) | 实际持久行去除 mode 的 legacy 形态，旧 child 不变 | C-11 |
| [replay test 7](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation-replay.test.js#L7) | 历史诊断 receipt 不让 live holder 丢新 child/run | C-11 / C-02 |
| [host tests helpers 9–20](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L9) | `settle/error/deferred/otherTask/assertNoListeners` 五个 helper，固定结算等待、故障/闸门及监听核对 | C-11 |
| [host test 22](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L22) | 固定脚本真的调用 agent，真实关联、一次 create/start、Team 完成只提交 | C-11 |
| [host test 58（legacy/current 两子例）](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L58) | 父 cwd 分流，双启动形状一次调用，Team disabled | C-11 |
| [host test 78](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L78) | 能力/事件撤除后原 holder 仍可 replay/cancel，无第二次启动 | C-11 |
| [host tests 99、116（2 例）](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L99) | 吞 child dispose 仍 unknown/互斥；holder 可 same-epoch 核对，普通 cold 不可 | C-11 |
| [host test 128（5 例）](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L128) | queue/descendant/controller/cursor/instance 每个破坏均不释放，listeners 清理 | C-11 |
| [host test 154](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L154) | 无发布不挂死；无 child 时核对/取消不发 null；模拟 reload 后恢复失败 holder 以核对 close | C-11 |
| [host test 183](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L183) | 两个只读 run 串扰拒绝，提前 child query fail-closed，快速完成的冷发布 | C-11 |
| [host test 207](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L207) | 移交/取消后迟到发布仍归原 parent，不重新 running | C-11 |
| [host test 236](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L236) | Team create flush 未明：可见回链、零模型调用、不重 create | C-11 |
| [host test 252（5 例）](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L252) | owner/edit/delete/reopen/completed 各种外部更改不覆盖；相同完成不重复提交 | C-11 |
| [host test 273](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L273) | get 与 CAS 间人工改派，只有一次更新且保留原 owner | C-11 |
| [host test 289](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L289) | Workflow null -> failed，自己的自动任务 tombstone | C-11 |
| [host test 299](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L299) | Team update flush 不明即使目标可见仍不升级、不补 complete | C-11 |
| [host test 315](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L315) | Workflow dispose rejection 保留 unknown，close 报失败 | C-11 |
| [host test 325](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L325) | close 期间迟到 publication 仍等待/排空结果与监听 | C-11 |
| [host test 341](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L341) | cold Workflow child 真观察、普通 epoch 门槛及 submitted | C-11 |
| [host test 365](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/delegation.test.js#L365) | Workflow 同步 validation 拒绝时证实未启动，无 listener 泄漏 | C-11 |
| [fixture/scoping/init 8–49](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js#L8) | `scopeData`、fixture、ctx.get/on/off/emit、agents.get/roots、workingDirectory.get、subagents.getProvider/listDescendants/interrupt/drainChildren；各字段/闭包逐读 | C-11 |
| [fixture activation 50–94](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js#L50) | `startActivation`、rejectResult、finish、dispose 四个关键方法；旧/新输入，真实形状事件与拒绝清理注入 | C-11 |
| [fixture state/observe 96–111](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js#L96) | `state`、`observeSession`、observation dispose 三方法，主动实例与持久证据不同 | C-11 |
| [fixture Workflow 113–155](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js#L113) | start、disposeChild、agent、publish、onAbort、run.dispose 六个命名单元及 result.then/finally；固定 SCRIPT 执行、计数、发布、吞清理注入 | C-11 |
| [fixture Team 156–186](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js#L156) | isEnabled/listTasks/getTask/createTask/updateTask 五方法；detached views、CAS、三 action、append 后错误 | C-11 |
| [fixture teardown 190–201](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js#L190) | cleanup failure 必须先被断言；模型是替身，显式关测试 SQLite 后仅删除核对过的临时根 | C-11 |
| [fixture convenience 202–283](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js#L202) | raw/create/read/mutate/run/currentArtifacts/report/readyTask 八个命名 closure，满足已有模板合同；没有削弱 gate 来造测试成功 | C-11 |

## Capability Comparison Evidence

### C-01 — 可选能力与目录分流

比较对象是“一个已验证 task cwd + parent -> 选择能产生真实 child 的完整路线”，不是只比较 start 方法名。公开 Service 目录选中 workflowEngine 和 subagents 两个执行 family；Inspect 的 WorkflowStartRequest 只有 script/meta/args/subagentProvider/maxTotalAgents/parent/signal，没有 childId/cwd。ASAR [PtcWorkflowRun 构造与 startChild](/opt/DeepSeek%20Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-workflow-ptc/src/host.ts#L157) 的 cwd 来自 workingDirectory.ensure(parent)，并在 startActivation 使用。候选 `workflowEngine.start({..., parent})` 对不同 worktree 无法表达所需 cwd；向 agent opts 加 cwd 又不在支持选项中。保留 `route` 的字符串相等/原因与精确 cwd spawn，不能修改父目录迁就。当前输入已 canonical；同字符串的保守判定不会把不同绑定放到父 cwd。

`ctx.get(name)` 正是 Inspect 推荐的可选访问方式；硬 inject 会使缺服务的旧宿主失去整个插件，故拒绝。capabilities 只表明服务/模式，不承诺实际目录适用、模型运行或验收。`service` 的 fallback 不是第二 registry；constructor 只持有既有 ctx 和 callback。层级选择：已存在平台能力优先；本地 policy 最少适配，不增依赖。

### C-02 — 预约、身份、CAS 与历史回执

完整结果是“冻结上下文 + 全库写互斥 + attempt + 有且仅有原 parent 能追加的真实身份”，现有 authoritative owner 是 Engine/Store。已检查 [store.list](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/store.js#L385) 与 [transact](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/store.js#L418)，不采用 overview/directory 作为扫描接口，因为其工作区/归档过滤会漏掉历史或邻工程。`storedAttempts(store)` 用现有分页生成器，两个消费者分别需要 aggregate 的 owner.readOnly 与 attempt 的 child；直接复制两套分页循环更冗余，`flatMap` 所有页也无收益。没有为 child 唯一性新增数据库索引/第二锁表，额外线性扫描成本见维度表。

候选“先 Workflow start 后一次 reserve+link”不能在启动前锁目录；“先造 UUID 当 Workflow child”不能保证真实关联。当前 null workflow reservation + runtime-only link 是最小能表达两阶段身份的结构。`_link_delegation` 的非空字段检查、active identity guard、field-once、workflow/run 先决条件和全库 child 查重保护不同不变量，不能只用 `assignFields` 合并替代；普通 Object.assign 也不能替代已校验字段白名单与 clone。身份字段 terminal 即使同值也拒绝，纯诊断例外不包含任何身份字段。

最强 keep 理由为“replay 不能覆盖后来身份”。对最终 `linkDelegation(record,data)` 调用检验：Store 返回历史 receipt，不能把其 entity 直接赋回 live record。当前单独读最新 requirement 后取 attempt 是必要的；replay 测试实际证明新 child/run 保留。hash 请求键只编码本次固定事实，不换键重试未知启动。所有 link 仍使用原 parent 身份，不借当前 leader。未将 Team / Workflow 的 CAS 替代 Keystone 的事务，因为它们不拥有冻结输入、目录责任、验收与事件。

### C-03 — Team 创建、未知回读与诊断

选中的公共 family 是 agentTeams：原输入为真实 live parent 与本 attempt 的 task 文本，输出需要实际 id、完整 snapshot、flush 已知性。[TeamService 与 TeamTaskBoard](/opt/DeepSeek%20Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-team/src/task-board.ts#L56) 的 create 返回 revision-one view，get 包括 tombstone，list 是非删除 detached views；[journal.appendAndFlush](/opt/DeepSeek%20Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-team/src/journal.ts#L63) 先 append 再 await flush，失败 code 明确为 TEAM_TASK_PERSISTENCE_UNCONFIRMED。没有 create 幂等键或可恢复 run/task 查询接口。

候选只 `await createTask` 并在 catch 重 create 会产生第二条任务；候选 catch 直接回报、丢掉可见 id 会留下无法关联的自动任务。保留 attempt 唯一 marker、list.filter 的唯一匹配要求、回链与原错；`find` 不能保留多匹配歧义检查。`getTask(parent,matches[0].id)` 不是持久化证明。对于当前同步且 detached 的 get/list，它并不提供 list 没有的字段；最小调用数量可用 `matches[0]`。这里按已定设计“list/get 精确定位”保留一次明确的单对象读取，标为 optional，不以“list 不够新”或“get 更持久”论证必要性，也不把这一很小调用当阻塞。

诊断保留原错误 code、有界文本，不吞创建失败后继续启动。若故障在任何 Team 记录前发生，launch 已知未调用模型而 settle aborted；若创建 append 后发生，则只清理本次自动记录，不碰用户任务。只有日志无法给 attempt 查询提供稳定关联，因此诊断写回既有内部动作，而非新增观测框架。

### C-04a — Team snapshot 与 reached 的必要字段

所需输出组合包括“不更新”“提交一次 CAS”“同一目标已达成”“协调失败”，不仅是 status Boolean。公共 `updateTask(parent,{taskId,expectedRevision,action,owner?})` 能提供原子 revision 比较，但没有 attempt marker 条件、同目标幂等键或人工编辑分类。Inspect/ASAR 的 task snapshot 含 subject/description/blockedBy/writeScopes、ownerId/status/revision；projectTaskView 仅派生 ready/warnings/ownerName 展示。

候选只比较 `current.status` 会把别人 owner/人工内容变化当本尝试完成；只比较 revision+1 也无法区分 edit/reopen/目标变更。`sameContent` 的四字段比较和 `reached` 的精确下一版、相同 owner/目标组合保留。JSON.stringify 对该闭合 schema 的字符串/数组有效且保留次序；通用 deep-equality 依赖没有必要。subject 等可变业务内容与只读派生 warning 不能混成 whole-object stringify，否则无关 readiness 变化会误报。

### C-04b — 单次 CAS、准入与唯一分配

最强 keep 假设是“公开 CAS 已经足够，能否直接 update 而不 get”。实际 [TeamTaskBoard.update](/opt/DeepSeek%20Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-team/src/task-board.ts#L118) 检查 native revision 与 native action，但 root 可以 reassign 或 complete，delete 也不要求未人工修改；它不知道“只能动本 attempt 自动任务”。因此最终调用仍须用 `expected` / current 判定本次所有权与 action 准入后，且 **只发一次** `updateTask`，不能 catch 后刷新 revision 抢回。

在 conforming immutable snapshot 下，正常路径相同 revision 已蕴含相同持久内容/status/owner；78–80 行的重复字段断言可以写短。这里把它们判为 optional/keep：它们在一个小表达式内直陈跨服务所有权前提，和 reached 共用同一比较，没有可观的状态或抽象负担；不把这种显式守卫作为本轮删除责任边界的建议，不宣称其数学上不可约。assign/finish 两个包装仅映射语义明确的 action，直接让 Runtime 在各处拼 reassign/complete/delete 会泄露 Team 策略。

专家自 claim 与 runtime reassign 是实际竞争。保留运行时唯一 reassign、prompt 要求 get 确认；Team get/update 不会启动 idle Agent，创建先于模型也只供查询，不代替模型启动。当前授权不允许改 Team 默认模式或增加唤醒/消息协议。

### C-04c — flush 不明与完成后的协调错误

候选 catch 时只 `if reached(current) return` 在 flush failure 情况下会把“已 append 可见”升级为已持久成功。实际 journal 证据否定这一候选；保留专门的 code 判断、coordinationFailed 与 coordinationError，不做第二次 CAS。重读失败保留最初 native code，而不是让观测失败替换原故障。

工程终态与 Team 完成是两个目的地，没有一个原生事务同时提交两边。候选 Team finish 在 `_settle_attempt` 前 await 会使最后核对到事务之间产生异步空窗；候选依 Team completed 直接验收违反合同。当前先同步结算再 Team finish，允许原 parent 的 terminal 纯诊断，是最小可解释的偏序。协调异常不能把已经确认的工程结果倒回运行，也不能掩盖人工任务变动。

### C-05a — 使用公开 Workflow 而不再造执行器

需求明确授权真实 Workflow agent() 接入，故 ladder 的“无实现/只写提示词/直接 spawn 满足全部需要”不成立。公开 README 推荐单次一般委派用 subagent，这是默认选择指导；本次已定集成要求是在该能力上挂接持久工程事实，因此固定一个 agent 的脚本是有意的受限适配，不引入 parallel/pipeline 第二调度器。调用形态为 `workflowEngine.start({script:SCRIPT,args:{prompt,label},parent,signal,subagentProvider:'spawn',maxTotalAgents:1,meta})`；没有 model/provider override、用户代码入口或私有 import。

Inspect 的 WorkflowRun 只有 id/meta/result/cancel/dispose，没有 childId、按 run 查询/恢复 API。因此本 run 的公开 agent-start 事件是不可省略的身份来源；不能从 result 文本猜身份。start 的同步请求错误依据当前公开合同是 publication 前拒绝，catch 才能标 keystoneNotStarted；返回 holder 后的任何 link/publication 失败都必须保留该 holder 并清理，不能退回另一次 spawn。

### C-05b — publication、ready 与错误组合

所需结果同时包含 child 身份、完成 verify/link/bind/assign 的 ready、run 的最终执行结果以及异常。现有 Promise.all/裸 event once 并不直接提供这个组合。`receive(info,child)` 必须过滤 run.id，检查 seq=1 与 child 非空，允许同 child 重复而拒绝第二身份；publication chain 串行验证，防止多个事件同时进入 field-once 事务；seenChild 不是可替换为“ready 已 resolve”的状态，因为晚到冲突仍须成为错误。

候选在 event 回调直接 resolve(childId) 再由 Runtime 验证，会让 launch 过早宣布 running 或 Team 分配早于真实 parent/cwd。当前 publish 回调的结果为核对过的 cwd，ready 在整个回调后 resolve；快结束 child 复用既有 verifyChild 冷投影，早业务请求未绑定时 fail-closed。result 先 await publication，再检查 publicationError/seenChild/agentsStarted，解决 ready 已成功后晚到错误仍不可提交的问题。ready/result 的 catch 是对被独立持有 Promise 的拒绝消费，不能简单删成 unhandled rejection。

当前 PTC 构造中 result 驱动被 Promise.resolve().then 延后，实际 agent-start 不会在 start 返回前同步发出；因此 queued 缓冲对当前实现不是必需。公开抽象 start/Event 合同并未给所有引擎承诺这一时序，保留该局部小队列支持 start 前已订阅的早到通知是 optional/keep 的兼容选择。本报告不声称已找到另一种实际安装引擎同步发布的实例，也不据此扩大宿主通过矩阵。

### C-05c — result 的部分可简化、部分必须保留

见 O-01 的完整输入/输出组合及实际调用者实验。删除的只是下游被覆盖的字段；publication/计数/null/stopReason/diagnostic 依然是最终状态的输入。`value === null` 不能随 output 转换删掉：普通 child failure 被 Workflow 返回 null 时，run 也可能 completed，直接看 run.stopReason 会把失败当成功。result rejection consumer 还要拒绝 ready，避免无发布的结束 run 让 dispatch 永久等待。

### C-05d — holder.dispose 与监听所有权

公共 run.dispose 已取消并等待脚本/child 清理；当前 PTC 还返回缓存 promise。候选仅返回 `dispose: () => run.dispose()` 丢失 publication drain 与 off；普通 finally 立即 off 又可能让已排队 publication 没有被完整观测。当前 wrapper 的 `finally(async()=>{await publication;off();})` 对本适配器负责，Runtime 的 cancelPromise 对整次 attempt 负责，两个缓存不是第二套原生 driver。memoized wrapper 可以不用缓存而在每次 dispose 重建同一 finally，但现状更直接表达一次监听清理，判 optional/keep，不因平台已有 memoization 就删除本地生命周期边界。

### C-06 — Runtime 接入、验证与旧启动形状

选中 subagents.startActivation family 的完整输出是精确预留 child + activation + accepted messageId，区别于 Workflow 先 run 后真实 child。当前 Inspect 显示顶层 parent/prompt/cwd，旧路径依 request；一次传入相同 request 对象的顶层字段与嵌套 request，保持单次调用。尝试当前形状失败再用旧形状会重复未知启动，故拒绝。fixture 两形状都断言 parent/prompt/cwd，但不是全部旧宿主实现的执行证据。

launch 的结果与 validation 立即观察、running 前读最新 cancelling 状态、调用前后失败分支保护不同边界。`verifyChild` 复用 canonicalDirectory、sessionQuery 与 workingDirectory，而不是另写路径算法；live 和 cold 分支分别核对 parent、目录投影并在 finally 释放 observation。仅原生 id存在或仅字符串 cwd 相同，都不能替代真实 child 核对。提示词不能当作 OS 文件只读隔离：原有 readOnly 是调度责任声明，本轮保留该既有边界，不声称添加了文件沙箱。

### C-07 — 结果保存与停止证明

最强短候选是 `await run.result; await run.dispose(); settle(...)`。公开声明看起来足够，但已读实际 [PTC disposeChild](/opt/DeepSeek%20Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-workflow-ptc/src/host.ts#L262)：child disposal rejection 被 catch/log 吞掉并移出 map，run.result/dispose 可正常完成。因此该候选不能证明 writer 已停止。必须在同一精确 holder 完成后复用 coldSnapshot；默认 false 的 epoch 前提仅这一路豁免。

对 coldSnapshot 的不同操作分别比较：listDescendants 捕获后代及 diagnostic；sessionController.state 检查驻留/运行/queue/pendingInput 与 cursor；sessionQuery 给 parent/cwd/last turn 与实际消息；agents.get 最后检查当前 live 实例。它们没有一项公开能力同时返回全结果组合，不能用某一单个“idle”取代。两个 snapshot 分居输出 FS await 前后，assertStableSnapshot 比较 stamps/cursor 后立即同步提交，避免保存结果期间的新 turn；只做一次快照不能固定这个时间窗。检查即便通过也只支持观察时刻，仍不声称全面跨进程锁。

`outputRecord` 沿用 HOME 项目路径、symlink/realpath 检查、content hash + wx、EEXIST 精确内容比较、有界 UTF-8 预览。`writeFile` 覆盖默认或把 preview 当完整结果都会丢证据。新 assertStableSnapshot 抽出了相同共享规则，两个消费者处的最终无-await顺序已核对；不需要新快照框架。Workflow stopReason 与 child 观察合并时保留 Workflow 非成功分类，Team finish 在最终事务之后；O-01 不触及这些必要操作。

### C-08 — 取消、冷恢复、close

公共 interrupt 是 fire-and-return，不证明停稳；drainDescendants 会关闭整个 root 的子代理准入，不能用来替换当前 continuing leader 的精确释放。目标 drain 不存在时保留精确 child interrupt + RUNTIME_UNCONFIRMED。无 child guard 必须在原生身份 API 之前；不能用 run.id 代 child.id。

有 activation 时 Runtime 是 holder owner，应复用其 dispose 并让 settle 终结；无 holder 的普通冷恢复仍需 epoch/真实观察。`records` 与 `launches/admissions` 不是重复状态：前者拥有已预约执行，后两者覆盖异步预检/启动期间尚未有 activation 的关闭窗口。候选只 Promise.allSettled(records 的 handles) 会漏掉预检；close 先 abort，再等 launches，再处置 remaining，再等 settled，最后报告 cleanupFailure，不允许以 allSettled 自身 fulfillment 宣称成功。

### C-09 — service 权限绑定与能力投影

原 children Map 和 restoreBindings 已是服务层权威；无需新增 run->task registry。候选给 null child 建 Map 条目会把不同尚未发布的预约混到一个键；restoreBindings 与 constructor bind callback 的非空检查各在独立入口，保留。实际 child 回链后仍走既有 assertChildWrite + Engine 当前 task input 校验；capabilities 只是只读响应元数据，没有替代授权。公开 Team/root身份查询不授予 Keystone leader 权限。

### C-10 — 合同、事件与用户说明

现有 define/validate vocabulary 能表达枚举/可选字段，但不能直接表达 mode 条件 required，故沿现有 validateExecute 局部语义检查，而非引入 JSON-schema 框架。内部动作自动进入 INTERNAL_ACTIONS，没有暴露给 PUBLIC_ACTIONS。事件复用 eventType/eventPayload 与相同 Store 事务，不为 delegation 建并行日志。

最终消费者包括工具的大响应 fallback；只在普通 attempt 对象上加字段会在较大工程的 fallback 丢失实际路线，当前 allowlist 补全必要。项目文档和 KEYSTONE_PROMPT 分别服务人/模型，不能仅因为内容相关就删去一个消费者。它们明确 capability 不证明完成、Team 不等于验收，不额外叙述已安装或真实运行。`src/**/*.js` 的已有发行白名单覆盖新增模块，无需改 exports/依赖/客户端生成物。

### C-11 — 测试与 fixture

复用原 fixture、node:test、assert 和真实 Store/Service，新增受控 Workflow/Team 接缝而不是启动第二个测试应用。先检查职责：测试必须能观察 start 的固定脚本实际调用 agent、真实事务与输出、Team CAS/归属、失败与 unknown，而不是仅调用次数；新 normal/negative 测试同时断言这些目的地。fixture 的 AsyncFunction 仅在测试执行已固定 SCRIPT，不是产品用户代码执行器。

候选把 fixture 替成真实宿主/模型会破坏可重复故障注入且要求当前 profile 改动；候选只模拟 methods called 会不能发现吞清理、CAS 人工改派或原 receipt 丢新绑定。保留真实 SQLite/FS 的测试 seam 与受控 host；两者证据明确分开。fixtures 的 await gate、beforeTeamUpdate、beforeWorkflowPublish 各对应不同失败时间窗，不强制合成一个泛用注入框架。teardown 对 RUNTIME_CLEANUP_FAILED 的断言后才关纯测试库、验证临时绝对根后删除，不能为“简化”直接吞异常。

## 适用维度与覆盖理由

| 维度 | 适用性、实际比较与结论 | 证据/边界 |
|---|---|---|
| 行为/正确性 | 适用：两路线、null/普通失败/取消、发布前权限、submitted 与 accepted 分离；未确认阻塞缺陷 | C-01/02/05/06/07；39 新测试 |
| 兼容/迁移 | 适用：旧 spawn 默认、null workflow restore、两种 start 形状；未改支持区间/SQL schema | C-01/02/06/09；完整旧宿主矩阵未执行 |
| 数据完整性/持久化 | 适用：冻结输入、全库唯一、CAS、历史回执、append-visible 与 flush-durable 分离 | C-02/03/04；真实 SQLite 重开测试 |
| 并发/生命周期/状态迁移 | 适用：重复请求、publication 交错、close 窗口、双快照到同步事务、unknown 锁 | C-02/05/07/08；第一持久变化到清理所有者已追踪 |
| 安全/信任 | 适用：trusted runtime-only link、原 parent、child 白名单、cwd 与输出路径；不把提示词当权限 | C-02/06/09；未引入凭据/网络协议，秘密管理子题 N/A |
| 性能/规模 | 适用：全库分页每次预约/首次 child link 扫描，context/aggregate/output 上限、listeners 释放；没有引入超出既有扫描模型的缓存或框架 | C-02/05d/07；未做大库性能基准，不宣称极限规模指标 |
| 观测/运维/回退 | 适用：mode/run/task/child/原因/诊断可查，错误 code 保留，cleanupFailure 阻止虚假 close | C-03/04c/08/10；回退需先停新模式，未执行部署回退 |
| 文档/测试/用户合同 | 适用：四份产品文档及 prompt/工具描述与源码一致，测试替身边界公开 | C-10/11；未把现有 check 当渲染证明 |
| 公开能力复用/块必要性 | 适用：按原输入+完整结果 family 检索 Workflow/Subagents/Team/Store；逐块给出最终候选和 keep 理由 | C-01～11；O-01 有真实 caller 对照实验；optional 守卫不宣称不可约 |
| 项目惯例/命名/API/维护性 | 适用：零 runtime 依赖、ESM、公开接缝、Engine 同步、Runtime 拥有句柄；adapter 无继承层次 | C-01/02/06/10/11；没有建议去责任/清理边界或引入框架 |
| 项目原生基线 | 适用：HOME 数据、人工命令权限、精确目录停止、事件一等事实、旧版本事实与当前证据分层 | Scope / C-02/07/08/10 |
| 客户端 Slot/主题/视觉与构建实现 | 变更实现 N/A：没有客户端/locale/Slot 代码差分；已有生成物检查为主代理提供事实，非本审阅重跑 | 仍不能推出 Electron/浏览器显示正确 |

简化专用八维也已落到上述比较：ordered ladder/shared owner 为 C-01/02/05a/10；操作级复用为全部 C；数据 shape/ownership/lifetime 为 C-02/04/05/07；控制流为 C-03/05/06/08；命名与 API 为 C-01/04b/10；重复与项目 helper 为 C-02/06/07/11；错误与观测为 C-03/04c/05/08/10；测试可读性为 C-11。没有从函数很短或检查已通过推导某个维度 N/A。

## 验证

本审阅实际执行：

```text
pwd
git status --short
git rev-parse HEAD
git branch --show-current
git diff --stat
git diff --cached --stat
git log --oneline b49c9ab6a5c7ef884d2e3497da6ab10430082997..HEAD
git diff --unified=5 -- src/contracts.js src/engine.js src/events.js src/runtime.js src/service.js src/tools.js test/host-fixtures.js
git diff --unified=3 -- README.md docs/architecture.md docs/compatibility.md docs/usage.md
node --test --test-reporter=spec test/delegation-core.test.js test/delegation-replay.test.js test/delegation.test.js
```

最后一条后台 job `bash-20983940e5704ca7` 已收集：39 tests，39 pass，0 fail/cancelled/skipped/todo，18719.654919 ms，exit 0。SQLite ExperimentalWarning 是 Node 自身提示，不是失败。没有为了审阅重复运行已通过全量测试。

主代理提供的 [unit-r01.log](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/unit-r01.log#L388) 实际尾部为 356/356，0 fail/cancelled/skipped；其全量、scripts/check、生成物及 diff check 是上游执行证据，不冒充本审阅执行。它们不能证明真实模型、当前 profile 已装本代码、Electron 窗口或旧宿主全矩阵。

O-01 的额外命令是 `node --input-type=module` 通过 stdin 运行以下隔离比较；后台 job `bash-950acfa1de26468e` 已收集，exit 0：

```js
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { fixture } from './test/host-fixtures.js';
async function observe(candidate, outcome) {
  const cleanup = [];
  const f = await fixture({ after(fn) { cleanup.push(fn); } }, {
    workflow: true, team: true, nativeShape: 'current',
    ...(outcome === 'null' ? { workflowValue: null } : {}),
  });
  try {
    if (candidate) {
      const owner = f.service.runtime.delegation;
      const start = owner.startWorkflow.bind(owner);
      owner.startWorkflow = (...args) => {
        const activation = start(...args);
        activation.result = activation.result.then(({ output, structured, ...remaining }) => remaining);
        return activation;
      };
    }
    const { task } = await f.readyTask();
    const response = await f.run('dispatch', { taskId: task.id });
    assert.equal(response.ok, true);
    if (outcome === 'cancel') await f.run('cancel', { attemptId: response.result.entity.id });
    else f.controls[0].finish({ stopReason: 'completed', output: [
      { type: 'text', text: '原始甲' }, { type: 'text', text: '原始乙' },
    ] });
    await Promise.all([...f.service.runtime.records.values()].map(record => record.settled));
    const r = await f.read();
    const attempt = r.attempts[0];
    const raw = JSON.parse(await readFile(fileURLToPath(attempt.outputUri), 'utf8'));
    return {
      attempt: attempt.status, stopReason: attempt.stopReason, task: r.tasks[0].status,
      reviewed: r.tasks[0].review, output: attempt.output, rawOutput: raw.output,
      structuredPresent: Object.hasOwn(raw, 'structured'), diagnostic: raw.diagnostic,
      team: f.teamTasks.get('task-1').status,
      listeners: [...f.listeners.values()].reduce((sum, values) => sum + values.size, 0),
    };
  } finally { for (const fn of cleanup) await fn(); }
}
for (const outcome of ['completed', 'null', 'cancel']) {
  const baseline = await observe(false, outcome);
  const candidate = await observe(true, outcome);
  assert.deepEqual(candidate, baseline);
  console.log(JSON.stringify({ outcome, equivalent: true, result: candidate }));
}
```

三个输出均 `equivalent:true`：completed 为 attempt completed / task submitted / Team completed；null 为 failed / planned / deleted；cancel 为 interrupted / planned / deleted。均 review=null，listeners=0，raw 无 structured。该实验改变的仅是测试进程里 activation 结果对象，不写任何源码，也没有持久化到用户 HOME/profile。

## 未覆盖项与残余边界

1. 当前 ASAR/Inspect 说明的是可用公共 API 和实现语义，不能证明 worktree 插件已安装/加载，不能把读取到能力当实际新路径已运行。
2. 没有真实模型、Electron shell/视觉、安装/升级、精确 Desktop 容器或整个支持版本矩阵。旧宿主只有相应形状 fixture 与历史兼容合同；旧 Workflow 实现是否支持本次所有 per-run options 不是本审阅的实测结论。
3. Workflow 没有公开可恢复 run 查询；空 child 丢 holder 只能 unknown。冷恢复不自动补 Team complete/delete，Runtime record 中的 Team snapshot 不持久化。这是已定保守边界，不建议以猜测/新 registry 缩短它。
4. Team fixture 的冲突 code 用 TEAM_TASK_CONFLICT，实际当前宿主是 TEAM_TASK_STALE_REVISION；fixture Workflow text join 用换行，实际无 schema agent 返回文本 join 为空字符串。实现按原 code 透传，且结算保存原始 child blocks，本审阅未据这两种替身细节提出产品缺陷；它们限制了“替身等于宿主全语义”的说法。
5. 没有运行大库性能基准或跨进程外部 writer 证明。现有扫描/责任和只读声明没有变成 OS 文件锁；不以单测通过承诺这些能力。
6. O-01 尚未应用。没有为旧代码以外的整个仓库做清理；optional keep 仅是当前范围的有界取舍，不是不可再简化证明。

## Source Navigation 与读取回执元数据

固定入口如下；所有 snapshot 内源码先 inventory 再 source-read。源码 identity 不是语义通过：

```text
node /home/scutech-yyh/.agents/skills/review-packet-gate/scripts/review-target-digest.mjs source-inventory --code-root /home/scutech-yyh/WORKSPACE/harness/dsh-keystone --snapshot .changes/keystone-native-delegation/reviews/materials/implementation-r01-source.json --json
node /home/scutech-yyh/.agents/skills/review-packet-gate/scripts/review-target-digest.mjs source-read --code-root /home/scutech-yyh/WORKSPACE/harness/dsh-keystone --snapshot .changes/keystone-native-delegation/reviews/materials/implementation-r01-source.json --path <relative-path> --start <start> --end <end> --json
```

snapshot_digest：`sha256:7894e5353dd3ba324eb21cc72044a0dc00049c5d0175427ea8e3a1788704cd0f`。下表 path/range/sha256 来自实际 source-read 回执；hash 是整个文件 identity，range 是本次交付读取切片。docs 同时用完整 git diff 核对所有 changed paragraphs；其 source-read 输出仅筛选相关行用于导航，不声称未显示的非变更正文经过逐字语义审阅。

| path | start_line–end_line（多次读取逐项保留） | sha256 |
|---|---|---|
| src/delegation.js | 1–170；138–148；72–98（后两切片在 source-check 修正调用中再次核对） | e368e8108c6e369388bd57c6a15cafdff3aa81f97d01f97ed0fe4cfd6bb31a97 |
| src/runtime.js | 1–493；274–302（最终核对再次读取） | 19f828e7b489ae6dcb85eaad114d3d06ac84beb6ea197cf3f4669ecd99a5b557 |
| src/engine.js | 1–120；515–665；1240–1450；300–380；270–299；390–405；1295–1311（最终核对再次读取） | 6125ce50f4da06c195d2e14d2145253e8dbb7d5f0155ec41e4f38515c76ba646 |
| src/contracts.js | 1–258 | d3404f319e58711f36423e4d17f32bbcb724861125ea239b3619e69d61d44754 |
| src/service.js | 1–260；275–430；430–455 | 6172c24cbfaacab093a7a0fe4980085603ee82698624f3f61e4c459dfd63ad55 |
| src/tools.js | 1–267 | 34faf4006e2baaebc47c4c990659ef1969777fdfcf9299675fa290aeb48e17ff |
| src/events.js | 1–61 | 85f38b1954845bfaa757a11d7d733fcda8c3401c8933aef6593f965e7e363e78 |
| src/store.js | 332–430；430–478 | 5721852d9a944ae3d6c77c16d0cbd5e241a2e4f0dbc68a258deb652692520297 |
| src/git.js | 1–155 | ef7977875799e2b185180a9d25ca76539df1f5a42ac61f2ea555017a08f10141 |
| index.js | 1–70 | 993a14e1531d0cbdc69b8c1ef78a2ffb3da60a4b2ca8a9f50d88b95c39e345c7 |
| package.json | 1–66 | 09d7b7474308cc27045c996a644db24d0a4dc430397694d2399da22deee1e962 |
| test/delegation-core.test.js | 1–160；161–277（默认 end 被 helper 限到160，已续读） | 1ef11c380f43fe728cb95142f083836d5f50c348da5f781ccb3ec93896d207e4 |
| test/delegation-replay.test.js | 1–30 | dae2c53768f562d1f7ea302f34faaff962dcb02a8c9593df408dbc39915e6e34 |
| test/delegation.test.js | 1–373 | 71cc343d044b84afdc65aad649a0fa1ff510a5c62081e76c4f4aa7b1fd87660d |
| test/host-fixtures.js | 1–160；161–285（已续读） | 79c809055c3db81ec57bdb80e94d62abb4195ddda5059e32ba6482ad4f2cc3d3 |
| test/runtime.test.js | 1–350 | 8b77280429360d3e818e312d860e7a891e768d622d8b4c571717f02e242a58c2 |
| test/contracts.test.js | 1–148 | 6fad0c7057753d2bf9cc635b9315da2508a47e36cdc21ad02b5376b43d9b39ac |
| test/events.test.js | 1–22 | 5ef3274c18232fe81dd66b7404f010d096a6edf1e5a1fd61393d49ec89a375f5 |
| README.md | 1–119 | 18c53911682d339e05f5629eb93eafa54b72a33b8b13030762ca5475f6ad9520 |
| docs/architecture.md | 1–116 | 10381204497768b4183caeee622a33924cff79379f110e433ca41ccf554465ec |
| docs/compatibility.md | 1–79 | 7fbcd9b8253b2e972b1e602b7ee7999df7ce7bd60a569cbdf89c1af49460b642 |
| docs/usage.md | 1–127 | aa461b2c5068be325e4145945167c5331603d65dedbf21ddb9e1a337981a99fb |
| .rules/development.md | 1–100 | 90b0d726223f5e8b385c28ad461df16b4c076fc83a46bab4062790d35b6d915e |
| .changes/keystone-native-delegation/requirements.md | 1–39 | ae6d389d404332817722fa95690fccdf4e6934a024b128784aa8a30f7ee08d0a |
| .changes/keystone-native-delegation/design.md | 1–68 | 6afba0e9edac2a79f653c3774259adfba6ea0959c8c64d6f17f9ed1456c123b5 |
| .changes/keystone-native-delegation/implementation-design/01-problem.md | 1–35 | a928a635b01a91d71530de7ee2db9d7023d47a44b33e351b146e91e4db156759 |
| .changes/keystone-native-delegation/implementation-design/02-code-topology.md | 1–32 | 3c8d3eab8023ba8ce786c8953f722643ad4b562bd4f138f99cdb9a9b3d39e81c |
| .changes/keystone-native-delegation/implementation-design/03-class-design.md | 1–27 | 08028d12c441ebbd6dc48ef84855a072ffa9735b5cc06a68409cfe64023f3131 |
| .changes/keystone-native-delegation/implementation-design/04-runtime-flow.md | 1–33 | 3759b5e9637d2ef9832f7e6c0a23bce8212c835099c7e37a7dcf16a03d19f38e |
| .changes/keystone-native-delegation/implementation-design/05-error-model.md | 1–30 | 623fdbb2eebc1446f6335202360cf955b21e548a26b61e034631d696bc47b4ff |
| .changes/keystone-native-delegation/implementation-design/06-implementation-plan.md | 1–24 | 5e61207151071790629580b54418b5de06cf001c9189b2d56de64b3020c5b013 |
| .changes/keystone-native-delegation/implementation-design/07-constraints.md | 1–25 | 8fc67357ce76139e9866f305df22144dc185d5ff5443011ccdb807aa1b337af8 |
| .changes/keystone-native-delegation/implementation-design/README.md | 1–95 | 66e18e6f0b3fe8aeb4271ea51bb5d8dc81b5e7b460a12f45be01edb5db7001eb |

最终源核验尝试：直接 CLI `source-check --evidence /dev/stdin` 在 execFileSync 的输入 fd 下返回 `SOURCE_EVIDENCE_GAP: read receipts are unavailable or invalid`，exit 1，未把这次调用当通过。随后同脚本导出的 `checkSourceEvidence(root,snapshot,receipts)` 对四份真实切片回执和整个 snapshot corpus 做同一检查，不写临时证据文件，exit 0，原始返回如下：

```json
{"status":"ok","snapshot_digest":"sha256:7894e5353dd3ba324eb21cc72044a0dc00049c5d0175427ea8e3a1788704cd0f","source_identity_verified":true,"semantics_verified":false,"gaps":[]}
```

这只证明 snapshot 当前字节与这些回执一致。语义依据仍是 C-01～11 和 O-01 的实际调用者比较。

### 四份 material comparison 的原始 source-read receipts

以下保存最后一次工具实际返回的四个对象，字段和 lines 未重写；便于 lead 提取成数组执行相同 source-check。其他完整源码内容可由上表固定调用重现，未另建证据文件。

```json
[{"format":"review-source-read","snapshot_digest":"sha256:7894e5353dd3ba324eb21cc72044a0dc00049c5d0175427ea8e3a1788704cd0f","path":"src/delegation.js","sha256":"sha256:e368e8108c6e369388bd57c6a15cafdff3aa81f97d01f97ed0fe4cfd6bb31a97","start_line":138,"end_line":148,"lines":[{"number":138,"text":"    const result = Promise.resolve(run.result).then(async value => {"},{"number":139,"text":"      await publication;"},{"number":140,"text":"      if (publicationError) throw publicationError;"},{"number":141,"text":"      if (!seenChild) throw new KeystoneError('RUNTIME_UNCONFIRMED', 'Workflow 已结束但没有可核对的真实子身份。');"},{"number":142,"text":"      ensure(value.agentsStarted === 1, 'RUNTIME_UNCONFIRMED', 'Workflow 启动数不符合固定单专家合同。');"},{"number":143,"text":"      return { stopReason: value.stopReason === 'cancelled' ? 'aborted'"},{"number":144,"text":"        : value.stopReason === 'completed' && value.value !== null ? 'completed' : 'error',"},{"number":145,"text":"      output: typeof value.value === 'string' ? [{ type: 'text', text: value.value }] : [],"},{"number":146,"text":"      ...(value.value === null ? {} : { structured: value.value }),"},{"number":147,"text":"      ...(value.error ? { diagnostic: `${value.errorCode || 'WORKFLOW_ERROR'}: ${value.error}` } : {}) };"},{"number":148,"text":"    });"}]},{"format":"review-source-read","snapshot_digest":"sha256:7894e5353dd3ba324eb21cc72044a0dc00049c5d0175427ea8e3a1788704cd0f","path":"src/runtime.js","sha256":"sha256:19f828e7b489ae6dcb85eaad114d3d06ac84beb6ea197cf3f4669ecd99a5b557","start_line":274,"end_line":302,"lines":[{"number":274,"text":"      let result = await record.activation.result;"},{"number":275,"text":"      try { await record.validation; } catch (cause) {"},{"number":276,"text":"        if (record.activation.workflow) throw cause;"},{"number":277,"text":"        result = { ...result, stopReason: 'error', diagnostic: `实际目录/身份核对失败：${cause.message}` };"},{"number":278,"text":"      }"},{"number":279,"text":"      record.cancelPromise ??= record.activation.dispose();"},{"number":280,"text":"      await record.cancelPromise;"},{"number":281,"text":"      const attempt = record.attempt;"},{"number":282,"text":"      let observed;"},{"number":283,"text":"      if (record.activation.workflow) {"},{"number":284,"text":"        // Workflow may swallow child.dispose errors. Only this exact holder has"},{"number":285,"text":"        // observed result + dispose; all passive stopping checks still apply."},{"number":286,"text":"        observed = await this.coldSnapshot(attempt, undefined, true);"},{"number":287,"text":"        result = { ...observed.result, stopReason: result.stopReason === 'completed'"},{"number":288,"text":"          ? observed.result.stopReason : result.stopReason,"},{"number":289,"text":"        ...(result.diagnostic ? { diagnostic: result.diagnostic } : {}) };"},{"number":290,"text":"      }"},{"number":291,"text":"      const saved = await outputRecord(entry, requirementId, attempt, result);"},{"number":292,"text":"      if (observed) {"},{"number":293,"text":"        const final = await this.coldSnapshot(attempt, undefined, true);"},{"number":294,"text":"        this.assertStableSnapshot(observed, final);"},{"number":295,"text":"      }"},{"number":296,"text":"      // No await from the final snapshot/instance guard to this transaction."},{"number":297,"text":"      this.internal(entry, requirementId, '_settle_attempt', {"},{"number":298,"text":"        attemptId, stopReason: result.stopReason, ...saved,"},{"number":299,"text":"        ...(result.diagnostic ? { diagnostic: String(result.diagnostic).slice(0, 16_384) } : {}),"},{"number":300,"text":"      }, `terminal:${attemptId}`, attempt.parentSessionId);"},{"number":301,"text":"      record.cleanupFailure = null;"},{"number":302,"text":"      await this.delegation.finish(record, result.stopReason === 'completed');"}]},{"format":"review-source-read","snapshot_digest":"sha256:7894e5353dd3ba324eb21cc72044a0dc00049c5d0175427ea8e3a1788704cd0f","path":"src/delegation.js","sha256":"sha256:e368e8108c6e369388bd57c6a15cafdff3aa81f97d01f97ed0fe4cfd6bb31a97","start_line":72,"end_line":98,"lines":[{"number":72,"text":"    const reached = task => sameContent(expected, task) && task.revision === expected.revision + 1"},{"number":73,"text":"      && (action === 'reassign' ? task.ownerId === child && task.status === 'in_progress'"},{"number":74,"text":"        : action === 'complete' ? task.ownerId === child && task.status === 'completed' : task.status === 'deleted');"},{"number":75,"text":"    try {"},{"number":76,"text":"      const current = service.getTask(parent, expected.id);"},{"number":77,"text":"      if (reached(current)) { team.task = current; return; }"},{"number":78,"text":"      ensure(current.revision === expected.revision && sameContent(expected, current)"},{"number":79,"text":"        && current.status === expected.status && current.ownerId === expected.ownerId,"},{"number":80,"text":"      'TEAM_TASK_CHANGED', '共享任务已被修改，未覆盖人工改派、编辑、重开或删除。');"},{"number":81,"text":"      if (action === 'reassign') ensure(child && current.status === 'pending' && !current.ownerId && current.ready,"},{"number":82,"text":"        'TEAM_TASK_CHANGED', '共享任务不再是可分配的自动任务。');"},{"number":83,"text":"      else if (action === 'complete') ensure(current.status === 'in_progress' && current.ownerId === child,"},{"number":84,"text":"        'TEAM_TASK_CHANGED', '共享任务不再属于本次专家。');"},{"number":85,"text":"      else ensure(current.status === 'pending' && !current.ownerId || current.status === 'in_progress' && current.ownerId === child,"},{"number":86,"text":"        'TEAM_TASK_CHANGED', '共享任务已不适合自动清理。');"},{"number":87,"text":"      team.task = await service.updateTask(parent, {"},{"number":88,"text":"        taskId: current.id, expectedRevision: current.revision, action,"},{"number":89,"text":"        ...(action === 'reassign' ? { owner: child } : {}),"},{"number":90,"text":"      });"},{"number":91,"text":"    } catch (cause) {"},{"number":92,"text":"      // A single CAS is enough. Re-read only to classify an already achieved intent."},{"number":93,"text":"      try {"},{"number":94,"text":"        const current = service.getTask(parent, expected.id);"},{"number":95,"text":"        if (cause.code !== 'TEAM_TASK_PERSISTENCE_UNCONFIRMED' && reached(current)) { team.task = current; return; }"},{"number":96,"text":"      } catch { /* Original native code remains the diagnostic. */ }"},{"number":97,"text":"      team.coordinationFailed = true;"},{"number":98,"text":"      this.diagnostic(record, cause);"}]},{"format":"review-source-read","snapshot_digest":"sha256:7894e5353dd3ba324eb21cc72044a0dc00049c5d0175427ea8e3a1788704cd0f","path":"src/engine.js","sha256":"sha256:6125ce50f4da06c195d2e14d2145253e8dbb7d5f0155ec41e4f38515c76ba646","start_line":1295,"end_line":1311,"lines":[{"number":1295,"text":"  _link_delegation(r, data) {"},{"number":1296,"text":"    const attempt = entity(r, 'attempt', data.attemptId);"},{"number":1297,"text":"    const identities = ['workflowRunId', 'teamTaskId', 'childSessionId'];"},{"number":1298,"text":"    ensure([...identities, 'coordinationError'].some(key => Object.hasOwn(data, key)), 'INVALID_INPUT', 'A delegation identity or diagnostic is required.');"},{"number":1299,"text":"    if (identities.some(key => Object.hasOwn(data, key))) ensure(activeAttempt(attempt), 'STAGE_BLOCKED', 'A terminal attempt can only receive coordination diagnostics.');"},{"number":1300,"text":"    for (const key of identities) {"},{"number":1301,"text":"      if (data[key]) ensure(!attempt[key] || attempt[key] === data[key], 'INVALID_INPUT', 'Delegation identity cannot change.', { attemptId: attempt.id, field: key });"},{"number":1302,"text":"    }"},{"number":1303,"text":"    if (data.childSessionId && !attempt.childSessionId) {"},{"number":1304,"text":"      ensure(attempt.executionMode === 'workflow', 'INVALID_INPUT', 'Only a workflow reservation may acquire a child id after reservation.');"},{"number":1305,"text":"      ensure(attempt.workflowRunId || data.workflowRunId, 'INVALID_INPUT', 'A workflow run must be linked before its child id.');"},{"number":1306,"text":"      for (const { attempt: other } of storedAttempts(this.store)) {"},{"number":1307,"text":"        ensure(other.childSessionId !== data.childSessionId, 'INVALID_INPUT', 'Native child id is already reserved in another attempt.', { attemptId: other.id });"},{"number":1308,"text":"      }"},{"number":1309,"text":"    }"},{"number":1310,"text":"    assignFields(attempt, data, [...identities, 'coordinationError']);"},{"number":1311,"text":"    return outcome(r, attempt, 'attempt');"}]}]
```

### Snapshot 之外的公共能力证据

实际调用 `cordis_inspect_list` 后，依其 manifest 调用了 Host Service.listService 的目录和 `workflowEngine`、`agentTeams`、`subagents` 精确合同，以及 Host Event.listEvents 的 `workflow/agent-start`。这些是只读 Inspect，不是业务调用。

安装身份只打印 DSH_PROFILE/DSH_INSTALL_DIR/DSH_NODE_EXECUTABLE：desktop；CLI anchor 位于 app.asar 内；ELECTRON_RUN_AS_NODE 所用的是 `/opt/DeepSeek Harness/deepseek-harness`，报告 Electron 44.7.0。读取的 [Workflow package manifest](/opt/DeepSeek%20Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-workflow/package.json#L1) 版本是 0.2.2-rc.3。首次按复数名定位 Team 包得到 MODULE_NOT_FOUND，之后列举已知 @deepseek-ai 包目录，只选实际 `dsh-agent-team`；没有据猜测的包名作结论。

直接通过 read 读取的公共源码/说明：

- [Workflow README](/opt/DeepSeek%20Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-workflow/README.md)：1–142，programmatic start、holder、无恢复接口与选择指导。
- [PTC engine index](/opt/DeepSeek%20Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-workflow-ptc/src/index.ts)：1–195，start validation、per-run options、event containment/返回路径。
- [PTC host](/opt/DeepSeek%20Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-workflow-ptc/src/host.ts)：1–250 与251–338，parent cwd、子启动、结果/清理等待、吞 dispose 错误。
- [PTC runtime](/opt/DeepSeek%20Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-workflow-ptc/src/runtime.ts)：1–250，agent opts、string/null 与子结果处理；未声称审阅整个 PTC 包。
- [Team README](/opt/DeepSeek%20Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-team/README.md)：1–200，Team 选择、root/成员、CAS、flush 与限制。
- [Team Service](/opt/DeepSeek%20Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-team/src/index.ts)：1–165，isEnabled/create/get/list/update 的公开入口。
- [Team task board](/opt/DeepSeek%20Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-team/src/task-board.ts)：1–280，实际 CAS/action/owner/continuable assignee 判定。
- [Team journal](/opt/DeepSeek%20Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-team/src/journal.ts)：1–76，串行与 append-before-flush。
- [Team task view](/opt/DeepSeek%20Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-team/src/task-view.ts)：1–56，get/list 共用的 detached snapshot 与派生字段。

这些文件未被加入或暗中视为原 implementation-r01-source snapshot 的一部分；ASAR 源码比较支持当前接口语义，不能为旧发行版提供逐字身份断言。
