# keystone-v0.9-swarm-visual

## 概述

面向 `dsh-keystone` v0.9.0 的四级优先级演进（融合团队编排 Harness 启发与阶段直观图解导读台）：

1. **P0 · 阶段直观图解导读台（`Stage Visual Brief`）**：在 `register_artifact` / `report_stage` / `conclude_stage` 支持受契约校验的结构化 `visualBrief`（一句话心智模型 `headline`、分层拓扑/因果/流转图 `nodes+edges`、因果权衡三元组 `causalLinks`、带真实实体锚点的逻辑主干 `spine`），缺省时由 `src/visual-brief.js` 基于已登记事实零幻觉自动合成，并在客户端以零第三方依赖、纯宿主 CSS 变量的原生 SVG 分层布局引擎置顶渲染于人工确认点、阶段汇报与成果详情。
2. **P1 · 文件级路径所有权与同仓分片并发（`ownedPaths` / `forbiddenPaths`）**：新增 `src/scopes.js` 受控相对路径与通配乘积自动机重叠判定；允许同一 Story worktree 下显式声明不相交 `ownedPaths` 的写任务安全并发派发，结算时自动捕获 `gitSnapshot.scopeViolations` 并在 Conductor 零 Token 自动打回越界改动，同时同步映射原生 `agentTeams` 的 `writeScopes`。
3. **P2 · 异构模型席位路由、原生 `outputSchema` 与反证式 Diff Reviewer**：支持为 `worker` 与 `reviewer` 配置异构 `agentPreset` / `model` / `thinkingLevel`（按宿主 `spawn.capabilities` 优雅降级）；在 `runReadOnlyPrompt` 透传结构化 `outputSchema`（保留 `parseReviewerJson` 兜底）；升级专家与独立评审提示词，强制 `path:line` 行号依据、`not measured` 未测声明与截断/无 Diff 时的工作区原文回读核验。
4. **P3 · 前置多轨只读摸底（`scaffold_audit`）与多模态评审证据透传**：新增 `scaffold_audit` 动作一键在阶段内编排多轨并行只读摸底任务；保留子会话非文本多模态输出块摘要（`outputMeta.mediaBlocks`）并在能力允许时透传视觉产物块至独立评审。
