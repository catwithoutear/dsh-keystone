---
artifact: research
status: reviewed
tags: [research]
description: "双角色实测和有界诊断的事实与排除项"
---
# Research

## Sources

正式0.2.0归档28348264…、两角色独立容器与截图；本轮未改生产源码。初始基线源及发布身份见前轮package-final。

Lead为“提交无反馈”观察定向读取client.js：Button(603–605)、SchemaField/FormFields/checkPresence/ActionForm(1130–1392)、Workbench.onSubmit(1734–1737)及mutate调用链入口。读取用于诊断，不构成代码修改。

## Findings

### 审查过程中排除的提交假阳性

- 来源：两位独立观察者的长表单submit点击回执后页面未变，visible controls valid=true、无browser errors，最初原因未知。
- 最小反馈环：保留同一表单/输入，仅显式将.ks-root滚至footer，截图/坐标确认按钮在viewport，fresh snapshot/ref后正常click。
- 实际结果：产品审查者随后进入Submitting并创建工程，证据在owned run01的12-submit-visible与13-create-result图片；原输入/Host未改。
- 结论：离屏agent-browser click回执不等于用户动作实际触发，该次观察不列为插件/服务失败，不能据此改提交逻辑。操作方法已共享给另一reviewer，未共享独立产品/美学结论。

| Hypothesis | Evidence expected if true | Check performed | Result | Decision |
|---|---|---|---|---|
| 操作回执但未真正点击离屏submit | 保留输入、令按钮可见后可正常提交 | 同容器/表单，滚.ks-root到底，fresh ref点击 | 进入Submitting | confirmed：本次工具操作边界 |
| Host或表单提交逻辑普遍损坏 | 可见按钮实际点击后仍稳定失败 | 同上加定向源路径 | 正常创建 | rejected：不作为本轮bug |

### 初始视觉观察（尚待综合）

美学审查已实际观察Create project的JSON/reset置于业务字段之前，多个满宽textarea导致长页面与主动作远。Lead实际读取06-project-form-loaded-light实图确认现象；严重度/统一优化方向待独立报告，不提前当作最终设计。

## Open Questions

产品/美学优先级与设计、实现、实测和最终验收已闭环，精确身份/边界见reviews与package-final。两位旧持久成员恢复提前失败仅有上层failed返回，未提供底层错误；未据此猜测provider原因或改环境。一次采证成员的内部通知被自动审批拒绝且未提供具体原因，未发送/未重试；正式collector已交Lead，验收不依赖该通知。没有待用户决定的新API、模型或存储方向。
