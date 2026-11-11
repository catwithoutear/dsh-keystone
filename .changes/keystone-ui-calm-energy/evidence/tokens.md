---
artifact: evidence
status: draft
tags: [evidence]
description: "宿主 --dsw-alias-* 令牌存在性审计（Story 1）"
---
# 宿主令牌审计

## 方法

```bash
A="/opt/DeepSeek Harness/resources/app.asar"
grep -ao -- "--dsw-alias-[a-z0-9-]*:" "$A" | tr -d ':' | sort -u > .cache/uupm-out/tokens-defined.txt
```

- 只统计**带定义**（`--dsw-alias-name:`）的令牌，避免把仅被引用的名字当成可用令牌。
- 来源是 desktop 0.2.2-rc.1 的 `app.asar`，与 `dsh-keystone-verify:0.2.2-rc.1-desktop` 镜像同源。
- 共 **114** 个定义。

## 候选令牌检查

设计（[design.md](../design.md)）计划新增使用的 29 个令牌：

| 令牌 | 存在 | 备注 |
|---|---|---|
| `bg-layer-3`、`bg-overlay`、`bg-skeleton`、`settings-card-fill` | 是 | 表面层次与浮层 |
| `bg-elevated` | **否** | 改用 `bg-layer-3` 或 `settings-card-fill` |
| `label-caption`、`label-primary-foreground`、`label-dimmed` | 是 | 文本与按钮前景 |
| `border-l4`、`settings-card-stroke` | 是 | 描边 |
| `brand-text`、`button-primary-hover`、`button-primary-dimmed` | 是 | 品牌强调 |
| `interactive-bg-active`、`interactive-bg-hover-accent`、`button-ghost-active-fill` | 是 | 交互态 |
| `state-success-secondary/tertiary`、`state-warn-secondary/tertiary` | 是 | 状态层次 |
| `state-done-primary` | 是 | 已完成 |
| `markdown-code-block`、`markdown-inline-code`、`markdown-tag` | 是 | 技术详情 |
| `scrollbar-bg-l1/l2`、`scrollbar-hover-l1/l2` | 是 | 滚动区 |

结论：29 个候选中 28 个可用；`bg-elevated` 不可用，这是设计文档需要同步的一处修正（在 `design-system.md` 中记录，不改已批准的 design 汇报）。

## 待补

- 亮/暗主题下语义别名对的实测对比度（正文 ≥4.5:1、控件边界/状态标识 ≥3:1），需在渲染环境用计算值采样后写入。
- 每个别名的使用位置（组件/页面）在 Story 2 引入 `--ks-*` 层时登记。
