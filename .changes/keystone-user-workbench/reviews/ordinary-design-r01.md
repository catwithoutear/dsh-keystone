---
artifact: review-round
status: reviewed
tags: [review]
description: "普通用户总览与成果获取改版的独立设计就绪复核"
---
# ordinary-design Review Round 1

## Decision

**READY_WITH_NOTES — UI 与文件获取两片可由唯一作者进入实现。**

这是非作者对设计可实施性的判断，不是代码、实际下载、视觉或普通用户成功的验收结论。当前没有设计 must-fix、待用户重复授权或必须新增 Host API 的阻碍。角色协议对应 `APPROVE_WITH_NOTES`；后续门槛见 N1–N5。

## Scope and Source Binding

- 目标：OW-01..07；按 requirements → proposal → research/terminology → design → plan/tasks 全链检查，以及 task31/32 的具体合同。
- canonical state/code root 已用固定 helper `resolve` 核对，为本工程真实物理根，非 linked worktree。没有初始化 Git/CodeGraph，没有改生产文件、环境、profile/provider/model。
- 设计快照：[design-review-r01-source.json](materials/design-review-r01-source.json)，digest `sha256:967b109744569e675e4a82528c3990476358bca8525140bcdd3abf5ab75113d7`；设计 SHA `e3ddb1c65cc65fff92688e7b632e2e6b94c415bedb0318fe70ea07e963230a36`，94 行。快照绑定七个上游/设计文件、两个合同和冻结 Client/测试/manifest 上下文，不绑定本评审自身。
- 基线：[baseline-0.2.1.json](materials/baseline-0.2.1.json)；正式包 SHA `23923a77fc45f317d5f8f7496fe5b141b2e7006fd7d88ed110154a7328fa7e97`。不以 unborn main 的空 diff 免审，后续代码必须与冻结源完整比较。
- 方法：已读 canonical design-principles-baseline、Minimal Implementation Gate、planning-reviewer、loop-contract 的 Solution Decision Record；本轮是普通独立设计复核，不伪造 native formal review gate。

## Intake and Decision Evidence

[requirements](../requirements.md#L9) 明确直接用户动机、三种用户工作、为何现在改版及界面外可观察的 OW-01..07；动机没有被擅自推断。[proposal](../proposal.md#L20) 对只改颜色、业务总览与正式读取、另建文件服务、任务比进度、原始 JSON 主路径给出对应需求、拒绝理由、现有能力假设及重访条件；用户方向已冻结，局部实现不再引入新的公开架构选择。

OW-01 的“首层”现已明确为进入工程后的默认总览；目录只显示已有 summary/counts 和进入近况入口。该取舍避免 N+1 与虚构阶段，不能拿目录计数冒充已知全工程事实。

实际图片已核：首次使用者 [填写图](../../../.cache/docker-workbench/novice-review/user-first/002.png)；负责人 [阶段](../../../.cache/docker-workbench/novice-review/user-progress/002-stages.png)、[窄列](../../../.cache/docker-workbench/novice-review/user-progress/005-task-detail.png)、[分组列表](../../../.cache/docker-workbench/novice-review/user-progress/007-grouped.png)；接收者 [已有产物](../../../.cache/docker-workbench/novice-review/user-results/005-delivered-artifacts.png)、[验证](../../../.cache/docker-workbench/novice-review/user-results/006-delivered-verification.png)、[汇报](../../../.cache/docker-workbench/novice-review/user-results/008-delivered-confirmations.png)。这些证明旧界面的动机和测试输入，不证明新 UI 已实现或文件已取得。

## Nine-Family Applicability and Disposition

全部设计族适用；局部 N/A 与接受的取舍在表中显式保留。`Satisfied` 均指设计合同足够，不指实现已经通过。

| Family | Disposition | 证据与判断 |
|---|---|---|
| design_quality | Satisfied / Accepted Tradeoff | 单既有 Client factory 的纯呈现与文件适配，Host/Store 保持权威；职责、资源和数据边界见 design:15–30、54–74。canonical CQ/AQ screen 见下。 |
| over_engineering | Satisfied | 复用既有 RPC、useWorkbench、投影、表单和官方 reader；标准 Blob/AbortController 负责本地资源，不另建文件路由、权限代理、摘要模型、依赖或通用状态层。 |
| boundary_contracts | Satisfied | 当前 UI SessionId 上 wire，Host 以 live/cold header 推导 cwd；不借 saved leader、无 workspace containment 新政策。元数据/领域/幂等/配置合同保持。design:19–28、58–74。 |
| topology_readiness | Satisfied / Accepted Tradeoff | 已有符号/行锚与 owner、设计到文件/测试映射可实施。单 Client + locale/helper tests；本地文件 lifecycle 已明示，七文件 pack 不生成的理由合理，见 design:88–94、tasks:28–34；无新增子系统继承/数据库拓扑图需要。 |
| control_lifecycle | Satisfied | editor capture/request identity 原样；新文件操作不使用业务 pending，操作取消/旧 epoch/URL 回收有归属，切会话/工程/artifact/URI 与卸载使旧结果失效；导航不代移交。 |
| failure_recovery | Satisfied | RemoteResult 失败和 Promise reject、缺失/权限/非文本/超限/版本变动/取消分别处理，无静默截断和绕路读取；保留原数据，正式旧包可回装。持久迁移 N/A，因 Host/schema/事实不改。 |
| verification_observability | Satisfied at design; runtime pending | design:76–86 与 plan/tasks 规定 helper/原套回归、字节 SHA、正式包与独立 A/B/C。错误保留 code，取消不冒充成果失败；没有以接口存在或按钮出现替代取得。 |
| implementation_readiness | Satisfied | 生产单作者、UI 后文件片同作者、Root 管版本文档；具体现有锚点和保护名单已闭合，不要求作者猜新服务。实现后另任务完整增量/简化 review。 |
| artifact_chain | Satisfied | OW-01..07 与设计、测试、发行/数据/清理对应；依赖正式 0.2.1 的关系合理。旧英文静态、中文实际和完成样例覆盖分开，不将 AI 角色说成真实人类招募。 |

## Canonical Code and Architecture Screen

| Families | Disposition | Material applicability |
|---|---|---|
| CQ-01/02/03 | Satisfied | Client 保持呈现与适配；RPC/领域读写权威在原 owner。小 helper 不替代 Core，也不引入平行 DTO/权限协议。 |
| CQ-04 | Satisfied; inheritance edits N/A | 继续 React composition；默认阶段别名只限 builtin-v1 且原名未改，自定义模板保留，无新增继承或通用扩展框架。 |
| CQ-05/07 | Satisfied at design | AbortController/旧 epoch/Blob URL 生命周期；取消/切换不能覆盖新对象，不变更原写请求 identity 或 held 责任。 |
| CQ-06/08 | Satisfied | req 全量快照与目录 summary 分开，缺失/加载/无记录不混为零或安全；显式 RemoteResult/error code，取消非业务失败。 |
| CQ-09/10 | Satisfied | 最小实现比较如下；复用原 lane/known blockers/form state，不重复领域验证。 |
| CQ-11/12 | Satisfied at design | 纯投影/reader seam 与真实 UI 验收分层；当前 actor、危险协议拒绝、安全文本、显式外链、原 fs 权限，不执行 HTML。 |
| AQ-01/02 | Satisfied | 单 Client 消费稳定官方边界；API assembly 已在基线 manifest inject，无新 Host service、Tool 或依赖。 |
| AQ-03/04 | Satisfied / Accepted Tradeoff | 执行/验收/交付与历史证据适用性分开；双 stat 检测变化，不承诺原子快照/hash；业务事实不由 UI 写回推断。 |
| AQ-05/06 | Satisfied | 新读取失败局限于成果卡；无自动全文件抓取，无范围拼接绕限，保留已有 UI 记录与可理解重试。 |
| AQ-07/08 | Satisfied at design | 保留原错误 code、明确 partial/too-large；UI 下载上限最高 32MiB，预览有界，部署 caps 不按文档默认冒充实际值。实际性能/展示待实施验证。 |
| AQ-09 | Satisfied; schema migration N/A | 0.3.0 正式包与 0.2.1 可核对/回装；原 HOME/输出保持。无持久模型迁移。 |
| AQ-10/11 | Satisfied | UI 当前会话授权，header-derived root；settings board/list/density 不改、公共 token 与 scoped CSS，环境 capability 缺失明确失败而不加权限回落。 |

## Minimal Implementation and No-Pack Decision

按 canonical ladder 次序判断：

1. **不实现/只写说明不足**：用户明确要求总览/进展/成果获取与丰富配色；现有实际图证明当前路径未满足，单改字号或解释术语不足。
2. **仓库复用优先**：保留 `rpc/assertOK`、完整 `useWorkbench`、`initialData/formSeed`、ActionForm 非 render 逻辑、`checkpointBindingCurrent/rebaseActionDraft`、`TextLines` raw、业务 ActionButton payload/caps。复用 `taskLane/knownStageBlockers` 与既有双语/配置，只增纯呈现和文件卡适配。
3. **运行时/平台已足够**：React 文本渲染、原生 URL/Blob/AbortController，加正式 `workspaceFiles`，足以完成读取与保存，不加自定义 Host API、包依赖或另一套权限层。
4. **局部自定义有具体 keep 理由**：总览事实分组及业务文案对应 OW-01/02/05；当前对象的读结果/取消/过期状态、字节完整性校验、错误映射和临时 URL 对应 OW-03，官方 reader 不拥有这些 UI 生命周期，不能靠删掉安全分支求短。
5. **不生成 pack 可接受**：一个已知 Client 模块及派生 locale/tests，数据权威/权限/Host 文件服务均未改变；局部职责、锚点、状态/失败顺序和测试映射已在单设计写清。若需要新 Host/API/权威范围，此理由失效，必须返设计，不在任务里扩权。

## Official File Contract Cross-Check

[文件合同](materials/file-access-contract.json) 与 [UI 合同/保护名单](materials/ui-plan-contract.json) 已读。独立通过 Host `Read` 复核：

- installed workspace-files README:28–54、60–79；lib/index.js:399–415、447–486、563–615。
- installed api-remotes lib/client.js:22765–22859 的已生成贡献/$mount；冻结 manifest:43–49 已注入该 assembly。
- 冻结 Client:1849–2044 的 editor captured spec、ActionForm key、默认 tab/view、Main 当前 session 与 Conversation props，设计保护点有实际上下文。

结论：合同 verified，runtime pending。`stat/read/readBytes` 输入是当前 UI SessionId；Host 从 header 派生 root，可读工作区外但受原 fs 权限/普通文件检查。`readBytes(...,{})` 才是 full，`range:{}` 是窗口；`read.text` 不保留原末换行，不能拼原始下载。二进制返回 native Uint8Array，不需 base64 或自造 reader。

完整下载固定 stat → readBytes({}) → stat：已知非负 safe bytes、paths/opaque file version 一致、offset=0/eof=true、各字节长度一致；Blob 用视图而非整个 buffer。双 stat 不等于原子快照或 digest 保证。文档默认 2MiB/32MiB/5000 是默认值，不是已核当前部署配置。

## Findings and Carry-Forward Notes

**设计 must-fix：无。** 下列是已设计、必须随实施和验收携带的门槛，不作为设计必须先实现成功的倒置要求。

| ID | Classification | 实施 owner / closure evidence |
|---|---|---|
| N1 | validation-gap / resource | ux-scout 固化有界 preview 与部分标记，测试 UTF-8/非文本/空文件/超限、RemoteResult 与 reject、未知大小及版本/路径/eof 不一致不下载；不得范围拼接绕限。 |
| N2 | validation-gap / lifecycle | ux-scout 覆盖切 currentSession/project/artifact/URI、卸载和晚到响应、abort；Blob 从 Uint8Array 子视图精确建造，下载默认动作之后才回收 URL，替换/卸载必回收。 |
| N3 | invariant / compatibility | 保护名单逐项比对，尤其 captured editor/key、rebase/checkpoint、TextLines raw 与既有 requestId；reader 不碰 pending/writeBusy，新的布局/导航不丢稿、不开隐式业务、不自动移交。 |
| N4 | acceptance / presentation | Root 与独立角色验证默认总览四区、多个真实阶段/held/历史失效证据、无风险/总百分比禁推断；builtin 原名条件与自定义标题保留；颜色覆盖按钮/底色/列/重点及明暗/390/焦点，不仅边框。可靠会话名缺失可用明确业务称呼，不阻实现。 |
| N5 | acceptance / delivery | 正式候选 UI 以真实已完成样例实际预览/取得 354B 原文件并核 SHA，A 真实规划提交/B 说明进度并定位/C 取得并解释结果，互相独立；Root 核源码/包/运行/安装一致、原 HOME/输出保持、owned 环境/job 确定收束。 |

不声称已经验证本轮新 UI 下载、运行部署 caps、原生 Blob 保存、角色成功、所有状态/浏览器或无障碍符合。若实施证据否定官方 Client 路径，仅受影响片返设计，不默认扩 Host 权限。

## Validation Record

- 固定 Node + `agent-harness-core/bin/harness-change-doc.js ... resolve --change keystone-user-workbench --json`：verified（exact）；physical root 与 state/code owner 一致。
- review-target-digest `source-snapshot/source-inventory/source-read`：verified（exact，设计快照身份/行证据）；不是语义或用户成功证明。最初 include 过滤漏掉 target 的 `SOURCE_OUTSIDE_SCOPE` 已修正后重建快照，不沿用错误结果。
- canonical baseline/九族/最小实现/上游合同及图片复核：completed ordinary review；没有 native formal review gate 或实现通过的主张。
- strict-layout 文档校验与最终 source freshness：结果见配套 `design-review-r01-validation.json`；任何结构校验通过仅证明材料结构。
- 实现回归、真正下载/角色操作/安装数据保留：not run（本轮设计阶段；实施后执行），不阻本次设计进入实现，但阻最终产品验收。
