---
artifact: evidence
status: draft
tags: [evidence]
description: "Story 7 弹窗焦点与表单反馈"
---
# Story 7 证据（弹窗、表单与微交互）

## 改动

- 编辑弹窗打开后焦点进入**首个可用字段**（input/select/textarea），不再是对话框容器本身；容器仍为 tabIndex=-1 的兜底焦点。
- Tab 陷阱与 Esc 关闭保留：`editorKeyDown` 在首尾节点间循环；Esc 走 `discardEditor()`（未提交时确认丢弃），关闭后由 `opener` 还原焦点到触发按钮。
- 表单底部新增**可见禁用原因**（`ks-form-blocked`，`role=status`）：保存中 / 只读 / 未解决请求 / 上下文已变 / 版本过期，与按钮 `disabledReason` 同源。
- 版本冲突继续使用 `stale && Note` + `rebase` 按钮，草稿字段保留；`reduced-motion` 规则沿用全局 CSS（无弹窗/页签动画）。
- 记录页详情弹窗沿用既有 Tab 陷阱与焦点归还。

## 门禁

| 检查 | 结果 |
|---|---|
| `build-client` | 通过，`client.js` 1,796,363 字节 |
| `check.mjs` | 通过 |
| `node --test` | **285 通过，0 失败** |

## 渲染/核对

- 代码核对：`editorPane` 聚焦逻辑（首字段）、`editorKeyDown`（Esc + Tab 循环）、`opener` 归焦 effect、`ks-form-actions` 可见原因行。
- 弹窗截图未纳入容器矩阵（需真实打开表单）；焦点行为以代码核对为准，留待 Story 8 键盘走查复验。
