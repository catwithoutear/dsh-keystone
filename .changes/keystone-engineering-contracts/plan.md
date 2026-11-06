---
artifact: plan
status: draft
tags: [workflow]
description: "P0 先行，P1-P3 按依赖顺序推进"
---
# Plan

## Goal

先让默认流程真正要求“该有的成果与检查”，再补证据来源，最后把需求变更的默认行为从“调用方枚举”改为“候选默认失效”。

## Approach

1. **P0**：模板 v2 + 阶段硬检查 + 静态断言 + 夹具/测试 + 文档。
2. **P1**：`record_verification.basis`、外部引用、报告展示；先记录与展示，不在 P1 设最低来源门槛。
3. **P2**：`update_requirement` 计算已开始 Story 候选集，默认失效；新增豁免数组（storyId + reason），豁免本身进入变更记录。
4. **P3**：验收条件稳定 ID 与覆盖关系；影响候选集收窄；发布登记作为带来源的交付事实。

## Slices

- P0.1 模板与内核语义（templates.js、engine.js）
- P0.2 静态合同与测试夹具
- P0.3 文档与变更记录
- P1.1 合同字段与存储
- P1.2 展示与测试
- P2.1 候选集与豁免
- P2.2 测试与文档
- P3.1 身份模型设计
- P3.2 追踪与影响收窄

## Validation

- [ ] `node scripts/check.mjs`
- [ ] `node --test test/*.js`
- [ ] 独立复审（P0 完成后）
- [ ] P0 文档与 README 同步
