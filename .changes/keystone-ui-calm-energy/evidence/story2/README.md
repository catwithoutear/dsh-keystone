---
artifact: evidence
status: draft
tags: [evidence]
description: "Story 2 语义令牌层与组件原语的实现、缺陷修复与渲染证据"
---
# Story 2 证据

## 已实现（client.src.js）

- `.ks-root` 上的 `--ks-*` 语义别名层：surface 1/2/3/raised、line/line-strong/line-faint、text/text-muted/text-quiet/text-on-accent、accent/accent-fill/accent-soft、success/warn/danger/info/idle、focus、radius、space、motion；全部来自宿主 `--dsw-alias-*` 或 `color-mix()`。
- 正文 13 → **14px**（行高 1.6），标题 13/18 → 15/20；15 处 11.5/11/10px 字号抬到 **12px**。
- 按钮 30 → 32（small 26 → 28）、图标按钮 → 32、语义圆角；主按钮前景 `--ks-text-on-accent`；禁用态 `surface-3` + muted + `not-allowed`。
- 21 处表面、23 处描边、7 处卡片圆角走语义层；弹窗 `--ks-radius-panel`；焦点环 `--ks-focus`；140ms 过渡与 `prefers-reduced-motion` 全局关闭。
- `Button`/`IconButton` 新增 `disabledReason`，禁用时作为 `title`，并输出 `aria-disabled`；新增消息键 `disabledRebase`/`disabledContext`/`disabledStale`（中英同步）。表单提交、关闭与 rebase 按钮已接入具体原因。

## 修复的真实缺陷

`read-only` 横幅与根容器的 readonly 状态共用 `ks-readonly` 类，且 `.ks-readonly{font-size:12px}` 出现在 `.ks-root` 之后，导致**只读模式下根字号被覆盖成 12px、文字色退为 secondary**。已在组件与 CSS 中把横幅改名为 `ks-readonly-banner`，根字号稳定为 14px。

## 门禁

| 检查 | 结果 |
|---|---|
| `build-client` | 通过，`client.js` 1,785,736 字节，G6 5.1.1 |
| `check.mjs` | 通过（18 模块、双语键、无颜色字面量、manifest） |
| `node --test` | **285 通过，0 失败**（3.3s） |
| `build-client --check` | exit 0 |

## 渲染与对比度（隔离 desktop 容器）

- 临时包：工作区代码（`package.json` 仍 0.6.5），sha256 `b07c91fd…` 之后的再次重建；与 Story 1 基线包 `15e8aa68…` 不同，证据中已区分。
- 亮/暗 1440 各 5 张已存 `light/1440`、`dark/1440`；暗色确认整体渲染与 G6 依赖图可读。
- 原语对比度（`primitives-clean.json`）：

| 主题 | 根字号 | 根底色 | button(ghost small) | badge | disabled |
|---|---|---|---|---|---|
| light | **14px** | rgb(255,255,255) | 18.9 | 5.8 | 5.8 |
| dark | **14px** | rgb(21,21,23) | 17.45 | 10.42 | 5.8 |

全部 ≥4.5:1；`.ks-meta` 在取样页未出现，因此未单独计量（其颜色为 label-secondary，Story 1 实测 5.8/12.11）。

## 已知限制 / 待补

- 截图脚本的页签点击在个别运行里未生效，`dark/1440/overview.png` 实际停在 Insight；页签级对照留到 Story 8 的完整矩阵，不作为本 Story 验收依据。
- 禁用态原因目前覆盖表单提交/关闭/rebase；其余禁用控件仍依赖页面级说明（只读横幅、操作进行中）与已有 `title`/`aria-label`。
- 版本号仍 0.6.5，升 0.7.0 在 Story 9。
