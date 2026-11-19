---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Object lifecycle, normal flow, failure flow, rollback flow, and state transitions."
---
# Runtime Flow

## Object Lifecycle

| 对象 | 创建与所有者 | 失效/释放 | 不变量 |
|---|---|---|---|
| r 快照 | service 完成 entry/binding 后单次 Store.get | 同步计算结束 | 不修改、不重新读取改变本次结论 |
| actorScope / runFacts | service + runtime 内部同步只读提供 | 本请求结束；新请求重新取 | 无用户覆盖、无 handle、同 revision 也非永久权限 |
| requestIndex / validationPass | engine 请求内纯计算 | 请求结束 | 依赖闭包完整；不共享可变缓存 |
| readiness envelope | service 同步评估后一次有界构造 | 业务revision/运行事实/actor/scope更新即标旧 | schemaVersion=1且view明确；HTTP/Agent同行集 |
| Client 读取状态 | Workbench 共享消费，按req/actor/scope/request generation | abort/unmount/切工程；迟回丢弃 | 不跨观察复用授权，不影响成果浏览 |
| 阅读返回上下文 | Workbench 局部值：tab/scope/expanded Story IDs/target/focus/scroll | 切工程清理，目标消失降级 | 不写HOME或导航数据库 |
| S2 历史摘要 | insight 从本次 events 页纯生成 | 页替换即释放；历史事件本身不变 | 不取当前标题补历史，不包含全量before/after |

## Main Sequence

### S3 读取与消费

1. 现有 HTTP/Tool/Command 进入 [handleAdmitted](../../../src/service.js#L340)。先检可信 caller/source，再验证新 query schema、解析 entryFor/binding；child不能指定别的 requirement，stage/task scope 必须属于所选 Story。
2. 完成已有初始化/项目准备后，一次读取 r。同步列出目标与相关 attempt ID，复制 nativeAvailable、managedCancelByAttempt、actor/binding 为内部 actorScope；不 await、不把第二次 response capabilities 读取带入结果。
3. 建立请求内引用索引并检查所需闭包。必需引用缺失直接失败，不进入会吞内部 KeystoneError 的布尔有效性封装。正常的无报告/旧输入/旧criterion仍交原守卫表达业务阻塞。
4. 在同一个 r 上按原业务守卫顺序计算目标 facts、Story n/m 与有限候选 actions。mutate权限按原入口顺序组合service共享纯child-scope与engine.authorize：binding限制适用于所有source，含真实user/commandId；不以canDecide绕过。检查CHILD_WRITES、当前绑定task/latest attempt及已知目标责任，遇未知data即停在共同前缀。每个action仅首阻塞；到缺失输入边界返回needs_input，不向下尝试accepted/approved。actorAllowed与userCommandAvailable独立且均受binding限制，补救动作重新求授权。advance_stage允许active/waiting_confirmation；当前报告/证据完整且匹配pending/deferred checkpoint时只读说明可复用，不创建/改写checkpoint或事件。
5. 标记尚未执行的 Host/Git/互斥/真实停止核对为 hostChecks。不执行 _reserve_attempt、reconcile 或任何事务。后续纯业务检查的结果不声称预测未执行 Host 的实际首拒绝。
6. service冻结外层元数据，以[预算合同](03-class-design.md#response-and-budget)选择同时满足HTTP/Agent预算的完整行集，返回读取revision/audience。HTTP按tools纯serializer返回的最终body字符串计UTF-8 bytes；index的readiness成功路径直接用同字符串构造Response，保留status=200、原Content-Type及no-store，不再送进jsonResponse或JSON.stringify。错误/其他请求沿旧helper；一次解析body得外层对象，再解析value.result.text得service信封。非空行若单行超限则失败，不能裁掉动作伪装可执行。
7. HTTP 与 Agent 使用同一结果；modelText先识别view，不误入旧insight降级链。Client校验view/schema/req/revision/audience/scope和generation；刷新通知包括运行时事实变化，即使revision未变也使权限建议过期。分页仅可拼接相同revision/范围的业务facts，revision变则丢弃拼接从头读取。不同页是不同请求，不能仅凭revision相同合并成同一权限观察；新请求或通知后旧页action明确标旧且禁用，进入该对象时重新读取其scope，不跨请求缓存actorAllowed。
8. S3先将共享消费接入现有 StagesView/TasksView/Reports 的准入提示，替换原“已可执行/阻塞”的客户端近似。纯生命周期/展示分组仍可留本地，不冒充完整有效性。

### 点击动作与真实用户决定

1. S1/S3打开现有 ActionForm，携带原观察revision与已知ID seed，不填默认checks、approved/accepted或成功证据。run同样带原expectedRevision，不能由闭包悄悄换成更新后的req.revision。
2. 用户提交实际文字/集合/决定。写端仍走现有 service权限、真实Host/Git、CAS和共享guard，继续实际data专属后缀；readiness不是预约或授权凭据。
3. `checkpoint_decide`等真实用户动作只走原command通道；HTTP/Tool仍是source=agent。userCommandAvailable只提示入口，不生成commandId、不把Agent当user；有真实user及commandId也仍受service的binding门禁，绑定专家不能借此执行checkpoint/整体动作。
4. 成功后刷新相关对象与readiness；STALE_REVISION、权限/Host变化时保留草稿和旧观察标记，显式重读/重新基准化。未知写入沿原requestId追查回执，不静默换key重发。
5. 取消是保存停止意图，不意味着已停止。readiness读取不自行发送停止或核对；unknown/cancelling仍保留责任。0.7.6 Workflow/Team结束后Task仅submitted，S1不显示accepted或交付完成。

### S1 Story 阅读与返回

概览先请求 requirement/Story readiness摘要；零任务显示“尚无执行任务”、无成果显示“尚无登记成果”，不算0%/100%。Story行显示当前阶段、最近结果/待处理原因及服务端有效n/m；该值不替代Story、集成、工程交付状态。

展开一项Story时保存展开集合，按Story scope读取完整分页，不用首屏行数当任务总量；共享stage通过引用显示一次。最近成果复用当前requirement与既有 artifactRecordContext 区分历史，是否当前有效以S3事实为准；不必等待S2上线才展示成果。

进入对象详情前保存来源Story、tab/scope、展开状态、焦点ID和必要滚动。复用统一 `resolveObjectLocation` 定位真实ID，返回先恢复布局再恢复焦点/滚动；原焦点节点已移除时聚焦Story标题/概览标题并提示。读响应迟到不把用户从新对象拉回旧页面。键盘和reduced-motion使用同一路径，不靠动画才能定位。

### S2 事件阅读和精确导航

[Store.events](../../../src/store.js#L403) 的当前页保持seq顺序和分页；insight从该页payload生产一次历史标量与refs，UI/Tool共同消费。展示当时title/summary；当前对象改名时另标“当前名称”，不能回填历史。

点击ref先按类型和原ID解析当前位置，再打开[导航表](03-class-design.md#event-and-navigation-contract)指定的既有详情。缺本地对象但有现有detail query时显式读取；未知类型或缺失对象只显示原type/id与事件详情，不猜同名对象。artifact/attempt/report请求失败不能假成功；criterion/verification按稳定ID定位trace/requirement，不能只按文本。

事件分页可保留历史行身份，但当前导航标题/可用性是解析时的注解；不能声称events页与当前业务对象共享一个历史revision。只读历史说明不调用S3，S3也不依赖S2；界面可独立打开当前对象的新readiness。

## Failure and Rollback Sequence

| 失败位置 | 路径与恢复 | 不得发生 |
|---|---|---|
| query/schema/binding | 原失败信封；保持已有成果/草稿可读 | 伪造空actions表示无阻塞 |
| 必需引用闭包 | 失败并保留原错误、类型/ID/路径；由负责人修复来源后显式重读 | Boolean false遮蔽内部NOT_FOUND |
| 单一业务阻塞 | 只返回同源首项reason与原对象；修复后刷新可出现下一项 | 跳过阻塞搜集更悦目的建议 |
| 缺输入/Host | needs_input/needs_host_check，原表单或显式run入口 | 自动补成功值、Git探测、暂停当停止 |
| 输出预算 | 减少完整行；单行/外层无法容纳则INPUT_TOO_LARGE | 丢code/ID、截一半action或nextOffset不前进 |
| Client网络/旧Host | 保留旧结果并标过时/暂不可用，原操作入口仍由写端校验 | 本地规则退回eligible或混拼不同revision |
| 历史ref失链 | 原type/id回退，详情不存在提示 | 改写事件、删除该行或指向同名对象 |
| 产品回退 | 回退新读取及消费，恢复原写guard调用顺序；不迁移/删除业务记录 | 丢弃attempt责任、旧事件、已登记成果 |

## State Transitions

| State | Entered by | Exits to | Invariants |
|---|---|---|---|
| Client idle/loading | 挂载或显式刷新 | ready/error/unavailable | 查询可abort，不产生业务意图 |
| ready-current | 当前请求身份匹配的完整结果 | stale/loading | actorAllowed只对本次观察成立 |
| stale | revision、actor、scope、runtime通知或读取失败 | 新ready或unavailable | 可读旧事实但明确旧，不当当前授权 |
| unavailable/error | 旧Host、不支持schema、读失败 | 显式刷新 | 原业务入口保留；不本地猜测 |
| action blocked/needs_input/needs_host_check/eligible | 同步只读评估 | 下一次读取重新评估 | 是投影状态，不写回Task/Story/Stage |
| 原业务submitted/accepted/completed等 | 既有写动作 | 原状态机 | 本需求不增加业务状态迁移 |

## Traceability

| Flow or state | Requirement / source fact | Source anchor | Verification plan |
|---|---|---|---|
| 读取/身份/缓存 | 同actor/revision及runtime事实一致；D-02 | service.handleAdmitted、engine.acceptRun、runtime.records | V-03、V-05 |
| 公共前缀 | D-01、SIM-01/02 | engine.review_task/checkpoint_decide、contracts | V-02 |
| 结构失败 | D-03 | entity/currentTaskInput/validStoryCompletion、store.checkRequirement | V-04 |
| S1阅读/返回 | 需求A-E/G/H | ProjectOverview、Workbench.open/onNavigate | V-01、V-08 |
| S2历史/导航 | 需求F、SIM-04 | events/eventPayload、insight.timeline、InsightTimeline | V-06、V-07 |
| 只读/预算 | SIM-03、设计Snapshot节 | Store.transact边界、service.response、tools.modelText | V-05、V-09 |

表中符号对应[拓扑源码链接](02-code-topology.md)，V编号对应[验证矩阵](06-implementation-plan.md)；所有新行为仍待实施。
