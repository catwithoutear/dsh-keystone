---
artifact: reviews-index
status: reviewed
tags: [review]
description: "Reviews index."
---
# Reviews

## Responsibility

本目录保存普通独立评审、原始缺陷与后续处置；源码身份检查不替代语义验证。

当前权威组合为 [完整代码 r02](release-code-r02.md) 的 r04 **READY_WITH_NOTES** 与 [0.1.1 patch r03](release-patch-r03.md) 的 r06 **READY**。后者转录 recovery-reviewer 既有独立结论，发行归档成员未冒充 review 作者。原始身份、全量命令输出、安装回执转录、现场 Slots 与原生输出均保存在本目录 `materials/*.json`，具体来源和限制由相应记录说明。

## Child Index

| path | artifact | status | order | description |
|---|---|---|---|---|
| `solution-design-r01.md` | review-round | reviewed | r01 | 普通独立方案评审：三个阻塞已修复，可进入实现设计 |
| `implementation-design-r01.md` | review-round | reviewed | r01 | 实现设计拓扑就绪评审 |
| `task-set-r01.md` | review-round | reviewed | r01 | 完整任务集范围与验证就绪评审 |
| `host-code-r01.md` | review-round | reviewed | r01 | 原生执行与可信入口初审：保留阻塞和修复证据 |
| `core-code-r01.md` | review-round | reviewed | r01 | 事务内核独立初审：五项缺陷及其反例和处置 |
| `ui-code-r01.md` | review-round | reviewed | r01 | 工作台独立初审：未知停止与显式重基恢复 |
| `release-code-r02.md` | review-round | reviewed | r02 | 恢复后完整代码复核及行为保持简化结论 |
| `release-patch-r03.md` | review-round | reviewed | r03 | 0.1.1模型工具占位兼容独立复核转录与现场证据 |
