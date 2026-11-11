---
artifact: tasks
status: draft
tags: [implementation]
description: "Story 1 的任务分片与证据；其余 Story 待前序完成后展开"
---
# Tasks

## Story 1 · 基线与设计规范

- [x] 安装并验证 ui-ux-pro-max（`.`agents/skills`，CLI 2.15.0；`search.py` 可运行）
- [x] 技能候选：两次 `--design-system`（通用工作台、运营仪表盘）与 ux/chart/style/react 定向检索；取用「Data-Dense Dashboard」风格，弃用营销 Pattern、hex 色板、在线字体与 GSAP 时长
- [x] 令牌审计：`app.asar` 中 114 个已定义 `--dsw-alias-*`；候选 29 个中 28 个存在，`bg-elevated` 缺失
- [x] 临时包：`.cache/dsh-keystone-0.6.5.tgz`（28 成员、644,326 字节）
- [x] 场景数据：受控 seed（引擎直写，非真实用户操作）；脚本 `.cache/compat/baseline.sh` 的 seed 段，证据标注「构造数据」
- [x] 基线截图矩阵：亮/暗 × 1440/820/480/390 × 五页签，共 40 张（0.6.5，`dsh-keystone-verify:0.2.2-rc.1-desktop`），证据在 `evidence/baseline/`
- [x] 亮/暗对比度采样：18 组 × 2 主题，写入 `evidence/baseline/README.md`；关键结论进 `design-system.md`
- [x] `design-system.md`：规范正文、差距清单、技能取舍与不可落地项（第一版）
- [x] 提交 Story 1 的实现汇报（`report-97a59841`）并进入 validation

## Story 1 收尾

- [x] 工作区绑定后重交付、重报 implementation/validation
- [x] 8 项 Story 级验证在当前版本重记，`complete_story` 通过（2026-11-11）

## Story 2

- [x] 启动 implementation 并先绑定工作区（workspace-f43774e6）
- [x] 建任务 `task-484cda7e`（语义令牌层与组件原语）
- [x] 语义令牌层、14px 正文、12px 下限、按钮/徽章尺寸与状态、reduced-motion（client.src.js）
- [x] 重建 client.js；check.mjs / 285 tests / build-client --check 全绿
- [ ] 暗色 1440 截图与修正后的原语对比度抽样
- [ ] 禁用态文字原因（组件层 disabledReason）
- [x] 任务已提交并验收（6 项 review，revision 66）
- [x] implementation 阶段 completed（report-73d8987a，revision 69）
- [x] validation 阶段完成（report-3a85f7ae）
- [x] Story 级 8 项验证在当前版本记录
- [x] `complete_story` 通过（revision 88）

## Story 3

- [x] 启动并先绑定工作区（workspace-ff7c6047）
- [x] 任务 `task-892fac74` 建立、实现、验收（8 项 review）
- [x] 焦点卡重排、关键事实带、阶段脊柱原因、成果行重叠修复
- [x] 门禁与亮/暗 1440 截图（evidence/story3/）
- [x] implementation 阶段 completed（report-f466ef65）
- [ ] validation + Story 级 8 项验证 + complete_story（下一轮，按“先记 Story 验证、再报最终阶段”顺序）

## Story 4

- [x] 启动并先绑定（workspace-3ad4d5a7，HEAD 2ac2889）
- [x] 任务 `task-93b88763` v2，7 项 review 通过
- [x] 卡序/单主操作、看板列头与空列文案、阶段五态梯度
- [x] implementation + validation completed，8 项 Story 验收通过（story v3）
- [x] 经验：先 complete_story 再提交，避免重绑失效

## 后续 Story

- [ ] Story 2 视觉骨架与组件原语（依赖 Story 1 完成）
- [ ] Story 3–7 页面与弹窗
- [ ] Story 8 响应式与场景复现
- [ ] Story 9 证据、文档与 0.7.0

## Validation

- [x] `node scripts/check.mjs`：通过（18 个入口/模块、双语键、SVG 安全、manifest）
- [x] `node --test test/*.js`：285 项通过，0 失败（3.4s）
- [x] `node scripts/build-client.mjs --check`：exit 0
- [x] validation 汇报 `report-1e0c5ef3` → validation completed；test-report `artifact-4f534643`
