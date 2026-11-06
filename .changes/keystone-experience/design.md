---
artifact: design
status: reviewed
tags: [design]
description: "根据两个独立角色证据确定的Client局部优化设计"
---
# Design

## Detailed Design Index

本轮为单一Client模块的局部呈现与导航优化，code_root=state_root=/home/scutech-yyh/WORKSPACE/harness/dsh-keystone。Core/Store/Service/native/config/Tools协议不变，没有迁移、并发、幂等或运行生命周期语义变化；不需implementation-design七文件拓扑包。原有草稿/请求key/目标绑定/权限/责任状态逻辑保持，行为边界与映射在本文件及tasks内足够具体；若需要改变这些既定合同必须退回设计，不在UI任务中扩展。

| Area | Document |
|---|---|
| 独立产品发现 | reviews/product-experience-r01.md PM-01..04 |
| 独立美学发现 | reviews/ui-aesthetics-r01.md A1..A3 |
| 诊断排除/当前源锚点 | research.md |

## Accepted Outcome and Disposition

统一方向为“当前工作优先、行动与前置清楚、技术信息渐进披露”。保持中性主题，不做品牌/装饰重做。

| Finding | 处置 | 成功标准 |
|---|---|---|
| PM-01 P1 | 采纳：阶段前置与下一步导航 | Implementation开始前看见Design状态/入口，新工程可找到Scope，实际拒绝能读到前置名 |
| PM-02 + A3 | 合并：业务优先表单 | 普通模式可建同样合法工程/任务；高级显式进入；不删必填/自动代选策略，提交区易找 |
| PM-03 | 采纳：人类可辨识对象 | 操作目标显示阶段/Story名，负责人至少区分当前会话；完整ID仍可查，实际payload仍可信ID |
| PM-04 | 采纳：Story直达路线 | 从卡一动作进入该Story任务或阶段范围；后续任务seed保留Story，不误挂共享任务 |
| A1 | 采纳：当前工作层级 | 项目名高于辅助品牌/背景；同夹具390x844能见首任务标题，非零注意/责任信号不藏 |
| A2 | 采纳：真正扫描列表/局部展开 | 双任务列表紧凑；展开一项不拉高邻项，board仍保留状态泳道 |

没有证据需要换主题、加渐变/大图、新框架或模型。未对所有状态/无障碍/性能给泛化保证。

## Client Surfaces and Invariants

### 1. 阶段/任务指导与导航

在client.js添加有限的纯显示投影：按req.template/req.stages的stageKey及scope解析前置实例，供StagesView、任务空态/卡片说明使用。参照Core.prerequisiteStages(205–218)：共享阶段、当前Story、required且未cancelled Story集合、没有对应Story时递归共享祖先、循环防护与实例去重。Stage.dependsOn不是实体ID，不能沿用当前details中的ID查找。

只把明确未完成或needsReassessment的前置显示为已知阻碍；不复制Host的freshReport/完整验收新鲜度/Story完成验证，不声称“前端显示可操作即必定通过”。对于无法完整判断的事实，保留Host最终裁定。对known blocker可禁用Start并给名称/状态、可定位入口；条件变化/未知仍走原Host校验。

导航复用Workbench的tab/scope状态，只定位/筛选现有StagesView/TasksView；跳转不执行start/skip/report/approve。TasksView/TaskCard可打开对应阶段，不用仅重复通用未启动文案。新工程空态提供指向实际共享首阶段的入口。Story卡增加查看任务/阶段，选择该Story后继续用原add_task seed，保留共享工作独立语义。

错误保留code/原message/details，可在已知requirement中把prerequisiteStageId/prerequisiteStoryId/taskId等关联到可读名称/状态并提供导航。不得为跳转无声丢弃未提交草稿；利用已有明确取消/保留上下文方式。

### 2. 操作确认与表单

ActionForm/SchemaField/FormFields仅调整呈现：锁定对象用choicesFor/当前snapshot解析人类可读名称与归属，技术标识仍可展开复制；未知对象诚实显示ID，不猜名称。Task负责人若ID等于当前session显示当前负责会话+短标识，否则保留短标识/完整技术ID；不新增会话目录查询来制造未经验证姓名。

友好表单以稳定业务分组呈现（目标/范围、验收/质量、关系/执行、策略/交付等），每个contract property恰出现一次，未知将来字段有fallback，不把required藏入默认关闭区。短多行框从2–3行开始可扩展，合适字段桌面并列、窄屏单列。用说明/placeholder区分Goal/Scope与Acceptance/Quality，示例不能变成默认事实。

JSON/schema/reset进入明确高级披露；advanced=true或jsonMode=true时用户仍能看见编辑区并回到普通模式。长表单主提交/取消持续易找（局部sticky footer或等效），不增加后台提交/自动策略选择。保留formSeed、checkPresence、disabled/stale/contextValid、rebase/checkpoint绑定、resetKey/TextLines原草稿逻辑；高级往返/分组不得丢字段或重复字段。

### 3. 视觉层级与列表

Workbench项目视图使用更紧凑全局header/上下文，项目名为主层级；品牌/静态同步说明/Story解释为次级或可展开帮助。成功反馈保持可感知但避免长期大块占屏；真实错误/非零待处理/held责任必须显式。保留返回、设置、刷新、技术详情的键盘入口，不把功能藏到无名称图标。

Board保留按事实分lane。Grouped list使用单列紧凑任务行或等价扫描布局，标题/归属阶段/状态/主行动位置稳定，详情独立展开。避免grid stretch把邻卡撑高。Compact实质缩减间距/重复辅助信息但不隐藏专属阻碍、held告警、业务验收。空数组使用可读空值，原始ID与结构转入技术披露。

公开Theme已由当前Client Inspect确认17个tokens；沿用label-primary/secondary、bg-base/layer1/layer2、border-l1/l2、brand与状态边框，不能把idle状态色板重新当正文前景。不得引第三方UI栈或改Config偏好默认值。

## Source Mapping and Ownership

预计改client.js（纯投影、SchemaField/FormFields/ActionForm、StagesView/StoriesView/TaskCard/TasksView、Workbench/CSS）、locale/en.json/zh.json与test/client-data.test.js。package.json仅patch版本0.2.1；docs/usage/verification/README在最终证据后更新。src/**、index.js、patch和Tool schemas禁止作为本轮普通UI实现的写scope。

单一实现作者ux-scout避免同client文件竞争；Lead管理design/triage/package证据，独立非作者复核和两角色定向重验。任何API不确定先Inspect，不猜Service/私有导入。

## Verification and Rollback

最小helper验证覆盖stageKey/scope/空requiredStory回溯/明显阻碍/未知对象/字段分组恰一次，旧草稿rebase和泳道责任回归保留。所有相关检查后完整原回归；没有为纯CSS机械重复实现测试。

正式Docker用PM真实控制备份对照（f65bf8c3…，1工程/Story1/Scope active/共享planned Task1/attempt0），加合法第二Task检查展开，不伪造审批/完成。确认前置名称/导航、Story范围、普通表单实际填写提交/高级往返/草稿与策略选择；1440x960及390x844明暗、list展开邻项高度、原设置保存/回读、错误与focus。代码/视觉/发行gate分开，不用单元通过替代截图。

优化无数据迁移，保留0.2.0归档。若出现语义回归，回退Client资源包，业务库和原验收事实不改。最终经正式plugin_manager应用，记录实测/installed/final包字节身份和未测边界。
