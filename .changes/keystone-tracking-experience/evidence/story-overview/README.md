---
artifact: research
status: draft
tags: [design, validation]
description: "Story 总览离线原型的场景、浏览器验证、修复与限制"
---
# Story 总览原型 v1

## Deliverable

[打开单文件交互原型](story-overview.html)。可离线在浏览器打开，不启动服务器，不连接 DSH 或真实工程；CSP connect-src 为 none。CSS 中的本地令牌值来自已核对的 DSH 0.2.2-rc.3 主题子集，仅用于独立原型，生产实现必须引用宿主令牌。

原型属于 requirement-3884beff-9391-4728-b507-0e4f32930f17 的设计输入，关联 S1 Story 追踪总览，不是已经集成的插件功能。

## Scenarios And Interaction

八种彼此独立的合成场景：只有计划、正常推进、依赖阻塞、执行未知、重评与证据过期、等待人工确认、等待集成、工程已交付。它们不是同一工程的全局一致快照。

每个阅读单元分为 Story/当前阶段、最近结果、待处理/下一步；页内展开阶段、任务和成果；详情以对话框展示并返回原来源。筛选不清空其他场景的展开状态。所有业务按钮仅查看模拟说明，不进行审批、派发、停止或发布。

“当前有效验收 n/m”为展示提案：分子排除需重评或旧输入验收，分母是当前未取消任务；无任务时不展示百分比。尚无真实引擎计算和取消任务样例，不能据此宣称该口径已实现。

## Executed Verification

命令：`node .changes/keystone-tracking-experience/evidence/story-overview/verify-prototype.mjs`。

最终结果：[verification.json](verification.json)，2026-11-18T14:07:37.152Z，64 项检查全部通过。检查使用 agent-browser 0.27.0 的真实浏览器鼠标/键盘操作与 DOM 观察；输入是离线合成数据。

- 八种场景分别检查状态/原因、展开、详情初始焦点、Tab、Shift+Tab、Escape 返回焦点及展开状态。
- 搜索无结果、清除筛选、按状态词检索、跨筛选保留展开、全部展开与收起。
- 亮/暗 × 1440/820/390 px，全部场景展开后 documentElement.scrollWidth 与 clientWidth 相等。每组实际扣除 15px 纵向滚动条，无水平溢出。
- 代表性六类文字：标题、辅助文字、最近结果、时间说明、首个状态徽标、主按钮；亮暗两组最低计算对比度约 5.80:1。此抽样不覆盖每个文字与交互状态，不是完整 WCAG 认证。
- 实际模拟 prefers-reduced-motion: reduce，检查媒体匹配与箭头过渡为 0s。

[桌面概览](desktop-light.png)、[重评展开](stale-expanded.png)、[历史证据详情](stale-evidence.png)、[暗色窄屏](mobile-dark.png)。matrix-light/dark-1440/820/390.png 为六组全部展开的首屏截图；不将首屏截图当成每个场景都已人工视觉复审。

## Failure And Correction

1. 原型自身问题：原生 dialog 只有一个按钮时，Tab 后 activeElement 为 BODY，焦点未循环。主代理补充可见控件边界的 Tab/Shift+Tab 处理，最终八种场景均复验通过。Issue：issue-dc1ac0ed-964f-4db9-8943-e41a37c0cd53，仅属此原型，非生产缺陷。
2. 检查脚本误判：最初用 scrollWidth-innerWidth 检查溢出，实际为 -15（纵向滚动条宽度），导致断言失败。已改为比较 scrollWidth 与 clientWidth，未修改页面来掩盖溢出。
3. 调用错误：批量 eval 命令字符串被 CLI 分词丢失引号，已改标准输入；Issue 同时绑定 Story 和工程级 design 被确定性拒绝，改为只关联 Story 后登记，未丢失业务数据。
4. 归档目录：最初 prototype/ 及后来 evidence/ 都触发通用布局提示。现沿用本仓库既有 UI 证据位置 evidence/，保留原型、截图、可复验脚本及结果作为本次已授权设计附件；不改工具 schema 或全局规则以消警告。默认布局警告尚未消除，不声称严格布局校验通过；这份草案不进入冻结或提交。

## Limits And Design Consequence

已证明此离线页的关键操作和采样布局可运行；建议继续以“页内展开 + 对象详情”作为讨论候选。原型不能证明真实用户是否更易理解，需要老杨审阅体验后再决定设计。

尚未覆盖：真实 Keystone/DSH 集成、服务端准入/actor/CAS、实时事件、所有 A-H 验收场景、英文、本机 Electron shell、屏幕阅读器、移动触控与所有弹窗窄屏状态。当前无可用子代理创建工具，未进行独立设计复审或独立简化审阅；主代理的修正与浏览器脚本不能替代它们。默认设计合同检查仍未通过，不推进用户设计确认或 Story 实施。

本轮没有修改产品源码、profile、宿主安装或 cwd；继续使用 feat/tracking-experience 分支。浏览器验证会话在本轮收口关闭，不启动替代 DSH 服务器。后续生产实现必须经过设计收敛、独立复审与正式任务拆分，不能复制模拟数据进产品。

## Artifact Identity

最终验证时 SHA-256：

- story-overview.html：cd2af419480bcd015cd24212267137362c6eb2927bbb8422bd91905f27387897
- verify-prototype.mjs：ee4721192b21d713baa2f0c2d6cd241e9998b4eaef803f0104a3bac8b178bf04
- verification.json：52f97f7d726e945092e16f2545b706c10ae7a007914275a254848ff792ca6538
