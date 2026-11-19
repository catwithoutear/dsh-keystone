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

## Caller Workflow Scope Diagnosis (2026-11-19, task-19)

Timeline：`tree-9987b71b43c423dd / workflow-profile-scope,usage-feedback`。修复基线为 `58fe351c641cfe035ea3565b2aabb6f4af232047`，分支 `fix/caller-workflow-context`。主代理报告当前实装查询 `workflow=false / team=true`，同时当前 Agent 可调用 Workflow；这是本次诊断输入，不把本地夹具当安装后的验证。

可证伪假设与源码核对：

| 假设 | 核对与结果 | 处置 |
|---|---|---|
| 只查 Keystone Host context 会漏掉调用者保留 preset 的 Workflow | 当前 `DelegationCoordinator.service` 只读 Host；SDK Agent 公开 `ctx`，preset registry 公开 `composedPreset` / `serviceFor`。具名回归在实际 Service/SQLite 查询得到 `{workflow:false,team:true}`，而调用者保留的 composition 具备 engine。红测试 exit 1。 | 已证实；按实际调用者查找。 |
| 只替换成 `parent.ctx.get('workflowEngine')` 就足够 | 安装的 preset-registry README:58 明确普通 Agent.ctx 查找仍可能选择 Host realm；registry/src/index.ts:332-341 从精确保留的 generation 取服务，mount.ts:98-111 仅返回该 composition 拥有的实现。 | 否定；有绑定时 `serviceFor` 的 undefined 是权威缺失，不读默认 preset、Session 声明或 Host 替代。未绑定才用 caller.ctx。 |
| Workflow service.ctx 是可用的公开事件入口 | Cordis src/service.ts:45 将 ctx 声明为 protected；Workflow 没有公开重声明。 | 否定；不读取该字段。 |
| 所有服务都强制用 preset serviceFor | 该方法只找 preset-owned 服务；Team 的公开 API 依据 exact caller 的树根及 mode（Team src/index.ts:94-96）。共享 Host Team 可由 caller.ctx 正常提供。 | 否定；Team 只读 caller.ctx 并 isEnabled(parent)，caller context 明确缺失时不额外回退 Host。仅旧无 ctx Agent 保留 Host 兼容。 |
| Host fiber 的公开 global 观察能匹配隔离 Workflow 通知，且不改变准入 | Cordis EventOptions.global（src/events.ts:110-116、168-171）是公开观察选项；Workflow 通知只是已有成员的观察。listener 严格匹配返回 run.id，启动前消息仍按既有队列等待 run 句柄。 | 采用此最小公开路径；listener/disposer 与 run 均由本次 Runtime holder 持有，需具名隔离发布、噪声与取消/卸载回归。 |

源锚点均来自当前安装 SDK，并用 Host Inspect 复核 `agentPresets.serviceFor/composedPreset`、Workflow start 及 `workflow/agent-start` emit 合同：`dsh-agent/src/types.ts:16` 为最小身份，`src/runtime-types.ts:190-203` 才是公开 Agent.ctx 扩展；`dsh-agent/README.md:74`；`dsh-agent-preset-registry/{README.md:58,src/index.ts:332-341,src/mount.ts:98-111}`；`dsh-workflow/src/index.ts:181-182`；`dsh-workflow-ptc/src/index.ts:157-176` 捕获 run 服务句柄；`dsh-tool-workflow/src/index.ts:117-128,439-478` 在同组成内持有通知与 run，并在 dispose 前保留监听。

最小修复范围限于 delegation 的调用者服务查找和公开观察选项、现有 host fixture/委派测试、本研究记录。普通 spawn、SQLite 状态机、停止证明、模型/权限/preset 选择、profile 和追踪三 Story 均不改变。生产改动前已执行：`node --test --test-reporter=spec --test-name-pattern='caller scope: retained preset Workflow' test/delegation.test.js`，1 test / 0 pass / 1 fail，exit 1；差异精确为 Workflow false，Team true。后续通过证据单独追加，不覆盖该红测试。

### Caller-scope Fix Evidence

修复后具名 scope 回归首先通过 7/7（`node --test --test-reporter=spec --test-name-pattern='caller scope:' test/delegation.test.js`，exit 0；随后补充了双调用者同时运行场景）。最终运行 `git diff --check && node --check src/delegation.js && node --check test/host-fixtures.js && node --test --test-reporter=spec test/delegation.test.js test/delegation-replay.test.js test/runtime.test.js test/service.test.js`：90/90 passed、0 failed/cancelled，exit 0，20.2 秒。相对于原红测试，保留 preset 的 capability 变为 `{workflow:true,team:true}`，真实固定脚本在该 engine 上启动一个替身 child，并把 run/child/Team 关联及 submitted 结果写入实际 SQLite。

八项新增具名测试覆盖：保留 binding 的服务查询；隔离事件默认 Host listener 不收、公开 global observation 收到；其他 run 噪声被忽略；未绑定 caller 的直接服务与独立 Team board；绑定 composition 的权威缺失；明确缺失不借 Host；缺 serviceFor 的已知绑定 fail-closed 与无 preset API/无 Agent.ctx 的兼容；两个不同 retained compositions 同时运行、随后更换绑定仍分别完成原 Team；caller scope 处置后迟发布/取消，以及 Runtime close 对原 run 的处置。每次结束同时检查监听与 alias 退订。

生命周期归属：Workflow engine 在本次 start 内同步解析并调用，随后只使用已返回 run 的 result/cancel/dispose；原 Team service/parent 固定在现有 record.team，后续不重查新 composition；观察监听归 Host Runtime fiber，精确 disposer 在既有 holder finally 中释放。没有读取 protected service.ctx、反射 store、私有 mount、默认 preset 或 Session 声明来替代当前 binding。

验证分层：上述仓库命令为 verified (exact)；它们真实覆盖 Service/Engine/SQLite/文件系统/目录责任，Workflow/Team/subagent 与 realm 过滤仍是受控替身，因此对实际 desktop/preset Loader/模型执行只提供 approximate 的早期信号。当前修复尚未提交或安装，真实实装回归、独立复核与 CI 由主代理继续执行；本分片没有操作 profile、产品工程阶段或追踪三 Story。

## Open Questions

无真实模型/安装验证前，只能声称公开 API 对接与夹具行为通过。未绑定 child 的 Workflow 在失去句柄后无法从公开服务查询恢复，设计保持 unknown；已知这是保守责任保留而非自动恢复成功。
