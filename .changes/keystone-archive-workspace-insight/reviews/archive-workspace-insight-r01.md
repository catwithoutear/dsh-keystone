---
artifact: review-round
status: reviewed
tags: [review]
description: "0.8.0 归档/工作区范围/洞察重做的独立代码复审"
---
# keystone-archive-workspace-insight Review Round 1

## Decision

**`READY_WITH_NOTES`。** 无 P1；独立复审提出的 P2 1–4 已修复并有测试/重渲染证据，P2 5 是本轮复审记录缺失，已由本文关闭。P3 中 9–15 已修复或改写；仍保留的已知覆盖缺口见文末。结论只覆盖源码、测试、静态检查和容器渲染，不替代真实 desktop 窗口或真实模型执行。

## P2 Findings and Disposition

| # | Finding | Disposition |
|---|---|---|
| 1 | 重新归档继承旧 `purgedAt`，导致再次清理被跳过 | 已修复：`set_archived(true)` 重置 `purgedAt:null`；`test/core.test.js` 覆盖 unarchive → re-archive → `purgedAt=null` |
| 2 | 归档工程只有原 leader 能取消归档，新会话无恢复路径 | 已修复：归档状态允许真实用户命令 `set_archived(false)` 与 `transfer_leader`；core 测试用另一 user 会话执行恢复 |
| 3 | `workspaceRoot` 只 `resolve` 不做 canonicalize，相对路径经 `resolve` 被静默接受 | 已修复：先拒绝非绝对路径，再用 `realpath` 规范化；`view=workspaces` 候选也规范化；project-routing 测试覆盖 symlink 与相对路径 |
| 4 | 依赖图 fit/center 读取不存在的 `node.style.size`，实际未生效 | 已修复：引入 `GRAPH_NODE_SIZES` 作为 node size 与 fit 的同一来源；容器内重新渲染确认展开后图居中 |
| 5 | 验证记录声称有独立复审但当时没有记录 | 已修复：本文即 r01；`docs/verification.md` 与 `plan.md` 引用本文，不再提前声称 |

## P3 Findings and Disposition

| # | Finding | Disposition |
|---|---|---|
| 6 | 绑定子会话可列出所有工作区 | 已修复：`view=workspaces` 对 binding 返回 `FORBIDDEN`；新增 service 测试 |
| 7 | 归档/清理测试缺口 | 部分修复：新增 re-archive、真实用户恢复、事件映射、child workspaces、symlink/相对路径、活动执行归档 `WORKSPACE_BUSY`；清理失败重试与 `expiresAt` 仍缺专门用例 |
| 8 | 0.8.0 验证文字与种子不一致 | 已改写：三阶段模板、单日事件轴的实际截图范围、未执行画布点击 |
| 9 | “只删大文件”与删除整个 outputs 目录不一致 | 已改写为“删除工程输出目录（执行/产物文件）” |
| 10 | 只有归档工程时“Clear filters”无效 | 已修复：空状态优先提供“纳入归档工程”，再提供工作区/清除筛选 |
| 11 | 会话变化重复拉取 overview | 已修复：移除 reset 中的第二次 `loadOverview`，保留筛选 effect |
| 12 | `sweepArchive` fire-and-forget 可能未处理拒绝 | 已修复：清理主体外层 try/catch 与定时器 `.catch` |
| 13 | `cancelled` requirement 状态无当前动作产生 | 已记录为 legacy/import-only；保留读取与归档兼容，不在本版新增取消需求动作 |
| 14 | `_purge_archive` 写入未声明 `purgeReason` | 已删除该字段；理由仍在事件 payload |
| 15 | README 指向 0.7.0 渲染证据 | 已改为 0.8.0 节 |

## Remaining Gaps

- 真实鼠标点击已由 `test/browser/insight-graph-click.mjs` 覆盖（11→12→11）；拖拽/缩放/居中未单独断言。
- 活动执行中的已交付工程归档拒绝已由 service 测试覆盖（注入 running attempt → `WORKSPACE_BUSY`）。
- 未模拟清理删除失败；失败不写 `purgedAt` 的路径由代码审查确认，缺自动化用例。
- 未验证真实 desktop Electron 窗口、暗色/中文/多宽度布局与真实模型执行。
