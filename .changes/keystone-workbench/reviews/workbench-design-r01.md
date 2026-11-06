---
artifact: review-round
status: reviewed
tags: [review, design, storage, ui]
description: "非作者设计复审 READY_WITH_NOTES：F1–F4 已关闭，携带计数/责任提示与真实验收限制"
---
# workbench-design Review Round 1

## Decision

`READY_WITH_NOTES`。审查者：ux-scout；范围是 requirements/proposal/design、完整 implementation-design pack 及三份实现 slice。初审为 NOT_READY；Lead 修订 design/pack03/04 后已定向复审，F1–F4 关闭，当前没有阻止实施的未关闭发现。此结论只评价设计及任务可执行性，不是实现、安装或 Docker 验收结论。

已决边界成立：UI 的“工程”对应现有 Requirement/requirementId；一份 HOME SQLite 加 per-ID 文件目录；本轮仅 HOME；不添加同义 Project 领域层；不提供未实现的 workspace 开关。新工程目录关联与业务/历史/回执同事务、源数据不删除、用户专属确认及未知执行责任不放宽。

## Re-review Disposition

| ID | 处置 | 当前关闭证据 |
|---|---|---|
| F1 | CLOSED — design contract | [design.md:18](../design.md#L18)、[03-class-design.md:26](../implementation-design/03-class-design.md#L26) 已冻结 summary+counts、Core 完整 list 保留、构造逐行校验；Client 不再依赖 overview.tasks。细计数口径见 N1。 |
| F2 | CLOSED — design contract | [design.md:29](../design.md#L29) 定义一致快照三表全部原列排序摘要；:31 明确 history.seq 重分配与映射、任何新来源工程/请求主键碰撞拒绝、已提交同 sourceRoot+fingerprint 直接重放；[04-runtime-flow.md:23](../implementation-design/04-runtime-flow.md#L23) 同步了目标事务内再次查冲突。源是快照副本及切换限制见 N3。 |
| F3 | CLOSED — design contract | [design.md:39](../design.md#L39) 把 submitted/有效 accepted 提到历史失败之前，失败/中断仅仍 planned 且当前任务版本的最新相关执行，review 修改亦限制当前任务。受管执行仍优先；取消独立折叠。 |
| F4 | CLOSED — design contract | [design.md:20](../design.md#L20)、[03-class-design.md:25](../implementation-design/03-class-design.md#L25)、[04-runtime-flow.md:18](../implementation-design/04-runtime-flow.md#L18) 明确 entry 无当前工程/dataPath，outputRecord 显式 requirementId 查可信绑定，正常/cold/late 路径同一身份。 |

携带至实现的限定（不重新开启设计选择）：

- **N1 — counts 与泳道口径，Owner=Lead/Client 作者。** Lead 在复审后进一步冻结：tasks/stories 排除 cancelled；acceptedTasks 排除 needsReassessment；submittedTasks 仅 submitted 且无 held 执行、无 needsReassessment；activeAttempts=dispatching/running，uncertainAttempts=unknown/cancelling，两者不重叠；waitingConfirmations 按当前 stages.waiting_confirmation；reassessmentTasks 为非 cancelled 且 flag。Host 与 Client 按这一合同实现并交叉验证，不根据省略的 tasks 显示 0。该精化不重新开启 F1。
- **N2 — 责任提示按事实，Owner=Client 作者。** “需处理”也包含失效输入和已结束的失败；只有实际 held 的 unknown/cancelling 等执行才写“仍占用执行目录”，其他卡片显示对应原因。以原 activeAttempt 判断和 F3 的案例验证。
- **N3 — 迁移切换边界，Owner=Host 作者/文档。** 显式导入是非破坏快照副本；导入提示及说明应要求旧控制器停写/切换，不能从只读快照推出能阻止旧版随后新派发。保留源原件用于恢复，不承诺旧/新版本继续双写同步；源变化或新来源碰撞拒绝自动合并。

实现后的原始回归、ConfigForms 无会话保存回读、真实 Docker 点击/主题/窄布局截图及候选包身份一致性，继续是 WB-07/08 的交付条件。本评审未用这些尚未执行的计划阻止设计通过，也未将其写成已通过。

复审 source-snapshot/source-read/source-check 使用与初审相同 root/targets/includes；只读重查 design:15–41、03:25–29、04:15–23。完整快照从初审 `7564cbd3…` 变为 `2b017973…`，仅下述三文件改变，其余 22 个文件的 sha256/bytes/line_count 与后附初审快照相同（包括全部生产文件和三份任务）。可由“后附完整初审清单 + 本差异行”重建本次身份清单；这只是源码身份检查，不替代上面的人工语义复审。

```json
{"snapshot_digest":"sha256:2b01797304ca761718e3d6fcf50bbf750a0c553111b6a50de726a779bcddddb9","changed_files":[{"path":".changes/keystone-workbench/design.md","sha256":"sha256:323e48090ab82cb1866f392cae0113aca6fcb852df04409b134512689218066d","bytes":8264,"line_count":57},{"path":".changes/keystone-workbench/implementation-design/03-class-design.md","sha256":"sha256:b67201aa9175a8927952745cd9b67154214880730b7e7118c935109c27539069","bytes":2883,"line_count":33},{"path":".changes/keystone-workbench/implementation-design/04-runtime-flow.md","sha256":"sha256:fa90978bcab46333907c36c4e9cff40d31337ef4c4cef19b5de1fa539d6a15e2","bytes":2731,"line_count":36}]}
```

复审 source-check 原始结果：

```json
{"status":"ok","snapshot_digest":"sha256:2b01797304ca761718e3d6fcf50bbf750a0c553111b6a50de726a779bcddddb9","source_identity_verified":true,"semantics_verified":false,"gaps":[]}
```

## Initial Findings — Historical Evidence

以下保留初审发现及其原关闭条件，所引原文对应后附 `7564cbd3…` 初审快照；当前状态以以上复审表为准，不表示仍有阻塞。覆盖表同样记录初审筛查过程。

### F1 — P1：全局目录摘要及 counts 合同尚未落入上游设计

- 原则：AQ-03/AQ-06、CQ-02/CQ-11；类型：边界合同与资源治理；阻止 Host/UI 并行实现。
- 证据：[design.md:18](../design.md#L18) 仅规定跨工程 overview；[03-class-design.md:26](../implementation-design/03-class-design.md#L26) 只增加 `.project`。当前 [store.js:109](../../../src/store.js#L109) 的 `list` 返回完整聚合，[service.js:244](../../../src/service.js#L244) 直接转发；[client.js:770](../../../client.js#L770) 的 `taskProgress` 依赖完整 tasks。Store 构造在 [store.js:92](../../../src/store.js#L92) 使用 `.all()` 加载全部聚合。
- 影响：集中库首页会传出全部 inputContext、输出及领域记录；若仅 Host 改为摘要，旧 Client 会把缺失 tasks 当空数组，显示错误的零任务/验收进度。每个聚合允许 16 MiB，分页条数本身不构成有效响应字节边界。
- 最小修订：在 design/03 冻结 Root Host overview 行为，返回 `{id,title,goal,status,version,revision,leaderSessionId,updatedAt,project,counts}`；counts 使用 Lead 明确的 `{stories,tasks,acceptedTasks,submittedTasks,activeAttempts,uncertainAttempts,waitingConfirmations,reassessmentTasks}`，说明 accepted 排除 needsReassessment、任务总数是否排除 cancelled、active 是否包含 uncertain，避免不同作者各算一套。完整事实仅 requirement/context/detail；Core 原 query/list seam 继续服务业务核对。Client 首页消费 counts，不能以 `arr(row.tasks)` 兜底为 0。Store 初始化使用逐行验证。
- 关闭证据：上游合同与 UI slice 对齐；实现检查需要证明目录没有 attempts/inputContext/outputs，counts 与真实完整事实相符，刷新/分页不丢计数；只读构造逐行验证仍拒绝坏聚合。

### F2 — P1：导入身份、全局历史号和回执碰撞的事务合同不完整

- 原则：AQ-03/AQ-04/AQ-09、CQ-07/CQ-08；类型：数据完整性/恢复合同。
- 证据：[design.md:24](../design.md#L24) 使用逻辑 fingerprint，但未定义输入；[design.md:26](../design.md#L26) 要求保留历史/回执并整批事务提交；[05-error-model.md:24](../implementation-design/05-error-model.md#L24) 以 canonical root+fingerprint 为导入身份。现有 [store.js:72](../../../src/store.js#L72) 的 requests 主键是全库 `(session_id, request_id)`，history 在 [store.js:75](../../../src/store.js#L75) 使用全库自增 seq，分页在 [store.js:118](../../../src/store.js#L118) 依赖 seq。
- 影响：不同旧库自然存在相同 seq；直接 INSERT 保留 seq 会冲突。只对工程 ID 查重不足以保证全局请求键不冲突。若 fingerprint 仅覆盖聚合，不覆盖 history/requests，就不能证明检查后导入的是同一份回执与审计快照；按 DB 文件字节或 mtime 取指纹又会受 WAL/物理布局影响。
- 最小修订：定义一致读事务内对 schema 版本、全部工程行、历史 data/源 seq 顺序、requests 的稳定规范化逻辑摘要；明确排序、来源 canonical root 与版本化 fingerprint 算法。目标 history 重新分配全局 seq，保持 event ID/data/revision/每工程顺序，在 import 记录保存 source seq→target seq；不承诺旧全库序号不变。目标事务必须重新检查工程/绑定和 request 主键：同键异内容整批 IMPORT_CONFLICT，不覆盖旧回执。原请求 hash/response 与历史 data 保持原字节；仅当前聚合中明确验证的内部物理 URI 可映射。已提交导入回执与新导入检查的先后顺序需说明，使同快照重试返回既有结果而不二次导入。
- 关闭证据：上游写清上述合同；实现用两个不同源、重复 history seq、同键异回执、检查后仅历史/回执变化、事务中途失败、同快照重试覆盖。另须写明迁移的旧版本停写/切换边界：只读源快照不等于能阻止旧控制器随后新派发；保留原件不能被解释为支持两个版本继续并行写同一批工程。

### F3 — P2：历史失败的展示优先级会覆盖当前提交或验收

- 原则：CQ-06、AQ-03；类型：UI 正确性。
- 证据：[design.md:34](../design.md#L34) 把“最近失败/要求修改”放在 submitted 和有效 accepted 之前，未限制当前任务版本或 planned。当前 [engine.js:699](../../../src/engine.js#L699) 允许 failed 后 planned 的任务手动提交已有产物，再由 [engine.js:723](../../../src/engine.js#L723) 验收；旧 failed Attempt 不会被删除。`update_task/resetTask` 在 [engine.js:562](../../../src/engine.js#L562) 更新任务版本并清 review，也保留旧执行。
- 影响：一项已经成功手动提交/验收的任务，仍可能因为最近原生执行是 failed 被列入“需处理”；编辑过输入的新 planned 任务也不应永久携带上一版失败动作。
- 最小修订：保留受管执行优先、其次 needsReassessment；历史失败/中断/要求修改只用于仍 planned 且与当前任务工作相关的处理原因。submitted 无受管执行即待验收，有效 accepted 即已验收；历史 Attempt 只进入详情。取消记录先归折叠区，不由旧失败拉回。需处理列不统一宣称“仍占用目录”，仅 unknown/cancelling 等实际持有责任时显示该提示。
- 关闭证据：明确纯 helper 判定表；计划覆盖 failed→手动 submitted→accepted、旧 failed→update_task、submitted+running、unknown/cancelling、needsReassessment、cancelled+旧失败。

### F4 — P1：复用执行根 entry 与 per-ID 输出目录之间缺少显式身份参数

- 原则：CQ-02/CQ-05/CQ-06、AQ-03；类型：模块边界/隔离。
- 证据：[design.md:18](../design.md#L18) 按执行根复用轻量 entry，[design.md:19](../design.md#L19) 却要求 outputRecord 使用工程 dataPath。当前 [runtime.js:24](../../../src/runtime.js#L24) 的签名为 `outputRecord(entry, attempt, result)`，entry 只由根目录决定；运行记录已经在 [runtime.js:148](../../../src/runtime.js#L148) 持有 requirementId。冷核对同样在 [runtime.js:371](../../../src/runtime.js#L371) 调 outputRecord。
- 影响：两个工程可有相同 workspaceRoot；不能在共用 entry 上存一个可变“当前工程/dataPath”，否则并发只读任务或迟到回调可能把文件存入另一个工程目录。
- 最小修订：保留 entry 复用方式；明确 outputRecord 通过不可变 `record.requirementId`／显式 requirementId 从 Store 的可信绑定取目录，或传等价的不可变工程定位值。正常 settle、迟到结果与 cold reconcile 必须传递同一工程身份。entry 不承载“当前选中工程”或可覆盖的 dataPath。
- 关闭证据：在 03/04 的接口/调用链中冻结身份传递；计划用两个相同执行根的不同工程、可并存的只读任务及冷核对，证明各输出进入自身 `projects/<id>/outputs`，SHA/immutable wx 保持。

## Verified Non-findings And Reuse Decisions

- 新建 location 与聚合/历史/receipt 同一个 Store 事务符合已验证 `SqliteStore.transact` 的同步提交边界；禁止 await 在事务内、文件目录按需准备是合理的文件/SQL 分工。后续要测 create 重放时即使当前 CWD 改变，仍返回原 ID 的绑定，不把 HostFacts 纳入用户 intent hash。
- 跨工程写责任不需要第二套锁实现。当前 [engine.js:919](../../../src/engine.js#L919) 已在 `_reserve_attempt` 的 Store 事务内分页扫描所有聚合和 activeAttempt，并按 pathsOverlap 拒绝重叠写目录。统一 Store 后保留该路径自然扩大为 HOME 全工程范围；不能把 `store.list` 改成只供目录的摘要函数而破坏它。补相同/父子目录、unknown/cancelling、readOnly 例外、不同 leader/工程的回归即可。Lead 的“仅扫描本 r”前提经源码核对不成立，已即时反馈，不作为缺陷。
- ConfigForms namespace `keystone` 正确，不能与 Inspect 的 `include:keystone` 混淆。实际 Host SDK `dsh-settings/lib/index.js:432-443` 对外使用 `entry.options.id`；本包 patch 的 options.id 为 keystone。公开 Client SDK `dsh-client-ui-settings/lib/client.js:1080-1180,1183-1242,1252-1301` 确认 get/describe、loading/ready/unavailable、writable/revision 以及 set/mutate 的 false/reject 失败语义。无会话配置不需要 commands/sessionId。Host `settings.configure` 已精准 Inspect；自动页策略必须以 owning fiber 的 effect 注册并清理，见公开 README:39。
- `appearance` 用现有 volatile 配置和 ConfigForms 而不是新 JSON/业务表，是匹配“保存显示偏好且不卸载执行控制器”的最小能力；只读常量 storageRoot 不充当可迁移开关。只看源码尚不能宣称设置实际保存成功，真实 Host/Docker 保存回读继续是发行门槛。
- 卡片泳道由事实派生，复用 RPC/CAS/草稿/rebase/checkpoint 绑定；保留显式动作而不借 Notes 拖拽完成/重置，是既有业务守卫需要。没有必要新增持久化泳道状态、Repository 框架、第二套 Schema/React 或 Project 状态机。

## Coverage And Accepted Limits

实际读取 multi-lens-design-review 的 canonical design-principles-baseline、review-packet-gate、workflow-control 的 Review Coverage/minimal-implementation 及 planning-reviewer；读取当前 loop-contract 的 Solution Decision Record。所有 CQ/AQ 家族均做适用性筛查。下面只保留影响本次结论的映射。

| 维度 | 处置及证据 |
|---|---|
| design_quality | CQ-01..12/AQ-01..11：重点数据、并发、迁移、配置和资源治理，F1/F2/F4；没有继承设计，CQ-04 的继承替换性 N/A；无网络服务扩容/秘密存储变更，不虚构分布式基础设施或凭据审计需求。 |
| over_engineering | 比较原 per-CWD Store、现有同步 SQLite、原生 ConfigForms、UI 派生和新 ProjectStorage 的操作边界。保留一库/目录定位/只读导入的局部代码；无需求支持的多库协调、泛型迁移或锁框架均不需要。F4 要求补身份，不要求加类。 |
| boundary_contracts | Host 可信绑定和 child 限权方向正确；F1/F4 的目录/输出合同待补；ConfigForms 已由本版本分发实现验证。 |
| topology_readiness | pack 的责任表、具体文件、生命周期和源锚可用于实施；F4 的实际输出调用形状尚不能猜。无新增继承不要求装饰性类图。 |
| control_lifecycle | 原受管执行/验收/CAS/授权前置重放保留；单 Store 关闭一次方向正确。必须继续测试 drain/异常保留责任，不能因 volatile 偏好保存卸载 runtime。 |
| failure_recovery | 源保留、拷贝冲突不覆盖、目标 SQL 回滚可接受；F2 是导入重试/碰撞/切换的实质合同缺口。复制后失败残留归固定 ID，可被同快照核验重用，后续清理不得误删。 |
| verification_observability | 06 和 slices 有定向+完整回归与 Docker 真图计划。F1..F4 的关闭案例必须进入对应测试；当前未执行实现，不把计划打勾。无量化服务 SLO 宣称，不追加无依据的性能基准项目。 |
| implementation_readiness | 三份 slice 后续已填充，Host/UI/Docker scope 不交叉。F1/F4 修订前不并行猜 metadata/输出接口；ROOT README/terminology 的模板余项由 Lead 冻结前补，不是另一个架构阻塞。 |
| artifact_chain | 用户动机与 WB-01..08 可观察信号充分，keystone-v1 depends-on 关系正确；已决单库/HOME/领域称谓不重开选择。未决问题是现有方案的实现合同，应回 design/pack 同步而非只写进下游任务。 |

接受的延期：本轮不实现 workspace 存储策略；不再次声明全 provider/model 原生验证；不让旧/新版本实时双写同步。Docker/真实设置保存、候选代码测试和包一致性尚未完成，由 Lead 与对应 slice 在交付前提供实际证据。

## Source Navigation Evidence

固定 code root：`/home/scutech-yyh/WORKSPACE/harness/dsh-keystone`。使用技能自带 `review-target-digest.mjs` 的 source-snapshot/source-inventory/source-read/source-check；未启动 formal review-run 或增加并行状态仓库。原始 `source-read` 回执针对 design:13–44、03-class-design:23–28、store:127–144、engine:908–931，均由同一快照生成。机器仅核对源码身份，不证明语义覆盖。

首次 snapshot 参数未把 target 包含在 include 中，工具明确 SOURCE_OUTSIDE_SCOPE/exit1；调整明确 include 后成功。最初快照 `sha256:30ecb29e01ec014d479458b484e51246850a9280d6f3f0e7082f6e3e76ba8e4c` 的三份 task 当时还是模板；Lead 填充后已重读并用下列当前快照重新检查，不沿用旧 task 身份。

初审 source-check 原始结果：

```json
{"status":"ok","snapshot_digest":"sha256:7564cbd379453a0ca665263dae1104d79b91c5eb6117595420400d5e0e81dd0b","source_identity_verified":true,"semantics_verified":false,"gaps":[]}
```

当前 source-snapshot 原始结果（review 输出文件不在输入集合中）：

```json
{"format":"review-source","version":1,"files":[{"path":".changes/keystone-workbench/design.md","sha256":"sha256:7a8230a5864a82a2a48e7db46ef785748d46cb3f6f89a45a92ff2149cfb18f56","bytes":6120,"line_count":52},{"path":".changes/keystone-workbench/implementation-design/01-problem.md","sha256":"sha256:d9d0eeb3e12437de00b565513248c30988bbfac5017c061a55470e75e955c9cf","bytes":1714,"line_count":36},{"path":".changes/keystone-workbench/implementation-design/02-code-topology.md","sha256":"sha256:bb49193841fc8a50daae1d2c13e3f1bf6e16efb78db97d79bf1d95b53450bc8e","bytes":2369,"line_count":38},{"path":".changes/keystone-workbench/implementation-design/03-class-design.md","sha256":"sha256:2012bfb88efc31dc594fc1c123b46f1ffa497fe70c27bceb9227c4c038e35b77","bytes":2349,"line_count":32},{"path":".changes/keystone-workbench/implementation-design/04-runtime-flow.md","sha256":"sha256:edcf0e46574e8ba53dab96754c4a9d75506755f0a4caa884819860d3eba041bb","bytes":2274,"line_count":36},{"path":".changes/keystone-workbench/implementation-design/05-error-model.md","sha256":"sha256:13054dac5b1458804f508a10e93c76f0a72e2b00d8eb82c811096b0f3c1b8491","bytes":2018,"line_count":32},{"path":".changes/keystone-workbench/implementation-design/06-implementation-plan.md","sha256":"sha256:dfa2ef320ff3c3eb2fe392f74fc761d6c13d63474ddc9e7280d9538e458847b9","bytes":1684,"line_count":26},{"path":".changes/keystone-workbench/implementation-design/07-constraints.md","sha256":"sha256:f2a711e32c27f5b0884dbd979f7937d13e7f5db856141e8707f0d49de7b87299","bytes":1672,"line_count":34},{"path":".changes/keystone-workbench/implementation-design/README.md","sha256":"sha256:57419247d8b78da918fca041362aed5d1ba4acfe9907f549ca76dba7573b6cdc","bytes":4675,"line_count":95},{"path":".changes/keystone-workbench/plan.md","sha256":"sha256:48653ff459f83b3585056251abd4cef1213deea627eb1006ed50938b02961e4e","bytes":1774,"line_count":30},{"path":".changes/keystone-workbench/proposal.md","sha256":"sha256:b2a67354d8e9ce38d8eb473c09202a446cf00c769a8721274bfe0188ce78bd11","bytes":1768,"line_count":32},{"path":".changes/keystone-workbench/requirements.md","sha256":"sha256:cd9ff52c0913cb0d7790e7ce37f5c40ed17c384f08675f76af9e848982f81691","bytes":3756,"line_count":50},{"path":".changes/keystone-workbench/research.md","sha256":"sha256:9aef49af8745431e2cc539872a40bac06b81e49bfe056dd4077e6514be7056e4","bytes":2782,"line_count":27},{"path":".changes/keystone-workbench/tasks/README.md","sha256":"sha256:c85fbf49839385ebee4475eef5624e6d84165361703fb0447bfdd723b5fb32c6","bytes":508,"line_count":19},{"path":".changes/keystone-workbench/tasks/slice-001-host-storage.md","sha256":"sha256:d86f396cc2d1c8f9f6aca24e9ec719869775ad758d26a5ebe4c74333fe2ccb9a","bytes":2149,"line_count":46},{"path":".changes/keystone-workbench/tasks/slice-002-card-workbench.md","sha256":"sha256:65522df5bc76b04920c45240f35b0552e5b5a884d128e7235015c1e60f240913","bytes":2164,"line_count":47},{"path":".changes/keystone-workbench/tasks/slice-003-docker-visual.md","sha256":"sha256:0f3ec31fae12a54eacb9f663ba13a313fced61ef92235b7d33515f088682e977","bytes":2436,"line_count":46},{"path":"client.js","sha256":"sha256:563d371b4a94a7583702988e84ca9702d004bf831ff95cfe74ca185e9ff80d4c","bytes":129929,"line_count":1490},{"path":"index.js","sha256":"sha256:a35ebec52291ce84f78bb8de3855e59b34439421a9032310551a4d316109c908","bytes":1093,"line_count":29},{"path":"package.json","sha256":"sha256:09760102856883743319d3478a7bdeece7f13e00b3f0d3a80cfed9bc4d6cafc6","bytes":1077,"line_count":46},{"path":"src/contracts.js","sha256":"sha256:501ea9ef60ae4825d7dd3ed50a5622e43875fd9cbdff1e855d58a92942870e28","bytes":17382,"line_count":222},{"path":"src/engine.js","sha256":"sha256:f3d058e6b7f4bda6826347399635cb0b2dac5c688a24098b5966693b17104eeb","bytes":68064,"line_count":1104},{"path":"src/runtime.js","sha256":"sha256:e78161aa7472b6e7cd1428e85819ccd9918134678c548ccd9550629b93b1bb45","bytes":23503,"line_count":409},{"path":"src/service.js","sha256":"sha256:77988c54457c3ab690820bee0202225372a647cd0a9a1f747c71666c4d471ca2","bytes":16957,"line_count":293},{"path":"src/store.js","sha256":"sha256:b3d2370be664db1bbc5545e2e0955086f7f4015ac0537fb301641cf0fb74971a","bytes":11698,"line_count":180}],"target_paths":[".changes/keystone-workbench/design.md",".changes/keystone-workbench/implementation-design",".changes/keystone-workbench/proposal.md",".changes/keystone-workbench/requirements.md"],"snapshot_digest":"sha256:7564cbd379453a0ca665263dae1104d79b91c5eb6117595420400d5e0e81dd0b"}
```

直接 SDK Read 的证据范围是当前 Desktop 的公开分发，未纳入项目根内的 snapshot；ConfigForms 的 live Inspect 仍是 provider catalog 缺口，不因此猜测其他版本兼容。此轮不运行未实现候选的测试，也不把旧版完整测试数或镜像存在当本设计实现已通过。
