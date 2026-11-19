---
artifact: task-slice
status: draft
tags: [implementation]
description: "真实受管Workflow Team与模型端到端验证，不改产品代码"
---
# Slice: live-managed-model-e2e

## Objective

用户2026-11-19授权先验证真实受管子会话派发及模型端到端，无问题后推进原三Story实施。Timeline tree-360b57504c26abfd；本片real-dispatch/failure-cleanup/record-evidence。

## Scope

- Source design: 既有原生方案/r04代码审阅与PR36实装；不改变设计或产品代码，不需要新实施拓扑包。
- Goal: 从真实keystone_run到真实模型成果、Task提交、Team协调和精确收尾的可复算证据。
- Non-goals: 不变更profile/provider/model/security，原工程design检查点不由Agent代办，不读凭据、不重复未知派发。
- Scope: 独立requirement-342185ff-afc2-4c50-9579-46761f5ea639，标准模板、自主验证政策，不影响原工程。
- Subsystem/Module: 现有KeystoneRuntime/DelegationCoordinator/原生Workflow与Team，使用当前已安装0.7.6 c77f63c。
- Changed surfaces: 验证阶段为本片及reviews/materials/live-e2e-20261119-*专用JSON，真实子会话唯一写-result.json。发现下述收尾缺陷后，独立Root Team task-29按既有小修授权只补src/runtime.js默认信号、test/host-fixtures.js严格参数与test/delegation.test.js两个回归/必要转发；Source文档同步，非原三Story实施。Root独立oracle位于.cache/real-e2e，由lead保留作复算来源，不给子会话作输入。
- Prerequisites: cwd原项目根，branch test/managed-model-e2e；输入有不可预先猜测nonce、数字与package.json；不修改/暂存keystone_demo.html。

## Steps

- [x] 读当前工程/模板/动作契约，建立独立验证工程与范围。
- [ ] 正常keystone_run dispatch一次；读取attempt实际executionMode/workflowRunId/teamTaskId/child与coordinationError。
- [ ] 子会话确认自动Team归属、不重复claim；读输入、计算、写JSON、登记自身当前验证/成果、submit_task后结束。
- [ ] root独立核对JSON/绑定、submitted尚非accepted、真实ended与协调；再review_task，不借Team完成当验收。
- [ ] 另起可精确取消的单次真实任务，确认实际停止或诚实保留unknown，禁止不明后重发。
- [ ] 汇总范围/未覆盖/问题，符合条件才请求原三Story实施准入。

## Validation

- [ ] 成功路径真实模型：nonce、sum=独立手算44、排序、package真实bytes SHA和绑定ID均核对；不是SDK fake。
- [ ] 原生输出/attempt/Team/Task来源链、收尾及无未知写责任；取消请求和停止事实分开。
- [ ] 产品src/test/client/package/profile不改；原工程未验证前0Task/attempt。

## Review

- Review packet: 实际attempt/输出/JSON与root oracle核对、原始工具结果、真实取消核对。
- Review owner: lead；若需产品修改，回诊断并按既有独立深审/简化规则复核，本文不授权跳过。

## Rollback

- 本片仅验证记录；不回滚真实工程历史。取消仅精确当前验证attempt；保留输入/结果/日志归lead取证。没有profile修改需要恢复。

## Actual Result And Diagnosis — 2026-11-19

真实派发已运行：attempt-d973f52b-2185-4dd6-9d7f-d64dc1e78c80、Workflow27cf38a2-f863-44ae-a5cb-91b28e287c23、child c9eab411-6321-42f3-8e62-26e10f8792fc、Team task-28/agent-8。成果JSON全部11字段通过lead独立oracle，SHA b06097bc5707e6bae6c056a141ab7046c4cb679abb920a3871e2a866c345df6c。artifact-db8f304d-e835-4f79-855c-be47e525ca6e、三项自身current tool_run验证与submit均成功，Team协调完成；Task尚未review/accepted。

真实收尾在r20保留unknown/endedAt=null/hasOutput=false，diagnostic含`Cannot read properties of undefined (reading 'throwIfAborted')`。因此整体E2E failed、取消场景blocked未派发、原三Story实施条件未满足。原需求已登记blocking issue-f176d450-889b-4fe2-917f-194340e9020f（r44）；验证工程r22分别登记真实派发/模型产出passed（verification-37ce5487）与收尾failed（verification-90ed0e4b）。未把正确成果或Team完成升级为Task/Story验收，未强制清除holder。

| Hypothesis | Evidence and check | Decision |
|---|---|---|
| 模型/产出失败 | 真实模型工具迭代、nonce/44/字面排序/package原bytes SHA及绑定全部独立核对正确，Task真实提交 | rejected：不是此次收尾异常来源，不据此评价广泛模型质量 |
| subagents.listDescendants不接受省略signal | 当前SDK index.ts:427及list-children.ts:37/70/164显式允许undefined并可选检查 | rejected |
| 被动Session Controller必填signal被漏传 | runtime.js:309/316显式undefined→coldSnapshot:432→SDK dsh-api-session-controller index.ts:578→state/controller.ts:135直接signal.throwIfAborted；当前夹具host-fixtures.js:142未建模该必填参数 | confirmed：Keystone调用错误/夹具漏检，非profile或模型配置 |

最小反馈环：在隔离测试进程的现有真实Service/SQLite/FS夹具中，只让外部state seam执行SDK同一必填检查，原代码期望completed的测试exit1，重现unknown/throwIfAborted且holder retained，见[原始复现](../reviews/materials/live-e2e-20261119-required-signal-repro.json)。仅隔离进程的候选wrapper补默认新AbortSignal后exit0，双被动快照、保存输出、零holder均通过，见[候选验证](../reviews/materials/live-e2e-20261119-signal-candidate.json)。该候选未应用产品文件或当前Host，不能称实装修复。

候选具体修改：`coldSnapshot(attempt, signal = new AbortController().signal, holderSettled = false)`，并让现有state夹具校验必填signal；保留调用方提供的取消信号、不借已abort的执行controller作收尾信号，保留双快照/队列/身份/cursor/epoch守卫。随后task-29已完成最小生产签名一行与现有两测试文件补齐，具名2/2、相关92/92，root全量390/390、静态18模块/生成物/28成员/whitespace均exit0，source before/after一致（unit-r05.json）。独立深审/简化安排本次完整delta，不重开旧未变范围。安装与真实成功/取消复验尚未进行，当前真实holder仍unknown，不借候选脚本访问/修改。

自审：cwd不变、仅切到已声明test/managed-model-e2e；产品src/test/client/package/profile/model不改。查SDK时曾把service名误作包名读取不存在路径，已按官方packages目录改为dsh-api-session-controller，仅只读。红测未设置expectedCleanupFailure导致预期拒绝close后未自动清临时目录；lead按创建时间/真实绝对路径确认只清理本轮Od7nvT，旧10:49/10:51临时目录保留。全/tmp glob遇系统私有目录OS拒绝后仅列已知fixture前缀，不申请绕过。来源见[清理记录](../reviews/materials/live-e2e-20261119-fixture-cleanup.json)。专用输入/成果/原输出归lead保留作复验证据；oracle缓存同属lead，非无主临时物。

## Open Decisions

- 原工程设计检查点必须由真实用户命令确认；本轮条件授权不冒充commandId。
- 本轮验证已发现阻塞，不触发三Story实施。Root曾初判最小源码修复待授权；复核本会话前轮原生接入与相关小修授权、仓库bounded autonomy后，确认同一生命周期必填参数遗漏在已有范围内，不重复询问。task-29由agent-5只改runtime与两个现有已授权测试文件，后续独立深审/简化与实际复验；不改接口/模型/profile方向。若恢复旧真实holder确需宿主重启，必须先给出可审阅构建与具体原因，再由真实用户操作。
