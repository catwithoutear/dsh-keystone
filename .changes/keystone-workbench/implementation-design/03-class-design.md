---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "存储、服务和配置的数据接口与所有权"
---
# Class and Interface Design

## Class Diagram

N/A：无新增类继承层级。依赖与所有权见下表。

## Responsibility Table

| Class/interface | Source | Owns | Does not own | Lifetime / test seam |
|---|---|---|---|---|
| ProjectStorage | src/storage.js | HOME 路径、project 文件目录、legacy snapshot/copy | 领域状态/验收/原生句柄 | service 生命周期；真实临时目录与 SQLite |
| SqliteStore | src/store.js | 一个 SQLite 连接、事务、project location/import 行 | 文件复制/权限来源 | service 唯一 owner；现有 Store tests |
| KeystoneService | src/service.js | entry/child 路由、操作接纳/排空、公共 storage 操作 | 第二份业务数据库 | ctx.effect 卸载；host fixtures |
| ConfigForms / Config | 公开 SDK + index.js | 用户配置的 CAS 保存/读取 | 工程迁移 | Host owns form；真实 Docker 验证 |
| TaskCard / TasksView | client.js | 派生展示/展开详情 | 新业务状态 | React 卸载；真实 helper + 截图 |

## Interface Drafts

- ProjectInfo: `{id, workspaceRoot, dataPath, databasePath, mode:'home'}`；由 Host 返回，不接受 model JSON 提供。entry 只保存执行根/共享Store/Storage引用，不保存单一dataPath；`outputRecord(entry, requirementId, attempt, result)` 查ID绑定，正常与cold/late结果都显式传requirementId。
- OverviewProject: `{id,title,goal,status,version,revision,leaderSessionId,updatedAt,project,counts}`；counts为 stories/tasks/acceptedTasks/submittedTasks/activeAttempts/uncertainAttempts/waitingConfirmations/reassessmentTasks。口径见design：active仅dispatching/running，uncertain仅unknown/cancelling；排除cancelled，accepted排除失效，submitted排除held/失效。Client 的总览进度读counts，不要求有完整tasks数组；Core store.list 领域扫描不改。
- StorageInfo: `{mode:'home', root, databasePath, projectsRoot}`；所有业务 envelope 顶层 `storage`；有选中工程时顶层 `project`，overview 的各 requirement 附 `.project`。
- Host storage payload: `{type:'storage', action:'inspect'}` 或 `{type:'storage', action:'import', expectedFingerprint}`。仅实际 Root，来源从可信会话 CWD 取得，不接受 sourcePath/requestId。inspect envelope：`{ok:true,storage,result:{legacy:{available,sourceDatabase,fingerprint,count,activeAttempts,conflicts,alreadyImported}}}`；计数全量，ID诊断样本最多20，源不存在 fingerprint=null/count=0。import：`{ok:true,storage,result:{imported,projectIds,replayed}}`；imported 是原快照工程数，replayed 表示以前已提交。已提交但仅清理失败可附 result.warning；错误仍标准 `{ok:false,error:{code,message,details}}`。
- Config value: `storageRoot` 为 Host 计算的只读常量；`appearance:{defaultView:'board'|'list',density:'comfortable'|'compact'}` 为 volatile 对象，默认 board/comfortable。公开 `ctx.configForms.get('keystone')`，snapshot 的 status/value/writable；`set('appearance',value)` 返回 Promise<boolean>，false/reject 均失败。

## Rejected Alternatives

通用 Repository/迁移框架、第二套配置 JSON 和新 Project 状态机均无需求收益，使用现有 Store/Host Settings 即可。
