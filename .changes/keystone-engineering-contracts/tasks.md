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

- [x] `record_verification` 增加 `basis`（外部引用由 `evidence` 承载）
- [x] 成果/验证视图展示来源，技术详情保留原始值
- [x] 测试覆盖来源必填、枚举校验、Agent 不得代填用户验收、评审自动记为 `review`（含断言）

### P2 影响失效

- [x] `update_requirement` 计算已开始 Story 候选集并默认失效
- [x] 豁免数组（storyId + reason）进入变更记录；重复、无进展、依赖已失效 Story 的豁免被拒
- [x] 测试覆盖默认失效、有效豁免、非法豁免、旧基线保留

### P3 身份与追踪

- [x] 只读 `query view=trace`：分页、分桶汇总，按验收文本汇总当前结果、来源与失效状态；排除已取消对象
- [ ] 验收条件稳定 ID 与类型化覆盖关系（trace 目前按文本键，设计留在后续切片）
- [ ] 影响候选集收窄到“覆盖被改条件”的 Story（依赖稳定 ID）
- [x] 发布登记作为带来源的交付事实：`release-record` + `external_record`，不建模部署/回滚
- [x] 阶段合同检查的 UI 种子与来源展示

## 2. Validation

- [x] `node scripts/check.mjs`
- [x] `node --test test/*.js`（257 项通过）
- [x] 最终 1.0.0 归档 Docker 同源门禁：SHA `35fb4f37dbffe2f6d52660558da1cbbc546470427ee0578672186a0c59d1b8e1`，installWithoutExemption/panel/settings 通过（r03，P2 修复后）
- [x] 独立复审（agent-1）：NOT SHIP AS-IS，P2-1/P2-2 与 P3 小项
- [x] 复审 findings 处置：模板收口、prompt 权限、report_stage 提前拒绝、负例、文档
- [x] 闭环复核（agent-1）：P2-1/P2-2 已关闭，新负例经回退矩阵验证
- [x] P1 独立复审（agent-1）：NOT SHIP AS-IS，P2-1（内部 basis 缺失）与 4 项 P3
- [x] P1 复审处置：engine basis 守卫、review 断言、user commandId、作者展示、标签断言、文档措辞
- [x] P1 闭环复核（agent-1）：ship，无未关闭 P1/P2
- [x] P2/P3 复审（agent-1）：P1-1/P2-1/P2-3 与 P3 项；已全部处置并加测试
- [ ] 最终闭环复审：agent-1 会话失败，未取得独立 ship 结论；以 257 项测试与最终 Docker 门禁替代，风险已记录
