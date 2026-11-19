---
artifact: change-index
status: draft
tags: [workflow]
description: "专家委派接入原生 Workflow 与 Team 协作，保持 Keystone 验收事实边界"
---
# Change Workspace

## Task Summary

- Task: `keystone-native-delegation`
- Source: 用户 2026-11-19 明确要求代码接入 Workflow 与 teammate；与追踪体验独立设计审阅并行组织，不启动其三 Story 实施。
- Confirmed decisions: 复用公开原生服务、工程责任先预约、真实 child 后绑定；Workflow 使用首次创建前公开 prepare 守卫；Team CAS 不抢回人工变动，冷恢复保留可见人工收尾责任。前轮只源码；2026-11-19用户已[另行授权提交合并后安装当前profile](timeline/2026-11-19-001-merge-install-authorized.md)，不改变cwd/版本支持，不以安装代替设计确认。

## Change Relations

| change | type | reason |
|---|---|---|

Record dependencies, conflicts, and ordering constraints with other changes.
Write rows with `harness-change-doc relation`; allowed types and validation are
defined in `schemas/change-workspace.schema.json`. Leave the table empty for a
standalone change.

## Current Phase

- Phase: 初版PR34/35合并实装后发现的caller Workflow范围缺口已闭环：r04全量388/388与独立深审/简化通过，PR36双CI后合并c77f63c并当前desktop重新安装，28成员hash匹配且实际Workflow/Team=true；[完成记录](timeline/2026-11-19-003-caller-scope-installed-and-verified.md)。原r01/r02 NOT_READY、D1/D2/R2-D3及初装false/true均保留，未把能力复验冒充真实managed child。
- Owner: lead；agent-4负责内核/合同，agent-5负责原生适配/运行时，agent-6/7独立深审和简化，Team写范围分离。
- Next checkpoint: caller查找问题已实装关闭，当前0.7.6来源c77f63c不变。用户随后授权的[真实受管/模型验证](tasks/slice-003-live-managed-model-e2e.md)实际创建run/child/Team并产出正确成果，但收尾向SessionController漏必填signal导致unknown；blocking issue-f176d450已记录，最小修复/严格夹具与独立复核进行中。未借Team完成或候选绿测解除旧责任，取消/恢复仍待真实复验。原三Story条件未满足，design active/3planned/0执行保持；HTTP/Electron/全旧SDK矩阵仍不由此宣称。
- 复核组合：[r01完整深审](reviews/implementation-deep-r01.md)与[完整简化](reviews/implementation-simplification-r01.md)覆盖任务全范围；[r02深审](reviews/implementation-deep-r02.md)/[简化](reviews/implementation-simplification-r02.md)核对D1/D2/O-01；[r03深审](reviews/implementation-deep-r03.md)/[简化](reviews/implementation-simplification-r03.md)仅关闭D3新增边界。主代理已读取核实并接受该有限组合，不冒充用户验收或整个工程交付。
- 最终证据：[unit-r03](reviews/materials/unit-r03.json)保存完整命令与stdout/stderr；[source-r03](reviews/materials/implementation-r03-source.json)固定所审源码。静态18模块、生成物、diff检查通过；变更文档校验0错误，原始日志1条布局告警由下述明确归属保留。

## Task Tag Registry

| tag | description |
|---|---|
| `change-scope` | Evidence and decisions specific to this change. |

## Artifact Index

| Artifact | Status | Purpose |
|---|---|---|
| [requirements](requirements.md) | draft | 用户授权、成功信号和边界 |
| [research](research.md) | draft | 当前公开API及旧调用链证据 |
| [proposal](proposal.md) | draft | 独立交付范围与回退 |
| [design](design.md) | draft | 行为、身份、生命周期及具名修订 |
| [implementation-design](implementation-design/README.md) | draft | 模块/接口/错误/恢复/验证映射 |
| [plan](plan.md) / [tasks](tasks.md) | draft | 分片、命令和审阅闭合 |
| [reviews](reviews/README.md) | draft | 方案、完整代码深审、简化和复核证据 |

原始独立报告及源快照保留；[首轮完整测试日志](reviews/materials/unit-r01.log) 由lead拥有，是已被首轮独立报告引用的原始命令stdout，保留 `.log` 产生一条通用布局告警（已读/核对356通过footer），不修改全局schema，不冒充最终修复后证据。最终结果另记适配的JSON材料与[验证记录](../../docs/verification.md)。
