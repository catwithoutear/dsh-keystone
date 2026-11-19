---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Object lifecycle, normal flow, failure flow, rollback flow, and state transitions."
---
# Runtime Flow

## Object Lifecycle

Service→Runtime→record→activation/run；终止与卸载由 Runtime 等待，public dispose 不能丢弃。事件监听在原生 run 句柄 finally 中退出。

## Main Sequence

验证真实输入/目录→预约（Workflow child 为 null）→创建/记录 Team task→注册本attempt公开prepare守卫→启动固定 Workflow agent()→manager捕获immutable cwd→guard在child创建前检查exact parent/cwd/pinned spawn并原样delegate→公开发布事件验证并绑定真实 child→运行时唯一 Team CAS reassign，专家 get 后确认归属不重复 claim→验证真实 cwd→等待结果和 dispose→仅 holder 结算以默认 false 参数豁免 epoch 前提，复用 coldSnapshot 全部其他检查→快照1→保存输出→快照2并比较 stamps/cursor→同步检查无驻留实例→无 await 提交 _settle_attempt→真实工程终态后执行 Team finish（仅原parent可追加terminal协调诊断，不变身份/工程结论）→任务 submitted→独立验收。Workflow dispose 吞错误，不能独自证明清理。Team CAS 冲突不抢回人工归属，已完成不重复完成。

## Failure and Rollback Sequence

调用前失败可证未启动→aborted；调用后丢失/无真实 child 证据→unknown，不释放目录。Team create 持久化不明需读原记录，不重发。绑定失败取消 holder 并等清理；未证明清理与子身份的尝试保持 unknown。回退前处理所有新模式活跃运行，绝不删工程事实。

## State Transitions

| State | Entered by | Exits to | Invariants |
|---|---|---|---|
| dispatching | 原事务预约 | running/unknown/terminal | 已保留写责任，可暂未绑定真实 child |
| running | 真实发布且 cwd 核对 | cancelling/terminal/unknown | child 身份不可更换 |
| cancelling | 保存停止请求 | terminal/unknown | 不是已停止 |
| unknown | 不充分观察 | 原恢复或明确停止 | 不自动重派/释放 |
| completed/failed | 真实结果与清理 | 既有验收 | completed 只提交待检查 |

## Traceability

所有流程对应 [design](../design.md) Normal Sequence/Failure And Recovery；验证覆盖重复请求、无事件、空结果、Team CAS、before/after publication 取消、close/cold、能力缺失/目录分流。
