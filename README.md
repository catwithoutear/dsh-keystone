# DSH Keystone · 拱心石

面向 DeepSeek Harness 的工程协作与交付工作台：从需求到交付，每一步都有记录。工程目录看全局，工程内看四件事——现在怎样、要做什么、交出了什么、留下了什么记录。

An engineering collaboration and delivery plugin for DeepSeek Harness: persistent project records, a real stage pipeline, human checkpoints, and readable, downloadable results.

## 使用入口

从 DSH 侧栏 **拱心石**、工作台或输入工具条进入。工程目录只显示已知的状态、计数与目标，不用任务验收比冒充整个工程完成率；点击工程进入后默认看**概览**。

工程头部只有一行：返回工程列表、工程名称与登记状态、刷新、设置、操作。下面是目标、计数（任务验收、计划交付、成果、待确认）和范围选择；再往下是四个页签：

| 页签 | 内容 |
|---|---|
| **概览** | 需要你处理的事、按公共工作/交付项分组的阶段推进、正在做的工作、最近成果与折叠的工程信息。 |
| **工作** | 任务看板/列表，以及阶段面板（开始、跳过、汇报、推进、重新打开与前置核对）。 |
| **交付** | 计划交付（Story 的范围与边界）与已有成果（已登记内容、关联工作、检查依据、文件预览/下载）。 |
| **记录** | 待确认汇报优先；阶段汇报、问题、决定、工作区与集成、活动记录按需展开。 |

顶部四个页签是导航层级，不是新的业务状态；原功能（阶段、汇报、集成、活动等）都保留在二级分段里。

**需要你处理**只列已登记事实：待确认的阶段汇报、待验收任务、需注意的任务与已登记问题。没有记录时只显示一句事实，不表示工程没有风险。阶段推进按真实的公共工作与交付项分组显示，多个 Story 可以各自处于不同阶段；不生成全局百分比或健康度。

**计划交付**说明要完成什么，**已有成果**说明实际登记了什么。成果先给名称、已登记内容、关联工作与检查依据；内部编号、作者对象、路径、原始 JSON 与校验值只在折叠的技术信息中。有本地文件时，按当前会话的文件权限预览或下载原文件；部分预览有明确标识，完整下载保留原始字节，缺失、权限不足、超限或读取期间变化都会显示原因。

普通表单以居中弹窗呈现，用业务问题区分目标、范围、不做什么、完成条件与检查办法；确认和交付策略仍由创建者明确选择。JSON、工作流与结构编辑在高级入口。编辑中的输入、捕获版本、版本冲突与重试身份继续保留，导航不会悄悄重建业务请求。

任务按实际事实归入待执行、执行中、待验收、已验收或需处理。未知执行仍保留责任，不靠拖拽改变状态。**执行结束、任务验收、阶段完成、登记工程交付分别记录；取消请求也不等于已经停止。**

DSH 设置中的 **拱心石** 分区可设置默认任务看板/列表和卡片密度。没有修改权限时仍可浏览工程；界面只显示一行浏览模式说明，并可前往负责推进的会话，不自动移交或选择任意会话。

建项时选择验收策略：

| 模式 | 推进规则 |
|---|---|
| 每阶段验收 | 每个适用阶段形成汇报后，等待用户针对当前版本决定。 |
| 指定阶段验收 | 每阶段都有记录，仅选中节点等待用户决定。 |
| 自主推进 | 不额外插入人工节点，任务、依赖、证据和质量门槛保持有效。 |

默认流程共享需求范围与设计，Story 分别实施、验证，最后登记工程交付。可以理由说明设计不适用，也可在创建时提供有效的数据型流程模板。

## 数据位置与旧版导入

默认根目录为 `<DSH_HOME>/keystone`；未设置 `DSH_HOME` 时使用 `~/.dsh/keystone`。SQLite schema2 的统一数据库是 `keystone.sqlite`，保存全部工程事实、历史、回执和可信目录关联。

每个工程使用原有 `requirementId` 作为稳定 ID，文件目录为 `projects/<工程ID>`，原生执行全文在其中的 `outputs`。工程信息中分别显示工程 ID、执行工作目录、工程数据目录和统一数据库。工作目录用于代码/Git/原生执行，不决定数据存储位置；设置中的 HOME 路径为只读。本版实现 HOME 策略，workspace 存储策略留待后续。

0.1.1 的 `<工作目录>/.keystone/keystone.sqlite` 保留原样。通过“检查旧数据”查看快照，再显式导入：保持工程 ID、业务版本、历史事件和原请求回执，复制已核验的原生输出。源有受管执行、指纹已变化或目标 ID/请求冲突时拒绝整批导入。导入是一次快照副本，完成切换后应停止用旧版写该源；后续旧写入不会自动合并。详细恢复与限制见[使用说明](<docs/usage.md>)。

## Agent 工具

| 工具 | 职责 |
|---|---|
| `keystone_query` | HOME 工程摘要、完整工程/Story/任务上下文、动作 schema、产物、报告和可续页历史。 |
| `keystone_mutate` | 规划、登记成果和验证、验收任务、保存汇报与确定性推进。 |
| `keystone_run` | 原生 `spawn` 派发、停止请求、实际运行核对和 revision 等待。 |
| `keystone_storage` | 检查当前主会话工作目录的旧库，或按固定指纹显式导入 HOME，保留原件。 |

写入先读当前 `revision`，使用 `expectedRevision` 和唯一 `requestId`。结果不明或重试沿用同一意图标识；同键异参拒绝，过期版本不会静默覆盖。动作参数通过 `contract` 视图读取。人工确认和负责人移交只接受真实用户命令，不在 Agent 业务动作白名单内。

## 安装与兼容

版本 **0.4.2** 支持 DSH **0.2.2-alpha.2 至 0.2.2（含）**的运行时（`>=0.2.2-alpha.2 <0.2.3-0`，含 **0.2.2-rc.1** 以及 desktop 0.2.2-rc.1-4e7f363），要求 **Node >=22.13** 和 `node:sqlite`。desktop 0.2.2-rc.1 的内置 `AgentRegistry` 没有 `roots()`、`subagents` 没有 `drainChildren()`；本版按可用能力取用：缺失 `roots()` 时以持久 `origin` 与存活身份判定；缺失 `drainChildren()` 时只请求精确子会话停止并保留未知，不调用会关闭仍在继续的主会话子代理准入的整树释放，也不会把未知执行静默记为完成。`@deepseek-ai/schemastery` peer 放宽到 `>=3.18.6-alpha.1 <4`，以匹配 0.2.2-rc.1 的 3.19.0，同时保留 alpha.2 可用性。宿主服务、React、Slots 和文件读取继续只使用公开 API；无额外 UI 运行栈、构建步骤或安装脚本。

**desktop 崩溃因果未证实**：0.4.1 安装后 Keystone 已正常打开并返回工程（14:29），崩溃发生在约 12 分钟后的一次宿主 CDP 探测期间；崩溃日志只有宿主停止与 GLib 断言，没有插件栈。现有证据既不足以把崩溃归因于插件，也不足以排除热应用或 UI 交互；详见[0.4.2 兼容记录](<.changes/keystone-0.4.2-desktop-compat/diagnosis.md>)。本版不重复该高危探测，也不把安装成功当作崩溃归因。

通过 DSH `plugin_manager` 安装本地归档或仓库的绝对目录。变更影响当前 profile 的全部会话，由插件管理执行；不要手工改 profile。当前包保持 private，没有远程发布。实际检查结果、隔离环境截图和未覆盖范围见[验证记录](<docs/verification.md>)。

Story 可绑定已有 Git worktree，派发前核对真实目录、共同仓库、分支和提交。受管写任务在重叠目录互斥，只读任务可并行。交付支持文档、可审查分支、PR 引用或已集成分支；登记集成时检查真实 Git 祖先关系与目标版本。

## 开发与证据

仅在源码 checkout 中执行：

```bash
node scripts/check.mjs
node --test test/*.js
```

发行包包含 22 个成员，不包含测试、脚本、缓存或 `.changes`。自动化使用真实 SQLite、文件系统和临时 Git/worktree；原生模型边界在本地测试中受控替换，不能作为真实模型端到端证据。Docker 驱动启动正式 DSH，截图与交互另行验证。

## 仓库与流程

仓库托管在 GitHub `catwithoutear/dsh-keystone`（private）。`main` 是发布线，改动走 `<type>/<topic>` 分支 + PR + squash；当前免费 private 仓库无法启用 GitHub 分支保护，PR 规则由维护者执行，详见[合并策略](<.rules/merge-policy.md>)。

以下为仓库文档，不随发行包分发：

- 版本记录：[CHANGELOG.md](<CHANGELOG.md>)
- 架构与兼容：[架构](<docs/architecture.md>)、[兼容性](<docs/compatibility.md>)
- 开发、测试与本地桌面门禁：[开发规则](<.rules/development.md>)
- 发版、tag 与发行物纪律：[发版策略](<.rules/release-policy.md>)

本轮 desktop 兼容与崩溃定位见[0.4.2 兼容记录](<.changes/keystone-0.4.2-desktop-compat/README.md>)；此前界面重构见[拱心石界面重置](<.changes/keystone-ui-reset/README.md>)，三角色评审后的修复见[0.4.1 修复记录](<.changes/keystone-0.4.1-fixes/README.md>)。更早的[普通用户工作台改版](<.changes/keystone-user-workbench/README.md>)、[体验优化](<.changes/keystone-experience/README.md>)、[HOME 与独立设置](<.changes/keystone-workbench/README.md>)、[原生现场交付](<.changes/keystone-v1/README.md>)保留各自证据；本轮不沿用历史通过结论替代实际渲染核对。[原始需求](<docs/requirements.md>)保留为历史基线。实现入口：[事务内核](<src/engine.js>)、[宿主服务](<src/service.js>)、[存储与导入](<src/storage.js>)、[工作台](<client.js>)。
