---
artifact: plan
status: draft
tags: [workflow]
description: "建档、设计讨论、实施与反馈闭环的阶段计划"
---
# Plan

## Goal

在工程 requirement-3884beff-9391-4728-b507-0e4f32930f17 中组织首批三个 Story，先交付设计讨论材料，再按真实设计确认推进实施。工程整体仍未完成；本轮目标仅是建立可持续推进的工程和设计入口。

## Approach

1. 建档：登记范围、验收、三项 Story 与后续路线；scope-brief 使用 requirements，源码依据使用 research。完成范围汇报后启动 design。
2. 设计讨论：先以 S1 的阅读路径形成原型，覆盖计划空态、阻塞/未知、重评/过期与待确认；并核验 S3 守卫复用、actor 和 API 形状以及 S2 历史字段。设计阶段只登记草案，不派执行任务。
3. 冻结准备：比较开放设计选项，形成 decision-record；完成独立设计评审，按风险补齐实施设计包，再准备可审阅任务分片。默认设计合同检查与真实用户确认完成后，方可实施。
4. 实施（本轮不启动）：源码收敛后技术依赖为 S3→S1，S2 可独立；S3 在既有阶段/任务视图交付共享准入契约，S1 消费它，不先写临时规则。产品优先级不变；替代此前待精化的 S1→S2→S3 顺序，依据见[DR-001](decisions/DR-001-readiness-read-seam.md)。本轮不登记会触发重评的结构依赖，也不拆 Task；正式实施计划与用户授权后再绑定工作区并安排。
5. 验证交付：每个 Story 保留 test-report 和适用检查；实质改动独立深度复审+简化审阅；完成全部必需 Story、交付记录与真实用户交付确认。当前没有版本/发布/安装授权。

## Feedback Ownership

主会话 lead 负责归档与分流本工程使用问题；子任务只汇报自己的事实和跨边界问题。Issue 是业务状态来源，文档引用 Issue ID，不再建立平行待办表。修复必须指向当前版本复验；延期保持 open 并记理由。任何扩大首批承诺的事项返回范围/设计讨论。

## Validation

建档与设计准备：

- 工程查询核对名称、首批三 Story、design/delivery 检查点、当前阶段与零执行 Task。
- harness-change-validate 检查材料结构；git diff --check 检查空白；复核材料不把草案写成就绪。
- 本需求的S1/S2/S3仍不实施，profile不修改；用户另行授权的原生委派代码在独立[变更](../keystone-native-delegation/README.md)中完成，不把它记为本需求三Story实施。本地分支与cwd在汇报中说明。

后续实施：

- node scripts/check.mjs；相关 node:test，收口全量；node scripts/build-client.mjs --check。
- 只读查询前后 revision/事件数不变；相同 actor/revision 的显示一致性；旧 revision 动作仍被守卫拒绝。
- requirements A-H 的受控数据、真实交互、亮/暗与响应式证据；当前宿主/隔离宿主版本均明确。
- 保存独立复审和简化审阅证据；没有该证据不声称实现就绪。

## Current Limits

已完成原型浏览器验证和用户产品方向采纳；既有准入/权限/insight的8项基线测试通过不等于readiness新行为已实现。后续明确授权后，两个独立workflow.agent()实际完成设计深审/简化，原提出者针对具名修订复核；证据登记至revision32/design contentVersion10，模板与独立检查passed（review），原NOT_READY/旧not_run历史保留。普通创建工具未投影不等于无独立能力；前轮扩大结论已更正。S1/S2/S3未实施，实施设计包、真实设计检查点及本需求执行Task仍后置，design保持active。新增代码授权只由独立原生委派change承载，不占本需求实施状态。
