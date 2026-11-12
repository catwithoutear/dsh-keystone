# 0.7.1 插件缺陷修复：范围

来源：`.changes/keystone-ui-calm-energy/evidence/plugin-findings.md`（14 项实证）。

## 纳入

- **A 批（文档/契约，6 项）**：绑定顺序与失效范围；Story 级验证 touch 最终阶段 `evidenceVersion`；`report_stage` 需覆盖全部 current 验证；`complete_story` 绑定前置与 `summary`；`update_task` 重评约束、`review_task` 文本/`criterionId` 规则；未定义令牌兜底与渲染诊断说明。
- **B 批（引擎/工具，4 项）**：问题 3 `review_task` 错误透出与候选；问题 8 `update_task` 允许仅 reason；问题 5 `supersedes` 跨 iteration；问题 14 `insight` 分节返回。

## 排除

C 批：批量 `record_verification` 与 mutate 投影参数（单独立项）。

## 基线

分支 `feat/plugin-fixes-0.7.1`，基于 UI 0.7.0 提交 `5168aea`；交付为 review_branch，不推远端、不发布。
