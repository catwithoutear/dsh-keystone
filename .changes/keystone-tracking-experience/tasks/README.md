---
artifact: tasks-index
status: draft
tags: [implementation]
description: "Tasks index."
---
# Tasks

## Responsibility

This directory indexes tasks child documents.

## Child Index

| path | artifact | status | order | description |
|---|---|---|---|---|
| `slice-001-s3-core-prefix.md` | task-slice | draft | 001 | S3 P1同源内核守卫与运行合同接缝，先保持旧写行为 |
| `slice-002-s2-event-source-audit.md` | task-slice | draft | 002 | S2只读核对事件生产者和历史定位字段，为P4补足来源 |
| `slice-003-s3-host-readiness.md` | task-slice | draft | 003 | S3 P2可信只读投影与同源权限及共同最终传输预算 |
| `slice-004-s3-client-readiness.md` | task-slice | draft | 004 | S3 P3原视图消费可信准入与双语状态及精确补救导航 |
| `slice-005-s2-event-history-projection.md` | task-slice | draft | 005 | P4A同页历史事件说明与受控refs的Host/Tool投影，客户端精确导航后续接续 |

## 当前执行边界

真实用户r60已确认设计，r61..66已预绑定工作区并开启三Story实施。[001内核](slice-001-s3-core-prefix.md)四文件在401全量与[两独立代码审阅](../reviews/implementation-p1-r01.md)后已r129正式Task验收；[002来源研究](slice-002-s2-event-source-audit.md)已r87验收，仅是研究。

当前[003可信读取](slice-003-s3-host-readiness.md)Taskv5已r309正式accepted代码。[r03](../reviews/implementation-p2-r03.md)完整深审12段/简化20段及索引/纠正父全部实读，r305/r306分别接受审阅物，r307/r308两缺失实例/空集完整fallback缺陷解决；原r01/r02代码退回与来源撤回/独立补查保持。作者434/434、actual native1957及两独立各49+9/57源审时身份/1758新增行边界分级，均非GUI/模型或Story验收。[004客户端](slice-004-s3-client-readiness.md)已按最终DTO/合法scope/业务facts分页与目标权限观察/rpc真实通道收敛为READY_WITH_NOTES，可由单目录唯一5文件写者managed执行；执行Task及实际派发以Keystone为准。[005事件Host](slice-005-s2-event-history-projection.md)只准备，P3后再顺序交接P4A/B，非S2必须等待整个S3交付。原11目标/57源de458504保存当时身份，r310双方终态/报告齐后释放后续既定实施冻结，不把旧check当新Client工作树证明。后续P3..P6继续按已审设计切片；三Story仍active/需重评，整个功能未完成。Timeline: tree-31d1ab37436f023f；Keystone/Team为执行和验收事实，原13项设计/评审源不改写。

[原型目录](../evidence/story-overview/)的14项布局警告由lead负责：它们是已审方案引用的既有原型/截图/验证来源，当前保留原路径和字节，不为清警告移动或删除；不把原型当新功能渲染证据，不宣称严格零警告。任务文档和索引描述必须一致，改写后重新验证。

Gate decision: READY_WITH_NOTES — P1/P2 Host代码分别r129/r309 accepted，两独立r03审阅交付已r305/r306接受、两缺陷已r307/r308解决；P3合法DTO/取数/权限观察/旧真实命令消费已按最终源码收敛，可managed派唯一5文件Client写者。P4A仍准备，P3后共享接缝顺序交接。原型14布局警告具名保留，普通审阅/本地回归非候选GUI/模型，Client新审阅/真实渲染/Story及整体交付未完成。
