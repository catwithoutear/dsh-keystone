---
artifact: implementation-design-detail
status: reviewed
tags: [design, implementation]
description: "首版实现目标、范围和已选机制"
---
# Problem, Goals, and Boundaries

## Goal

实现 [需求映射](../requirements.md) 的全部首版目标及可靠性保障，产物是可安装 bundle、可测工程内核、原生执行适配和 Notes 风格工作台。当前源尚为空，实现文件名是规划锚点，不冒充已存在代码。

## Non-goals

不改宿主/Notes/上游，不发布/推送/生产合并，不自动创建删除 worktree，不复制 LLM/Teams，不做全宿主权限沙箱。文档型 Story 不强制 Git。

## Boundary Conditions

单工程 SQLite 聚合；同进程 Service 单写入口并使用数据库 CAS。主会话按有效目录打开；受管 child 始终回原工程。当前 DSH 0.2.2-alpha.2，本地 spawn 后端，继承当前模型。无新增运行依赖。

## Source Artifacts

| Source | Anchor | Decision or fact | Used by |
|---|---|---|---|
| ../requirements.md | 验收映射 | AC-01..25 | 全部模块/测试 |
| ../design.md | 事务、状态、权限、路由 | 已评审方案 | 内核/适配/UI |
| ../research.md | Inspect 契约 | 正式接入点与最小实现比较 | Host/Client |
| ../reviews/solution-design-r01.md | B1/B2/B3、N1..N3 | 阻塞已关闭，细节须落实 | pack/任务集 |

## Rejected Alternatives

| Alternative | Why rejected | Tradeoff kept |
|---|---|---|
| 仅 Notes/config | 没有 Story/版本验收语义 | 自定义内核只保留业务规则 |
| JSON 文件/宿主 KV | 无同一多写事务承诺 | 使用 node:sqlite 聚合而非 ORM |
| 自建 worker/model runtime | 原生 Subagent 已提供机制 | 只写受管业务适配 |
| 额外 Web 服务/iframe | 宿主主题/权限/生命周期不同 | 使用 React Slots |
