---
artifact: design
status: reviewed
tags: [design, plugin, compatibility]
description: "Keystone 首版行为、数据、权限与执行契约"
---
# Keystone 首版设计

## 行为概览

用户可从侧栏、输入工具条或会话 View 进入工作台，选择目标、工作区、交付形式和验收模式。Teamleader 管理同一需求下的多个 Story，每个 Story 有自己的边界和阶段。任务提交后须按适用条件检查；阶段须有汇报，选中的节点必须等待针对当前版本的真实用户决定。运行、验收、集成和交付互不混同。

首版只绑定已有目录/worktree、只读核对 Git；不自动创建/删除 worktree、合并、推送、发布。允许交付文档、review_branch、pull_request 或 integrated_branch。后三者需真实仓库事实，只有 integrated_branch 要求集成证据。流程是内置但可替换的数据定义，不依赖上游目录、技能或安装。

## 当前事实与兼容边界

初始目录为空；本次建立独立 main 仓库。当前实际 DSH 为 `0.2.2-alpha.2`，宿主有 commands/tools/subagents/workingDirectory/sessionQuery，Client 有 React/Slots/remote/layout/locale。开发使用 Node `24.21.0`，内置 SQLite 已实测。发行声明 Node >=22.13 与精确 DSH 兼容版本；未实测其他版本不做兼容保证。包不声明新的外部运行依赖，不使用构建或安装脚本。

## 模块与事实来源

| 模块 | 文件 | 责任与依赖 |
|---|---|---|
| 工程内核 | src/engine.js、src/templates.js、src/contracts.js | 业务校验、状态机、模板和入参契约；不导入 DSH/React/Git |
| 事务持久化 | src/store.js | node:sqlite、需求快照、幂等回执、追加审计；不拥有业务完成规则 |
| 受管执行/工作区 | src/runtime.js、src/git.js | 调用原生 Subagent；核对真实目录/分支/提交；不自造模型驱动 |
| 宿主入口 | index.js、src/service.js、src/tools.js | 同一业务 service 供 commands/UI 与 Agent tools；来源身份只由入口构造 |
| 工作台 | client.js | 原生 Slots React；Host 事实展示、表单与用户决定，不复制状态机 |
| 发行 | package.json、cordis.patch.yml、locale、icon.svg | 独立 bundle，原创拱心石图标与中英元数据 |

SQLite 是工程事实源；DSH 是实际会话和运行事实源；Git 是提交、分支与 worktree 事实源；产物记录入口及内容/摘要和版本。根主会话从当前有效工作区的 `.keystone/keystone.sqlite` 打开工程，随后 Service 固定 canonical projectRoot/store。派发前将 childSessionId 受信绑定到原工程、requirement、task、attempt；子工具和回调优先按该绑定路由，绝不按 Story worktree 的 cwd 新开另一份工程数据库，也不信任 payload 中的自报根目录/actor。Attempt 持久保存 projectRoot 与 parentSessionId，原工程重开时从已存 Attempt 重建路由；未恢复绑定的子会话返回 PROJECT_NOT_OPEN，不扫描其他目录、不静默创建空事项。移交主会话必须针对同一已打开工程，校验目标会话实际工作区匹配 canonical projectRoot。主会话 cwd 改变后 UI 明示新的工程根，旧事项仍可在原目录恢复。绑定 worktree 不改变主会话 cwd。不把本机绝对路径写成发行依赖。

## 数据与事务

数据库 schema version=1，使用 SQLite WAL、foreign_keys、busy_timeout。每个 Requirement 是一个 JSON 聚合：

- `id, revision, version, title, goal, scope, nonGoals[], acceptance[], qualityChecks[], status, pauseReason, leaderSessionId, createdAt, updatedAt`；version 仅在目标/范围/共享约定等基线变化时递增，不因普通进展递增。
- `policy:{mode:'every_stage'|'selected_stages'|'autonomous', checkpoints:string[]}`；创建时必须显式给出，运行中不可由 Agent 修改。
- `delivery:{kind:'documents'|'review_branch'|'pull_request'|'integrated_branch', target:string}`；是否集成由它决定，不默认发布。
- `template:{id,version,stages[]}` 不可变副本；`shared:{version,content}` 保存共同约定。
- `stories[]`：稳定 id、title、goal、scope、nonGoals、acceptance、qualityChecks、required、version、status、workspaceId、dependencies。
- `stages[]`：id、stageKey、storyId|null、title、status、contentVersion、evidenceVersion、optional、requiresStoriesCompleted、iteration、dependsOn、requiredArtifacts、checks、reportId、completionBasis。
- `tasks[]`：id、storyId|null、stageId、title、goal、scope、nonGoals、inputs、outputs、acceptance、qualityChecks、assignee、readOnly、dependencies、status、version、needsReassessment、attemptIds、artifactIds、review。
- `attempts[]`：id、taskId、ordinal、requestId、childSessionId（派发前预约）、parentSessionId、projectRoot、provider、cwd、baseline、inputVersion、status、summary/output、stopReason、startedAt、endedAt、diagnostic。旧尝试只追加结果，不覆盖新任务结果。
- `artifacts[]`：id、taskId?、stageId、storyId?、kind、title、uri、content?、version、author、createdAt、supersedes?。
- `verifications[]`：id、targetType/targetId、targetVersion、check、result、evidence、reason?、author、createdAt。
- `reports[]`：id、stageId、version、contentVersion、evidenceVersion、summary、results、artifactIds、verificationIds、risks、nextSteps、createdAt；不可变。
- `checkpoints[]`：id、stageId、reportId、reportVersion、contentVersion、evidenceVersion、decision、reason、source（commandId/sessionId）、createdAt/decidedAt。
- `issues[]`、`decisions[]`、`workspaces[]`、`integrations[]` 分别保存职责冲突/评审问题、协调结论、真实目录/Git 快照、来源/目标提交和组合验证。

表 `requirements` 保存 id/revision/data；`requests` 保存 intent key、canonical payload hash 与实际回执；`history` 保存需求 id/revision、action、可信 actor、时间、原因与相关对象，不覆盖旧历史。所有业务变更、请求回执和审计在同一个 `BEGIN IMMEDIATE` 事务里完成。写请求必带 `expectedRevision` 和 `requestId`（创建除 expectedRevision）。同键同参返回原回执且不重做，异参 `IDEMPOTENCY_CONFLICT`；版本不匹配 `STALE_REVISION`，附当前 revision。不同请求修改同聚合不静默覆盖。transaction callback 同步，不把数据库锁跨越外部 await。

第一版采用本地、小型工程的聚合读写，不宣称分布式性能。overview/history 有 limit，截断必须返回 hasMore；content/output 有明确大小上限，不能静默丢失提交事实。高版本 schema 拒绝打开，未知/损坏事实不重置为空。

## 核心调用契约

`new SqliteStore(filename)` / `close()`；`new KeystoneEngine(store)`，`query(request)` 与 `execute(request, actor)` 均同步。engine 抛 `KeystoneError(code,message,details)`；Service 统一转为 `{ok:false,error:{code,message,details}}`；成功 `{ok:true,result,requirementId?,revision?}`。需要详情时 `result.requirement` 返回当前快照。工具与 UI 必须消费实际回执，拒绝也可查询。

通用请求 `{action, requirementId?, expectedRevision?, requestId?, data:{...}}`。不接受 request.actor/source/leaderSessionId 作为权限来源。query `{view:'overview'|'requirement'|'context'|'history'|'contract'|'templates', requirementId?, storyId?, taskId?, action?, limit?}`。

| action | data 与行为 |
|---|---|
| create_requirement | title,goal,scope,nonGoals[],acceptance[],qualityChecks[],policy,delivery,shared?,template?；绑定当前调用会话为 leader，生成共享阶段 |
| update_requirement | title?/goal?/scope?/shared?、reason、impactStoryIds[]；版本化变更，只失效明确受影响对象；不可改策略/owner |
| add_story / update_story | 新增或指定 storyId；title,goal,scope,nonGoals[],acceptance[],qualityChecks[],required?；更新需 reason 与影响说明；生成 Story 阶段 |
| add_dependency | kind:'story'|'task', fromId（被阻塞者）, toId（前置者）, stageKey?（仅 Story 里程碑）；验证同需求、存在、无环 |
| add_task / update_task | stageId、title,goal,scope,nonGoals[],inputs,outputs,acceptance[],qualityChecks[],assignee、readOnly?、dependencies?；更新须 taskId,reason，运行中不可静默改写输入 |
| acknowledge_task | taskId,reason；基于当前共同约定重评输入，清除需复核；不能把旧结果当新结果 |
| start_stage / skip_stage / reopen_stage | stageId；skip/reopen 必须 reason；仅模板 optional=true 且无必需/活跃任务可申请 skip，生成 N/A 汇报，仍按当前策略确认，放行后才标 skipped 并满足依赖；必需阶段不得裁剪。返工保留历史并使相关报告/确认失效 |
| register_artifact | stageId,taskId?,kind,title,uri,content?,supersedes?；保存不可变版本，变更阶段 contentVersion |
| record_verification | targetType:'task'|'stage'|'story'|'requirement'|'integration',targetId,targetVersion,check,result,evidence,reason?；N/A 必有理由，失败/未跑不计通过 |
| submit_task | taskId,summary,artifactIds[],attemptId?；只能当前负责人绑定会话或 leader，不能提交已被替代版本的结果 |
| review_task | taskId,decision:'accepted'|'changes_requested',summary,checks:[{criterion,result,evidence,reason?}]；须覆盖任务 acceptance/qualityChecks，验收条件均 passed，质量 N/A 必有理由，至少一个对应产物，输入未过期 |
| report_stage | stageId,summary,results,artifactIds[],verificationIds[],risks[],nextSteps；冻结成果版本和证据关联 |
| advance_stage | stageId；任务/产物/验证/问题/报告新鲜度通过后，按策略进入 waiting_confirmation 或 completed |
| checkpoint_decide | checkpointId,reportId,reportVersion,decision:'approved'|'changes_requested'|'deferred',reason；仅可信用户 command，严格版本绑定；批准后仍执行相同退出检查 |
| record_issue / resolve_issue | 关联 storyId?/stageId?/taskId?、title,detail,severity:'blocking'|'advisory',owner；解决指定 issueId,resolution,decision? 并保留依据 |
| record_decision | title,reason,decision,storyIds[],taskIds?；协调结论不额外强制人工批准 |
| bind_workspace | storyId,path,expectedBranch?；仅 Service 通过 Git 核对后向内核提供受信快照，不接受用户自报 verified |
| queue_integration / record_integration | storyId,sourceCommit,targetBranch；record 需可信 Git 祖先/目标快照与 targetCommit 对应的 verificationIds；不得自报 merged |
| complete_story | storyId,summary；阶段、验收/质量证据、适用集成与当前版本通过后完成 |
| deliver_requirement | summary,artifactIds[],verificationIds[]；必需 Story、需求交付阶段、整体目标/质量与真实交付版本满足后完成 |
| set_paused / cancel_task | paused/reason 或 taskId/reason；有活跃 Attempt 不可据请求释放写锁 |
| transfer_leader | 仅用户 command，newSessionId,reason；原会话立即失去计划写权，历史保留 |

`bind_workspace`/`record_integration` 的 Git 事实、Attempt 的 reserve/start/settle/reconcile 是 Service 内部受信路径，不向通用 mutate 开放其内部字段。实现时 contracts.js 是 action 入参的唯一所有者，query contract 可按 action 读取完整说明；上表为稳定行为，具体内部方法可以以可测的更窄函数表达。

## 状态机、依赖与版本

Requirement: active / paused / delivered / cancelled。Story: planned / active / ready_for_integration / completed / cancelled。Stage: pending / active / waiting_confirmation / completed / skipped。Task: planned / running / submitted / accepted / cancelled。Attempt: dispatching / running / cancelling / completed / failed / interrupted / unknown。

默认模板：共享 scope -> design；每 Story implementation（依赖共享 design）-> validation；共享 delivery（依赖所有必需 Story 完成）。design 为 optional，其余默认必需；另可在创建时提供有效数据模板。模板声明 stageKey、scope、optional、requiresStoriesCompleted、前置与产物/检查；requiresStoriesCompleted 只用于共享节点，内置仅 delivery=true，自定义缺省 false。中间共享评审只等待其实际前置阶段，不要求整个 Story 提前完成；overall delivery 始终核对必需 Story 完成。无需每 Story 重复整体架构。checkpoint 选择 stageKey（同名 Story 节点分别适用，需求节点只产生一个实例）。optional 阶段只有在明确 N/A 原因、无必需/活跃任务、前置已满足时可申请裁剪，N/A 汇报会说明不适用的产物/检查；选中的人工节点仍须针对该汇报确认，批准/策略放行后标 skipped。pending 的 skip 请求和 waiting_confirmation 均不满足依赖，只有 completed/skipped 满足。

任务启动同时检查所属阶段 active、所有阶段前置、Story 里程碑、任务依赖 accepted、未暂停、最新输入、实际目录与写锁。推进和派发共享内核守卫，不能在 UI 等审批时绕路派发下一阶段。Task/Story 循环与不可满足的前置显示具体标识。

revision 只用于事务并发，不因其他 Story 的普通进展作废确认。Requirement.version、Story.version、Task.version 是各自输入/范围内容版本；Stage.contentVersion 是其任务内容/产物版本；Integration.version 是来源/目标基线版本。Verification.targetVersion 只绑定上述稳定内容版本。登记验证/评审结论和阻塞问题只递增所属阶段 evidenceVersion，不改变被检内容版本，因而新验证不会使自身过期。Report/Checkpoint 同时绑定 contentVersion 与 evidenceVersion，保存确切 verificationIds；新增失败检查或问题会使旧汇报/批准 stale，历史不删除。已完成阶段的成果修改必须先 reopen；明确影响的 Story/其真实依赖被标需重新评估，无关 Story 不强停。正在执行的旧输入结果保留，不能自动覆盖新任务结果。

## 原生执行与恢复

Service 先核对 Git 与当前任务，再原子预约 Attempt、childSessionId 与写责任；之后调用：

`ctx.subagents.startActivation({provider:'spawn',label,childId,request:{parent:exactAgent,prompt:[{type:'text',text:contextPacket}],cwd:boundRealPath},signal:ownedSignal,delivery:'caller'})`。

不指定模型或新 agentPreset，继承宿主设置。调用后查 `ctx.agents.get(childId)` 和 `ctx.workingDirectory.get(child.session)` 核对实际位置；不匹配则中断/释放真实 handle 并记失败。contextPacket 包含整体目标、共同约定版本、任务目标/输入/输出、当前 Story 完整边界、相邻 Story 职责和依赖、可查全局目录引用、允许修改范围、cwd/基线及技能版本。要求的技能是任务输入，不把加载技能当质量通过。

`activation.result` 持久记录 stopReason/output；completed 只将 Task 置 submitted 并登记执行结果产物，绝不直接 accepted/推进阶段。故障、中断和迟到结果都归原 Attempt。signal 只取消启动前，发出后用原生 interrupt 请求停止；cancelling/unknown 保留写责任，直到结果或只读核对证明结束。插件 effect 拥有 handles，卸载时停止/等真实释放后才关库，不遗留无主 Promise。

恢复先查询 live Agent，再用 `sessionQuery.observeSession(childId,{signal,projectionMode:'all'})` 获取耐久事实，并在 finally `obs[Symbol.dispose]()`。idle/找不到 live Agent 均不证明成功；仅实际终止事件与输入/child 绑定支持 settle。冷读可能补合成 interrupted 结束，不能记成自然成功。缺失/损坏/不确定即 unknown，显示原因，禁止自动重发。重试必须新 requestId 和新 Attempt，且旧执行已确认结束；保留原 inputVersion。

## 用户权限和共同入口

Host `/keystone <JSON>` command 的 agent 与 commandId 来自宿主，固定 actor.kind=user；Agent 的 keystone_query / keystone_mutate / keystone_run 入口固定 actor.kind=agent。所有普通操作调用同一 Service；只有 command 可决定 checkpoint、切换 Teamleader 等授权事项，tool 请求伪造 source/actor 无效。旧 leader 与非负责人读取可用，但业务写入拒绝。

Client 使用真实位置参数：`ctx.remote.commands.execute(sessionId, '/keystone '+JSON.stringify(request), [], signal)`；先检查 RemoteResult.ok，再检查 value.result.kind，再解析 result.text 的 JSON。不要把 RPC accepted 当业务成功。UI 不执行任意 JS/HTML，不在 href 放不可信协议；产物内容按文本显示，本地文件只在已授权工作区通过正式入口打开。

## Git 与集成

bind_workspace 只接受真实目录；获取 realpath、Git commonDir、branch、HEAD，验证属于同一工程仓库。派发前重查这些值，基线变化给可定位错误并要求刷新绑定，Attempt 保存本次事实。同目录及相互包含的目录写任务互斥；只读任务可并行。第一版同数据库内协调，不宣称跨进程 OS 沙箱。

集成队列保存 sourceCommit、targetBranch；只读 `merge-base --is-ancestor` 证明来源已入目标，保存 targetCommit/tree 和对应组合验证。交付前重新查询目标，变化则验证 stale，需重做适用验证。Git 命令使用 execFile 数组、`--`/严格 ref 验证、不运行 shell 拼接，不接受任意命令。文档交付不强制 Git。

## UI 与资源生命周期

注册 `sidebar.panellist id=keystone`、`main key=keystone`、`conversation.view id=keystone`、`conversation.input.left id=keystone-shortcut`，不覆盖原有席位。main 无 session binding，使用标准 useSessions/usePanelInfo 选择当前真实主会话，无可用会话时明确提示。快捷入口 `layout.selectPanel('keystone')`；返回按钮/适用 Escape 回主会话。表单有标签、错误、禁用/忙碌状态，保留未提交编辑。

概览含真实 accepted/total；Story 目录明确范围/非目标；详情提供阶段、任务、Attempt、产物/验证、待决定、集成和历史。按所属对象筛选，不用一个全局百分比替代不同阶段。UI 通过 command 共享事实，读后刷新/窗口聚焦刷新（不轮询 Agent 状态），异步请求可取消且旧响应不得覆盖新选择。主题只依赖 live `--dsw-alias-*` tokens；文本走 locale 中英字典；图标为原创 SVG。注册、监听、订阅、AbortController 均由 ctx.effect/组件 effect 释放。

## 验证、发布与回滚

内核 node:test 覆盖三策略/版本授权/CAS/幂等/失败/重试/局部依赖；临时 SQLite 关闭重开；临时 Git worktree 验证目录与集成；Host stub 只替换昂贵 LLM，不能称真实 provider 端到端；实际安装后验证 Slots、可见页面、命令 CRUD/确认和错误路径，再按授权做最小真实执行。metadata/locales/icon 和 packed files 要检查。验证记录归任务文档。profile 安装通过 plugin_manager 批准，卸载/禁用保留用户数据库；不创建远程仓库、不推送、不选择许可证。

## Detailed Design Index

在方案评审 ready 后生成 implementation-design pack，明确文件、时序、状态、失败与测试映射，再拆 tasks。设计变化必须先更新本文件，不把新架构藏在任务内。
