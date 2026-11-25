---
artifact: task-slice
status: draft
tags: [implementation]
description: "S3 P3原视图消费可信准入与双语状态及精确补救导航"
---
# S3 P3：原视图消费可信准入

> 当前执行以Keystone Task-c2aebe10-b88e-431d-90a0-0dd322b81137/v3（r398，r403实际派发修复）为准：三项问题仍待修，六文件范围比原v1增补现有[React工作台测试](../../../test/client-workbench.test.js)。本页下文保留原v1背景；用户已明确以Keystone任务、问题、成果、验证和验收推进，changes只最低维护，不等待本文、评审包或索引才开始修复。代码未验收，独立深审/简化/复验和提交、安装、发布授权边界保持。

## Objective

让原阶段/任务/汇报视图读P2同源结果，解释下一步、权限和需要补充的输入，复用原表单与真实用户命令。失败或旧数据明确呈现，不在Client重写业务准入。整个S3最后仍需独立审阅及真实渲染，不能用本片helper检查替代。

## Scope

- Source design: [查询与观察身份/分页契约](../design.md#L91)、[Client责任与接口](../implementation-design/03-class-design.md)、[流程](../implementation-design/04-runtime-flow.md)、[错误模型](../implementation-design/05-error-model.md)、[P3/V03/05/08](../implementation-design/06-implementation-plan.md)、[约束](../implementation-design/07-constraints.md)。真实设计批准r60，P1已r129验收；设计方向不重开。
- Goal: 可取消且拒绝迟回的共享readiness读取、原视图提示与按钮消费、reasonKey中英资源、已有对象/表单精确补救定位，保持用户操作与旧表单可达。
- Non-goals: 不新增Host view/输入字段、状态机、DB或业务策略，不猜历史/默认成功，不把capabilities当readiness事实，不重做视觉体系/添加组件库。不做S1总览改版或S2事件生产，公共定位接缝由本片首次唯一写者落地，P4后续复用/扩展。
- Scope: 只消费P2最终已验收契约和既有公开Client接缝；未知原因保留code/精确ID与详情，不按message分支。技术取数/复用选择须在当前契约内，不为方便扩大API。
- Subsystem: Web Client读取、状态反馈、既有动作和定位。
- Module: [client.src.js](../../../client.src.js)的useWorkbench/Workbench、阶段/任务/汇报、原ActionForm/rpc及纯helper；[中英资源](../../../locale/zh.json)、[英文](../../../locale/en.json)、[数据测试](../../../test/client-data.test.js)、[构建器](../../../scripts/build-client.mjs)。
- Changed surfaces: 本Task精确5文件为client.src.js、原构建器生成的client.js、locale/en.json、locale/zh.json、test/client-data.test.js；client.js不手改。浏览器回归/其他测试文件若实际必要先交lead裁定，不在当前写scope内。其他Host/配置/依赖/包/文档由lead另组织，不自动安装profile/提交/推送/发布。
- Prerequisites: P2 Task1d3c4a72正式提交与实际终止、累计S3 Host独立深审+简化及lead验收，最终DTO/候选/seed/refs/reasonKey/authority/预算与原始场景交接明确。恢复正式P3 Task/当前criteria/已有binding后，单目录唯一Client writer可开工。Timeline tree-31d1ab37436f023f/s3-client；当前Taskv1已r311创建、r316实际running，绑定与原生事实见末尾执行登记，启动不代表提交或验收。
- Execution-map row: 继续同目录串行原生写责任，Keystone/Team为实际归属。变更index查询relations=[]；不制造worktree/stack或S2整体先于S1的结构依赖。

## 源码梳理事实

本节是lead在Client尚未修改时按architecture-scout核对的现状，后续写者仍须按最终源恢复；不是P3实现证据。

- [useWorkbench](../../../client.src.js#L1923)已有session/epoch/projectRoot stamp、独立请求序号、AbortController及select切换保护；refresh会增watchKey，focus/visibility会refresh。wait循环只在保存revision改变时接受新requirement，超时不代表运行事实相同；[现有观察循环](../../../client.src.js#L2137)不能单独证明同revision权限永不过期。
- [StagesView](../../../client.src.js#L2700)当前用knownStageBlockers控制start按钮；[TaskCard/Details](../../../client.src.js#L2771)使用stageReady/taskAttentionReason和本地状态推主动作。这些准入/下一步提示要消费Host；生命周期展示、已发生记录和结构性链接仍可复用，不把所有事实展示误删。
- [rpc](../../../client.src.js#L1603)把checkpoint_decide等送原remote.commands.execute真实用户命令；其他请求先HTTP再旧fallback。新的actorAllowed=false不等于userCommandAvailable=false，不能把真实用户按钮误禁，也不能让Agent绕commandId。
- [Workbench](../../../client.src.js#L4079)原onNavigate只有name/nextScope，Task对scope切换会清选择；精确refs须携带目标并在新scope已就绪后选中/展开/聚焦。现有report/checkpoint绑定及显式rebase规则保留。TaskCard旧2797行把Button写成字符串的可达性问题位于将被替换的指导块，应随该块正确复用真实Button组件，不另扩无关修复。
- [client-data](../../../test/client-data.test.js#L8)执行真实源码helper，并有真实Engine数据；它不挂载React/DI/GUI。新测试可复用其结构，不能以正则出现或平行模型替代运行实际helper；异步生命周期和键盘/焦点最终仍要实际挂载/渲染证明。
- 已加载ui-ux-pro-max，Python3.12.3本地查询：react/async effect cleanup首项为Effects/Clean up effects，ux/loading error retry status首项为All/Error Messages（aria-live或role=alert）。采用现有cleanup/依赖和清晰可访问反馈；React19 Actions条目不适用本次目标，不据数据表假定当前React版本或引入新特性。沿已审Calm Energy与宿主主题令牌，不新建平行design-system。

## Steps

- [ ] 恢复P2最终原文/真实schema及caller，按已批准契约列消费者与当前字段映射；先核实际Service/Slot/主题事实，仅查实际依赖，不访问无关Config或重试已拒绝探测。
- [ ] 在既有请求所有权模式内实现useReadiness/必要纯helper：scope/session/req切换取消、序号与身份拒绝迟回，idle/loading/ready/stale/unavailable/error明确。同revision的新观察仍刷新，不能只按revision跨请求缓存actor权限或把旧capabilities合并进结果。
- [ ] 按实际Scope契约取行和整页：顶层仅requirement/Story摘要/共享stage，不能假定含全部task。all/Story/shared/阶段/精确Task原入口均保留；按所需目标有界请求/分页，不静默丢可见行或将未到行当eligible。不同revision页丢弃重载，身份变化拒绝旧页，重复ID/异常nextOffset明确失败，旧数据标为旧。
- [ ] 用action.business、actorAllowed、userCommandAvailable、requiredFields、hostChecks和seed呈现动作及首原因；缺输入打开原表单而非造成功选择。eligible不是CAS承诺，真实写仍带读取revision且实际guard重查；unknown结果只沿原requestId重试，不自动重发写或推进。
- [ ] 替换原stage/task下一步/准入推断；原依赖关系可供事实导航，不能继续作为另一套准入真相。checkpoint保留精确reportId/reportVersion绑定、真实用户通道及不可自动重定向旧报告的rebase；旧Host或readiness失败清楚提示，原主要入口仍可用且不凭空放行。
- [ ] 新增稳定reasonKey中英资源，并与内联MESSAGES/client.js同批一致；显示具体对象及可理解补救。unknown key/code给通用安全说明和原诊断，不用错误英文替代主文案或比较message。
- [ ] 最小共享resolveObjectLocation/onNavigate增量由此唯一写者拥有，P4消费同映射；所需reason refs按精确ID选中/展开/滚动/聚焦既有对象或表单。只有artifact/attempt/report现有精确detail query；其他对象进已有视图或requirement fallback，不新造API。目标失链/被删明确通知，保留读上下文和返回焦点。
- [ ] 保持亮暗主题、键盘与reduced-motion；disabled原因不只藏在无法聚焦控件的title。运行对应数据/相关回归、静态、原客户端构建和--check；提交自身inline产物/current checks/同attempt submit后正常返回，由lead实际settle后冻结/独立深简。

## Validation

- [ ] V03/05：以P2真实输出验证Client只读消费，数据与authority分离、真实用户按钮和Agent不可代办、same revision运行事实变化刷新、不读后覆盖新身份。实际rpc/command payload不加自报actor/commandId。
- [ ] V05/08：慢旧请求在session/req/scope切换后迟回不覆盖；不同revision页重置，合法缩页按实际nextOffset，0行/重复页/无进展不死循环；all范围按契约完整取需行，缺行不当无阻塞；旧Host/schema版本未知/读取失败/数据过期都有可操作反馈。
- [ ] V08：mutate needs_input走现有表单/合同，run按已知精确seed，cancel保留请求停止语义，checkpoint原review绑定不被默认更新；unknown/取消/重评/提交/验收/集成/交付不混淆。用真实生产helper+真实Engine/Service结果，不自建平行业务实现。
- [ ] V07/08交界：补救refs至少覆盖P2实际返回类型及必要表单；跨Story/共享stage、当前目标被删除、详情关闭和重复导航，精确定位/焦点返回/现有all筛选均检查。P4历史ref全类型另测，不用本片冒充S2完成。
- [ ] 适用client-data/核心权限回归、node scripts/check.mjs、npm run build:client、node scripts/build-client.mjs --check及diff通过；生成物与两locale/内联键一致，不加运行时依赖/颜色字面量/私有UI包。
- [ ] 实际亮暗1440/820/390、键盘tab/enter/space/escape、可读原因/失效提示和reduced-motion需要候选真实渲染层另证；当前工具层/VM不代表这些通过。当前核到的DSH CLI/agent为0.2.2-rc.3，最终仍核当时精确版本，旧rc1镜像只作历史。安装profile门禁保持，具体候选产物和验证方案齐全后再按已有授权边界处理。

## Review

- Review packet: 完整P3累计Client delta/生成物/消息键、P2字段消费对照、所有helper/caller/失效路径与导航映射、原始测试/构建和分级未覆盖。lead实际终止后采新source snapshot/inventory，再派独立深度+只读简化；不得拿P1/P2或仅模型自查替代。
- 本轮具体风险义务（分派前材料，不是已审覆盖）：HTTP失败转真实command时audience/后续写通道是否一致；原global canMutate/ActionForm permission是否误封真实用户或放宽非投影入口；原观察revision、pending原key/通道在显式rebase/未知重试中是否保持；跨页只facts和目标新action观察/迟回失效；原scope effect是否抹精确目标、目标丢失/返回焦点路径；各旧caller未被新导航签名破坏。生成物核原builder精确再现、marker与源/消息键/入口对应，不把压缩vendor的机械回执当逐字语义实读；真实挂载/交互仍单独取证。
- 作者后续checkpoint报告五文件已落地且聚焦回归中，尚非完整提交或验收。初轮新增测试失败据作者归因为VM对象未过JSON边界及command替身返回形状错误，已自行修正；父此时未独立核因果，需保留原失败与修正为何不放宽被测生产合同的证据，不能把fixtures修正直接称产品缺陷修复。父r316官方trace68–71恢复四current criterionId并按Task原A1/A2/A3/Q1顺序消息，明确trace行序为A1/Q1/A2/A3，不按位置猜身份。
- Review owner: 独立代码深审与简化，两者不互读初始结论；lead核必要性、source/原生及实际证据后验收本片，整体Story还需Validation/真实渲染等合同。

## Rollback

- 回退本片消费/导航增量/消息键并用原构建器重建，保留旧操作入口；P2Host不因UI回退而迁移/删除事实。无DB或profile回滚，写入未知结果仍按原幂等记录处理。

## Open Decisions

- 无新架构/公共协议选择。P2最终交接与all范围取数/刷新/分页的具体复用路径尚需按最终字段核实；在既有契约内收敛后由lead确认技术ready，不能默加query参数或隐藏原有范围。若必须改变已审方向，先回设计/用户确认。

## P2正式交接与取数收敛

P2代码Task1d3c4a72/v5已r309 accepted；两独立完整深审/简化分别r305/r306接受交付，两具体缺陷r307/r308解决，r310决策允许共享Client顺序交接。完整来源/原生和补交边界见[r03闭环](../reviews/implementation-p2-r03.md)，不再把作者大artifact投影成功当全文实读。此处只作已批准契约内技术落点，不改已审八设计/公共协议。

lead已直接读取最终[目标选择](../../../src/engine.js#L560)、[完整DTO/候选](../../../src/engine.js#L858)、[合法query字段](../../../src/contracts.js#L280)、原[rpc](../../../client.src.js#L1603)、[工作台所有者](../../../client.src.js#L3947)、原真实[command入口](../../../src/service.js#L578)及[生产helper测试](../../../test/client-data.test.js#L8)。字段/路线按以下边界落地：

- query仅view/requirementId与可选真实storyId/stageId/taskId/offset/limit，stage/task互斥；没有shared哨兵或scope字段。根返回requirement+Story摘要+共享stage；Story返回自身+所属stage/task；stage返回自身+所属task；task返回自己。UI原all为`*`，共享范围沿既有值归一，不能把UI值直接当Host storyId。
- all事实取根页、各真实Story页及各共享stage页；Story范围取其Story页，若全局控件需根摘要另取；共享范围取根及共享stage页。页请求串行/有界，不逐可见Card无界风暴；limit≤100，始终按实际nextOffset推进，完整性/重复/无进展/身份或revision变化明确失败并重载。不同scope有意重复的摘要按单一既定owner选源，不能当同页重复错误或按最后到达覆盖。
- **跨页只拼同revision/相同范围的业务facts**；每响应保留generatedAt/audience/范围/generation，不拼成一次权限观察。新页/新请求/通知后旧action标stale禁用，不以同revision缓存actorAllowed。进入具体对象时用对应合法scope、offset0/limit1读取其首行（类型排序保证requirement/Story/stage首行，task一行），获取该目标新完整action观察；列表保留查看/重新检查入口，不能把旧action直接当授权或自动执行。刷新/focus/visibility/成功写与已知运行通知均使相关观察失效，即使revision相同。无通知时明确观察时点，执行仍受原守卫，不声称实时租约。
- 结果校验view/schemaVersion/requirementId/requirementRevision/audience session及本次目标，不用旧capabilities覆盖Host结论。item的facts/动作business、actorAllowed、userCommandAvailable、firstOnly、businessReason/authorityReason、requiredFields/hostChecks/seed分开消费；Host给空actions/读失败/未返回目标都不本地补eligible。Story有效n/m用facts，all/共享计数仅在相应任务facts完整时聚合非取消集合，不用原status accepted冒有效计数。
- 原mutate/run CAS携带**此观察revision**，不在闭包里替换新req.revision；需输入走原ActionForm，未知decision/checks/report绑定不默认成功。观察与req不匹配先标旧/刷新，不静默更新已有草稿或checkpoint reportId/reportVersion；未知写仍原key追查。
- rpc已有HTTP(agent)与`remote.commands.execute`真实命令(user)两条旧接缝。原USER_ACTIONS保持真实命令；当Host明确userCommandAvailable且用户点击需该通道的动作（含cancel），可在Client调用层明确选原真实command通道，不新增Host字段或自报actor/commandId。query若走command fallback，保留其audience.kind并以相同可信通道办理后续意图；不得把user观察的actorAllowed当HTTP agent权限。global busy/pending/editor约束保留，旧canMutate不得再覆盖投影动作的独立业务/权限/真实用户入口；非投影旧功能仍原合同。
- 新导航在原onNavigate可选ref增量与单一resolveObjectLocation内，按实际reason.refs覆盖本片必需类型，保留旧2参数caller。P4历史15类完整映射另做，不能猜新detail query或广泛重构S1/S2。

Gate decision: READY_WITH_NOTES — Host最终契约/代码/独立复核/两缺陷和原实际终态已闭环，以上字段、all/Story/共享事实取数与权限观察路线在原协议内已收敛；已创建P3 Task并managed派唯一5文件Client写者。完整新语义/调用与失败路径仍由写者恢复，若必须新SDK/Host协议/额外写scope先报lead，不自动扩边界。长目录Inspect此前自动审批拒绝不重试；仅复用已有公开接缝/可读当前源码与已有SDK材料，不因目录不可得编造方法。UI渲染/独立Client复审、Story与交付仍未完成。

## 执行登记

r311创建Task-c2aebe10-b88e-431d-90a0-0dd322b81137/v1，依赖已accepted的P2 Taskv5；r316唯一managed dispatch已实际running。attempt-d3fcff46-9f73-4bb0-9d5b-99e1f0fd8556/ordinal1，executionMode=workflow，Workflow6c60201d-48ac-4179-95c9-af990dcfe373，child90bf5d04-c314-438c-b73f-7489f7213d4e，Team47rev2 owneragent24/in_progress。父正式attempt核actualCwd/feat/HEAD109b/commonDir与input Requirement/Shared/Story/Task1、P2依赖version5及14b4f707/fd67f80c两产物均准确；无coordinationError字段出现，不推断空值或完成。

自动Team仅get确认归属，不改活跃管理正文/owner/scopes；五文件写scope以此文和正式Task为准，父实际get后预先消息完整Workflow来源，避免子会话投影截断误记。父只维护CWI/Timeline、不并行产品写/build/formatter；P4/S1尚无新writer。本次启动不等于提交/验收/实际模型或候选feature已加载；运行安装态仍旧baseline，候选Client/Host真实渲染需后续验证。

首checkpoint（作者报告，非父独立源码复核）：已实读原Client4315行/client-data814行、Task/批准设计及P2实际DTO/command消费者，恢复四criterion；确认HTTP fallback/audience、旧canMutate封真实用户入口、scope effect清精确选择及跨页权限风险。按原hook所有权，列表只facts、具体对象首行新观察、原表单/run保观察revision与原pending key/通道，真实Engine/Service/SQLite驱动生产helper及fetch/signal/route故障为验证落点，无平行React/浏览器框架。

引用材料异常由父独立只读核实：workflow-control的skill-relative rules/loop-contract.md及本项目.rules对应入口均缺文件；Skill SHA4fbcb67c9bdc0ce034900c4cc0cc4484f5abcb3e10f729cd02eb6ba75da093e1/mtime2026-11-03T08:48:12.531Z仍同，父未部署或改Skill/profile/config/cwd。规范源[Loop Contract](/home/scutech-yyh/WORKSPACE/harness/agent-harness-core/rules/loop-contract.md)确存在并已父完整读97行（4846B/SHA2a70e66757e23a077b0e8590fac2092c58da61df95ead97b5bdf0899e06d82a7）；其当前slice/证据/简化复审/下游回设计/整体收敛要求与已批准方向一致，已消息作者仅普通read此准确来源，不拿其他worktree副本/不复制部署、不新增本项目规则。相对投影缺失的形成原因/操作者未证实，不猜外部操作；可读规范源补足内容来源，不伪称入口已修复。实施继续，技能部署修复不属本Task。

## 当前提交与独立复审交接

作者Taskv1已r326完整submit（原key=p3-client-complete-submit-attempt-01、原四input1/P2v5），r327提交后Q1；父r329正式context/trace确认status=submitted、四criterionRevision1/targetVersion1均passed/current、basis全部agent_report。父已正式逐段实读当前完整原撰1/2 artifact-a3f01554-ea87-4777-b4cc-8f11fb4f4681（3539B）、2/2 artifact-24ef8612-f5e5-40ac-bd05-e3fd7b4d5ab3（3900B）及短索引52b0acc4-136a-45e3-af4b-9cc4c011d82f，无投影中段缺失。尺寸为作者内存原文测量，未机械concat认证，原三份较长稿按supersedes历史保留不当当前正文。

r329 attempt实际completed/stopReason completed、endedAt2026-11-23T02:32:13.944Z，coordinationError此时正式可见为空。原Workflow6c60201d/child90bf5d04/Team47 owneragent24实际完成，父list_agents核inactive；父已完整read官方outputUri指向的16行原native（2226B，SHAce05a31f7fbfcea23c2c678e1197e1931c5e9f8bdc1e20d67f48617ddfd987e8）。原submit时仅三报告，runtime正常settle又把execution-result artifact-11b5f986-0428-4ea1-be24-11b11929d1b0加入当前submittedArtifactIds，父current context可见现为四件；不把当前四件误说作者当时提交三件错误，也不混成另一实现报告。Team47已completed rev3后父仅补5项advisory writeScopes为rev4，未改活跃owner/管理正文。

最终作者证据为最后源码后原build1878400B、定向、static18/生成物check、全443/0fail/0skip/57283.636583ms、diff均exit0；9新增readiness真实Service/Engine/SQLite+生产helper、VM/元素装配与原4个useWorkbench真实React/linkedom挂载分级，新hook/导航/投影全界面未挂载。首全量4失败是归档/Chooser元素probe名称，非原四挂载失败；保留精确名称/无首轮总数/源码边界与Form显式prop修复，未改额外旧测试。父已独立核5当前hash、Host11保持/feat/HEAD/staged空及generated suffix逐字等手写source、去marker vendor前缀等HEAD基线；这是身份/派生物对应，不冒作者工具输出独立重跑或压缩vendor人工语义实读。

后续按[Client P3 r01](../reviews/implementation-p3-r01.md)新源冻结/独立深审与只读简化，当前代码未accepted。为避已见CAS登记冲突及受管等待自然收尾，拟顺序执行两个独立专家，后者不接触前者结论；输入context仅自身Task/Story等不含邻Task报告正文的事实已父读engine1034–1055核。不得因顺序执行缩完整范围/必要性/维度；新发现则回当前片修复再冻结。CWI文档/最终用户文档与真实候选GUI/模型/Node24/CI仍后续，三Story需重评标记不清。
