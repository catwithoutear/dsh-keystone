---
artifact: requirements
status: draft
tags: [requirements]
description: "归档、工作区范围过滤与洞察重做的目标与验收"
---
# Requirements

## Goal

让工程目录只显示用户当前关心的工程，让已完成工程可以低成本归档和回收大文件，让 AI 查询不再默认拉取全部工程，并让洞察的时间线和依赖图真正可操作。

## Functional Requirements

1. 已交付/已取消工程可归档；归档默认隐藏且只读；可取消归档。归档到期可按设置软清理 outputs 大文件，记录、事件、历史与验收证据保留。
2. 从会话进入 Keystone 时，工程目录默认只显示当前会话工作区工程；支持当前/全部/指定工作区、归档状态、工程状态与文字过滤。
3. `keystone_query view=overview` 默认按调用会话工作区收窄并排除归档；支持 `scope`、`workspaceRoot`、`archive`、`status`；`view=workspaces` 返回候选工作区。
4. 洞察删除“流动”；时间线按天展示为横向轴并可展开事件详情；依赖图节点可点选、层级展开/收起、查看详情、居中，使用不同图形/颜色与动画，并保留无 G6 时的回退。

## Non-goals

- 不硬删除工程聚合/事件/历史；不实现归档工程的跨设备迁移。
- 不做全文跨页搜索；文字搜索仍只过滤当前已加载页。
- 不引入新的 runtime 依赖，不改 DSH 源码。
- 不自动归档工程（归档仍是显式动作）。

## Acceptance

- `npm run verify` 通过；新增/更新测试覆盖归档状态机、清理边界、工作区筛选、契约、存储删除与客户端纯函数。
- 容器渲染显示：目录默认当前工作区、归档筛选与只读横幅、设置清理字段、时间线日期轴、依赖图多图形与展开全部。
- `view=flow` 返回 `INVALID_INPUT`；`client.js` 不再包含 FlowView。
