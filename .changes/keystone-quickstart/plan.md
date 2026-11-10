---
artifact: plan
status: draft
tags: [workflow, ux]
description: "Quickstart 实施顺序与验证门禁"
---
# Plan

## Goal

在不把 AI 判断写进事实的前提下，让用户用一句原始需求启动工程：草案确认后，原子创建 requirement 与选中的 Story。

## Approach

### Phase 0 — Design review

- 确认快速启动以对话为主、页面手动入口为辅。
- 确认默认政策：指定阶段，`design`/`delivery`。
- 确认 Host 是否提供 UI→Agent 接缝；没有则第一版不做页面内 AI 按钮。

### Phase 1 — Contract and engine

- 扩展现有 `create_requirement`，接受可选 `initialStories`。
- 在单事务中创建 requirement、Story 和依赖关系。
- 校验 `clientKey` 唯一、依赖只引用草案内 key、数量/大小上限。
- 负例：任一 Story 非法、依赖环、重复 key、超限 → 全部回滚。
- 不新增数据库表。

### Phase 2 — Client

- 新建页改为“原始需求 + 工作区 + 分析/手动入口 + 高级设置”。
- 用 Host `sessionController.createSession` + `prompt` 启动 quickstart 草稿会话；不可用时降级复制提示；不伪造 AI 按钮。
- 实现草案确认视图；字段内联编辑、Story 勾选、假设/问题展示。
- 启动按钮调用 `create_requirement`，成功后打开概览。
- 保留手动完整表单作为回退。

### Phase 3 — Agent flow

- 更新 `KEYSTONE_PROMPT`/工具说明：一句话启动时先给草案，不直接创建；确认后再 `create_requirement`。
- 不新增公开工具，除非 Host 需要单独的草案合同。
- 明确禁止 AI 生成用户验收/checkpoint。

### Phase 4 — Validation

- `check.mjs`、全量测试、build check。
- 新增原子创建/回滚/依赖/默认策略测试。
- 精确 desktop Docker：新建页、草案、启动成功、失败保留草案、手动回退。
- 人工走查：一句话需求、假设可见、用户改 Story、取消、刷新。
- 独立复审：重点看 AI 虚假验收、部分写入、默认策略静默。

## Validation

- [ ] `node scripts/check.mjs`
- [ ] `node --test test/*.js`
- [ ] `node scripts/build-client.mjs --check`
- [ ] 精确 desktop Docker 渲染与失败回滚
- [ ] 独立复审通过

## Rollback

- 客户端关闭 quickstart 入口即可回到手动表单。
- `initialStories` 是可选输入；旧调用不需要改动。
- 已创建的工程不回滚业务事实；失败只在创建事务内回滚。
