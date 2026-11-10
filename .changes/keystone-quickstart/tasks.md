---
artifact: tasks
status: draft
tags: [implementation]
description: "Quickstart 实现与验证任务"
---
# Tasks

## 1. Implementation

- [ ] 评审并冻结本设计（对话主导、手动回退、默认策略）。
- [ ] 确认 Host 是否提供 UI→Agent 接缝；没有则第一版不实现页面内 AI 按钮。
- [x] 扩展 `create_requirement` 合同：可选 `initialStories`、`clientKey`、`dependsOnKeys`、数量上限 10。
- [x] 事务内核创建 requirement、Story 和依赖；非法时全部回滚。
- [ ] 新建页改为原始需求输入、分析/手动入口、高级设置折叠。
- [ ] 草案确认页：目标/边界/验收/Story/假设/需要确认。
- [ ] 启动成功后打开概览；失败保留草案与错误。
- [ ] 更新 prompt/usage/README；不把 `/keystone` JSON 当用户入口。
- [ ] 保留完整手动表单作为回退。

## 2. Validation

- [x] 原子创建正例；重复 clientKey、未知依赖、依赖环负例。
- [ ] 创建失败后无 requirement/Story/依赖残留。
- [ ] 默认政策：selected_stages + design/delivery；用户可改。
- [ ] 不自动创建 Task；不自动生成用户验收/checkpoint。
- [ ] 客户端草案编辑、取消、刷新、手动回退走查。
- [x] `node scripts/check.mjs`、全量测试（284/284）、build --check。
- [ ] 精确 desktop Docker 新建页/草案/启动/失败回滚截图。
- [ ] 独立复审通过后再进入实现合并。
