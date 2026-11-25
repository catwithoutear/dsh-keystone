---
artifact: task-slice
status: draft
tags: [implementation]
description: "P4A同页历史事件说明与受控refs的Host/Tool投影，客户端精确导航后续接续"
---
# S2 P4A：同页历史事件说明与工具消费

## Objective

让同一页事件提供可核对的当时对象说明和精确引用：改名后仍读到事件发生时的标题；缺字段或未知类型保留原type/id/seq；当前对象名称只作为当前定位注解。Host只生产一份受控历史说明，工具携带同一份事实，不另读全事件重写故事。

本片只交付Host/Tool的同页投影及验证，不能宣称S2界面或整体Story已完成。P4在原批准方向内细分为P4A历史生产/工具消费、后续P4B客户端双语阅读/十五类精确导航与构建交互；二者顺序交接，各实质性修改独立深审+简化。细分是任务排程，不新增Story/公共协议方向，也不把S2整体交付加作S1结构前置。

## Scope

- Source design：[S2责任及有限additive例外](../design.md#L142)、[唯一生产点与导航合同](../implementation-design/03-class-design.md#L110)、[S2运行流](../implementation-design/04-runtime-flow.md#L50)、[P4及V06/07/08](../implementation-design/06-implementation-plan.md#L19)、[输出兼容/依赖约束](../implementation-design/07-constraints.md)。八文件实施包已审，真实用户r60设计批准与后续实施授权为当前依据；原文历史draft/尚未实施文字不当新门禁或新授权。
- Goal：insight.timeline同页description/refs的一处纯生产，现有tool正常/缩放/最小降级均显式保留可追查说明与截断状态；旧默认各节、parts、seq、页顺序和分页元数据兼容。
- Non-goals：不改events/history/schema/生产payload/存储与事务、事件排序/归档/业务状态/CAS/权限/SDK/模型/默认配置，不回填旧事件，不推断当前验收，不调用readiness建立循环。不做P3准入消费、S1总览、P4B UI/导航/locale/生成物、安装或发布。
- Scope：在已批准description/refs有限additive例外内实施，保留原timeline行seq/eventId/type/action/revision/actor/time/entity/reason；event.payload全before/after不进入新Tool输出。字段容器/total-truncated细节按既有投影习惯落地并冻结给后续消费者，不另加公共view或数据迁移。
- Subsystem：历史事件投影与追查入口。
- Module：唯一历史生产归[buildInsight](../../../src/insight.js#L12)的同页纯函数；[modelText insight分支](../../../src/tools.js#L103)只消费/有界裁剪，不生产第二套历史规则。[events](../../../src/events.js)、[Store.events](../../../src/store.js)只读来源；不调整Engine/Service业务接缝。
- Changed surfaces：预计只改[insight](../../../src/insight.js)、[tools](../../../src/tools.js)与对应真实回归[events测试](../../../test/events.test.js)、[core测试](../../../test/core.test.js)、[service测试](../../../test/service.test.js)中必要部分。可按现有node:test约定新增单用途timeline投影测试文件（拟议，不预称已存在），不创建框架/运行时依赖。正式Task派发前由lead核当前差异并明确最终scope；若需事件生产者/公共schema/Client跨界先停受影响步骤报必要性。
- Prerequisites：当前active change/state_root/code_root均为/home/scutech-yyh/WORKSPACE/harness/dsh-keystone下keystone-tracking-experience，分支feat/tracking-experience/base109b173。当前57文件r03冻结仍在，只能准备本片，**不得执行产品修改**。顺序仍P3共享Client交接后P4；S2无整Story依赖S3，冻结/唯一写者是当前执行约束，不新增结构depends_on。
- Execution-map row：本change没有execution-map文件，当前单一共享检出/序列写者，不伪造多工作树映射。Timeline tree-31d1ab37436f023f/s2-implementation；Keystone Story story-dd9e0370-016b-4352-afe5-30c7a104b36c、stage-df547fb7-3b4c-46db-a31b-d699fa76c97a、workspace661031de。正式Task/attempt/Team以之后工具事实为准，目前未创建本片Task或派发。
- Change Relations：主索引Change Relations为空，无未合并结构变更依赖；原设计/原型是同change参考，不编造跨change依赖。主索引旧阶段语句是历史，当前状态以Keystone查询/用户r60批准和已登记实施事实为准。

## 已恢复的来源与待交接事实

已恢复S2研究Task835bc0f9/current Story责任与r87 accepted事实，正式查询原研究artifact-1c1a9983-1c82-4155-8fef-354570c982d2。长artifact在模型投影可能截断，查询成功不等于所有中段实读；实际依赖的设计110–127导航表、139–147责任边界和当前insight/tools已单独read，详细payload逐类型映射在正式开工前应再按当前源码/必要原段核，不凭历史摘要填补未见内容。研究是来源分析，不是产品/浏览器验证。

当前已核调用：业务事务的eventPayload只保存显式action/entityType/entityId/before/after/reason，不能把request.data中未保存的目标补造为历史。Store.events一次当前页传buildInsight；[现timeline](../../../src/insight.js#L91)只有原标量，尚无本片字段。[现Tool普通投影](../../../src/tools.js#L144)重建timeline行；[最小降级](../../../src/tools.js#L163)又只留少量事件标识，P4A必须覆盖这两条实际消费者，不能只改Host producer/正常render。readiness纯serializer与唯一Service双预算属于S3，本片不改其逻辑。

十五类refs的批准定位表是requirement/story/stage/task/artifact/attempt/report/checkpoint/issue/decision/criterion/verification/integration/workspace/relation。P4A只提取有显式类型与ID依据的ref，并用当前索引注解可定位性；不根据同名对象/criterion文本选ID，不把不存在的checkpoint/issue详情API当已有能力。P4B负责逐类精确打开既有视图/详情。没有保存真实目标ID的旧action保留原entity与追查信息，不扩事件生产协议或猜测本次操作目标。

## Steps

- [ ] 正式开工前重新恢复当前Story/Task/current criterion、已完成前片的接口和共同Client写者交接状态，读实际payload→Store.events→buildInsight→modelText全路径和必要旧消费者/错误分支；新source/head/hash不要照抄本片历史行号。自动Team get确认归属不claim，只有一个获准产品写者。
- [ ] 在原insight模块建立小纯函数buildEventDescription（已批准职责，命名/是否导出按本模块习惯，非新对外服务），从本次传入event的显式payload历史标量生成有限稳定reasonKey、白名单标量params、titleAtEvent/summaryAtEvent（缺则null）。before/after、action对应的历史语义实际核清后再选择，不能把当前聚合中的旧task.summary误当本次review摘要。
- [ ] 只用该页与可选当前对象索引解析type/id、当前title或null/available；当前名称不进入历史params，available仅指可定位，不代表有效验收/文件已可读或下载成功。title/说明按批准256/512 UTF8字节，refs至多20，真实总数/截断与已有detail入口明确，ID/seq不靠文字裁剪改变。无明确来源的引用不新增；空/未知/legacy保留原行和回查入口。
- [ ] 将受控字段挂到原timeline每行一次，保留所有旧行/seq/页顺序/total-offset-limit-nextOffset、默认各节/parts和actor/time/revision。禁止另取全事件、逐行重查DB/联网或调用readiness/变更服务；仅说明历史记录，当前有效性仍由S3独立读取。
- [ ] tools只映射同一description/refs并对现有缩放/最小降级作显式展示裁剪，丢失文本/refs需带total/truncated与详情入口；不丢seq/重排/切第二套历史分页，不静默删新字段后宣称完整。真实JSON最终输出/Unicode/长refs强制经过普通→缩放→最小路径；不借此重构readiness serializer/Service预算。
- [ ] 以真实当前fixture完成下述有区分力回归、准确命令与副作用边界，再全量/静态/相关构建合同；本片无Client修改，不以静态当视觉/实际加载。新inline实现报告/current检查/同attempt完整submit；旧历史本地tests不作新通过数，未跑层级具名。
- [ ] lead核实际terminal并新冻结本片累计目标、独立深审与只读简化，接受交付与代码分开。给P4B交固定DTO/finite reasonKey/截断细节/十五类可解析或正式缺字段回退清单；双语/Client/生成物/逐类点击/最终docs完成前S2仍未交付。

## Validation

- [ ] V06历史不变：先记录事件再改名/取消/证据陈旧，历史title/summary/status保持原payload，当前refs title单列；同页不同对象/未知type/schema0/缺payload或标量保留原事件，缺值不造历史。真实producer未保存字段时明确回退，而非测试里手工补全后当普遍能力。
- [ ] V07引用边界：用真实ID覆盖上述15类和可选缺失、重复标题/同文本criterion、多页relation、actor/revision追查；当前对象缺失不可定位但原type/id/seq保留。P4A只验证字段/解析依据，不将字段存在当客户端已经精确打开或文件/原生输出可读。
- [ ] 同页/零写：spy一次events页输入、原seq/分页/parts兼容；准备/故障注入写单列，随后读取前后聚合JSON/revision与requirements/requests/history/events一致。新的历史说明不读取全量事件、不重写history/append domain event。
- [ ] Tool正常/缩放/最小：真实modelText最终文本解析后，历史说明由同一生产者输出；长UTF8/换行/转义/refs密集页显式裁剪标记，保证原seq和回查入口。S3同最终行/预算/未知错误控制原样过，旧insight其它节/省略parts不漂移。
- [ ] 最小适用命令以实际测试落点为准；优先node --test test/events.test.js test/core.test.js test/service.test.js（及新单用途文件，如采用），再node scripts/check.mjs与git diff --check、最终全量一次。记录Node/退出码/pass/fail/cancel/skip、字节和scope，不预设434或沿用作者旧结果。普通fixture/源码、隔离运行、真实渲染/模型/候选加载/Node24/CI分级，后者未跑不称通过。

## Review

- Review packet：实施完成/实际终止后创建独立本片review round，完整覆盖当前Task累计delta/新文件/必要旧生产与消费者，不只看新helper。必须实读完整原文，若大artifact模型投影中段截断则按原序≤4KiB分段artifact加索引提交；不把query成功当全文可见或找未核spill路径。
- Review owner：lead协调，两新的keystone_run受管专家分别完整独立深审和只读简化，不互读本轮初始结论。source身份/新增行覆盖不等于语义完备；每个操作最强keep/已有更小能力/最终候选调用点比较，未读未证留gap，不自验收/resolve Issue/清Story重评。

## Rollback

只撤本片additive历史字段和对应Tool消费，回到原timeline/原页读取，原事件/历史/当前业务对象不迁移不删除。若已被P4B消费须同步回退其新字段分支，保留旧原始type/ID/事件详情；不触碰S3/原write守卫/权限/发布设置。任何实际commit/push/PR/install/tag/release仍需用户特定授权，本片计划不授予。

## Open Decisions And Gate

无需要用户重选的产品/API方向，以上均由已批准S2合同与当前接口约束推出。P4A/P4B是局部排程细分；Host-only暂不完成UI双语和真实交互是交付边界，不能作为豁免整体质量的理由。正式开工前仍需核最新P3共享接缝、payload映射实际可见来源、工具所有降级分支与具体写scope；缺信息只暂停相应步骤并保留原字段，不能自由扩协议或猜目标。

Gate decision: NOT_READY — 当前r03冻结57文件，两独立审阅尚在运行；本片仅交接准备，无新Keystone Task/attempt/产品写者。按既定P3→P4顺序交接，解除实际冻结/写者约束并恢复当前源码后才创建本片Task；S2没有必须等待整个S3交付的结构依赖。P4B与最终S2验收、真实GUI及用户delivery门禁均未完成。
