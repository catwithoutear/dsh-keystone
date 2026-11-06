---
artifact: implementation-design-detail
status: reviewed
tags: [design, implementation]
description: "派发、确认、重启与卸载时序"
---
# Runtime Flow

## Object Lifecycle

plugin apply -> Service -> 按根目录懒开Entry(store+engine) -> 从Attempt恢复child路由 -> runtime拥有handle。unload先停止接纳，abort并dispose实际handles、等terminal记录，最后关闭store；监听/工具/slots由effect释放。

## Main Sequence

```mermaid
sequenceDiagram
 participant Caller
 participant Service
 participant Engine
 participant Runtime
 participant DSH
 Caller->>Service: dispatch(task, expectedRevision, requestId)
 Service->>Service: 受信工程路由、actor、Git核对
 Service->>Engine: _reserve_attempt(childId, cwd, baseline)
 Engine-->>Service: durable attempt + inputContext
 Service->>Runtime: 绑定child到原project
 Runtime->>DSH: startActivation(cwd,parent,childId)
 DSH-->>Runtime: activation + result promise
 Runtime->>DSH: live/cold只读核对实际cwd
 Runtime-->>Caller: 已接纳Attempt，不是完成
 DSH-->>Runtime: result(stopReason, output)
 Runtime->>Engine: _settle_attempt
 Engine-->>Caller: Task submitted，等待检查
```

UI可通过服务内的 revision-change 等待（command外壳、最长30秒、AbortSignal取消）获得新快照，避免轮询Agent状态。Service的短生命周期等待者只观察，不改变事实；register-before-check避免漏变更；query/actions响应和焦点回归均刷新。超时是“仍无新事实”，不是任务失败或已完成。

## Failure and Rollback Sequence

预约后启动超时/错误：先按childId只读核对；只有明确未发起/终止证据才失败可重试；有歧义设unknown保留写责任。不得换requestId盲启动第二次。取消先记cancelling再interrupt；结果或核对结束后才释放。快速子会话可能在start返回后已无live Agent，此时读取冷session/工作目录投影，不能将live缺失误判为目录不匹配（N3）。

checkpoint：report冻结内容+证据版本 -> advance共用退出守卫 -> 策略无需确认则completed；否则pending checkpoint/waiting -> 真实用户command、严格report/version -> 再跑退出守卫 -> completed/skipped。Agent伪造user字段/重放旧批准不可放行。

## State Transitions

| State | Entered by | Exits to | Invariants |
|---|---|---|---|
| planned Task | add/update/rework | running/submitted/cancelled | 负责人、范围、依赖明确 |
| running Task | durable reserve | submitted/planned(失败) | 成功不自动accepted |
| submitted Task | 当前输入对应的结果 | accepted或返工 | 适用验收/质量与产物齐备 |
| dispatching/running Attempt | 预约/实际接纳 | terminal或unknown/cancelling | 写责任仍占用 |
| unknown/cancelling Attempt | 失联/取消请求 | 确认的terminal | 禁止重发和释放责任 |
| waiting Stage | 当前报告需用户决定 | 完成/返工/暂缓 | 后续实际依赖不可启动 |
| optional N/A Stage | skip请求生成报告 | 策略/用户放行后skipped | 不绕过选中人工节点 |

## Traceability

AC-06/14 -> context/cwd绑定 -> runtime tests；AC-18 -> 双版本报告/确认 -> core tests；AC-21/22 -> reserved child、unknown/迟到 -> runtime tests；AC-23 -> readonly Git基线/祖先关系 -> git tests。
