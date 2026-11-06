---
artifact: tasks
status: draft
tags: [implementation, validation]
description: "P0-P3 实施清单与验证证据"
---
# Tasks

## 1. Implementation

### P0 阶段合同

- [x] 默认模板 v2：scope/design/validation/delivery 声明必需成果；design/validation/delivery 声明检查
- [x] 阶段检查改为硬检查：`not_applicable` 不满足合同检查
- [x] `scripts/check.mjs` 断言默认合同非空、成果类型受控
- [x] 测试夹具生成合同成果并满足检查
- [x] 新增测试：缺合同成果、N/A 检查、默认合同存在
- [x] README / docs/usage / docs/architecture / AGENTS / prompt 同步

### P1 证据来源

- [ ] `record_verification` 增加 `basis` 与外部引用
- [ ] 报告与成果视图展示来源
- [ ] 测试覆盖来源记录与展示

### P2 影响失效

- [ ] `update_requirement` 计算已开始 Story 候选集并默认失效
- [ ] 豁免数组（storyId + reason）进入变更记录
- [ ] 测试覆盖默认失效、豁免、旧基线保留

### P3 身份与追踪

- [ ] 验收条件稳定 ID 与覆盖关系设计
- [ ] 影响候选集收窄
- [ ] 发布登记作为带来源的交付事实
- [ ] 阶段合同检查的 UI 种子与来源展示

## 2. Validation

- [x] `node scripts/check.mjs`
- [x] `node --test test/*.js`（245 项通过）
- [x] 独立复审（agent-1）：NOT SHIP AS-IS，P2-1/P2-2 与 P3 小项
- [x] 复审 findings 处置：模板收口、prompt 权限、report_stage 提前拒绝、负例、文档
- [x] 闭环复核（agent-1）：P2-1/P2-2 已关闭，新负例经回退矩阵验证
