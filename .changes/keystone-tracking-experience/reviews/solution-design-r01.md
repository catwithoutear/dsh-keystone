---
artifact: review-round
status: draft
tags: [review]
description: "主代理设计合同核对与独立复审缺口，不是独立评审"
---
# solution-design Review Round 1

## Decision

**NOT_READY（整体设计冻结）**。这是主代理对自己方案的核对，不能作为独立复审。S3 方案已收敛到可讨论契约；模板中“逐 Story 命名接口、归属与依赖”一条已具备可核对证据，但独立设计深审、独立简化审阅与必要实施设计包仍缺，用户明确暂不实施。

范围：[requirements](../requirements.md)→[research](../research.md)→[DR-001](../decisions/DR-001-readiness-read-seam.md)→[design](../design.md)→[plan](../plan.md)。基线 HEAD b49c9ab6a5c7ef884d2e3497da6ab10430082997，产品源码无修改。

## Contract Check

默认模板 keystone-default v2，requirement 级 design：必需成果 kind=design，检查原文 **Design names interfaces, ownership and dependencies for every planned Story**。这是源自工程当前模板的真实检查，不能改为 N/A，也不能把通过这条说成设计或产品验收通过。

| planned Story | 接口 | 归属 | 依赖 | 核对结论 |
|---|---|---|---|---|
| S1 Story 追踪总览 | requirement + readiness 读取；输出行内摘要/展开/对象详情返回 | ProjectOverview/既有导航/locale；S1 视觉与交互验收 | S3 的公共只读事实；不依赖 S2 成果才展示最近 artifact | [design 的 Ownership And Dependencies](../design.md) 已逐项命名，满足本条 |
| S2 可读事件与对象证据定位 | events → insight.timeline 受控说明/refs → 既有对象导航 | insight/tools timeline 分支、InsightTimeline/locale；历史事件与分页场景 | 无结构前置，复用既有对象导航；不循环调用 S3 | 同上，满足本条 |
| S3 统一下一步与阻塞解释 | 新 query view=readiness；内部可信 actor/r 快照→同源守卫→有界结果 | engine/service/contracts/tools 与通用消费；S3 负责既有阶段/任务提示替换 | 无 S1/S2 前置，零新 runtime 依赖，S1 消费其结果 | 同上，满足本条 |

核对依据为主代理源码审阅与设计文本，登记 basis 应为 agent_report；不能写成 tool_run 的新 API 已验证，也不记为 user_acceptance。正式验证必须指向全部新成果登记之后的当前 design contentVersion。现有原型图与验证仍保留，不覆盖旧成果历史。

## Findings

| ID | Severity | Resolution |
|---|---|---|
| F1 独立性缺口 | 阻止整体设计冻结 | list_agents 仅 lead，当前无 subagent 创建工具；无法完成仓库 [.rules/development.md](../../../.rules/development.md#L100) 与用户既定独立复审要求。独立深度设计复审及独立简化审阅均 not run。恢复工具后以本设计/DR/source 包交独立人员或代理，主代理只调度与最终核对；不建实施 Task 绕过用户暂不实施边界。 |
| F2 误用 UI capability 为授权 | 已在方案修正 | canDecide 只是用户入口。契约分 businessReason/authorityReason、actorAllowed/userCommandAvailable；只信可信 source+session，Agent 不能确认。未来负向测试关闭实现风险。 |
| F3 读取声称完整派发保证 | 已在方案修正 | 分开业务、表单、Host/Git/互斥核对；未知宿主事实保持 needs_host_check，不调用 runtime/Git。写时 CAS 和守卫重查。 |
| F4 S1 先造局部规则 | 已在方案修正 | 从待精化的 S1→S2→S3 调整为技术 S3→S1，S2 可独立；S3 先交付现有视图消费，不反向依赖新 S1 布局。产品优先级仍聚焦 Story 阅读。 |
| F5 只读范围与兼容 | 已在方案明确 | 承诺业务表无写而非初始化零文件系统操作；不借执行方法做 dry-run；新增 view discriminator 避免进入旧 modelText insight 分支；不改 schema/旧 API。 |
| F6 实施细化 | 后续进入实施计划前必需 | 跨内核/服务/工具/客户端，独立方案评审 ready 后需实施设计包和可检验任务。当前不生成任务、函数代码或测试用例。 |

## Lens Coverage

按 multi-lens-design-review 的设计原则基线核查代码职责/契约/状态与依赖、架构边界/数据流/一致性/安全与运营家庭，以下是本轮重要范围；不把自查冒充独立结论。

| 维度 | 核对结果与证据边界 |
|---|---|
| design_quality | 共享同一 engine 守卫，service 拥有身份，S1 只展示、S2 只读历史；不创建第二规则源或泛用策略框架。 |
| correctness / lifecycle | 保留原错误顺序，首次阻塞明确 firstOnly；计数、生命周期、验收、集成、交付各自独立；停止仍须真实观察。新代码未实现，只有设计保证。 |
| interfaces / compatibility | 旧 insight/动作/数据库不变，新增 view 有限作用域、有界输出与未知 Host 回退；公共 API 仅为提案，仍需设计批准。 |
| concurrency / consistency | 同步单聚合快照与 request memo，结果绑定 revision/audience；点击写端 CAS、身份、Git 和全库互斥重查。分页跨 revision 不拼接。 |
| security / authority | user-only/leader/child 区分，子会话不扩 requirement 范围，不传任意 actor，补救动作独立授权；现有无多用户保密需求，不增 ACL。 |
| performance / resource | 使用完整聚合上限与页预算、索引/memo；没有 O(limit) 或延迟 SLA 假设，后续测大数据/深依赖。 |
| operability / observability | 稳定 code+reasonKey、具体对象和查询入口；失败不变无阻塞；只读无业务事件，维护写入有独立来源。 |
| testing / evidence | 旧基线 8 项执行通过；新 API、S1/S2 实现及性能检查均 not run；原型 64 项只证明离线交互。 |
| scope / rollout | 本轮设计与工程记录；无安装/发布/源码改动。无需数据库迁移；回退保留事实。 |
| simplification | 接受首阻塞而非全局解释图，无新 HTTP/Service、依赖框架、缓存库或持久结构；独立简化审阅未执行。 |

## Validation

已执行：`node --test --test-name-pattern='read-only insight|unknown and cancelling|trusted user recovery|insight parts|a real user can recover|restart reconciliation|insight tool projection' test/core.test.js test/service.test.js`，exit 0，8 passed / 0 failed；真实临时 SQLite+受控宿主夹具，exact 旧基线，不覆盖尚未实现 readiness。

材料校验已执行：harness-change-validate exit 0，errors=0 / warnings=14；告警均是继承的原型证据附件目录布局提示，已记录保留理由，不声称严格布局通过。7 份本轮核心文档共 99 个本地链接/源码行锚点存在性检查通过、无尾部空白；该检查不证明链接段落的语义，语义依据来自逐段源码核对。git diff --exit-code HEAD 对 src/index/client/locale/package/test/AGENTS/.rules 的检查无差异，git diff --check 通过。

主代理过程纠错：最初误用校验器单独 --json（工具要求配 --status/--inventory/--suggest-cleanup）被 exit 2 拒绝，改用正常校验。重写子文档 description 后与工具生成索引不一致、设计缺模板索引标题，校验报告 2 errors/15 warnings；已恢复同步描述和标题，以上为修正后结果。另有一次误发到仓库根错误路径的编辑请求被工具拒绝，没有写入；未切换 cwd/worktree/分支，未改配置，最终产品范围 diff 再次为零。

## Next Action

在当前 design contentVersion 登记模板合同核对和独立复审 not_run；保持设计 active，不 report/advance 到人工检查点，不启动实施。用户无需重复确认已采纳的原型方向。下一项冻结前工作是取得独立复审证据，之后准备实施设计包并申请完整设计确认。
