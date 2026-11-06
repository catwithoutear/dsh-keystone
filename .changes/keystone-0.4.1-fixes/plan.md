---
artifact: plan
status: reviewed
tags: [plan]
description: "0.4.1 修复顺序、技术方案、验收与回滚"
---
# 修复计划

## 0. 前置确认（先证据后改）

1. 用真实 Engine + Client 组件测试复现 FIX-03（issue/decision 写入后记录页不可见），确认是数据刷新、scope 过滤还是渲染问题；同时覆盖 scope `*`/共享/Story。
2. 复现 FIX-11（selected_stages 无阶段选择器）：检查 `create_requirement` schema、`FormFields` 的 `policy.checkpoints` 渲染条件与模板 stageKey。
3. 确认只读语义：Host `canDecide = actor.kind === 'user' && !binding`，即“人工确认”跨会话可用是**现有产品行为**；FIX-02 采用“明确说明例外 + 其余写操作禁用/解释”，不改 Host 合同。
4. 记录当前 `client.js`/locale 哈希与 0.4.0 包为基线，保留回滚。

## 1. P1 修复（顺序固定）

1. **FIX-01 弹窗层级与错误可见**：编辑/操作 modal 提为唯一 top 层（独立 class/z-index/backdrop），任务详情层降级；当前层错误条内联；Escape 由 top modal 拥有（TaskDetails 捕获监听在存在 top modal 时跳过）；两处都加焦点陷阱/关闭归还。
2. **FIX-07 校验与本地化**：表单加 `noValidate`，提交走 `checkPresence`/应用内中文错误；新增错误映射（code/常见英文字符串→中文），技术原文留详情；阶段 key/内部 enum 在业务层本地化。
3. **FIX-08 日期**：统一 `formatWhen` 用 `zh-CN`/`en` 与本地时区 `YYYY-MM-DD HH:mm`；记录/活动/执行历史全部走它。
4. **FIX-04 活动渲染**：按 history 事件真实字段（`at/actor/reason/entityType/entityId/before/after`）渲染动作、时间、操作者、原因；内部动作名映射；对象序列化为可读名称；原始 JSON 保留详情。
5. **FIX-05/06 执行失败与成果候选**：失败卡展示 `stopReason`/`diagnostic`/输出首段与恢复路径；`choicesFor('artifactIds')` 只列当前任务、版本、applicable、未被替代、iteration/ordinal 匹配的成果（与 `currentArtifact` 对齐）；失败/不适用成果不再出现。
6. **FIX-02 只读边界**：横幅文案区分“可查看与人工确认”与“其他修改”；`canDecide` 允许时按钮标注“用户确认不受负责会话限制”；其余写入口禁用并给原因；`openSession` 同步/异步失败→中文提示；只读写按钮视觉弱化。
7. **FIX-03 记录可见**：根据阶段 0 结论修数据刷新/过滤；补真实 Engine 测试；记录页 issue/decision 计数与列表一致。

## 2. P2 修复

1. **FIX-09 计数**：Workbench 统一 `scopedSummary`（任务/交付项/成果/待确认），页头、页签、分区共用；`已加载` 显示“当前/总”；scope 选择后整页一致重算。
2. **FIX-10 交付记录**：交付页/概览增加 `deliveryResult` 卡（人话目标、成果/验证版本、时间、状态）；`工程信息` delivery 目标格式化；交付页默认改计划交付（或明确置顶“计划交付”）。
3. **FIX-11 阶段选择器**：selected_stages 时渲染模板 stageKey 多选；必填校验/中文错误；无模板时回退内置阶段。
4. **FIX-12 焦点/选中态**：`[aria-pressed=true]`/`[aria-selected=true]` 样式；任务/编辑器 keydown 处理抽公共 helper；TaskDetails 焦点陷阱与归还。
5. **FIX-13/14/15 细节**：负责人可读称呼、锁定 ID 字段只读显示、成果类型候选/提示、交付目标人话；下载反馈带文件名/字节；执行历史人话摘要+技术折叠；设置表面/措辞最小修正。
6. **FIX-16/17 P3**：只做低风险视觉/文案；有争议的改动记录取舍，不扩大范围。

## 3. 测试与验证

- Client helper/消费者测试：新增 issue/decision 可见、artifact 候选过滤、历史格式化、日期格式化、错误映射、selected_stages 字段、modal/focus 代码断言（现有测试风格）。
- `node scripts/check.mjs` + `node --test test/*.js` 全绿。
- 隔离 Docker（DSH 0.2.2-alpha.2，中文）：复测 P1 路径 + 可写工程提交/验收/记录/活动/设置；暗色/480 抽查。优先由原三角色或独立验证者执行，不共用报告。
- 独立非作者复审（代码/简化/合同），P1 无未闭合 must-fix。
- 打包 0.4.1，记录 SHA/成员；**不自动安装**，复测通过后由用户决定。

## 4. 验收标准

- 三个角色原 P1 路径不再复现：嵌套弹窗、只读确认矛盾说明、记录可见、活动可读、执行诊断、英文校验/日期。
- 原 0.4.0 已通过的全部测试/静态检查保持通过；无新增 Host/权限/存储合同变更。
- 所有修复有源码证据 + 测试或 Docker 复测证据；未知/不可达项在报告中保留。

## 5. 风险与回滚

- 风险：改动集中在单文件 client.js，可能影响既有 helper/测试切片；采用“先加测试再改”与全量测试；modal/焦点改动可能引入键盘回归，Docker 键盘复测。
- 回滚：保留 0.4.0 包与当前源码基线；0.4.1 无数据迁移，失败可重装 0.4.0；不自动安装/发布。
