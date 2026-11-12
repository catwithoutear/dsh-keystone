---
artifact: evidence
status: draft
tags: [evidence]
description: "Story 6 记录与洞察：待确认首屏、时间线、依赖图可解释与追踪四态"
---
# Story 6 证据（记录与洞察）

## 改动

- 记录页沿用「当前待确认 → 历史 → 汇报 → 问题」顺序；待确认卡显示绑定行（report/content/evidence version）与将放行动作，证据新鲜度可直接比较（既有实现核对）。
- 依赖图新增工具条与图例：`Find a node` 搜索、`Reset view` 重置（清空过滤/定位并 fitView）；图例列出 Requirement/Story/Stage/Task/Criterion 与边类型 `depends_on / implements / contains`。
- 搜索命中列表可点击「定位」节点（G6 `focusElement`）；节点 > 80 时默认切换为节点列表并给出「仍要查看图形」，避免过密不可读。
- 追踪表每行改为四态徽章：已覆盖 / 证据过期 / 缺少证据 / 未知（色点 + 文字 + 结果），不出现覆盖率数字。
- 流动图新增数据来源与范围说明（事件推导、起止日期、缺失不插值）与柱/表图例说明。
- 新增双语键：`insight.search/reset/type.*/edgeKinds/dense/showGraph/picked`、`trace.state.*`、`flow.source/legend`。

## 门禁

| 检查 | 结果 |
|---|---|
| `build-client` | 通过，`client.js` 1,795,820 字节 |
| `check.mjs` | 通过（18 模块、双语键、无颜色字面量） |
| `node --test` | **285 通过，0 失败** |

## 渲染

`light/1440/insight.png`：搜索框、重置按钮、五类节点图例与边类型、22 节点依赖图、Edge list 折叠。`records.png` 为记录页对照。

## 已知限制

- 图内节点标签在密集区域有重叠，G6 布局与缩放在 Story 8 统一复核。
- 过密列表回退阈值 80 未在本 seed（22 节点）中触发，仅代码核对与静态检查覆盖。
