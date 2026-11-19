---
artifact: requirements
status: draft
tags: [requirements]
description: "Settled requirements and constraints."
---
# Requirements

## Motivation

2026-11-19 用户要求：用 workflow.agent() 启动独立设计深审与简化审阅并补证据，保持原设计 active；另外通过代码保证 Keystone 向专家委派时接入 workflow 与 teammate 的能力。此前只挂接 spawn，虽有 Team/Workflow 服务却未使用，不能仅修改提示词声称集成。

## Problem

src/runtime.js 仅直接启动 spawn，工程任务与原生 Workflow run/Team 任务未建立可查映射。workflowEngine 不能预传 child ID 或每项 cwd，需要在保持预约/目录锁、权限及停止/未知语义的前提下接入。

## Success Signals

- 服务存在且目录适用时，真实调用 workflowEngine.start，固定脚本实际调用 agent()，产生 run ID 并绑定公开 agent-start 事件中的真实成员。
- Team 已启用时，真实创建协作任务，使用 CAS 关联成员归属和确认结束的协作状态；不是仅提示 Agent 自行处理。
- attempt 保存 mode/run/task/child 的可查关联；输出仍仅 submitted，Keystone 验收、确认、集成/交付不由 Workflow/Team 结果替代。
- 旧宿主或禁用能力保持原生 spawn 路径；目录与能力原因可追查，不强制更改 Team 设置、profile 或宿主版本。
- CAS/幂等/重复派发、启动不明、取消/close、错误/冷恢复和接入失败有测试；旧回归保持通过。

## Goal

独立变更 keystone-native-delegation，只承担委派集成代码。追踪体验 requirement-3884beff-9391-4728-b507-0e4f32930f17 继续 design active；不启动其 S1/S2/S3 实施，不混用其阶段作为本代码授权。

## Constraints

仅使用已 Inspect 的 ctx.workflowEngine、ctx.agentTeams、ctx.subagents 与公开 workflow/agent-start。可选服务按能力探测，不改默认配置/Team 模式或支持区间；零新增 runtime 依赖。接入前保留实际任务输入、目录互斥和 trusted actor。主会话 cwd/当前分支保留，不安装/发布/提交。

## Non-goals

不建立第二调度器、通用用户脚本接口、私有工作流驱动或 Team 到 Keystone 的自动验收同步。不改变原有人工确认权限，不让新建根会话伪装专家。

## Open Questions

实现方案需独立核对 publication/cleanup 边界；公开 Workflow 仅继承 parent cwd，因此其他 worktree 仍走精确 cwd 的 spawn，不能修改父会话 cwd 迁就 Workflow。真实模型调用与精确 Desktop 安装不在默认替身测试覆盖。
