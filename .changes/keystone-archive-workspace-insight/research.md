---
artifact: research
status: draft
tags: [research]
description: "现有实现约束与 UI 实测"
---
# Research

- `store.directory` 原只按 id 分页，overview 在 service 中覆盖为 HOME 全量目录；`projects` 表已保存 `workspace_root`，可直接 JOIN 过滤。
- requirement 聚合是 JSON，增加 `archive` 不需要 SQL schema 升级；事件为 append-only，因此不能硬删除事件。
- `ProjectStorage` 已有真实目录/符号链接校验，可复用来只删除 `projects/<id>/outputs`。
- 客户端 `useWorkbench` 已有 abort/sequence/epoch 机制；筛选应复用同一加载入口，避免另建旁路。
- G6 5.1.1 的 dagre 布局默认 `nodeSize:[0,0]`，必须显式传 `nodeSize`，否则大节点重叠；`getViewportByCanvas` + `translateBy` 的屏幕坐标语义已在容器内实测。
- 容器内 `fitView`/`fitCenter` 的平移结果不可靠；最终使用 `getViewportByCanvas` 计算屏幕包围盒，再按屏幕 delta 平移并缩放到容器。
- 容器预览弹层会遮挡 Keystone，验证脚本需点击 Continue/Close 而不能按 Escape（Escape 会关闭面板）。
