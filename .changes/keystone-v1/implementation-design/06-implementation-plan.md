---
artifact: implementation-design-detail
status: reviewed
tags: [design, implementation]
description: "依赖有序实现和可执行验收映射"
---
# Implementation Plan

## Implementation Order

| Step | Subsystem / Module | Source anchors | Behavior | Validation | Rollback |
|---|---|---|---|---|---|
| 1 | 工程内核/事务 | store/engine/contracts/templates/errors | 建项、Story边界、三策略、依赖、证据、版本、恢复事实 | node --test test/core.test.js test/store.test.js test/contracts.test.js | 禁用bundle，保留schema1数据 |
| 2 | Host/原生适配 | service/runtime/git/tools/index | 可信actor、原工程路由、预约/执行/取消/核对、Git事实 | service/runtime/git测试，单次真实最小执行 | 停止handles后禁用 |
| 3 | 用户工作台 | client/locale/icon | Notes式入口，表单/全貌/报告/用户决定/历史 | JS静态、locale对称、live Slots；现有浏览器可用则真实视觉 | context释放移除入口 |
| 4 | 集成发行 | package/patch/scripts/README/docs | 完整闭环、发行文件清单、安装与限制 | node scripts/check.mjs + node --test + pack文件检查 + changes validate | 不推送发布，卸载保留库 |

1的公开接口冻结后2/3可按接口并行，不同时写同一文件。整体目标须完成所有步骤，不以某分片通过收尾。

## Design-to-Code Traceability

| Requirement / source fact / design item | Subsystem / Module | Source anchor | Verification plan | Step |
|---|---|---|---|---|
| AC-02/20/21 | 内核/持久化 | store.transaction | reopen/CAS/幂等/异参冲突 | 1 |
| AC-03/07/12/18 | 内核/阶段 | engine stage/report/checkpoint | 三策略、独立Story、旧确认/失败不放行 | 1 |
| AC-04/05/06/13 | 内核+运行 | context/dependencies/dispatch | 责任目录、非目标、里程碑、循环、快照版本 | 1/2 |
| AC-08/09/10/11/16/17/24 | 内核 | task/review/issue/change | 结果与验收分离、冲突/定向失效 | 1 |
| AC-14/19 | 运行/Git | bind/dispatch | real worktree、实际child cwd、写责任 | 2 |
| AC-21/22 | 运行 | reserve/reconcile/settle | ambiguous/重启/迟到/取消 | 2 |
| AC-23 | Git/集成 | queue/record/deliver | 来源祖先、目标变更与重验 | 2/4 |
| AC-01/15 | UI | Slots/Workbench | 入口、对象区别、真实失败/等待/回主会话 | 3/4 |
| AC-25 | 发行/内置模板 | package/patch/templates | 无上游运行依赖的闭环 | 4 |

## Coding Guardrails

先读当前分片和接口再写。内部schema/action变更先向Lead报，不修改他人文件；Lead整合最终diff。测试以外只用Node标准库/宿主公开服务。所有非平凡代码须simplify与完整维度代码评审；测试计划不记为已执行证据。
