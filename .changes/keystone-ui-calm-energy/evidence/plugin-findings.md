---
artifact: evidence
status: draft
tags: [evidence, plugin-findings]
description: "Keystone UI 工程暴露的 14 项插件问题与改进项，按流程正确性 / 效率与诊断 / 文档与体验分级"
---
# 插件问题与改进项：Keystone UI 工程实证

本轮 `requirement-152e3ba0`（分支 `feat/ui-redesign-uupm`）的交付流程共暴露 14 项插件问题：5 项直接破坏流程正确性，5 项放大调用与排查成本，3 项属契约与文档缺口，另有 1 项已在 Story 2 修复。

## 证据来源与编号

- [binding-recovery.md](binding-recovery.md)：工作区绑定导致阶段内容版本递增、成果失效与七步恢复计划。
- [review-task-diagnosis.md](review-task-diagnosis.md)：`review_task` 逐字匹配失败、错误投影与只读库复现。
- [story2/README.md](story2/README.md)：语义令牌层与组件原语实现、只读横幅字号缺陷、渲染门禁与已知限制。
- [tokens.md](tokens.md)：宿主 `--dsw-alias-*` 定义审计（114 个已定义令牌）。

编号沿用本轮问题清单，分组后不连续。未附链接的条目来自本轮操作记录，本文只复述已确认事实，不补造细节。

## P1 影响流程正确性

### 1. `bind_workspace` 在阶段完成后调用会让该 Story 所有阶段失效

**问题**：`bind_workspace` 会对该 Story 的**所有阶段**执行 `touchContent`，`contentVersion` 整体递增；已完成阶段的汇报与成果因此不再 current（`MISSING_ARTIFACT` / `STAGE_BLOCKED`）。而 `bind_workspace` 的契约与 README 都没有提醒"绑定必须发生在推进阶段之前"。

**影响**：Story 1 在 implementation / validation 完成后才绑定，两个阶段 contentVersion 各递增一次（implementation 4→5、validation 2→3），旧汇报与旧成果全部失效，只能按恢复计划重登记成果、重提交任务、重做 8 项 review、重报实现、重开验收、重记验证再收口（[binding-recovery.md](binding-recovery.md)）。

**建议**：契约与 README 明示失效范围与正确顺序（"先绑工作区、再推进阶段"）；`start_stage` 对需要工作区的 Story 在首次推进时就提示绑定，而不是等到 `complete_story` 才报 `WORKSPACE_MISMATCH`。

### 2. Story 级 `record_verification` 会 touch 最终阶段的 `evidenceVersion`

**问题**：在 validation 阶段汇报之后记录 Story 级验证，会递增 validation 的 `evidenceVersion`，使刚提交的汇报过期。

**影响**：顺序错误在 `advance_stage` 之前不可见；一旦发生，需要重开阶段、重登记成果、重记验证，才能收口。

**建议**：契约说明"Story 级验证会 touch 最终阶段 `evidenceVersion`"；`record_verification` 在 Story 上调用时返回受影响阶段列表；README 写明"先记 Story 级验证，最后报最终阶段"。

### 3. `review_task` 要求检查文本逐字一致，业务错误却被投影成 `value is not lossless JSON`

**问题**：检查文本必须与任务验收项**逐字一致（含反引号）**，否则引擎抛 `INVALID_INPUT: Review check must uniquely name a current task criterion`；工具层把这个业务拒绝投影成 `value is not lossless JSON`。

**影响**：错误把排查引向数据库、序列化或响应过大，实际只是文本不匹配；调用并未写入（revision 未变、任务仍 `submitted`），容易反复重试。本项目为此在只读备份库上复现才定位到真实原因（[review-task-diagnosis.md](review-task-diagnosis.md)）。

**建议**：工具层原样透出业务错误并附候选验收项（`criterionId` + 原文）；契约标明"逐字一致"，并把"可只传 `criterionId`"写进 schema；文本不匹配时返回最接近的候选。

### 4. `report_stage` 的 `verificationIds` 必须包含阶段所有 current 验证

**问题**：`verificationIds` 必须覆盖该阶段全部 current 验证，包括同一 criterion 下早前一条已被 `review_task` 覆盖的 `agent_report` 验证；漏掉则 `advance_stage` 报 `STALE_REPORT`。这与"每 criterion 取最新一条"的直觉语义不一致。

**影响**：按"最新一条"填写会稳定失败；错误不指出缺哪条，需要逐条比对验证列表（[review-task-diagnosis.md](review-task-diagnosis.md) 的第二个教训）。

**建议**：统一语义——要么 `report_stage` 只需每 criterion 最新（引擎自动忽略被覆盖项），要么错误返回缺失的 `verificationId` 列表；契约示例补一个"同 criterion 多条验证"的场景。

### 5. `reopen_stage` 与 `supersedes` 叠加使"正式替代旧成果"不可达

**问题**：`reopen_stage` 递增 iteration 后，既有成果都不再 current；而 `register_artifact.supersedes` 又要求被替代成果 current。两者叠加，无法用新成果正式替代旧版本。

**影响**：只能重新登记一份与旧成果没有替代关系的成果，成果版本谱系在审计中中断；恢复计划里原定的 `supersedes` 重登记因此落空（[binding-recovery.md](binding-recovery.md)）。

**建议**：允许 `supersedes` 指向同一阶段上一 iteration 的成果；或让 `reopen_stage` 只使"汇报"失效、保留成果 current 直到被替代。需要明确"重开"的失效边界，并同步覆盖测试。

## P2 影响效率与诊断

### 9. 逐条检查、逐条验证，缺批量接口

**问题**：任务验收要逐条提交检查，Story 完成要对每条验收项单独 `record_verification`；一个 8 项验收的 Story 至少 8 次写调用（不含读回）。

**影响**：调用次数与 token 成本随验收项线性增长，长 Story 容易漏项；每次写还会触发全量回读（见第 10 条）。

**建议**：提供 `record_verification` 的批量形式（`criteria: [{criterionId, result, evidence}]`），单事务原子写入，部分失败整体回滚，返回逐项状态。

### 10. 每次 mutate 都回读整份 requirement

**问题**：本项目有 100+ criteria、9 个 Story，单次写响应约 10KB 级，且每次 mutate 都返回完整 requirement。

**影响**：长工程下 token 与延迟成本高，写入操作被读取成本主导。

**建议**：mutate 默认返回投影（`revision`、变更实体 id、状态摘要），完整对象由 `query` 按需取；或提供 `projection: "summary" | "full"` 参数，保持 revision/CAS 语义不变。

### 11. 宿主弹窗反复出现，真实渲染自动化不稳定

**问题**：desktop 的 "Get started" / "Preview Notice" 弹窗反复出现；切换主题或 viewport 后 `open_project` 失败，页面内容为空。

**影响**：截图矩阵不能稳定复现，需要人工或重试兜底，削弱渲染证据的可信度。相邻的脚本不稳定现象已记录在 [story2/README.md](story2/README.md) 的已知限制（页签点击未生效）与 [story2/open-failure.txt](story2/open-failure.txt)（空页面内容快照）。

**建议**：宿主提供一次性 dismiss 的持久化或测试钩子；插件侧在 `open_project` 失败时输出可诊断信息（当前页面文本、弹窗标题、viewport），而不是空内容；验证脚本把"被弹窗阻塞"作为显式失败原因，而非静默重试。

### 12. `--dsw-alias-bg-elevated` 被引用但未定义

**问题**：宿主 CSS 引用该别名，但审计的 114 个已定义令牌中不含它（[tokens.md](tokens.md)）。

**影响**：直接使用会得到无效值（透明或继承），表面层次与暗色可读性受损。

**建议**：令牌审计维持"被引用 / 已定义"两列；插件语义层为未定义项提供兜底链（如 `var(--dsw-alias-bg-elevated, var(--dsw-alias-bg-layer-3))`）；向宿主反馈缺失定义。

### 14. `keystone_query view=insight` 单次返回偏大

**问题**：graph、coverage、timeline 同时返回，在本项目规模下仍不够轻量。

**影响**：读洞察本身就占用大量上下文；与第 10 条叠加，长工程的读写都偏重。

**建议**：支持 `parts` 或 `sections` 参数分取；默认返回 summary + 当前页时间线，graph / coverage 按需获取，保持只读投影语义。

## P3 文档与体验

### 6. `complete_story` 对文档型 Story 也要求绑定工作区

**问题**：文档型 Story 完成时报 `WORKSPACE_MISMATCH`；`complete_story` 的 schema 与说明都没有提"完成前必须绑定工作区"。

**影响**：最后一步才暴露；为了完成而补绑定又触发第 1 条的连锁失效（先完成阶段、后绑定）。

**建议**：schema 与 README 写明完成前置条件；评估文档型 Story 是否可免绑定；若必须绑定，在 `start_stage` 或 Story 创建时就提示。

### 7. `complete_story` 的 `summary` 必填，但提示太弱

**问题**：首次调用只报 `$.data.summary missing`。

**影响**：一次无效往返；错误形式像通用 JSON 校验，没有说明它是交付摘要。

**建议**：契约标注 required 并给示例；错误消息写成"complete_story 需要 summary（本次交付摘要）"。

### 8. `update_task` 即使只重评也要求字段实际变化

**问题**：`reason` 足够时仍要求至少一个字段发生变化，否则 `INVALID_INPUT`。

**影响**：只能伪造无意义的字段变更，污染任务历史；重评理由没有合适的落脚点。

**建议**：允许字段为空、`reason` 非空时只追加说明/事件；或拆出专门的"重评/说明"动作。

## 已在本轮修复

### 13. 只读横幅与根容器共用 `ks-readonly`，覆盖根字号

**问题**：只读横幅与根容器共用 `ks-readonly` 类，且 `.ks-readonly{font-size:12px}` 位于 `.ks-root` 之后，只读模式下根字号被覆盖为 12px、文字色退为 secondary。

**影响**：只读模式正文小于设计基线的 14px，与令牌层目标冲突，且影响所有页面的可读性。

**修复**：组件与 CSS 把横幅改名为 `ks-readonly-banner`，根字号稳定为 14px；亮/暗主题实测根字号均为 14px，原语对比度 ≥4.5:1（[story2/README.md](story2/README.md)）。

**教训**：状态类不要复用布局/根选择器；类名按职责命名，避免"状态修饰符"承载"区域"语义。
