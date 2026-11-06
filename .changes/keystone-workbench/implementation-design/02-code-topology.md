---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Host 路径、SQLite 与 Client 展示模块依赖"
---
# Code Topology

## Subsystem Topology

Client card/board/settings → 官方 commands/ConfigForms → Host KeystoneService/Settings → SQLite 与受限文件系统；NativeRuntime → 官方 subagents/sessionQuery，执行根/Git 验证独立于 HOME 文件位置。

## Module Topology

| Module | Concrete source | Responsibility |
|---|---|---|
| 配置/默认路径 | src/config.js（新增）、index.js | Host schema/公开 Schema peer、默认 HOME 与显示偏好 |
| 存储定位/导入 | src/storage.js（新增） | 安全路径、readonly legacy snapshot、复制内部输出、调用事务导入 |
| 事务权威 | src/store.js | schema2 工程目录/导入表、原 CAS/回执、原子新增目录关联与导入 |
| 领域转交 | src/engine.js:execute | 仅把可信 HostFacts.projectBinding 转交 Store，不新增业务状态 |
| 应用路由 | src/service.js:entryFor/open/handleAdmitted/close | 单 Store、多执行根轻量 entry、全局总览、工程 metadata、storage 操作 |
| 原生输出 | src/runtime.js:outputRecord | 使用 dataPath，保持哈希/不可变文件/责任语义 |
| Agent 面 | src/tools.js | 同一 storage 检查/导入入口，更新 HOME 上下文说明 |
| 展示 | client.js、locale/*.json | 卡片泳道、详情、配置页、旧数据导入；保持 RPC/CAS 基础 |
| 验证 | test/*、scripts/check.mjs、scripts/docker-*（需要时新增） | 真实 SQLite 路径、lane 派生、静态、真实容器截图 |

## Dependency Rules

| Rule | Allowed | Forbidden | Rationale |
|---|---|---|---|
| Core → Host | 可信 facts 参数 | Core 读 env/文件系统/SDK | 核心可同步测试 |
| Host storage → Store | 同步事务方法 | await 位于事务内 | 原子与锁边界 |
| Client → 其他插件 | 声明 inject 后用公开 service | require 私有 UI 包/DOM 注入 | 单 React 与宿主一致 |
| UI → 业务状态 | 真实命令/表单 | 拖拽直接验收或自动重置 unknown | 保留权限/责任 |

## Source Anchors

以表中 symbol/path 为稳定锚。scope：Lead owns Host/Core/tests；UI作者仅 client/locale/client-data；Docker作者仅测试脚本/自有缓存/证据。共用目录，不并发改同文件。
