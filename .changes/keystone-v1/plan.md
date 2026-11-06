---
artifact: plan
status: frozen
tags: [workflow]
description: "冻结方案后的实现与验证执行计划"
---
# Plan

## Goal

实现并验证独立DSH Keystone首版完整闭环，以[任务分片](tasks/README.md)保存实际进展，不把局部通过当整体完成。

## Approach

方案与实现pack已普通独立评审READY_WITH_NOTES，任务集Lead评审READY。001内核、002原生/Host、003工作台按冻结接口并行、文件范围互斥；004负责组合测试/简化/独立代码评审/安装与交付。changes由Lead单写，不建额外进度文件。单一工作树执行，无多worktree execution-map需要。

内核只用node:sqlite与Node标准库，运行复用spawn与已核对ctx服务，UI走React Slots，不加运行依赖。实施发现已选方案不满足时回到design修正/评审，不在分片内偷偷变更模型或授权策略。

## Validation

- [ ] 每片最窄node:test/语法/静态证据。
- [ ] 三策略与Story独立推进、目录/非目标上下文、CAS/幂等/用户确认、失败/恢复/集成组合测试。
- [ ] simplify与完整维度独立代码评审，修复后重跑。
- [ ] 包内容与资源、官方changes validator；经批准安装并核对applied与live接口/Slots。
- [ ] 实际native最小执行与UI视觉能力边界如实记录。

## Rollback

停止接纳、真实handle drain后禁用/卸载；保留用户数据库/产物。测试目录由测试finally清理，不推送发布、不强制删除worktree。
