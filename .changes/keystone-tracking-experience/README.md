---
artifact: change-index
status: draft
tags: [workflow]
description: "Keystone 持续追踪体验改进：Story 总览、可读事件、统一下一步与使用反馈"
---
# Keystone 持续追踪体验改进

## Task Summary

- Task: `keystone-tracking-experience`
- Source: 用户 2026-11-18 同意按 Timeline 分析建议优先级继续，新建工程组织设计、讨论和持续推进，并记录使用问题。
- Confirmed decisions: 优先三项为 Story 总览、可读事件、统一下一步；用户已采纳本轮原型交互和有效验收计数口径。S3 API 仍属设计、未启动实施；固定回执/对象讨论和分层简报后置。
- Keystone: `requirement-3884beff-9391-4728-b507-0e4f32930f17`；工程状态以工具查询为准。
- 原阶段资料分支`feat/tracking-experience`已随PR35合并；工程交付计划目标仍为该名，尚未登记交付。本次资料分支`docs/tracking-implementation-design`基于已合并c77f63c；前轮源码基线`b49c9ab6a5c7ef884d2e3497da6ab10430082997`。2026-11-19用户已[明确授权](timeline/2026-11-19-001-merge-install-continue-authorized.md)检查提交合并、安装当前profile及继续设计推进，仍保持Design active和三Story未实施。

## Change Relations

| change | type | reason |
|---|---|---|

本批从已合入 main 的现状出发，没有未合并变更依赖。前序 UI 材料只是研究参考，不建立虚假的结构依赖。后续路线若形成独立交付，再单独建变更关系。

## Current Phase

- Phase: 当前实施active；真实用户r60确认设计后已继续实施，P1已accepted，S3 Host Taskv5已r309代码accepted；[r03](reviews/implementation-p2-r03.md)两独立完整审阅物r305/r306接受，两具体缺陷r307/r308解决，S2研究r87 accepted。三Story仍active/需重评，代码、验收、集成和交付分开。上方Task Summary旧设计/资料分支及下方建档事实保留历史，本段与Keystone查询为准。
- Owner: lead / 当前工程主会话session-34fa3b29-e70c-4ea9-bbff-dcab1a46290e；执行检出feat/tracking-experience、HEAD109b17392b028bbbc534e7551064e94cca7dd37b，共享目录顺序交接，不把Story当worktree。
- Next checkpoint: [P3](tasks/slice-004-s3-client-readiness.md)按最终合法scope/DTO与业务facts分页/目标独立权限观察/rpc真实用户通道收敛为READY_WITH_NOTES，r310允许顺序交接，r311创建Taskc2aebe10/v1、r316实际执行，现已r326完整提交/r327四current、r329 Workflow6c60201d/Team47/agent24实际completed/inactive；父已完整实读当前两小段/索引、current context/trace与2226B native，并核5hash/Host11保持及生成物派生对应。当前代码仍待新[Client P3 r01](reviews/implementation-p3-r01.md)独立深简，不把443或正常提交结束当代码验收。[P4A](tasks/slice-005-s2-event-history-projection.md)只准备，P3后共享接缝交接，再S1。原11目标/57源de458504是完整r03审时身份，原raw证据/终态与后补来源不改；Client新改后需新冻结/独立深简和实际渲染。作者434/434/两独立49+9及普通有界review不代候选GUI/模型或整体交付。无自动stage/commit/push/PR/install/tag/release，delivery仍需真实用户检查点。
- 建档历史：当时3个planned Story、0执行、范围/设计各1成果、3条implements；不能当当前计数。早期设计登记来源仍见[原记录](timeline/2026-11-19-002-implementation-design-reviewed-and-recorded.md)。
- 协调决策：`decision-f3ddd79e-befd-47a4-8e28-3589ab8f0f83`。
- 首条反馈：`issue-73f9f6a8-f1c0-456b-8b8f-e795bc62aec3`，事件可读性与定位的源码差距；advisory，未声称实际浏览器复现或已修复。
- Story 总览离线原型已完成八类独立状态与 64 项浏览器检查，见[原型证据](evidence/story-overview/README.md)；不等于生产集成或完整设计就绪。
- 前轮 revision 26 登记设计 v2 与[主代理合同核对 r01](reviews/solution-design-r01.md)，contentVersion 7 模板检查 passed（agent_report），独立审阅当时记 not_run。此前把缺普通创建工具扩大为无独立能力的结论已更正：workflow.agent() 实际可创建成员，Team 任务板不负责启动成员；未修改 cwd/profile 来获得能力。
- 本轮按用户明确授权完成两项独立 Workflow 审阅：[agent-1 深审与复核](reviews/design-deep-r01.md)、[agent-2 简化与复核](reviews/design-simplification-r01.md)。保留原始 NOT_READY/READY_WITH_NOTES，具名意见已由原提出者在设计层闭合；实现验证仍未完成，保持 design active，不 report/advance/人工确认，不创建本需求的执行 Task。
- [keystone-native-delegation](../keystone-native-delegation/README.md) 独立承接用户新增的委派代码授权，不扩大本需求 S1/S2/S3 的实施状态。协调决策 decision-b786b6a7-4ad9-4e61-9706-d8d5efb32fba，revision 27。前轮方案设计登记revision32、design contentVersion10；设计成果与两项独立报告已登记，模板和独立检查均passed（basis=review）。阶段仍active，0执行Task/attempt，无report/advance。
- 本目录只承载设计和证据，Issue 与执行状态不在文档另建一份。原型附件的14条通用布局告警保留并说明归属；设计尚未冻结，资料提交按本次新增授权办理。

## Task Tag Registry

| tag | description |
|---|---|
| `change-scope` | 本批范围、证据与方案依据。 |

## Artifact Index

| Artifact | Status | Purpose |
|---|---|---|
| [requirements](requirements.md) | draft | 请求、首批范围、A-H 场景与反馈规则；登记 scope-brief |
| [research](research.md) | draft | Timeline 与 Keystone 源码依据、版本与未验证项 |
| [proposal](proposal.md) | draft | 推荐方向、首批边界与后续路线 |
| [design](design.md) | draft | 阅读路径、状态语义、候选归属与待决设计问题；登记 design 草案 |
| [plan](plan.md) | draft | 建档、设计、实施与验证顺序 |
| [implementation-design](implementation-design/README.md) | draft | 已独立技术审阅且经真实r60确认的八文件细化/P-V矩阵；文档frontmatter不替代工程批准事实 |
| [Story 总览原型证据](evidence/story-overview/README.md) | draft | 离线交互页、64 项浏览器检查、渲染截图、修复与未覆盖项；已登记于工程设计阶段 |
| [tasks](tasks/README.md) | draft | 当前P1/P2代码accepted，P3技术ready与后续切片/验证/独立审阅边界；执行以Keystone为准 |
| [decisions](decisions/README.md) | draft | 后续实质方案取舍记录入口 |
| [reviews](reviews/README.md) | draft | 后续独立设计/实现评审入口 |
| [timeline](timeline/README.md) | draft | 低频决策与阶段转折的证据入口 |
