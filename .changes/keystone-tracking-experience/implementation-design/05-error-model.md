---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Error contract, retry, rollback, idempotency, and observability model."
---
# Error Model

## Error Categories

| Error | Source | Caller-visible result | Retry | Rollback | Verification plan / evidence |
|---|---|---|---|---|---|
| INVALID_INPUT / NOT_FOUND（请求scope） | 新view输入、stage/task所属、未知目标 | 原ok=false信封与准确ID | 修正输入后重读 | 无业务写 | V-05 |
| NOT_LEADER / FORBIDDEN / USER_ONLY | 可信actor/binding/原用户通道 | action.actorAllowed=false与authorityReason；入口越权则失败 | 身份改变后重新请求，不覆盖actor | 不创建commandId | V-03 |
| 运行事实不可取得 | runtime只读快照 | actorAllowed=false，authorityReason明确“尚未核对” | 新请求取新事实 | 不伪装已确定拒绝或停止成功 | V-03 |
| DEPENDENCY_UNMET / CHECK_FAILED / STALE_EVIDENCE / STAGE_BLOCKED | 已覆盖同源业务前缀 | blocked + 原code/稳定reasonKey/参数/refs，firstOnly=true | 修复后刷新可出现下一项 | 不修改旧accepted或证据 | V-01/02 |
| STALE_REPORT | freshReport/退出合同 | 缺report是业务blocked；旧版本附当前/报告版本 | 真实重报后读取 | 不拿旧report替代 | V-02 |
| WORKSPACE_BUSY | active attempt/本地已有责任 | blocked及精确attempt入口 | 显式cancel/reconcile后刷新 | unknown/cancelling不释放 | V-03 |
| needs_input | 首个缺decision/checks/选择集合/人工文字的边界 | requiredFields+原表单，尚未运行后缀 | 用户实际提交走写端 | 无默认approved/accepted/全部通过 | V-02 |
| needs_host_check | Git、真实目录/祖先、跨工程锁、停止观察未执行 | hostChecks列出待核对项 | 显式写/运行时检查 | 查询不标integration stale | V-02/03 |
| 内部NOT_FOUND / STORAGE_CORRUPT / 非预期异常 | 必需引用闭包/Store结构/非业务缺陷 | ok=false，保留原code/details与可定位诊断 | 修复来源后显式重读 | 不catch-all成blocked/eligible | V-04 |
| INPUT_TOO_LARGE | 单行/外层无法满足128KiB | 明确失败，不给不完整建议 | 缩小scope/更精确查询 | 不删阻塞伪造eligible | V-05 |
| STALE_REVISION / BASELINE_CHANGED / PROVIDER_UNAVAILABLE等实际写拒绝 | 读后状态/身份/Host改变 | 原写错误，保留草稿和旧观察 | 按原重基/回执规则 | 不把eligible当预约 | V-02/03/08 |
| UNKNOWN_ACTION / INVALID_INPUT（旧Host新view）或未知schema | 新Client对旧Host | 建议暂不可用，原业务入口保留 | 刷新/匹配版本后再读 | 不退回本地准入猜测 | V-05/08 |
| 历史ref missing/legacy/未知type | 事件可选引用、原字段不足 | 原type/id/seq回退；当前名另标 | 用户可打开事件/已有查询 | 不丢历史行、不补写过去 | V-06/07 |
| 传输/abort/迟回 | RPC/Client生命周期 | abort丢弃；失败保留旧结果标过时 | 显式刷新 | 不清成果、不覆盖新请求结果 | V-08 |

表内 needs_input/needs_host_check 是business状态，不是新KeystoneError代码。新reasonKey按守卫具体分支在中英资源中配对；不要依赖原message字符串分支，也不要把所有同码原因合并。运行事实unknown使用明确的不确定原因，不冒充可证明的FORBIDDEN。

## Idempotency

读取不产生 requestId、requests行或回执；同一输入快照重算应除generatedAt外一致，但外部runtime事实可能在同revision变化，因此不承诺跨时刻字节相同。无持久缓存或读结果回写。

写入仍是[既有事务](../../../src/store.js#L417)的session/requestId幂等与CAS。用户点击带读取revision，未知结果保留同一requestId追查；STALE_REVISION后先读事实再决定新的业务意图，不自动新key重发。读取失败可显式重试，不会启动模型或重复工程业务意图。

## Cleanup and Partial Failure

业务读取中的局部缺陷不能伪造成更宽松结果：必需引用损坏导致本次readiness失败，不给其它行拼凑“完整成功”。界面仍可通过已有requirement/detail浏览已存成果；建议区和成果区分开退化。历史事件可选引用缺失不等于当前聚合损坏，允许该事件局部回退。

请求内memo和索引自然释放；Client取消请求、卸载和切工程时abort并增加generation，迟回丢弃；焦点节点被删除时回到稳定标题。无新后台定时器、长期句柄或cleanup服务。

0.7.6已有Team收尾pending/coordinationError不由本读取清除。Workflow null child或丢holder依然按原native协议unknown；查询不能主动CAS Team或把Task升级accepted。并行caller-scope修复不由本包“兜底”重新实现。

产品回退只撤新投影/消费和对应纯函数提取，恢复旧写端检查次序；不改SQLite版本、不删除事件/旧criterion/attempt/成果。不允许通过回滚隐藏未停止执行。

## Logs, Metrics, and Troubleshooting Anchors

错误定位保留requirementId/revision、query scope、目标type/id、code/reasonKey、必要refs与已有detail query。内部损坏可记录引用路径；不输出完整聚合、原生handle、凭据或全before/after。generatedAt不是业务版本，readiness不追加domain event。

预算诊断记录两种最终序列化字节数、返回行数与nextOffset；结构诊断标明请求目标缺失、内部必需引用缺失或历史可选失链。长refs截断必须附total/truncated与详情入口。reasonKey中英覆盖由原静态检查和新增合同测试核对。

不新增指标系统或延迟SLA。[性能计划](06-implementation-plan.md#validation-matrix)记录大聚合、深依赖的时间/内存测量；尚无实现/测量证据，不以16MiB上限或分页limit推断O(limit)。
