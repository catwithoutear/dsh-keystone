---
artifact: timeline-event
status: draft
tags: [workflow]
description: "合并归档实装与会话Workflow能力差异"
---
# profile-install-and-scope-observation

## Event

用户新增授权后的PR34/35均经Node22/24 Verify SUCCESS，squash合入main为1ea4e1e与58fe351。2026-11-19 14:05左右，从干净main58fe351生成28成员归档，版本仍0.7.6（本地未发布提交构建），SHA256=491157f509f6fe3b2a8c3a46ea8dd2d4e7300f64ca6d47a73ff5c1f1478c2220，通过正式plugin_manager安装到desktop profile。

## Decision

保留实际安装与使用差异，不把applied当作所有接缝可用。记录issue-9ef68566，先诊断公开服务查找范围和事件路由，再最小修复、独立复核、绿CI合并并实装复验；不改preset配置、模型或已登记设计。原README版本问题已按实际安装字节一致性关闭。

## Evidence

[安装及查询事实](../reviews/materials/profile-install-58fe351.json)保留管理器application=applied、pnpm退出0/原始输出及warnings=[]；原包管理器deprecated/peer提示亦保留。安装目录8个关键文件hash匹配源提交。新delegation投影已实际加载，但workflow=false、team=true；工程当时r34、3 Story planned、0 Task/attempt，HOME路径未变。

当前Agent的Tool目录确有workflow，而全局Config的workflow-ptc/tool-workflow inactive。SDK公开agentPresets.serviceFor/composedPreset可读取保留composition；普通Agent.ctx lookup仍是Host realm。公开Agent.ctx成立，但不等于能读隔离组。最初“只需parent.ctx.get”候选已否定；service.ctx在Cordis声明为protected，亦不采用。公开EventOptions.global允许跨过滤观察，由Host fiber持有并严格匹配本run.id；监听不是启动准入或权限授权。实际源码与红/绿回归归于research/task-19后续证据。

## Residual Risk

首次安装尚未派发真实managed child；不能声称真实模型、HTTP传输或Electron通过。副作用只来自用户授权的正式插件管理器，本轮未手改profile/SDK或更改cwd；分支因跟进实际缺陷切到fix/caller-workflow-context，原设计包写作与源码修复责任分离。保留design active与三Story未实施。
