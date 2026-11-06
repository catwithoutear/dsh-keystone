---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "按依赖排序的实现与可证伪检查"
---
# Implementation Plan

## Implementation Order

| Step | Subsystem / module | Source | Behavior | Validation | Rollback |
|---|---|---|---|---|---|
| 1 | Host / storage+store | src/storage.js,store.js,engine.js | HOME、location 同事务、导入 | 真实临时 SQLite/目录 | 旧数据保留 |
| 2 | Host / service+runtime | service.js,runtime.js,tools.js | 可信跨工程路由、输出、storage入口、关闭 | host/runtime 回归 | 回退包 |
| 3 | Config / schema | config.js,index.js,package.json | Host公开Schema与appearance | 真 Host schema/保存 | 配置 clear |
| 4 | Client / board | client.js,locale,client-data | 卡片、泳道、动作、详情 | helper + real UI | 回退Client |
| 5 | Client / settings+import | client.js | 独立页、readonly路径、导入 | 无主会话设置保存、导入点击 | 原件留存 |
| 6 | Validation / Docker | scripts+缓存+证据 | 先基线后候选，反馈修正 | BOOT/交互/截图 | stop own 容器 |

## Design-to-Code Traceability

WB-01..03 → Step4；WB-04 → Steps3/5；WB-05..06 → Steps1/2/5；WB-07 → Step6；WB-08 → Steps1..6 的原回归、复核与包资源。

## Coding Guardrails

UI 与 Host 可按稳定 metadata/schema 契约并行，不互改 scope。Docker 作者不写生产文件。包/README/分发由 Lead 最终合并。研究/设计阶段检查只记录计划，测试通过须有真实结果。若发现需改变集中数据库、导入保留、受管责任或公开 API 的实质选择，回到 design 复核后更新任务。
