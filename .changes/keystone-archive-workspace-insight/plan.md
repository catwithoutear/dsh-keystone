---
artifact: plan
status: draft
tags: [implementation, validation]
description: "实施与验证顺序"
---
# Plan

1. Host：config、store 目录筛选、archive 元数据、动作/事件、清库输出、service 范围与 sweep。
2. 契约/工具：`set_archived`、查询过滤、`workspaces`、移除 `flow`。
3. 客户端：目录/设置/归档横幅；删除 Flow；时间线；依赖图。
4. 测试：contracts/store/core/service/storage/project-routing/client-data。
5. 构建与静态检查；容器渲染；文档、CHANGELOG、0.8.0。
6. 独立复审与简化审阅；修复后收口。

## Validation

- [x] `npm run build:client`
- [x] `node scripts/build-client.mjs --check`
- [x] `node scripts/check.mjs`
- [x] `node --test test/*.js`（300 通过）
- [x] 容器渲染目录/归档/时间线/图/设置
- [x] 独立复审 r01（READY_WITH_NOTES；P2 已修复）
