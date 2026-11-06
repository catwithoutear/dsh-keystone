---
artifact: tasks
status: reviewed
tags: [implementation]
description: "单Client模块的证据驱动优化与独立复验清单"
---
# Tasks

## 1. Implementation

- [x] 冻结0.2.0正式归档和SHA，官方helper创建两review，task20/21独立实测完成并清理。
- [x] Lead实际读报告/关键图，design.md逐项合并采纳PM-01..04/A1..A3；产品局部方案核对READY_WITH_NOTES，未扩Core/API。
- [x] task22/ux-scout：阶段前置显示投影（stageKey/scope/去重/空Story祖先），明显阻碍与下一步/定位，保留Host最终裁定。
- [x] task22/ux-scout：可读操作对象/当前负责会话、Story任务/阶段直接路线，保留可信ID与共享范围。
- [x] task22/ux-scout：业务优先分组表单、稳定字段path/key、JSON/schema/reset高级披露、可找的submit/cancel；不动草稿/CAS/绑定/策略默认。
- [x] task22/ux-scout：当前项目与任务主层级、紧凑上下文、真正列表行/局部展开、Compact；保留责任/错误/非零注意信号与键盘入口。
- [x] task22/ux-scout：locale匹配、helper验证、package patch0.2.1，freeze源码hash交回。

## 2. Validation

- [x] 两初审容器/浏览器/job均清理收集，PM真实控制备份留作前后对照。
- [x] 适用纯helper/既有草稿/泳道回归，全自有测试和静态检查；不对纯CSS机械复制实现写test。
- [x] 非作者按0.2.0基线与实际源快照独立代码/简化复核，特别看依赖投影非权威、编辑上下文不清空、字段恰一次。
- [x] 正式完整候选：PM同场景Design前置/Scope入口/Story范围/可读目标，普通表单创建/高级往返，策略和原检查保持。
- [x] 正式完整候选：美学同双任务list局部展开/长标题/Compact/1440和390明暗、首任务标题、无横溢、focus与设置回读。
- [x] Lead实际看图/收证，关闭实质发现；最终docs/package/source/installed一致、strict-layout、正式安装与交付。

## Local Plan and Ownership

Single subsystem/module：Client工作台。只改client.js、两locale、test/client-data.test.js与版本manifest；src/**/index/patch/Tool/Config固定。现有领域、生命周期、迁移、并发、幂等合同不变，无dependency-order跨模块风险，不生成七文件pack。所有呈现/导航代码同一作者，避免同文件竞争；Lead管设计/证据/交付，独立角色与代码审查另行接受。

Review packet：两初审、design.md、0.2.0归档SHA、实际变更source snapshot/inventory、raw测试/候选身份、真实截图与边界。Root有界诊断已排除离屏click假阳性，不修改不存在的提交故障。

Rollback：保留0.2.0包，UI优化无数据迁移；若合同变化退回设计。Code/visual/发行事实分开，安装只在验证后执行。无待用户决定的新API/模型/provider/安全方向。

Gate decision: `READY_WITH_NOTES`。局部方案已由产品独立核对无阻塞，美学核对补充同步；现有审查未覆盖真实模型/所有状态/无障碍矩阵，不作泛化保证。
