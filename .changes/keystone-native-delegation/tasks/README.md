---
artifact: tasks-index
status: draft
tags: [implementation]
description: "Tasks index."
---
# Tasks

## Responsibility

This directory indexes tasks child documents.

## Child Index

| path | artifact | status | order | description |
|---|---|---|---|---|
| `slice-001-orchestration-integration.md` | task-slice | draft | 001 | 实现并验证原生 Workflow、Team 和精确尝试责任映射 |
| `slice-002-caller-scope-feedback-fix.md` | task-slice | draft | 002 | 由真实profile使用反馈闭环会话Workflow隔离范围 |
| `slice-003-live-managed-model-e2e.md` | task-slice | draft | 003 | 真实受管Workflow Team与模型端到端验证，不改产品代码 |

## Coordinator r05 acceptance

lead已实读[深审](../reviews/implementation-deep-r05.md)主报告1–130与[简化](../reviews/implementation-simplification-r05.md)1–170，逐单元/风险family/实际更小候选/SDK必填与可选调用及独立反例均核对。两者普通完整本轮delta均READY_WITH_NOTES；当前一行生产默认值及严格夹具/正反回归VERIFIED_KEEP，无重要未解决代码项。全量390/390与所有源码门禁0，根因及缺口保留原始证据。root抽取19份实际read receipts重新source-check，digest c4f0cdb53640fd63edd80b195d900e0cc7c8ece97645b20952e6cd4cae2777a4、identity=true/gaps=[]，semantics=false不代替上述语义判断。

结论仅放行按已授权正常PR合并及管理器实装验证。原真实d973f52b仍unknown，issue-f176d450不关闭；未安装、未重核旧holder、未真实成功/取消复验，不推进原三Story。r05报告与7target源保留其审阅时状态，不随后续安装事实改写。测试发起分支test/managed-model-e2e因追加生产修复改名fix/workflow-passive-read-signal，cwd/源码不变；报告中的旧分支是当时事实。
