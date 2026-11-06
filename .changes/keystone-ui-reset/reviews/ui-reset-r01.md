---
artifact: review-round
status: reviewed
tags: [review]
description: "非作者对 0.4.0 呈现层重构的独立体验与源级复审，及修复处置"
---
# ui-reset Review Round 1

## Decision

**READY_WITH_NOTES（修复前候选）。** 四页签与阶段脊柱确实把工程记录、人工确认和成果主路径变成界面主线；内容是真删减而非仅换皮，整体接近 plugin-notes 的紧凑面板语言。但候选包存在一个可见模板占位符缺陷、若干由弹窗/页签重写引入的可访问性回归，以及验收证据未覆盖可写、弹窗、暗色与窄屏状态。

独立报告：[report.md](../../../.cache/ui-rework/review/report.md)（36KB，含逐项证据、对比度采样与引用）；冻结构图与哈希：[evidence/](../../../.cache/ui-rework/review/evidence/)。审查者未改生产文件、未安装、未接触用户 profile/GUI。

## Scope and Identity

- 审查对象：0.4.0 候选的 `client.js` + `locale/en.json` + `locale/zh.json`；工作树与 `dist/dsh-keystone-0.4.0.tgz`（SHA `8d4523b3…`）同一构建。
- 对照：0.3.0 原始包 SHA `068964c6ed1c831b3ffbd9a380a09a1499f0352fc8f4294884f3bb1726b02b87`；参考 `dsh-forge-studio` plugin-notes 源与截图。
- 已实际执行：`node --test test/client-data.test.js` 50/50；`node --test` 226/226；`node scripts/check.mjs`；`node --check client.js`。
- 未执行：可写会话、弹窗/暗色/窄屏实测（当时的 after 集只有 9 张只读 1440×900 浅色截图）。

## Findings and Disposition

| ID | Severity | 结论与处置 |
|---|---|---|
| P1-1 | P1 | 头部统计把 `{count}` 原样显示。已修：`t('stageDecisions', { count })`；最终候选复测。 |
| P2-1 | P2 | 顶层页签丢失 id/aria-controls/roving tabIndex/方向键。已恢复，并把二级分段改为 `role=group` + `aria-pressed`，两个导航组各有独立可访问名称。 |
| P2-2 | P2 | 任务详情 `aria-controls` 指向不存在 id。已在弹窗上加 `id={detailId}`。 |
| P2-3 | P2 | Escape 先关整个 Keystone 面板。任务弹窗改为捕获阶段监听并阻止冒泡；主面板 Escape 遇到 `.ks-modal` 时不再关闭。 |
| P2-4 | P2 | 编辑弹窗无初始焦点/焦点陷阱/Escape/焦点归还。已加 dialog focus、Tab 陷阱、Escape（仅非写忙时）、返回打开按钮焦点；`beforeunload` 草稿保护保持。 |
| P2-5 | P2 | 状态徽章/三级文字对比度 2.1–3.7:1。徽章正文改为 `label-primary`、色点保留状态色；步骤/技术摘要/预警行同步调整。 |
| P2-6 | P2 | 页签计数与分区计数维度不一致，头部计数不随范围变化。头部统计改用当前范围；页签只保留“概览”的待处理计数，其余徽章移除。 |
| P2-7 | P2 | 等待确认阶段重复出现在“正在做”。已改为只列 `active` 阶段；等待项只在“需要你处理”出现。 |
| P2-8 | P2 | 待确认 checkpoint 显示“待开始”，绑定与放行含义隐藏。已改为“待确认”徽章，并在按钮上方显示汇报/内容/证据版本与放行说明；原始 id 仍在技术层。 |
| P2-9 | P2 | 成果→任务/阶段、汇报→成果的关联不可导航。已在成果卡、汇报卡、任务详情加入到任务/阶段/成果的既有范围导航。 |
| P2-10 | P2 | 证据缺口：无可写/弹窗/暗色/窄屏截图。最终候选另跑可写新建工程与表单弹窗、任务详情弹窗与 Escape、文件预览、暗色概览/记录、480px 窄屏；结果见验证记录与 final 证据。 |
| P3-1 | P3 | 原则句在记录页重复两遍。已只保留一次。 |
| P3-2 | P3 | 无待处理时“需要你处理”标题消失。已保留标题与“当前没有登记的待处理事项”。 |
| P3-3 | P3 | 任务卡丢了“未指派”与 outputs 回退。已恢复。 |
| P3-4 | P3 | 死代码/死样式/测试认证死接线。已移除未使用的 `focusTasks`/`Pill`/重复计数变量，并更新 panels 接线测试边界。 |
| P3-5 | P3 | 筛选跨范围/页签残留。进入工作组时重置泳道筛选。 |
| P3-6 | P3 | 能力未知被当作只读。只读横幅仅在能力对象存在且不可写时显示；未知时仅禁用操作。 |
| P3-7 | P3 | 编辑弹窗无背景关闭。已加受保护的背景点击关闭（写忙时不关闭，需确认丢弃草稿）。 |
| P3-8 | P3 | 旧版导入警告细节被删。已恢复阶段路径与原因折叠详情。 |
| P3-9 | P3 | 只读页主按钮过重、返回无可见文字。已加 `ks-readonly` 弱化禁用主按钮；顶部返回改为带文字按钮。 |

## Design Notes

- 集成留在“记录”是有意保留的以实现边界为主的分组；本轮不移动面板，只在记录内提供分段。交付默认落在“已有成果”，因为接收者路径是交付主路径；计划交付保持相邻一级分段。
- 术语统一：`登记成果`、`成果 URI/路径`、`关联交付项`；汇报区标题统一为“汇报”。
- 仍未覆盖：真实人类研究、全浏览器/无障碍矩阵、真实模型执行；由后续任务持证。

## Fix Verification

最终候选包 SHA-256 `4375022d2b95b17cb900f86a9d0b6379ec8717c2b2d3c17d54ed517e41449cb1` 已在正式 DSH 容器复测：22 张截图（含前后对照、可写新建工程/任务、任务详情与 Escape、354 字节文件预览、暗色、480px 窄屏），无页面错误或空白页。证据见 [verification.md](../../../docs/verification.md) 与 `.cache/docker-workbench/ui-reset/final/`。本报告不把修复意图当作已通过事实；以上为最终运行记录。
