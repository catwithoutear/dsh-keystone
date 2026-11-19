---
artifact: review-round
status: draft
tags: [review]
description: "workflow agent-3 独立委派方案审查与修订复核"
---
# delegation-design Review Round 1

## Decision

首轮独立意见：`NOT_READY`，原始报告保持原结论。当前修订的有界复核 gate 为 `READY_WITH_NOTES`，证据、处置和未验证项见 [Bounded Re-review r02](#bounded-re-review-r02)；该新增意见不覆盖首轮历史。

## Findings

| ID | Severity | Resolution |
|---|---|---|
| F1 | 高，阻断 | 首轮：Workflow dispose 返回不足以证明子执行真实清理；修订复核另见后文。 |
| F2 | 中，阻断 | 首轮：运行时 reassign 与专家领取、Team CAS 冲突协议未闭合；修订复核另见后文。 |

## Original Report Provenance

- 原始执行：`workflow-c567d1f0f4d94196`，独立审阅者 `agent-3`。
- Timeline：`tree-822f14750428c705 / delegation-design`；首轮 Team task：`task-3`。
- 首轮 source snapshot：`reviews/materials/delegation-design-source.json`，digest `sha256:4a86249ba87ee4c558a98f69c0cac217946f09ca1a851069d1aafd84d1207f36`。
- 下节逐字保存首轮最终返回；其 source-read 原始工具输出及身份/覆盖说明是首轮证据，不能被新快照替代。

## Original Report (Immutable Return)

独立结论：**NOT_READY**。接入方向可行，公开 Workflow/Team 能力足以承担原生执行和协作任务板；当前冻结设计仍有一个停止证明与安装源码的矛盾，以及一个 Team 状态协议缺口。修订这两处后可继续实施，无需改变本轮授权方向。

本意见只针对当前方案与实施设计，不代用户确认。Timeline 引用为 `tree-822f14750428c705 / delegation-design`；Team `task-3` 已领取并完成，最终 revision 为 3。未编辑设计、代码、配置或 Keystone 数据，未实施 S1/S2/S3。

**F1｜阻断，高优先级：安装实现会吞掉子执行清理错误，不能仅凭 Workflow dispose 返回释放目录责任。**  
涉及 CQ-05、CQ-07、CQ-08、AQ-04、AQ-05。

[方案:49](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/design.md#L49>) 与[运行流程:15](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/implementation-design/04-runtime-flow.md#L15>)以等待 Workflow result/dispose 后进入终态为正常路径；[错误模型:26](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/implementation-design/05-error-model.md#L26>)只明确了“dispose 异常保持 unknown”。

实际安装的 [host.ts:262–267](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-workflow-ptc/src/host.ts#L262-L267>)对 `record.run.dispose()` 的异常只记 warn，随后删除 child record。[host.ts:177–180](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-workflow-ptc/src/host.ts#L177-L180>)的 Workflow `dispose()` 等待 `result`；[host.ts:325–336](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-workflow-ptc/src/host.ts#L325-L336>)的最终清理仍使用这个吞异常的方法。因此，即使 Workflow result 和 dispose 均正常返回，也不能据此断言实际 child、后代及队列全部释放。若直接沿用[当前 settle:243–249](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L243-L249>)提交终态，就可能在原生工作仍存活时释放写目录。

最小修订可采用主代理提出的复用方案：

- 只有持有本次精确 Workflow activation、已正常观察 result 且已等待 dispose 的内部结算路径，可通过默认关闭的内部参数跳过 [coldSnapshot:337–338](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L337-L338>)的 epoch 差异守卫。
- 保留 [coldSnapshot:339–374](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L339-L374>)对后代诊断、驻留实例、运行/队列/待输入、父身份、cwd、最后结束事件、cursor 和真实输出的检查。
- 复用 [reconcileOne:389–398](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L389-L398>)的两次快照、stamps/cursor 相等、最终实例不存在，以及最后检查到同步事务之间无 `await` 的约束。
- 空 child、缺少 sessionController、仍驻留或排队、快照变化、result/dispose 拒绝均保持 unknown。普通冷恢复不得获得 epoch 豁免。

这比另建停止检测器更小。单独检查 `agents.get()` 缺少后代与队列证明；`subagent/end` 只表示执行结算；当前公开服务没有可用的精确 `drainChildren()`。不能改用继续工作的 leader 的 `drainDescendants()`，其准入关闭风险已经由[现有源码:273–284](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L273-L284>)明确记录。

**F2｜阻断，中优先级：运行时分配与专家领取需要一个明确的 Team 状态协议。**  
涉及 CQ-02、CQ-06、CQ-07、AQ-03、AQ-04。

[方案:46–47](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/design.md#L46-L47>)同时要求专家输入包含“领取步骤”，并要求运行时通过 Team CAS 分配真实 child；[接口草案:23](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/implementation-design/03-class-design.md#L23>)尚未规定这两条路径相遇时如何处理。

安装的 [task-board.ts:189–203](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-team/src/task-board.ts#L189-L203>)在 `reassign` 时直接设置 `in_progress` 和 owner；[task-board.ts:143–149](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-team/src/task-board.ts#L143-L149>)的 `claim` 只接受 pending。因此，运行时分配后专家再领取会直接失败。专家自行 complete 与运行时 finish 也可能相撞，因为 [task-board.ts:179–182](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-team/src/task-board.ts#L179-L182>)只允许从 in_progress complete。

建议最小补齐一个协议：

运行时作为自动关联的唯一分配者；专家先 get，确认已经是自己拥有的 in_progress 时直接执行，不重复 claim。CAS 冲突后按最新 owner/status 分类：已达到同一目标视为已实现；外部 owner、deleted 或其他人工变动只记录协调诊断，不靠重读 revision 后强制抢回。finish 读取到 completed 时不重复 complete；失败清理只针对本次自动任务，并保留 unknown 不清理的既定约束。

**需要随实施携带的约束与备注。**

- **空 child 是“尚未获得真实成员身份”，不是可操作身份。** 预约先于外部调用、冻结输入和目录责任的方向成立。实现时须修正[预约查重:1266–1274](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L1266-L1274>)，不能让多个 null 互相冲突；也不能让 null 进入 restore、interrupt、listDescendants 或 sessionQuery。合同可采用省略输入字段、内核规范化为 null，避免仅为此扩大通用 schema 验证器；[当前验证器:161–164](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/contracts.js#L161-L164>)尚不支持 `type: 'null'`。

- **事件绑定方案可行，但监听必须是观测者。** 已独立 Inspect 验证 `workflow/agent-start` 为 emit 通知。安装的 [host.ts:215–241](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-workflow-ptc/src/host.ts#L215-L241>)先 await `startActivation` 才返回 child ID，不能据此阻止 child 的早到请求。当前[服务入口:170–174](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/service.js#L170-L174>)能够使未绑定子会话 fail-closed。应按真实 run ID、seq=1、parent、cwd 关联；多个并发 run 不得靠 label 或“下一个事件”配对。快速结束的 child 应复用[verifyChild:220–227](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L220-L227>)的已结束会话证据路径。

- **Team 可见不代表持久化已确认。** [journal.ts:63–74](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-team/src/journal.ts#L63-L74>)先 append 再 flush；失败后 get/list 只能找回可见任务，不能证明 flush 成功。设计已有“启动前失败不得启动模型、不重 create”的约束，应原样保持。找回关联后仍需保留 persistence-unconfirmed 诊断。

- **原父身份要覆盖延迟回链。** [当前 authorize:540–545](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/engine.js#L540-L545>)对 status/settle 使用 attempt 的原 parent，对其他内部动作默认要求当前 leader。新增 link 应明确沿原 attempt parent 授权，使真实用户在发布前移交 leader 时，旧 holder 仍能记录原执行事实；新 leader 不能借此更换 child。

- **目录路由与启动兼容方向正确。** 安装 Workflow 从 parent 获取 cwd；仅在已验证目录适用时使用 Workflow，其他 worktree 走精确 cwd spawn，符合要求。兼容层必须一次构造相同内容的顶层与旧 request 参数，不能在启动抛错后换形状重试；[现有调用:174–179](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L174-L179>)和[现有夹具:39–46](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/test/host-fixtures.js#L39-L46>)均只证明旧形状。

**最小实现比较与完整适用性筛选。**

已加载多视角设计审阅基线、review-packet-gate、dsh-doc、workflow-control，并读取 minimal-implementation 的实际规则；该名称本身不是可加载的独立技能。

按最小实现阶梯，单靠提示词或现有 spawn 无法满足真实 Workflow/Team 接入要求；仓库已有 Engine/Store/Runtime 应继续拥有预约、CAS、幂等、权限和恢复事实。公开 `workflowEngine.start()` 已提供脚本、agent 执行、结果和取消，公开 Team 服务已提供任务与 CAS，因此无需新增 VM、调度器、任务数据库、配置开关或运行时依赖。最小自定义内容限于路由、holder 适配、真实身份回链和跨服务失败记录。没有找到能一次完成 Keystone 责任预约、Workflow 启动及 Team 关联的更简单公开能力。

已筛选全部设计维度：设计质量、过度设计、边界合同、拓扑就绪、控制生命周期、失败恢复、验证可观测性、实施就绪、成果链。CQ-01～CQ-12、AQ-01～AQ-11 均检查适用性。职责/依赖/组合方向合理；生命周期与一致性的发现见 F1/F2；验证接缝和实施顺序具备基础。网络服务拆分、继承层次、凭据管理和独立指标系统不适用；无需因此补框架。资源治理适用，固定单 agent、现有目录锁和宿主容量限制应保留。

[需求](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/requirements.md>)具备动机、受影响流程和外部可观察成功信号。[方案的选择比较](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/design.md#L24-L32>)有实质依据，但重要选择尚应明确重开条件，例如公开 API 增加 cwd/预定 child ID，或清理契约发生变化。独立决策记录及 change relation 索引不在此次快照中，未据此声称已完成其完整性核对。

**建议的最小验证矩阵。**

1. Workflow 内部 child.dispose 拒绝而 Workflow result/dispose 均正常返回：child、后代或队列仍活动时保持 unknown，并拒绝第二 writer；正常释放且两次快照一致时才可结算。
2. holder 结算可使用受限 epoch 豁免；普通同进程冷恢复仍拒绝。空 child、缺 controller、cursor/stamps 变化均不得释放责任。
3. 两个同目录只读 Workflow 并发，交错事件仅绑定各自 run；无事件但 result 已结束时不挂死，进入 unknown；早到业务请求拒绝，快速完成 child 可用冷证据核对。
4. Team reassign 后专家不再 claim；专家先 complete、CAS 冲突、外部改 owner、delete、create/update flush 不明均不重复创建、不抢回、不误报成功。
5. 多个 null 预约不冲突，真实 child 重复绑定被拒；发布前取消、close、leader 移交和迟到事件保持原 attempt 身份。
6. 新旧启动形状、能力缺失、能力移除后旧 attempt 的重放/停止、跨 worktree 分流均覆盖；成功结果仍只使 Keystone task submitted，不能自动验收。

这些是实施后的验证要求。本次没有运行新接入、真实模型、安装或浏览器验证；不会把未来测试计划写成已通过证据。

**源码身份与回执。**

固定根为 `/home/scutech-yyh/WORKSPACE/harness/dsh-keystone`，使用指定[快照](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/delegation-design-source.json>)及 helper 完成 source-inventory/source-read。原始工具输出保留了每份回执的 `format、snapshot_digest、path、sha256、start_line、end_line、lines`。

最终通过同一 helper 的导出 `checkSourceEvidence` 在内存中核对回执与完整快照，结果为：

```json
{
  "status": "ok",
  "snapshot_digest": "sha256:4a86249ba87ee4c558a98f69c0cac217946f09ca1a851069d1aafd84d1207f36",
  "source_identity_verified": true,
  "semantics_verified": false,
  "gaps": []
}
```

此前尝试向 CLI 的 `/dev/stdin` 提供回执失败，未当作通过；随后使用同 helper 的检查函数完成核对，未写证据文件。最终回执覆盖全部设计、pack、requirements、research；源码重点范围为 runtime 1–428、engine 525–625/1250–1348、service 1–335/470–534、contracts 1–25/110–180/195–235、events 1–60，以及两份选定测试/夹具全文。安装包源码通过 ASAR 感知的 read 工具读取，不属于上述仓库快照身份断言。

## Bounded Re-review r02

### Decision and Scope

`READY_WITH_NOTES`：F1/F2 在修订设计合同层面已解决，可继续本次原生委派接入的实施；不是代码、运行时行为或整体交付已通过，也不是用户确认。首轮 `NOT_READY` 与原始返回完整保留，首轮结论对应旧快照，当前有界结论只对应下列新快照。

本轮执行 Team `task-6`；Timeline `tree-822f14750428c705 / delegation-design`。仅复核 F1/F2 及明确列出的原 parent 授权、null 保护、早到/跨 run 事件、快速结束冷证据、目录与旧新启动参数兼容约束。不重做首轮全面扩审；首轮的适用性筛选和未变源码事实复用，未声称本轮另行完成一次全维度独立发现。

新快照：[delegation-design-r02-source.json](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/reviews/materials/delegation-design-r02-source.json>)，digest `sha256:a1ff65dff5c7024d74a6dcbdee76a32eac68ee7f9c37dd26618a489852a06fcc`。与首轮快照逐文件比对，仅方案及 pack 03/04/05 的哈希变化，全部选定 src/test 哈希未变；source-inventory 对新快照的当前文件校验通过。

### Finding Disposition

| ID | Disposition | Current evidence and limit |
|---|---|---|
| F1 | resolved with evidence（设计合同层面） | [方案:49](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/design.md#L49>)、[接口:23](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/implementation-design/03-class-design.md#L23>)、[运行流程:15](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/implementation-design/04-runtime-flow.md#L15>)、[错误模型:26](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/implementation-design/05-error-model.md#L26>)明确承认 dispose 吞异常，限定精确 holder 的正常结算可用默认 false 参数跳过 epoch 前提，其余 coldSnapshot 检查及双快照/最终同步无 await 提交约束保留。不是清理实现已修复。 |
| F2 | resolved with evidence（设计合同层面） | [方案:46–48](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/design.md#L46-L48>)、[接口:23](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/implementation-design/03-class-design.md#L23>)、[错误模型:26](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/implementation-design/05-error-model.md#L26>)改为 runtime 唯一 reassign、专家 get 确认不重复 claim，CAS 冲突按目标/人工变化分类且不抢回，已 completed 不重复 complete，可见性不升级为持久确认。不是 Team 对接代码已通过。 |

F1 修订与未变的 [coldSnapshot:336–374](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L336-L374>)、[reconcileOne:389–398](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/src/runtime.js#L389-L398>)相容。该内部豁免仅改变“同宿主 epoch 是否允许进入被动观察”的前置条件，不改变真实停止的证明标准。普通 reconcile/cold 路径没有豁免；精确 holder 的 result/dispose 拒绝、无 child、缺 controller、后代诊断、驻留/队列或事实变化仍 unknown。不调用继续 leader 的 drainDescendants。没有发现需要新停止检测器或新持久状态的理由。

F2 修订与安装 [task-board.ts:143–153](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-team/src/task-board.ts#L143-L153>)、[task-board.ts:179–203](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-team/src/task-board.ts#L179-L203>)的状态守卫相容，且保留 [journal.ts:63–74](</opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-agent-team/src/journal.ts#L63-L74>)的持久化不明边界。实现仍须识别人工编辑与同目标已实现的差异，不能只因 owner/status 相同就覆盖其他已改字段。

### Associated Contracts and Implementation Notes

1. 原 parent 授权、早到/跨 run 与快速结束：修订[方案:47](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/design.md#L47>)明确 link 沿 attempt 原 parent 授权、禁止新 leader 更换身份、按 run/seq 过滤、未绑定请求 fail-closed、快速结束复用 verifyChild 冷证据；[接口:23](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/implementation-design/03-class-design.md#L23>)同步。应将这组约束落实到 Engine authorize、身份 field-once 和 Service binding 测试。
2. null 身份：[方案:38–40](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/design.md#L38-L40>)、[方案:49](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/design.md#L49>)与[方案:57–58](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/design.md#L57-L58>)保留真实身份未发布的含义、restore 跳过、空身份不停止/不释放。多个 null 不应触发真实 child 唯一性冲突，null 不能传给原生身份 API；这两项是首轮已有实施守卫与测试交接项，不把尚未编码当作新的设计阻断。
3. cwd 与兼容：[方案:31](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/design.md#L31>)和[方案:62](</home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.changes/keystone-native-delegation/design.md#L62>)未变；同父 cwd 才走 Workflow，其余精确 cwd spawn。新旧参数应一次构造，不在调用结果不明后换形状重启。旧/新夹具兼容、独立 worktree 分流及能力移除后的旧 attempt 重放/停止仍需实施验证。
4. 必须携带的故障验证：Workflow 内部清理拒绝但外层正常返回；holder-only 豁免与普通 cold 不豁免；双快照间 child/后代队列、cursor 或实例变化；无 child/缺 controller；Team 分配后不 claim、先 complete、人工改派/编辑/删除/重开、CAS 冲突和 flush 不明；发布前取消、close、leader 移交及迟到事件。沿首轮矩阵验证“实际协作调用＋工程事实”，不能只断言调用次数。

本轮没有代码变更，因此没有执行新接入测试，也未运行真实模型、安装、Electron 或浏览器验证。首轮关于重要选择重开条件和外部决策/索引覆盖的非阻断备注保留；本轮不扩大范围处理。设计 gate 允许进入实施，不能替代实施独立深审、简化审阅和验证。

### Re-review Evidence and Receipt Metadata

复核调用固定根为 `/home/scutech-yyh/WORKSPACE/harness/dsh-keystone`，helper 为 `/home/scutech-yyh/.agents/skills/review-packet-gate/scripts/review-target-digest.mjs`。执行 `source-inventory --code-root <root> --snapshot <new-snapshot> --json`；对下面四份文件执行 `source-read --code-root <root> --snapshot <new-snapshot> --path <path> --start 1 --end 100 --json`。随后用同 helper 导出的 `checkSourceEvidence` 在内存核对原始 receipts 和新快照，未建立额外证据文件。

```json
{
  "source_check": {
    "status": "ok",
    "snapshot_digest": "sha256:a1ff65dff5c7024d74a6dcbdee76a32eac68ee7f9c37dd26618a489852a06fcc",
    "source_identity_verified": true,
    "semantics_verified": false,
    "gaps": []
  },
  "receipt_metadata": [
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:a1ff65dff5c7024d74a6dcbdee76a32eac68ee7f9c37dd26618a489852a06fcc",
      "path": ".changes/keystone-native-delegation/design.md",
      "sha256": "sha256:bb0b05d1c6199f57cdc310a61b26540f968fb284609cdcdc89b74ea5272137e6",
      "start_line": 1,
      "end_line": 68
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:a1ff65dff5c7024d74a6dcbdee76a32eac68ee7f9c37dd26618a489852a06fcc",
      "path": ".changes/keystone-native-delegation/implementation-design/03-class-design.md",
      "sha256": "sha256:1b3d09c3d878bd09b6da38fbb96fc1fe45b7a8274cd1256cb40a09c8505f9207",
      "start_line": 1,
      "end_line": 27
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:a1ff65dff5c7024d74a6dcbdee76a32eac68ee7f9c37dd26618a489852a06fcc",
      "path": ".changes/keystone-native-delegation/implementation-design/04-runtime-flow.md",
      "sha256": "sha256:d31480f9078570d46ea16f5502f7e420b8675bf634dd11dbf60b689cd40e341d",
      "start_line": 1,
      "end_line": 33
    },
    {
      "format": "review-source-read",
      "snapshot_digest": "sha256:a1ff65dff5c7024d74a6dcbdee76a32eac68ee7f9c37dd26618a489852a06fcc",
      "path": ".changes/keystone-native-delegation/implementation-design/05-error-model.md",
      "sha256": "sha256:623fdbb2eebc1446f6335202360cf955b21e548a26b61e034631d696bc47b4ff",
      "start_line": 1,
      "end_line": 30
    }
  ],
  "archived_original_report_sha256": "sha256:9e8efe3da6a717606f8425a51731b2ca564a6af22e4f8803fa6c50157b55e57a",
  "archived_original_report_bytes": 12773
}
```

上面归档原文摘要只覆盖 `Original Report (Immutable Return)` 标题后、当前复核节之前的原始报告正文（含其最后 LF），用于证明追加没有改写首轮报告。原始 source-read 全部编号行仍保留在本轮工具返回；这里保存其 metadata。`semantics_verified=false` 是 helper 的能力边界，语义判断由本独立审阅意见承担。
