---
artifact: implementation-design-detail
status: reviewed
tags: [design, implementation]
description: "模块所有权、依赖方向与源码布局"
---
# Code Topology

## Subsystem Topology

```mermaid
flowchart LR
 U[用户工作台] --> S[工程 Service]
 A[Agent tools] --> S
 S --> E[确定性工程内核]
 E --> D[(SQLite)]
 S --> R[原生执行适配]
 R --> H[DSH Subagent / Session query]
 S --> G[只读 Git 核对]
```

## Module Topology

```mermaid
flowchart TD
 I[index.js] --> S[src/service.js]
 S --> T[src/tools.js]
 S --> E[src/engine.js]
 E --> C[src/contracts.js]
 E --> P[src/templates.js]
 E --> D[src/store.js]
 E --> X[src/errors.js]
 S --> R[src/runtime.js]
 S --> G[src/git.js]
 R --> G
 UI[client.js] -. commands RPC .-> S
```

## Dependency Rules

| Rule | Allowed | Forbidden | Rationale |
|---|---|---|---|
| 内核 | contracts/templates/store/errors、Node 标准库 | DSH、React、Git、外部 await | 单事务与本地可测 |
| store | node:sqlite/fs/crypto | 业务完成规则 | 不复制权威 |
| Service/runtime | 内核与已核对 ctx 服务 | 上游私有路径、反射调用未知 API | 稳定接入 |
| UI | React baseline、ctx.remote/slots/layout/locale、标准 hooks | 私有 UI 包、根替换、DOM 侦测其他插件、iframe | 宿主一致性 |
| tests | 真实 SQLite/Git、可控 runtime 替身 | 用 mock renderer 冒充实际 GUI | 验证保真 |

## Source Anchors

| Boundary | Source anchor | Notes |
|---|---|---|
| 核心工程 | src/engine.js:KeystoneEngine | 业务与内存聚合变更 |
| 持久化 | src/store.js:SqliteStore | 事务/CAS/幂等/审计 |
| schema | src/contracts.js:getContract、PUBLIC_ACTIONS | 唯一入参所有者 |
| 执行 | src/runtime.js:KeystoneRuntime | handle与Attempt关系 |
| 目录/提交 | src/git.js | execFile固定只读命令 |
| Host | src/service.js:KeystoneService、index.js:apply | 工程路由、actor、cleanup |
| UI | client.js:factory/apply/Workbench | 同 Service 事实，不复制业务规则 |

写所有权：core 工程师只写 src/{engine,store,templates,contracts,errors}.js 与 test/{core,store,contracts}.test.js；UI 工程师只写 client.js、locale、icon.svg；Lead 写 Host/运行/Git/工具/打包/其他测试/文档。.changes 由 Lead 单写。
