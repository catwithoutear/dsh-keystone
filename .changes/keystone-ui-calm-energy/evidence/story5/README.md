---
artifact: evidence
status: draft
tags: [evidence]
description: "Story 5 工程卡首行与交付分层"
---
# Story 5 证据（工程目录与交付）

## 改动

- 工程卡新增 `ks-project-status` 首行事实：待用户处理数（waiting confirmations + submitted tasks）以警告文字呈现，右侧只保留一个不同权的 `acceptedCount`；Story 数与活动执行数降为次要 chips。
- 目标保留两行截断；工作区名留在页脚，工程 ID/路径/校验值保留在默认折叠的「技术详情」。
- 交付回执 `DeliveryRecord` 增加「计划交付 / 已登记交付记录」状态点与文字（`deliveryPlanned`/`deliveryRecorded`），已有成果单独成段（`existingResults`），无回执时给 `deliveryRecordMissing` + `deliveryNextStep` 两步说明。
- 新增双语键 `needsYouCount`、`nothingNeedsYou`、`deliveryPlanned`、`deliveryRecorded`、`deliveryNextStep`、`existingResults`。

## 门禁

| 检查 | 结果 |
|---|---|
| `build-client` | 通过，`client.js` 1,790,774 字节 |
| `check.mjs` | 通过 |
| `node --test` | **285 通过，0 失败** |

## 渲染

`projects-1440.png`（1440 亮色）：工程卡首行「1 need your decision」+「Accepted 0 / 2 tasks」，目标两行摘要、2 planned deliverables、工作区名与 Open/技术详情。截图上层的 “Get started” 是宿主引导弹窗，与工程卡无关。

## 已知限制

- 工程列表未纳入常规五页签截图矩阵；本 Story 只补这一张 1440 亮色。
- 交付页三层在未交付工程上以「计划交付」呈现；完整四态与失败原因在 Story 8 场景 F 复验。
