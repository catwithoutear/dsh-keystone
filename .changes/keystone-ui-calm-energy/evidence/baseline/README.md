---
artifact: evidence
status: draft
tags: [evidence]
description: "0.6.5 基线截图与亮/暗令牌对比度实测（Story 1）"
---
# 基线证据

## 截图矩阵

- 版本：`dsh-keystone 0.6.5`，临时包 `.cache/dsh-keystone-0.6.5.tgz`（28 成员，644,326 字节，sha256 `15e8aa6856542a9fb6cb7f83e9e1dcc3b620dacb239784b9499b8f13c8a28e4f`）。
- 环境：`dsh-keystone-verify:0.2.2-rc.1-desktop`（与 `/opt/DeepSeek Harness/resources/app.asar` 的 `dsh/` 子树同源），runtime `0.2.2-rc.1`，`--network=none`，独立 `DSH_HOME=/tmp/keystone-home`。
- 数据：受控 seed（引擎直接写入，非真实用户操作），一个工程「基线样例工程」，含 2 个 Story、scope/design 完成、story implementation 一行 2 个任务（1 待执行、1 待验收）、3 个成果；构造脚本 `.cache/compat/baseline.sh` 的 `== seed ==` 段。
- 矩阵：亮/暗 × viewport 1440/820/480/390 × 五页签 = **40 张**；`light|dark/<width>/{overview,work,delivery,records,insight}.png`，索引见 `manifest.json`。
- 面板宽度（`.ks-root` clientWidth）：1440→1153，820→757，480→473，390→383（见 `panel-widths.txt`）。宽度矩阵按 viewport 记录，实际容器宽度另列。

## 基线下已观察到的缺陷（0.6.5，待改版修复）

1. 概览「最近成果」长标题与折叠的「Technical details」行发生文字重叠（light 1440）。
2. 窄容器（390）工程头目标行与计数行重叠、被裁切（dark 390 记录页）。
3. 窄容器下记录页「Shared project work」一类多字段行互相挤压（dark 390）。

以上是真实渲染观察，不是源码推断；均在灯/暗与窄容器矩阵内可复现。中文界面态本轮未覆盖：容器默认英文 UI，`locale` 切换留到 Story 8 的中文截图。

## 对比度实测

方法：在真实渲染里创建探针元素，用 `getComputedStyle` 解析 `--dsw-alias-*` 的实际颜色；`color-mix` 值由浏览器解析为 `color(srgb …)`，再按 WCAG 相对亮度公式计算；带 alpha 的描边先与底色合成再计算。

| 组合（亮） | 实测 | 要求 | 结果 |
|---|---|---|---|
| 正文 label-primary / bg-base | 18.9 | 4.5 | pass |
| 辅助 label-secondary / bg-base | 5.8 | 4.5 | pass |
| 弱化 label-tertiary / bg-base | 3.71 | 4.5 | **fail** |
| 说明 label-caption / bg-base | 2.13 | 4.5 | **fail** |
| 主按钮前景 / 主按钮填充 | 18.9 | 4.5 | pass |
| 品牌 brand-primary / bg-base | 18.9 | 3.0 | pass |
| 成功 state-success-primary / bg-base | 2.28 | 3.0 | **fail** |
| 警告 state-warn-primary / bg-base | 2.15 | 3.0 | **fail** |
| 错误 state-error-primary / bg-base | 4.5 | 3.0 | pass |
| 业务 state-business-primary / bg-base | 4.23 | 3.0 | pass |
| 空闲 state-idle-primary / bg-base | 1.48 | 3.0 | **fail** |
| 已完成 state-done-primary / bg-base | 5.7 | 3.0 | pass |
| 描边 border-l1 / l2 / l3（合成后） | 1.09 / 1.25 / 1.32 | 3.0 | **fail** |
| 选中底 accent-soft / label-primary | 15.31 | 4.5 | pass |
| 成功软底 / state-success-primary | 2.09 | 3.0 | **fail** |

| 组合（暗） | 实测 | 要求 | 结果 |
|---|---|---|---|
| 正文 label-primary / bg-base | 17.45 | 4.5 | pass |
| 辅助 label-secondary / bg-base | 12.11 | 4.5 | pass |
| 弱化 label-tertiary / bg-base | 8.54 | 4.5 | pass |
| 说明 label-caption / bg-base | 4.92 | 4.5 | pass |
| 主按钮前景 / 主按钮填充 | 18.08 | 4.5 | pass |
| 成功 / 警告 / 错误 / 业务 / 已完成 | 8.0 / 8.49 / 5.55 / 7.83 / 6.7 | 3.0 | pass |
| 空闲 state-idle-primary / bg-base | 2.44 | 3.0 | **fail** |
| 描边 border-l1 / l2 / l3（合成后） | 1.16 / 1.41 / 1.62 | 3.0 | **fail** |
| 选中底 accent-soft / label-primary | 11.13 | 4.5 | pass |
| 成功软底 / state-success-primary | 5.83 | 3.0 | pass |

结论与影响：

- **可读文字只能用 label-primary / label-secondary**；`label-tertiary`（亮 3.71）与 `label-caption`（亮 2.13）不能承载正文或元信息文字，只能做非文字装饰（图标、分隔线）。
- **状态色不是文字色**：亮色下 success/warn/idle 都低于 3:1，状态必须「色点/色条 + label-primary 文字」双通道；错误与已完成虽达标，也统一按同规则处理，避免主题相关特例。
- **宿主描边是装饰性发丝线**，任何组合都远低于 3:1。「控件边界 ≥3:1」不能靠 `border-l*` 达成，需要面层差（bg-base vs bg-layer-2）、可见标签与 2px 焦点环（brand-primary）共同承担；这条偏差要在交付记录中明说。
- 软底（accent-soft、成功软底）上的文字必须用 label-primary；状态色压在同色软底上会退化（亮 2.09）。

原始数据：`contrast.json`（浏览器回执）与 `contrast-clean.json`（解析后）。
