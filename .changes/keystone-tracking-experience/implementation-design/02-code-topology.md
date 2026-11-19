---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Subsystem and module topology, dependency direction, and forbidden dependencies."
---
# Code Topology

## Subsystem Topology

能力边界是调用者/界面、可信 Host 入口、同步业务读取、运行事实提供者与 SQLite；模块边界另见下表。本轮不引入新进程或后台 worker。

```text
现有 HTTP / Agent Tool / 真实 Command
  → KeystoneService.handleAdmitted / entryFor（现有）
  → 验证 scope，冻结 actorScope、runtime 只读事实（拟议）
  → 单一 requirement 快照 + readiness 同步评估（拟议）
  → service 唯一有界响应构造点（拟议）
  → 相同结果行 → HTTP / Agent modelText → Client 共享消费

SqliteStore.get → readiness 所需聚合；查询不调用 transact
Runtime.records → 内部只读 managedCancel；不返回 holder/activation
SqliteStore.events → buildInsight.timeline 历史摘要 → UI / Tool
点击动作 → 原 service / runtime / engine 写链路 → CAS 与实际守卫重查
```

只读请求不经过 Git、reconcile、spawn 或 Workflow/Team 业务调用。运行时可能提供能力/受管记录的同步快照，但不因为读取启动或终结任何尝试。并行 caller scope 修复仍由原生委派任务拥有；本包没有为它设计第二条调用链。

## Module Topology

| 模块 | 现有职责/锚点 | 拟议变化和 Story owner | 禁止承担 |
|---|---|---|---|
| [contracts](../../../src/contracts.js#L274) | validateQuery、getContract、validateRunRequest | S3 添加 view/stageId 校验；从现有 inline run schema 提取同源纯 schema getter | 接收 actor/data 预演或改旧动作合同 |
| [engine](../../../src/engine.js#L430) | query、authorize、现有业务守卫和动作 | S3 在原职责区提取公共前缀、严格引用预核、有效计数、同步 readiness | 读取中调用 Store.transact、Host、ID/时间写入或跨工程目录扫描 |
| [service](../../../src/service.js#L340) | 可信 actor、binding、entry、response 外层元数据 | S3 形成 actorScope，取得一次 r，形成同一 envelope，统一两种输出预算 | 从 envelope.canDecide 反推 Agent 权限，二次读取改变结果快照 |
| [runtime](../../../src/runtime.js#L368) | records、available、cancel/settle/reconcile、真实原生委派 | S3 仅增加内部同步 `readRunFacts` 拟议方法，返回 bool/unknown 快照 | 查询中取消/恢复、暴露 holder，扩大其他 worker 的原生 scope 修复 |
| [tools](../../../src/tools.js#L3) | 参数、toolRequest、clipBytes、modelText | S3 新 view 分支及纯序列化/clip 的小范围导出；S2 保留 timeline 新摘要字段 | 二次删 readiness 行/动作、另写历史摘要规则 |
| [index](../../../index.js#L32) | handleUiAction 既有HTTP text包装 | S3仅复用纯最终serializer，确保预算含实际双重JSON转义；endpoint/旧协议不变 | 新增路由、信任body伪造身份或改变用户command通道 |
| [insight](../../../src/insight.js#L12) | buildInsight 只读 graph/coverage/status/timeline | S2 唯一生产有界历史标量、refs；旧 seq/元数据不变 | 评估 readiness、把当前名称写成当时名称 |
| [events](../../../src/events.js#L52) / [store](../../../src/store.js#L403) | 事件 envelope、当时 before/after、原 seq 分页 | 只作为 S2 来源；无存储写法/schema 改动 | 回填标题、重排事件、删除历史 |
| [client](../../../client.src.js#L3950) | Workbench、useWorkbench、表单/导航/详情 | S3 共享查询状态及旧 stage/task 提示替换；S1 Story 阅读布局；S2 时间线与精确导航消费 | 自行证明有效验收、缓存跨观察权限、从失败推断 eligible |
| [locale 中文](../../../locale/zh.json) / [英文](../../../locale/en.json) | 本地化资源与客户端消息 | 各 Story 补齐 reasonKey、历史/当前与交互文字，保持键一致 | 用原 message 字符串判业务分支 |
| [client 生成物](../../../client.js) / [构建脚本](../../../scripts/build-client.mjs) | 源码 bundle | 后续客户端变化后由脚本重建；当前设计不生成 | 手改生成物或在当前任务安装依赖 |
| [core 测试](../../../test/core.test.js)、[service 测试](../../../test/service.test.js)、[client-data](../../../test/client-data.test.js) | 真实内核/SQLite、受控 Host、执行真实客户端 helper | 承接[分层验证](06-implementation-plan.md)；需要时在相应测试文件新增场景 | 为测试重写业务算法或把 VM helper 当浏览器 |

## Dependency Rules

| Rule | Allowed | Forbidden | Rationale |
|---|---|---|---|
| 业务单真源 | 写动作与 readiness 共用 engine 原职责区守卫 | client/insight/tools 独立维护准入条件 | 保持 code/details 和首拒绝顺序 |
| 身份单真源 | service 生成 actorScope；runtime 仅给 bool/unknown | payload.actor、公共 runtime kind、可伪造 managedCancel | 防止建议越权与同 revision 权限漂移 |
| 预算单 owner | service 选行；复用 tools 的纯 clip/最终序列化函数 | service/tools 各裁一遍或按不同分页返回 | 同一行集与 nextOffset |
| 导入无环 | tools 的纯序列化可供 service 使用；tools 不 import service/engine/runtime | 双向 import、新通用 manager/registry | 复用现有模块，有限技术依赖不接管业务 |
| S3/S1 | S1 调用 S3 共享消费；S3 先在旧视图交付 | S3 依赖新 S1 组件完成才可使用 | S3→S1 可增量验收 |
| S2 | insight 同页纯投影，客户端复用统一对象导航 | S2→S3→S2 的服务调用或另取全事件叙述 | 历史与当前组合而不循环 |
| JS 资源 | 请求内 Map/Set，Client AbortController/序号 | 持久权限 cache、后台读取循环、第二数据库 | 生命周期可界定，失败可局部退化 |

service 拟 import tools 的纯序列化函数仅用于精确预算；[当前 tools](../../../src/tools.js#L1)只 import contracts，因此不形成环。若实施时 tools 已新增反向 import，先以同模块纯能力的小范围重定位核对，不悄悄新增框架或改变预算 owner。

## Source Anchors

主要稳定符号：`KeystoneEngine.query/authorize/acceptRun/assertStageExit`、`assertTaskAccepted/currentTaskInput/validationPass`、`KeystoneService.handleAdmitted/response/assertChildWrite`、`KeystoneRuntime.available/cancel`、`buildInsight`、`modelText/clipBytes`、`ProjectOverview/InsightTimeline/Workbench/onNavigate`。这些均已读取，精确位置见上表；[接口稿](03-class-design.md)中列出的新名字均是拟议，不是现有导出。
