---
artifact: task-slice
status: draft
tags: [implementation]
description: "由真实profile使用反馈闭环会话Workflow隔离范围"
---
# Slice: caller-scope-feedback-fix

## Objective

闭环真实profile安装后Workflow=false/Team=true的scope缺口，使用调用者已保留的公开能力及正确跨realm事件观察，不修改用户选择或工程验收。

## Scope

- Source design: [caller composition合同](../design.md)；[诊断](../research.md)；Issue issue-9ef68566。
- Goal: retained composition的Workflow实际可用且仅关联本run，Team保持独立共享语义。
- Non-goals: 不读protected Service.ctx、不换preset/模型、不弱化prepare/双快照/unknown，不实施追踪三Story。
- Scope: delegation.js、已有委派测试/宿主夹具及对应合同/验证记录。
- Subsystem: 原生执行适配；Module: DelegationCoordinator。
- Changed surfaces: 公开agentPresets selector、Host-owned global观察；无新持久字段/公开工具动作。
- Prerequisites: 初版58fe351已applied，真实能力差异与SDK语义已核对；用户已确认对应5个测试文件随行为入库。

## Steps

- [x] 红测精确复现false/true，并否定parent.ctx-only、protected carrier与全服务preset selector候选。
- [x] 最小修复caller/preset/Team语义及run精确global事件；生命周期沿原holder。
- [x] 新8项scope回归，真实Service/SQLite，原生realm边界受控。
- [x] 原独立r04深审/简化均READY_WITH_NOTES；PR36双CI绿后合并c77f63c，当前desktop重新安装applied、28成员hash匹配，实际Workflow/Team=true，Issue于revision37关闭。

## Validation

- [x] 作者相关90/90；主代理全量388/388、静态18模块/生成物/28成员打包/diff均exit0；[原始输出](../reviews/materials/unit-r04.json)。
- [x] 实装context查询保留composition能力true/true，三Story planned；仅stage外Issue处置，无阶段推进/执行Task。来源见profile-install-c77f63c，未声称真实managed child/模型E2E。

## Review

- Review packet: 固定r04源码/合同与初次实装观察、before/after回归；完整初版r01及具名r02/r03复核保留。
- Review owner: agent-6深审、agent-7简化，lead核对接受；本轮只覆盖当前scope修复全范围。

## Rollback

原58fe351归档保留供回装；先确认实际活跃/unknown责任再回装，不删除HOME事实或把模式缺失伪造完成。

## Open Decisions

- 无新owner方向决策；真实实装复验与旧宿主/模型等覆盖仍按证据分层。
