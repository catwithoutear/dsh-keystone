---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Error contract, retry, rollback, idempotency, and observability model."
---
# Error Model

## Error Categories

| Error | Source | Caller-visible result | Retry / rollback |
|---|---|---|---|
| 缺可选能力/cwd 不适用 | 路由 | 原 spawn + 明确原因 | 不改配置 |
| Team create/flush 不明 | 原生 Team | 无模型启动；保留关联/诊断 | 读 list/get，不重 create |
| 未知发布/child 不符 | Workflow/绑定 | unknown / RUNTIME_UNCONFIRMED | 等清理/真实核对，不重派 |
| 模型普通失败/null | Workflow 结果 | failed，不接受 | 确认终止后下一尝试 |
| 已发取消 | holder.dispose | cancelling，真实结果后终态 | 不将请求送达当成功 |
| CAS 过期 | Store/Team | 原错误 | 回读后按原意图，不能新 requestId 蒙重试 |

## D1/D2 Correction Contracts

D1：只有本地prepare守卫在首次delegate之前拒绝，才有已证无child创建的事实，可以aborted/自有Team清理；之后不明仍unknown，不换路线二次启动。alias注册后每条出口注销，原spawn永不注销；继承的manager负责continuable冷恢复。

D2：首次确定终态在同一事务保留原错误并附精确人工pending通知；纯formatter见contracts。live Team明确CAS成功/可证同目标后只删除该精确行，missing/failed不误清。cold不自动写Team，由当前leader协调用户回原parent核对/收尾；旧历史terminal不回填。late/replay不复活已清通知，unknown不伪造终态。该默认责任覆盖settle提交后finish前退出窗口。

## Bounded Diagnostic View

R2-D3：contracts纯mergeCoordinationError统一限定Engine首次pending及adapter后续合并为64KiB UTF-8；优先完整pending和最新原生code/message的有标记16KiB摘要，旧视图超预算在字符边界裁剪并加attempt/history/events/回执before/after锚点。旧全文仍在不可变历史原始记录，Tool摘要可省略。真实history业务查询与ASCII/多字节回归证明原文保留；无需新增字段/限额/队列。

Runtime.finishTeam仅包住已证明停止并已同步提交确定终态后的协作/诊断记账；失败保留pending、记录宿主错误，不转成cleanupFailure或保留已停止holder。停止证明、输出保存及工程终态提交失败不在此例外内。

## Idempotency

原 dispatch requestId 先重放已有 attempt。每个 run/team/child link 的请求键固定，一旦绑定不能更换；不把同键不同事实覆盖。Team 无全局幂等键，预约 attempt 唯一描述标记用于不明结果回读。

## Cleanup and Partial Failure

只有本次自动创建、未被人工修改的 Team task 可清理；unknown 不清理，不能将失败标 complete。Workflow 实现吞 child 清理异常，所以即使 dispose fulfilled，也须 holder-only 复用既有 coldSnapshot 双核对；缺证据、驻留/队列或事实变化保持 unknown。普通冷恢复不豁免 epoch。dispose/result 拒绝仍保留 Runtime record/unknown，close 不假装成功。未绑定 child 的冷记录无法据空 ID 调原生中断。Team reassign/finish CAS 冲突仅回读分类：同目标已实现则不重发；人工改派、删除、重开或编辑保留诊断，绝不抢回。get/list 只证明 Team 记录可见，不能将 flush 不明升级为已持久化。

## Logs, Metrics, and Troubleshooting Anchors

现有 attempt 查询返回 mode、run/task/child 引用和 coordinationError；错误附原生 code，领域事件追加关联动作，不引入指标系统。新测试分别证明 no duplicate、unknown 保留责任、Team 状态不改工程验收。
