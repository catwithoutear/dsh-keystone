# 后续改进提案：requirement 级验证使已完成交付汇报失效

状态：提案（未实施）
来源：2026-11-12 两次真实交付（`requirement-152e3ba0` UI 0.7.0、`requirement-363184c0` 插件 0.7.1）。

## 1. 复现步骤

1. 正常完成所有 Story，进入 requirement 级 `delivery` 阶段：
   - `report_stage`（delivery）→ `advance_stage` → checkpoint `pending`；
   - 真实用户 `checkpoint_decide` 批准，阶段变为 `completed`，汇报的 `contentVersion`/`evidenceVersion` 与阶段一致。
2. 为满足 `deliver_requirement` 的前置，调用 `record_verification`，目标为 **requirement**，逐条覆盖 requirement 的 acceptance / qualityChecks。
3. 观察：
   - 每条 requirement 级验证都会使 requirement 的最终阶段（delivery）`evidenceVersion` 递增；
   - delivery 阶段仍是 `completed`，但其 `report.evidenceVersion` 落后，`freshReport()` 返回 false；
   - `deliver_requirement` 报 `STAGE_BLOCKED: Requirement activities or confirmations are incomplete/stale`，details 只有 `stageId`。
4. 规避路径（本次实际执行）：
   - `reopen_stage` delivery（iteration 1→2，旧汇报/成果失效）；
   - 重新 `register_artifact` 交付记录、重记阶段检查、`report_stage`；
   - `advance_stage` 生成**新的 pending checkpoint**，必须再次由真实用户批准；
   - 之后 `deliver_requirement` 才能通过。

两次交付均出现该循环（UI 工程 21 条 requirement 验证、插件工程 9 条），各多出一次人工批准。

## 2. 影响面

- **流程正确性**：需求级验收无法在“已批准交付”之后补记，只能靠重开阶段；重开又触发新 checkpoint，形成“批准—补验证—再批准”循环。
- **人工成本**：每次交付至少两次真实用户确认，且第二次的汇报内容与第一次实质相同，只是 `evidenceVersion` 变了。
- **审计语义**：同一交付出现 iteration 1 与 2 两份记录，旧汇报/成果被标记失效；读者需要额外理解“为什么批准过的交付又重报”。
- **自动化**：Agent 无法自行完成交付（`checkpoint_decide` 是 USER_ACTION），只能反复请用户批准，长流程容易卡住。
- **受影响动作**：`record_verification`（target=requirement/story）、`report_stage`、`advance_stage`、`deliver_requirement`、`complete_story`（Story 级同构问题）。
- **不受影响**：纯 Story 内验收（先记 Story 验证再报最终阶段）已有契约说明，可按顺序规避。

## 3. 两种修复方案对比

### 方案 A：验证不再使“已完成且已批准”的阶段汇报失效

- 做法：`record_verification` 仅递增**未完成/等待确认**阶段的 `evidenceVersion`；对 `completed`（含 user checkpoint 批准）阶段，把新验证作为“追加证据”记录，但 `freshReport` 允许 `report.evidenceVersion <= stage.evidenceVersion`（或记录 `evidenceBaseline` 并在追加时保持汇报基线不变）。
- 优点：
  - 语义直观：补充证据不等于推翻已批准结论；
  - 交付流程只需一次人工批准；
  - 改动集中在 `touchContent`/`freshReport`/`appendVerification`，不动交付 API。
- 缺点/风险：
  - 需要区分“证据追加”和“内容变更”；若验证结果否定已完成结论，必须仍能触发重开；
  - `freshReport` 放宽后，审计上要显式列出“批准后追加的验证”，否则读者误以为批准时已覆盖；
  - 需要对 Story 级、requirement 级、stage 级分别定义“追加”语义并补测试。

### 方案 B：允许在已批准阶段刷新汇报，且刷新不重置人工批准

- 做法：`report_stage` 允许对 `completed` 阶段创建“证据刷新版”汇报；`advance_stage` 在内容版本未变、仅证据版本变化时复用现有 `approved` checkpoint，不生成新 pending checkpoint。
- 优点：
  - 保留“内容变更需重新批准”的严格边界；
  - 汇报仍是新记录，审计链完整；
  - 对现有 `deliver_requirement` 零改动（它只要求 freshReport）。
- 缺点/风险：
  - `report_stage` 的“仅 active/waiting 可报”约束要放开，需定义刷新汇报与旧汇报的关系（version 递增/替代）；
  - `advance_stage` 的 checkpoint 复用条件要精确（内容版本、证据版本、reportId），否则可能把真实内容变更误判为证据刷新；
  - 实现面比 A 大（report/checkpoint/advance 三处状态机）。

### 建议

优先 A，B 作为 A 的补充：A 解决“追加验证”的常态，B 保留给“需要重新汇报”的显式场景。两者都需新增测试：
- 已批准阶段追加 requirement 验证后 `deliver_requirement` 直接通过；
- 追加的验证若为 failed，仍应阻塞交付；
- Story 级同构场景（`complete_story` 前的 Story 验证追加）。
