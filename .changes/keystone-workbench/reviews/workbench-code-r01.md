---
artifact: review-round
status: reviewed
tags: [review, code, storage, ui]
description: "完整0.2.0候选的Host存储和Client非作者代码复核"
---
# workbench-code Review Round 1

当前代码结论见文末“r03 定向追加复核”；前文 r02 的发现与证据保留为历史记录。

## Decision

`READY_WITH_NOTES`，适用于冻结的 **r02 代码**。审查者 recovery-reviewer，未实现本轮生产代码，未应用简化。初始 r01 曾有两条 P2；均由原作者修复，并在本轮独立定向复核关闭。当前没有剩余实质代码阻塞。此结论不是 Docker 最终包视觉验收、发布或工程交付结论，也不沿用 0.1.1 的就绪结论。

最终源码身份为 [source-review-r02.json](<materials/source-review-r02.json>) 的 `sha256:cdb895f1a2207db913eb460e7d3ad5ecd95f84c55deb013a92b93990692d6316`。独立复跑 13 个 JS 入口/模块静态检查、全部项目自有测试 **190/190**，退出码均为 0，见 [原始执行结果](<materials/code-review-r02-verification.json>)。最终 [source-check](<materials/code-review-r02-source-check.json>) 为 `source_identity_verified=true, semantics_verified=false, gaps=[]`；身份通过不替代下述语义判断。

## Scope Packet

| 项目 | 本轮边界 |
|---|---|
| 目标 | WB-01..08：工程卡片/任务泳道、对象状态与详情、无主会话的独立设置、HOME 单库和 per-ID 文件目录、安全显式导入、保留执行/验收/权限/Git 语义。 |
| 设计输入 | [requirements](<../requirements.md>)、[proposal](<../proposal.md>)、[design](<../design.md>)、完整 [implementation-design](<../implementation-design/README.md>)、[已决设计复审](<workbench-design-r01.md>)；补读了发布→COMMIT→undo 时序和精确 storage envelope 的当前修订。 |
| 代码范围 | [r02 inventory](<materials/review-inventory-r02.json>)：30 个目标文件，含全部 Host/Core/Runtime/Client、双语资源、manifest、Tools、owned tests、检查脚本和 Docker driver。79 文件的身份语料另含 0.1.1 只读基线和公开 SDK 上下文。 |
| 比较基准 | 主分支 unborn，无可用提交范围；空 git diff 不表示空范围。与原 0.1.1 归档抽取内容比较；基线归档 SHA-256 `c730bc249c8466e36219ebbc170a833e2d39ee84e30c7eeac5e5856d51a260c7`。未执行基线 package scripts。 |
| 授权 | `edit_authorized=false`, `requested_mode=opportunities`；仅报告/索引/指定 JSON 证据可写。无生产或测试修改，无安装、profile/provider/model 或业务状态变更。测试仅在有归属的临时目录执行并清理。 |
| 不变项 | Requirement ID 就是工程 ID；不新增同义 Project、不拆领域数据库、不实现 workspace 开关。DB 内可信绑定选执行根；输出按 ID 分离。unknown/cancelling 保留责任；用户确认不接受 Agent JSON 伪造；回执、CAS、历史原串及 Git 基线保持。 |
| 身份演进 | 首次 r01 inventory 有效。修复期 source-check 明确报告五文件 SOURCE_CHANGED，未将新字节算作旧快照通过。保留 [r01 读回执](<materials/code-review-r01-reads.json>) 和红例；最终按新快照保存 [r02 实际 source-read 回执](<materials/code-review-r02-reads.json>) 并执行新 source-check。相同字节的本轮观察复用，不重读全套，也不复用旧版本结论。 |

使用 `multi-lens-review`、`cordis-plugin-development`、`review-packet-gate`、只读 `simplify`，并执行 [minimal-implementation.md](</home/scutech-yyh/.agents/skills/workflow-control/references/minimal-implementation.md>) 的操作级比较。Tools 面另按 `agent-experience` 检查。未新建运行框架、第二 UI 或第二状态存储。

## Findings and Re-review

| ID | 严重度 | 当前处置 | 原触发与关闭依据 |
|---|---|---|---|
| F1 | P2 | CLOSED — r02 | r01 创建 UUID stage 后，首次 lstat 失败时尚未登记归属，也未将 stage 返回外层；外层 `if(stage)` 清理保护未生效。r02 在 mkdir 前建立描述符、成功 mkdir 返回后立即登记，再做身份 I/O；本地失败返回 `IMPORT_CLEANUP_FAILED`、stagePath、cause、retained，不盲删身份不明目录。 |
| F2 | P2 | CLOSED — r02 | r01 Host 已提交导入但清理失败时返回成功+warning，Client 却只显示 import.done。r02 在刷新前把 warning 交给 Workbench，顶层 alert 保留 code/message/stagePath/cause，按 code+stagePath 去重；业务成功与清理诊断同时保留。 |

### F1 的可复现证据与最小修复

实际读取 [storage.js 的 stage 创建与失败出口](<../../../src/storage.js#L307>)、[Store 的 SQL/发布协调](<../../../src/store.js#L197>)，从首次持久副作用而非 finally 的外观追踪。独立 r01 红例使用真实 schema-1 SQLite 和目录，仅在 mkdir 后的首次 lstat 注入 EIO：失败后 SQL 仍为 0 工程，遗留一个 UUID stage，错误没有结构化 stagePath；同快照重试成功后该目录仍在。原始结果见 [early-stage-repro](<materials/code-review-r01-early-stage-repro.json>)。没有源数据或业务数据损坏，风险是资源归属和失败诊断丢失。

最小修复不要求猜测 inode 或自动删除：创建前形成描述符，首次成功创建后立即登记；身份不可确认时明确报告保留位置。已独立读 [r02 #createStage/#checkStage](<../../../src/storage.js#L362>) 和 [新增实际 FS 回归](<../../../test/storage.test.js#L515>)。新增回归验证首次失败不复制输出/不进 SQL，返回保留信息；重试仅清理新且身份已核定的 stage，不碰旧保留目录。独立 190/190 执行包含此绿例。

### F2 的生产者到消费者证据与最小修复

[Host importLegacy](<../../../src/storage.js#L330>) 的 COMMIT 后清理失败返回成功+warning；[真实事务回归](<../../../test/storage.test.js#L663>) 验证已提交事实和源文件保持，且不删除替换 stage 的外部目录。Service response/command、Client rpc/assertOK 保留这个业务结果。r01 [LegacyImport](<../../../client.js#L706>) 成功分支却丢弃 warning，操作者只见成功。

r02 成功分支先保留成功并关闭 uncertain，再调用 onWarning，然后 onImported。已读 [Workbench 状态所有权和顶层 alert](<../../../client.js#L1680>)、[回调接线](<../../../client.js#L1797>) 和双语资源；警告不寄存在即将因选择工程而卸载的 LegacyImport 内，也不被 inspect、refresh 或工程选择清空。最小修复只补消费，不把已提交操作改成失败重建。这里的关闭依据是完整源码链、实际 Host 故障测试和静态/回归；**未声称亲自做了 r02 浏览器清理故障注入**。

## Unit Inventory

[逐单元索引](<materials/code-review-r02-unit-inventory.json>) 枚举 30 文件中的 592 个类、命名函数/方法、箭头函数、hook 回调、测试场景和关键块锚点。匿名回调的行为归于其外层单元；索引是导航，不是 592 项独立实验。必要性判断、实际比较和验证边界由本报告承担。

| 单元族 | 主要入口/消费者 | 本轮处置 |
|---|---|---|
| Host 配置/挂载 | [config](<../../../src/config.js>)、[index](<../../../index.js>) 的 defaultStorageRoot/configValue/hostSchema/createKeystoneConfig/apply/disposer | essential / keep。只读 HOME 常量、volatile appearance、公开 Schema peer；不为显示偏好卸载执行控制器。 |
| 路径/快照/文件 | [storage](<../../../src/storage.js>) 的 stat/ordinary/checkedDirectory/sourceLocation/checkSidecars/checkSchema/readSnapshot/readOutput | essential / keep。普通文件、规范路径、只读一致快照、原始列排序摘要、字节/哈希/身份与上限。 |
| 存储所有权/导入 | ProjectStorage 的 prepare/info/project/prepareProject/inspectLegacy/importLegacy/#checkHome/#absentProject/#createStage/#checkStage/#cleanup/#stageProjects/#publish | essential / keep；F1 修复后关闭。读权限与每运行暂存归属分开；只清理核定身份。 |
| SQL 权威 | [store](<../../../src/store.js>) 的 constructor/schema migrations、checkRequirement/get/project/projectBindings/bindProject/directory/importReceipt/importConflicts/importSnapshot/list/history/transact/close | essential / keep。新 binding 同 create 事务；导入与普通回执共用 SQL 权威。 |
| 应用路由/生命周期 | [service](<../../../src/service.js>) 的 initialize/open/entry/restoreBindings/entryFor/response/capabilities、身份/child guards、wait/mutate/handle/command/close | essential / keep。一个 Store、多执行根 entry、全局摘要、原工程路由、完整已接纳操作排空。 |
| Native 生命周期 | [runtime](<../../../src/runtime.js>) 的 outputRecord、dispatch/launch/verifyChild/settle、cancel/reconcile/coldSnapshot/reconcileOne/close | essential / keep。正常及 cold/late 输出显式带 requirementId；结束和验收分离。 |
| Core 规则/邻居 | [engine](<../../../src/engine.js>) 的所有领域方法/图校验/失效传播、[contracts](<../../../src/contracts.js>)、[templates](<../../../src/templates.js>)、[errors](<../../../src/errors.js>)、[Git](<../../../src/git.js>) | essential / keep。本轮 Engine 仅转交可信 projectBinding；仍重新追踪授权、回执和跨工程写责任，不以旧结论代替。 |
| Agent 接口 | [tools](<../../../src/tools.js>) 的四组 schema、toolRequest、modelText、registerTools、prompt | essential / keep。新 storage 操作与 UI 进同一 Service；工具占位投影不放宽 Service/core。 |
| Client 数据/动作 | [client](<../../../client.js>) 的 taskLane/projectCounts/taskAttentionReason/metadataLocation、rpc/assertOK、useWorkbench、表单/schema/rebase/checkpoint 绑定 | essential / keep。counts 与 Host 一致；晚到 overview 不覆盖所选工程权限/执行根；未知写保留同 key。 |
| Client 视图/设置 | 所有状态/详情组件、TasksView/TaskCard/Attempts、Reports/Evidence/Integration/History、createPreferences/SettingsPage/LegacyImport/Workbench、五个 slots | essential / keep；F2 修复后关闭。详细证据继续可达，独立设置不选主会话。旧 CSS 另列只读删除机会。 |
| 分发/资源 | [manifest](<../../../package.json>)、[patch](<../../../cordis.patch.yml>)、[icon](<../../../icon.svg>)、[英文](<../../../locale/en.json>)/[中文](<../../../locale/zh.json>) | essential / keep。单 React、公开 SDK 注入、双语一致、原图标、无新增运行依赖或 install scripts。 |
| 检查/测试/驱动 | [check](<../../../scripts/check.mjs>)、[Docker driver](<../../../scripts/docker-workbench.mjs>)、全部 [owned tests](<../../../test/>) | keep。真实 SQL/FS/Git 和显式 native local fake 分开；并非所有未改测试断言逐条人工重读，见边界。 |

## Ten-family Dispositions

| 维度 | 判断与实际证据 | 剩余边界 |
|---|---|---|
| 1 Behavior/correctness | cards/counts/lane 优先级、held 禁验收、未知写同 key、只读设置位置和明确导入实现与合同一致。F1/F2 已修复；Client helper、routing、Core 回归已执行。 | 渲染可用性由真实浏览器证据另判。 |
| 2 Compatibility/migration | schema-1 原串/ID/version/revision 保存，schema-2 仅增加 metadata；history 全局 seq 重分配并留映射；任何全局请求键冲突拒绝整批。旧源只读，源变化拒绝；无隐式双写同步。 | 本地源 fixture 是真实 SQLite schema-1，不是执行旧版 writer；真实 0.1.1 恢复/导入由 Docker 交付证据承担。 |
| 3 Integrity/persistence | create+binding+history+receipt 同事务；输出核验后私有 staging，事务内重查冲突、同步 publish、COMMIT 失败 undo 后 rollback；原 history.data/requests.response/inputContext 不改。 | 不声称跨 SQLite/FS 的断电级原子性；未知身份保留诊断、不得自动删。 |
| 4 Concurrency/lifecycle | 同 HOME 跨工程写互斥复用 _reserve_attempt；共享根两工程输出隔离；已接纳操作与 background settlement 分别 drain，Store 只关一次。 | 等待/基础设施失败保留 unknown 或显式错误，不从超时推断结束。 |
| 5 Security/trust | 实际 agent 实例、Root/child、用户 commandId、当前 leader、绑定根均由 Host 获取；storage 不接受 sourcePath；普通文件/symlink/URI/SHA 身份检查；无私有 UI 导入。 | 没有做任意恶意同 UID 文件系统竞态或跨平台安全证明。 |
| 6 Performance/scale | directory 在 SQLite 投影，不向 overview 发完整聚合；构造校验 iterate；导入 rows/bytes/files 上限明确；输出读取增长时仍受字节上限保护；模型摘要有 detail 导航。 | 未做生产规模基准；全局 writer 扫描仍随工程/Attempt 总量增长，不宣称恒定时间。 |
| 7 Operations/rollback | 首次副作用至最终责任人已追踪，F1/F2 关闭。中途 rename、真实 deferred-FK COMMIT 失败、stage 替换保护均有实际回归。Docker driver 按 owner/task label 控制、隔离 HOME、限时与脱敏。 | 无 SIGKILL/断电窗口实验；最终容器清理和发行实况由 Docker/Lead 留证。 |
| 8 Docs/tests/user contract | 设计映射 WB-01..08，具体失败信息、分对象状态、逐项验收表单、原件保留和停旧写提示可见。独立复跑 190/190。README/usage/verification 的最终实况由 Lead 收尾。 | 未逐断言人工重读全部未改测试；不把静态检查或注册当视觉验收。 |
| 9 Public capability reuse/necessity | 逐操作比较见下表；使用公开 ConfigForms/Settings、node:sqlite、fs/crypto/path 和原 Core/Service，未另造配置、锁、领域或模型框架。 | 不作“全代码不可再简化”结论；给出具体只读机会。 |
| 10 Idioms/naming/maintainability | 保持 Host/Core 单向边界、函数式同步领域、effect/slot 所有权、locale/主题 tokens、显式 metadata。没有无依据架构阻塞；两个文案/遗留 CSS 机会另列。 | 机会未应用，不能当作已完成改动。 |

没有将整体维度标为 N/A。无新 provider/model 协议、无拖拽写状态、无 workspace 策略实现、无新领域实体，分别是检查过的变更非适用项，不是漏审理由。

## Capability Comparison Evidence and Counterfactuals

以下先固定完整输入/输出、错误和生命周期，再比较最近的公开能力；保留结果不等于每条当前语句都不可替代。

| 关键操作与安全底线 | 已检查能力、可构造替代 | 最强 keep 理由、反事实及处置 |
|---|---|---|
| 新 UI/设置/HOME 是否需要实现 | 与 0.1.1 包内源比较：旧版无 Config、没有 per-ID HOME binding/输出路由。旧行为或仅改文档无法满足 WB-01..06。 | level 1 no implementation 不足；保留新行为，不另开 Project/每工程 DB。 |
| 准备安全根/DB/工程目录 | 原 [canonicalDirectory](<../../../src/git.js#L10>) 仅检查已有目录；标准 mkdir/realpath/lstat/open(O_NOFOLLOW)/chmod 已在 [prepare](<../../../src/storage.js#L242>) 使用。替代 `canonicalDirectory(path)` 不能创建并核定文件/sidecar。 | 保留普通文件/规范路径检查和受限原生调用。删除 lstat/NOFOLLOW 会让链接与普通文件混同；不保留一个额外通用路径框架。 |
| 逻辑快照和冲突导入 | [readSnapshot](<../../../src/storage.js#L131>) 使用 DatabaseSync readOnly、query_only、BEGIN、Statement.iterate 和 crypto；比较直接 hash/copy 数据库文件及 Store 普通 transact。 | 文件字节不代表 WAL 一致逻辑；普通 transact 只处理一个业务意图，不能表达整批原 history/requests。保留三表原列确定排序和整批入口；不声称 SQLite 无批量能力。 |
| 有限且匹配身份的输出字节 | [readOutput](<../../../src/storage.js#L194>) 的 FileHandle.read/stat/close；替代 `handle.readFile()`+事后 hash/size。 | 后者在文件读取中增长时可先分配无界字节，再拒绝；现有逐块上限、inode/mtime/ctime、原字节/哈希与 JSON 身份检查仍有消费者。keep；finally 的保护从 handle 已取得后生效。 |
| 文件发布与目标 SQL 一致 | [importSnapshot](<../../../src/store.js#L197>) 和 [#publish](<../../../src/storage.js#L455>) 已复用原生 renameSync 与 SQLite 事务。比较 `copyFile/cp` 直写最终目录，或 await rename 的写事务。 | 直写在 SQL 冲突前暴露半成品；异步发布破坏同步事务接口/锁边界。保留私有 stage、moved+identity、同步 undo。没有 await/hash/大拷贝置于写锁内。 |
| overview 的摘要与准确 counts | 原 Store.list 返回完整聚合；替代 `list().map(summary)`。当前 [directory](<../../../src/store.js#L144>) 用 SQLite json_extract/json_each/count/NOT EXISTS 直接返回所需组合。 | 替代会先读取/反序列化大量不用的 tasks/artifacts/inputContext；当前查询保留完整 Core list 的领域用途，且不把 submitted+held 算待验收。keep。 |
| 根共享与 per-ID 输出 | [entryFor/response](<../../../src/service.js#L104>)、[outputRecord](<../../../src/runtime.js#L24>)；替代把 dataPath 缓存在 workspace entry。 | 相同执行根可能有两个工程；缓存一个 dataPath 会混输出。显式 ID 查可信绑定同时服务正常/cold/late 路径；已执行双工程隔离回归。keep，且不另建锁/第二扫描。 |
| 同键重放与外部效果 | 原 Store.transact(probeOnly)、Engine.replay/acceptRun；替代先做 Git/target/原生操作，再查回执。 | 授权先基于当前事实；原意图回执先于外部核对/效果。删除 probe/admission 会重复 stop/observe 或使已完成请求受新外部条件阻断。复用现有权威，keep。 |
| 关闭时的两个生命周期 | [Service.close](<../../../src/service.js#L346>) 的 operations、[Runtime.close](<../../../src/runtime.js#L392>) 的 launches/records/admissions；框架 effect 只拥有返回的 disposer。 | 仅等待 Runtime 不包含 import/wait/Host mutation；仅等待 handle 返回又不包含稍后 settlement。保留两个责任域，不造统一任务框架。失败保留控制责任而非虚称 Store 已关。 |
| 保存配置且保留编辑 revision | 公开 [ConfigForm.mutate/set](<../../../.cache/docker-workbench/sdk/settings-client-types/config-form-types.d.ts#L43>)、[ConfigEditor.edit](<../../../.cache/docker-workbench/sdk/config-editor-index.js#L69>)；比较直接写配置 JSON、或 `set('appearance',draft)`。 | 当前 `mutate(ops,baseRevision)` 保留编辑时的固定 revision；set 按其公开契约使用最新队列 revision。直接写 JSON 绕过 Loader/完整候选校验/锁/回滚。keep ConfigForms，false/reject 不写 Saved。 |
| 可选 ConfigForms 的跨视图订阅 | [createPreferences](<../../../client.js#L634>) 只转发 getSnapshot/subscribe/form 引用；公开 [ConfigForms.get](<../../../.cache/docker-workbench/sdk/settings-client-types/config-form.d.ts#L133>) 已拥有值与写队列。 | 替代为每个视图复制配置/写队列会另造状态；改成硬依赖或仅在 provider 就绪后注册视图，会改变 unavailable 退化。当前桥只拥有连接生命周期，keep，不重复其持久化。 |
| 泳道、详情及 warning | [taskLane](<../../../client.js#L489>) 只派生事实；原状态与官方命令承担写入。warning 由 [Workbench](<../../../client.js#L1680>) 持有，最小结果是成功+可操作诊断。 | 拖拽/本地 done 会绕过验收；仅依赖子组件 notice 会在选择工程后丢警告。保留当前状态优先级与父级告警，F2 已闭环。 |
| Agent storage 入口/限界响应 | [registerTools/toolRequest/modelText](<../../../src/tools.js#L53>) 委托同一 Service；比较独立 CLI/数据库写入及无界 overview。 | 新 Tool 不复制导入规则；占位只在工具适配层按精确 action 去掉，意味值/未知字段继续严格拒绝。模型摘要保留 counts/ID/detail 导航，keep。 |

## Read-only Simplification Opportunities

| 机会 | 归类/处置 | 必要性比较、安全底线与验证 |
|---|---|---|
| S1 遗留双栏目录 CSS | redundant / remove opportunity；未应用 | [旧 CSS](<../../../client.js#L464>) 的 ks-layout/ks-directory/ks-directory-item/ks-directory-items 只出现在样式及旧 media rules，当前渲染器不产生这些 class。最强 keep 理由“共享表单样式仍使用”只支持保留共享 form/record 规则，不支持这些无消费者的旧布局规则。可仅删这些选择器和对应 media 子句；不得整段删除 CSS。反事实没有当前 DOM 消费者；若应用仍须静态检查和真实宽/窄布局对照。 |
| S2 来源已导入与当前快照文案 | optional / simplify wording；未应用 | [inspectLegacy](<../../../src/storage.js#L293>) 的 alreadyImported=Boolean(prior) 是“该来源曾导入”，而 [中文文案](<../../../locale/zh.json#L441>) 写“此快照已导入”。源后来变化时，conflicts/Host 拒绝仍正确，但这句话过强。可改成“此来源曾导入；指纹未变时重试返回原记录”，同步英文；不需要新状态/新 API。已有 source-changed 回归可验证业务边界不变。 |
| S3 专家 prompt 的路径名称 | optional / simplify wording；未应用 | [launch prompt](<../../../src/runtime.js#L169>) 仍称 entry.root 为“原工程记录目录”；现在它是执行根，事实库/文件位于 HOME。可只改成“原工程执行根”，保持 cwd、ID、输入快照和调用完全不变。全局 prompt/context metadata 已正确；不是授权或数据损坏阻塞。 |

没有套用“零问题=无安全简化”结论，也没有为减少行数删除检查、事务或诊断。

## Validation, Fidelity and Gaps

| 证据 | 本轮实际状态 |
|---|---|
| 独立 owned check/test | r01 13 模块静态+189/189；r02 冻结后重跑 13 模块静态+190/190，Node 24.21.0，均 exit 0。两份 [r01](<materials/code-review-r01-verification.json>)/[r02](<materials/code-review-r02-verification.json>) 原始输出保留。未在只读参考缓存里运行 node --test。 |
| SQL/FS/Git 与故障 | 使用真实临时 SQLite、文件和 Git；中途 rename 故障仅在不可稳定制造的 OS 错误点注入；deferred-FK COMMIT 失败是真实 SQLite。F1 红例与作者新增绿例均实际执行。临时目录已按绝对路径/归属检查后清理。 |
| Native 执行保真度 | [host-fixtures](<../../../test/host-fixtures.js>) 的 subagents/agents/sessionQuery/controller 是 native local fake；API 边界状态和调用次数真实受测，**不是本轮真实模型/原生后端整链路通过**。本轮未发 LLM 请求、未改 provider/model。 |
| Client 测试 | [client-data](<../../../test/client-data.test.js>) 只执行实际纯数据 helper；未加载或伪装 React/DOM，不等于渲染证据。未改测试通过场景目录+执行并抽查关键断言，未逐条人工重读所有旧测试断言；不能据此声称穷尽测试质量审计。 |
| 设置实际证据 | 已读独立 Docker 作者的 [checks](<../../../.cache/docker-workbench/candidate-r01/settings/checks.json>)、[实际 mutation](<../../../.cache/docker-workbench/candidate-r01/settings/settings-mutation.json>)，并查看 [刷新后的真实图](<../../../.cache/docker-workbench/candidate-r01/settings/07-settings-refreshed-zh-light.png>)：无主会话、ns=keystone、writable、revision0→1、离开重入/整页刷新回读 list/compact、无已观察 pageerror。这是 r01 实况，不冒充 r02 最终包截图。 |
| Inspect/API | 实际 Inspect 的 Host settings.configure 契约已核；当前用户 profile 是旧版，Keystone Config absent，不据此误报候选失败。Client settings.section Inspect timeout；改用固定版本公开 SDK slot/ConfigForms 契约并交叉实际 Docker。include:keystone 是配置/fiber 标识，不等于对外 ns；keystone ns 已实证。 |
| Agent 上下文成本 | [只读元数据测量](<materials/code-review-r01-agent-surface.json>)：工具从3→4，schema/描述 UTF-8 3707→4426 字节，固定 prompt 457→632 字节，合计增加894字节。**不是编译后的首轮 token 数**；该数和真实模型体验未测，不做节省 token 的结论。 |
| 包/视觉/交付 | 初始 r01 tar SHA `dc4cda8a25f243e084cbdbe559a7b10bd06b574d7a03f38c82d60af21fb95e13` 仅用于固定比较与 r01 Docker证据。r02 五文件改变后必须用最终包重新核身份；其真实旧版 restore/import、看板/详情、明暗/窄布局、故障提示及资源清理由 Docker/Lead 收尾。本报告未执行这些最终包点击，不把“正运行/计划”写成通过。 |

无源码身份 gap；运行代码、关键接口及本轮风险路径未留未读的关键生产边界。**仍有限定而非伪装为完成的覆盖**：未逐断言重读全部未改测试、未穷尽全部 SDK 缓存文件；公开能力比较只读取了所用的确切契约/实现。未验证任意规模、其他 OS/Node 版本、SIGKILL/断电窗口或 r02 浏览器故障表现。这些限定不能扩张成更广的质量保证。

## Handoff

代码 gate 可推进，F1/F2 均已由非作者按实际新源码和回归关闭。S1–S3 是只读机会，不要求为了形式而新增架构或阻止本轮代码通过。Lead 继续以最终包实际身份、Docker 观察和 WB-07 证据判断发行/交付；若这些后续观察引出新的运行代码修改，应更新快照并定向复审，不能让本结论覆盖未读的新字节。

## r03 定向追加复核

**当前代码结论：`READY_WITH_NOTES`。** 对应 [r03 snapshot](<materials/source-review-r03.json>) `sha256:5276a3f5a46bea6d92b341d063ee55c765716d72248b6ab027bbe14a6eef3903`。无新增实质代码阻塞；r02 完整覆盖和 F1/F2 关闭证据保留。此次只评审实际增量和必要邻居，不重建全架构或全部单元索引。

[固定快照的实际差异](<materials/code-review-r03-delta.json>) 确认相对 r02 只有 [Client](<../../../client.js>)、[英文](<../../../locale/en.json>)、[中文](<../../../locale/zh.json>) 和 [Runtime](<../../../src/runtime.js>) 四文件改变，无文件新增或删除。差异中的旧字节从 r02 候选归档只读取得，并先匹配 r02 snapshot 哈希；新字节匹配 r03。全部实际变化、关键消费者和原保护条件已定向读入 [r03 source-read 回执](<materials/code-review-r03-reads.json>)。未改变的运行源及接口复用本轮 r02 观察。

| 增量单元 | 语义判断、操作比较与保留理由 |
|---|---|
| CSS 状态 badge | [默认正文色和状态边框](<../../../client.js#L465>) 改用公开主题 label-primary/border tokens，success/warning/error 色用于边框，idle 回到普通底色/边框。Status 的状态文字、分对象语义和 tone 选择未变。保留现有原生 CSS，不需增加 UI 库；移除单独 idle 文字色避免它覆盖正文色。源码支持修正方向，不构成实测对比度通过。 |
| 搜索/筛选及紧凑布局 CSS | [控件和 summary/tools 样式](<../../../client.js#L476>) 给已有 input/select 设置34px、统一边框/背景/正文色，保留原生控件、aria 和 focus-visible；summary/tools 允许换行，展开 details 占整行。只覆盖现有 searchbar/工作台选择器；未大清理 S1 的旧目录 CSS。 |
| TasksView 标题与新增任务位置 | [当前视图](<../../../client.js#L1514>) 移除重复 Heading，section 仍保留 tasks 的 aria-label；原 add_task ActionButton 整组 action/seed/open/disabled/t/primary 原样、唯一地搬入筛选栏。没有新增本地任务写入或旁路 callback；直接复用原 ActionButton 优于复制命令/表单逻辑。 |
| Workbench 摘要、技术/目标/同步行 | [当前排布](<../../../client.js#L1807>) 仅增加布局容器/goal class 并搬移原 RequirementFacts；验收比例、Story/counts、点击筛选、项目动作和 watcher 仍用原事实及回调。完整目标/边界仍由同一 RequirementFacts 展开。hooks/callback 和 F2 顶层告警及接线保持原字节，不把警告移入会卸载的详情。 |
| S2 来源/指纹文案 | [双语资源](<../../../locale/zh.json#L441>) 与内嵌字典同步明确“来源曾导入，未变指纹重放”。与 [inspect/import](<../../../src/storage.js#L293>) 的 Boolean(prior) 和指纹冲突边界一致；其他 locale keys 不变。S2 已应用并复核关闭，不新增状态或协议。 |
| S3 专家 prompt 名词 | [launch prompt](<../../../src/runtime.js#L170>) 仅把“原工程记录目录”替换为“原工程执行根”；cwd、entry.root、ID、inputContext 和 native invocation 均未变。S3 已应用并复核关闭。 |

[独立字节/兼容性检查](<materials/code-review-r03-compatibility.json>) 还确认：所审样式、S2 和两个渲染块之外的 Client 完全相同；TasksView hooks/filter 不变；add_task props 与唯一实例不变；Workbench hooks/callback、项目区之前的 F2 告警和原接线相同；两份 locale 除 S2 外相同；Runtime 文件恰为上述单一字面替换。CSS 未变规则的相对顺序保持。这些比较验证行为保持的具体主张，不代替渲染实验。

十维复核沿用 r02 的实际未变源覆盖。本次额外核对 correctness（卡片/按钮/筛选保真）、compatibility/persistence（无 schema、数据或 API 差异）、lifecycle/security（原 callbacks/disabled、告警所有权及 native 调用不变）、performance（仅布局容器，无新增查询）、operations（F1/F2 仍关闭）、docs/tests（S2/S3 与静态/相关回归）、capability reuse/idioms（原生控件/主题 CSS/原 ActionButton，无新框架）。未把视觉改动当作领域完成状态变化。

独立 [r03 最小相关验证](<materials/code-review-r03-verification.json>)：13 个入口/模块静态检查通过；client-data、runtime、project-routing **36/36** 通过，均 exit 0。Lead 的完整 r03 **190/190** 原始执行另见 [verification-candidate-r03](<materials/verification-candidate-r03.json>)；不是本审查者重复执行190项。最终 [r03 source-check](<materials/code-review-r03-source-check.json>) 为 identity=true、semantics=false、gaps=[]；后者仍由本追加语义判断承担。

已只读核验 [r03 候选归档](<../../../dist/dsh-keystone-0.2.0-candidate-r03.tgz>) SHA-256 `a703fcd48827d1682174e7fa124a77c7bac4082393990fa54365b9235b01626a`、135821字节、22文件；其中18个运行/资源/manifest成员与固定源码一致（manifest按 JSON 语义比较）。未比较交付文档的最终字节，也不把此 SHA 自动套用于后续文档重pack。

**视觉/发行边界保留：** 本次没有操作浏览器、测量新 contrast ratio 或确认明暗/窄屏实图；最终对比度、控件高度、换行/展开和首屏密度仍由 Docker/Lead 对实际最终包判定。没有真实模型调用或新平台验证。代码 gate 已完成，实际最终包与发行/交付 gate 独立。S1 继续是未应用的可选简化，不阻塞此次代码结论。
