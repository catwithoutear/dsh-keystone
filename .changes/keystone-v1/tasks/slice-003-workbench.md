---
artifact: task-slice
status: reviewed
tags: [implementation]
description: "Notes式入口和可信用户验收工作台"
---
# Slice: workbench

## Objective

在当前DSH而非另一个网页内完成工程启动、边界/状态/产物查看和可信用户决定；覆盖AC-01/03/05/12/15的可视入口。

## Scope

- Source design: design.md UI章节；research.md标准hooks；pack02/03；002外壳/等待/capabilities。
- Subsystem / Module: 用户交互 / client与展示资源。
- Changed surfaces: client.js、locale/en.json、locale/zh.json、icon.svg（原创拱心石）。
- Non-goals: 不写core/Host/package/.changes，不改DSH，不创建HTML/iframe/截图renderer/新服务。
- Prerequisites: pack和002请求契约冻结；可并行实现，不等待真实LLM。

## Steps

- [x] ModuleLoader、四席位和安全返回主会话，main使用正式useSessions选择真实retained主会话。
- [x] 友好表单建项，显式三策略与选中节点、可替换流程、交付范围与生效配置。
- [x] 需求总览、Story完整边界/非目标/依赖、详情阶段/任务/Attempt、产物/验证/汇报、待确认、集成与历史。
- [x] 主要操作用表单；低频高级操作可用按schema预填的JSON面板，不让所有交互退化为JSON编辑。
- [x] 实际RemoteResult/CommandExecution/业务回执分层错误，CAS冲突可刷新，拒绝/未知/未跑/N/A真实显示。
- [x] 操作/焦点刷新与可取消revision等待；locale中英平衡、tokens主题、可访问标签和未提交编辑保护。

## Validation

计划：`node --check client.js`，静态无私有包/iframe/字面颜色；中英文meta/键平衡、SVG有效与包清单。安装后live Slots四注册与metadata核对。若无现有浏览器控制，明确not run（remote-only）视觉/实际点击/明暗对比，不使用mock页面替代。Lead负责真实profile安装/只读观察。

## Review

Owner：UI工程师自检 + Lead源码/最终独立代码评审。packet含组件所有权、RPC例子、资源cleanup、静态与live证据，保留视觉缺口。

## Rollback

卸载context即移除slots/locale/监听/等待；不替换主应用、不改用户会话数据。

## Open Decisions

None。四席位精确options/theme/locale等已由Lead经Inspect交接，缺契约先问、不猜API。

## Results

已交付单一 ModuleLoader Client、四个正式 Slots、完整表单/高级低频入口、全范围详情、原生返回与可取消 revision wait、原创 SVG 和 328 对中英消息。使用 Host theme tokens，不引私有 UI 包/iframe/第二应用。

非作者初审 U1/U2 见 [工作台 r01](../reviews/ui-code-r01.md)。已修 unknown/cancelling 停止入口、provider 移除后已有句柄仍可停止/核对、显式重基更新候选/自动版本且保留草稿、手动冲突拒绝覆盖、checkpoint 不自动换报告。`node --check client.js`、静态资源检查和生产纯数据 helper 测试通过；全部 suite 见 [最终日志](../reviews/materials/verification-node24-final.json)。纯数据测试不加载 React/DOM，不冒充视觉。

0.1.1 已通过 plugin_manager 安装并 applied，插件 warnings=[]。当前 Root 四次 Client Inspect 均 available，sidebar.panellist/main/conversation.view 的 Keystone occupant active=true，conversation.input.left 的 keystone-shortcut active=true；[Root 转录与 delivery 子会话超时](../reviews/materials/live-slots-0.1.1.json)分别保存。后者不能推断为 inactive，前者只证明真实注册。

没有可连接 Chrome，因此实际点击、明暗/窄屏外观保留 not run (remote-only)，未生成模拟页面或假截图。原115/115日志保留，当前 0.1.1 [全套结果](../reviews/materials/verification-node24-patch.json)为116/116；这些纯数据/静态结果仍不冒充 React/DOM 或视觉验收。
