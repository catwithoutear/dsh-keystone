---
artifact: task-slice
status: draft
tags: [implementation, ui]
description: "工程卡片、责任优先任务泳道和独立设置界面"
---
# Slice 002: Card workbench

## Objective

WB-01..04：扫描首页与任务卡即可理解当前状态/下一步，详情保留完整事实；设置独立于会话。

## Scope

- Source design: design.md UI/Settings；implementation-design 03 接口。
- Goal: 工程卡片→任务看板→详情；主题/窄布局；清晰状态/动作、Host metadata显示和旧源导入入口。
- Non-goals: 重写RPC/CAS/重试、拖拽改状态、复制私有UI/图标、实现workspace存储。
- Subsystem: Client；Module: client.js、locale/*.json、test/client-data.test.js。
- Changed surfaces: 仅上述文件；UI作者独占。Config/schema/manifest/Host由Lead；Docker作者只测试。
- Prerequisites: r01 方案/pack READY；稳定metadata/Config/storage请求契约；可以并行等待Host实际可用。

## Steps

- [ ] overview消费摘要counts，首页卡片和进入后布局，默认任务看板。
- [ ] 纯lane派生、紧凑卡片/详情、角色/状态文案、held时验收禁用原因。
- [ ] scope/search/需我处理、空/错/加载区分、可见主动作和容器窄布局。
- [ ] settings.section 与同一设置组件、ConfigForms保存语义、readonly HOME位置；工作台工程ID/工作目录/数据目录分开。
- [ ] 显式检查旧数据/指纹导入入口，正确失败与回读。
- [ ] 对生产helper做lane责任优先/输入失效回归，双语资源同步；据真实截图修正。

## Validation

- [ ] client-data tests + static；核心不重写。
- [ ] Docker真实主题/窄布局/设置保存/卡片到详情，来源slice003，不拿mock代替。

## Review

- Review packet: 生产client/locale/helper变化，Notes固定来源，本轮截图与发现修复。
- Review owner: Lead 和独立非作者 Client reviewer。

## Rollback

回退Client包；显示偏好可清除。领域状态/数据库不因外观变更重写。

## Open Decisions

- None。若当前SDK表单namespace/保存行为与声明不符，先从真实Host/SDK证据修正适配。
