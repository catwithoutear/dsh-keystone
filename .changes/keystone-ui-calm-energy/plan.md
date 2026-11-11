---
artifact: plan
status: draft
tags: [workflow]
description: "九个 Story 的实施顺序；Story 1 在 design checkpoint 批准后启动"
---
# Plan

## Goal

按 design 批准后的顺序实现「克制的活力」，每个 Story 以真实截图与命令证据收口。

## Approach

1. **Story 1 基线与设计规范**（未开始，等待 design checkpoint 批准）
   - 在隔离 `DSH_HOME` 下用受控 seed 造场景数据，装 0.6.5 临时包，截取基线（亮/暗 × 1440/820/480/390 × 五页签）。
   - 用已安装的 `.agents/skills/ui-ux-pro-max` 跑 `--design-system`（抽象描述、variance 5 / motion 4 / density 7）与定向 `--domain ux|chart|style|typography`、`--stack react` 搜索，保存命令与输出摘要。
   - 令牌审计：逐个验证候选 `--dsw-alias-*` 在 desktop 构建中的存在性与亮/暗对比度。
   - 产出 `.changes/keystone-ui-calm-energy/design-system.md`、`research.md`、`evidence/`，更新 `tasks.md`。
2. **Story 2 视觉骨架与组件原语**：语义别名层与组件原语；`check.mjs` 必须通过。
3. **Story 3–7**：概览、工作、目录与交付、记录与洞察、弹窗与表单，按 design 的归属表各自改自己的组件。
4. **Story 8**：容器宽度、键盘、reduced-motion 与场景 A–G 前后对照。
5. **Story 9**：全量回归、三视角复审、文档与 0.7.0。

## Validation

- [ ] Story 1：基线矩阵、技能输出、令牌审计与 `design-system.md` 完成
- [ ] Story 2：`node scripts/check.mjs` 通过，对比度抽样记录
- [ ] Story 3–7：逐页截图与验收项对照
- [ ] Story 8：1440/820/480/390 与键盘走查
- [ ] Story 9：`check.mjs`、`node --test`、`build-client --check` 全绿；三视角复审 P1 清零
