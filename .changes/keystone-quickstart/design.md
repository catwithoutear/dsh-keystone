---
artifact: design
status: draft
tags: [design, ux]
description: "Quickstart 交互、草案模型、页面文案与原子创建设计"
---
# Design

## Detailed Design Index

| Area | Document |
|---|---|
| Reference pattern | this file, section 0 |
| Interaction and copy | this file, sections 1–5 |
| Draft model and atomic create | this file, sections 2–3 |
| Defaults, failures, accessibility | this file, sections 4, 6–8 |
| Open decisions | this file, section 9 |

## Design Goals

1. 用户只提供业务意图，不先学习 Keystone 术语。
2. AI 的分析结果必须可读、可改、可质疑，而不是黑盒表单。
3. 确认前不写事实；启动失败不留半成品。
4. 用户仍能精确控制确认策略、交付目标和 Story 选择。
5. 插件不内嵌模型；分析由 Host Agent 完成。

## 0. Reference: Notes Plugin Pattern

已检查 desktop profile 安装的 `@zzerx/dsh-plugin-notes@0.6.0`。它的“便签变任务”不是 AI 自动理解，而是：

- 便签正文是自由 Markdown；任务属性（工作区、模型、预设、泳道、日程）在侧边附表单独设置；
- 工作区必须显式选择，从最近会话目录取候选，没有默认值/兜底；没选工作区不能保存为任务；
- 点“执行”时，宿主用 `sessionController.createSession({ cwd/workspaceId })` 新开一个会话，再用 `sessionController.prompt({ sessionId, mode:'queue' })` 投递一段只含任务标题/id 的短提示；执行结果回到便签卡片；
- 执行期间给该任务发 lease，agent 工具只在这个租约内可改任务；用户手动接管会撤销租约。

对 Keystone 的启发不是“照搬一个任务模型”，而是：

1. **页面可以是 launcher，不必内嵌模型**：页面把原始需求交给一个新会话，由 Agent 分析。
2. **工作区要显式确认**；不要用当前目录静默兜底。
3. **分析会话与工程会话要分清**：谁创建工程，谁就是 leader。
4. **执行/创建要有边界**：不能只靠 prompt 约束，关键写入仍由插件校验。

## 1. Interaction Model

### 1.1 Primary: conversation-first

用户在主会话中直接说：

> 用 Keystone 启动一个工程：给 dbackup2 增加 VMware 增量备份失败后的自动重试，先做调研和方案。

Agent：

1. 读取当前工作区、相关文档/代码和已有 Keystone 上下文；
2. 只问真正阻塞的问题；其他写成“假设”；
3. 在对话中给出**工程草案摘要**；
4. 用户确认或指出修改；
5. Agent 调用 `create_requirement`，带选中的 `initialStories`；
6. 工程创建后打开概览。

这条路径不要求用户打开表单，也不要求用户记 JSON。

### 1.2 Secondary: quick-start page as launcher

新建工程页第一屏：

```text
从需求开始

这次要解决什么？

[ 大文本输入区                                     ]
[ 例如：给 dbackup2 增加 VMware 增量备份失败后的   ]
[ 自动重试，先做调研和方案。                        ]

工作区：[当前会话目录] [选择最近工作区]   （必选）
[分析需求]  [手动填写]  [高级设置]
```

推荐实现（仿便签的会话启动，不内嵌模型）：

1. 页面把原始需求、工作区、用户确认策略建议一起交给 Host；
2. Host 用 `sessionController.createSession({ workspaceId 或 cwd })` 新建一个 **quickstart 草稿会话**；
3. Host 用 `sessionController.prompt({ sessionId, mode:'queue' })` 投递“分析并给出草案，等待确认，不要先创建”的提示；
4. 用户切到该会话查看草案；确认后 Agent 调用 `create_requirement`。
5. **创建工程前不存在 leader**；工程创建时，当前 quickstart 会话自然成为首任 leader。其他会话在创建后只读；如果用户希望原会话负责，再使用 `transfer_leader` 迁移（目标必须同工作区、真实主会话）。

这样解决 UI→Agent 接缝，页面保持轻量；代价是首任 leader 是新建的 quickstart 会话，而不是用户原来所在的会话。

备选：

- 若 Host 提供向**当前会话**队列 prompt 的安全接缝，可改为当前会话分析，不切换 leader；但这会插入当前对话，第一版不作为默认。
- 若 `sessionController` 不可用，页面只提供“复制提示到对话”和手动填写，不伪造分析按钮。

不做一个“看起来会分析、实际只是规则填充”的假入口。

### 1.3 Draft review

在 quickstart 草稿会话中，草案由 Agent 消息展示；下面的页面草案视图用于当前会话接缝或手动入口的确认。

分析后展示“工程草案”，不是长表单：

```text
工程草案
这些是 AI 根据你的描述整理的，请确认后再创建。

标题   [可编辑]
目标   [可编辑]
范围   [可编辑]
不做什么 [可编辑]

验收条件（建议） [编辑]
质量检查（建议） [编辑]

建议交付项
[✓] Story A · 标题 / 目标 / 验收摘要
[✓] Story B · 依赖 Story A
[ ] ...

AI 的假设
- 当前需求没有说明目标平台，暂按 VMware
- 没有说明交付格式，暂按文档交付

需要你确认
- 确认策略：指定阶段 [设计] [交付]（可改）
- 交付目标：文档 / 分支 / PR / 发布（必选）

[启动工程]  [修改需求重新分析]  [取消]
```

“启动工程”只创建 requirement + 勾选的 Story；不创建 Task。

## 2. Draft Model

草案是客户端/对话中的临时结构，不写数据库：

```json
{
  "title": "…",
  "goal": "…",
  "scope": "…",
  "nonGoals": ["…"],
  "acceptance": ["…"],
  "qualityChecks": ["…"],
  "shared": "…",
  "policy": { "mode": "selected_stages", "checkpoints": ["design", "delivery"] },
  "delivery": { "kind": "documents", "target": "…" },
  "template": null,
  "initialStories": [
    {
      "clientKey": "story-1",
      "title": "…",
      "goal": "…",
      "scope": "…",
      "nonGoals": ["…"],
      "acceptance": ["…"],
      "qualityChecks": ["…"],
      "required": true,
      "dependsOnKeys": []
    }
  ],
  "assumptions": ["…"],
  "questions": ["…"]
}
```

约束：

- `clientKey` 只用于草案内依赖引用，不持久化到 Story。
- `dependsOnKeys` 只能引用同一草案里的 key；由服务端解析为真实 Story ID 和 `depends_on` 关系。
- `acceptance`/`qualityChecks` 是**建议**；用户在启动前确认，创建后仍可作为草案内容修改。
- `assumptions`/`questions` 不进入事实库；只用于确认界面。
- AI 不得生成 `user_acceptance`、checkpoint 决定或交付结论。

## 3. Atomic Create Contract

推荐扩展现有 `create_requirement`，而不是新增一个平行动作：

```json
{
  "action": "create_requirement",
  "requestId": "…",
  "data": {
    "title": "…",
    "goal": "…",
    "scope": "…",
    "nonGoals": [],
    "acceptance": [],
    "qualityChecks": [],
    "policy": { "mode": "selected_stages", "checkpoints": ["design", "delivery"] },
    "delivery": { "kind": "documents", "target": "…" },
    "initialStories": [ … ]
  }
}
```

服务端语义：

1. 校验 requirement 字段和每个 Story；
2. 在一次事务中创建 requirement、所有 initial Stories；
3. 解析 `clientKey → storyId`，为 `dependsOnKeys` 写 `depends_on` 关系；
4. 任何 Story 或依赖非法，整个事务回滚，不留下 requirement；
5. 不创建 Task、Attempt、Verification。

为什么不用“先建 requirement，再逐个 add_story”：

- 会产生半成品工程；
- 用户会看到创建过程失败后的残缺状态；
- 需要额外的补偿删除或草稿状态，复杂度更高。

为什么扩展 `create_requirement` 而不是新动作：

- 用户心智是“启动一个工程”，不是“创建聚合再添加子对象”；
- 现有的创建事务入口已经存在；
- 输入是向后兼容的可选字段，旧调用不受影响。

## 4. Defaults

| 字段 | 默认 | 用户是否必须看到 |
|---|---|---|
| template | 内置 `keystone-default` v2 | 是（高级折叠） |
| policy.mode | `selected_stages` | 是 |
| policy.checkpoints | `design`, `delivery` | 是 |
| delivery.kind | 无默认；草案建议后必须确认 | 是 |
| delivery.target | 无默认；AI 可建议 | 是 |
| shared | 空 | 高级 |
| initialStories | AI 建议，用户勾选 | 是 |
| tasks | 不创建 | 是（告知） |

`design`/`delivery` 作为默认人工节点，兼顾“不要每阶段都打断”和“关键决定仍由人确认”。`validation` 由任务验收和阶段合同检查承担；如果用户希望人工确认 validation，可在草案中勾选。

## 5. Page Copy

### 5.1 New project page

标题：**从需求开始**

说明：**告诉 Agent 这次要解决什么，它会先给出工程草案；确认后再创建。不会自动验收，也不会创建你还没确认的任务。**

输入标签：**这次要解决什么？**

占位示例：**给 dbackup2 增加 VMware 增量备份失败后的自动重试，先做调研和方案。**

可选提示：**可以附上需求文档、相关目录或已有设计。**

按钮：**分析需求** / **手动填写** / **高级设置**

辅助说明：**选中的工作区会绑定为这个工程的执行目录；数据仍保存在 DSH HOME。**

### 5.2 Draft review

标题：**工程草案**

说明：**这些内容由 AI 根据你的原始需求整理，请确认或修改后再创建。**

分组标题：**目标与边界** / **验收与质量** / **建议交付项** / **AI 的假设** / **需要你确认**

按钮：**启动工程** / **修改需求重新分析** / **取消**

启动按钮下方：**启动只创建工程和你勾选的交付项，不创建任务。**

### 5.3 Error/empty states

- 分析失败：**没能完成分析。你的原始需求还在，可以重试或手动填写。**
- 草案为空：**没有生成可用的工程草案。请补充目标或改用手动填写。**
- 创建失败：**工程没有创建。草案已保留，可以修改后重试。**
- 部分 Story 不合法：**没有创建工程：第 N 个交付项 … 请修正后重试。**

## 6. AI Rules

Agent 在分析时必须：

- 先读取当前工作区和已有工程上下文，不凭空假设技术栈；
- 把不确定内容放进 `assumptions`/`questions`，不静默写进范围；
- 只建议 Story，不自动拆 Task；
- 不生成用户验收、checkpoint 决定、交付确认；
- 必须让用户看到确认策略和交付目标；
- 用户修改后重新生成草案，而不是在旧草案上偷偷改事实。

## 7. Failure and Rollback

- 分析失败：不写数据库，保留原始需求文本。
- 草案修改：只在内存中更新；刷新页面丢失，需要在对话中重新分析或手动填写。
- 启动失败：事务回滚，草案保留在页面/对话中；用户可修正后重试。
- 启动成功后：打开概览；用户可继续编辑 requirement/Story。
- 不做“自动删除已成功工程”的回滚；如需撤销，使用显式 pause/cancel 或后续管理动作。

## 8. Accessibility and Layout

- 继承 0.5.1 的全宽、稳定滚动条槽、固定子页签槽和全高 tab panel。
- 快速启动页不使用多列密集表单；窄屏下草案卡片单列。
- 草案中的勾选、编辑、取消都可键盘操作。
- 加载和失败状态有 `role="status"` / `role="alert"`；不要只靠颜色。

## 9. Open Decisions

1. Host 是否提供“把原始需求交给当前 Agent”的 UI 接缝；没有时第一版是否接受“复制提示到对话”。
2. 草案是否需要页面刷新后保留；建议第一版不持久化。
3. 默认是否只勾选 design/delivery，还是包含 validation。
4. `create_requirement` 的 `initialStories` 是否限制数量（建议 5–10）与总大小（复用 1 MiB 请求上限）。
