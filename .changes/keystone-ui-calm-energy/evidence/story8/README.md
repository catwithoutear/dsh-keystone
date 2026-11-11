---
artifact: evidence
status: draft
tags: [evidence]
description: "Story 8 四宽度、键盘、减少动画与场景矩阵"
---
# Story 8 证据（响应式、可达性与场景复现）

## 四宽度与溢出（工具测量）

隔离 desktop 容器、`story2.sh` 驱动，亮/暗 × 1440/820/480/390 共 8 组，`documentElement` 与 `.ks-root` 的横向溢出均为 **0**；面板宽度 1155 / 759 / 475 / 385。原始数据：`overflow.jsonl`、`panel-widths.txt`。

## 键盘与减少动画（工具测量）

- 页签：聚焦当前页签后按 `ArrowRight`，`aria-selected` 从 Overview 移到 Work，焦点仍在 `.ks-tab`（`keyboard.jsonl`）。
- 减少动画：`set media light reduced-motion` 后 `matchMedia("(prefers-reduced-motion: reduce)")` 为 `true`，页签 `transition-duration` 为 `0s`（`reduced-motion.json`），截图 `scenario-G-reduced-motion.png`。
- 图表替代：依赖图保留 Edge list 技术详情；筛选为原生 input/select。

## 场景 A–G

| 场景 | 证据 | 构造说明 |
|---|---|---|
| A 空工程 | `scenario-A-list.png` | 无 seed 的独立运行，工程列表空态 |
| B 多 Story 并行 | `light/1440/overview.png`、`work.png` | seed 工程（两条 Story，一条待验收） |
| C 执行中与未知 | **未覆盖** | headless profile 无模型，Start execution 禁用；未构造 attempts |
| D 成果与过期验证 | `scenario-D-stale.png` | seed 后 `record_verification` + `update_story` 推进版本，页面显示「Inputs changed; review them before continuing.」 |
| E 只读与可确认会话 | 各截图上方的只读横幅（如 `light/1440/overview.png`） | seed 会话非 leader，天然只读 |
| F 多主题多宽度 | 40 张矩阵 + overflow 数据 | 同数据、同主题成对 |
| G 仅键盘与减少动画 | `scenario-keyboard.png`、`scenario-G-reduced-motion.png`、`keyboard.jsonl`、`reduced-motion.json` | 见上 |

## 已知限制

- **场景 C 未构造**：容器内无可用模型，派发按钮禁用，未生成 running/unknown attempts；该状态目前由代码与既有测试覆盖，需在真实 DSH 会话补一次走查。
- 780–820 之间的中间宽度未覆盖；`scenario-D-stale.png` 的「证据已过期」具体行位于验证列表下方，本截图显示的是失效提示。
