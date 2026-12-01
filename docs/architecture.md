# Keystone 架构

本文说明 Keystone 在 DSH 中的位置、Host 与 Client 的分工、数据落点、写入事务、原生执行路径与兼容探测。它描述当前源码（Phase A1–A4 + B）的事实；能力矩阵与验证边界见[兼容性](compatibility.md)与[验证记录](verification.md)。

## 一、插件在 DSH 中的位置

Keystone 是一个 DSH bundle 插件，由 `cordis.patch.yml` 插入 bundle（`id: keystone`，`name: dsh-keystone`）。它不修改 DSH 源码，也不启动第二个应用：

- Host 侧通过 Cordis 的公开服务接入：`inject = ['commands','tools','agents','workingDirectory','subagents','sessionQuery']`（[index.js](../index.js)）。
- Client 侧只使用分配的 Slot：`settings.section`、`sidebar.panellist`、`main`、`conversation.view`、`conversation.input.left`，界面颜色使用宿主主题变量。静态检查禁止私有 Harness UI 包 import 与颜色字面量（[scripts/check.mjs](../scripts/check.mjs)）。

插件提供 1 个命令（`keystone`）、4 个模型工具，以及一段 system prompt 片段（order 76），见[src/tools.js](../src/tools.js)。

## 二、Host 与 Client 的分工

| 侧 | 负责 | 不负责 |
|---|---|---|
| Host（Node） | 业务状态机、持久化、权限与 actor 校验、revision/CAS、原生派发与停止、Git 核对、文件预览授权 | 界面布局、颜色、文案排版 |
| Client（浏览器） | 工程目录与五个页签、看板/列表、可调宽右侧抽屉、设计画布预览、Cmd+K 快速跳转、原生 SVG 依赖图与设置页 | 直接读写数据库、决定业务状态、替用户做验收 |

界面只显示已登记事实：目录卡片给状态、计数与目标，不用任务验收比冒充工程完成率；「需要你处理」只列待确认汇报、待验收任务、需注意任务与已登记问题（[README](../README.md)）。

## 三、入口与模块职责

| 文件 | 职责 |
|---|---|
| [index.js](../index.js) | 导出 `Config`、`inject` 与 `apply`；注册 `keystone` 命令、四个工具与 prompt 片段；卸载时反序 dispose 并关闭服务。 |
| [src/service.js](../src/service.js) | `KeystoneService`：会话到工程入口的解析（`entryFor`）、actor 与权限（`assertRoot`/`isRootAgent`/`assertChildWrite`）、写入编排（`mutate`）、revision 等待（`wait`）、`command`。 |
| [src/engine.js](../src/engine.js) | 业务事务内核：阶段、任务、尝试、成果、验证、汇报、检查点、问题、决定、工作区与集成的状态与准入规则；`mutate` 保持同步，便于在单个事务内完成。 |
| [src/criteria.js](../src/criteria.js) | 验收项身份、文本投影同步、schema 3 迁移回填与 StageRun 元数据。 |
| [src/insight.js](../src/insight.js) | 只读 insight view model：summary/status/graph/coverage/timeline。 |
| [src/relations.js](../src/relations.js) | 语义关系、依赖投影迁移、覆盖关系与关系查询。 |
| [src/store.js](../src/store.js) | `SqliteStore`：schema 5 统一数据库、`transact`（CAS + 回执 + history + events）、目录索引、旧库快照导入的落库侧。 |
| [src/storage.js](../src/storage.js) | `ProjectStorage`：HOME 根解析、`projects/<id>` 目录、原生输出落盘与读取校验、0.1.1 旧库的只读快照与显式导入。 |
| [src/runtime.js](../src/runtime.js) | `KeystoneRuntime`：责任预约、原生派发、停止请求、真实核对（settle/reconcile）、Git diff 快照与只读独立评审执行、冷启动恢复与不确定处理。 |
| [src/verifier.js](../src/verifier.js) | 宿主可执行门禁：在验证工作区真实执行命令（超时杀进程组）、采集真实 Git 状态与输出 SHA-256 并写入仅 `runtime` 可写的 `host_run` 证据。 |
| [src/conductor.js](../src/conductor.js) | `KeystoneConductor`：有界自动推进引擎（worktree 准备、按读写互斥并发派发、宿主实跑、独立只读 Diff 评审、有限重试、自动汇总推进及确认点审阅包）；严守 `USER_ONLY` 与 `unknown` 边界。 |
| [src/delegation.js](../src/delegation.js) | `DelegationCoordinator`：按调用者保留composition读取可选Workflow，按caller树读取共享Team，精确run事件关联、真实成员回链及协作CAS；不拥有工程验收或第二运行数据库。 |
| [src/git.js](../src/git.js) | 工作区真实目录与共同仓库核对、worktree 自动创建与绑定（`provisionWorkspace`）、Git diff 捕获与单文件按需提取（`captureWorkspaceDiff` / `captureWorkspaceFileDiff` / `fileStats`）、祖先核对、集成入队与交付基线检查。 |
| [src/contracts.js](../src/contracts.js) | 动作 schema、`LIMITS`、`PUBLIC_ACTIONS`/`USER_ACTIONS`/`INTERNAL_ACTIONS` 与请求校验。 |
| [src/config.js](../src/config.js) | HOME 根解析（`DSH_HOME` 或 `~/.dsh`）与 Schemastery `Config`（含默认看板/密度等外观字段）。 |
| [src/templates.js](../src/templates.js) | 内置流程模板与规范化：阶段、依赖、可选阶段、必需成果类型与合同检查（默认模板 v2）。 |
| [src/errors.js](../src/errors.js) | `KeystoneError`（确定性拒绝，带 `code` 与 `details`）与 `ensure`。 |
| [client.js](../client.js) | 浏览器端工作台：工程目录、概览/工作/交付/记录/洞察五个页签、看板与可调宽右侧抽屉（`SlideOverDrawer`）、设计画布（`DiagramCanvas` 与 `sanitizeSvgMarkup`）、Unified/Side-by-Side Diff 审阅器、`Cmd/Ctrl+K` 命令面板（`CommandPalette`）、原生 SVG + HTML 卡片依赖图（`layoutInsightGraph`/`traceDependencyChain`）、设置页与消息表。生成物由纯 Node [scripts/build-client.mjs](../scripts/build-client.mjs) 从 `client.src.js` 构建（零第三方依赖）。 |

阶段合同由模板数据与内核共同执行：`requiredArtifacts` 声明该阶段汇报必须引用的成果类型（`scope-brief`、`design`、`test-report`、`delivery-record`），`checks` 声明必须逐项通过的合同检查。`assertStageExit` 在推进时核对合同成果、当前验证与阻塞问题；`refresh_stage` 只对**已完成且汇报已过期**的阶段生效，按当前内容/证据版本重建汇报，不重开、不递增 iteration、不使既有成果失效；它不推进状态，且必须满足与退出相同的合同检查与当前验证闸门（含 `assertCriteria` 的阶段检查），因此不能把当前失败的检查刷掉；当前任务验收失效时改为要求 `reopen_stage` 重做；合同检查按验收条件处理，`not_applicable` 不满足检查，整段不适用只能通过 `skip_stage` 留下 N/A 汇报。实施阶段不额外要求阶段文档，改由已验收任务及其当前提交成果承担。自定义模板的每个 requirement 作用域阶段也必须至少声明一项成果或检查，内置 id 始终解析为内置 v2 合同。默认模板的合同由 `scripts/check.mjs` 断言，防止被静默清空；`report_stage` 在保存汇报时就拒绝缺少合同成果的产物清单，不等到推进。每条验证记录带 `basis`（来源），内核保存并展示它，但不把它当作独立核实；`user_acceptance` 只接受真实用户命令。需求基线变更时，`update_requirement` 把已有进展的 Story 作为候选集默认失效；`unaffected` 逐条记录豁免理由，依赖已失效 Story 或任务的对象不能豁免。查询的 `trace` 视图按 `criterionId` + `criterionRevision` 汇总每条条件的当前验证结果、来源和是否失效，支持 `offset`/`limit` 与分桶 summary；文本只作展示。阶段与集成检查仍按阶段合同文本匹配，因为它们不是 requirement/story/task 的验收项。发布交付只登记外部事实：`release-record` 属于最终交付阶段并出现在其当前汇报，且存在 requirement 上 `Release <target>` 且 `passed` 的 `external_record` 验证；不建模部署或回滚。

## 四、数据布局

- 默认根目录 `<DSH_HOME>/keystone`；未设置 `DSH_HOME` 时 `~/.dsh/keystone`（[src/config.js](../src/config.js)）。
- 统一数据库 `keystone.sqlite`（schema 5）保存全部工程事实、领域事件、历史、回执、可信目录关联、验收项与语义关系。
- 每个工程使用 `requirementId` 作为稳定 ID，文件目录为 `projects/<工程ID>`，原生执行全文写在该目录的 `outputs`。
- 工程信息中分别显示工程 ID、执行工作目录、工程数据目录与统一数据库。**工作目录用于代码/Git/原生执行，不决定数据存储位置**；设置中的 HOME 路径为只读。
- 0.1.1 的 `<工作目录>/.keystone/keystone.sqlite`（schema 1）保留原样，只能通过「检查旧数据」查看快照再显式导入；导入是快照副本，不是持续合并。源有受管执行、指纹已变化或目标 ID/请求冲突时整批拒绝。

## 五、一次写入的事务

所有业务写入都经过 `SqliteStore.transact`（[src/store.js](../src/store.js)）：

1. `BEGIN IMMEDIATE` 开写事务。
2. 读当前聚合体，执行授权检查（actor 类型、工程归属、Host 专属动作）。
3. 若 `(session_id, request_id)` 已有回执且意图哈希相同，直接返回原回执；哈希不同返回 `IDEMPOTENCY_CONFLICT`。
4. 校验 `expectedRevision`，不匹配返回 `STALE_REVISION`，不覆盖新版本。
5. 同步执行 mutate，聚合体 `revision + 1` 后写回，并追加一条带 before/after 的 history 与一条领域事件。
6. 保存回执，`COMMIT`；任何异常回滚。

事件日志与 history 同事务写入；事件是后续洞察投影与时间线的事实来源，history 保留为迁移期审计投影。

只读 `query view=insight` 在 requirement 上组装 summary/status/graph/coverage/timeline：图节点来自 requirement/story/stage/task/criterion，边来自 active relations 加派生 contains；coverage 来自 trace，timeline 来自 events 当前页。它不写状态、不产生事件。

工程目录查询 `view=overview` 默认按调用会话工作区过滤并排除归档工程；`scope=all`、`workspaceRoot`、`archive` 与 `status` 显式放宽范围。工作区候选来自当前目录、工程绑定和宿主工作区注册表，不枚举持久会话日志。客户端先重置会话状态，再启动首屏查询，避免 epoch 变更丢弃首次响应。归档是 requirement 聚合内的可选元数据，不新增 SQL 表；已归档工程只读。到期清理只删除 `projects/<id>/outputs` 并写入 `archive.purgedAt`，不删除聚合、事件、历史或回执。


语义关系保存在 `relations`：`depends_on` 由 `add_dependency`、`add_task`、`update_task` 写入，Story/Task 的 `dependencies` 保留为读取投影；`implements` 表示 Story/Task 覆盖 requirement criterion；`references`/`contract_with`/`blocks`/`supersedes` 是通用语义边。关系只追加或退役，不物理删除。`trace` 在 criterion 行返回 `coveredBy`。

验收项（Criterion）保存在聚合的 `criteria` 中，归属 requirement/story/task，带独立 id、revision 和 active/removed 状态。文本数组是编辑投影；改名时由 `acceptanceIds`/`qualityCheckIds` 保留 id 并递增 revision。验证与 `trace` 使用 criterion id + revision，不再按文本匹配。阶段记录同时保存 `definitionKey`/`templateVersion`/`checkDefinitions`，区分 StageDefinition 与一次 StageRun。

限制：请求 1 MiB、单段文本 64 KiB、聚合体总量 16 MiB、上下文 1 MiB、内联输出 32 KiB（[src/contracts.js](../src/contracts.js)）。因此 Agent 的正确用法是：先读当前 `revision`，写入时带 `expectedRevision` 与唯一 `requestId`；结果不明或重试沿用同一意图标识。

## 六、原生派发、停止与核对

原生执行由 `KeystoneRuntime` 处理（[src/runtime.js](../src/runtime.js)）：

1. 宿主必须提供 `subagents.getProvider('spawn')`。派发前核对任务、活动尝试、依赖版本和真实目录/工作区（[src/git.js](../src/git.js)），先在原事务库预约责任，重复请求先重放。
2. [DelegationCoordinator](../src/delegation.js) 通过公开可选服务选择路线：Workflow 与事件接口可用、父 cwd 等于已验证任务 cwd 时，用固定单 `agent()` 脚本；其他目录或缺能力保留精确 cwd 的 `spawn`。公开 `registerProvider`/`spawn.prepareContinuable` 也须可用；每个 run 的局部 provider 在 manager 已捕获绝对 cwd、尚未创建 child 时同步核对 immutable request 的 parent/cwd 与 pinned spawn，再原样调用准备方法。该 provider 不驱动 Agent、不改 seed/模型/权限，运行结束各出口注销自己，continuable 恢复归 manager。不改变父 cwd，不接受任意用户脚本。
3. attempt 保存 `executionMode` 与原因，Workflow 预约的真实 child 发布前为 null。本 run 的公开 `workflow/agent-start` 通知只接收预期 seq，经真实 parent/cwd 核对后由原 attempt parent 的 `_link_delegation` 回链 `workflowRunId/childSessionId`，再绑定子任务权限。关联不可更换，跨 run 不配对，早到未绑定业务请求 fail-closed。旧 spawn 仍先预约精确 child。
4. 用户已选 Team 时，公开 `agentTeams` 创建共享任务并记录 `teamTaskId`，运行时用 CAS 分配真实成员；专家 get 确认而不重复 claim。冲突不覆盖人工变动，flush 不明只回读定位并保留诊断，不盲重 create。Team 状态不驱动工程验收。
5. `dispatching` 经真实发布/目录核对成为 `running`；`RUNTIME_EPOCH`（`pid:timeOrigin`）跨插件重载稳定、真实 Host 重启后变化。Workflow 实现会吞 child 清理异常，所以精确 holder 观察 result/dispose 后还须复用被动双快照证明后代/队列/结束事件/实例均已停止。仅该结算路径豁免 epoch 前提；普通冷恢复不豁免，提交前 stamps/cursor 必须一致且最后检查到事务无 await。
6. `cancelling` 仍只表示停止请求；输出真实保存后任务只 submitted。已绑定 child 的冷恢复沿既有核对；空 child、丢 holder、能力缺失、仍活动/排队、快照变化或停止不明都保留 unknown 与目录责任，不把缺身份传入原生 API。首次确定终态且关联Team时，同一事务保留原错误并附 `teamFinalizationNotice(attempt)` 精确通知；live finish明确CAS/同目标成功才移除此通知，cold不拿最新Team值替代旧预期快照。由当前leader协调用户回原parent手工核对/收尾，旧历史terminal不回填，重放/late不复活已清通知。

取消与查询都是可重试但必须幂等的动作：回执记录意图，而不是"已停止"的承诺。

## 七、兼容能力探测

desktop 0.2.2-rc.1 与 npm 同版本的构建不同：`AgentRegistry` 没有 `roots()`、`subagents` 没有 `drainChildren()`。插件按可用能力取用，不要求宿主补齐：

- `isRootAgent`：有 `roots()` 时用它；缺失时用持久 `header.origin !== 'subagent'` 加 `agents.get(id) === agent` 判定，任一项不满足即拒绝（[src/service.js](../src/service.js)）。
- `releaseColdChild`：有目标释放接口时释放确切子会话；desktop 缺失时只中断该子会话并保留 `RUNTIME_UNCONFIRMED`，**不**调用整树停止（那会关闭仍在继续的主会话的子代理准入）。
- `engines.dsh` 用范围而不是精确值（`>=0.2.2-alpha.2 <0.2.3-0`），使 alpha.2、rc.1 与后续正式版都能被安装门禁接受。

矩阵与证据见[兼容性](compatibility.md)。

## 八、信任边界

- **人类与 Agent 分开。** `checkpoint_decide` 与 `transfer_leader` 属 `USER_ACTIONS`，只接受真实用户命令；Agent 业务动作白名单不包含它们（[src/contracts.js](../src/contracts.js)、[src/service.js](../src/service.js)）。
- **界面能力不替代写入授权。** `canDecide`、`canTransfer`、`canArchive`、`canUnarchive` 指示用户命令入口是否可用；普通 Agent 仍受内核授权检查。界面的确认、移交、归档及取消归档经真实命令通道，直连接口拒绝这些操作；跨会话归档维护要求 `actor.kind=user` 和 `commandId`。编辑和执行组织仍要求有效 leader。
- **子会话写入受限。** 子会话只能 `register_artifact`、`record_verification`、`submit_task`、`record_issue`；打开工程入口必须先在主会话完成，否则 `PROJECT_NOT_OPEN`。
- **Host 不信客户端。** 传入的目录、分支、提交、版本都以 Host 侧真实读取与 Git 查询为准；目录必须是绝对路径、非符号链接、离开核定位置即 `WORKSPACE_MISMATCH`。
- **文件读取受限。** 预览与下载按当前 DSH 会话的文件权限执行；缺失、权限不足、超限与读取期间变化都显式失败，不返回部分内容冒充完整文件。SVG 与位图视觉设计图通过 `readVisualArtifactFile`（4 MiB 上限）读取；SVG 先经 `sanitizeSvgMarkup` 剥离脚本、`foreignObject`、`iframe`、SMIL 动画标签、内联事件与外部资源引用，再仅通过 `blob:image/svg+xml` 写入独立 `<img>` 渲染，不执行脚本，不在主文档内联未清洗 DOM。
- **单文件 Diff 受限。** `query view=diff` 支持按 `path`（及可选 `workspaceId`）按需拉取单个文件完整差异（128 KiB 上限）；Host 严格校验路径位于当前工作区真实 `changedFiles` 白名单内并始终以 `--` 分隔 git 参数，拒绝路径穿越与未改动文件读取。
- **数据只写 HOME。** 工作目录里的旧库与导入源只读；不为取证或修复而改写用户 profile 或数据库。

## 九、有意不做的事

- 不做第二套 UI 运行栈或安装脚本；工作台由 `client.src.js` 经纯 Node 脚本 `npm run build:client` 直接生成 `client.js`（零 G6/esbuild 运行或构建外部依赖）。
- 不做全局 DOM 注入、固定定位浮层或额外 iframe。
- 不新增 runtime 依赖（静态检查强制为 0）。
- 不把未确认的执行记为完成，也不把"请求停止"渲染成"已停止"。
- 不做部署编排、环境状态机或回滚执行；发布只登记带来源的外部事实。
