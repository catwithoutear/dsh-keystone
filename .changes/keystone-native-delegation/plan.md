---
artifact: plan
status: draft
tags: [workflow]
description: "Change implementation plan."
---
# Plan

## Goal

按已独立复核的[设计](design.md)接入公开原生 Workflow 与 Team，保留 Keystone 的责任/权限/验收边界。工作区和代码根均为当前仓库；独立变更，不实施追踪体验 S1/S2/S3。单工作区，写范围分离，无 git stack/提交/安装。

## Approach

[方案与实施设计复核](reviews/delegation-design-r01.md#L111)为 READY_WITH_NOTES，F1/F2 已在设计层闭合；实现与真实模型待验。可执行切片见[tasks](tasks/slice-001-orchestration-integration.md)。

1. 并行：内核/内部合同/事件与负向测试；Runtime/DelegationCoordinator/宿主夹具及行为测试。双方通过已定内部字段合同衔接，不跨写。
2. 主代理完成 service 空 child 保护、能力、提示与文档，整合聚焦测试。
3. 独立完整代码深审和简化审阅；主代理验证发现，修复后对具名发现复核。
4. 全量测试、静态/生成物与变更文档校验，保存真实证据。追踪工程只登记设计审阅证据，保持 active，不 advance/人工确认。

## Validation

- [x] 聚焦：相关native/Core/runtime及replay/coordination测试80通过；Service/events包含最终全量。原生服务受控，业务SQLite/FS实际运行。
- [x] 全量：node --test --test-reporter=spec test/*.js，r03 380通过0失败/取消/跳过；node scripts/check.mjs与node scripts/build-client.mjs --check通过（客户端未改），[原始结果](reviews/materials/unit-r03.json)。
- [x] 关键故障：真实适配调用＋SQLite事实、吞清理异常/活队列、双快照、原parent/移交、Team CAS与flush、空child/丢事件/取消/close/旧形状/cwd分流；独立发现后补创建前目录漂移guard、cold人工责任、UTF8预算/历史全文/终态后记账失败。
- [x] 独立代码深审、简化及r02/r03具名复核完成，D1/D2/O-01/R2-D3有证据处置；主代理已读并接受有限范围。git diff --check通过；harness-change-validate为0错误，原始unit-r01.log一条后缀布局告警已读核对、由lead归属保留（已被原报告引用，未改全局schema）。

## Rollback

先核对/停止新模式活跃尝试，再回退代码；保留历史关联。未证明结束仍 unknown，不删事实或任意重派。真实模型和精确 Desktop 安装/渲染未默认执行，不扩大证据结论。
