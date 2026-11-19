---
artifact: research
status: draft
tags: [research]
description: "官方 Timeline 与 Keystone 当前实现的源码依据及证据限制"
---
# Research

## Sources

Keystone 基线：`b49c9ab6a5c7ef884d2e3497da6ab10430082997`，创建本地工作分支前 HEAD 与本地 origin/main 相同，工作区干净。未执行远端 fetch，不宣称本地跟踪引用是远端实时状态。

官方插件：运行时 Config Inspect 确认 `include:timeline-experimental` 的 packageDir 为 `/opt/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-timeline`；包版本 `0.2.2-rc.3`。以下 Timeline 路径均相对该目录，来源为 2026-11-18 本会话直接读取的安装源码。

| 主题 | 源码入口 | 源码事实 |
|---|---|---|
| 多入口一致 | src/client/index.ts:99-273；src/client/store.ts:25-101 | Dock、侧栏、工具回执共用会话视图状态；业务投影与观看状态分离 |
| 紧凑任务树 | src/client/TaskTree.tsx:110-172 | 行内标题、状态、note、进度，展开层级；详情单独阅读 |
| 视觉层级 | src/client/timeline.css:44-164,340 | 主题令牌、浅混色、连接线、等宽数字、阻塞斜纹、reduced-motion |
| 权重进度 | src/tasks.ts:259-355 | 叶子完成量、兄弟权重与父组派生；不是工程验收 |
| 固定回执 | src/tools.ts:23-32；src/client/TaskCard.tsx:31-204 | presentationMeta 携带当次 receipt，历史卡片不依赖当前任务状态 |
| 分层报告 | src/reports.ts:39-63；src/summary.ts:32-178；src/client/Schedule.tsx:43-137,327-399 | 上层引用下层报告；独立无工具模型调用；同轴多列、聚焦与密度变化 |
| 讨论与控制 | src/client/actions.ts:146-204；src/controls.ts:99-134 | 保存讨论与通知结果区分；暂停请求与观察到的计划变化区分 |
| 执行闭环 | src/guidance.ts:17-25,69-141；src/delegation.ts:62-99 | 有限计划摘要、收口 pull 与主会话负责计划；不是任意子会话自由写同一棵树 |

Keystone 当前源码入口：

- `client.src.js:3274-3365`：ProjectOverview，焦点、计数、阶段与当前工作分区。
- `client.src.js:2771-2897`：任务卡、任务详情和看板/列表；详情当前使用 modal。
- `client.src.js:3784-3823`：InsightTimeline，以 event.type、时间和技术元数据展开显示。
- `src/insight.js:12-97`：只读图、覆盖、状态和分页事件投影；事件目前仅提供类型、对象标识、原因等字段。
- `src/events.js:4-59`：命令到领域事件映射；事件 payload 存 before/after，不能借此回退到 history 作为事件真源。
- `src/engine.js:158-244`：当前版本检查、成果与任务验收、Story 有效性及集成检查。
- `client.src.js:2140-2168`：按 revision wait 刷新事实；超时不代表完成。
- `client.src.js:4280-4311`：当前插件公开 Slot 使用，与官方新 Slot 组合不同，不能推断可以直接复制其私有组件 import。

## Findings

1. 优先改善现有事实的阅读与定位，保留 HOME 工程身份，不复制 Timeline 的会话存储。
2. 总览复用当前阶段、任务、成果与覆盖事实；统一下一步必须由内核准入语义支撑，不能继续叠客户端猜测。
3. 历史说明用事件当时内容，当前有效性明确另标；事件缺字段时宁可回退标识，不虚构标题和因果。
4. 固定回执、讨论与简报有独立边界和成本，作为后续路线，首批不预建 schema 或新运行时依赖。
5. 既有 UI 焕新文档与工程是前序参考：本地旧 README 的阶段摘要不等于当前工程状态。此次运行时 overview 显示该工程已 delivered，故新工程不修改旧记录。

## Verification Limits

独立浏览器访问 `http://127.0.0.1:41879/` 返回 unauthorized；已关闭该分析浏览器。没有更改认证、profile、安装包或 Desktop；此结果不证明渲染失败。上一轮视觉结论仅有源码依据，尚无本轮截图、原型或用户可用性实测。既有 rc.1 容器证据不能替代当前 rc.3 渲染证据。

## Story Overview Prototype Brief

- Question：同一紧凑 Story 阅读单元能否在空态、正常推进、阻塞/未知、重评/过期及待确认状态下，清楚区分“现在怎样、最近结果、为什么卡住、能看什么证据”，并保留展开/返回的上下文？
- Why source reading is insufficient：字段和颜色规则不足以证明版面可读、窄屏不溢出或键盘/详情返回行为正确，需真实浏览器观察。
- Location：本变更的 evidence/story-overview/，单文件离线交互 HTML 与验证证据；不启动替代 DSH 服务，不接入真实业务写入。初版 prototype/ 及后来的 evidence/ 均触发通用校验器布局警告；现沿用本仓库既有 UI 证据归档位置并保留已授权附件，不放宽 schema，未声称严格布局通过。
- Scope：本轮只制作一版原型，模拟代表性状态、主题切换、过滤、阶段展开和证据详情；不实现 S3 准入 API、不模拟真实用户批准或真实执行停止。
- Success signal：每个状态有可读标签与原因、历史和当前有效性不混淆；可展开任务/成果并返回；亮暗/窄屏不横向溢出；按钮与键盘均可用。
- Discard/absorb：保留作设计证据，生产实现须重新按仓库客户端结构落地，禁止直接把模拟数据或独立页面代码移入产品。

## S3 Source Convergence — 2026-11-19

本轮仍在 feat/tracking-experience，HEAD 为 b49c9ab6a5c7ef884d2e3497da6ab10430082997，未切换 cwd/worktree、未安装依赖或修改 profile。当前项目无 CodeGraph 索引，沿用直接读取源码，不初始化索引。Memory Documents 中的历史阶段证据规则只作为导航；以下事实均以本次源码为依据。

| 查证链路 | 源码依据与结论 |
|---|---|
| UI/Agent 的真实身份 | [index](../../index.js#L17) 的 HTTP action route 传 source='agent'；[service.command](../../src/service.js#L510) 才传 source='user'/invocation.commandId；[handleAdmitted](../../src/service.js#L339) 不从 JSON 读取 actor。 |
| capability 与授权不同 | [capabilities](../../src/service.js#L210) 明确 canDecide 为 UI user affordance；[authorize](../../src/engine.js#L538) 校验 user+commandId。新投影必须分开业务条件、actorAllowed 与用户命令入口。 |
| 纯读取规则复用 | [currentTaskInput](../../src/engine.js#L74)、[assertTaskAccepted / validStoryCompletion](../../src/engine.js#L210)、[assertStagePrerequisites / assertTaskReady](../../src/engine.js#L269)、[assertStageExit](../../src/engine.js#L1111)。只修改 validationPass 的请求内 Set/Map，不写聚合；不把 touchContent/touchEvidence 等写方法引入读取。 |
| 动作前置与参数边界 | [start/reopen](../../src/engine.js#L870)、[submit/review](../../src/engine.js#L1002)、[report](../../src/engine.js#L1094)、[complete/deliver](../../src/engine.js#L1393) 的校验与赋值交织，需在未来实施时提取同序纯守卫。没有真实提交参数时不能宣称提交/评审已满足。 |
| Host 未决检查 | [runtime](../../src/runtime.js#L87) 核对真实 Git 与目录，[reserve](../../src/engine.js#L1255) 在事务扫描全库写目录；[service.mutate](../../src/service.js#L278) 调用真实交付/集成核对，失败可能显式写 _stale_integration。读取绝不能借此做预检。 |
| 查询范围与一致性 | [entryFor](../../src/service.js#L170)、[child query gate](../../src/service.js#L387) 必须保留；旧 [response](../../src/service.js#L184) 会二次读取 current capability。新投影应自己绑定 r.revision/audience，不用二读 capability 覆盖快照。 |
| 读取副作用的精确边界 | [initialize](../../src/service.js#L74) 启动 archive maintenance；[prepareProject](../../src/storage.js#L283) 创建/检查目录。它们不是新业务投影的写入；无并发、cleanup 关闭、已初始化服务下检查业务表不变。不能宣传 Host 请求零文件系统写。 |
| 旧 insight 与输出 | [engine.query](../../src/engine.js#L433) 先构建全部节再过滤，且无 actor；[modelText](../../src/tools.js#L93) 按 schemaVersion=1+requirementId 识别 insight。新 view 必须专用 discriminator/分支，不能误用现有裁剪。 |
| 数据/版本边界 | [SqliteStore.transact](../../src/store.js#L418) 执行 BEGIN IMMEDIATE、CAS、回执和事件；replay probe 只查回执，不等于准入。新读取不进入 transact。 |
| S2 事件历史 | [eventPayload](../../src/events.js#L51) 保存当时 before/after；[insight timeline](../../src/insight.js#L91) 只输出部分字段。可受控提取当时标题/动作，不应把当前改名补进过去或把完整快照传给 Agent。 |
| 结构依赖影响 | [add_dependency](../../src/engine.js#L735) 会 bump Story version，再由 invalidateStages 标记需重评。本轮只设计依赖并登记 contract_with，不触发结构变更。 |

选型、拟新增契约、覆盖动作、错误与权限矩阵、分页、回退和验证意图详见[design](design.md)与[DR-001](decisions/DR-001-readiness-read-seam.md)。技术依赖 S3→S1，S2 可独立；正式 Task 与结构依赖后置。

## Executed Baseline Checks

命令：`node --test --test-name-pattern='read-only insight|unknown and cancelling|trusted user recovery|insight parts|a real user can recover|restart reconciliation|insight tool projection' test/core.test.js test/service.test.js`。

结果：exit 0，8 项通过、0 失败（2026-11-19 本轮）。使用既有源码/测试、临时 SQLite/宿主夹具；SQLite ExperimentalWarning 为 Node 既有提示，非失败。验证范围为旧 insight 只读与有界分节、unknown/cancelling 的责任、真实用户/leader 权限与显式冷核对；对既有基线为 exact，对尚未实现的 readiness 没有行为证明。未新增或修改测试，未跑全量或重建客户端，因为本轮只改设计。

## Remaining Evidence Gaps

当前仅 lead，工具集中没有创建独立子代理的能力。未执行独立设计深审及独立简化审阅；主代理按多维基线的合同核对不替代独立性。按仓库 .rules/development.md 的独立复审要求，设计不冻结、不宣称实施就绪。

S3 尚未实现，readiness 对照写守卫/同 actor 跨端/业务只读/大聚合/新 UI 的验证均未执行。本轮模板 design 合同只核查每个 planned Story 接口、归属与依赖是否明确，不把该条通过等同新功能验收。完整设计检查点和实施设计包仍需后续处理。
