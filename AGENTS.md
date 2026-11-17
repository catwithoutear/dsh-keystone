# AGENTS.md

## 项目概述

`dsh-keystone`（显示名「拱心石」）是 DeepSeek Harness 的工程协作与交付插件：把需求的规划、实施、验收、集成与交付登记为持久事实，界面上看「现在怎样、要做什么、交出了什么、留下了什么记录」。

- 当前版本 **0.7.5**，`private: true`，不发布到 npm；分发物是本地归档，由 DSH 插件管理安装。
- 支持 DSH `>=0.2.2-alpha.2 <0.2.3-0`（含 0.2.2-rc.1 与 desktop 构建 `0.2.2-rc.1-4e7f363`），Node `>=22.13.0`（使用 `node:sqlite`）。
- 不修改 DSH 源码：Host 只用公开服务与 Cordis 接缝，Client 只用分配的 Slot。

## 项目布局

```text
index.js              Host 入口：Config、inject、apply、命令与工具注册
client.js             浏览器端工作台生成物（由 client.src.js + G6 构建）
client.src.js         浏览器端手写源码
src/                  Host 与共享逻辑（纯 ESM）
test/                 node:test 测试与宿主夹具
docs/                 仓库文档；requirements/usage/verification 随包分发，architecture/compatibility 仅仓库
.rules/               仓库内部策略（dev/merge/release/worktree），不随包分发
.changes/             结构化变更记录与证据（有意入库）
scripts/check.mjs     静态合同检查；scripts/docker-workbench.mjs 历史本地 Docker 驱动（非当前精确 desktop 门禁）
locale/               中英消息表与插件元数据
dist/                 发行归档与历史 UI 证据（*.tgz 不入库）
cordis.patch.yml      bundle 插入条目（id: keystone）
CHANGELOG.md          版本记录
```

## 架构与入口

| 路径 | 职责 |
|---|---|
| `index.js` | `inject = ['commands','tools','agents','workingDirectory','subagents','sessionQuery']`；注册 `keystone` 命令、四个工具与 system prompt 片段（order 76）。 |
| `src/service.js` | `KeystoneService`：会话→工程入口解析、actor 与权限、写入编排、revision 等待、`command`。 |
| `src/engine.js` | 业务事务内核：阶段/任务/验收/交付状态机与准入规则，同步 mutate。 |
| `src/insight.js` | 只读 insight view model（summary/status/graph/coverage/timeline）。 |
| `src/relations.js` | 语义关系、依赖迁移、覆盖关系与关系查询支持。 |
| `src/criteria.js` | 验收项身份、文本投影同步、schema 3 迁移回填与 StageRun 元数据。 |
| `src/store.js` | `SqliteStore`：schema 5 统一数据库、CAS、回执、历史、领域事件、验收项与语义关系迁移。 |
| `src/storage.js` | `ProjectStorage`：HOME 根、`projects/<id>`、原生输出、0.1.1 旧库显式导入。 |
| `src/runtime.js` | `KeystoneRuntime`：spawn 派发、停止请求、真实核对、冷恢复。 |
| `src/git.js` | 工作区识别、绑定、集成入队与真实祖先核对。 |
| `src/contracts.js` | 动作 schema、`LIMITS`、`PUBLIC_ACTIONS`/`USER_ACTIONS`/`INTERNAL_ACTIONS`。 |
| `src/tools.js` | `keystone_query`/`keystone_mutate`/`keystone_run`/`keystone_storage` 与 `KEYSTONE_PROMPT`。 |
| `src/config.js` | HOME 根解析与 Schemastery `Config`（外观与归档清理策略）。 |
| `src/templates.js` | 内置流程模板与规范化。 |
| `src/errors.js` | `KeystoneError`（确定性拒绝）与 `ensure`。 |

细节与数据流见 [docs/architecture.md](docs/architecture.md)。

## 关键不变量

### 客户端有构建步骤

- `client.src.js` 是手写源码；`scripts/build-client.mjs` 用 esbuild 把 `@antv/g6` 与源码合成 `client.js`。`client.js` 是生成物，不要手改。
- `npm run build:client` 重新生成；`node scripts/build-client.mjs --check` 检查生成物是否陈旧。构建依赖在 `devDependencies`，运行时依赖仍为 0，归档只带 `client.js`。
- CI 使用已提交的 `client.js`，不安装依赖；改客户端后必须本地构建并提交生成物。`scripts/check.mjs` 校验 build marker、G6 固定版本、语法、双语键和 UI 规则。
- `client.js` 与 `locale/en.json`、`locale/zh.json` 的键必须完全一致（`scripts/check.mjs:47-55`）；界面颜色只能用宿主主题变量，禁止颜色字面量（`:41`）；禁止 import 私有 Harness UI 包（`:39`）。`scripts/check.mjs` 的颜色/私有 import 检查扫描 `client.src.js`，不扫描 vendor bundle。

### package.json 是合同

`scripts/check.mjs:10-21` 与文件末尾的 docs allowlist 断言检查 `name`、`type`、`private`、`engines.dsh`、`engines.node`、schemastery peer、零 runtime 依赖、`exports`、`dsh` manifest 与 `files` 白名单。改版本、engines、exports、files 或依赖前，必须先读它并同步修改；`node scripts/check.mjs` 是唯一快速的合同检查。

### 领域事件是一等事实

- 每次业务事务在同一 SQLite 事务里追加一条 `events` 记录；事件包含 `eventId`、`revision`、`type`、`payload`、`actor`、`occurredAt`、`recordedAt`、`correlationId`、`idempotencyKey`、`schemaVersion`。
- `history` 在迁移期保留为审计投影；新视图应读 `events`，不要继续把 before/after 当领域事件。
- `query view=events` 分页读取事件；工具投影只返回摘要，不把 before/after 实体带进上下文。
- 事件类型由 `src/events.js` 映射；A1 按命令映射；A3 已为 relation 增加 added/removed 事件，criterion 仍按命令映射。

### 设计与交付分析

- 设计成果用 `design`/`design-render` artifact 表达：源文件带 `designFormat`/`designSource`，渲染成品带 `designRenderOf`；`review_design` 只追加评审，C4/UML/BPMN/Mermaid 作为格式登记，不在客户端实时渲染。
- ACL 当前不做：产品没有保密性需求，也没有多个真实用户同时编辑；继续使用 leader/子会话/用户命令边界。外部事实连接器暂缓：先做手工证据基线，未触发前不写 schema/连接器代码。

### Insight 是只读投影

- `query view=insight` 返回 `schemaVersion`、summary、status、graph、coverage、timeline；不写状态、不产生事件。
- `graph` 节点来自 requirement/story/stage/task/criterion；边来自 active relations 加派生的 `contains`。
- `coverage` 来自 `trace`，`timeline` 来自 `events` 的当前页；`limit/offset` 只控制时间线页。
- 工具输出会截断 graph/coverage，timeline 保持当前页并逐字段裁剪，并指向 requirement/relations/trace/events 详情查询。

### 归档与工作区范围

- requirement 聚合带可选 `archive` 元数据（`archivedAt`/`archivedBy`/`reason`/`purgedAt`），不新增 SQL schema。
- `set_archived` 只接受 delivered/cancelled 且无活动执行；归档工程只读，取消归档恢复可见（真实用户命令可恢复，`cancelled` 仅来自旧导入/历史数据）。`_purge_archive` 只写 `purgedAt`，事件保持 append-only。
- 到期清理只删除 `projects/<id>/outputs`，不动聚合、事件、历史或回执；策略来自 `archive.cleanup`/`archive.retentionDays` volatile 配置。
- `view=overview` 默认按调用会话工作区过滤并排除归档；`scope`/`workspaceRoot`/`archive`/`status` 控制范围，`view=workspaces` 提供候选。工具与 UI 使用同一过滤语义。

### 语义关系是一等事实

- `r.relations` 保存 `depends_on`/`implements`/`references`/`contract_with`/`blocks`/`supersedes`；每条有 id、from/to、condition、status、revision。
- `depends_on` 由 `add_dependency`、`add_task`、`update_task` 写入，并同步 Story/Task 的 `dependencies` 读取投影；图算法读关系，字段只服务现有 UI。
- `implements` 从 Story/Task 指向 requirement criterion，`trace` 在 criterion 行返回 `coveredBy`。
- `query view=relations` 分页查看关系；`add_relation`/`remove_relation` 只追加/退役，不删除历史。

### 验收项有稳定身份

- `r.criteria` 保存 requirement/story/task 的 acceptance 与 qualityChecks；每项有 `id`、`kind`、`text`、`revision`、`status`、`position`。
- 文本数组仍是 API/UI 的编辑形态；`acceptanceIds`/`qualityCheckIds` 可选，用于改名时保留身份。没有 ID 的文本变更会移除旧项并新建，旧证据因此失效。
- `record_verification` 可在 requirement/story/task 上带 `criterionId`，也可按当前文本解析；验证保存 `criterionId` 与 `criterionRevision`。
- `query view=trace` 输出 `criterionId`/`criterionRevision`，完成判定要求精确 revision 的 passed 验证。
- 阶段记录带 `definitionKey`、`templateId`、`templateVersion`、`checkDefinitions`；StageRun 的 `id` 仍是执行身份。

### 证据来源是登记事实

- `record_verification` 必填 `basis`（`agent_report`/`tool_run`/`ci_run`/`review`/`user_acceptance`/`external_record`，`src/contracts.js:16`）。内核只记录与展示，不核实内容真假。
- `user_acceptance` 只接受 `actor.kind === 'user'` 且带 `commandId` 的真实命令（`src/engine.js` 的 `appendVerification`）；Agent 代填或无 commandId 会得到 `USER_ONLY`。
- `review_task` 自动追加的验证来源是 `review`，不接受调用方自报。
- `tool_run`/`ci_run`/`external_record` 的 `evidence` 不能为空；`agent_report` 也保留证据文本，但内核不核实真假。
- `delivery.kind = 'release'` 只登记外部事实：`release-record` 必须属于最终交付阶段并出现在其当前汇报；必须有 requirement 上 `check` 恰好为 `Release <target>`、结果为 `passed` 的 `external_record` 验证。不建模部署、环境或回滚。
- `query view=trace` 是验收条件覆盖的只读投影，支持 `offset`/`limit` 与分桶 summary；`current` 排除已取消对象；A2 起按 `criterionId` + `criterionRevision` 追踪，文本只作展示。

### 需求基线变更默认失效

- `update_requirement` 不再接受调用方枚举 `impactStoryIds`；内核用 `storyHasProgress` 选出已开始的 Story 默认全部失效。
- 只有 `unaffected: [{ storyId, reason }]` 能保留旧基线；重复、无进展或经 Story/任务依赖被触达的豁免返回 `INVALID_INPUT`。
- 实际失效集合写入变更记录的 `impactStoryIds`，豁免写入 `unaffected`；不要退回“漏写就不失效”。
- 仅有 `record_issue` 的 planned Story 不算“已有进展”；`update_story` 的 `impactStoryIds` 仍是调用方补充，内核只保证 Story 依赖闭包与自身，漏写未链接 Story 是已知限制。

### 阶段合同不是提示词

- 默认模板 v2（`src/templates.js:17-40`）为 scope/design/validation/delivery 声明 `requiredArtifacts`（`scope-brief`/`design`/`test-report`/`delivery-record`），并为 design/validation/delivery 声明 `checks`。implementation 的成果由已验收任务及其当前提交产物承担，不额外要求阶段文档。
- 阶段合同检查按验收条件执行（`src/engine.js:792-793`）：`not_applicable` 不满足检查；整段不适用只能 `skip_stage` 并留下 N/A 汇报。
- `scripts/check.mjs` 断言默认模板合同非空、成果类型受控。清空或改写合同前，先同步断言与测试。

### 存储与数据边界

- 默认根 `<DSH_HOME>/keystone`，未设置 `DSH_HOME` 时 `~/.dsh/keystone`（`src/config.js:7-9`）。统一数据库 `keystone.sqlite`（schema 5，`src/store.js:10`），每工程目录 `projects/<requirementId>`，原生输出在该目录的 `outputs`。
- 工程 ID 是稳定的 `requirementId`；执行工作目录用于代码/Git/原生执行，**不**决定数据存储位置（`README.md:46`）。
- 0.1.1 的 `<工作目录>/.keystone/keystone.sqlite`（schema 1）只做**显式、非破坏**导入：`src/storage.js:105-128` 只接受 schema 1，源有受管执行、指纹变化或目标冲突时整批拒绝（`README.md:48`）。导入是快照，不合并后续旧版写入。

### 事务、版本与幂等

- 所有写入经 `SqliteStore.transact`（`src/store.js:332`）：`BEGIN IMMEDIATE`；`expectedRevision` 做 CAS，过期写返回 `STALE_REVISION`；`(session_id, request_id)` 保存回执，同键异参返回 `IDEMPOTENCY_CONFLICT`（`src/store.js:344`）；每个 revision 写一条带 before/after 的 history 与一条领域事件（`src/store.js:371-381`）。
- 聚合体上限 16 MiB（`src/store.js:360`、`src/contracts.js:3-5`）。写入意图不明或重试时沿用同一 `requestId`，不要用新 ID 重试未决写入。

### 人工确认与权限

- `checkpoint_decide`、`transfer_leader` 属 `USER_ACTIONS`（`src/contracts.js:117`）：只接受真实用户命令，不在 agent 业务动作白名单内（`README.md:59`）。**agent 不得替用户做验收、确认或负责人移交。**
- 子会话只允许 `register_artifact`、`record_verification`、`submit_task`、`record_issue`（`src/service.js:12`）；工程入口必须先在主会话打开 Keystone，否则 `PROJECT_NOT_OPEN`（`src/service.js:99-111`）。
- 工作区绑定、集成入队与登记是 Host 动作（`HOST_ACTIONS`，`src/service.js:11`），并核对真实目录、共同仓库、分支与祖先关系（`src/git.js:58-140`）。

### 原生执行、停止与未知

- 只有宿主提供 `subagents.getProvider('spawn')` 时才可派发（`src/runtime.js:67`）；活动状态为 `dispatching/running/cancelling/unknown`（`:8`）。
- 取消只是"请求停止"，不等于已停止；实际结束由 settle/reconcile 按真实观察判定（`src/runtime.js:236-408`）。`RUNTIME_EPOCH` 跨插件重载稳定、真实 Host 重启后变化（`:10`），不要用它之外的猜测判断"还活着"。
- **红线**：desktop 缺 `drainChildren()` 时只中断精确子会话并以 `RUNTIME_UNCONFIRMED` 保留未知；绝不对仍在继续的主会话调用整树 `drainDescendants()`（`src/runtime.js:273-285`）——那会关闭该主会话的子代理准入。

### desktop 与 npm 同版本构建不同

desktop `@deepseek-ai/dsh-desktop-runtime 0.2.2-rc.1`（Web UI `0.2.2-rc.1-4e7f363`）的 `AgentRegistry` 没有 `roots()`、`subagents` 没有 `drainChildren()`，而 npm 0.2.2-rc.1 有（`docs/verification.md:41-46`）。处置：`isRootAgent` 在缺 `roots()` 时用持久 `header.origin !== 'subagent'` 加 `agents.get(id) === agent` 判定（`src/service.js:99-106`）；不要退回"任意会话都能打开工程"。

### 崩溃证据边界

2026-11-05 的 desktop 崩溃**因果未证实**：日志只有宿主停止与 GLib 断言，没有插件栈（`README.md:65`、`docs/verification.md:59-78`）。禁止把"安装成功"或"时间相邻"当因果，禁止重跑 CDP 探测 `process.getBuiltinModule('module')._load('electron')`（`docs/verification.md:70,78`）。0.4.1 是热应用到运行两天的宿主，不是重启后加载（`:61`）。

### 精确 desktop 门禁只能本地

唯一被接受的 desktop 证据是"容器内 dsh 与 desktop 是同一份代码"：从 `/opt/DeepSeek Harness/resources/app.asar` 提取 `dsh/` 子树建镜像，再离线安装归档（`docs/verification.md:103-115`，脚本 `.cache/compat/extract-asar-dsh.mjs`、`.cache/compat/verify-rc1.sh`）。app.asar 只存在于本机，GitHub Actions 无法重建，因此 **CI 不得声称覆盖 desktop 渲染**，发版说明必须写明证据来源。

### 验证与证据纪律

- `node scripts/check.mjs`：17 个入口/模块语法与合同、双语键、颜色、icon 安全、manifest。
- `node --test test/*.js`：当前 300 项通过；测试使用真实 SQLite、文件系统与临时 Git，原生模型边界为受控替身（`README.md:80`）——不能当作真实模型端到端证据。
- 静态检查不能替代渲染（`scripts/check.mjs:67` 自己声明）；Docker 实际渲染与截图是另一层证据。
- 结论写 `docs/verification.md`，按"源码/测试事实、隔离运行、Docker 渲染、独立复审、未覆盖"分级（`docs/verification.md:5`）；不要把未验证的视觉或浏览器结论写成已验证。

## 开发命令

```sh
node scripts/check.mjs                 # 静态合同
node --test test/*.js                  # 全量测试
npm run verify                         # check + test
npm pack --dry-run --ignore-scripts    # 核对发行成员（以实际输出为准；仅 requirements/usage/verification 随包）
```

运行时不带第三方依赖；只有修改 `client.src.js` 后重建时才需要 `npm install`（esbuild/G6 在 devDependencies）。安装/升级到本地 profile 只通过 DSH 插件管理执行（`README.md:67`），不要手工改 profile 或 pnpm 配置。

## 测试

`test/*.test.js` 覆盖：`core`（状态机与准入）、`contracts`、`store`（CAS/回执/history）、`storage`（HOME、旧库导入）、`runtime`（派发/停止/冷恢复）、`service`（入口解析与权限）、`git`（工作区与集成核对）、`project-routing`、`client-data`（客户端数据投影）。`test/events.test.js` 覆盖事件类型映射；`src/criteria.js` 的行为由 core/store 测试覆盖；`test/host-fixtures.js` 提供宿主夹具（假 `agents`/`subagents`/`workingDirectory`，含 `drainChildren` 缺失与 spawn 不可用两种形态）。浏览器回归：`test/browser/insight-graph-click.mjs` 使用 `agent-browser` 真实鼠标点击依赖图节点展开/收起；它依赖运行中的 DSH 页面，不进入 `node --test`。真实模型质量、桌面 Electron 窗口与视觉布局仍不在默认测试覆盖内。

## 文档、变更记录与发版职责

- 用户可见行为：更新 `README.md` 的「使用入口」节与 `docs/usage.md`。
- 架构与兼容：`docs/architecture.md`、`docs/compatibility.md`。
- 验证结论：`docs/verification.md`。
- 非小改动先建 `.changes/<change-id>/`（`requirements`、`research`、`proposal`、`design`、`plan`，再补决策/时间线/任务分片/复审），完成后跑 `harness-change-validate`；工具未在 PATH：
  `node "${HARNESS_CORE:-/home/scutech-yyh/WORKSPACE/harness/agent-harness-core}/bin/harness-change-doc.js" --state-root . init <change-id> --description "..."`
- 版本记录：`CHANGELOG.md`（Keep a Changelog）；版本、tag 与发行物规则见 `.rules/release-policy.md`，分支与 PR 规则见 `.rules/merge-policy.md`。

## 安全与数据边界

- 不读取、不写入用户凭据；没有模型凭据时如实报告失败（`docs/verification.md:106,133`），不伪造成功执行。
- 文件预览/下载按当前 DSH 会话的文件权限执行；缺失、权限不足、超限或读取期间变化都要显式失败（`README.md:24`）。
- 不为取证而修改用户 profile、数据库或 desktop 安装；确需隔离验证时用独立 `DSH_HOME` 与容器（`docs/verification.md:119`）。
- 提交与发布不含 `.cache/`、`.worktree/`、`*.tgz`、`.keystone/`；工程数据只写 HOME，工作目录里的旧库与导入源只读。

## 仓库说明

- `main` 只读：一切改动（含文档与策略）走 `<type>/<topic>` 分支 + PR + squash 合并，见 `.rules/merge-policy.md`。
- 本仓库是 GitHub **private** 免费仓库，分支保护 API 返回 403「Upgrade to GitHub Pro or make this repository public」。在转 public 或升级 Pro 之前，PR 规则由维护者执行，**不得**因为服务器没拦就直推 `main`。
- `AGENTS.md`、`.rules/**`、`.gitignore` 由仓库 `.gitignore` 的否定规则覆盖用户的全局 ignore（`.gitignore:15-18`），正常 `git add` 即可，不需要 `-f`。`.changes/**` 是有意入库的证据。
