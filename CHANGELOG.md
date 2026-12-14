## [0.10.7] - 2026-12-13

### Added

- **支持 DeepSeek Harness `0.3.0-rc.1`**：扩展 `engines.dsh` 至 `>=0.2.2-alpha.2 <0.3.1-0`，在真实 `@deepseek-ai/dsh@0.3.0-rc.1`（Node 24、`@deepseek-ai/cordis@4.2.0`、`@deepseek-ai/schemastery@3.20.0`）与无头 Chromium 环境下完成零豁免安装、配置导出、工作台渲染与动作接口回归验证。
- **上游 DSH 版本自动跟进工作流（`scripts/sync-dsh-version.mjs`、`.github/workflows/dsh-upstream-sync.yml`）**：每 6 小时自动巡检 npm `@deepseek-ai/dsh` 新版（支持手动指定包含 alpha/beta），自动对齐 `engines.dsh`、运行全量契约与真实宿主实装门禁并自动发起升级 PR；若遇到宿主破坏性变更导致门禁失败，自动提取随包 `docs/upgrade-guide/` 变更条目创建或更新诊断 Issue。

### Fixed

- **DSH `0.3.0-rc.1` 移除 `prepareContinuable()` 导致原生 Workflow 委派静默回退为 `spawn`**：`@deepseek-ai/dsh-subagent@0.3.0-rc.1` 将 `SpawnInProcessProvider` 从命令式 `prepareContinuable()` 改为声明式 `continuable = true`。`src/delegation.js` 现同时兼容声明式 `continuable: true`（在 `startLocalNamed` 读取 `inheritsParentContext` 的预创建窗口执行父级身份与工作目录守卫，并同步观察 `workingDirectory.ensure` Promise）与旧版 `prepareContinuable()`，恢复同目录单专家任务在 DSH `0.3.0+` 上的原生 Workflow 执行路径（影响版本：`0.4.3`–`0.10.6` 在 DSH `0.3.0+` 下运行）。

### Upgrade note

通过 DSH 插件管理安装本地归档 `dsh-keystone-0.10.7.tgz`（或更新本地源码目录后重装）并按提示重启/刷新页面；DSH `0.3.0-rc.1` 要求宿主运行于 Node `^24.22.3 || >=26.13.1`。无需数据库迁移，已有 `<DSH_HOME>/keystone/keystone.sqlite` 工程记录保持不变。

## [0.10.6] - 2026-12-10

### Added

- **支持 DeepSeek Harness `0.2.3-alpha.4`**：扩展 `engines.dsh` 至 `>=0.2.2-alpha.2 <0.2.4-0`、可选 peer `@deepseek-ai/schemastery` 至 `>=3.18.6-alpha.1 <4 || ^3.20.0-alpha.3`；为 `POST /api/keystone/action` 声明 `requestBody: 'buffered'` 以适配 DSH 0.2.3+ `http-bridge`；客户端模型目录查询优先调用 `ctx.remote.models.catalog()` 并保留对 `ctx.remote.session.modelCatalog()`（DSH 0.2.2）的回退。

### Fixed

- **命令面板（`Cmd/Ctrl+K`）误暴露 `USER_ONLY` 生命周期动作**：从 `CommandPalette` 移除 `set_paused`、`cancel_requirement`（终止并归档）与 `set_archived`（归档工程）入口，恢复 `exposesUserOnly: false` 安全不变量；所有跨会话生命周期控制继续统一保留在顶栏 `Project actions` 菜单中（影响版本：`0.9.1`–`0.10.5`）。
- **同工作区并发写任务结算时偶发误报 `scopeViolations`**：修复 `src/git.js` `collectWorkspaceChanges` 在 `HEAD` 读取、`git status` 与 `git diff` 之间的 TOCTOU 快照撕裂及 `src/runtime.js` 捕获前后的兄弟快照遗漏，消除并发 co-writer 提交/写入导致其他任务被误判越界并重试失败的问题（影响版本：`0.9.0`–`0.10.5`）。

### Upgrade note

通过 DSH 插件管理安装本地归档 `dsh-keystone-0.10.6.tgz` 并刷新页面（若从 DSH 0.2.2 升级至 DSH `0.2.3-alpha.4`，需满足宿主 Node `>=24.22.3` 并按插件管理提示重启 DSH）。无需数据库迁移，已有工程记录保持不变。注意：GitHub Actions CI 仅覆盖静态合同、单元测试与打包检查，不覆盖本机精确 desktop 渲染。

## 0.10.0

- **Two-Layer Progressive Stage Specialist Roster (`domainAnalyst`, `architect`, `implementer`, `qaChallenger`, `releaseSteward`)**: Preserves simple top-level Worker / Reviewer defaults while adding collapsible per-stage specialist overrides synced with DSH's live model/preset catalog, passing DSH-compliant semantic `name` identifiers to `ctx.subagents.startActivation`.
- **Adversarial QA Challenger Anti-Cheat Fence**: Adds `role` support on tasks (`qa_challenger` automatically enforces `forbiddenPaths: ['src/**', 'lib/**', 'app/**']` with zero-token host bounce; `domain_analyst` / `architect` / `critic` default to `readOnly: true`).
- **Disjoint Ownership Overlap Detection, `complexityTier` & Silent `@monitor` Stall Watchdog**: Adds `fast / standard / teamwork` complexity tiers, detects overlapping `ownedPaths` across parallel tasks, and stops repeated identical failure loops (`stopReason: 'stalled_loop'`).
- **Antigravity-Style Batch Inline Comment Chips on `Stage Visual Brief`**: Queue targeted comments on topology nodes or causal rationale cards and submit them atomically in `checkpoint_decide.annotations`.
- **Proposal-Gated Reflection (`view=learning_proposal`)**: Read-only `/learn` synthesizer distilling repeated scope bounces, host verification failures, and human annotations into a reviewable `learning_proposal.md` draft without silent memory mutation.

## 0.9.1

- **Project Lifecycle Controls Across Sessions**: Enabled `暂停工程 / 恢复推进` (`set_paused`) for real user commands from any session (even without transferring leader), and added `cancel_requirement` (`终止并归档工程` / `终止工程`) so unfinished active or paused projects can be stopped and archived in one atomic step.
- **DSH Host Model, Provider & Preset Selectors**: Replaced raw text inputs in `Settings → Keystone` (`Swarm 异构席位`) with live dropdowns synced from DSH's `llm` providers/models (`reasoning.efforts`), `agentDefaultModel`, and `agentPresets`, passing exact `{ provider, model, reasoningEffort }` `AgentOptions` to DSH subagent spawns.

# Changelog

All notable changes to `dsh-keystone` are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions use
Semantic Versioning. The package is private and distributed as a local archive;
there is no npm publication.

## [0.9.0] - 2026-12-02

### Added
- **阶段直观图解导读台（`Stage Visual Brief`）**：`register_artifact`、`report_stage` 与 `conclude_stage` 支持受 Schema 与实体锚点校验的结构化 `visualBrief`（心智模型 `headline`、分层 `architecture`/`causal`/`flow` 图谱、因果权衡三元组 `causalLinks`、逻辑主干 `spine`）；缺省时由 `src/visual-brief.js` 基于已登记记录零幻觉自动合成，并在人工确认点、阶段汇报与成果卡以纯原生 SVG 分层引擎渲染。
- **文件级写边界与同仓分片并发（`ownedPaths` / `forbiddenPaths`）**：新增 `src/scopes.js` 段级乘积自动机重叠检测；允许同一 Story worktree 内路径不相交的写任务并发派发，结算时自动记录 `gitSnapshot.scopeViolations` 并由 `KeystoneConductor` 零 Token 自动打回，同时同步映射 `agentTeams` `writeScopes`。
- **异构模型席位路由与反证式评审**：`config.seats` 与 `keystone_run`（`dispatch`/`autopilot`）支持 `worker` 与 `reviewer` 异构 `agentPreset` / `model` / `thinkingLevel` 及原生 `outputSchema` 能力探测降级；升级 `path:line` 行号反证、`not measured` 未测声明与截断/只读原文回读规则。
- **多轨只读摸底（`scaffold_audit`）与多模态证据透传**：新增 `scaffold_audit` 动作一键编排多轨并行只读摸底任务；`runtime` 保留 `outputMeta.mediaBlocks` 并按宿主能力向只读评审透传视觉产物块。

## [Unreleased]

## [0.8.1] - 2026-12-01

### Changed

- **Workbench UI Upgrade (`client.src.js`, `client.js`, `locale/{en,zh}.json`, `src/contracts.js`, `src/git.js`, `src/service.js`)**:
  - Replaced the 1.55 MB `@antv/g6` bundle dependency and `esbuild` build toolchain with a pure Node build (`scripts/build-client.mjs`) and a zero-dependency native SVG + HTML interactive card DAG (`layoutInsightGraph`, `traceDependencyChain`), reducing `client.js` from ~1.93 MB to ~596 KB while keeping zero runtime dependencies.
  - Added layered elevation tokens (`--ks-shadow-sm/md/lg`), restrained micro-motion (`ks-pulse`, `ks-shimmer`, `ks-pop-in`, `ks-panel-in`, `ks-drawer-in`, `:active` tactile press, sliding tab indicator) strictly gated by `prefers-reduced-motion: reduce`, SVG chevrons/icons replacing `'›'` text indicators, dual-tone `Icon` tokens, structured skeletons, and illustrated empty states.
  - Upgraded `CheckpointEvidencePacket` diff review with clickable file chips showing `+N/-M` numstat badges, on-demand single-file `query view=diff` fetching (`path` + `workspaceId` with strict `changedFiles` allowlist and `--` git separation), Unified / Side-by-Side split toggle, dual line numbers, word-level inline diff highlights, theme-token syntax highlighting, progressive file expansion, and wide drawer review.
  - Added `DiagramCanvas` and `DesignRenderCompare` to `DesignView` / `ArtifactFile` for pan/zoom/fit/checkerboard/fullscreen preview of bitmaps and sanitized SVGs (strictly stripped via `sanitizeSvgMarkup` and rendered inside `blob:image/svg+xml` `<img>` tags, up to 4 MiB).
  - Enhanced `Insight` with Story Combo frames, hover/selection upstream/downstream/blocking chain highlighting, minimap & fullscreen toggle in `InsightDependencies`, discrete-count coverage health bar + filter chips in `InsightTraceability`, and a toggleable factual `Execution swimlanes` view in `InsightTimeline`.
  - Added resizable right `SlideOverDrawer` (wired into `TasksView` and `CheckpointEvidencePacket`) and `Cmd/Ctrl+K` `CommandPalette` (respecting `actionPermitted` / `USER_ONLY` authority boundaries).

### Fixed

- Unified diff header parsing strips Git's trailing tab/timestamp separator before decoding paths, fixing duplicate or unopenable diff entries when tracked filenames contain spaces.
- Single-file diff queries execute with `--literal-pathspecs` from the repository root (`current.repository`), preventing glob metacharacters in filenames from matching unrelated files and fixing empty single-file diffs when a Story workspace is bound to a repository subdirectory.
- Per-workspace errors returned inside a single-file `view=diff` response are now surfaced in the file card's error box and can be retried by reopening or selecting the file instead of caching an empty diff.
- File mode-only changes, pure renames/copies, and binary metadata changes render their Git metadata headers inside the file diff card rather than showing only "No textual diff content available".
- `DiagramCanvas` **Fit** calculates an image-to-viewport fit scale on load, Fit click, and fullscreen transition (distinct from **100%** actual size), with zoom-out floor lowered to `10%`.
- SVG style sanitization preserves valid quoted and whitespace-padded local fragment URLs (`url('#gradient')`, `url( #blur )`) while continuing to neutralize external or unsafe URLs.
- `CommandPalette` and `SlideOverDrawer` preserve typed queries, highlighted selection, and inner focus across background parent rerenders; tabbing to a palette result button syncs selection and lets native button `Enter` activation run without hijacking it to index `0`.
- Execution swimlanes keep `deferred` checkpoints open-ended while closing earlier `pending`/`deferred` checkpoints that have been superseded by a newer report, version, or completed stage.

## [0.8.0] - 2026-12-01

### Added

- Zero-bookkeeping execution and stage conclusion: `report_stage` auto-collects current artifacts and verifications when omitted; `conclude_stage` atomically registers an optional stage artifact, freezes the report, and advances the stage; `provision_workspace` creates/reuses and binds Story Git worktrees; attempt settlement captures real `gitSnapshot` diffs and atomically fast-forwards bound workspace `HEAD` on strict ancestry without invalidating the Story.
- Host-verified executable gates (`src/verifier.js`): requirements, Stories, and tasks accept optional `verifyCommands`; `keystone_run action=verify` runs commands in the verified workspace (with process-group timeout termination) and commits tamper-proof `basis: 'host_run'` proofs anchored to `gitHead`, `gitDirty`, `exitCode`, and output SHA-256 via internal `_record_host_verification` (agent spoofing rejected with `FORBIDDEN`).
- Autopilot-to-Checkpoint conductor (`src/conductor.js`): `keystone_run action=autopilot` / `autopilot_stop` and `keystone_query view=conductor` / `view=diff` drive ready stages, parallel non-conflicting tasks, host verification gates, isolated read-only fresh-context diff reviewers, bounded retry feedback loops, and stage conclusion up to human checkpoints while strictly preserving `USER_ONLY` and `unknown` execution boundaries.
- Workbench UI updates (`client.src.js`, `client.js`, bilingual `locale/en.json` & `locale/zh.json`): added Overview Autopilot strip (`Run to checkpoint` / `Stop autopilot`), 5-step scope-isolated autopilot pipeline cockpit (`Provision` / `Execute` / `Host verify` / `Review` / `Checkpoint`), compact readiness header with on-demand explanation toggle, host-proof-first verification ordering in `EvidenceView` with non-primary file download button, and structured `CheckpointEvidencePacket` (host check details, stage task summary, changed-file chips, theme-token colored unified diff) with quick `Approve checkpoint` / `Request changes` triggers preserving strict `USER_ONLY` binding.
- Story tracking overview: each Story row shows current stage, latest result with history labels, separated pending reasons and result entries; accepted n/m comes only from the Host readiness projection, with explicit empty states and no invented percentages. Expanding a Story reads its complete paginated scope, and returning restores tab, scope, expansion, scroll and focus.
- Readable domain events with exact object navigation: event descriptions keep the historical wording produced by the Host, raw identifiers and actor/revision stay traceable, and UI navigation reuses the existing resolver for fifteen reference types with missing-reference fallbacks.
- Shared readiness guidance in the UI and Agent queries: recommendations and blockers come from the same read-only projection, including missing artifacts, stale evidence, dependency, reassessment, unknown execution and real-user confirmation conditions.
- `refresh_stage` refreezes a completed activity against its current content and evidence versions without reopening it, bumping its iteration or invalidating results, so evidence recorded after completion no longer makes a Story permanently incomplete. It requires every non-cancelled task to stay accepted on current inputs and never advances the activity.
- Managed expert tasks use native Workflow execution with a guard before child creation when the required public APIs and working directory are available, and connect to the user's enabled Agent Team board. Other task directories retain exact-directory spawn execution.
- Attempts retain real Workflow, Team task and child links, coordination diagnostics, and explicit Team finalization responsibility after cold recovery. Execution completion continues to submit work for separate acceptance.

### Fixed

- Read-only wait no longer reports itself as an unknown write when an HTTP failure or a fixed-Agent network rejection occurs; real writes keep their unknown state and original request identity.
- ActionForm keeps edits typed while a rebase read is in flight and discards superseded results as a whole instead of overwriting the newer draft, base revision or projection.
- Timeline renders non-string raw entity types without crashing while preserving the Host value for detail inspection.
- Client tests load without optional React/DOM packages: the optional dependencies stay dynamically imported, so the CI test step no longer fails at module load in a clean checkout.
- A project with no execution tasks shows an explicit empty state instead of a `0 / 0` accepted fraction.
- Workflow passive cleanup supplies the required Session state read signal when no caller signal is present, preserving explicit cancellation and stopping-proof guards. The Host fixture enforces the same mandatory argument exposed by the real SDK.
- Workflow capability follows the caller's retained preset composition, and matching run events are observed across isolation realms; a missing caller capability does not borrow a Host engine or change user settings.
- Replaying a saved coordination receipt no longer erases a newer child binding in the live execution holder.
- A parent directory change during startup is rejected before a Workflow child is created. Team updates preserve manual edits and reassignments, and uncertain persistence does not trigger duplicate creation.
- Coordination diagnostics stay within the UTF-8 field budget while retaining actionable notices and history references. Post-terminal bookkeeping failures no longer retain an already stopped execution holder.

## [0.7.6] - 2026-11-18

### Fixed

- Keystone home could remain loading on first opening or after switching sessions because its initial requests were invalidated by the session reset; workspace discovery also waited for an unnecessary persisted session catalog lookup.
- Delivered projects could leave archive/unarchive unavailable from another root session while showing invalid pause or delivery actions. Terminal maintenance now has its own eligibility and uses real user commands; ordinary edits remain leader-only, child restrictions remain enforced, and leader transfer stays an explicit user action.

## [0.7.5] - 2026-11-17

### Added

- Project archive: `set_archived` hides delivered/cancelled projects from the default catalog, keeps every fact and event, and supports unarchiving. The default catalog and `keystone_query view=overview` now scope to the calling workspace and exclude archived projects.
- Archive retention settings (`archive.cleanup`, `archive.retentionDays`): expired archived projects are soft-cleaned by removing the `projects/<id>/outputs` directory; the aggregate, events, history and receipts remain queryable and `archive.purgedAt` records the cleanup.
- Workspace-scoped overview filters: `scope=workspace|all`, explicit `workspaceRoot`, `archive=exclude|include|only`, and `status`; `view=workspaces` lists current, registry, recent-session and project-binding workspaces.
- Insight timeline is now a day-by-day horizontal axis with event detail disclosure; dependency graph nodes use type-specific shapes and theme colors, support click-to-expand, a details panel, center/zoom, expand-all/collapse-all, ancestor reveal from search, child-count badges and reduced-motion-aware animations.
- Catalog filters for workspace, archive state and status; project cards show archive state, retention date and cleanup state; settings include archive cleanup controls.

### Removed

- The Insight Flow subview, `view=flow`, `src/analytics.js` and its derived burndown/Gantt projection. Events remain available through the timeline and `view=events`.

### Changed

- Archived projects are read-only; only unarchive (and the internal cleanup marker) is accepted until the project is restored.
- `service.workspaces` also includes paths from stored project bindings and marks the current workspace.

## [0.7.4] - 2026-11-12

### Changed

- Keystone UI actions now call the authenticated `POST /api/keystone/action` host route via `service.handle` instead of executing a `/keystone <json>` slash command. Normal actions no longer leave `keystone {...}` command records in the conversation; `checkpoint_decide` and `transfer_leader` still use the command channel because they require a real user command id.
- The command path remains as a fallback when the route is unavailable (older host), and the action result envelope is unchanged.

### Added

- `scripts/desktop-ui.mjs`: a CDP driver for the running desktop window (requires launching the app with `--remote-debugging-port=9222`) that can click by text, measure overflow/dialog geometry, and run a button sweep with screenshots.

## [0.7.3] - 2026-11-12

### Fixed

- Keystone panel content no longer shrinks and overlaps when Project details (工程信息) expands: the shell and tab panel now grow with content and let the root scroll, instead of compressing sibling sections under a fixed-height flex container.
- Project details now lays out its two value grids in a responsive `auto-fit` grid, so long paths/IDs wrap instead of squeezing side by side at narrow panel widths.

## [0.7.2] - 2026-11-12

### Added

- `keystone_mutate` accepts an optional `projection: "compact"`: the response keeps `requirementId`, `revision` and the changed entity (requirement entities are compressed to id/revision/status/title) instead of the full aggregate; the default stays `full`.

### Fixed

- Code-delivery Stories (`review_branch`, `pull_request`, `integrated_branch`) now fail `start_stage`, `reopen_stage` and a `changes_requested` checkpoint with `WORKSPACE_MISMATCH` until a verified workspace is bound, instead of failing only at completion.
- `start_stage`'s contract description states the workspace prerequisite and the `bind_workspace` remedy.

## [0.7.1] - 2026-11-12

### Fixed

- `review_task` business rejections now surface the original `KeystoneError` code/message even when details contain empty values, and a text mismatch returns up to five candidate `criterionId`/text pairs sorted by similarity; checks may pass `criterionId` without duplicating the criterion text.
- `update_task` accepts a reason-only reassessment: the task version is not bumped, a `task.updated` event is still recorded, and field updates keep the previous semantics.
- `register_artifact` may supersede the unsuperseded head of the previous stage iteration after a reopen, with versions derived from the highest existing version for the same owner.
- `keystone_query view=insight` supports `parts` (summary/status/graph/coverage/timeline): omitted sections are not returned, unknown parts are rejected, and every subset goes through the same 128 KB projection bound.
- Workflow ordering and failure boundaries (bind before advancing, story checks before the final stage report, report verification coverage, completion prerequisites) are documented and reflected in action descriptions.

## [0.7.0] - 2026-11-11

### Changed

- Overview is now an action dashboard: a focus card ranks checkpoints, attention tasks, submitted tasks, attention stages and issues with reason, owner and a direct action; a four-metric facts band (needs you / executing / awaiting acceptance / accepted) is scoped to the selected work; the stage spine groups shared work and Stories and annotates attention reasons.
- Work cards lead with title, status and reason before ownership and one primary action; board headers keep status dots and real counts; stage panels show a five-state dot+label gradient (not started / current / awaiting decision / blocked / done) with navigable blockers.
- Project cards lead with the count that needs a decision and one differently weighted fact; goal stays two-line and IDs stay in collapsed technical details. Delivery separates planned deliverables from recorded delivery and lists existing results explicitly.
- Records keeps awaiting confirmations first (with report/content/evidence versions); the dependency graph gains a search/reset toolbar, node-type legend, focus-by-name and a dense-graph list fallback; traceability rows show covered / stale / missing / unknown states without coverage percentages; the flow chart states its event-derived range and legend.
- Edit dialogs focus the first field; forms show the same disabled reason inline under the actions.

### Added

- Semantic `--ks-*` token layer mapped onto host aliases (surfaces, lines, text, radius, motion, focus ring) with 14px body text and a 12px floor.
- Container-query layout at 1440/820/480/390 with zero page-level horizontal overflow, and reduced-motion support for dialogs and tabs.

### Evidence

- `node scripts/check.mjs`, `node --test test/*.js` (285 tests) and `node scripts/build-client.mjs --check` pass.
- Render evidence and scenario coverage: `.changes/keystone-ui-calm-energy/evidence/` (baseline 0.6.5, four-width matrix, keyboard and reduced-motion measurements). Scenario C (live running/unknown attempt) remains covered by unit assertions rather than a live screenshot; documented in `.changes/keystone-ui-calm-energy/evidence/story8/README.md`.

## [0.6.5] - 2026-11-11

### Fixed

- Quickstart now resolves the selected directory through `workspaceRegistry.resolveByPath()` and passes its `workspaceId` to `sessionController.create()`. Draft sessions therefore join the selected DSH workspace instead of appearing under “Ungrouped”. Unregistered directories still fall back to `cwd`.

## [0.6.4] - 2026-11-11

### Fixed

- The quickstart workspace field no longer overlaps the raw-requirement textarea; fields in the quickstart form now have a stable vertical gap.

## [0.6.3] - 2026-11-11

### Fixed

- Quickstart workspace candidates now merge the DSH `workspaceRegistry` with recent session directories, de-duplicate by path, and show “title — path” in the selector. Registry titles fill the current/recent entry when the path matches.

## [0.6.2] - 2026-11-11

### Fixed

- The quickstart workspace field now offers a native directory chooser when the desktop exposes one; when the chooser is unavailable or there is only one recent workspace, the field remains editable for an absolute path. Choosing a different directory no longer requires starting from a one-option select.

## [0.6.1] - 2026-11-11

### Fixed

- The quickstart workspace is now a selectable list of recent session directories instead of a read-only current path; the selected directory becomes the execution workspace.
- The raw-requirement placeholder is now a generic explanation rather than a product-specific example.

## [0.6.0] - 2026-11-10

### Added

- Quickstart from a raw requirement: the new-project entry opens a dedicated draft session in the current workspace; the Agent analyzes the requirement, presents a draft, and waits for confirmation before creating anything.
- `create_requirement` accepts optional `initialStories`; the engine creates the requirement, Stories and their `depends_on` relations in one transaction, with duplicate-key/unknown-dependency/cycle rejection and no Task creation.
- The quickstart entry keeps a manual full-form fallback; no model is embedded in the plugin UI, and no user acceptance or checkpoint is generated for the user.

## [0.5.1] - 2026-11-10

### Fixed

- The plugin surface now uses the full available panel width instead of a centered 1180 px column; settings use the same width.
- Tab switches no longer shift the page horizontally when a scrollbar appears, and the subtab row keeps a stable height on single-subview tabs.
- Short subviews fill the remaining panel height, so switching tabs does not collapse the content region.

## [0.5.0] - 2026-11-10

> Historical note: 1.0.0 was an internal draft and was never released. No
> `v1.0.0` tag or GitHub Release exists; its changes are included below.

### Added

- Schema 3 adds an append-only domain event journal written in the same transaction
  as the aggregate update. `keystone_query view=events` pages through events; the
  tool projection returns summaries instead of full before/after entities. The
  legacy `history` table remains as a migration-period audit projection.
- Phase C adds a Delivery > Design artifact center for design sources and
  pre-rendered outputs, with formats (Mermaid/PlantUML/C4/UML/BPMN/SVG/PNG),
  render-of links, and append-only design review. Phase D adds a read-only
  `view=flow` projection and Insight > Flow for daily remaining work/status and
  active tracks. Object-level ACL and external sync remain undecided.
- Phase B adds an Insight top-level tab with Dependencies, Traceability, and
  Timeline subviews. Dependencies render through a pinned AntV G6 bundle with
  an edge-table fallback; traceability shows criteria coverage and evidence;
  timeline uses DOM. The client now has a reproducible esbuild build from
  `client.src.js` into `client.js`; runtime dependencies remain zero.
- A4 adds a read-only `query view=insight` projection: summary/status,
  graph nodes/edges, coverage from `trace`, and a timeline page from `events`.
  It does not write state or emit events; the tool projection byte-bounds graph and coverage and
  keeps the current timeline page with clipped fields.
- Schema 5 adds first-class semantic relations (`depends_on`, `implements`,
  `references`, `contract_with`, `blocks`, `supersedes`) with add/remove actions,
  relation queries, and Story/Task `implements` coverage surfaced in `trace`.
  Existing Story/Task dependency fields stay as read projections while graph
  logic reads relations; schema 4 data migrates dependencies into relations.
- Schema 4 gives requirement/story/task acceptance and quality checks stable
  criterion identities with revisions, links verification to criterion id +
  revision, and moves `trace` off text matching. Stage records carry
  definition/template/check metadata. Schema 3 aggregates backfill criteria on
  open; text arrays remain the editing projection, with optional id arrays for
  identity-preserving renames.

### Changes carried from the unreleased 1.0.0 draft (2026-11-06)

### Changed

- The default workflow template is now version 2 and carries stage contracts:
  scope, design, validation and delivery declare required result kinds
  (`scope-brief`, `design`, `test-report`, `delivery-record`), while design,
  validation and delivery also declare contract checks. Implementation is
  proven by accepted task artifacts instead of a duplicate stage document.
- Stage contract checks now require `passed` on the current content version.
  `not_applicable` no longer satisfies a named stage check; a whole optional
  stage is declared N/A through `skip_stage` with a reason and an N/A report.
- `scripts/check.mjs` now fails when the default stage contracts are emptied or
  use an undocumented result kind. The client recognizes builtin template v2
  titles.
- Release delivery is recorded as an external fact: it needs a current
  `release-record` artifact and at least one `external_record` verification;
  deployment and rollback are still not modeled. `query view=trace` exposes
  acceptance coverage and staleness as a read-only projection.
- Requirement baseline changes now invalidate every Story with current progress
  by default; keeping a Story baseline requires an explicit `unaffected` entry
  with a reason. Stories reached through Story or task dependencies cannot be exempted.
- Verification records now carry an explicit `basis` (`agent_report`, `tool_run`,
  `ci_run`, `review`, `user_acceptance`, `external_record`); the kernel records
  and displays it but does not verify the claim. `user_acceptance` is limited to
  real user commands; `tool_run`, `ci_run` and `external_record` need a
  nonempty `evidence` text (its content is still checked by people); task review
  checks are recorded as `review`.
- A custom template can no longer redefine the builtin `keystone-default` id or
  leave a requirement-scope stage without a required artifact or check.
  `report_stage` also rejects a missing contract artifact immediately instead of
  waiting for `advance_stage`.
- Repository governance was added before this change: `AGENTS.md`, `.rules/*`,
  architecture and compatibility docs, CI verify/release workflows, and the
  distribution allowlist. It did not change runtime behavior; the shipped 0.4.2
  archive still contains 22 members.

### Upgrade note

- `update_requirement` no longer accepts `impactStoryIds`; old calls fail with
  `INVALID_INPUT`. Omit `unaffected` to invalidate every started Story, or list
  the Stories that must keep their baseline with a reason.
- Verification records require `basis`. Release delivery requires a current
  `release-record` in the final report and a passed `external_record`
  verification on the requirement whose check is exactly `Release <target>`.

### Notes

- Stored requirements keep the template version they were created with; old
  projects can be discarded instead of migrated.

## [0.4.2] - 2026-11-06

### Fixed

- Installing 0.4.1 on DSH desktop 0.2.2-rc.1 was rejected because
  `engines.dsh` pinned the exact `0.2.2-alpha.2` value. The declared range is now
  `>=0.2.2-alpha.2 <0.2.3-0`, which accepts alpha.2, rc.1 and the 0.2.2 final
  line while rejecting 0.2.3 prereleases.
- Opening Keystone on the desktop 0.2.2-rc.1 build failed with
  `INFRASTRUCTURE_ERROR` because that build's `AgentRegistry` has no `roots()`.
  Root access is now capability-detected: when `roots()` is absent, the plugin
  uses the live identity and the durable `header.origin !== 'subagent'` check.
- Cancelling a cold attempt failed on the same desktop build because its
  `subagents` service has no `drainChildren()`. The plugin now targets the exact
  child with `interrupt` and keeps the attempt `unknown` instead of claiming a
  stop; it never calls tree-wide `drainDescendants` on a continuing leader.

### Changed

- The `@deepseek-ai/schemastery` peer range is `>=3.18.6-alpha.1 <4`, matching
  the 3.19.0 host dependency while retaining alpha.2 compatibility.

### Notes

- The 2026-11-05 desktop crash remains **unproven causation**. The crash log
  contains host-stop and GLib assertions without a plugin stack; Keystone had
  already served project data before the crash, and the closest temporal event
  was an in-host CDP probe. Do not repeat that probe or treat installation
  success as a crash attribution.

## [0.4.1] - 2026-11-05

### Fixed

- Modal layering and inline error visibility when opening submit/cancel forms
  from task details; Escape and focus now stay on the current layer.
- Project-level issues and decisions are visible in every scope and refresh
  after a write; activity entries render readable action, time, actor, target
  and reason instead of `[object Object]`.
- Localized `YYYY-MM-DD HH:mm` dates, Chinese validation messages for required
  fields and enum values, and localization for common engine errors.
- Artifact candidates are limited to the current task/version/attempt; failed
  or superseded artifacts no longer appear as submittable results.
- Read-only mode explains the human-decision exception; downloads report the
  file name and byte count; delivery records and counts are consistent.

## [0.4.0] - 2026-11-05

### Changed

- Replaced the previous multi-panel workbench with four navigation tabs
  (Overview, Work, Delivery, Records), a stage spine, grouped work items and a
  focused "what needs you" path. Existing engine, storage and permission
  contracts were retained.

## [0.3.0] - 2026-11-05

### Changed

- Reworked the project overview for ordinary users: project-wide status and
  counts, real task acceptance, planned deliverables, visible stage progress,
  colored board/list views and direct access to delivered results.

## [0.2.1] - 2026-11-04

### Changed

- Refined the workbench after product-manager and UI-designer review:
  clearer hierarchy, reduced duplicated content, friendlier colors and more
  legible progress and result entry points.

## [0.2.0] - 2026-11-04

### Changed

- Added card and board views, independent appearance settings, and HOME-based
  project storage with explicit inspection/import of 0.1.1 legacy data.

## [0.1.1] - 2026-11-03

### Added

- Initial complete Keystone workflow: requirements, stories, tasks, stages,
  evidence, reports, human checkpoints, native expert dispatch, workspace and
  integration checks, delivery registration and legacy snapshot import.

## [0.1.0] - 2026-11-03

### Added

- First packaged plugin skeleton with the host service, SQLite persistence,
  client workbench and the `keystone` command/tool surface.
