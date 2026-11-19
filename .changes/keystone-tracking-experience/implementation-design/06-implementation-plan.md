---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Smallest verifiable implementation steps mapped to subsystems, modules, files, and tests."
---
# Implementation Plan

## Implementation Order

下表是**后续实施顺序提案**，不是本轮创建的执行Task或开工授权。当前只完成资料，root随后冻结并独立深审/简化；完整设计确认与正式计划后置。S3→S1是技术依赖，S2可独立，不新增共享框架Story。

| Step | Subsystem | Module | Source anchors | Behavior | Validation | Rollback |
|---|---|---|---|---|---|---|
| P0 资料冻结与确认 | 设计/协调 | 本八文件与既有上游 | [design](../design.md)、[原深审复核](../reviews/design-deep-r01.md#L73)、[简化复核](../reviews/design-simplification-r01.md#L104) | root记录当前snapshot、独立复审；保留原结论/设计hash；真实用户确认后再准备任务 | V-00资料检查；新独立审阅，不复写旧报告 | 只修本包；方向矛盾回上游决策，不静默换协议 |
| P1 S3同源守卫 | 业务内核 | [engine](../../../src/engine.js)、[contracts](../../../src/contracts.js) | entity/validationPass/currentTaskInput/assertTaskAccepted/动作前半段、validateRunRequest | 在原位置提取纯公共前缀及run schema getter；严格引用预核与有限业务拒绝映射；先保持旧写行为 | V-01/02/04，旧写端同错序/同状态回归 | 回到原调用位置与检查顺序；无DB迁移 |
| P2 S3可信读取/有界传输 | Host与查询 | [service](../../../src/service.js)、[runtime](../../../src/runtime.js)、[tools](../../../src/tools.js)、[HTTP入口](../../../index.js) | handleAdmitted/assertChildWrite/response、records/cancel、QUERY_PARAMETERS/modelText/clipBytes、handleUiAction | 新view/stageId、actorScope、同源纯child-scope、内部runFacts、一次r；service共同选行并计最终HTTP/Agent字符串，index readiness成功路径直接Response该HTTP字符串 | V-03/05/09；旧insight默认/parts及权限回归 | 撤新view及消费；旧入口/原native委派保留 |
| P3 S3原有视图消费 | Client | [client](../../../client.src.js)、[中文](../../../locale/zh.json)、[英文](../../../locale/en.json) | Workbench/useWorkbench/StagesView/TasksView/ReportsView | 共享readiness请求与失效状态；原stage/task准入提示替换；必要对象ref沿统一导航定位 | V-03/05/08；client-data执行真实helper；客户端构建检查 | 关闭新建议区保留原操作表单；不删除事实 |
| P4 S2事件与定位（可独立） | 历史投影/Client | [insight](../../../src/insight.js)、[tools](../../../src/tools.js)、[client](../../../client.src.js)、locale | buildInsight.timeline/modelText、InsightTimeline/onNavigate | 同页唯一description/refs，原字段/seq/分页保留；补事件所需精确对象映射和历史/当前文案 | V-06/07/08；已有events/core/insight tool投影回归 | 撤additive字段/消费，原时间线仍可读；不迁移事件 |
| P5 S1Story阅读 | Client | [client](../../../client.src.js)、locale | ProjectOverview/overviewFacts/artifactRecordContext、既有详情 | 使用S3计数和原因；Story行展开、最近成果、返回焦点/滚动；不等待S2事件功能 | V-01/08，A-H与原型对照，真实页面交互 | 回到原概览布局；读写入口与成果不动 |
| P6 集成/交付验证 | 插件整包 | 客户端生成物及既有验证文档（未来授权范围） | [build-client](../../../scripts/build-client.mjs)、[check](../../../scripts/check.mjs)、[项目规则](../../../AGENTS.md) | 全量回归、独立代码深审/简化、当前安装目标的真实渲染；说明未覆盖 | V-00..09；按证据层报告，不用fixture代表模型 | 发布/安装需另受授权；回滚代码不回滚工程历史 |

共用的Client导航/helper不划给两个worker同时写：实施计划先指定本次共享块唯一写者及接口，再由另一Story消费/扩展同一映射。S3或S2可先落所需导航增量，S1也可复用已有详情独立完成自身路径；不能把S2整体交付偷偷加成S1的结构前置。正式Task、workspace与depends_on由后续批准计划登记，本包不代办。

## Design-to-Code Traceability

| Requirement / source fact / design item | Subsystem | Module | Source anchor | Verification plan / evidence | Step |
|---|---|---|---|---|---|
| A/B/E/G：当前有效n/m与历史、交付分离 | 内核/S1 | engine→client | noActiveAttempt/assertTaskAccepted；ProjectOverview | V-01；原型仅交互参考 | P1/P5 |
| D-01 / SIM-02：未知data公共前缀 | 内核 | engine | review_task/checkpoint_decide/submit/report | V-02；原具名设计复核已读，新代码未运行 | P1 |
| D-02：可信managedCancel | Host | service/runtime/engine | handleAdmitted/records.has/acceptRun | V-03 | P2/P3 |
| D-03：损坏引用不被布尔封装吞错 | 读取内核 | engine/store边界 | entity/currentTaskInput/validStoryCompletion/checkRequirement | V-04 | P1 |
| SIM-01：合同必填派生 | 合同/表单 | contracts/tools/client | getContract/validateRunRequest/ActionForm | V-02/05 | P1/P2/P3 |
| SIM-03：共同字节预算、same page | Host/传输 | service/tools/index | response/modelText/HTTP text包装 | V-05 | P2 |
| SIM-04/F：单历史生产者/精确导航 | 历史/Client | insight/tools/client | eventPayload/Store.events/buildInsight/InsightTimeline | V-06/07 | P4 |
| C/D：不确定执行/真实用户决定；IDEEP-01 | Host/Client | service/runtime/engine/client | assertChildWrite/acceptRun/authorize/capabilities/checkpoint_decide | V-03/08：任一source均受binding限制 | P2/P3/P5 |
| H：键盘/主题/窄屏/reduced-motion | Client | client/locale/build | Workbench焦点恢复、主题变量、build-client | V-08 | P3/P4/P5/P6 |
| 业务只读/规模边界 | Store/读取 | engine/service/tools | Store.transact边界/单r/validationPass | V-05/09 | P2/P6 |

## Validation Matrix

以下全部新行为均为 **planned / not run（尚未实施）**。exact命令只能证明它实际执行的源码/fixture边界，Host替身和VM helper对真实宿主分别属于approximate；不能升级为真实模型、Electron或新安装证明。

| ID | 风险与具体输入 | 可证伪的成功条件 | 最小边界/拟执行命令 |
|---|---|---|---|
| V-00 | 八文档/代码打包合同/旧设计字节 | 文档schema/链接/锚点通过，design hash4491…相同；未来客户端生成物不陈旧 | 本轮运行harness-change-validate及链接检查；未来 `node scripts/check.mjs`、`node scripts/build-client.mjs --check` |
| V-01 | 0任务、取消分母、submitted、accepted、旧输入/criterion revision、superseded成果、unknown/null child、blocking/advisory Issue、已验收未集成 | 仅noActiveAttempt+assertTaskAccepted成功计入；历史状态不改、无任务不显示百分比；Workflow/Team完成不算accepted | 扩展真实SQLite `test/core.test.js`，Client消费用真实result；`node --test test/core.test.js test/client-data.test.js` |
| V-02 | 同一r/actor的候选与真实写；submitted+blocking Issue；accepted/changes_requested；checkpoint三决定；缺report/旧report/漏验证；缺form集合；IDEEP-02的active/waiting_confirmation且当前报告/证据完整、已有匹配pending/deferred checkpoint | 公共前缀第一code/details/branch key一致；缺输入立即停止，合法changes_requested/deferred不受批准分支阻塞；waiting_confirmation不误报active-only阻塞，真实advance_stage返回原checkpoint ID且checkpoint数量不增；readiness前后checkpoint/事件/聚合不变，旧写错误顺序/状态不变 | 扩展core/contracts对照；`node --test test/core.test.js test/contracts.test.js`；不克隆聚合跑假dry-run，真实写用独立SQLite fixture；query零写与真实advance复用分开断言 |
| V-03 | leader/child/user；移交后的新leader同revision下record有/无/unknown；旧parent非leader；真实commandId；scope跨工程；0.7.6 Team pending；IDEEP-01的bound child+真实user command checkpoint/整体动作、stale binding、异task/submit attempt，以及当前bound child Agent自身允许动作正例 | 同一r/可信上下文/完整合法提交data下，与真实Service入口的权限结果及code/原拒绝顺序一致：真实user也不绕过CHILD_WRITES，stale/异目标按原门禁拒绝，自身允许动作须同时满足engine权限才通过；未知data仅检查共享已知前缀并保留needs_input；unknown运行事实不当确定拒绝，读不cancel/reconcile/spawn/CAS Team，同revision通知失效，原parent非leader仍拒绝 | 扩展service/runtime真实Engine+既有Host fixtures；`node --test test/service.test.js test/runtime.test.js test/delegation-core.test.js`；source的USER_ONLY早期门禁、binding及engine权限顺序均纳入对照 |
| V-04 | 真实SQLite行注入task.stageId、依赖task/Story、artifact.attemptId、report/checkpoint等必需失链；与旧input/criterion和合法无report作对照；无关历史引用 | 必需损坏原NOT_FOUND/结构失败不被boolean转blocked；正常过期仍原业务阻塞；窄scope不因无关可选历史失链失败，原写端兼容 | 扩展core/store，明确故障行已被读取；`node --test test/core.test.js test/store.test.js` |
| V-05 | view/stageId/互斥scope/伪造actor/data；同schemaVersion的旧insight；N-01的引号、反斜线、中文/emoji、长外层字段及临界页；单行超限、revision跨页、合同新增必填 | 无越权新参数，新view先分流；真实入口的Response.text()逐字等于service计量的serializer最终字符串，UTF-8 bytes≤128KiB；一次JSON.parse得到外层对象，再解析value.result.text得到service信封，无第三层顶层string；status/Content-Type/no-store不变，错误及其他请求仍旧helper；Agent最终文本也≤128KiB且同行/同nextOffset，保留code/ID/动作，整行减页、无法容纳显式失败；requiredFields自动派生 | 沿[现有真实入口/route fixture](../../../test/host-actions.test.js#L16)取actual Response，逐字/两层解码/字节/页边界对照，另测Tool render与Service；扩展contracts/service/client-data；`node --test test/contracts.test.js test/service.test.js test/host-actions.test.js test/client-data.test.js` |
| V-06 | 事件后改名/取消/证据过期、legacy0、未知type、缺title、长summary、同页不同对象；0.7.6 delegation_linked/settled | UI/Tool历史说明来自同一payload标量；当前名另标，未知不丢行；不暴露before/after；原seq/分页/字段保留；有界裁剪明确标记而非改历史 | 扩展events/core/service/client-data；`node --test test/events.test.js test/core.test.js test/service.test.js test/client-data.test.js` |
| V-07 | 各类ref真实ID、同名对象、多criterion同文本、目标失链/权限或文件读取失败、跨页ref | 精确打开目标而非仅切Story过滤；既有detail query不伪造；失链保留原type/id；event详情始终可回查 | 客户端真实helper+浏览器点击实际对象；通过表内导航映射逐类记录输入/结果 |
| V-08 | A-H、亮暗1440/820/390、键盘展开/详情/返回、目标删除、慢请求切scope、旧Host与读取失败、reduced-motion | 焦点/滚动恢复、迟回不覆盖、旧数据明确旧、入口不中断；S1不复制计数/准入；不用动画才能导航 | 真实现有DSH URL渲染与交互，Client改动后重建再刷新；VM helper不替代此门禁；截图/日志按实际版本登记 |
| V-09 | 接近16MiB聚合、深/菱形依赖、100行页、1行巨量refs、cleanup并发及无并发对照 | 完整依赖计数、不丢阻塞/动作；记录时间/内存而不预设O(limit)；初始化后无并发/cleanup关闭时聚合JSON及revision/requests/history/events完全不变；维护事件来源另列 | 请求内索引/memo的真实SQLite/Service场景；spy禁止execute/replay/acceptRun/transact/Git/native入口但不替代最终业务表比较 |

现有测试名称/fixture只用于选最小边界，不表示这些新case已存在。实施者先新增能触发真实状态/故障的用例，再运行相应命令；只有源码已改且fixture目标条件被观察到，才把planned改为verified。全量、静态、打包、真实渲染各是不同证据层，不用通过一层替代另一层。

## Coding Guardrails

每次后续切片先声明当前文件、设计条目、排除模块、验证/回退。公共schema必须同contracts/Tool/Client一次交付；旧API和模板不改；历史事件不回填。并行改Client共享块需单写者和消息交接，不以advisory写范围当锁。

读取不调用execute/replay/acceptRun/transact；写端不调用readiness来绕过实际guard。不能为了展示全阻塞改短路顺序，不能为了测试造平行业务实现。正式执行Task/依赖/工作区、用户确认、安装、提交与发布均不由本包代为执行。若发现上游选择与当前源码实质矛盾，先回报root并回设计，不静默改新API或权限协议。
