---
artifact: implementation-design-detail
status: reviewed
tags: [design, implementation]
description: "核心接口、数据回执和对象生命周期"
---
# Class and Interface Design

## Class Diagram

```mermaid
classDiagram
 KeystoneService *-- KeystoneRuntime
 KeystoneService *-- KeystoneEngine
 KeystoneEngine *-- SqliteStore
 KeystoneEngine ..> Contracts
 Workbench ..> KeystoneService : commands
```

## Responsibility Table

| Class or interface | Source anchor | Single responsibility | Ownership / lifecycle | Error / seam |
|---|---|---|---|---|
| SqliteStore | src/store.js | 持久事务与回执 | 每 canonical projectRoot 一个，service 关闭 | sqlite临时库/关闭重开 |
| KeystoneEngine | src/engine.js | 业务守卫/投影/变更 | 随 store，方法同步 | KeystoneError/完整单元场景 |
| KeystoneService | src/service.js | 权限来源/项目路由/公共操作 | plugin effect owns entry cache/child bindings | 统一JSON错误/入口测试 |
| KeystoneRuntime | src/runtime.js | 预约与实际执行对账 | owns exact handles, abort controllers, terminal promises | 注入 ctx替身和真实最小执行 |
| Workbench | client.js | 表单/真实状态/决定 | component effects取消请求；slot释放 | static + live Slots；视觉另记 |

## Interface Drafts

内核 exports `KeystoneEngine`；store exports `SqliteStore`；errors exports `KeystoneError`；contracts exports `PUBLIC_ACTIONS`、`USER_ACTIONS`、`INTERNAL_ACTIONS`、`getContract(action)`（data JSON schema及说明）。不需要 TypeScript/ORM/build dependency。

- `engine.query({view,requirementId?,storyId?,taskId?,action?,offset?,limit?})`。
- `engine.execute({action,requirementId?,expectedRevision?,requestId,data}, actor)`。
- 成功统一 `{ok:true,result,requirementId?,revision?}`；execute 的 `result={requirement,entity?,entityType?}`，新建/修改主对象放 entity；query requirement 的 `result={requirement}`；overview 的 `result={requirements,total,hasMore,nextOffset,templates}`；history同分页；context的 `result={context}` 是可序列化上下文对象，含自身完整边界、全局简表、接壤职责和输入版本；contract返回具体 schema。
- Service 补 `projectRoot`（工程真实根）、`capabilities`，错误统一 `{ok:false,error:{code,message,details}}`。UI/tool不得假定 success 文本。
- actor 只由入口构造 `{kind:'user'|'agent'|'runtime',sessionId,commandId?}`；runtime不开放为参数。普通 mutate 仅 PUBLIC_ACTIONS，用户决定仅 USER_ACTIONS。

运行内部动作仅接受 kind=runtime，仍经同一个事务与审计：

| Action | data | 结果 |
|---|---|---|
| _bind_workspace | storyId, workspace（可信path/commonDir/repository/branch/head/verifiedAt） | workspace entity |
| _reserve_attempt | taskId,childSessionId,parentSessionId,projectRoot,provider,cwd,baseline | attempt entity，含inputVersion/inputContext；预约与写责任原子化 |
| _attempt_status | attemptId,status:running/cancelling/unknown,reason?,actualCwd? | 不释放cancelling/unknown责任 |
| _settle_attempt | attemptId,stopReason,output,outputUri?,diagnostic? | completed只置当前Task submitted；迟到结果不覆盖新尝试 |
| _queue_integration | storyId,sourceCommit,targetBranch,targetCommit,targetTree,verifiedAt | version化队列，检验对象版本固定 |
| _record_integration | integrationId,targetCommit,targetTree,verificationIds[],verifiedAt | 目标匹配、祖先关系已在Service核对，验证绑定该队列版本 |
| _stale_integration | integrationId,reason | 保留原证据，不放行交付 |

Runtime 的 internal helper 每次同步取当前 revision 再写，不跨await持事务；expectedRevision不进入业务意图hash，重入可返回原回执。requestId使用attempt+具体语义事件（launch-running、cancel意图、reconcile观察、terminal-settle），不能让running/cancelling/unknown误共用一个key；同一terminal事件重入重放，不重做。reserve仍验证 caller是当前leader；settle只接受受信handle或冷核对的attempt绑定。PUBLIC_ACTIONS/USER_ACTIONS/INTERNAL_ACTIONS为冻结字符串数组；getContract返回{action,description,schema,example?}，schema为data精确JSON Schema。runtime actor.sessionId是原parent，reserve需是当前leader；child工具使用真实child id。若实现发现需要增删内部动作，先协调Lead更新此接口，不私改其他成员文件。

## Rejected Alternatives

逐实体Service/仓储和抽象Factory没有真实替代需求，会增加导航与双写风险；只保留事务、运行/事实和UI边界。不开任意 set_status 通道。
