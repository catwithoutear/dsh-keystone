---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Design constraints, anti-pattern checks, and readiness self-review."
---
# Constraints and Self Check

## Constraints

| Constraint | Applies to | Enforcement or review check |
|---|---|---|
| 原设计不可改、三Story planned/design active | 本次资料任务及root后续协调 | design SHA-256 `4491e2178c660b5e65bcdcb817454c9c04a1a6f1814b1382661186ae813e47fa`；仅八文件写入，无Keystone业务写/推进 |
| 已采纳交互/计数与DR方向 | 全包 | 不重新选择；逐项链接[上游](../design.md)与[具名复核](../reviews/design-deep-r01.md#L73) |
| 新接口均为拟议 | schema/纯函数/Client | 当前query无readiness/stageId；runtime无readRunFacts；精确导航尚待补，不能称现有API |
| 同源业务公共前缀 | S3 | 原guard顺序/错误身份；未知decision/checks/选择集合即needs_input，不克隆写方法 |
| 可信actorScope与managedCancel | service/runtime | 公共参数拒actor/commandId/data；记录与可用性同期取；无handle；同revision不跨观察缓存权限 |
| 三层错误区分 | readiness/S2 | 内部必需引用失败、正常过期blocked、历史可选失链回退；保留既有boolean写端兼容 |
| 当前有效不等于历史或整体交付 | S1/S3 | noActiveAttempt+assertTaskAccepted；submitted不计；不从trace.current/Team completed推出accepted |
| 原生责任与冷恢复 | S3 | null child、unknown/cancelling不推断已停；不自动Team CAS/reconcile；pending仅展示 |
| 服务端单预算owner | service/tools/index | 两种最终序列化计UTF-8且同行；不截ID/code/状态；单行失败不伪eligible |
| 唯一历史生产与兼容 | S2 | insight同页标量；S2仅additive timeline例外，旧默认各节/parts/seq/分页不变 |
| 依赖与导航复用 | S3→S1/S2独立 | Client共享helper单写者；S1不以S2整体交付为前置；不造共享框架Story |
| 客户端/主题/构建 | 各Story | 源码、双语、主题变量；后续重建生成物；本轮不动Client/locale/build |
| 零新运行时依赖/存储/DSH更改 | 所有模块 | 无新数据库、权限缓存或Host endpoint；不碰profile和并行caller-scope修复 |

## Risks And Owner Decisions

| 项 | 当前处理与保留风险 | 后续owner/关闭条件 |
|---|---|---|
| 新公共readiness契约与完整设计确认 | 已在方案层选择，尚未获得整个设计阶段用户批准；本包不把具名复核当批准 | root完成新包独立复审，再由真实用户确认；不重复询问已采纳原型方向 |
| 0.7.6并行原生caller-scope修复 | source采样`58fe351`；另一worker改runtime/adapter/tools等，不进入本包写范围 | root冻结后实施者重核稳定符号/调用边界，不能用旧行号证明新代码 |
| 大聚合/深依赖成本 | request memo/index是有依据优化，不是延迟证明；无O(limit)/SLA | V-09实测时间/内存，超边界回DR-001，不静默换框架 |
| 运行事实无持久版本 | 同revision managedCancel可变，通知/刷新只能保证本次观察 | V-03验证record变化失效；点击仍原写端复核，不承诺读写无竞争 |
| 布尔guard吞错 | 已设计precheck所需闭包，实际覆盖仍待证明 | V-04真实故障行与正常过期对照；不要扩大为所有旧写端行为变化 |
| 序列化与历史输出兼容 | HTTP text二次转义、insight原降级分支容易漏新字段 | V-05/06测试实际最终输出；S2不同输出可有显式文本/refs裁剪但不能另造历史、丢seq或伪当前有效 |
| 精确定位与阅读返回 | 当前onNavigate仅tab/scope，现有焦点恢复只覆盖表单 | V-07/08真实对象/失链/键盘/窄屏；本包声明拟议不冒充已完成 |
| 发布/安装/兼容对象 | 本轮不选新发布版本、不安装新资料为功能；现装原生委派不证明本需求 | 后续root按实际授权和版本完成发布/真实渲染；不改支持区间 |

当前没有需要重新选择已采纳产品方向的问题。完整设计的真实用户检查点仍是后续必经事项；本子任务不自行发起确认、签名gate或正式review-run。

## Design Principles Applicability

按已加载的完整设计原则基线筛查代码与架构家庭，以下为本包自查，**不是独立复审结论**。

| 家庭 | 本包处置与证据 |
|---|---|
| 职责/内聚/信息隐藏 | engine业务、service身份/预算、runtime标量事实、insight历史、Client消费分离；[拓扑](02-code-topology.md)禁反向业务依赖/第二真源 |
| 合同/不变量/数据形状 | [接口](03-class-design.md)区分现有/拟议，schemaVersion/revision/audience、内部actorScope、公共前缀与引用闭包具名；guard写端兼容 |
| 所有权/状态/生命周期/一致性 | [流程](04-runtime-flow.md)单r同步、请求memo、Clientgeneration/abort/返回状态；CAS/真实用户/停止责任仍原有owner |
| 错误/恢复/观测 | [错误](05-error-model.md)分别定义失败信封、业务首阻塞、输入/Host待核对、历史降级；原code/details、稳定reasonKey与refs，不引入指标系统 |
| 最小复用/演进/边界 | DR已比较独立view/insight/本地规则/dry-run；[文件责任](02-code-topology.md)复用现有模块纯能力，无新框架；旧API/模板/存储不变 |
| 性能/资源/部署 | 请求级索引及完整行预算；[V-09](06-implementation-plan.md#validation-matrix)保留测量，不把16MiB当SLA；无新长期资源 |
| 可测试性/证据/安全 | [V-01..09](06-implementation-plan.md)使用真实Engine/SQLite/生产helper，Host替身明确approximate；用户通道不提升Agent权限，不取凭据 |
| N/A：继承替代/手动内存线程/分布式提交/新持久迁移 | 没有新类层次、C++生命周期、后台线程、分布式服务或schema迁移；JS请求可变状态隔离仍已检查，不借N/A省略并发/资源维度 |

## Self Check

| Check | Result | Evidence | Follow-up |
|---|---|---|---|
| Requirement/source fact to implementation-step trace is complete | 已逐项映射，待独立核对 | [README trace](README.md#readiness-trace)、[P/V矩阵](06-implementation-plan.md) | root冻结后独立深审 |
| Stable source anchors are present or explicitly not applicable | 现有符号与拟议名分列 | [02](02-code-topology.md)/[03](03-class-design.md)，采样58fe351 | 并行源码修复后复核锚点与语义 |
| Verification cells distinguish plan from executed evidence | 新行为均planned/not run | [06](06-implementation-plan.md#validation-matrix)；旧原型/复审仅相应层级 | 实施后逐项登记实际命令与限制 |
| Document integrity was checked with available mechanical signals | 已执行资料校验（exact），errors=0/warnings=14 | 八文件inventory、frontmatter、围栏、全部本地链接/行号/标题锚点及空白检查通过；原design hash4491…相同 | 14项仅原型附件布局告警，沿[既有保留理由](../evidence/story-overview/README.md#L42)，未放宽schema、不声称strict-layout通过；root独立审阅后决定冻结 |
| No circular dependency | 拓扑已给无环约束 | service→tools仅纯serializer，tools不反import；S3→S1/S2独立 | 实施静态/源码复核，不声称新代码已验证 |
| No catch-all class without a bounded responsibility | 无新增类 | [03 Class Diagram](03-class-design.md#class-diagram) N/A及责任表 | 检查实际实现仍用小纯函数 |
| Subsystem and module boundaries are distinct when needed | 已区分 | [02两层拓扑](02-code-topology.md) | 独立复审 |
| Every core class maps to a file and test seam | 现有3类+拟议纯函数均有映射 | [03责任表](03-class-design.md#responsibility-table) | 实施后以真实方法/文件取代拟议标签 |
| Failure path and rollback path are documented | 已映射，未执行新行为 | [04](04-runtime-flow.md)/[05](05-error-model.md) | V-02..08 |
| Implementation steps can be compiled or verified incrementally | P1→P3先形成S3，P4独立，P5消费 | [06次序](06-implementation-plan.md#implementation-order) | 后续授权任务拆分和工作区绑定 |

本包完成只说明资料可交给独立审阅；不改原复审结论、不代用户确认、不把当前设计阶段标完成。
