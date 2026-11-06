---
artifact: implementation-design-detail
status: reviewed
tags: [design, implementation]
description: "冻结前实现约束及自检"
---
# Constraints and Self Check

## Constraints

| Constraint | Applies to | Enforcement or review check |
|---|---|---|
| 一个业务权威 | 所有入口 | 同engine动作、无任意set_status、user-only白名单 |
| 内容与证据版本分开 | 验收 | 稳定subject version，报告/确认双绑 |
| child回原工程 | runtime/service | 预约持久原根与child绑定；未知子会话不另开库 |
| 原生运行不等验收 | 全栈 | Task submitted/accepted区别，停止与写责任分开 |
| 无私有运行依赖 | 发行 | 标准库/公开ctx，无上游绝对路径 |
| 有界输出和可续页 | 查询/执行 | N1/N2边界测试，完整输出落盘 |
| 快速child冷核对 | runtime | N3用session evidence，不将无live判失败 |
| 可逆本地交付 | 安装/Git | 插件管理批准；不merge/push/delete工作区 |
| 现有GUI是唯一目标 | UI | 不起新server，不用mock渲染补证 |

## Self Check

| Check | Result | Evidence | Follow-up |
|---|---|---|---|
| 需求到步骤完整 | planned | 06映射AC-01..25 | 分片测试逐项兑现 |
| 稳定锚点 | satisfied | 02/03文件和export声明 | 实现时核对 |
| 计划/证据分开 | satisfied | 所有测试明示planned | 写入任务结果 |
| 文档完整性 | pending validator | tool生成前置/索引 | 冻结前运行官方validator |
| 无循环依赖 | satisfied | 02单向图 | 代码检查 |
| 无无界catch-all | accepted tradeoff | engine是单工程状态所有者，外部IO分离 | 随review检查函数职责 |
| Subsystem/Module区分 | satisfied | 工程、运行、交互与文件映射 | 不拆网络服务 |
| 所有core类有文件/测试 | satisfied | 03责任表、06步骤 | 执行后补结果 |
| 失败与回滚明确 | satisfied | 04/05 | 负向与清理测试 |
| 可增量验证 | satisfied | 06命令 | 每片最小命令后总体验证 |

## Readiness

方案READY_WITH_NOTES；实现pack待独立检查。没有N/A的关键生命周期/错误文档；不因文件已创建就认定ready。
