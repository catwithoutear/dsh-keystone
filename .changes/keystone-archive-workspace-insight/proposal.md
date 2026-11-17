---
artifact: proposal
status: draft
tags: [proposal]
description: "方案摘要"
---
# Proposal

## Why

工程目录默认列出全部工程会让用户和 AI 都加载无关上下文；已完成工程长期占用大文件却缺少可见的归档/清理路径；洞察的 Flow 价值低，时间线与依赖图缺少可操作交互。

## What Changes

- 归档：requirement JSON 增加 `archive`；新增 `set_archived` 与内部 `_purge_archive`；目录查询增加工作区/归档/状态过滤；Host 定时器执行软清理。
- 工作区：overview 默认 `scope=workspace` 并使用会话 canonical cwd；`scope=all`、`workspaceRoot` 显式放宽；`workspaces` 汇总 registry、最近会话与项目绑定。
- AI：同步暴露查询参数和 `view=workspaces`，并在 prompt 中说明默认范围。
- 洞察：删除 Flow；时间线按天渲染 DOM 轴；依赖图默认展开 requirement+Story，点选展开、详情面板、搜索祖先展开、屏幕坐标居中，dagre 显式 nodeSize，类型化图形与主题色。
- 清理可靠性：先删文件，成功后事务写 `purgedAt`；失败不标记、下轮重试；不触碰事件触发器。

## Impact

- 数据：requirement JSON 增加可选 `archive`；不升 SQL schema；`projects/<id>/outputs` 可被软清理。
- 契约：新增 `set_archived`、overview 过滤参数与 `view=workspaces`；删除 `view=flow`。
- 客户端：工程目录、设置、项目横幅、洞察时间线与依赖图。
- 测试/文档：Host/客户端测试、README/usage/architecture/requirements/verification、CHANGELOG。

## Validation

- `npm run build:client`、`node scripts/build-client.mjs --check`
- `node scripts/check.mjs`
- `node --test test/*.js`（300 通过）
- 容器渲染目录/归档/时间线/图/设置

## Rollback

插件未发布；可整体回退代码、client 与文档。归档元数据只存在于新聚合，旧版本读取会忽略；已软清理的 outputs 不自动恢复，但事件/历史/验收事实仍保留。
