---
artifact: research
status: draft
tags: [research]
description: "Source-backed change research."
---
# Research

## Sources

2026-11-19 Host Inspect 的 Service.workflowEngine：start({script,meta,args,parent,signal,subagentProvider,maxTotalAgents}) 返回 holder-owned run id/result/cancel/dispose，result 不 reject。Service.agentTeams：isEnabled/createTask/getTask/listTasks/updateTask，后者要求 CAS revision；mode 和任务的持久化不明不代表未执行。Event workflow/agent-start 为 emit，只给 runInfo 和 seq/childId，属于已发布通知，不是启动授权钩子。

安装源码：app.asar/dsh/node_modules/@deepseek-ai/dsh-workflow/{README.md,src/runtime-types.ts,src/types.ts}；dsh-workflow-ptc/src/host.ts:215-241 调用公开 subagents.startActivation，cwd 来自 parent；runtime.ts:33 只允许 label/phase/schema/provider/model；dsh-agent-team/README.md 的持久/CAS与成员职责；dsh-subagent/src/index.ts 公共 startActivation。不存在按文件名推测的 workflow/runtime-types.d.ts；第一次读取该猜测路径失败后改读公开 src/runtime-types.ts。

仓库 HEAD b49c9ab6a5c7ef884d2e3497da6ab10430082997：src/runtime.js:115-209 预约后直接 spawn；engine.js:_reserve_attempt 原先要求实际 child ID；service.js:restoreBindings 复建 child 映射；runtime.settle/cancel/coldSnapshot 负责真实结束与未知。contracts.js 控制 runtime-only 字段。现代码启动参数只有 request 嵌套，需兼容当前顶层公开参数。

## Findings

不能把 workflow 当可传入预约 ID/cwd 的 spawn；它由宿主创建成员后公布 ID。需要先冻结任务责任、再在本 run 的公开发布事件中建立实际身份，或对不适用目录保留 spawn。禁止改父 cwd、私有 provider 装饰或自建脚本 VM。

Team task 不创建 Agent，也不自动验收。实际接入要使用可用且已选的 Team 模式；任务 ID、成员 Session ID 和 Keystone attempt ID 各有所有者，CAS/flush 失败必须保留诊断，未知创建不能盲重试。

Minimal implementation：先复用现有 Runtime/Engine/Store 及公开 Workflow/Team 服务。新增一小层宿主适配与 runtime-only 关联动作有必要；不新增调度状态表、通用脚本 API 或配置开关。

## Independent Implementation Findings

首轮实现全量356通过、静态/生成物通过，仍由独立代码审阅实际复现D1/P1（Team等待后父cwd漂移，先在错误目录启动再拒绝）与D2/P2（cold已确认终态而Team仍执行中、无协调诊断）。两者原始报告与完整源码回执保存，不覆写为从未发生。

D1补证：公开subagents.registerProvider同步返回disposer；SubagentProvider.prepareContinuable读取的cwd为manager先捕获的绝对const，之后才materialize/create；原manager的continuable后续hydrate/resume不再次依赖provider注册。代码路径为安装dsh-subagent/src/manager.ts:356-362/382-402及1216-1265/852-867；typed公开types.ts:206-233/321-364、index.ts:267-284/522-540。这是首次创建前公开数据guard，和原方案拒绝的私有provider/第二驱动不同。原发现者有界支持该修正，实际代码待复核。

D2不扩持久Team快照：首次确定终态事务保留原错误并附精确pending责任，live只有明确CAS/同目标成功清除该行；cold/崩溃窗口持续可见并由当前leader协调用户回原parent处理。旧历史terminal不回填、不自动改旧Team。原发现者认可此有限合同，实际测试/代码待复核。

主代理另以真实SQLite稳定复现历史幂等回执覆盖live record后续child的错误，并将link后record刷新改为读取当前工程事实；首轮356包含该回归。简化O-01只去除被真实child快照替换的返回output/structured组装，不能删除null/停止分类和清理证明。

## Open Questions

无真实模型/安装验证前，只能声称公开 API 对接与夹具行为通过。未绑定 child 的 Workflow 在失去句柄后无法从公开服务查询恢复，设计保持 unknown；已知这是保守责任保留而非自动恢复成功。
