# DSH Keystone · 拱心石

面向 DeepSeek Harness 的工程协作与交付工作台：把规划、受管执行、宿主实跑门禁、代码评审与人工确认登记为持久事实，让每个需求都能回答四件事——**现在怎样、要做什么、交出了什么、留下了什么记录**。

An engineering collaboration and delivery plugin for DeepSeek Harness: persistent SQLite records, host-verified executable gates, autopilot-to-checkpoint orchestration, and a calm human review workbench.

## 核心能力

- **自动推进到人工确认点（Autopilot Conductor）**：支持按 DAG 与目录写锁自动创建/复用 Git worktree（`provision_workspace`）、开启就绪阶段、派发受管专家任务、触发宿主实跑门禁、拉起独立只读 Diff Reviewer 并汇总收尾，直到人工检查点停下（`autopilot` / `autopilot_stop`）。概览驾驶舱以 **准备 → 执行 → 宿主验证 → 评审 → 检查点** 5 枚状态胶囊反映当前范围真实进展，不伪造完成百分比。
- **宿主实跑门禁（`host_run`）**：需求、Story 与任务均可选填 `verifyCommands`。调用 `keystone_run action=verify` 时由 Keystone 宿主在已绑定工作区直接运行命令，锁定退出码、耗时、超时标记、真实 `gitHead` / `gitDirty` 与完整输出 SHA-256 为不可伪造凭据；Agent 自报无法伪造 `basis: "host_run"`。
- **阶段直观图解导读台（Stage Visual Brief）**：支持在汇报与成果中挂载受锚点校验的架构拓扑、因果权衡三元组（`痛点 → 抉择 → 代价`）与逻辑梳理主干，缺省时由宿主基于已登记事实零幻觉合成，并以零依赖原生 SVG 分层引擎置顶渲染于人工确认点，消除非代码阶段长文审阅盲区。
- **文件级路径所有权与异构团队编排**：支持 `ownedPaths` / `forbiddenPaths` 同仓不相交写任务并发派发与宿主零 Token 越界拦截、`scaffold_audit` 多轨并行只读摸底，以及 `worker` / `reviewer` 异构模型席位与原生 `outputSchema` 反证评审。
- **零维护税执行与一屏检查点审阅台**：原生专家正常结束时宿主自动保存结果、捕获 `gitSnapshot` 并在严格快进祖先成立时更新绑定工作区 `HEAD`（不失效既有验收）。成果页置顶展示宿主实跑凭据与当前门禁汇总；待确认检查点同卡并排呈现任务汇总、`host_run` 明细、可点击跳转的文件芯片与 `+N/-M` 变更统计、支持行内（Unified）/双栏并排（Side-by-Side）切换与双行号/词级高亮/语法着色的按需 Diff 审阅器（支持右侧宽抽屉审阅），以及直达「批准检查点 / 退回修改」入口。
- **可审计事实与严格人机权限**：SQLite schema 5 统一存储（`<DSH_HOME>/keystone/keystone.sqlite`），每次业务写入同事务追加领域事件、审计历史、`expectedRevision` CAS 校验与 `(session_id, request_id)` 幂等回执。人工确认（`checkpoint_decide`）、负责人移交（`transfer_leader`）与 `user_acceptance` 仅限真实用户命令；未知执行永不静默归零或触发整树 `drainDescendants`。

## 使用入口

从 DSH 侧栏 **拱心石**、工作台或输入工具条进入。工程目录默认按**当前会话工作区**过滤并排除已归档工程，可切换全部工作区、指定目录、归档状态与工程状态；点开工程默认进入**概览**。

| 页签 | 核心内容 |
|---|---|
| **概览** | 5 步自动推进驾驶舱、**需要你处理**（直达待确认检查点/待验收任务）、Story 追踪阅读单元、分组阶段推进与折叠工程详情；顶部支持 `Cmd/Ctrl+K` 快速命令面板跳转。 |
| **工作** | 待执行 / 执行中 / 待验收 / 已验收 / 需处理泳道与列表，右侧可调宽任务详情抽屉，以及阶段推进/跳过/重开/前置核对面板。 |
| **交付** | 计划交付（Story 范围与非目标）、已有成果（优先置顶 `host_run` 实跑凭据与门禁汇总，就地安全预览与次按钮下载原文件）及 **设计**（安全清洗后内置画布就地缩放/平移/全屏预览 SVG 与位图成品、并排版本对比与评审追加）。 |
| **记录** | 待确认汇报与一屏 Checkpoint Diff 审阅包置顶；阶段汇报、问题、决定、Git 工作区与集成、活动记录按需展开。 |
| **洞察** | 只读视图：零依赖原生 SVG + HTML 富卡片依赖图（上下游/阻塞链高亮、Story Combo 框、缩略图与全屏）、带覆盖率健康条与状态筛选的验收项追踪表，以及按天时间轴 / 执行泳道视图。 |

### 关键工作流与约束

- **Quickstart 与表单创建**：新建工程可先写一段原始需求，由当前工作区启动草稿会话分析草案后再确认创建，或直接手动填写完整边界与交付目标。
- **确认策略（创建时固定）**：

| 模式 | 推进规则 |
|---|---|
| `every_stage`（每阶段验收） | 每个适用阶段形成汇报后等待真实用户针对当前版本决定。 |
| `selected_stages`（指定阶段验收） | 每阶段保留完整汇报与合同检查，仅选中 stageKey 停下等待用户确认。 |
| `autonomous`（自主推进） | 不插入额外人工确认节点；任务、依赖、阶段合同与宿主门禁仍保持有效。 |

- **默认流程与阶段合同**：范围（`scope-brief`）、设计（`design` + 检查）、验证（`test-report` + 检查）与交付（`delivery-record` + 检查）声明必选合同，实施阶段由已验收任务及其当前产物承担；可选阶段整段不适用仅能 `skip_stage` 并写明理由。需求基线变更会默认失效已开始进展的 Story（除非 `unaffected` 逐条说明且无依赖波及）。
- **常用顺序与只读恢复**（详见[使用说明](<docs/usage.md>)）：代码交付类 Story 需先通过 `provision_workspace` 或 `bind_workspace` 绑定 worktree；`report_stage` 省略清单时自动收集当前有效产物与验证，`conclude_stage` 单事务完成汇报与推进，`refresh_stage` 可在不重开阶段的情况下针对后补证据刷新已过期汇报。其他主会话可只读浏览、归档/取消归档完结工程及提交待确认检查点，修改权仍由负责主会话持有或由用户显式移交。
- **数据存储与旧库导入**：数据默认写入 `<DSH_HOME>/keystone/keystone.sqlite`（未设 `DSH_HOME` 时为 `~/.dsh/keystone`）及每工程 `projects/<requirementId>/outputs`。工作目录下的旧版 `.keystone/keystone.sqlite`（schema 1）只读保留，仅通过「检查旧数据」做显式、非破坏快照导入。
- **Workflow / Teams 委派与文件下载**：执行目录满足公开能力条件时接入原生 Workflow / 用户已开启的 Agent Teams，其余情况保留精确目录 `spawn`（详见[使用说明 · 原生执行、停止与恢复](<docs/usage.md#原生执行停止与恢复>)）。本地文件预览与下载按当前查看会话正式权限核验路径、大小、版本号与完整性。

## Agent 工具

| 工具 | 职责 |
|---|---|
| `keystone_query` | 查询工程摘要（支持工作区/归档/状态过滤）、完整上下文、动作 schema、产物、报告、领域事件（`events`）、语义关系（`relations`）、覆盖追踪（`trace`）、只读投影（`insight`）、自动推进状态（`conductor`）、工作区 diff（`diff`）与审计历史（`history`）。 |
| `keystone_mutate` | 规划、创建/绑定 worktree（`provision_workspace`/`bind_workspace`）、登记成果与验证、验收任务（`review_task` 支持 `criterionId`）、汇报（`report_stage` 缺省自动收集）、原子收尾（`conclude_stage`）、重固化汇报（`refresh_stage`）与交付归档；支持 `projection: "compact"` 压缩返回。 |
| `keystone_run` | 受管专家派发（`dispatch` 自动保存输出/diff 快照并按需快进工作区 `HEAD`）、宿主实跑门禁（`verify` 生成 `host_run` 凭据）、一键自动推进（`autopilot`/`autopilot_stop`）、停止意图（`cancel`）、真实核对（`reconcile`）与 revision 等待（`wait`）。 |
| `keystone_storage` | 检查当前主会话工作目录的 0.1.1 旧库快照，或按固定指纹显式导入 HOME。 |

所有变更写入先读当前 `revision` 并携带 `expectedRevision` 与唯一 `requestId`；未决重试沿用同一 `requestId`（同键异参返回 `IDEMPOTENCY_CONFLICT`，过期版本返回 `STALE_REVISION`）。人工确认（`checkpoint_decide`）与负责人移交（`transfer_leader`）不在 Agent 业务动作白名单内。

## 安装与兼容

- **当前版本**：**0.10.7**（预 1.0，`private: true`，不发布到 npm；发行包由 DSH 插件管理离线安装本地归档或源码目录，不要手工修改 profile）。
- **运行时支持范围**：DSH **`>=0.2.2-alpha.2 <0.3.1-0`**（已验证 `0.2.2-rc.1`、`0.2.2-rc.3`、`0.2.3-alpha.4` 与 `0.3.0-rc.1`）、**Node `>=22.13.0`**（DSH `0.2.3+` / `0.3.0-rc.1` 要求 Node `^24.22.3 || >=26.13.1`；依赖 `node:sqlite`）、可选 peer `@deepseek-ai/schemastery >=3.18.6-alpha.1 <4 || ^3.20.0-alpha.3`。
- **零运行时依赖**：运行时与前端均零第三方依赖，工作台 `client.js`（~579 KB）通过纯 Node [scripts/build-client.mjs](<scripts/build-client.mjs>) 生成（已移除 `@antv/g6` 与 `esbuild`）；发行包内容由 [package.json](<package.json>) `files` 白名单严格控制（只包含 3 份公开文档 `docs/{requirements,usage,verification}.md`）。
- **desktop API 差异处理**：当 desktop 运行时缺失 `AgentRegistry.roots()` 时以持久 `header.origin !== 'subagent'` 与当前存活实例校验根会话入口；缺失 `subagents.drainChildren()` 时仅中断精确子会话并保留 `unknown`，绝不调用整树 `drainDescendants()`。
- **崩溃证据边界**：`2026-11-05` 桌面崩溃日志仅记录宿主停止与 GLib 断言、无插件调用栈，因果未证实，禁止以时间相邻归因或重跑高危 CDP 探测，详见[0.4.2 兼容诊断](<.changes/keystone-0.4.2-desktop-compat/diagnosis.md>)。

## 开发与验证

仅在源码 checkout 中运行：

```bash
npm run build:client                        # 修改 client.src.js 后以纯 Node 脚本重建 client.js（零 devDependencies）
node scripts/build-client.mjs --check       # 校验生成物 client.js 与源码 SHA-256 及 native-svg 标记未过期
node scripts/check.mjs                      # 静态合同、模块语法、双语 1:1、零颜色字面量与 manifest 检查
node --test test/*.js                       # 全量自动化测试（原生 SQLite / 临时 Git worktree / 受控模型替身）
npm pack --dry-run --ignore-scripts         # 核对发行归档成员（以实际输出为准）
```

> 静态检查与单元测试中的原生子会话/评审边界由受控替身驱动，不替代桌面渲染或真实模型端到端验收；容器实渲染、真实模型实跑与未覆盖边界持续记录在[验证记录](<docs/verification.md>)。

## 文档导航

- 随包分发文档：[使用与恢复](<docs/usage.md>) · [验证记录](<docs/verification.md>) · [历史需求基线](<docs/requirements.md>)
- 仓库治理与架构：[版本记录](<CHANGELOG.md>) · [架构说明](<docs/architecture.md>) · [兼容性与本地门禁](<docs/compatibility.md>) · [开发规则](<.rules/development.md>) · [合并策略](<.rules/merge-policy.md>) · [发版策略](<.rules/release-policy.md>)
- 关键实现入口：[Host 入口](<index.js>) · [业务内核](<src/engine.js>) · [宿主服务](<src/service.js>) · [自动推进](<src/conductor.js>) · [宿主验证器](<src/verifier.js>) · [工作台源码](<client.src.js>)
