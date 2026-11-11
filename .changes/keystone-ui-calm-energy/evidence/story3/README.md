---
artifact: evidence
status: draft
tags: [evidence]
description: "Story 3 概览改造：焦点卡、关键事实带、阶段脊柱与首屏证据"
---
# Story 3 证据（概览）

## 改动（client.src.js `ProjectOverview`）

- 焦点卡按明确顺序排列：**待确认 checkpoint → 需注意任务 → 待验收任务 → 需注意阶段 → 已登记问题**；每条给出标题、原因/归属（阶段与 Story）与一个直达动作。
- 新增**关键事实带**：待我处理 / 执行中 / 待验收 / 已验收 四个指标，数值来自 `overviewFacts(req, scope)`（与当前范围一致），点击跳到任务看板对应分组。
- **阶段脊柱**保留按公共工作 / Story 分组；步骤按钮的 `title` 追加 `stageAttentionReason`，当前阶段强调、完成弱化、未开始弱化。
- 无待办时焦点卡显示中性事实句 `overview.noRecordedActions`，使用中性表面，不使用成功色或健康态。
- 修正成果行布局：`.ks-result-main` 增加 `flex:1;min-width:0`，标题 `overflow-wrap:anywhere`，消除基线中「最近成果」行的文字重叠。
- 新增样式：`.ks-facts`、`.ks-fact`（含 hover/focus-visible 与 attention 边框）；全部使用 `--ks-*` 语义令牌。

## 门禁

| 检查 | 结果 |
|---|---|
| `node scripts/build-client.mjs` | 通过，`client.js` 1,788,192 字节 |
| `node scripts/check.mjs` | 通过（18 模块、双语键、无颜色字面量） |
| `node --test test/*.js` | **285 通过，0 失败** |

## 渲染（隔离 desktop 容器，亮/暗 1440）

`light/1440/overview.png`、`dark/1440/overview.png`（另有 work/delivery/records/insight 各一组）。

亮色 1440×900 首屏可见：工程头、焦点卡（Needs you 1 / 1 results to review / 实现概览焦点卡 / Review results）、四个事实指标、阶段脊柱起始三行。暗色同结构。

## 已知限制

- 页签点击在个别运行不稳定，其余页签截图只作参考；场景矩阵与多宽度在 Story 8 统一补齐。
- 无待办/空工程的截图留到 Story 8 的场景 A（本轮只做代码与结构核对）。
