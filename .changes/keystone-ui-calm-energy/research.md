---
artifact: research
status: draft
tags: [research]
description: "ui-ux-pro-max 候选输出、取用与弃用、宿主令牌可用性审计（Story 1）"
---
# Research

## Sources

- 已安装技能：`.agents/skills/ui-ux-pro-max`（`ui-ux-pro-max-cli` 2.15.0，`init --ai universal`），数据表在 `data/*.csv`，检索脚本 `scripts/search.py`（Python 3.12.3，仅标准库）。
- 宿主令牌来源：`/opt/DeepSeek Harness/resources/app.asar`（desktop 0.2.2-rc.1，`dsh` 子树）。
- 需求基线：[specs/ui-refresh-requirements.md](../specs/ui-refresh-requirements.md)；设计：[design.md](../design.md)。

## Findings

### 技能调用（2026-11-11，工作目录为仓库根）

| 命令 | 输出 |
|---|---|
| `search.py "desktop engineering delivery workbench, dark and light, compact dashboard, calm energetic, existing theme colors" --design-system --project-name Keystone --variance 5 --motion 4 --density 7 --format markdown` | 候选一：Pattern「Hero + Testimonials + CTA」、Style「Dark Mode (OLED)」、indigo/violet 色板、Inter |
| `search.py "internal operations dashboard, engineering delivery console, data-dense, status pipeline, calm energetic, existing theme" --design-system ...` | 候选二：Pattern「Enterprise Gateway」、**Style「Data-Dense Dashboard」**（Light + Dark 均支持）、蓝+琥珀色板、Fira Code/Fira Sans |
| `search.py "dashboard navigation tabs status badges focus modal" --domain ux -n 8` | `.cache/uupm-out/ux-navigation.md` |
| `search.py "dashboard progress status chart legend empty state" --domain chart -n 8` | `.cache/uupm-out/chart.md` |
| `search.py "dashboard admin console workbench" --domain style -n 8` | `.cache/uupm-out/style.md` |
| `search.py "dashboard" --stack react -n 6` | `.cache/uupm-out/react.md`（本项目不用 React 组件库，只作可访问性/交互参考） |

原始输出保存在 `.cache/uupm-out/`（不入库）。

### 取用与弃用

**取用**

- 风格关键词与适用性：**Data-Dense Dashboard**（多图表/表格/KPI、信息密度、light+dark 均支持），与需求文档「专业工作台 + 紧凑密度」一致；作为风格基线写入规范。
- 可访问性要求：contrast-text-4.5、keyboard、visible-focus、reduced-motion —— 与 UI-01/UI-04/UI-11 对齐。
- 设计旋钮：variance 5（均衡）、motion 4（标准）、density 7（偏高密度），对应「克制的活力」。
- UX/图表检索结果中的结构与状态规则（导航、状态徽章、空态、图例、焦点）作为页面设计的检查项。

**弃用**

- 两个 Pattern（Hero+Testimonials+CTA、Enterprise Gateway）都是营销落地页结构，与内部工作台无关 → 不采用。
- 色板 hex（indigo/violet、蓝/琥珀）不能作为真源：Keystone 只允许宿主别名令牌与 `color-mix`，且要跟随 DSH 明暗主题 → 不采用，只在语义层（可行动/选中/状态）借鉴「少量强调色 + 中性主体」的分配方式。
- 字体（Inter、Fira Code/Fira Sans）需在线 Google Fonts → 不采用，继续继承宿主字体，只调字号/字重/行高/字距。
- GSAP 动效预设与时长（300–450ms）超出「120–200ms 一次性反馈」的约束 → 不采用，保留 reduced-motion 要求。
- 技能给的组件示例（shadcn/Radix 等）不引入。

### 宿主令牌可用性

`app.asar` 中带定义的 `--dsw-alias-*` 令牌共 **114** 个（`grep -ao -- "--dsw-alias-[a-z0-9-]*:"` 去重）。设计里计划新增使用的 29 个候选中，28 个存在；**`--dsw-alias-bg-elevated` 未定义**，改用 `bg-layer-3` 或 `settings-card-fill`。明细见 [evidence/tokens.md](../evidence/tokens.md)。

### 基线准备

- `.cache/dsh-keystone-0.6.5.tgz`：`npm pack --ignore-scripts`，28 成员、644,326 字节，仅作隔离安装证据，不入库、不交付。
- 隔离镜像 `dsh-keystone-verify:0.2.2-rc.1-desktop` 已存在（由 `app.asar` 的 `dsh/` 子树构建），可用于 0.6.5 基线渲染。

## Open Questions

- 亮/暗主题下各语义别名对的实际对比度要在渲染后采样，静态令牌值不能替代（Story 1 剩余工作）。
- 场景 A–G 的 seed 事实构造方式：复用 `.cache/docker-workbench/ui-reset/build-seed.mjs` 的思路，新脚本入 `evidence/` 并标注「构造数据」。
