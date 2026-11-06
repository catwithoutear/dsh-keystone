---
artifact: research
status: reviewed
tags: [research, ui, runtime]
description: "当前源码、固定 Notes 提交、live Inspect 与 Docker 可行性依据"
---
# Research

## Sources

- 当前 0.1.1：index.js 无 Config；service.js:19-33 固定工程 `.keystone/keystone.sqlite`，runtime.js:24-51 固定输出；client.js 的 CAS/幂等/保留主会话机制已实现。
- Notes 固定提交 [9fac17c8eb36ab46b1cd7647ccc18dc8b65c3ca6](https://github.com/0x7A7A6572/dsh-forge-studio/tree/9fac17c8eb36ab46b1cd7647ccc18dc8b65c3ca6/packages/plugin-notes)，包0.6.0/MIT。授权缓存 `.cache/reference-notes`，未执行其脚本，仅参考交互模式。
- 具体 Notes 来源：TaskLanes.tsx、TaskLaneCard.tsx、BoardMain.tsx、useBoardMain.ts；client/index.ts:209-215 注册 settings.section，NotesBoard.tsx 已移除板内设置。当前源码优先于宣传旧图。
- Root live Inspect：settings.section available=true，list，id/order/label，owner close；plugins.bundle.config available=true；Host settings.configure 和 Config 投影/更新方法已查精确契约。
- Client Service catalog 不含 configForms，精确查询 provider-error。当前公开分发 `@deepseek-ai/dsh-client-ui-settings/lib/client.js`:1252-1301 确认提供 configForms、get(entryId)、describe()；Form Controller 的实际读写面需继续定向读取。公开 d.ts 在 Desktop 分发中缺失，不补造。
- Host include:keystone Config status=absent。公开 Schemastery 是宿主 schema 库；现有 fonttune 使用 Host entry createRequire 解析同一实例，避免链接环境第二份库。
- Docker 可行性由 docker-scout 实测：镜像 dsh-prompt-assist-verify:0.2.2-alpha.2，sha256:16bbe7fe036cff0b5b111722037e85dbbf12e794b0ea06ecd7405be0d3799d81；Node24.22.2、DSH alpha.2、正式 Web 分发、Playwright/Chromium 已存在。隔离 Chromium launch/close exit0。探针结束，无残留服务。

## Findings

Notes 可借鉴摘要卡、列头计数、范围筛选及详情层次；其跨列改状态和按超时推断中断不适合 Keystone。UI 应保留 unknown/cancelling 责任、手动 submitted 时执行优先、输入失效与验收分离。

同一 network=none 容器运行正式 dsh web 与 Chromium，无需外网、宿主端口或用户凭据。只挂 owned 测试包/脚本/输出，使用新 HOME/profile/workspace。宿主 GUI 34645 不变。避免宿主旧 dsh shim 及 Tor 的9222端口。详细研究缓存 `.cache/docker-research/task-13-feasibility.md` 归本变更使用。

## Open Questions

ConfigForms 页保存和完整真实 Web 启动尚未运行，不能从资源存在判为通过。当前独立子会话 Client Inspect 超时，Root 查询可用；不将超时记为 inactive。无原生 provider/model 参数更改。
