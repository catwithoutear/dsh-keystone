---
artifact: decisions
status: draft
tags: [decisions]
description: "用户在 design checkpoint 前答复的三个开放问题：技能安装位置、参数起点、临时渲染包"
---
# Decisions

以下为用户 2026-11-11 的直接答复，逐字记录，不代替 design checkpoint 决定。

## D1 · 技能安装位置

- **决定**：ui-ux-pro-max 装到**当前仓库**的 `.agents/skills/`，不装到 `~/.agents/skills`。
- **实际执行**：`npx -y ui-ux-pro-max-cli@latest init --ai universal`（CLI 2.15.0，npm cache 指向 `.cache/npm` 以避开工作区外只读限制），安装到 `.agents/skills/`，共 7 个 skill 目录、约 4.6 MB（`ui-ux-pro-max` 本体 3.1 MB 为数据表）。
- **可用性**：`python3 .agents/skills/ui-ux-pro-max/scripts/search.py --help` 正常，支持 `--domain style|color|chart|landing|product|ux|typography|icons|gsap|react|web|google-fonts`、`--stack`、`--design-system`、`--variance/--motion/--density`。
- **边界**：`.agents/` 已被用户全局 gitignore（`~/.gitignore:31`），不进入仓库、不打进发行包；本轮仍不把技能数据入库。
- **覆盖**：[design.md](../design.md) 的「How ui-ux-pro-max Is Used」第 1 步原写「克隆到 `.cache/uupm`」，以本条为准；design 已汇报内容未因此变化，不需要重新汇报。

## D2 · 技能参数起点

- **决定**：`--variance 5 --motion 4 --density 7`（需求文档 §8 的建议值）。
- **含义**：中等视觉变化、适度动画、偏高信息密度。若设计产出显得太保守或太跳，在 Story 1 内用相邻档位做一次对比并记录取舍，不静默改。

## D3 · 渲染证据的临时包

- **决定**：接受 `npm pack` 到 `.cache/` 的临时包，用于隔离 desktop 镜像安装与截图。
- **边界**：临时包不入库、不进 `dist/`、不安装到当前 profile、不推送；只在 `docs/verification.md` 中记录其来源与用途。
