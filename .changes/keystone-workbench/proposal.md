---
artifact: proposal
status: reviewed
tags: [proposal, plugin]
description: "沿用领域事实改进工作台并集中管理工程数据"
---
# Proposal

## Why

响应本轮用户的三项直接改进要求，修复界面理解成本及数据与代码目录耦合，并补上真实浏览器视觉验收。

## What Changes

- 外层 Requirement 在 UI 统一称工程，保留 API ID；卡片总览、任务泳道、对象详情、明确动作与状态。
- 独立 settings.section + Host Config，显示 HOME 数据位置并保存已实现的显示偏好。
- 集中 SQLite + 每工程可信目录关联及独立输出目录；显式、非破坏式旧工作区导入。
- Docker 中真实 DSH/Chromium 截图和交互验证，观察后修正布局。

## Impact

影响 service/store/runtime 路径与生命周期、Engine 的 HostFacts 转交、工具入口提示、Client 展示、配置和分发。核心验收策略、任务/Attempt 状态、Git 基线和用户专属决定保持原语义。

集中数据库保留现有跨工程事务回执语义；每工程文件目录解决成果隔离。没有要求每工程独立数据库，因此本轮不拆库、不增加重复 Project 层。未来 workspace 模式在 Host 存储路径边界扩展。

## Validation

路径隔离/同 ID 冲突/旧库导入/受管责任/重放定向回归；完整现有套件；非作者代码复核；Docker 真实空态、泳道、详情、设置保存、主题与窄布局截图；发行包检查。

## Rollback

保留旧工作区库/输出及 0.1.1 包。新 HOME 数据在独立目录；不删除、覆盖或自动逆迁移。仅在验证数据没有新业务写入时可切回原包读取旧数据；已产生的新事实需留存，不宣称配置切换会迁移数据。
