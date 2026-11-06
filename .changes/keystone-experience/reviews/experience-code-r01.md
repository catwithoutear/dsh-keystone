---
artifact: review-round
status: reviewed
tags: [review, code]
description: "产品与美学优化后的独立代码和简化复核"
---
# experience-code Review Round 1

## Decision

**`READY_WITH_NOTES` — 最终 r02 代码复核可交回。** 初始 r01 的 F1/F2 均已由原作者最小修复并经本次定向复核关闭；其余完整增量的语义审查按未变字节复用。S1 是明确未应用的非阻塞简化建议，Lead 已接受本轮保留。该结论限于本文的源码、相关检查和简化比较，不替代正式 Docker、产品/美学验收或最终安装/交付门槛。

本人没有编写实现，先前 PM 实测与设计意见仅作需求依据。本轮重新读取冻结的真实字节，未把它们当作源码 gate，未修改生产代码、测试、SDK、索引或作者成果。

## Review Packet and Identity

范围是 [Client](<../../../client.js>)、[英文资源](<../../../locale/en.json>)、[中文资源](<../../../locale/zh.json>)、[manifest](<../../../package.json>)、[Client 数据测试](<../../../test/client-data.test.js>) 五个代码目标，以及必要的 Core 前置/新鲜度、模板、Store 状态、公开 settings/slot SDK 邻居。需求与不变量来自 [requirements](<../requirements.md>)、[已确认局部设计](<../design.md>)。主分支 unborn；没有用空 Git diff 免审。

基线是正式 [0.2.0 包](<../../../dist/dsh-keystone-0.2.0.tgz>)，SHA-256 `283482641af5c10251e4b746c886718339a7ffe3f1fd7caa08f90841f57d44b9`、137289B。生产基线使用只读解包，开发测试使用单独核对过 r03 身份的 owned-test 副本，其中原 Client 数据测试 SHA 为 `fa51194586cd43a430cc20cccce07a680420082575f400a6631f108759da6f98`。

| 身份 | 实际范围与结果 |
|---|---|
| 初始 r01 snapshot | [source-review-r01](<materials/source-review-r01.json>)：`sha256:3221989cbe69d17b4399e7393da964ecbc0028b36ad38ad0b39047f028859a32` |
| 初始完整实际差异 | [code-review-delta](<materials/code-review-delta.json>)：Client 21 个 hunk，双 locale 各30新增，manifest 四处文本差异但语义仅 patch，测试两处 hunk；逐一核对 |
| 最终 r02 snapshot | [source-review-r02](<materials/source-review-r02.json>)：`sha256:f794acce1ee1519c35a4510773fc5173887c1a1d6018e5380612b9c939a85a5a` |
| 最终 Client | 191707B，SHA `11c24e0faa1538fa0c487f02dc8b821fffba62e13d638dfb8580e778f871cf93` |
| 最终 Client 数据测试 | 19592B，SHA `71c8382576826668f5513dfa762d93edf9ff500ebd323f7cabc319f2be212dbb` |
| r01→r02 精确代码差异 | [code-review-r02-delta](<materials/code-review-r02-delta.json>)：只改上述两个代码文件，Client 四个局部 hunk；locale/manifest 保持 r01 |
| 当前正式候选 r02 | [candidate-r02](<../../../dist/dsh-keystone-0.2.1-candidate-r02.tgz>)：SHA `ad29924141755d05184ebbf0afc2c77439f4e653fe549d9dcf7c93e4b13c8ac2`，144033B、22成员，已独立核 hash/成员数 |

独立比较的16个保护文件均不变；归档中没有打包的两个开发脚本用旧 r03 snapshot 比较，其余用正式包字节比较。因此复用此前完整 Core/Store/运行生命周期审查有真实身份依据，不重造全仓592项索引。README/usage 的 Root 文档更新与最终重打包另行归属，不计成代码目标的未授权漂移；旧 [candidate-r01](<../../../dist/dsh-keystone-0.2.1-candidate-r01.tgz>) 保持不可变。

## Findings and Re-review

| ID | Severity | Resolution |
|---|---|---|
| F1 | P2 | CLOSED on r02：Compact 仅可折叠无责任、无 attention 的普通待执行摘要 |
| F2 | P2 | CLOSED on r02：当前已选取消 Story 的范围选项保留并标状态 |
| S1 | 非阻塞 | OPEN/ACCEPTED：同次呈现可复用已计算的前置投影；本轮不应用 |

### F1：Compact 的原始状态选择器包含 held/attention 任务

**r01 事实。** [冻结读取回执](<materials/code-review-reads.json>) 中，原 CSS 是 `.ks-density-compact .ks-task-card[data-task-status=planned]>.ks-card-summary{display:none}`。原始 task.status 为 planned 时，不论它是否持有 dispatching/running/unknown/cancelling Attempt、是否 changes_requested/needsReassessment，`task.summary || task.goal || task.outputs` 都会被隐藏。独立 reason 告警仍显示，submitted 摘要也没有被该选择器隐藏；没有把此问题扩大成“责任或验收记录丢失”。

触发是 Compact 下 planned 与 held/attention 的组合。影响是本轮明确要求保留的专属工作摘要无法扫描。Lead 确认该合同包括这些组合，置信度 **10/10**。r01 当时为 NOT_READY，保留该历史事实。

**r02 关闭。** [canCompactTaskSummary](<../../../client.js#L575>) 复用现有 taskLane/taskAttentionReason；[TaskCard](<../../../client.js#L1647>) 仅在 helper 为真时设 `data-compact-summary=true`；[CSS](<../../../client.js#L510>) 只按该属性折叠。没有新增持久状态或重建责任模型。已读完三项有字面期望的组合测试：普通计划任务/其他任务的 held 不误伤，全部四种 held 与 rework 组合保持，submitted/accepted/cancelled、重评、changes_requested、当前失败/中断摘要保持；独立26项定向测试通过，属性/选择器串接另作精确检查。

### F2：取消 Story 可被导航选中，但原范围选项遗漏当前值

**r01 事实。** StoriesView 显示 cancelled 记录，新 View tasks/View stages 和错误补救可将 scope 设为其 ID，原范围选项却过滤所有 cancelled Story。实际筛选范围因此可采用一个控件无法表示的值。cancelled 是 [Store 支持的状态](<../../../src/store.js#L13>)，不能假定历史数据不出现。影响是浏览范围显示不忠实，属于状态/导航一致性问题，不是权限漏洞。置信度 **9/10**，没有为拍图伪造业务状态。

**r02 关闭。** [storyScopeChoices](<../../../client.js#L571>) 保留正常选项和“当前已选”的取消 Story，给取消记录补真实本地化状态；[范围控件](<../../../client.js#L1994>) 实际使用该 helper。没有重写 scope、ID、Story/共享任务归属或编辑状态。新增测试以真实双语消息验证选中值可表示、非选中取消记录仍排除、普通范围保持、输入记录不被修改；本次独立定向检查通过。

## Semantic Coverage

[完整语义与操作比较记录](<materials/code-review-semantic.json>) 列出 r01 的17组单元、十维映射与七个关键块比较；[r02 精确差异](<materials/code-review-r02-delta.json>) 追加两项修复的真实代码/测试，未把读取回执或作者说明代替语义。已实际读取的关键路径如下。

- **前置投影。** [stagePrerequisites](<../../../client.js#L588>) 依 stageKey/scope 解析共享、当前 Story、required 且未 cancelled 的 Story；无实例时递归共享祖先，守卫循环、去重并报告无法关联的键。对照 [Core 解析与断言](<../../../src/engine.js#L205>)，用实际 Core 函数与冻结 Client 函数做96个纯 DTO 组合比较通过；这些内存输入没有写数据库或制造批准。
- **非权威边界。** [knownStageBlockers](<../../../client.js#L609>) 仅判明确未完成/reassessment，终态仅表示没有这类明显阻碍。没有 ready 承诺，没有复制 [freshReport/stageSatisfied](<../../../src/engine.js#L90>) 或 Story 完成裁定；Stage 启动仍走原 Host 校验。未知对象显示真实 ID，不猜姓名或前置完成。
- **导航与草稿。** onNavigate 只 setTab/setScope，任务路线上重置 lane filter；不调用 data.choose/open/mutate，不清 editor/spec、捕获 revision、session/root 或 request key。ActionForm 仍以 editor.id 为 key；跳转不会触发其 contract effect 重开。查看按钮不继承写权限禁用，新的写动作仍受原门槛约束。
- **表单与 ID。** 友好只读 input 可显示名称，但 submit 读取的是原 draft，不把展示文案回写 ID。groupFields 保留每属性恰一次与 unknown fallback，根分组键/字段名和嵌套 path 稳定，required 在正常表单可见。模板仍按原显式 custom flow 处理，策略不暗选；JSON/普通往返、reset/rebase/checkpoint/权限与 CAS 控制保留。
- **呈现与责任。** H1/菜单、list 独立展开、sticky 区与 CSS 只改变呈现；来源仍是同一 Host DTO。非零待验收/确认/attention、held/unknown 原因、pending request、context receipt、import cleanup warning 与错误 code/message/details 保留。普通成功文案缩短，没有把 completion 事实写入。

| 十维 | 结论及实际证据 |
|---|---|
| 行为/正确性 | F1/F2 已关闭；完整五文件增量和必要邻居均核，前置/路线/表单如上 |
| 兼容/迁移 | manifest deep semantic 比较去版本后相等；原444 locale key/value不变；没有数据迁移 |
| 数据完整性/持久化 | 16保护文件不变，显示字符串不替代 payload ID；没有新写入权威 |
| 并发/生命周期/状态 | 原 useWorkbench 与 editor/context/retry/checkpoint 状态 owner 逐字保留；未加 timer/listener/订阅或业务状态机 |
| 安全/信任边界 | 原 canMutate/canDecide、调用会话和 Host 裁定保持；React 转义；没有新模块/依赖或代理批准入口 |
| 性能/规模 | 本地循环守卫/集合去重，无新网络 fan-out；S1 可减少重复查找但未做性能基准，不泛称大工程性能通过 |
| 可观察/运维/回退 | 原 code/message/details/不确定回执/责任提示保留并增可读关联；可回退 Client 资源，业务库/验收事实不改 |
| 文档/测试/用户合同 | 30双语新增与 placeholder，26实际 helper 断言及静态验证；真实表单、焦点、视觉和最终文档由 Root/QA 另验 |
| 能力复用/必要性 | K1–K7及下面的修复比较均具体到操作/完整结果形态；S1 明确可简化，未宣称全代码不可简化 |
| 惯例/命名/维护 | 原单一 Client 模块、t/DICTS、React/useId、ks类名前缀及 slot 所有者延续；没有新框架/私有 SDK |

Cordis 原生基线另核：只 require React，模块/slots/公开 inject/peer/export 无新增；新查看交互无需业务 Tool；业务 UI 仍共用旧 Host 入口。新增 CSS 没有增加任何相对正式基线的新主题 token。此次 live Theme Inspect 超时，未要求重连或访问用户 GUI；使用已有公开 SDK/同 token 基线作边界证据，不把它记作新的 live Theme 通过。

## Minimality and Simplification

以 [局部设计](<../design.md>) 的权限、草稿、ID、未知责任、共享归属等不变量固定后，比较了“无需实现→仓库能力→标准/原生机制→直接局部表达→最小自定义”的可用路线。完整操作证据见 [K1–K7](<materials/code-review-semantic.json>)。

| 关键块 | 实际比较与处置 |
|---|---|
| 前置解析/known blockers | 现有 Host Core 不是可在 plain-JS Client 私有导入的公开能力；直接把 dependsOn 当实体 ID 或只用 some/find 丢失多实例名称/路由/未知键。原生 Array/Map/Set 足够；索引化可等价但为当前范围增加构造/传参，不据此声称算法不可改 |
| 关联/负责人 | choicesFor/objectName 可复用选择语义，但不能单独给错误补救提供类型、状态、Story 与完整目标组合；保留小型共用 entityReference/label，未知退原 ID，不增加会话姓名查询 |
| 分组/字段 | 复用既有 SchemaField/FormFields 和原生 section/fieldset；公开 ConfigForm 的 namespace mutate/set/unset 负责配置，不能取代带 revision/checkpoint 的业务动作 owner。无需新 wizard、注册框架或另一套草稿 |
| 只读路线 | 直接使用现有 tab/scope state；复用 choose 会进入 requirement 选择流程，复用 open 会开写编辑器，两者均不是同语义替代。无需新 router/store |
| 高级/sticky | 原生 details/summary、局部 sticky 可重排同一 submit/reset/switchMode，新的 modal/JSON 状态机无必要 |
| F1 新 helper | 用现有 lane/reason 判视觉折叠，当前纯 DTO 下可进一步合成更少 lane 调用；保留显式 status/attention 谓词表达合同，未将其称作最少调用或不可简化。CSS/attr 不另存业务状态 |
| F2 新 helper | 当前选项 filter/map 与本地化标签可内联等价；保留3行纯 projection，沿已有 Client data-helper 模式集中“当前取消记录可表示”的规则与测试缝隙，无新目录/API/状态 |

**S1（非阻塞、未应用）。** StagesView 已取得 projection 后又经 knownStageBlockers 再解析同一前置。可使 blocker helper 消费已算的 projection.stages，仍保留 unresolved/list 顺序/名称和导航；调用方继续按需提供 req/stage wrapper。两次都是同一纯 DTO 的同步无副作用计算，不存在必须双遍求值的生命周期理由。当前没有实测性能缺陷，Lead 明确本轮不为可选复用再改 freeze；不以此降低代码 gate，也不写 NO_SAFE_SIMPLIFICATION。

## Validation and Evidence

| 验证 | 状态/忠实度 | 证据与限制 |
|---|---|---|
| r01 独立静态与原22 helper | verified（exact：仓库脚本/定向单元边界） | [code-review-verification](<materials/code-review-verification.json>)，两命令 exit0；不是 GUI |
| Core 与 Client 前置组合 | verified（equivalent：实际纯函数、96 DTO） | [code-review-compatibility](<materials/code-review-compatibility.json>)；没有报告新鲜度/真实批准/GUI 断言 |
| 保护处理器逐字比较 | verified（exact 源比较） | 同上：RPC/envelope、useWorkbench、formSeed、ActionForm 非 render、Workbench open/lifecycle/onSubmit 五段 equal |
| 作者原198完整测试 | verified（author evidence，exact 仓库命令，非独立重跑） | [作者完整 manifest](<../../../.cache/keystone-experience-ui/freeze-r01/verification.json>) 与210行 raw，SHA/字节均独立核；198 pass/0 fail，不混称202全跑 |
| r02 独立静态 | verified（exact） | [code-review-r02-verification](<materials/code-review-r02-verification.json>)：13 JS/manifest/locale/SVG 检查 exit0 |
| r02 独立26 helper | verified（exact：定向单元边界） | 同上：26 pass/0 fail，exit0，stderr空；新增四项真实 helper 组合，不是截图替代 |
| r02 身份/回执 | verified（exact 身份；语义另列） | [读取回执](<materials/code-review-r02-reads.json>)、[source-check](<materials/code-review-source-check.json>)：status ok、identity true、gaps[]；工具明示 semantics_verified=false |
| 本轮 code reviewer GUI | not run（单元/源检查不覆盖 GUI） | 正式 Docker task23 与产品/原美学角色另行验证；没有用 r01 正常图冒充 r02 全部场景 |

本次实际命令为当前固定 Node 的 `scripts/check.mjs`、`--test test/client-data.test.js`，以及 digest helper 的固定根 source-read/source-check。所有完整 stdout/stderr/时间与 snapshot 绑定在上述自有 JSON；作者 r02 raw 也按其 manifest 独立核 hash。没有重复原198全套来制造形式上的第三遍，也没有把静态、身份或 helper pass 升格为渲染/真实模型执行成功。

## Residual Notes and Handoff

S1 按已确认范围保留。真实普通表单/高级往返、键盘焦点、明暗与窄屏、并排展开及最后安装包身份仍由 Root/QA 收束；源码结论不提前关闭产品/美学发现。大工程性能、完整无障碍与真实模型/provider 场景不在本次声明内。

交回 task24：五代码目标与 r02 精确修复已审，F1/F2 关闭，十维和具体能力/最小实现比较有记录，source-check 无身份缺口。仅写本报告与 code-review-*.json；没有运行新容器、修改 profile、修源码或留下未收集后台作业。
