---
artifact: tasks
status: reviewed
tags: [implementation]
description: "0.4.1 修复实施与验证清单"
---
# Tasks

## A. 问题登记与计划

- [x] 汇总三角色 55 条发现为 17 个修复项，记录 P1/P2/P3、角色证据、目标行为与验收。
- [x] 明确延后项（无模型/Git 环境不可达、P3 视觉取舍）与合同边界。
- [x] 写出修复顺序、技术方案、测试与回滚计划。

## B. P1 实施

- [x] FIX-01 弹窗单层/错误可见/焦点与 Escape 所有者（任务详情、编辑表单）。
- [x] FIX-02 只读边界说明、人工确认例外、写入口禁用/解释、打开负责会话失败提示。
- [x] FIX-03 记录页 issue/decision 可见性 + 项目级记录 scope + 写入后刷新。
- [x] FIX-04 活动事件可读动作/时间/操作者/原因/对象，移除 `[object Object]`。
- [x] FIX-05 执行失败诊断/恢复路径展示。
- [x] FIX-06 成果候选按当前任务/版本/applicable/iteration 过滤。
- [x] FIX-07 表单 `novalidate`、应用内中文错误、常见业务错误映射、阶段 key/内部词本地化。
- [x] FIX-08 日期统一本地 `YYYY-MM-DD HH:mm`（记录/活动/执行历史）。

## C. P2 实施

- [x] FIX-09 scoped 计数与已加载数一致；成果计数只算当前记录。
- [x] FIX-10 工程交付记录卡、交付目标人话、交付默认落点。
- [x] FIX-11 selected_stages 阶段选择器（如确认缺失）或明确说明。
- [x] FIX-12 选中态可见、任务详情焦点陷阱/归还。
- [~] FIX-13 partial 只读禁用视觉/原因。
- [~] FIX-14 partial 锁定 ID 原始值/只读、成果类型提示、负责人称呼、交付目标 JSON 处理。
- [~] FIX-15 partial 下载反馈含文件名/字节、执行历史人话摘要。
- [~] FIX-16/17 deferred 低风险视觉/文案（按实际）。

## D. 测试与验证

- [x] 新增 Client 测试：记录可见、artifact 候选过滤、日期/错误/活动格式化、selected_stages 字段、modal/focus 源码约束。
- [x] `node scripts/check.mjs` 与 `node --test test/*.js` 全绿。
- [x] 隔离 Docker 复核（candidate r02） P1 与可写主路径（中文/1440；暗色/480 抽查）。
- [x] 独立非作者复审三轮；最终 READY_WITH_NOTES，无代码级 P1/P2，仅余 P3。
- [x] 版本 0.4.1 打包与文档、README/docs/verification 与包身份（最终 SHA `621a526f…`，运行资源同受测 r04）；未安装，由用户决定。

## 证据

- 基线：0.4.0 包 SHA `9b45828f…`、client.js SHA `d476ad7a…`。
- 修复证据、Docker 截图与复审报告将追加在本目录 reviews/materials 或 owned .cache；未完成前不标 reviewed。
