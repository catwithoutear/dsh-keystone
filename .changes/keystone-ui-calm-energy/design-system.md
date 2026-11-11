---
artifact: design
status: draft
tags: [design]
description: "Keystone 设计规范：令牌映射与实测约束、排版/间距、组件状态、动效与图表准则、差距清单"
---
# 设计规范（0.7.0 草案，Story 1）

## 方法

- 基线：0.6.5 真实渲染，亮/暗 × 1440/820/480/390 × 五页签，40 张；证据与实测见 [evidence/baseline/README.md](../evidence/baseline/README.md)。
- 候选：`.agents/skills/ui-ux-pro-max`（CLI 2.15.0）的设计系统生成与定向检索，命令与取舍见 [research.md](../research.md)。
- 约束：只用宿主 `--dsw-alias-*` 或 `color-mix` 派生；不新增令牌；`scripts/check.mjs` 的颜色字面量检查不放宽。

## 技能取舍

**取用**：风格「Data-Dense Dashboard」（多图表/表格/KPI、明暗双支持、紧凑密度）；四条可访问性要求（对比度、键盘、可见焦点、reduced-motion）；dials `variance 5 / motion 4 / density 7`；UX/图表检索中的导航、状态、空态、图例与焦点检查项。

**弃用**：两次生成的营销 Pattern（Hero+Testimonials+CTA、Enterprise Gateway）；全部 hex 色板（真源是宿主令牌）；Google Fonts（Inter / Fira Code/Fira Sans）；GSAP 预设与 300–450ms 时长（超出 120–200ms 一次性反馈）；第三方组件示例。

## 颜色与令牌

### 规则（按实测收紧）

1. **可读文字只用 `label-primary` 或 `label-secondary`**。亮色下 `label-tertiary` 3.71、`label-caption` 2.13，均低于 4.5:1，只允许做图标/分隔线等非文字元素。
2. **状态色只做指示器**（色点、色条、图例色块），旁边必须有 `label-primary` 文字；不把 success/warn/idle 当作文字色。
3. **宿主描边是装饰发丝线**（合成后 1.09–1.62），不承担 3:1 边界；控件边界由「面层差 + 可见标签 + 2px 焦点环」共同承担。焦点环用 `brand-primary`（亮 18.9 / 暗 17.45）。
4. **软底色上的文字用 `label-primary`**；`accent-soft` 上正文实测 15.31（亮）/11.13（暗），可用；状态色压在同色软底上会退化（亮 2.09），禁止。
5. 品牌色只用于可行动项、选中、焦点与当前阶段；不铺满卡片。
6. 语义别名在 `.ks-root` 上定义一层，页面只引用别名。

### 语义别名（修正版）

| 别名 | 派生 | 使用限制 |
|---|---|---|
| `--ks-surface-1` | `bg-base` | 页面底 |
| `--ks-surface-2` | `bg-layer-1` | 普通卡、表头 |
| `--ks-surface-3` | `bg-layer-2` | 选中卡、输入底、折叠头 |
| `--ks-surface-raised` | `bg-layer-3` 或 `settings-card-fill` | 弹窗与浮层（`bg-elevated` 在 desktop 构建中**未定义**，不可用） |
| `--ks-line` | `border-l1` | 装饰性分隔 |
| `--ks-line-strong` | `border-l2` | 分区与表头描边 |
| `--ks-line-faint` | `color-mix(border-l1 55%, transparent)` | 行分隔 |
| `--ks-text` | `label-primary` | 正文、标题、指标 |
| `--ks-text-muted` | `label-secondary` | 所有辅助文字（元信息、时间、说明） |
| `--ks-text-quiet` | `label-tertiary` | **仅非文字**：图标、装饰线 |
| `--ks-text-on-accent` | `label-primary-foreground` | 主按钮文字 |
| `--ks-accent` | `brand-primary` | 焦点、选中、当前阶段 |
| `--ks-accent-fill` | `button-primary-fill` | 主按钮底 |
| `--ks-accent-soft` | `color-mix(brand-primary 10%, bg-layer-1)` | 选中行底（正文用 label-primary） |
| `--ks-success` / `--ks-warn` / `--ks-danger` / `--ks-info` / `--ks-idle` | 对应 `state-*-primary` | 仅色点/色条/图例 |
| `--ks-focus` | `brand-primary` + 2px outline / 2px offset | 键盘焦点 |

## 排版与空间

| 角色 | 字号 / 行高 | 字重 | 说明 |
|---|---|---|---|
| 工程标题 | 20–22 / 1.3 | 600 | 壳层与弹窗标题 |
| 分区标题 | 15–16 / 1.35 | 600 | 页内区块 |
| 正文 | 14 / 1.6 | 400 | 目标、说明、卡片正文 |
| 辅助 | 12.5–13 / 1.55 | 400 | 元信息、时间；颜色 `label-secondary` |
| 标签 | 12 / 1.3 | 500 | 按钮、徽章、列头 |
| 指标数值 | 22–26 / 1.15 | 600 | 关键事实带；`tabular-nums` |

- 间距刻度 4 / 8 / 12 / 16 / 24；区块 16–24，卡片内 12–16，同排 8；页面边距宽容器 24、窄容器 16。
- 圆角：控件 8、卡片 10、面板/弹窗 12、胶囊 999。
- 阴影只用于弹窗与悬浮菜单；普通卡用 1px 描边 + 面层差。
- 长标题两行截断并给 `title`；`overflow-wrap:anywhere` 处理长标识；不靠缩字号容纳文本。

## 组件与状态

| 组件 | 规格 | 状态 |
|---|---|---|
| Button | 高 28/32/36；primary/secondary/ghost/danger | hover +120ms、focus-visible 2px ring、disabled 有文字原因 |
| IconButton | 28/30 方形，图标 16/18/20，线宽 1.5 | 同上；`aria-label` 必填 |
| Badge / Pill | 高 20，圆角 999，文字 12 | 文字 + 色点；不用颜色单通道 |
| Card | 1px `--ks-line`，圆角 10，内距 12–16 | 普通/主卡/警示卡/列表行；hover 只提边框 |
| Metric | 数值 22–26 + 标签 12 | 可点击跳转；不造健康度 |
| Stage step | 点 + 标签 + 连接线 | 已完成/当前/等待确认/阻塞/未开始 |
| Table | 表头固定，行 hover，分隔 `--ks-line-faint` | 四态文本（当前/历史/过期/未知） |
| Chart container | 标题+来源/截至时间+图例+空态+回退表 | 空态给事实句 |
| Dialog | 圆角 12，吸底动作，`role=dialog` + `aria-modal` | 打开聚焦首字段、Esc 关闭并回焦、Tab 循环 |
| Tabs / segments | 下划线页签 + 分段 | 选中用 `--ks-accent`；键盘左右/Home/End |

## 动效与图表

- 过渡 140ms（hover 120ms、页签 180ms），只动颜色/边框/透明度/≤2px 位移；`prefers-reduced-motion: reduce` 全置 0ms。
- 保存与状态反馈为一次性提示（4s 淡出）或局部高亮；不用动画替代后端确认。
- 图表：配色用 `--ks-info/--ks-success/--ks-warn/--ks-quiet`，永远带图例与文字标签；空格与缺数据显示原因，不插值；G6 在挂载时用 `getComputedStyle` 解析颜色，主题变化重建。

## 与 0.6.5 的差距清单

| # | 现状（基线可见） | 目标 | 归属 |
|---|---|---|---|
| D1 | 正文 13px、辅助 11–12.5px | 14 / ≥12.5 | Story 2 |
| D2 | 一级/二级导航选中态弱 | 选中用 `--ks-accent` + 加粗 + 2px 底边 | Story 2 |
| D3 | 卡片权重接近、首屏无焦点 | 焦点卡 > 关键事实带 > 阶段脊柱 > 工作/成果 | Story 3 |
| D4 | 概览「最近成果」行文字重叠（light 1440） | 行内两列布局与换行规则修复 | Story 3 |
| D5 | 窄容器（390）工程头目标与计数重叠 | 工程头改两行/可折叠，不叠字 | Story 8 |
| D6 | 记录页多字段行在窄容器挤压 | 行改纵向分组或按容器查询折行 | Story 6/8 |
| D7 | 状态较多依赖色点 + 弱对比色 | 色点 + `label-primary` 文字，状态色不做文字色 | Story 2 |
| D8 | 洞察图表无图例/来源/回退 | 统一图表容器与回退表 | Story 6 |
| D9 | 控件边界靠 4% 发丝线 | 面层差 + 标签 + 焦点环，边界偏差在交付记录说明 | Story 2/9 |

## 后续 Story 的引用入口

- Story 2：本文件「颜色与令牌」「排版与空间」「组件与状态」；令牌审计见 [evidence/tokens.md](../evidence/tokens.md)。
- Story 3–7：本文件状态规则 + `design.md` 的页面结构与归属表；页面不得新增颜色字面量或本地动画时长。
- Story 8：对比度与窄容器约束；中文界面态需另设 locale 后补拍。
- Story 9：本文件的偏差（描边 3:1、`bg-elevated` 缺失）写入交付记录的「已知限制」。

## 未覆盖与风险

- 中文 UI 截图未覆盖（容器默认英文）；Story 8 补。
- `color-mix` 软底的原生回执是 `color(srgb …)`，需换算后计算对比度；本文件数值均已换算。
- 状态色在亮色下不达 3:1 属宿主主题事实，不由本轮改宿主；用「文字 + 形状」补偿。
