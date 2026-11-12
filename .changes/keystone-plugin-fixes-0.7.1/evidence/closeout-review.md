# 收尾证据：独立复审与 0.7.1

## 独立复审（subagent，2026-11-12）

范围：`8c01cd6..97a4870`（A/B 改动）。结论 `changes-required`。

| 严重度 | 问题 | 处置 |
|---|---|---|
| P1 | `insight parts` 在 tools 投影层对缺失节解引用，`parts:['summary']` 等调用抛错 | 重写为单一投影器，所有节按存在与否裁剪，任何子集不再抛错 |
| P2 | 分节结果绕过 128 KB 预算（实测 2.7 MB） | 所有 insight 结果统一走同一预算循环与降级路径 |
| P2 | 未请求 timeline 时仍生成空数组 | 仅在 `model.timeline !== undefined` 时输出 |
| P2 | 跨 iteration supersedes 接受已被替代的成果，版本可能重复 | 增加“未被替代的链头”约束，版本取同 owner 最大版本 +1 |
| P2 | 契约/README/docs 仍写 reason-only 被拒 | 三处改为已实现语义 |
| P3 | 复审测试对 lossless/排序是假阳性 | 改为 6 条验收、断言 5 条候选、最近者第一、details 无 undefined 键 |
| P3 | `acceptanceIds`/`qualityCheckIds` 不计入变更判断 | 纳入 changed 列表 |
| P3 | 无文本的未知 criterionId 也列候选 | 仅在提供 criterion 文本时返回候选 |
| P3 | verification 0.7.0 节与 0.7.1 节状态矛盾 | A 批“未覆盖”行改为指向 A/B 节 |

## 0.7.1

`package.json` 0.7.1；CHANGELOG 新增 `[0.7.1] - 2026-11-12`；README 版本与 0.7.1 指引更新。

## 门禁

`check.mjs` 通过；`node --test` **290 通过 0 失败**；`build-client --check` 通过；`npm pack --dry-run` 0.7.1 / 28 成员。
