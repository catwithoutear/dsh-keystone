---
artifact: task-slice
status: draft
tags: [implementation, storage]
description: "HOME 单库工程绑定、只读快照导入与原生目录隔离"
---
# Slice 001: Host storage

## Objective

WB-04..06/08：默认 HOME 统一事实库，每工程独立文件路径，保留原工作目录执行约束和历史/回执。

## Scope

- Source design: design.md Storage/Legacy/Settings；implementation-design 02..06。
- Goal: Root 跨工程按可信 ID 路由，专家限原绑定；可检查/导入旧源；同目录写责任跨工程有效。
- Non-goals: 拆库、workspace模式、删除原件、改验收策略/provider/model。
- Subsystem: Host/Core/Config；Module: config/storage/store/service/runtime/tools。
- Changed surfaces: src/config.js,src/storage.js（新增）；store/engine/service/runtime/tools；index/package/check；test 的 Host/Store/路径回归。Lead 专有 scope，不改client/locale/client-data。
- Prerequisites: reviews/workbench-design-r01.md 对方案及pack READY。

## Steps

- [ ] schema2 目录/导入关联、事务HostFacts转交和摘要目录，保持原业务CAS/回执。
- [ ] 安全HOME路径、全局Store复用、可信workspace路由、原生outputs perID。
- [ ] 受限旧库一致快照与显式指纹导入、内容/映射记录、活跃/冲突拒绝。
- [ ] 公共storage工具/用户命令同实现；公开Schema Config、volatile显示偏好与readonly HOME位置。
- [ ] 更新隔离fixtures、针对路径/同ID/指纹变化/中途失败/跨工程写锁和重放的测试。

## Validation

- [ ] 小范围 real SQLite/目录/链接/Host回归；已有 service/runtime/git/core/store。
- [ ] node scripts/check.mjs + node --test；实际Host Config和UI保存交由slice003。

## Review

- Review packet: 全变更文件、定向/完整原始结果、源与目标路径/导入回执、设计偏差。
- Review owner: 非作者 Host/Core reviewer；Lead 不以自测代替独立复核。

## Rollback

旧库/输出保持不删，0.1.1归档保留。目标目录独立，不自动逆迁移新增业务事实。

## Open Decisions

- None；r01 的实质阻塞必须先关闭。
