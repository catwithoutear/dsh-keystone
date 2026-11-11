---
artifact: evidence
status: draft
tags: [evidence]
description: "Story 4 工作页：任务卡主次、看板列头与阶段五态梯度"
---
# Story 4 证据（工作）

## 改动

- 任务卡顺序改为 **标题 → 状态（+注意原因）→ 归属（Story/阶段/负责人）→ 摘要 → 一个主操作 + Details**；标题字号 12.5 → 14px，摘要 12.5px。
- 看板列头保留状态点 + 名称 + 真实计数；空列提供中性 `laneEmpty` 文案与“显示空状态”切换。
- 阶段面板新增五态梯度：`pending / current / confirm / blocked / done`，以「色点 + 文字标签」渲染（`.ks-stage-state` + `data-state`），阻塞仍由 `StageLinks` 提供可导航的前置证据。
- 新增双语消息键 `stageState.*`；全部使用 `--ks-*` 语义令牌，色点仅作指示、文字承载语义。

## 门禁

| 检查 | 结果 |
|---|---|
| `build-client` | 通过，`client.js` 1,789,645 字节 |
| `check.mjs` | 通过（18 模块、双语键、无颜色字面量） |
| `node --test` | **285 通过，0 失败** |

## 渲染

`light/1440/work.png`、`dark/1440/work.png`（其余页签各一组）。亮色 1440 可见两个看板列（Awaiting acceptance / To execute），列头状态点与计数、卡片层级与单一主操作清晰。

## 已知限制

- 其他容器宽度与键盘流程在 Story 8 统一验证；页签点击偶发不稳定，非本 Story 验收项。
