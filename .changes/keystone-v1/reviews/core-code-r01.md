---
artifact: review-round
status: reviewed
tags: [review]
description: "事务内核独立初审：五项缺陷及其反例和处置"
---
# Core Code Review Round 1

## Decision

ui-engineer 作为非作者完成八个核心目标及必要调用方的十维普通审查，初审 `NOT_READY`。C1–C5 的实际 Engine + 内存 SQLite 反例均被 Lead 接受。作者执行中断后 Lead 接回修复；新独立复核另记 r02，不以单测通过自动关闭审查。

## Scope and Identity

engine/store/contracts/templates/errors 与对应 core/store/contracts 测试，必要 service 消费者及完整设计 pack。原 [快照](materials/core-code-source-r01.json) digest `9729434d1877e78935b9ca675983e6e2735e63ae4f3a552988054b895cb4c3d8`。八个目标在初审期间未变；service admission/drain 后 source-check 明确 SOURCE_CHANGED，补读新 service 后得到 stdout 身份 `31dbf60be4fee465c7a82bbd0ddb68a03a0b6db38c7cd3ab43ce8797455a62e6`。不是空 diff 审查，也不把 source-check 当语义证明。

## Findings and Disposition

| ID | Priority | 已复现问题 | 当前修复与必要性 |
|---|---|---|---|
| C1 | P1 | Task v2 已验收，但汇报只引用 v1 产物仍可经用户 checkpoint 放行；同 Task 版本失败/中断重试混入旧输出 | currentArtifact 核对任务版本、返工轮次、Attempt ordinal/状态；report/exit 核对实际 submittedArtifactIds。失败输出历史保留但不可适用；明确复用须新登记当前引用 |
| C2 | P1 | 全局 goal/shared v1→v2，当前共享任务旧输入成功仍被自动提交 | 对未结束共享活动任务标重评；currentTaskInput 核对其整体/共同约定版本。历史已结束共享活动不一律重做；明确未受影响 Story 继续 |
| C3 | P1 | 合法 scope→Story implementation→shared review→Story validation→delivery 被强制所有 Story 先完成而死锁 | 模板显式 requiresStoriesCompleted，自定义缺省 false，默认仅 delivery=true；overall deliver 始终检查必需 Story 完成。finalStages 采用跨共享节点的真实可达关系 |
| C4 | P1 | 4,954 字节、59 节点合法双菱形 DAG，add_story 同步事务超过 1.5 秒预算 | 模板祖先迭代遍历用 Set 去重，空 Story 祖先展开也去重；不新增图框架。旧反例超时，修后同预算实际通过 |
| C5 | P2 | 返工 Source.validation 误伤只依赖其已完成 implementation 的 Consumer | 按实际 stage 前置、命名里程碑、完整 Story 及 task 依赖反向可达传播，不再按 Story 一概扩散 |
| N1 | P3 | SQLite 审计触发器自动 rollback 后，第二次 ROLLBACK 掩盖原异常 | 清理 rollback best effort，重新抛原异常；真实 RAISE(ROLLBACK) 验证事实、审计、回执均无半状态 |

## Coverage and Comparison

十维：行为（C1/C3）、兼容/迁移（schema1 与未知/高版本拒绝）、数据/持久（事务与 C1/N1）、并发/生命周期（C2/C5）、安全/身份（唯一入口构造 actor 与白名单）、性能（C4）、运维/可观察（原异常）、文档/测试、操作级复用和工程习惯均审查。SQLite 原生事务不能替代当前授权、稳定意图回执与原子审计；单 revision 不能替代内容/证据版本；JSON.parse 不能替代严格 schema。现成 Map/Set 足以取代重复子图遍历，不引依赖/ORM/调度框架。

## Validation

原审执行 54 个核心子集通过仍发现上述缺陷；原五项共 10 个反例修复前 0/10，修后全通过。Lead 最新完整套件 105/105（包含 host-fixtures 的模块项），静态发行/双语一致性通过；DAG 用隔离子进程、有超时与退出码，不冒称任意规模性能。后续以 r02 源快照和复核结论为准。
