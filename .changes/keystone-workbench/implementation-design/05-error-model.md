---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "存储导入、路径失败、并发与 UI 反馈契约"
---
# Error Model

## Error Categories

| Error | Result / retry | Rollback | Verification |
|---|---|---|---|
| STORAGE_VERSION / STORAGE_CORRUPT | 明确不可读，不展示空库 | 关闭新连接 | 新旧 schema/坏库 |
| 路径 symlink / 越界 | 明确路径拒绝，修正后再试 | 无业务写 | 真实目录/链接 |
| LEGACY_CHANGED | 重新检查快照 | 无目标 SQL 行 | 检查后改源 |
| LEGACY_BUSY | 先原版本结束或核对执行 | 不导入 | 四种受管状态 |
| IMPORT_CONFLICT | 不覆盖，显示冲突 ID | 整批回滚 | 相同 ID/异回执/异输出 |
| 复制失败/事务失败 | 保留原件，可复用核验文件重试 | SQL rollback | 目标写错误/中途故障 |
| STALE_REVISION / RPC uncertain | 保留草稿/精确原请求，刷新或同 key retry | 沿用原机制 | 既有回归 |
| 配置保存 false/reject | 显示未保存，读取真实快照 | Host 所有 | Docker 保存回读 |

## Idempotency

原业务 intent hash、actor 校验、receipt replay 不改。location 在同一 create 事务；legacy import 以来源 canonical root + 逻辑 fingerprint 为可重放快照身份，metadata 与整批导入同事务。已导入来源后续变化拒绝自动重合并。

## Cleanup and Partial Failure

项目复制文件均在固定 ID 目录、内容匹配才复用；保留源及已复制可恢复文件，记录责任。不删除未知路径或用户文件。close 排空完整操作再关唯一 Store。Docker 只 stop 带本任务 label 的 owned 容器，保存截图/原始 JSON 后清理。

## Logs, Metrics, and Troubleshooting Anchors

返回安全错误码/原因/工程 ID/实际路径，不输出凭据。changes 中保留命令退出码与截图，区分安装/BOOT/注册/点击/视觉。源工作区是否仍由旧版写入是显式迁移边界，不声称跨版本实时同步。
