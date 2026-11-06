---
artifact: proposal
status: reviewed
tags: [proposal, plugin]
description: "独立 bundle、事务内核和原生执行适配的最小闭环"
---
# 首版方案提议

## Why

现有会话与 Notes 任务功能不维护 Story 边界、独立工程验收与版本化确认，需要独立的交付事实记录。

## What Changes

用户在 Keystone 工作台选择真实工作区与验收模式，建立需求和有明确边界的 Story。Teamleader 用同一组确定性操作规划、派发、检查和交付；界面读取相同的持久事实。任务正常返回只进入待验收，不放行后续质量门槛。

## 选择与理由

1. 使用 Host 原生 Service/commands/tools 加 Client React Slots，不改宿主、不架设另一个 Web 应用。
2. 使用 Node 内置 SQLite 保存每需求事务聚合、幂等回执与追加审计。宿主 storageDomain 的 KV 没有跨对象事务契约，不能直接满足 Attempt 预约、状态更新和审计原子性；不为 SQLite 引入 native npm 依赖。
3. 使用当前原生 spawn Subagent 后端，并继承宿主模型配置，不更换模型/provider。不另造调度服务，不把 DSH Teams 的完成状态复制为工程完成。
4. 默认提供五类活动：需求范围、共享设计、Story 实施、Story 验证、需求交付；模板为可替换 JSON，支持有原因的阶段裁剪。
5. 首版集成负责排队、检查真实 Git 来源/目标与验证证据，不自动 merge/push。已有 worktree 可绑定，不自动切换 Teamleader 目录或删除目录。

## 挑战与取舍

- 纯配置或复用 Notes 不能表达版本化确认、业务验收和独立 Story，因而需要业务内核。
- JSON 文件原子替换能做单快照，但请求去重、并发 CAS、历史和多需求写预约需要数据库事务。采用运行时标准库是最先满足安全底线的层级。
- SQLite 单聚合更新避免跨表实体映射与 ORM；适用于首版本地工程，不宣称无限历史或分布式吞吐。查询需分页，结果需明确截断。
- 通用 Subagent 已支持 cwd、父身份和结果；仅补充受管 Attempt 预约、业务上下文和核对，不复制运行时。
- 单一主会话绑定与显式移交防止旧 Teamleader 改写计划；用户决定是独立权限，不接受请求中的自报 actor。

## Impact

新增独立仓库文件，不修改 DSH/Notes 或上游仓库。运行时只写当前工程的 `.keystone/`，Git 检查为只读。未承诺已测试的 DSH 版本以外兼容性。

## Validation

验证分为内核、临时 Git 工作区、宿主契约、发行清单和真实 GUI。若现有浏览器不可控，保留视觉验证缺口，不起替代服务或模拟界面。

## Rollback

禁用/卸载 bundle 即停止入口与工具；保留 SQLite，不自动删除事实；schema 新于插件时失败关闭。
