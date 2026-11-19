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

- Phase: 范围阶段已完成；设计阶段active，原方案及新增八文件实施设计/验证矩阵已登记，完整r01独立审阅与具名r02修订复核完成。仅技术设计检查通过，三Story仍planned，工程未完成。
- Owner: lead / 当前工程主会话。
- Next checkpoint: 已按授权完成初版PR34/35合并安装，并将实际使用的caller范围缺陷由PR36修复再实装复验；[实施设计](implementation-design/README.md)补齐同源权限/计数/引用/预算、精确导航及P/V矩阵，三处note由原提出者关闭。当前r42、design contentVersion13两项检查passed/review，source hash/Artifact与完整范围见[登记记录](timeline/2026-11-19-002-implementation-design-reviewed-and-recorded.md)。真实用户完整设计确认仍后置，保持active、3planned、0执行Task/attempt，无report/advance或待确认checkpoint。
- 建档时核对：3 个 planned Story，0 次执行，范围和设计草案各 1 个成果，3 条核心 implements 关系。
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
| [implementation-design](implementation-design/README.md) | draft | 已独立技术审阅的八文件细化及P/V矩阵；尚未用户确认或实施 |
| [Story 总览原型证据](evidence/story-overview/README.md) | draft | 离线交互页、64 项浏览器检查、渲染截图、修复与未覆盖项；已登记于工程设计阶段 |
| [tasks](tasks/README.md) | draft | 未拆实施任务，待设计收敛 |
| [decisions](decisions/README.md) | draft | 后续实质方案取舍记录入口 |
| [reviews](reviews/README.md) | draft | 后续独立设计/实现评审入口 |
| [timeline](timeline/README.md) | draft | 低频决策与阶段转折的证据入口 |
