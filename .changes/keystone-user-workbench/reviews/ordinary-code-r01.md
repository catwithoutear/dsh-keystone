---
artifact: review-round
status: reviewed
tags: [review]
description: "普通用户工作台完整增量的独立深度与简化审阅"
---
# ordinary-code Review Round 1

最新结论：**R04 READY_WITH_NOTES**，普通代码与独立简化复核无未闭合 must-fix，详见末节。下列 R02/R03 NOT_READY 与 F3 撤回记录保留为历史；代码阶段结论不等于三角色或发行通过。

## Decision

**R02: NOT_READY — F1/F2 的 P2 反例保留；F3 已撤回。另有 Root 正式调用实证 G1，须修复后复审。**

范围为正式 0.2.1 → R02 的八个完整目标，不是 R01 → R02 文案 delta。模式为 ordinary-native-thorough：非作者完整增量 + 独立 opportunities-only simplify；没有申报 formal review-run、隔离执行或独立覆盖认证。后续实际普通角色成功不由本审查代办。

## Scope and Identity

[packet](../../../.cache/keystone-user-workbench-release/historical-materials/code-packet-r02.json) 与 [source snapshot](../../../.cache/keystone-user-workbench-release/historical-materials/code-source-r02.json) 已按 inventory → source-read 使用。digest `sha256:46c8a01cbc4f4d8f357c4d82e2031736236b8e19cfb33f7c5c839f8ee7e76439`；Client SHA `154bbf1f5a4b6ae080307e39d8d7a42bc38cdb18f35b44ead2a4e3010c4b8ee0`。完整 [delta](../../../.cache/keystone-user-workbench-release/root-evidence/code-delta-r02.diff) 的目标为 Client、两 locale、Client helper tests、manifest、README、usage、verification。main unborn，使用冻结 0.2.1 源/正式包基线，没有制造 commit 或空 diff 免审。

已读 OW-01..07、已审设计与公共文件合同；按 multi-lens-review、Cordis plugin practices/ui/user-actions、minimal-implementation 的 Capability Comparison Evidence、simplify 执行。所需 caller/render/状态/失败出口实际追踪；16 保护项的 byte identity 只作为身份辅助。

完整范围、单元 inventory、十代码族及操作级能力比较见 [coverage / simplify packet](materials/code-ordinary-r02-coverage.json)。生产 edit_authorized=false；只写本评审及获准 code-* 材料。

## Findings

### F2 · P2 · 失效汇报的等待阶段被算成“未登记待处理事项”

位置：[overviewFacts](../../../client.js#L797)、[ProjectOverview](../../../client.js#L2251)，共享权威见 [record_verification](../../../src/engine.js#L684)、[evidence version](../../../src/engine.js#L121)、[checkpoint binding](../../../client.js#L1472)。置信度 **10/10**（真实 SQLite/Engine + 生产 helper / element 参数构造反例）。

触发：阶段已 waiting_confirmation；再对该阶段登记 verification，使 evidenceVersion 变化。Host 保留 waiting_confirmation，但旧 checkpoint/report 不再与新证据绑定。`overviewFacts` 正确排除旧 checkpoint，却没有把仍需更新汇报的等待阶段列入需处理。

实际结果：current checkpoints=0、attentionCount=0，总览呈“此范围当前未登记待处理事项。”；旧决定被真正 Engine 以 `STALE_REPORT` 拒绝。阶段仍有工作要处理，却没有相应提示/入口。终态阶段的 needsReassessment 也应按同一源规则检查，不能只以当前 checkpoint 数当全部阶段待办。

最小修复：保留旧确认不可批准的保护，将等待阶段的失效/需更新汇报作为独立待处理说明/查看入口；不要为了补数让旧 checkpoint 重新可用。补“确认后新增证据使汇报失效”的反例，并验证 fresh binding 仍只允许原有真实用户决定。

### F3 · 已撤回 · 旧探针人为替换了生产接线

重新核对的是 Root 从不可变 R02 归档抽出的 [冻结 Client](../../../.cache/keystone-user-workbench-release/source-r02/client.js#L2363)，SHA 与本轮 R02 `154bbf…` 完全相同，没有读取作者正在修改的生产源。

生产第2363行 `panels.projectOverview` 实际传入 `onTasks: lane => { setFocus(lane); setTab('tasks'); }`，不会设置 scope。[第2376行](../../../.cache/keystone-user-workbench-release/source-r02/client.js#L2376) 清空 scope 的 `focusTasks` 则供 [header 控件](../../../.cache/keystone-user-workbench-release/source-r02/client.js#L2441) 使用。两者本来就有正确区分。

错误来自我的旧探针：它手工传了 `onTasks: api.focusTasks`，把全工程捷径接进了 scoped overview。旧结果的 scope 变 `*` 只适用于这个人为改接的模型，不能证明实际消费者回归。原置信度及“已证 P2”结论全部撤回，不要求作者修复现有正确接线。

[反证及影响核对](materials/code-ordinary-r02-f3-counterproof.json) 执行了冻结 `panels.projectOverview → ProjectOverview → button` 与真实 header button expression，覆盖 Story / shared / all 范围下的入口区别。该检查是 Node.vm 的 element 参数与 setter trace，不是 React/浏览器/GUI 验收。旧 [scope/focus 探针结果](materials/code-ordinary-r02-focus-probe.json) 及原脚本原文/SHA 保持原字节，按错误模型历史留档；后续 task42 只需保护现有正确消费者接线。

### F1 · P2 · 可见引用候选标签不再区分同名对象

位置：[referenceLabel](../../../client.js#L1000)、[SchemaField 候选重标注](../../../client.js#L1540)。置信度 **9/10**（生产 helper + 真实 Engine 建立两个合法同名 Story，与基线比较）。

`referenceLabel` 删除短 ID 后，SchemaField 又用它覆盖原本含 ID 的 `objectName` 标签。实际两个不同 value 均显示“同名交付 · 待开展”；0.2.1 的可见短 ID 不同。用户在普通选择路径中看不出应选哪个对象。

准确边界：值/提交 ID 未丢失，option 的 `title=item.value` 与选后的技术 ID 仍保留。缺陷是必须依靠 tooltip 或先选后核技术 ID 才能消歧，不能说所有身份信息都被删除。

最小修复：用稳定业务上下文，并仅在可见标签冲突时增加必要消歧后缀。保留普通对象的简洁标签，不要求普遍恢复所有内部 ID。补同名 Story/任务/阶段候选与精确 payload 不变的测试。

### G1 · Root 正式调用实证 · Client 缺少文件命名空间注入声明

Root 报告实际 current browse caller 的首次 preview 返回 `cannot get property remote.workspaceFiles without inject`。冻结 R02 的 [descriptor](../../../.cache/keystone-user-workbench-release/source-r02/client.js#L2467) 只声明了 `remote.commands`，未声明新 reader 使用的 `remote.workspaceFiles`。本 reviewer 读取冻结 descriptor 确认了声明缺口，但没有自行重跑该 GUI。

此前核对 Host 方法存在及客户端装配不足以证明 Cordis Context 允许取用该命名空间，这是本轮 native baseline 的漏检。正式调用证据归 Root；R03 应补正确注入声明并以真实入口核验，不改 Host/Tool 或文件权限边界。

## Counterexample Evidence

[实际执行的探针/helper 原文、原路径与 SHA](materials/code-ordinary-r02-probe-sources.json) 已保存在受管 JSON；[Engine/helper 结果](materials/code-ordinary-r02-probes.json) 对 F1/F2 的反例继续保留。[旧 scope/focus 结果](materials/code-ordinary-r02-focus-probe.json) 因错误改接生产回调而撤回，不能再列作生产反例；[冻结接线反证](materials/code-ordinary-r02-f3-counterproof.json) 记录实际调用组合及旧原文校验。

F1/F2 使用真正 `SqliteStore(':memory:')` / `KeystoneEngine` 和生产 helper；F3 的旧 setter trace 只证明了人为接线模型，原先把它称为实际消费者复现是错误的。固定 Node24 的 exit0 不会纠正错误前提，也不是产品通过。所有 element/setter 检查均不作为 React 生命周期、浏览器或普通用户体验实测。首次旧探针缺少 objectName、反证初版把 header expression 放进缺少私有 arr/taskLane 的第二 VM，均已修正 runner；这些 ReferenceError 未归为生产缺陷。

## Contract Questions and Carry Notes

**Q1 · relative registered path 的业务基准未明确。** [artifactLocation](../../../client.js#L839) 原样接受相对路径；[reader](../../../client.js#L882) 用当前查看者 SessionId 传给正式服务，Host 按查看者 header cwd 解析。所选工程/生产者在别的工作区时，不能仅凭字节/版本前后一致证明取到了原登记成果；另一个同名文件也能自洽。当前没有真实跨工作区 FS/GUI 复现，因此不写成已执行下载缺陷。Root 需明确原路径语义；有可靠产物基准时转换绝对路径仍用当前 actor，无可靠基准时显式拒绝歧义，不借 saved leader 身份或猜任意 cwd。

**Q2 · 公开导航返回签名仍待精确证据。** [LeaderContinue](../../../client.js#L2296) 以同步 try/catch 调用公开 openSession。Client Service.uiWorkspace 本轮精确查询一次、10000ms timeout，未重试/换模型/环境。此前存在方法/输入合同，但本轮未取得其 void / Promise 返回签名；因此没有把“可能未处理 Promise reject”升为已证缺陷。Root 可提供本轮 Main 的公开合同或声明，按实际签名检查失败路径。

**N1 · 下一步/已知前置的实际可理解性保留验收。** 总览目前显示阶段状态和“查看推进安排”导航，具体 report.nextSteps 在汇报页、knownStageBlockers 在阶段/任务页。不能仅据 CTA 存在认定 OW-01 首层已经让普通负责人答出下一步；B 须独立实际说明和定位，若仍需猜/跨页拼，回原作者补业务呈现。

**N2 · 配色是已选方案的显式取舍。** 新 scoped CSS 确实覆盖面板底色/按钮/泳道/状态/焦点，不仅边框；公共 alias 配合 color-mix，但 royalblue/indigo/teal seed literals 与 Cordis practices:34 的 literal-colors-only-artwork 指引有偏离。按已批准丰富局部蓝靛方案记录此取舍，不把 static regex pass 描述成纯 token 合规，也不借复核恢复用户已拒绝的黑白主路径。实际明暗/390/焦点与可读性仍由正式候选采样。

**N3 · 资源预算按单次读取解释。** preview=256KiB，download UI cap=32MiB，服务可更小，都是读取操作边界；不宣称浏览器总内存必不超过该数值。原生 Blob 保存/取消/切会话/卸载、晚到响应、实际权限/部署 cap、普通角色与 current-profile/HOME 保留均须后续执行，不以本审查或旧角色结论代替。

## Independent Simplify Disposition

没有生产改动。完整 Unit Inventory 和 MC01..MC14 见 [coverage](materials/code-ordinary-r02-coverage.json)，包含保留块的真实竞争能力、最终调用形态、安全差异与验证限度，不以“当前正确”证明必要性。

- **S1 保留原 accepted deferral**：重复 prerequisite projection 的计算路径本轮没有改变，只替换名称/链接呈现；不强迫无依据重写。
- **S2 可选**：当前所有 generation 失效路径都会同步 abort 原真实 Controller；保留 identity key + AbortSignal.aborted + owner-key cleanup 后，可评估去掉 generation ref/token/参数。不能删除 key、signal 或 controller/URL owner。已按所有当前 mutation sites 比较，未做生产 ablation；采纳须保留同 key 替换/取消/卸载/晚到响应验证。
- **S3 可选**：ArtifactFile 的两个 `version:value.version` state 字段没有 current.version/state.version 消费者。可去掉无用暂态字段，实际 stat/version 校验必须原样保留。

关键保留：stat → full readBytes({}) → stat 各有早期 UI cap/完整 native bytes/读取后变化检测职责；Host 默认 cap 不能当当前值。Byte view/offset/eof/path/version 的检查不能简成 ok/eof。立即记录 Blob URL owner 填补 createObjectURL 到 React effect commit 的资源归属窗口，不能只靠 state.download 清理。官方 read 按行、不保末换行，不能替代原始下载。现有 assertOK 处理 Keystone envelope.result，不能直接代替 RemoteResult.value 适配。

## Ten Families and Native Baseline

十代码族的当前 disposition 已随纠错更新：行为保留 F1/F2，F3 消费者回归主张撤回；兼容/项目原生边界补入 Root 实证 G1；Q1/Q2 仍按本轮原始问题历史保留。生命周期运行采样、性能测量与真实角色证据的边界不变。相关 ProjectOverview/Workbench 单元及反例清单已修正，不再把错误模型计为已证缺陷。

MC01..MC14 的必要性替代比较没有依赖“总览使用 header handler”的错误前提，保留其原判断；MC14 补实际回调区分说明，不能据 F3 要求新 callback 抽象或接口重构。S1/S2/S3 未受该接线错误影响。另一方面，先前 native baseline 把服务方法存在当作命名空间可用的判断不足，G1 必须重新检查 Context 注入与正式调用；其余同 lazy factory/React/Slots/locale/Config、无第二 app/私有 import/新权限路由等源结论不扩张为运行通过。

## Validation and Package Identity

- 作者 R02 原始结果已读并核对：full **218/218**、Client **42**、static **13**；没有与 R01 历史结果相加。该结果不覆盖已复现反例，也不证明 GUI/角色成功。
- [独立完整归档比对](materials/code-ordinary-r02-package-check.json)：archive SHA `50165feb6d2124183510cf3911759dfb15d7e140a41309c67be9eeefa769f032`；22 成员中 21 raw byte equal，manifest 1308B 与源 1289B 为打包格式化差异，JSON 语义相同。准确说法不是 22 个 raw bytes 全同。
- 固定 helper 的 inventory/read receipts 与最终 source-check 见 [40份聚合回执](materials/code-ordinary-r02-reads.json) / [identity validation](materials/code-ordinary-r02-validation.json)。source-check exit0、identity=true、gaps=[]、semantics_verified=false；本报告语义结论来自上述 trace/反例/比较。
- **目录治理仍未通过**：[最终 strict-layout 结果](materials/code-ordinary-r02-layout-validation-final.json) 为6 errors/0 warnings。自己的3个脚本已按原文/SHA嵌入受管 JSON，40份单独回执已逐对象核对后合并，数量超限与自有扩展问题均已消除；[保留与清理凭据](materials/code-ordinary-r02-owned-cleanup-result.json) 证明未触碰生产或Root材料。剩余为Root原有两份 delta .diff、四份 package stdout/stderr .log 的未允许扩展，须由Root按真实内容整理或明确项目allowlist。没有把设计时0errors结论沿用到本轮。
- 未运行或未声称：本 reviewer 的真实 GUI/Blob 保存/用户角色/当前 profile 更新/全浏览器无障碍大规模性能；这些由后续任务持证。没有启动本轮后台 job、服务、容器或修改生产/配置。

## Handoff

当前源结论只绑定上述 R02 SHA。F1/F2 及 Root 正式调用实证 G1 回唯一作者修复；F3 已撤回，不是待修缺陷。后续仅保护原有正确 overview/header 接线，并核实际 caller-chain 回归；不以新单元反证替代未执行 GUI。Q1/Q2 原始缺口保留作历史，后续按 Root 新合同和 R03 packet 复审。旧 R02 通过数与 identity 不覆盖新源；最终产品验收仍等待独立 A/B/C 与升级/数据/清理事实。

## R03 · 相关消费者与独立简化增量复审

**R03: NOT_READY — F1 的一般同名情形已修，末级回退仍有经合法输入复现的低频残留，待原作者修复或 Root 显式接受。** 此窄残留按 **P3** 记录，条件明显窄于 R02 的一般同名 P2，不声称修复整体无效，也不是“三项已证 P2”。task35 保持 in_progress；本节追加结论，不覆盖上文 R02 历史与 F3 撤回轨迹。

### 身份与范围

新 [packet](../../../.cache/keystone-user-workbench-release/historical-materials/code-packet-r03.json)、[snapshot](../../../.cache/keystone-user-workbench-release/historical-materials/code-source-r03.json)、[inventory](materials/code-ordinary-r03-inventory.json) 的 digest 为 `sha256:1be112bbdfe85bf53420467491b6bfcd03e89a971ef500af4b6b976fd13ae001`，Client SHA `2970fb4b46e8f9b355dfe15625d2a5015c82781f24660e717e73a4503ddfbcda` / 250189B。基于 R02 八目标、十代码族及纠正后的消费者结论，审完 [R02→R03 修复增量](../../../.cache/keystone-user-workbench-release/root-evidence/code-fixes-r02-r03.diff) 和影响调用；[0.2.1→R03 完整 diff](../../../.cache/keystone-user-workbench-release/root-evidence/code-delta-r03.diff) 保留完整任务边界。

[独立归档/范围核验](materials/code-ordinary-r03-package-check.json) 逐项确认恢复的八个 R02 目标匹配旧 freeze SHA，当前实际六目标变化，README/manifest 未再变。R03 archive SHA `52f5d2449fc567b48f96485b592353159cacfbb06331550f9d82765ca5e2f3f5` / 164657B / 22成员；21 raw-equal，manifest JSON 语义相同，没有借旧 live 源比较。

### F1-R03 · P3 · 完整ID回退可再撞另一候选的业务上下文

位置：[referenceChoices](../../../client.js#L1029)，尤其 [最终映射](../../../client.js#L1048)。[独立反例及完整脚本](materials/code-ordinary-r03-candidate-probe.json) 用真实 SQLite `:memory:` / Engine 创建四条合法同名、planned Story：A/B goal=`g`，C goal=`g · <A短ID>`，D goal=`g · <A完整ID>`。先加上下文，再加短ID，使 A/C 撞标；末级把 A 改为完整ID，又与 D 未改的上下文相同。最后没有核对最终全体 label。

英文/中文真实 SchemaField 均产出 A/D 两个相同可见文本，value/title/onChange ID 仍不同且准确。典型文本为 `Same · 待开展 · 相关目标：g · <A完整ID>`。普通两条同名、不同业务目标及短ID冲突的作者回归已经通过；本例需 goal 显式引用识别后缀，属于低频残留，不是数据损坏或所有同名仍失败。

实际可编辑路径已核：[TasksView全范围添加任务](../../../client.js#L2022) 传空seed且未锁storyId → [ActionButton默认空锁](../../../client.js#L1857) → [Workbench.open](../../../client.js#L2371) → [ActionEditor](../../../client.js#L1831) → [FormFields](../../../client.js#L1661) → [SchemaField](../../../client.js#L1583)。未拿 stage-card 锁定字段或不同回调当消费者。检查仅为真实字段参数/选项及 setter 执行，不是 React/GUI 实测。首版探针漏 update_story.reason 被正常拒绝，补实际必填项后才复现，未将该输入错误报为生产问题。

修复范围仅是最终候选集的条件消歧，保留精确value及正常单项简洁文字；无需新框架、领域规则或普遍恢复内部ID。如 Root 接受该窄残留，应显式记录延期，不能将原 F1 静默标成完全闭合。

### 其他 disposition

- **F2：源码及相关执行闭合。** [stageAttentionReason](../../../client.js#L803) 对比 report 的 content/evidence/iteration，终态 needsReassessment 也独立列入；[总览](../../../client.js#L2290) 给说明与 stages/reports 入口。真实 Engine 回归验证加证据后可见、旧决定仍 STALE_REPORT、新说明绑定才可批准，以及 completed/skipped 新负面证据可见。未放宽任何确认规则。
- **G1：注入/装配源码正确，真实调用仍属36。** [descriptor](../../../client.js#L2512) 声明 remote.workspaceFiles，同一 apply ctx 经 Main/Conversation、Workbench、EvidenceView 到 [ArtifactFile实际访问](../../../client.js#L2080)。SessionId 由现有 main-view selector 或 Conversation props 直传，没有借 saved leader。Host 实时 Service.workspaceFiles 合同只证明方法签名，不能证明 Client guard/预览/原生保存通过；原354B真实读取与SHA仍须36持证。
- **Q1：按Root方案实现。** [分类与adapter](../../../client.js#L853) 拒未锚定 relative、drive-relative、file-relative，渲染预检及adapter不猜cwd；不同viewer参数的相关测试均无stat/readBytes。绝对位置/file URI沿当前actor，其他OS不冒称实测。
- **Q2：合同闭合。** [澄清](materials/file-access-r03-clarification.json) 给 openSession(SessionTarget): void；[LeaderContinue](../../../client.js#L2341) 可选ctx.get、缺失检查及同步try/catch相符，未重试Inspect或导航。
- **F3：维持撤回。** [panels](../../../client.js#L2408) scoped callback只setFocus/setTab；[header](../../../client.js#L2486) 才走global focusTasks。新回归经实际panels→ProjectOverview→button验证Story/shared/all；header表达式另核源码。没有修正确接线，也未以单元回归替未执行GUI。

### 十代码族、简化与验证

[增量coverage/unit inventory/能力比较](materials/code-ordinary-r03-coverage.json) 已逐项处置十代码族；MC15..18独立比较Context注入、阶段提示投影、候选全组合与路径预检，既有MC01..14继承已纠正的F3前提。F1正确性先于风格整理，未写NO_SAFE_SIMPLIFICATION。S1前置条件重复投影继续已接受的延期；S2 generation/S3未消费state.version仍为可选，未做真实React消减验证。新增reason的filter/render双算可用tuple减少一次查询，但增加view shape且未测收益，不据此强制改写。

[独立执行](materials/code-ordinary-r03-execution.json) Client49/49、exit0；作者原始full为225/225、static13 exit0，未与R02相加，未冒称独立重跑225。usage相对路径说明和verification的真实R02失败/待R03/普通角色未启动表述相符。[新source-check](materials/code-ordinary-r03-validation.json) 只核身份，不能认证本报告语义或产品成功。

Root处置F1窄残留后，再按实际变更冻结复审；旧身份不覆盖新源。真实354B预览/下载、明暗窄屏/焦点草稿、普通A/B/C、当前profile/HOME保全及资源收束仍是独立集成/交付门槛。本reviewer未安装候选、未启动浏览器/服务/后台job，未再发送被拒工具通知。

## R04 · 最后标签修复窄复审

**READY_WITH_NOTES：F1-R03 低频P3已修，当前完整任务代码复核无未闭合 must-fix。** 本轮仅审末级全体标签兜底及一条真实回归，继承 R02 完整范围、F3纠错与 R03相关消费者审查，不重开其他功能或可选简化。task35可完成；普通角色和发行/数据门槛仍由后续任务负责。

[R04 packet](materials/code-packet-r04.json) / [snapshot](materials/code-source-r04.json) / [新inventory](materials/code-ordinary-r04-inventory.json) 绑定 digest `sha256:02f573dc66633e848deb07e017b2d435f47042d36f2bf6c5250d390571a6609f`；Client `7e5ed9a94601352dbb2e1ae6e9a76a2d086bbfa76ece6b92e82dc9f5a136b4f1` / 250376B。已按 [R03→R04 准确diff](../../../.cache/keystone-user-workbench-release/root-evidence/code-fixes-r03-r04.diff) 核唯一函数分支和新test；[0.2.1完整delta](../../../.cache/keystone-user-workbench-release/root-evidence/code-delta-r04.diff) 仍定义完整任务边界。

### F1闭合与保持条件

[最终检查](../../../client.js#L1048) 先保留原有result，只有全体finalLabels仍重复才给**全候选集**加 `index + '. '` 前缀。正常集合原样返回；不是无限继续拼ID。对不同正整数，十进制数字后一律跟非数字点号：数字串若一个是另一个的前缀，前者下一位点号与后者下一位数字不同，因此前缀集合 prefix-free，任意业务后缀都不能再让两个完整字符串相同。序号仅供显示，不替代业务身份。

[独立原反例回放](materials/code-ordinary-r04-candidate-probe.json) 重新用真实Engine创建四Story并登记同样的合法goal引用，经实际SchemaField在en/zh生成不同标签，确认value/title/onChange精确，req未被修改。空集合、单项、不同目标与普通同名情况也与精确恢复的R03逐项JSON对照，正常文字/值不变。原可编辑TasksView→ActionButton→open→FormFields→SchemaField链在函数外字节等价，不需替换消费者或重造接线。

独立仅运行两个相关用例，[原始执行](materials/code-ordinary-r04-execution.json) 为2/2、exit0；作者R04原始日志是50/50、syntax/static exit0。R03的225仍标为R03，没有重跑、累加或改称R04全套。新test检查原四Story、两语言、value/title/提交ID和输入对象保持。

### 继承证据与最终范围

[独立包及字节等价核验](materials/code-ordinary-r04-equivalence-package.json) 确认R03八目标恢复SHA准确，仅Client/test变化；把唯一referenceChoices函数移除后，R04余下Client字节与R03完全相同，reader/DI/bootstrap/lifecycle/CSS因此未变。其他20个非Client、非manifest包成员逐字节同R03，manifest语义同R03。R04包SHA `1fee7e833dd990d59936a22e121470eb271cd3ab15d8a9618e786bf75cd2cde5` /164700B/22成员；与当前源21 raw-equal加manifest语义相等。

已读 [36的R03实际技术证据](materials/qa-task36-r03-technical.json)：不同current browse caller完整预览354B，原生Chrome Blob保存354B，独立live提取SHA `dfc4902050f262aeab2a73268f5ad4b37b96154ef10447f119d4787c552581f2` 与源一致，原without-inject故障不再发生。按上述源码等价继承其适用性，**仍明确是R03执行，不伪称R04浏览器重跑**。最终包的普通角色C仍独立真实预览/下载，A/B及最终安装/保全/收束也不能由本阶段gate代替。

[窄增量coverage与独立简化比较](materials/code-ordinary-r04-coverage.json) 逐族保留十代码族适用性；MC19对比保留旧结果、局部继续加后缀、无条件编号和新循环/库，当前native Set检查加条件全体map满足全结果组合，未改value、顺序、对象或异步/资源边界。既有S1延期及S2/S3非阻塞机会不重开、不追加同scope建议。F2/Q1/Q2保持R03处置，G1有R03真实技术闭合，F3保持撤回。

最终 [R04 source-check](materials/code-ordinary-r04-validation.json) 对新回执仅做身份核验，semantics_verified仍false，不是形式覆盖或用户成功认证。生产未编辑、未新起浏览器/服务/后台job；未重试工具通知。此结论完成task35的普通代码/简化复核，整体产品目标继续由Root推进。
