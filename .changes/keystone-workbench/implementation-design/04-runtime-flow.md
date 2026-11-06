---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "HOME 初始化、可信路由、导入和关闭时序"
---
# Runtime Flow

## Object Lifecycle

service 创建 → 首次 Root 调用准备 HOME 并打开唯一 Store → 从 project 绑定和已有 Attempt 恢复 entry/child 索引 → 收到卸载后拒绝新操作 → 通知观察者 → close runtime/drain 操作 → Store.close 一次。

## Main Sequence

1. 校验真实调用身份/请求；Root 的 requirementId 查 project 绑定，create 则核对当前 CWD。
2. 领域 mutation 在 Store 同一事务写聚合/历史/回执；新工程额外写可信 location 行。metadata 不计入用户可伪造请求。
3. Service 追加真实目录 metadata，Client 从事实派生卡片和泳道。
4. dispatch 使用 project.workspaceRoot/Git 基线；按执行根共用的entry不保存当前工程。outputRecord显式接收 record.requirementId（cold/late用原requirementId），查库内绑定取 project.dataPath/outputs；结束不自动验收。
5. 设置通过 ConfigForms → Host volatile appearance 变更，不卸载运行控制器、不搬数据。

## Failure and Rollback Sequence

导入：inspect 一致快照 → 用户选中 fingerprint → 重新 snapshot 比较 → 校验无活跃/路径/ID及请求键冲突 → 复制并核验内部 outputs 到本次独占的 HOME/.staging/<uuid>/projects/<id> → 一个目标 SQL 事务再次检查冲突并写业务/历史/回执/project/import metadata → 锁内同步 rename 发布目录 → COMMIT。锁内无 await/hash/大文件复制；发布失败自行 undo，COMMIT 失败 Store 先调用目录 undo 再 SQL rollback。stage 仅在路径/UUID/本次身份/dev/ino 验证后清理；已提交但清理失败保留成功和 warning。指纹含 schemaVersion 与三表全部原始列、确定排序；history.seq 重分配并留映射，事件JSON/ID/revision/顺序及 requests原hash/response不变，任何(session_id,request_id)碰撞拒绝。源不删。复制失败无目标事实。重复同sourceRoot+指纹返回原导入结果，不改已演进目标。源变化拒绝，旧版后续写入不自动合并。

## State Transitions

| State | Entered by | Exits to | Invariants |
|---|---|---|---|
| HOME 未开 | 首次调用 | 可用/明确错误 | 不静默回落工作区 |
| 旧数据已检查 | inspect | import/重新 inspect | expectedFingerprint 绑定逻辑快照 |
| 旧数据有受管执行 | inspect/import | 原版本结束/核对后重检 | 不形成第二控制面 |
| 写入结果不确定 | RPC 失联 | refresh / 同 key retry | 不偷偷换 requestId |

## Traceability

路径/导入对应 WB-05..06，关闭/重放/原生责任对应 WB-08；定向 host/storage/runtime tests。泳道和设置对应 WB-01..04，lane helper tests 与真实 UI 保存/回读。全部 UI 观察由 WB-07 Docker 证据承担。
