---
artifact: proposal
status: draft
tags: [proposal]
description: "分四步落实阶段合同、证据来源、影响失效与追踪身份"
---
# Proposal

## Why

过程可信与结果可信不是同一件事。Keystone 已有前者，后者需要让“应产出什么、证据从哪来、上游变化后什么失效”进入内核，而不是留给调用方自觉。

## What Changes

- **P0 阶段合同**：默认模板 v2 为五个阶段声明必需成果；design/validation/delivery 增加合同检查；阶段检查改为必须 `passed`，N/A 只能整段跳过。
- **P1 证据来源**：`record_verification` 增加 `basis`（agent/tool/ci/review/user/external）与可选外部引用；报告展示来源；为后续按风险设最低来源要求留出数据。
- **P2 影响失效**：需求基线变更时，内核计算“已有进展的 Story”候选集并默认全部失效；调用方只能逐条声明不受影响并给理由；`update_story` 沿用依赖闭包。
- **P3 身份与追踪**：验收条件获得稳定标识，Story/成果/验证可以声明覆盖关系；影响候选集从“全部已开始 Story”收窄到“覆盖被改条件的 Story”。发布登记作为外部事实纳入交付记录。

## Impact

- 数据：模板版本 1→2；旧工程模板不回溯（旧数据可丢弃）。
- 合同：`report_stage` 与 `record_verification` 字段变化；模板 `checks` 语义变硬。
- 界面：阶段报告需要展示合同成果与检查；来源类型需要可见标签。
- 测试：默认流程夹具需要生成合同成果并满足检查。

## Validation

- `node scripts/check.mjs` 断言默认合同非空且成果类型受控。
- `node --test test/*.js` 覆盖缺成果、N/A 检查、来源字段、候选失效与豁免。
- 独立复审检查是否把“记录”误做成“证明”。

## Rollback

阶段合同是模板数据，可回退模板版本；P1/P2 是可选字段与默认策略，回退对应提交即可。无外部副作用。
