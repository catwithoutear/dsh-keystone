---
artifact: implementation-design-detail
status: reviewed
tags: [design, implementation]
description: "错误、幂等与有界数据规则"
---
# Error Model

## Error Categories

| Error | Caller-visible result | Retry / recovery | Verification plan |
|---|---|---|---|
| INVALID_INPUT / UNKNOWN_ACTION | 指定字段或动作 | 修正参数；无副作用 | contracts负向测试 |
| STALE_REVISION | 附currentRevision | 重新读取，不静默覆盖 | 双写CAS |
| IDEMPOTENCY_CONFLICT | 同键异参 | 纠正错误意图；不自动换key | receipt测试 |
| FORBIDDEN / USER_ONLY / NOT_LEADER | 准确边界 | 使用真实用户入口/移交 | 伪造actor/旧leader测试 |
| DEPENDENCY_UNMET / CYCLE / STAGE_BLOCKED | 明确标识与原因 | 满足前置/修正图 | 图/阶段测试 |
| MISSING_ARTIFACT / CHECK_FAILED / STALE_REPORT | 缺失项/版本 | 修正证据/重汇报 | 负向完成测试 |
| WORKSPACE_MISMATCH / WORKSPACE_BUSY | 目录/分支/责任冲突 | 重绑/等待真实结束 | real Git+运行测试 |
| PROJECT_NOT_OPEN | 子会话未恢复原工程绑定 | 在原工程重新打开 | worktree跨cwd路由测试 |
| BASELINE_CHANGED | 原/现目标版本 | 重排集成/重验 | Git目标变化 |
| STORAGE_VERSION / STORAGE_CORRUPT | 不重置数据 | 备份/使用兼容版本 | 高版本/损坏测试 |
| INPUT_TOO_LARGE | 有界拒绝，不提交半状态 | 外部产物引用 | 边界测试 |

## Idempotency

授权/动作白名单先于回执读取。key绑定可信session+requestId；canonical hash仅包含action/requirement/data及actor身份，排除传输AbortSignal与expectedRevision（后者是新提交的并发前提，不是业务意图）。同键同业务意图即使客户端刷新了expectedRevision仍返回原回执；只有未提交的新意图检查CAS。成功回执与状态/审计同事务。内部事件key包含attempt与具体语义事件：首次running、一次cancel意图、一次reconcile观察、唯一terminal settle，不能只用attempt+API名；不同状态变化/不同观察不得误用同一key。重复派发返回原Attempt当前事实，不再次调用runtime。cancel/reconcile 在原 requests 同事务保存原 action/data/可信 actor 的接纳快照；cancel 同时落 cancelling，reconcile 冻结候选 Attempt IDs。相同 key 仅回原接纳快照，新 key 才新一轮效果，CAS 仅约束首次接纳。接纳后、外部调用前中断只能证明意图已保存，不证明停止/观察送达，责任仍保留；恢复时查询真实状态或显式用新意图请求效果，不自造 exactly-once。外部接纳歧义不承诺exactly-once，保持unknown。

## Limits and pagination (N1 / N2)

- overview/history：offset非负、limit默认50最大100；返回total/hasMore/nextOffset，UI提供加载更多。不静默截断为完整目录；dispatch context全局边界超过可用上限时拒绝并要求精简，不只传Story名称。
- 公共请求JSON最大1MiB；单个普通文本字段最大64KiB；单聚合序列化最大16MiB。超过限制事务回滚并返回INPUT_TOO_LARGE。
- 原生执行完整输出写入工程自有 `.keystone/outputs/<attemptId>-<sha256>.json`，文件写入完成后登记SHA-256及URI；内联摘要最多32KiB，附originalBytes/truncated标记，完整成果不丢。保存失败不能把Attempt标成功，保留unknown/诊断等待核对。
- 不将大小界限说成吞吐/容量承诺。Git进程有超时与maxBuffer；禁止用户任意shell命令进入此路径。

## Cleanup and Partial Failure

数据库只做同步事务；Git/运行在预约前后明确边界。未知状态持有写责任；stop请求非完成。查询lease在finally释放；插件停机等handles、异步记录后关库。测试临时资源只在创建它的进程内使用并finally清理，不依赖跨bash的/tmp。

## Logs, Metrics, and Troubleshooting Anchors

审计含真实actor、action、对象、revision、reason；Attempt含child/parent/project/cwd/baseline/stopReason。UI明确未跑/失败/N/A、未知和待用户，按accepted/total解释进展。首版无额外telemetry网络发送、无自造百分比。
