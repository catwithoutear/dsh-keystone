---
artifact: review-round
status: reviewed
tags: [review]
description: "原生执行与可信入口初审：保留阻塞和修复证据"
---
# Host Code Review Round 1

## Decision

初审 `NOT_READY`。runtime-scout 独立执行反例确认 P1/P2/P3；不得将初审改写成从未发现问题。修复后 Host 29 个组合测试通过，最终独立复核由 recovery-reviewer 承担，结论另记 r02。

## Scope and Evidence

完整 Host 入口、service/runtime/Git/tools、相关 contracts/engine 与实际消费者。原始 source 材料保留在 materials。恢复后固定范围见 [r02 源快照](materials/host-code-source-r02.json)。源码身份校验只证明字节来源，不证明语义。

| ID | Severity | 原问题 | 已实现处置与回归 |
|---|---|---|---|
| P1 | P1 | dispatch 在异步前置校验前仅检查一次 closed；卸载可先关库，随后发布无拥有者 child | 接纳时登记整个操作/controller；reserve 前再检；卸载 abort/等待 launches/所有 Service operation 后关库。用 gate 复现旧实现失败，再验证卸载期间不预约、不启动 |
| P2 | P1 | reserve 后、实际调用前的明确取消被永久记 unknown | 保存 invoked 事实；未调用原生时可确认 aborted，已调用但不明继续 unknown。回归断言 nativeStarts=0 且可建立新尝试 |
| P3 | P1 | 冷恢复只取一次 idle 和第一条 turn/end；观察期间的新 turn 可被误当已结束 | 仅旧 runtimeEpoch、无 live identity、被动 forest 无运行/queue/pendingInput、末条实际 turn/end 与 cursor 对齐、输出保存前后快照一致才同步 settle；同进程丢句柄保持 unknown。新 turn/落盘后复活保留候选输出、责任和原因 |
| N1 | P2 | 工具缩略 fallback 的 entity 仍带完整 inputContext，可超过约定大小 | fallback 只含有限标量元数据/缩略目录，按实际 pretty JSON 字节检查，最终文本只序列化一次；大多 Story/控制字符与大实体回归 |

## Additional Lifecycle Corrections

原生 result Promise 拒绝也释放其确切句柄；清理失败保留拥有者并明确报错，不在无法证明结束时关库。明确停止 unknown 且真实 parent 可用时，调用原生 drainChildren 并等待释放；请求本身不等于终止。普通 fork 的 parentSession 仅是历史血缘，根身份使用 agents.roots，不把它误当专家。

## Validation and Limitations

Node 24.21.0 的 Host/Git/Service 指定三文件最新独立/Lead 执行均 29/29。真实 SQLite 与临时 Git/worktree；native 模型边界为可控替身。DSH live 契约另由 Inspect 核对；这不是 GUI 实际点击或真实模型执行证明。
