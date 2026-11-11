---
artifact: design
status: draft
tags: [design]
description: "「克制的活力」视觉与交互设计：令牌映射、组件原语、页面结构、Story 归属、技能取用方式与验证缝"
---
# Design

## Detailed Design Index

| Area | Section |
|---|---|
| 目标与边界 | [Outcome and Boundaries](#outcome-and-boundaries) |
| 信息架构 | [Information Architecture](#information-architecture) |
| 视觉系统 | [Visual System](#visual-system) |
| 颜色与令牌 | [Color and Token Strategy](#color-and-token-strategy) |
| 组件原语 | [Component Inventory](#component-inventory) |
| 页面设计 | [Page Designs](#page-designs) |
| 归属与接口 | [Interfaces, Ownership and Dependencies](#interfaces-ownership-and-dependencies) |
| 保留合同 | [Preserved Contracts](#preserved-contracts) |
| 技能取用 | [How ui-ux-pro-max Is Used](#how-ui-ux-pro-max-is-used) |
| 验证缝 | [Verification Seams](#verification-seams) |
| 风险与回滚 | [Risks and Rollback](#risks-and-rollback) |

## Outcome and Boundaries

以 [requirements](requirements.md) 的 UI-01…UI-11 与场景 A–G 为验收依据。改动集中在 `client.src.js`（呈现层、样式层、消息表、内联图标）、`locale/en.json`、`locale/zh.json`、`test/`、`docs/`、`README.md`、`CHANGELOG.md`、`package.json` 版本号与本变更目录。Host 侧 `src/*.js`、`index.js`、`cordis.patch.yml`、构建脚本逻辑、依赖与权限路径不改。

设计必须同时满足三件事：宿主令牌约束下的颜色单一来源、真实数据语义不被视觉改写、五组入口与既有业务动作全部可达。

## Information Architecture

一级入口保持五个，名称与顺序不变；二级内容允许在组内重排，但不新增或删除业务能力。

| 一级 | 二级 | 页面职责 | 主视觉锚 |
|---|---|---|---|
| 概览 | projectOverview | 现在怎样、要我做什么、正在做什么、最近交出什么 | 当前焦点卡 |
| 工作 | tasks、stages | 任务看板/列表与阶段推进 | 看板泳道与阶段脊柱 |
| 交付 | stories、evidence、design | 计划交付、已有成果、设计评审 | Story 边界卡与成果卡 |
| 记录 | reports、integration、history | 待确认汇报、集成、活动记录 | 待确认汇报 |
| 洞察 | dependencies、traceability、timeline、flow | 只读探索 | 依赖图与追踪表 |

页面地图（Mermaid 源）：

```mermaid
flowchart TD
  A[工程目录] -->|打开工程| B[工程壳层：返回/标题/状态/刷新/操作]
  B --> C[概览]
  B --> D[工作]
  B --> E[交付]
  B --> F[记录]
  B --> G[洞察]
  C --> C1[当前焦点卡]
  C --> C2[关键事实带]
  C --> C3[阶段脊柱]
  C --> C4[当前工作]
  C --> C5[最近成果]
  D --> D1[任务看板/列表]
  D --> D2[阶段面板]
  E --> E1[计划交付]
  E --> E2[已有成果]
  E --> E3[设计评审]
  F --> F1[待确认汇报]
  F --> F2[问题/决定]
  F --> F3[工作区与集成]
  F --> F4[活动记录]
  G --> G1[依赖图]
  G --> G2[追踪表]
  G --> G3[时间线]
  G --> G4[流动]
  B -.- M[弹窗层：新建工程、任务详情、动作表单、高级 JSON、设置]
```

结构规则：

- 工程壳层只有一行工具栏，不叠加第二行说明；范围选择与关键事实在工具栏下方一行内。
- 概览不再平铺「同等重要」的计数与说明，改为「焦点 → 事实 → 阶段 → 工作 → 成果」的阅读顺序。
- 记录页先给待确认汇报，其余分区分组折叠；活动记录与时间线保留原因与结果，不显示原始对象。
- 洞察页每个视图有统一图表容器：标题、来源/截至时间、图例、空态、表格或文本回退。

## Visual System

### Typography

| 角色 | 字号/行高 | 字重 | 用法 |
|---|---|---|---|
| 工程标题 | 20–22 / 1.3 | 600 | 壳层标题、弹窗标题 |
| 分区标题 | 15–16 / 1.35 | 600 | 页内区块、卡片组 |
| 正文 | 14 / 1.6 | 400 | 目标、说明、卡片正文 |
| 辅助 | 12.5–13 / 1.55 | 400 | 元信息、计数说明、时间 |
| 标签 | 12 / 1.3 | 500 | 徽章、按钮、列头 |
| 指标数值 | 22–26 / 1.15 | 600 | 关键事实带、计数 |
| 技术元信息 | 12 / 1.45 | 400 | 折叠层内的 ID、路径、版本 |

数值、版本、时间统一 `font-variant-numeric: tabular-nums`。字体继承宿主，不引入在线字体。中文长标题允许两行截断并提供 `title` 全文；不靠缩小字号容纳文本。

### Space, Radius and Elevation

- 间距刻度：4 / 8 / 12 / 16 / 24。区块之间 16–24，卡片内 12–16，同排元素 8。
- 页面边距：容器宽度 ≥900px 时 24，窄容器 16。
- 圆角：控件 8，卡片 10，面板/弹窗 12，胶囊 999。
- 层次：普通卡 = 1px 边框 + 表面层差；不再使用整块重底色或彩色顶边。
- 阴影只用于弹窗与悬浮菜单（沿用现有 `0 12px 30px` / `0 18px 50px` 与 `bg-mask-1`）。

### Motion

- 基础过渡 140ms `ease-out`；页签/面板切换 180ms；hover 120ms。
- 只过渡颜色、边框、透明度与 ≤2px 的位移；不做卡片漂浮、循环呼吸、弹跳。
- 状态与保存反馈为一次性提示（进入后 4s 淡出）或局部高亮，不用动画替代后端确认。
- `prefers-reduced-motion: reduce` 时过渡与动画置 0ms，布局与功能不变。

### Iconography

- 只用现有 `Glyph` 的内联 SVG，规格 16（行内）、18（卡片头）、20（工具栏）；线宽统一 1.5。
- 不使用 emoji、彩色填充图标、图标字体。装饰性图标 `aria-hidden`，可交互图标要有 `aria-label`。

## Color and Token Strategy

### Rule

单一来源：所有颜色来自宿主 `--dsw-alias-*`，或由这些令牌 `color-mix()` 派生。客户端只定义语义别名（`--ks-*`），不写十六进制/rgba，`scripts/check.mjs` 的颜色检查不放宽。

### Token inventory (measured)

本机 `app.asar` 内实测约 130 个 `--dsw-alias-*` 令牌，客户端当前使用 22 个。本轮计划在现有 22 个的基础上，按用途新增使用下列令牌（Story 1 负责逐个确认在 desktop 构建中已定义，未定义的用相邻令牌替代并记录）：

| 用途 | 令牌 |
|---|---|
| 表面层次 | `bg-base`、`bg-layer-1`、`bg-layer-2`、`bg-layer-3`、`bg-elevated`、`settings-card-fill`、`bg-overlay`、`bg-skeleton` |
| 文本 | `label-primary`、`label-secondary`、`label-tertiary`、`label-caption`、`label-primary-foreground`、`label-dimmed` |
| 描边 | `border-l1`、`border-l2`、`border-l3`、`border-l4`、`settings-card-stroke` |
| 品牌与交互 | `brand-primary`、`brand-text`、`button-primary-fill`、`button-primary-hover`、`button-primary-dimmed`、`interactive-bg-hover`、`interactive-bg-active`、`interactive-bg-hover-accent`、`button-ghost-active-fill` |
| 状态 | `state-success-primary/secondary/tertiary`、`state-warn-primary/secondary/tertiary`、`state-warn-label`、`state-error-primary/secondary`、`state-business-primary/secondary/tertiary`、`state-idle-primary`、`state-done-primary` |
| 技术详情 | `markdown-code-block`、`markdown-inline-code`、`markdown-tag` |
| 滚动区 | `scrollbar-bg-l1`、`scrollbar-bg-l2`、`scrollbar-hover-l1`、`scrollbar-hover-l2` |

### Semantic aliases

在 `.ks-root` 上派生一层 Keystone 语义别名，页面与组件只引用这一层：

| 别名 | 派生 | 用途 |
|---|---|---|
| `--ks-surface-1` | `bg-base` | 页面底 |
| `--ks-surface-2` | `bg-layer-1` | 普通卡、表头 |
| `--ks-surface-3` | `bg-layer-2` | 选中卡、折叠头、输入底 |
| `--ks-surface-raised` | `bg-elevated` / `settings-card-fill` | 弹窗与浮层 |
| `--ks-line` | `border-l1` | 默认描边 |
| `--ks-line-strong` | `border-l2` | 分区与表头描边 |
| `--ks-line-faint` | `color-mix(in srgb, var(--dsw-alias-border-l1) 55%, transparent)` | 行分隔 |
| `--ks-text` | `label-primary` | 正文与标题 |
| `--ks-text-muted` | `label-secondary` | 辅助文字 |
| `--ks-text-faint` | `label-tertiary` | 时间、来源 |
| `--ks-text-caption` | `label-caption` | 技术说明 |
| `--ks-text-on-accent` | `label-primary-foreground` | 主按钮文字 |
| `--ks-accent` | `brand-primary` | 选中、焦点、当前阶段 |
| `--ks-accent-fill` | `button-primary-fill` | 主按钮底 |
| `--ks-accent-soft` | `color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, var(--ks-surface-1))` | 选中行底 |
| `--ks-success` / `--ks-success-soft` | `state-success-primary` / `color-mix(... 10%, surface-1)` | 已验收、已完成 |
| `--ks-warn` / `--ks-warn-soft` | `state-warn-primary` / `color-mix(... 12%, surface-1)` | 待确认、等待 |
| `--ks-danger` / `--ks-danger-soft` | `state-error-primary` / `color-mix(... 10%, surface-1)` | 失败、阻塞 |
| `--ks-info` / `--ks-info-soft` | `state-business-primary` / `color-mix(... 10%, surface-1)` | 执行中、进行中 |
| `--ks-idle` | `state-idle-primary` / `label-tertiary` | 未开始、无数据 |
| `--ks-focus` | `brand-primary` + 2px outline / 2px offset | 键盘焦点 |

### State mapping (text + shape redundancy)

| 事实 | 视觉 | 文字/图形冗余 | 禁止 |
|---|---|---|---|
| 已验收 / 已完成 | success 文字 + 细边 + 色点 | 「已验收」＋ ✓ | 只用绿色块 |
| 执行中 / 进行中 | business 文字 + 色点 | 「执行中」＋ ● | 循环动画、进度条假进度 |
| 待确认 / 等待 | warn 文字 + 细边 | 「待确认」＋ ◐ | 与成功同色 |
| 失败 / 阻塞 | error 文字 + 细边 | 「失败/阻塞」＋ ! | 只靠颜色 |
| 未开始 / 空闲 | idle 文字 | 「未开始」＋ ○ | 用成功色表示空状态 |
| 未知 / 待核对 | error 或 warn + 虚线边 | 「未知，需核对」 | 显示为完成 |
| 过期 / 失效 | warn + 删除线或「过期」标签 | 文字标注 | 静默降级为当前 |
| 无数据 | 中性文字 | 「暂无登记」 | 绿色「全部正常」 |

## Component Inventory

Story 2 交付原语与状态；页面 Story 只组合，不各自发明样式。

| 组件 | 变体 / 状态 | 归属 |
|---|---|---|
| Button / IconButton | primary、secondary、ghost、danger；hover/focus/disabled；高 28/32/36 | Story 2 |
| Badge / Pill | status、count、scope；文字+色点；不单靠颜色 | Story 2 |
| Card | 普通、主卡、警示卡、列表行；hover/focus/selected | Story 2 |
| Metric | 数值 + 标签 + 可跳转；2–4 个一组 | Story 2 |
| Stage spine / step | 已完成、当前、等待确认、阻塞、未开始 | Story 2 原语，Story 3/4 组合 |
| Kanban column / task card | 列头计数、卡片主次、折叠描述 | Story 4 |
| Table | 表头固定、行 hover、四态文本 | Story 2 原语，Story 6 使用 |
| Chart container | 标题、来源/截至时间、图例、空态、回退表 | Story 2 原语，Story 6 使用 |
| Timeline row | 日期分组、类型、操作者、对象、结果 | Story 6 |
| Dialog | 标题、正文滚动、吸底动作、错误区、焦点陷阱 | Story 7 |
| Form field / fieldset / choices | 标签、说明、必填、错误、只读 | Story 7 |
| Tabs / segments | 一级页签、二级分段；选中态与键盘左右 | Story 2 |
| Empty / Skeleton / Note | 事实句、加载骨架、提示条 | Story 2 |
| Details disclosure | 技术信息默认折叠 | Story 2 |

## Page Designs

### 工程目录（UI-05）

- 顶部一行：标题/计数、刷新、设置、新建工程（主按钮）。
- 搜索与状态筛选一行；结果按状态与最近更新排序，规则在页内说明。
- 工程卡：第一行名称 + 推进状态 + 更新时间（数据可得时）；第二行目标摘要两行；第三行 2–3 个不同权事实（待我处理优先，其次执行中、已验收）；底部「打开工程」主路径；工作区与工程 ID 进折叠技术信息。
- 空目录：一句事实 + 「新建工程」主操作，不出现健康度或百分比。

### 概览（UI-06）

- 紧凑工程头：标题、状态、目标（两行截断）、刷新、操作菜单。
- 当前焦点卡：待确认、待验收、失败、阻塞中最重要的一个或一组；显示原因、归属对象、直达动作；排序规则固定并在文案中可解释；无事项时显示中性事实句。
- 关键事实带：2–4 个指标（待我处理、执行中、待验收、已验收），与当前 Story 范围一致，可点开到对应视图。
- 阶段脊柱：按公共工作与 Story 分组；当前阶段强调，已完成弱化但可展开；阻塞/待确认注明原因并给前置证据入口。
- 当前工作：任务标题、归属 Story、责任会话、实际状态；最近成果：名称、类型、检查依据、时间，可跳转。
- 工程信息折叠（ID、路径、策略、模板）。

### 工作（UI-07）

- 看板/列表切换（沿用偏好设置）；搜索与状态筛选。
- 任务卡：标题 → 状态与注意原因 → 负责人/Story/阶段 → 一个主操作；长描述折叠；技术编号进详情弹窗。
- 看板列头：状态点、标题、真实计数；空列给中性说明。
- 阶段面板：五态梯度，前置阻碍可导航，动作按钮受 Host 决定，禁用给原因。

### 交付（UI-08）

- 二级分段：计划交付、已有成果、设计评审。
- Story 卡：范围、非目标（明确「不负责什么」）、依赖、状态、验收摘要、worktree 概览；操作区分主次。
- 成果卡：名称、所属工作、检查依据、当前/历史/过期/未知标签；预览与下载就地可用；路径、版本、校验值、原始 JSON 进折叠技术信息。
- 计划交付与已有成果在标题、底色层级与文案上明确区分。

### 记录（UI-09）

- 待确认汇报置顶：版本、确认对象、将放行的动作、证据新鲜度、跳转证据。
- 分区：阶段汇报、问题、决定、工作区与集成、活动记录；每区可折叠并显示计数。
- 时间线行：时间、类型、操作者、对象、结果；展开详情不改变滚动位置与焦点。
- 异常与不确定写入用 `Note`/`ErrorBox` 就地显示，不压在弹窗背后。

### 洞察（UI-10）

- 依赖图：宿主配色、实体与关系图例、选中突出上下游并弱化其余、搜索/定位/重置、过密回退为边表。
- 追踪表：固定表头；缺证据/已覆盖/过期/未知分列或分标签；不展示覆盖率数字；行显示目标 ID 与验证版本，可据此定位对象与验证记录。
- 时间线：日期分组、事件标记、主体与结果；分页保持焦点。
- 流动：柱状图有坐标、单位、图例、数据范围与来源；空/缺数据显示说明，不插值补历史。

### 弹窗与表单（UI-11 交互部分）

- 弹窗：`role="dialog"`、`aria-modal`、标题关联；打开聚焦首个字段或标题；Tab 循环；Esc 关闭并回焦触发元素；吸底动作区；错误区内联。
- 表单：字段分组按业务问题、必填标记、行内错误、只读态禁用提交并给原因；版本冲突提示保留草稿与重试入口。
- 一次性反馈：保存/状态变更用提示条，不用全屏庆祝或持续动画。

## Interfaces, Ownership and Dependencies

`client.src.js`（main `ad42b45`）的模块边界与各 Story 归属：

| Story | 拥有（可改） | 读取/复用的接口 | 依赖 | 不得改动 |
|---|---|---|---|---|
| 1 基线与设计规范 | `.changes/keystone-ui-calm-energy/**`、`.cache/uupm/**`（不入库） | 需求文档、宿主令牌、现有页面 | — | `client.src.js`、`locale/*`、`src/**` |
| 2 视觉骨架与组件原语 | `CSS`（`client.src.js:782`）、`WORKBENCH_CSS`（`:894`）、原语组件 `Button`/`IconButton`/`Status`/`Empty`/`Note`/`Heading`/`Glyph`（`:1479`–`:1561`）、页签壳层与 `GROUPS`（`:3519`） | `usePreferences`、`appearanceOf`、`MESSAGES` 键表 | 1 | 业务视图函数签名、RPC、权限判定 |
| 3 概览 | `ProjectOverview`（`:3003`）及其样式块 | `overviewFacts`（`:1246`）、`storyGroups`（`:1293`）、`stageAttentionReason`（`:1239`）、`projectCounts`（`:1111`） | 2 | 视图入参形状、查询投影 |
| 4 工作 | `TasksView`（`:2562`）、`StagesView`（`:2435`）及其样式 | `boardLanes`（`:1264`）、`taskLane`（`:1097`）、`stagePrerequisites`（`:1155`） | 2 | 任务状态机、拖拽语义（不引入）、权限 |
| 5 目录与交付 | `StoriesView`（`:2405`）、`EvidenceView`（`:2773`）、`DesignView`（`:3235`）、目录卡与筛选 | `recordInScope`、`artifactRecordContext`（`:1279`）、`ArtifactFile`（`:2630`）、文件读取与下载校验 | 2 | `artifactLocation` 与字节校验、下载语义 |
| 6 记录与洞察 | `ReportsView`（`:2830`）、`HistoryView`（`:2933`）、`InsightDependencies`（`:3155`）、`InsightTraceability`（`:3198`）、`InsightTimeline`（`:3214`）、`FlowView`（`:3132`） | `insight`/`flow` 只读投影、G6 版本 | 2 | insight/flow 查询与数据形状、G6 依赖版本 |
| 7 弹窗与表单 | 弹窗容器、`ActionForm`（`:2234`）容器层与字段呈现、`useWorkbench` 中的弹窗状态 | 动作 schema、`record_verification` 字段、草稿与版本捕获 | 2 | 提交合同、CAS/rebase、幂等键、权限 |
| 8 响应式与场景 | 容器查询断点、键盘与 reduced-motion 规则、`.changes/<id>/evidence/**` | 全部页面组件 | 3–7 | 页面结构与数据语义 |
| 9 证据与交付 | `docs/**`、`README.md`、`CHANGELOG.md`、`package.json` 版本、测试补充 | 全部前序产物 | 8 | Host/Engine/Store、依赖与构建逻辑 |

共享约定：

- 样式只在 `CSS`/`WORKBENCH_CSS` 与组件原语里扩展；页面不得新增颜色字面量或本地动画时长。
- 页面组件签名（props 形状）与后端的 `query` 投影不改；需要新展示信息时从现有字段派生。
- 任何新增文案先加 `MESSAGES` 键，再由 `locale/en.json`、`locale/zh.json` 同步（`check.mjs` 校验键一致）。

## Preserved Contracts

- `useWorkbench` 的列表/详情/watch、错误 envelope、写入 pending 与 revision 等待。
- `ActionForm` 的快照捕获、字段与 JSON/高级模式、rebase、checkpoint 绑定与幂等请求身份。
- `artifactLocation`/文件读取/下载字节与版本校验、当前会话身份、错误映射。
- 权限：`canMutate !== true` 时只显示浏览模式与负责会话入口，不新增写通道。
- 业务语义：状态、计数、阶段推进、验收与结论全部来自已登记事实；UI 不推断通过。
- 双语键平衡；颜色字面量与私有 UI 包导入继续被静态检查拒绝。

## How ui-ux-pro-max Is Used

技能是设计辅助，不是设计真源（需求文档 §8）。取用方式：

1. 克隆到 `.cache/uupm`（已 gitignore，不入库、不打包），用 `python3 src/ui-ux-pro-max/scripts/search.py` 调用。
2. 输入抽象产品描述，不含私有仓库内容或真实业务数据：
   `desktop engineering delivery workbench, dark and light, compact dashboard, calm energetic, existing theme colors`。
3. 起点参数：`--design-system --variance 5 --motion 4 --density 7`；对任务看板、导航、弹窗焦点、状态反馈、依赖图与图表分别跑 `--domain ux|chart|style|typography` 与 `--stack react` 的有目标搜索。
4. 输出只作候选：颜色方案被宿主令牌覆盖，字体不采用，组件示例不照搬；取用与弃用逐条写入设计规范（Story 1）。
5. 设计审计按需求文档 §7 执行：多尺寸溢出、焦点可见、对比度、按钮尺寸、明暗主题。

## Verification Seams

| 目标 | 方式 |
|---|---|
| 基线 | 0.6.5 在隔离 desktop 镜像中截取亮/暗 × 1440/820/480/390 × 五页签，覆盖场景 A–G 所需状态 |
| 场景数据 | 隔离 `DSH_HOME` + 受控 seed 脚本，脚本与说明入 `.changes/<id>/evidence/`，标注「构造数据」 |
| 静态与回归 | `node scripts/check.mjs`、`node --test test/*.js`、`node scripts/build-client.mjs --check`；`client.js` 必须由 `client.src.js` 重建 |
| 对比度 | 亮/暗各抽样 ≥10 组令牌对，记录实际计算值与是否 ≥4.5:1（正文）/≥3:1（控件边界） |
| 渲染 | 隔离 desktop 镜像安装临时包（`npm pack` 到 `.cache/`，不交付），截图矩阵与交互走查 |
| 独立复审 | 非作者的 UI 设计、产品、真实用户三视角；P1 全部处置 |
| 记录 | 结论按源码/测试事实、隔离运行、真实渲染、复审、未覆盖分级写入 `docs/verification.md` |

## Risks and Rollback

| 风险 | 处置 |
|---|---|
| 令牌在 desktop 构建缺失或对比度不足 | Story 1 审计；缺失即替代并记录，不新增宿主令牌 |
| G6 canvas 拿不到 CSS 变量 | 挂载时 `getComputedStyle` 解析为具体颜色，主题变化重建图 |
| 页面 Story 与共享样式冲突 | 原语由 Story 2 独占；页面只组合；复审检查重复声明 |
| 14px 与紧凑密度冲突 | 密度只调间距/内边距，字号下限 12px |
| 无交付归档导致安装验证困难 | 临时 `npm pack` 到 `.cache/`，只作证据；需在 design checkpoint 确认 |
| 大范围改版复审乏力 | 分批交付 + 每批截图；三视角复审汇总在 Story 9 |

回滚：本轮不合并、不发布、不安装 profile。交付为本地分支 `feat/ui-redesign-uupm`；如需回退，丢弃该分支即可，`main` 与 0.6.5 保持不变。无数据迁移，无存储变更。
