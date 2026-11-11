---
artifact: test-report
status: draft
tags: [validation]
description: "Story 1 验证报告：执行的检查、观察结果、差距与未覆盖范围"
---
# Story 1 验证报告

## 执行的检查

| 检查 | 命令/方式 | 观察结果 |
|---|---|---|
| 静态合同 | `node scripts/check.mjs` | 通过：18 个入口/模块、双语键平衡、SVG 安全、manifest、无颜色字面量 |
| 全量测试 | `node --test test/*.js` | 285 项通过，0 失败，0 跳过（3.4s） |
| 客户端构建 | `node scripts/build-client.mjs --check` | exit 0（`client.js` 与 `client.src.js` 一致） |
| 基线渲染 | 隔离容器 `dsh-keystone-verify:0.2.2-rc.1-desktop` + `agent-browser` | 40 张：亮/暗 × 1440/820/480/390 × 五页签 |
| 令牌存在性 | `app.asar` 定义扫描 | 114 个已定义 `--dsw-alias-*`；29 个候选中 28 个存在，`bg-elevated` 缺失 |
| 对比度 | 渲染内 `getComputedStyle` + WCAG 计算 | 18 组 × 2 主题；亮色 7 组不达标（tertiary 3.71、caption 2.13、success 2.28、warn 2.15、idle 1.48、描边 1.09–1.32、成功软底 2.09） |

## 观察结果

- 交付物齐备：`design-system.md`、`research.md`、`evidence/tokens.md`、`evidence/baseline/`（40 张 + manifest + 对比度原始数据）。
- 基线中可复现三个缺陷：概览「最近成果」行重叠（亮 1440）、390 工程头目标与计数重叠、390 记录页多字段行挤压。
- 不达标项已转为使用规则（可读文字只用 label-primary/secondary；状态只做指示器；描边不承担 3:1 边界），并进入已知限制。

## 差距与已知限制

1. 「控件边界 ≥3:1」在宿主主题下达不到，需在交付记录中作为已知限制说明。
2. `--dsw-alias-bg-elevated` 未定义，浮层改用 `bg-layer-3`/`settings-card-fill`。
3. 基线截图是英文 UI（容器默认 locale），中文界面态未覆盖。
4. 任务验收为 leader 自查（basis=review），独立三视角复审在 Story 9。

## 未覆盖

- 中文界面截图与文案完整性。
- 场景 C（执行中/停止请求/未知执行）需要真实模型执行，本轮 seed 无法构造。
- 键盘全流程、`prefers-reduced-motion`、真实用户走查。
- Story 2–9 的视觉结果（本 Story 只做基线与规范）。
