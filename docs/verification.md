# Keystone 验证记录

本文先记录未发布的 C/D 设计与 Flow、Phase B Insight UI、Phase A4 insight 投影、Phase A3 语义关系、Phase A2 验收项身份和 Phase A1 事件日志，再保留 1.0.0 草案与 0.4.2 的历史证据。

> 1.0.0 是未发布的草案标签，不是正式版本；没有 `v1.0.0` tag 或 GitHub Release。当前版本为 0.10.7；发行状态以对应 GitHub Release 为准。

## DSH 上游版本自动验证

`engines.dsh` 声明安装范围；`scripts/dsh-verified-versions.json` 单独记录通过宿主实装检查的 DSH 精确版本，初始条目 `0.3.0-rc.1` 的证据见下节。自动巡检和手动指定版本都用这个记录判断是否需要验证。范围内未验证的版本运行现有门禁，但不修改范围。合约检查、测试、隔离 Web profile 安装与配置检查全部成功后，才在待人工合并的 PR 中登记版本；失败则走诊断流程，不登记。已通过且基线、候选文件均未变化的开放 PR 不改提交。

这份记录是对应候选的历史实装证据，不表示每次 Keystone 提交都在所有已记录版本上重跑，也不覆盖桌面渲染或真实模型调用。

## 2026-12-29 DSH 0.4.0-rc.1 隔离 Desktop Electron 验收与修复复验（`fix/dsh-040-qa-fixes`）

基线 `4ebb6a5`，分支 `fix/dsh-040-qa-fixes`。范围：`package.json` / `package-lock.json`（`engines.dsh: ">=0.2.2-alpha.2 <0.4.1-0"`，`test`/`verify` 统一为 `node --test test/*.js`）、`src/service.js`（DSH 0.4 `workspaceRegistry.environments.mainDirectory` 解析）、`client.src.js` / `client.js`（`QuickstartDialog` `Escape` 守卫、`panelRef.focus({ preventScroll: true })`、`choose()` 复位 `scrollTop`、`.ks-root { scroll-padding-top: 64px }`、`document.head` 样式表挂载与卸载清理）、`scripts/check.mjs`、`test/{client-data,client-workbench,dsh-023-compat,dsh-030-compat,service}.test.js`、`README.md` 与 `docs/{compatibility,verification}.md`。

- **源码与自动化测试（Node `v22.22.3`）**：
  - `npm run build:client && node scripts/build-client.mjs --check` 通过（`client.js`，`723,019` bytes，`renderer: native-svg`）。
  - `npm run verify`（`node scripts/check.mjs && node --test test/*.js`）通过（23 个入口/模块、双语键 1:1、零硬编码色值、SVG 安全与 manifest；非 DOM 集 `561/561` 通过；含本地 React+`linkedom` 的 `node --test test/client-workbench.test.js` **113/113 通过、0 跳过**）；`npm pack --dry-run --ignore-scripts`（白名单 **33 成员**，`424.0 kB`）与 `git diff --check` 通过。
- **隔离 Desktop Electron 实装与视觉复验（`dsh-desktop-qa`，DSH Desktop `0.4.0-rc.1-925d291`，Xvfb `1280×820`）**：
  - 在独立隔离 `DSH_HOME` / `electron-user-data` 中同场离线安装 `@catwithoutear/dsh-prompt-assist@1.4.1`、`dsh-keystone@0.10.7`（修复归档 SHA-256 `c45b28391846561864957a11ab2994cb641d08b7befbc3fa1230de297b15e249`）与 `dsh-redmine@0.2.8`，全程未触碰 `~/.dsh`。
  - 实测工程目录筛选、新建工程弹窗与 `Escape` 关闭、进入种子工程时 `scrollTop === 0` 且 `.ks-tabs`（`top: 277.6 > 101`）与自动推进条（`top: 375.0 > 101`）无吸顶栏裁切；洞察依赖图真鼠点击展开与收起（`15 → 17 → 15` 节点）正常；设置页 23 个席位/专员下拉框渲染正常；`document.head` 挂载 `dsh-keystone-entry-styles` 与 `dsh-keystone-workbench-styles`，组件树 `inlineStylesInsideKsRoot === 0`，输入栏 ARIA 快照零 `.ks-shortcut{` 源码泄漏；亮/暗双主题均满足 `docOverflow === 0`、渲染器 `errors`/`console` 为空。
- **未覆盖与明确边界**：
  - 真实模型子代理执行与日常 `~/.dsh` 热升级未在本次隔离无凭据验收中运行；隔离 Desktop 实装证据来自本机 `dsh-desktop-qa`，GitHub Actions 仅覆盖 Node 22/24 静态检查与单元测试。

## 2026-12-13 v0.10.7 DeepSeek Harness 0.3.0-rc.1 兼容与双插件同场实装验证（`feat/compat-dsh-0.3.0-rc.1`）

基线 `35ecec4`（`v0.10.6`），分支 `feat/compat-dsh-0.3.0-rc.1`。范围：`src/delegation.js`（兼容 DSH `0.3.0-rc.1` 声明式 `continuable: true` / `inheritsParentContext` `SubagentProvider` 并保留 `0.2.2`–`0.2.3-alpha.4` 的 `prepareContinuable()` 回退）、`package.json` / `package-lock.json`（`0.10.7`，`engines.dsh: ">=0.2.2-alpha.2 <0.3.1-0"`）、`scripts/check.mjs`、`scripts/sync-dsh-version.mjs`、`.github/workflows/dsh-upstream-sync.yml`、`test/{host-fixtures,dsh-023-compat.test,dsh-030-compat.test}.js`、`README.md`、`docs/{compatibility,verification}.md` 与 `CHANGELOG.md`。

- **源码与自动化测试（Node `v24.24.0` / npm `11.21.3`）**：
  - `node scripts/build-client.mjs --check` 与 `node scripts/check.mjs`（23 入口/模块、双语 1:1、零硬编码颜色字面量、SVG 安全与 manifest 白名单）全部通过。
  - `node --test test/*.js` 共 **592 项：555 通过、0 失败、0 取消、37 跳过**（含 4 项新增 DSH `0.3.0-rc.1` 声明式 `continuable` 委派守卫回归单测；37 项跳过为未安装可选 `linkedom`/`react` devDependencies 的 DOM 挂载探针）。
  - `npm pack --dry-run --ignore-scripts`（白名单 **33 成员**，零运行时第三方依赖、零生命周期钩子）与 `git diff --check` 通过。
- **真实 `@deepseek-ai/dsh@0.3.0-rc.1` 宿主实装与无头浏览器 E2E（Node `v24.24.0` / `pnpm 12.29.0` / Playwright `1.60.0` Firefox `150.0.2`）**：
  - 在独立隔离 `DSH_HOME` 中通过 `dsh plugin --profile web add` 同时离线安装 `@catwithoutear/dsh-prompt-assist-1.4.0.tgz` 与 `dsh-keystone-0.10.7.tgz`（无任何 exact-version exemption），`pnpm` 锁文件供应链检查与 `dsh --profile web --dump-config` 校验均退出码 `0`。
  - 启动真实 `dsh --profile web` 宿主执行 Playwright E2E 与截图核查（1440×1000）：会话输入框快捷按钮、会话视图行 `Keystone` 页签、左侧全局 `Keystone` 面板、`POST /api/keystone/action`（`requestBody: 'buffered'`）实时模型目录抓取与 **Settings → Keystone**（`Swarm seats` + 5 角色 `Stage Specialist Roster`，实测渲染 `DSH catalog: 1 providers · 1 models · 5 presets` 与 `Inherit host default · Mock / Mock 1`）均满足 `docOverflow <= 0`、`pageErrors: []`，宿主日志零 `deprecated` 警告、零 `TypeError`、零 `INFRASTRUCTURE_ERROR`。
- **未覆盖与明确边界**：
  - 本机 Electron/GTK 桌面原生窗口外壳与真实外部大模型 API 全链路执行未在本次无凭据沙箱中重复运行。

## 2026-12-01 v0.8.1 发版门禁验证（`chore/release-v0.8.1`）

基线 `266a2eb`，发布分支 `chore/release-v0.8.1`（`.worktree/chore/release-v0.8.1`）。范围仅版本与发布记录：`package.json` / `package-lock.json`（`0.8.1`）、`CHANGELOG.md`（合并 `[Unreleased]` 并补充本次 8 项用户可见修复为 `## [0.8.1] - 2026-12-01` 且清空 `[Unreleased]`）、`README.md`、`AGENTS.md` 与本文件。

- **自动化门禁（本地 & 离线容器）**：
  - 本机 Node `v22.22.3`：`node scripts/build-client.mjs --check`、`node scripts/check.mjs`（20 入口/模块、双语 1:1、零颜色字面量、SVG 安全与 manifest）、`npm pack --dry-run --ignore-scripts`（白名单 **30 成员**，零运行时与构建期第三方依赖）、`git diff --check origin/main...HEAD` 全通过；`node --test test/*.js` 共 **630 项：630 通过、0 失败、0 取消、0 跳过**。
  - 离线 Node 24 容器（`node:24-bookworm`，`--network=none --read-only`）：`node scripts/build-client.mjs --check && node scripts/check.mjs && node --test test/*.js` 共 **564 项：527 通过、0 失败、0 取消、37 跳过**（容器未装可选 `linkedom`/`react` devDependencies，对应 DOM 挂载用例跳过）。
- **精确 desktop 隔离门禁（本地，不依赖 GitHub Actions）**：
  - 镜像 `dsh-keystone-verify:0.2.2-rc.3-current`（ID `sha256:c83ff7010c019ba455b803a2845a359abb5daf0b2f7c498ad86c309ead9cd14c`，`dsh 0.2.2-rc.3` / `@deepseek-ai/dsh-desktop-runtime 0.2.2-rc.3` / Node `v24.22.3`）。
  - 在 `--network=none --read-only` 容器离线安装 `dsh-keystone-0.8.1.tgz`（`367,750` bytes，SHA-256 `2f20b1a4496a8ee78e6c6276b1f574df7768ab31d630e7975578c3a7e6e563d5`，无 exact-version exemption），`pnpm v10.34.9` 离线安装退出码 `0`。
  - `agent-browser` 无头 Chromium 巡检（`.cache/verify-release-0.8.1/ui-out/`）退出码 `0`：`ok: true`、`noG6Global: true`、`pageErrors: ""`；1440 亮/暗与 390 窄屏均满足 `docOverflow === 0`、`rootOverflow === 0`、`overflow: []`、`overlaps: []`；实测总览流水线/Tab 滑块（`109px`）、抽屉（`520px`）、`Cmd/Ctrl+K` 面板（`29` 项、`exposesUserOnly: false`）、证据顺序（`hostAboveArtifact: true`）、安全 SVG 画布与对比（全走受控 `blob:`）、原生 SVG 依赖图真鼠点击展开/收起（`20 -> 21 -> 20`）、覆盖健康条与执行泳道，并人工核查渲染截图；宿主日志无 `TypeError`/`is not a function`/`INFRASTRUCTURE_ERROR`/`WORKSPACE_MISMATCH`/`drainChildren`/`roots is not` 错误。
- **未覆盖与明确边界**：
  - 宿主机真实 Electron/GTK 原生窗口进程、本机日常 `~/.dsh` 热升级尚未执行；
  - 本次 `0.8.1` 归档包本身未重新执行真实大模型端到端实跑（前序分支代码态归档 `be8d742b...` 已在 `dsh-keystone-e2e:0.2.2-rc.3-local` 上完成一次 DeepSeek 真实模型全链路实跑并独立校验 SQLite/SHA-256/`view=diff`）；此桌面门禁在本地隔离镜像执行，GitHub Actions 不覆盖 desktop 渲染。

## 2026-12-01 工作台体验全面升级与零依赖原生 SVG 图谱（`feat/workbench-ui-upgrade`，未合并）

基线 `eb6e41b`，工作分支 `feat/workbench-ui-upgrade`（`.worktree/feat/workbench-ui-upgrade`）。范围：`package.json`（移除 `@antv/g6` 与 `esbuild`）、`THIRD_PARTY_NOTICES.md`、`scripts/build-client.mjs`（纯 Node 构建）、`scripts/check.mjs`（移除 `g6` 标记，校验 `native-svg`）、`src/{contracts,git,service,tools}.js`（`fileStats` 与白名单单文件 `view=diff`）、`client.src.js` / 生成物 `client.js`（`589,297` bytes，较前序 `1,956,652` bytes 下降约 70%；含 4 列折行宽 DAG 布局与 `.ks-tabpanel` 焦点外框消除）、`locale/{en,zh}.json`（新增 61 键严格 1:1 平衡）、`test/{client-data,client-workbench,contracts,git,service}.test.js`、`test/browser/insight-graph-click.mjs`、`README.md`、`docs/{architecture,usage,verification}.md`、`CHANGELOG.md` 与 `.changes/keystone-workbench-ui-upgrade/`。

- **源码与自动化测试（本机 Node `v22.22.3`，最终修复后状态）**：
  - `npm run build:client && node scripts/build-client.mjs --check` 通过（输出 `589297 bytes, renderer: native-svg`）。
  - `node scripts/check.mjs` 通过（20 个入口/模块、双语 1:1、零颜色字面量、禁止全局注入/`iframe`、原始 SVG 安全与 `package.json` manifest/白名单）。
  - `node --test test/*.js` 共 **623 项：623 通过、0 失败、0 取消、0 跳过**（含实时 SQLite、临时 Git worktree、受控替身、`linkedom` + React DOM 挂载以及 `linkedom` `DOMParser` SVG 清洗测试；真实桌面 Electron 窗口与真实模型端到端不在单元测试覆盖内）。
  - `node --check test/browser/insight-graph-click.mjs` 通过（语法检查通过；实际鼠标点击在下方 `agent-browser` 无头 Chromium 容器中完成覆盖）。
- **离线 Node 24 容器测试（`node:24-bookworm`，`--network=none --read-only`）**：
  - 针对最新 `.worktree/feat/workbench-ui-upgrade` 执行 `build-client.mjs --check`、`check.mjs` 与 `node --test test/*.js`，共 **557 项：524 通过、0 失败、0 取消、33 跳过**（容器未装可选 `linkedom`/`react` devDependencies，对应 DOM 挂载用例按约定跳过）。
- **隔离运行与 Chrome/Chromium UI 渲染（`dsh-keystone-verify:0.2.2-rc.3-current`，`dsh 0.2.2-rc.3` / `@deepseek-ai/dsh-desktop-runtime 0.2.2-rc.3`，Node `v24.22.3`，`--network=none --read-only`）**：
  - 安装归档 SHA-256 `4e16f6b8a28f80a3a222438d5688d97c157a3ece554f1790f4400ed7a9303131`（`364,979` bytes，30 个白名单成员），种子注入 2-Story + SVG 设计图 + 语义关系 + 待确认检查点后由 `agent-browser` 无头 Chromium 完整巡检并人工核查截图：
  - 返回 `ok: true`、`noG6Global: true`、`pageErrors: ""`；1440 Light/Dark 与 390 窄屏均满足 `docOverflow: 0`、`rootOverflow: 0`、`overflow: []`、`overlaps: []`；`Overview` 页签底部滑块（`109px`）与 `.ks-tabpanel` 无焦点黑框；`SlideOverDrawer`（`520px`）与 `Cmd/Ctrl+K` `CommandPalette`（`29` 项、`exposesUserOnly: false`）支持 `Escape` 关闭；`Evidence` 宿主检查居前；`Design` `DiagramCanvas` 与对比视图全走受控 `blob:` SVG；原生 SVG 依赖图真鼠点击展开/收起（`20 -> 21 -> 20` 节点、`2` 个 Combo、`21` 条边、Minimap、4 列折行与 `Escape` 退出全屏）；`Traceability` 健康条与 `Timeline` 执行泳道（`laneCount: 1, barCount: 1`）渲染正常。
- **隔离真实大模型端到端验证（`dsh-keystone-e2e:0.2.2-rc.3-local`，DeepSeek API，`--env-file` 注入）**：
  - 基于前序归档 SHA-256 `be8d742ba2ace85a5fb6a49d4f7783e82faba75298110f3baec9ea3e522eef5b`（`364,831` bytes）运行，随后的客户端 CSS 焦点外框与 DAG 折行打磨未改动 Host/engine/git/runtime 逻辑。
  - `HEADLESS_EXIT=0`；自动推进创建 `requirement-0d328cb2-997e-4fca-84d3-9f1756e6a547`（`revision: 14`）与 Git worktree，完成子代理执行（`attempt-703b4493-bc2a-462a-8b7d-c13bec63170c`）、`host_run` 验证（`node --test math.test.js` `exitCode: 0`、`timedOut: false`、`outputSha256: 69c59314005397968a5f3b01c753d8b48799d3519219153f2b97879393738552` 与 proof 文件一致）、独立 Diff 审阅通过全部 3 项条件、任务 `accepted`、阶段停在 `waiting_confirmation` 并将 `checkpoint-99a89761-bb5c-48e1-abad-a397d8d6fe92` 保持 `pending`（`USER_ONLY` 边界完整）；独立复核 SQLite/仓库测试 2/2 通过、`fileStats` 为 `math.js`（+4/-0）与 `math.test.js`（+5/-1）、单文件 `view=diff` 正确返回且 `../escape.js` 越界拒绝（`NOT_FOUND`）。
- **独立只读复审与处置（`.changes/keystone-workbench-ui-upgrade/reviews/workbench-ui-upgrade-review.md`）**：
  - 由独立只读 `research` 子代理完成对抗性安全与合同复审（验证 `USER_ONLY`、`CommandPalette`、无伪造百分比/开放泳道、零硬编码色值等不变量无违规，并提出 **3 个 P1、2 个 P2、3 个 P3** 缺陷）：
    - **P1 闭合**：加固 `sanitizeSvgMarkup`（阻断 `<!DOCTYPE`/`<!ENTITY`、`attr.localName` 跨命名空间前缀如 `xl:href`、修复 `data:text/html` 正则、CSS 注释/转义解码、`fill`/`filter`/`clip-path`/`mask` 属性级 `url(...)`/`image-set(...)` 清洗与 `linkedom` `DOMParser` 双分支单测）；修复 `DesignRenderCompare` 卸载/切换竞态与 Blob URL 泄漏；修复 `src/git.js`（`-c core.quotePath=false` + `-z` NUL 解析与重命名处理）及 `unquoteGitPath` 对非 ASCII/特殊文件名支持。
    - **P2 闭合**：修复 `CheckpointEvidencePacket` `req?.revision` 切换未中断单文件请求与抽屉/内联 `domId` 冲突；修复 `ArtifactFile` 重复预览视觉 Blob URL 释放；修复 `SlideOverDrawer`/`TasksView`/`CommandPalette`/`DiagramCanvas`/`InsightDependencies` 键盘 `Escape` 叠层、Tab 焦点陷阱、`data.pending` 锁定态禁开 `Cmd/Ctrl+K`、`.is-fullscreen` 隔离、`showGraph` 自适应触发、非被动 `wheel` 监听及 `window.setTimeout` VM 兼容。
    - **P3 闭合**：补齐 `src/tools.js` `QUERY_PARAMETERS` 与 `toolRequest` 的 `path`/`workspaceId` 参数、`src/service.js` 未绑定工作区 Story 按 `path` 查 diff 返回 `NOT_FOUND`、区分 `implements` 节点层级与 `contract_with` 对等高亮集合、3 列边表排版及 `computeSwimlaneModel` 精确 `maxMs`，并补全全部对应单测与 DOM 挂载测试。
- **未覆盖与明确边界**：
  - 宿主机真实桌面 Electron / GTK 原生窗口渲染与交互尚未执行；
  - 宿主机真实 `~/.dsh` 用户 profile 的插件升级、挂载及 `main` 分支合入尚未执行（刻意隔离保护）。

## 2026-12-01 v0.8.0 发版门禁验证（`chore/release-v0.8.0`）

基线 `18ab26a`，发布分支 `chore/release-v0.8.0`（`.worktree/chore/release-v0.8.0`）。范围仅版本与发布记录：`package.json` / `package-lock.json`（`0.8.0`）、`CHANGELOG.md`（合并 `[Unreleased]` 为 `## [0.8.0] - 2026-12-01` 并清空 `[Unreleased]`）、`README.md`、`AGENTS.md` 与本文件。

- **自动化门禁**：
  - 本机 Node 22.22.3：`node scripts/check.mjs`（20 入口/模块、双语 1:1、零颜色字面量、SVG 与 manifest）、`npm pack --dry-run --ignore-scripts`（30 成员，内容与 `files` 白名单一致）、`git diff --check origin/main...HEAD` 全通过；`node --test test/*.js` 共 **546 项：515 通过、0 失败、31 跳过**（跳过项为缺省可选 DOM 依赖的 `mountTest`）。
  - Node 24 隔离离线容器（`node:24-bookworm`，`v24.22.3`，`--network=none --read-only`）：`node scripts/check.mjs && node --test test/*.js` 共 **546 项：515 通过、0 失败、31 跳过**。
- **精确 desktop 隔离门禁（本地）**：
  - 镜像 `dsh-keystone-verify:0.2.2-rc.3-current`（ID `sha256:c83ff7010c019ba455b803a2845a359abb5daf0b2f7c498ad86c309ead9cd14c`，`dsh 0.2.2-rc.3` / `@deepseek-ai/dsh-desktop-runtime 0.2.2-rc.3` / Node `v24.22.3`）。
  - 在 `--network=none --read-only` 容器离线安装 `dsh-keystone-0.8.0.tgz`（SHA-256 `f85aa1d295954c43b1b4743711386a54548d9e891fbf20f15d967072254a2021`，无 exact-version exemption），`dsh plugin --profile web add --offline --ignore-scripts` 退出码 `0`。
  - Chromium/`agent-browser`（输出目录 `.cache/verify-release-0.8.0/ui-out/`）：`ui-result.json` `ok: true`；Overview 1440 亮/暗及 390×844（38px `.ks-readiness-status`、5 步流水线胶囊 `Provision/Execute/Host verify/Review/Checkpoint`）、Delivery → Results（`hostAboveArtifact: true`、`Host verified 1 / 1`、非 primary 下载按钮）、Records → Updates（`Checkpoint review packet` + 快捷 `Approve checkpoint` / `Request changes` 与预填弹窗）均 `docOverflow === 0`、`rootOverflow === 0`、无组件重叠、无 `pageErrors`、宿主日志无兼容/运行时错误；未改动宿主机 `~/.dsh`。
- **未覆盖**：宿主机真实 Electron/GTK 窗口进程、本机日常 `~/.dsh` 热升级、v0.8.0 归档包上的真实模型实跑（前序代码态 `feat/keystone-autopilot-gate` 已完成一次 `deepseek-flash` 端到端实跑）与 `linkedom` 挂载测试；此桌面门禁在本地隔离镜像执行，不由 GitHub Actions 重建。

## 2026-12-01 工作台层次重塑、5 步推进条与审阅台升级（`feat/ui-cockpit-polish`，未发布）

基线 `381ff6c`，工作分支 `feat/ui-cockpit-polish`（`.worktree/feat/ui-cockpit-polish`）。范围：`client.src.js` / 生成物 `client.js`（`1956652` bytes，仍固定 `@antv/g6 5.1.1`）、`locale/{en,zh}.json`（新增 22 键严格 1:1 平衡）、`test/client-data.test.js`、`test/client-workbench.test.js`、`docs/usage.md`、`CHANGELOG.md` 与 `.changes/keystone-ui-cockpit-polish/`。

- **源码与测试**：
  - 本机 Node 22.22.3 工作树（独立复审修复后最终态）：`npm run build:client`、`node scripts/build-client.mjs --check`、`node scripts/check.mjs`（20 入口/模块、双语平衡、零颜色字面量、SVG 安全与 manifest）、`npm pack --dry-run --cache /tmp/npm-cache --ignore-scripts`（30 发行成员）与 `git diff --check origin/main...HEAD` 全通过；`node --test test/*.js` 共 **546 项：515 通过、0 失败、31 跳过**（31 项跳过均为缺少可选 `react`/`react-dom`/`linkedom` 依赖的 `mountTest` 基线跳过）。
  - Node 24 隔离离线容器（`node:24-bookworm`，`v24.22.3`，`--network=none --read-only`）：只读挂载工作树运行 `node scripts/check.mjs && node --test test/*.js`，**546 项：515 通过、0 失败、31 跳过**。
- **隔离 profile 实装与桌面运行时容器渲染**（`dsh-keystone-verify:0.2.2-rc.3-current`，`dsh 0.2.2-rc.3` / `@deepseek-ai/dsh-desktop-runtime 0.2.2-rc.3` / Node `v24.22.3` / `--network=none --read-only`）：
  - 最终归档（SHA-256 `3a74a11f2103428d396a21e05ab8eadec03c40d02913c027bed62ad29f863815`，30 成员）通过 `dsh plugin --profile web add --offline --ignore-scripts /bundle/keystone.tgz` 安装成功。
  - Chromium/`agent-browser` 实渲染与人工截图核查（`.cache/verify-ui-cockpit/ui-out/`）：
    - Overview（1440 亮/暗、390×844 窄屏）：`.ks-readiness-status` 收敛为 38px 单行状态栏，`About readiness` 默认收起；`LeaderContinue` 横幅操作按钮保持单行右对齐；`AutopilotBar` 渲染 5 步真实流水线胶囊（`Provision / Execute / Host verify / Review / Checkpoint` + 无障碍 `.ks-sr-only` 状态文本）；`docOverflow === 0`、`rootOverflow === 0`、无组件重叠。
    - Delivery → Results（`EvidenceView`）：有验证记录时前置展示验证区，`.ks-verification-card.is-host-proof`（`node-smoke` exit `0`）位于产物卡上方（`top: 383 < 941`），header 显示 `Host verified 1 / 1` 徽章；`Download original file` 使用次按钮权重（非 `.primary`）。
    - Records → Updates（`ReportsView` + `CheckpointEvidencePacket`）：同卡展示 `Stage tasks: 1 / 1 accepted`、`Host-verified checks: 1/1 passed` 与 `node-smoke` 明细；主按钮 `Approve checkpoint` 与次按钮 `Request changes` 点击后打开精确锁定 `checkpointId`/`reportId`/`reportVersion` 并预选对应决策的 `USER_ONLY` `checkpoint_decide` 弹窗；Diff 文件芯片、主题变量着色的 Unified Diff 分类行、溢出/截断与状态边界另由 `test/client-workbench.test.js` 探针验证（容器内无 `git` CLI，容器内 `view=diff` 返回无绑定 Git diff）。
    - `pageErrors` 为空，未修改宿主机 `~/.dsh`。
- **独立复审**：
  - 由 `Independent UI & Contracts Reviewer`（只读 `research` 子代理）完成独立审阅，共报告 2 P1、5 P2、2 P3；全部已在最终提交前修复（含 `scope` 隔离 `conductor` 轨迹与旧版本验证、取消 Story 排除、diff hunk 内 `+++`/`---` 误判、5 步流水线无障碍标签、`ReportsView` 多条目投影查找、当前版本 `hostGateBadge` 口径、`ks-readiness-status` 展开换行与完整边界单测），详情见 `.changes/keystone-ui-cockpit-polish/reviews/independent-review.md`。
- **未覆盖**：宿主机真实 Electron/GTK desktop 窗口进程、本机日常 `~/.dsh` profile 热升级、容器内真实 `git diff` 渲染（受限于 `dsh-keystone-verify` 无 `git` 二进制，diff 分类由 `client-data.test.js` 与 `client-workbench.test.js` 覆盖）以及 `linkedom` 全套 DOM 挂载回归。

## 2026-11-30 零维护税、宿主实跑门禁与自动推进到确认点（`feat/keystone-autopilot-gate`，未发布）

基线 `63e2d25`，工作分支 `feat/keystone-autopilot-gate`（`.worktree/feat/keystone-autopilot-gate`）。范围：`src/verifier.js`、`src/conductor.js`、`src/git.js`（`provisionWorkspace` / `captureWorkspaceDiff` / `isStrictOrEqualAncestor`）、`src/engine.js`（`report_stage` 缺省自动收集、`conclude_stage`、`provision_workspace`、`_record_host_verification`、`_settle_attempt` 原子快进工作区 HEAD）、`src/runtime.js`（零记账提示词、diff 捕获、`runReadOnlyPrompt`）、`src/service.js`、`src/tools.js`、`client.src.js` / `client.js` / `locale/{en,zh}.json`（概览 `AutopilotBar`、`hostProof` 展示、`CheckpointEvidencePacket`）。

- **源码与测试**：
  - 本机 Node 22.22.3 工作树（多视角复审修复后最终态）：`npm run build:client`（`client.js` 1935228 bytes，`@antv/g6 5.1.1`）、`node scripts/build-client.mjs --check`、`node scripts/check.mjs`（20 入口/模块、双语平衡、SVG 与 manifest）、`npm pack --dry-run --cache /tmp/npm-cache --ignore-scripts`（30 个发行成员）、`git diff --check origin/main...HEAD` 全通过；`node --test test/*.js` 共 **538 项：507 通过、0 失败、31 跳过**（31 项跳过为 `test/client-workbench.test.js` 在无可选 DOM 包时的 `mountTest` 基线跳过），`test/verifier.test.js`（10 项）与 `test/conductor.test.js`（6 项）全通过。测试使用真实 SQLite、文件系统、子进程执行及临时 Git worktree，原生子会话与 Diff Reviewer 边界在夹具中受控替身驱动。
  - Node 24 隔离离线容器（`node:24-bookworm`，`v24.22.3`，`git 2.39.5`，`--network=none --read-only`）：只读拷贝修复后工作树并运行 `node scripts/check.mjs` 与 `node --test test/*.js`，**538 项：507 通过、0 失败、31 跳过**（跳过项同样为缺失可选 DOM 依赖的 `mountTest`），确认 `node:sqlite` 与全部合同/状态机/verifier/conductor 回归测试在 Node 24 下通过。
- **隔离 profile 实装与桌面运行时容器渲染**（`dsh-keystone-verify:0.2.2-rc.3-current`，`dsh 0.2.2-rc.3` / `@deepseek-ai/dsh-desktop-runtime 0.2.2-rc.3` / Node `v24.22.3` / `--network=none --read-only`）：
  - 复审修复后重打归档（SHA-256 `17987f6d30ded5c819231e8b1bf10e333b443e4b4886743d475e4eabdf1b5a5e`，30 成员）在独立 `DSH_HOME` 中通过 `dsh plugin --profile web add --offline --ignore-scripts /bundle/keystone.tgz` 实装成功（未触碰宿主机 `~/.dsh`；此前初版 `1c5ad472…` 同流程亦通过）。
  - 通过真实 `runHostVerification` + `review_task` + `conclude_stage` 写入带 `host_run` 凭据与待确认检查点的样例工程后启动 `dsh web`，使用 Chromium/`agent-browser` 检查：
    - Overview（1440 亮/暗主题及 390×844 窄屏）正常渲染 `AutopilotBar`（`.ks-autopilot-bar`），`scrollWidth == clientWidth`（0 溢出、0 重叠）；当前查看会话非工程负责人时操作按钮保持禁用。
    - Delivery → Results（`EvidenceView`）渲染 `Basis: Host verified — Runtime`、`.ks-proof-line`（命令/参数、退出码 `0`、`Clean`、耗时）及带 SHA-256 摘要的 `verification.evidence`（完整 `hostProof` 位于展开后的技术详情）。
    - Records → Updates（`ReportsView`）在待确认检查点卡片内渲染 `Checkpoint review packet`（`Host-verified checks: 1/1 passed` 与 Git diff 状态）及人工确认按钮。
    - 控制台页面错误（`pageErrors`）为空，宿主日志无 `TypeError`/`is not a function`/`INFRASTRUCTURE_ERROR`/`drainChildren`/`roots is not` 报错（`ui-result.json` `ok: true`）。
- **真实模型端到端 `autopilot` 隔离实跑**（临时容器 `node:24-bookworm` + `0.2.2-rc.3` 运行时，独立 `DSH_HOME`，临时 Git 仓库 `/tmp/e2e-repo`，模型 `deepseek-flash`，对应修复前候选包 SHA-256 `1c5ad472…`，仅此容器允许网络访问模型 API）：
  - `dsh plugin --profile headless add --offline --ignore-scripts /bundle/keystone.tgz` 安装成功；`dsh --profile headless` 退出码 `0`。
  - 根会话完成 `create_requirement`（`selected_stages` 检查点设在 `implementation`）→ `add_story` → `conclude_stage(scope)` → `skip_stage(design)` → `provision_workspace`（创建真实 worktree `.worktree/keystone/f08e2b3d-…`，分支 `keystone/f08e2b3d-446a-9c23-f12ee87c4a9a`）→ `add_task`（声明 `verifyCommands: [{ label: "math unit tests", command: "node --test math.test.js" }]`）→ 调用 `keystone_run` `autopilot`（`mode: "until_checkpoint"`）。
  - 实跑结果（经容器内独立脚本查验 `keystone.sqlite`、磁盘输出与 worktree）：
    - 零维护税子会话（`attempt-0793cb63-107f-41de-9fad-6bbbd25ef67c`）在 worktree 内完成 `math.js` 与 `math.test.js` 修改并提交，主检出保持未修改；`gitSnapshot` 捕获 `changedFiles: ["math.js", "math.test.js"]`、`stat` 与 diff 文件。
    - 宿主实跑门禁（`host_run`）真实执行 `node --test math.test.js`：`exitCode: 0`、`timedOut: false`、`durationMs: 184`、锚定 `gitHead: be879eb6ef3cd4898dabb60e4fe2b74fda045ea2`，磁盘 proof JSON（840 bytes）SHA-256 独立校验一致（`17957e4288cc62f0f066ee2f6292b48ad3d662cb35b35bc742264b1c19feb5aa`）。
    - 隔离只读 Diff Reviewer 返回结构化 `accepted`，三条验收/质量标准均记为 `basis: "review", result: "passed"`，任务状态为 `accepted`。
    - 阶段自动 `conclude_stage` 并停在 `stopReason: "waiting_checkpoint"`，产生待人工确认的 `checkpoint-7d5d9ffb-4e3d-456f-aacd-689133ab849f`（`decision: "pending"`，未越权调用 `checkpoint_decide`）。
    - 容器内独立运行 worktree 的 `node --test math.test.js` 2/2 通过，导入 `math.js` 验证 `add(2, 3) === 5`、`multiply(6, 7) === 42`。
- **独立复审与 PR 多视角复审**：
  - 首轮 `research` 子代理复审解决 1 P0、2 P1、3 P2、5 P3（`.changes/keystone-autopilot-gate/reviews/independent-review.md`）。
  - PR #44 合并前两路并行多视角复审（Code-Only + UI/Contracts/Docs）定位并修复全部 7 P1、13 P2 与主要 P3（已提交 worktree diff 基线、多 Story 依赖编排与 `needsReassessment` 完成、`validation` `story.verifyCommands` 去重防死循环、`STALE_REVISION` 重试、归档/无效目标前置校验、>1 MiB diff 截断、`runReadOnlyPrompt` 生命周期、`service.wait()` 忽略同 revision `notify()`、`tools.js` 128 KiB 裁剪、UI `AutopilotBar` 轮询/停止权限/`_record_host_verification` 双语/doc 对齐等），并补齐回归测试与 Node 22/24/`0.2.2-rc.3` UI 复验（`.changes/keystone-autopilot-gate/reviews/multi-lens-pr-review.md`）。
- **未覆盖**：宿主机真实 Electron/GTK desktop 窗口进程、本机日常 `~/.dsh` profile 上的热升级/迁移，以及多 Story 并发或高复杂度任务的真实模型压测。

## 2026-11-24 追踪体验三 Story 实现与容器渲染（未发布）

分支 `feat/tracking-experience`，基线 `109b17392b028bbbc534e7551064e94cca7dd37b`。范围是 S3 统一准入与阻塞解释、S2 可读事件与十五类定位、S1 Story 追踪总览；代码、独立审阅与真实容器渲染的证据都在 Keystone 与 `.changes/keystone-tracking-experience/`。

- 源码与测试：客户端六目标（`client.src.js`、生成的 `client.js`、中英文 locale、`test/client-data.test.js`、`test/client-workbench.test.js`）累计修改，其余 45 个上下文来源逐字节保护。本机 Node 22.22.3 下 `node --test test/*.js` **581 通过、0 失败、0 跳过**；`node scripts/build-client.mjs --check`、`node scripts/check.mjs`（18 入口）与 `git diff --check` 均通过。
- 干净检出模拟（排除 `node_modules/.git/.cache/dist`，不设 `NODE_PATH`）：`node --test test/*.js` 484 通过、0 失败、31 跳过；跳过全部是 `mountTest` 因可选依赖缺失而显式跳过的 DOM 用例，不是通过。CI 不安装 devDependencies，因此 CI 中这 31 项不执行，属已声明局限。
- 独立审阅：S1 完整深审给 READY_WITH_NOTES（0 个 P1/P2）、S1 r02 简化审阅给 0 个 P1/P2 并把两处修复判为最小、S1 r03 交付前增量复验给 PASS。S3 wait 分类补修、S2 P4B 代码各自有独立深审与复验；四个相关问题（对象型 entityType 崩溃、重新基准化丢草稿、只读 wait 误标未知、CI 静态导入阻断）均已修复并关闭。
- 真实渲染（隔离容器，不碰本机 profile）：镜像运行时与当前安装 `app.asar` 的 `dsh/` 子树逐字节相同（20675 文件，逐文件 SHA 清单再取 SHA 为 `8a56e22a…`）；离线安装 `dsh-keystone@0.7.6` 后驱动真实页面。证据见 `.changes/keystone-tracking-experience/reviews/materials/render-s1-r02/`：亮/暗首屏、820 宽、键盘焦点环、键盘展开、返回焦点、零任务工程。实测两个 Story 行分别显示 `1 / 2` 与 `0 / 1`，工程级问题不重复计入每个 Story，无横向溢出，零任务工程显示“—”而非 `0 / 0`，键盘 Enter 可展开/收起，返回后焦点精确回到 `ks-story-latest-*` 且无假提示。
- 390 窄屏已补取证：先前失败的原因是「新开 390 视口」时宿主切换移动布局并卸载面板，另有把屏幕外抽屉（`x=-280`）误判为遮挡。改为先 1440 打开面板再逐级缩小（900→800→760→720→680→600→480→390）后面板全程保留，实测 `scrollWidth == clientWidth == 390`、`.ks-root` 宽 390、Story 行四要素与四按钮可读、标题单行、按钮正常换行，暗色与展开态正常、控制台无错。证据为 `render-s1-r02/` 的 `narrow-390-*.png` 与 `narrow-390.log`（目录现 15 个文件）。
- 未覆盖：真实鼠标路径、Electron/GTK 窗口、真实模型、Node 24 业务测试与 CI 实跑、旧库导入、极限性能未验证。`render-s1-r01` 的截图带宿主“预览版说明/开始使用”遮罩，只作历史，不可用于色彩或窄屏结论。

## 2026-11-26 refresh_stage 与阶段完成死锁（未发布）

PR #42 合并为 `375bc5e4bc43d3ceed7079077fa4a502b04bebec`，随 0.7.6 归档安装到 desktop profile。

问题：阶段完成后补记证据会让阶段的 `contentVersion`/`evidenceVersion` 前进，`freshReport` 不再成立，`complete_story` 永久失败；`reopen_stage` 补救会递增 `iteration`，使该阶段既有产物全部失效。

新增 `refresh_stage`，三道前置：只对已完成且非 N/A 的阶段；只对已经过期的汇报（避免无意义改写 `reportId` 破坏跨 Story 里程碑依赖）；阶段内全部未取消任务仍须按当前输入验收，且阶段合同检查与全部当前验证仍须通过（已完成阶段不会再走 `assertStageExit`，不复用该闸门就会成为洗掉失败证据的通道）。

- 源码与测试：`src/engine.js` 抽出 `reportableArtifact` 谓词供 `report_stage` 与 `currentStageArtifacts` 共用（顺带修掉「任务登记的第二类必需成果被丢弃」）；`src/events.js` 增加 `report.refreshed`；两个 reason key 与 `action.refresh_stage` 中英本地化；报告技术详情展示 `refreshedFrom`。新增 6 个测试。本机 Node 22.22.3 下 `node --test test/*.js` **588 通过、0 失败、0 跳过**；`build-client --check`、`check.mjs`（18 入口）与 `git diff --check` 通过；CI Node 22/24 双绿。
- 独立审阅：首轮深审给 REJECT（1 个 P1 + 5 个 P2）。P1 是初版 `refresh_stage` 会把「当前仍失败的阶段验证」洗掉后放行 `complete_story`；返工后增量复验给 READY_WITH_NOTES，两处测试守护缺口（Story 标记不被连带清除、必需成果第二类被保留）已补。
- 运行时验证（安装后）：`refresh_stage` 出现在 readiness 动作列表；对汇报仍新鲜的阶段返回 `STALE_REPORT`，对缺少当前版本检查的阶段返回 `CHECK_FAILED`，均未误放行。
- 已知边界：`bind_workspace` 换绑基线与 `update_requirement` 基线变更属于「结论作废」，`refresh_stage` 一律返回 `DEPENDENCY_UNMET`，仍须 `reopen_stage` 重做。

### 未闭合：三个 Story 停在 active

为通过 `complete_story` 的工作区核对，三个 Story 曾 `bind_workspace` 到合并后的 `main`。`_bind_workspace` 在基线变化时执行 `story.version++` 并 `invalidateStories`，该 Story 全部未取消任务 `needsReassessment=true`，且 `submittedInputVersion.storyVersion` 停在旧值，于是 5/5、7/7、17/17 的已验收任务全部变为「不 current」。`acknowledge_task` 与 `submit_task` 都被已完成阶段的 `editableStage` 拒绝，`refresh_stage` 也按设计拒绝；唯一官方路径是 `reopen_stage` 后重做 29 个任务的产物登记。经用户决定，接受现状：代码已合并并安装，Keystone 记录停在「实施与验证阶段已完成、Story 未标记完成」。缺口登记为 `issue-867761aa`；先前的阶段证据失效死锁登记为 `issue-ec047c16`（已由 PR #42 修复）。

## 未发布：原生 Workflow / Team 委派接入

日期：2026-11-19。基线 `b49c9ab6a5c7ef884d2e3497da6ab10430082997`，工作分支 `feat/tracking-experience`。变更材料见[原生委派变更](../.changes/keystone-native-delegation/README.md)。此节保留前轮r03源码证据；随后用户明确授权的合并与首次实装另节记录，不改写当时的未覆盖项。

- 源码与测试：主代理在 D1/D2 与 R2-D3 修复、O-01 简化后的冻结 r03 源码上执行 `node scripts/check.mjs`，18 个入口/模块及合同检查通过；`node --test --test-reporter=spec test/*.js` **380 通过、0 失败、0 取消、0 跳过**，25.3 秒。原始 stdout/stderr、Node 版本和退出码保存在[unit-r03.json](../.changes/keystone-native-delegation/reviews/materials/unit-r03.json)，对应[源快照](../.changes/keystone-native-delegation/reviews/materials/implementation-r03-source.json)。node scripts/build-client.mjs --check 与 git diff --check 同轮通过。测试使用真实 SQLite、文件系统、临时 Git/责任互斥，原生模型、Workflow 与 Team 边界为受控替身。
- 验证重点：先预约责任、真实 run/task/child 回链、原 parent 权限与身份不可更换、幂等回执不能覆盖 live 后续身份；Workflow 首次创建前对 manager 已捕获的 cwd/父身份/pinned spawn 做公开 prepare 守卫，每条出口注销局部 provider；吞清理异常仍需双被动快照；Team CAS 不抢回人工变动、持久不明不重复创建；首次确定终态原子附待收尾通知，live 明确成功才清精确行、保留真诊断，cold 由当前负责人协调用户回原父会话处理。
- 独立审阅：首轮完整代码[深审](../.changes/keystone-native-delegation/reviews/implementation-deep-r01.md)提出并受控复现 D1/P1 目录漂移和 D2/P2 冷恢复 Team 悬挂；首轮356项通过不能替代审阅。独立[简化审阅](../.changes/keystone-native-delegation/reviews/implementation-simplification-r01.md)给出 O-01，已删除无消费者的输出组装，保留真实 child 输出/分类/清理守卫。原始 NOT_READY 和发现均保留；r02 复核确认 D1/D2 主体闭合，又复现 R2-D3/P2（合并诊断超64KiB把纯记账问题升级为停止清理失败）。最终修复让Engine/adapter共享UTF-8预算、原文保留历史，局部隔离确定终态后的记账失败；ASCII/中文/记账sink三项通过。相关保全文查询证据是 Service.handle 的真实业务原始返回，未验证HTTP传输层或任意Tool投影。原提出者[r03深审](../.changes/keystone-native-delegation/reviews/implementation-deep-r03.md)对D3有界READY_WITH_NOTES，独立[r03简化](../.changes/keystone-native-delegation/reviews/implementation-simplification-r03.md)确认新增块VERIFIED_KEEP；D1/D2主体由原提出者r02具名闭合。主代理已读报告/实际证据并接受完整首轮＋具名后续的组合；不把有界复核冒充全仓重审、用户验收或真实模型通过。
- 公开 API 证据：Host Inspect 以及当前安装 ASAR 的 subagent/workflow/Team 类型与实际调用顺序；这属于源码合同核对，不代表新插件已在该宿主执行，也不代表完整旧宿主矩阵已验证。客户端源码/生成物与依赖合同未改，本次不新增渲染结论。
- 工程事实：原追踪体验设计的独立深审和简化已补齐并由原提出者具名复核，Keystone revision32、design contentVersion10 的模板/独立检查为 `passed`（`review`）；阶段保持 `active`，3 Story planned、0 Task/attempt、没有 report/advance 或用户确认。本委派代码是独立变更，未实施 S1/S2/S3。
- 未覆盖：真实模型输出质量、当前 profile 安装/热应用、Desktop Electron 窗口、完整历史宿主矩阵及规模性能。冷恢复不自动覆盖旧 Team；旧历史 terminal 不回填 pending 诊断，原父会话不可恢复或 Team 关闭时保留可见人工责任。

## 2026-11-19 合并、首次实装与 caller scope 反馈（未发布）

代码PR34与设计材料PR35分别经Node22/24 Verify SUCCESS后squash合并，最终main=58fe351c641cfe035ea3565b2aabb6f4af232047。由干净main打包的28成员本地构建仍标0.7.6，归档SHA256为491157f509f6fe3b2a8c3a46ea8dd2d4e7300f64ca6d47a73ff5c1f1478c2220；当前desktop profile的正式管理器返回application=applied，8个安装文件hash与源码相同。原始事实见[安装记录](../.changes/keystone-native-delegation/reviews/materials/profile-install-58fe351.json)。未打tag或发布Release，未覆盖既有发行资产。

首次实际查询显示新delegation字段已加载，Workflow=false/Team=true，而当前Agent有workflow工具。问题issue-9ef68566源于仅Host查找漏掉retained preset隔离服务；普通Agent.ctx.get也不等于读取隔离组。修复按公开agentPresets.serviceFor读取Workflow，绑定缺失保持不可用；Team仍是按caller树使用的共享服务。Host-owned公开global事件观察严格匹配run.id，不读取protected Service.ctx，不修改preset/模型选择或弱化guard/未知责任。

具名回归先以同一workflow=false/team=true实际红测，再通过8项caller scope回归（包含隔离事件、噪声、双caller和late/disposal）；相关90项通过。主代理修复后全量**388/388通过，0失败/取消/跳过**，26.4秒；静态18模块、生成物、28成员打包与diff检查同轮exit0，见[unit-r04](../.changes/keystone-native-delegation/reviews/materials/unit-r04.json)。这属于真实Service/SQLite/FS和受控原生边界；修复后的当前profile复验及独立复核结论另记，不能据此声称真实managed child、模型、HTTP传输或Electron通过。三Story仍未实施，design active。

## 2026-11-19 重启后的真实模型成功与取消复验（未发布）

19:18（Asia/Shanghai）时的结论：已装修复 `28684b8` 的三个受限场景通过：旧未知执行冷恢复、新模型正常收尾、模型已就绪后的精确取消。以下记录是当前结果；后面的首次失败、隔离候选与未覆盖项保留为当时事实。

修复源码经独立 r05 深审/简化、主代理 **390/390** 回归及 PR #38 的 Node 22/24 CI 后合并。正式管理器 `application=applied`，归档 SHA256 `7f5b8e1d10da56b74cf87ffe423188c51314e533075524b105d4f2c92af2091e`；重启后父会话重新核对 28 个安装成员均与该源码/归档一致。测试与 CI 是源码层证据，不代替下面的实际模型运行。

- **旧未知恢复**：用户完整重启宿主，原 PID 已不存在；同一 attempt `d973f52b` 经正式 reconcile 的双冷快照在 r29 记录 `completed`、结束时间及原生输出。父会话实际读取并核对 native SHA256 `a7b8175d414986839255bc6e27fcadf7f55f3eb8c34c6d98b16f3541f6f47f1e` 与旧成果 SHA256 `b06097bc…`，r30 验收旧 Task。冷恢复不自动 CAS 的 Team 提示字段保留；原父会话亲查 Team task-28 / agent-8 / revision 3 为 completed，并登记协调事实，没有强清提示或未知。见[重启后核对](../.changes/keystone-native-delegation/reviews/materials/live-e2e-20261119-post-restart.json)。
- **新模型正常收尾**：新 nonce `5abc18b5…`、独立 Workflow `42f40ed0…`、child `27715c96…`、自动 Team task-32 / agent-9。模型通过工具真实读取输入/package 并提交结果；父会话用独立字面 oracle 核对全部 11 字段，sum=54、排序 `[-17,-8,0,6,9,23,41]`、真实 package bytes/cwd/绑定一致。r42 正常 holder 实际 `completed`，结束时间 `11:07:15.580Z`，原生 SHA256 `b78d8c285447584bf75ea546cea9e8421e0fbc9fcf484a6468ea3f7d6fe13669`，r43 协调错误为空；父 r44 accepted。此 run 未借重启清理。见[独立产物核对](../.changes/keystone-native-delegation/reviews/materials/live-e2e-20261119-r02-parent-verification.json)与[原生收尾核对](../.changes/keystone-native-delegation/reviews/materials/live-e2e-20261119-r02-run-verification.json)。
- **就绪后取消**：独立只读 Task / Workflow `ef4c4561…` / child `08242c8c…` / Team task-33 / agent-10。模型亲读当前 context、随机 nonce `6bd1e4ca…`、Team 归属并向父会话发 `CANCEL_READY`，进入受控等待。父核对绑定后仅一次 exact cancel（r51 意图），r52 实际 `interrupted / aborted`，结束时间 `11:12:50.972Z`、原生 SHA256 `3803368a629749b3700b78a5c226f78d6e5f49919b733d199e9410fd0fcef279`；r53 自动清理未改的 Team 卡片、协调错误为空。没有 submit 或成果验收，r54 将该预期取消 Task 明记 cancelled。父会话核对活动及 unknown attempt 均为零。见[实际取消核对](../.changes/keystone-native-delegation/reviews/materials/live-e2e-20261119-r03-cancel-verification.json)。

原追踪工程阻塞 issue-f176d450 在真实复验后于 r48 关闭。新验证不改产品源码、模型/Provider、profile 配置或版本豁免，也未整树停止主会话。该结论只覆盖这些真实受管/模型工具场景，不证明广泛模型质量、具名模型配置、HTTP/Electron、完整旧宿主矩阵或三项追踪 Story 的实现/视觉验收；其设计与真实用户检查点仍独立处理。

## 2026-11-19 真实受管子会话与模型：收尾缺陷及修复候选（未发布）

当前desktop安装的c77f63c本地0.7.6构建，实际`keystone_run dispatch`创建Workflow run `27cf38a2-f863-44ae-a5cb-91b28e287c23`、child `c9eab411-6321-42f3-8e62-26e10f8792fc`及自动Team task-28（agent-8确认归属、未重复claim）。子会话真实模型/工具读取随机nonce与package，生成[结果JSON](../.changes/keystone-native-delegation/reviews/materials/live-e2e-20261119-result.json)，父会话以独立手算/字面排序与实际文件bytes核对全部11字段通过。自身3项current tool_run证据、成果登记和Task提交成功，Team协调完成；不把这些当成Task验收、实际停止或广泛模型质量证明。

整体端到端**failed**：attempt `d973f52b`收尾后仍unknown/endedAt=null/无原生输出，诊断含`throwIfAborted`。源码及严格外部state seam复现证明：`settle`向`coldSnapshot`传undefined，再调用公开`sessionController.state`；当前SDK强制要求AbortSignal并在入口调用`signal.throwIfAborted()`。旧host夹具省略该必填参数，388项测试未暴露。`subagents.listDescendants`本身允许省略signal，已排除。未修改SDK/profile/模型来解释或绕过问题。

[失败重现](../.changes/keystone-native-delegation/reviews/materials/live-e2e-20261119-required-signal-repro.json)使用真实Service/SQLite/FS、外部state seam严格按公开SDK首语句验证signal，期望completed的测试exit1并保留holder；这是实际Host的局部替身验证，不替代真实运行。仅在独立测试进程给内部`coldSnapshot`补默认新读取信号后，[候选验证](../.changes/keystone-native-delegation/reviews/materials/live-e2e-20261119-signal-candidate.json)exit0、双快照/输出保存/零holder；该测试不改真实Host。最小源码/夹具修复及独立复审正在进行，尚未称实装修复。

原追踪工程r44已记录blocking issue-f176d450，仍design active/3Story planned/0执行Task；验证工程r22分别记录派发/产出passed与收尾failed。当前旧真实holder保留；取消场景未重复派发，原条件未满足不推进三Story。后续必须重核旧责任，真实成功/取消复验后才能关闭问题。若恢复需要宿主重启，由实际应用结果与真实用户操作决定，不因源码通过宣称恢复。具体来源、SDK锚点及环境/临时目录自审见[本轮切片](../.changes/keystone-native-delegation/tasks/slice-003-live-managed-model-e2e.md)。

## 0.7.6 首页加载与已交付工程操作修复

日期：2026-11-18。基线 `991b8c9`（0.7.5），分支 `fix/home-load-delivered-actions`。变更记录 `.changes/keystone-home-load-delivered-actions/`；测试候选仍标记 0.7.5，不是重新发行的 0.7.5。

- 源码/构建：`npm run build:client`、`node scripts/check.mjs`、`node scripts/build-client.mjs --check`、`git diff --check` 均通过；静态检查覆盖 17 个入口/模块、消息键及合同。
- 全量本地回归：`node --test --test-reporter=spec test/*.js` **317 通过、0 失败、0 跳过**，日志 `.cache/verify-home-actions/unit-r2.log`。真实 React 挂载复现修前首次响应被丢弃，修后无需 Refresh/focus 即接受；会话切换丢弃旧总览、工作区候选和详情响应。四个挂载用例依赖本地已有 React、React DOM、LinkeDOM，未加入依赖合同；缺少这些依赖的干净 CI 会跳过，不能把本地执行结果称为 CI 覆盖。
- Host 回归：非负责人真实用户命令可归档/取消归档；非负责人 Agent、子会话、伪造 HTTP 用户身份不能越权；活动/未知执行仍阻止归档。工作区候选测试断言不会调用 `sessionController.list()`。
- 独立深度复审与简化审阅：发现 R1（P2）——新权限 helper 误拒已取消工程的 leader 停止/核对；修复后独立复核 **READY**，无未解决阻断项。精确 `type=run` 的 `cancel/reconcile` 保留原权限，普通修改与派发仍受终态限制。
- 隔离浏览器：镜像 `dsh-keystone-verify:0.2.2-rc.1-desktop`（`sha256:1745b7c74f44f8609a3137bc0fc107bd4142c283e73ffe88bf7127debf829bc4`），干净 HOME、无网络、无模型凭据，离线安装候选；完整回归 exit 0。首次工程行在测量起点后 668.4 ms 出现（单次合成场景，包含 CLI 开销，不是用户历史库基准测试），无需 Refresh/focus/visibility 触发。当前工作区 2 行、全部工作区 3 行；已交付工程归档可用、暂停和重复交付不显示。实际点击并提交归档/取消归档表单，记录 revision 13/14、`actor.kind=user` 与真实 `commandId`，原负责人保持不变；归档后隐藏、归档筛选可见、取消归档后恢复均通过。移交只打开和取消表单，未提交。证据 `.cache/verify-home-actions/runs/candidate-27f0c1f6/`；浏览器错误为空，console 保留一次启动连接重试警告（进入面板前通过可见重新连接按钮恢复）。浏览器和容器均已关闭。
- 浏览器回归之后仅调整 `browse.explanation` 和 `browse.decisionException` 两个中英文文案，消除“所有操作都需回负责人会话”与可用归档入口的矛盾；独立复核确认还原这两行后源码 blob 精确匹配受审代码，未改变逻辑。重新构建、静态/生成物/消息键检查、72 项客户端测试及打包检查通过；浏览器截图及候选 SHA 仍对应文案修改前的包，不冒充最终归档相同字节。
- 交付：修复经 PR #32 squash 合入 `main`（`036715a`），Node 22/24 CI 均通过；四项可选 DOM 用例在干净 CI 中不执行，本地已执行。用户明确授权包含测试并发布安装。0.7.6 通过独立版本 PR 交付，不重发 0.7.5。
- 安装前环境复核与当前运行时补验：复核发现当前安装已变为 0.2.2-rc.3（本轮未执行 DSH 升级，无法确认外部升级操作者）；保留 rc.1 证据，并从当前 `app.asar`（`ae43864b4205aae55e0f36c2a689e3d1be57d52693eda465d35645d3ebff825c`）构建隔离镜像 `dsh-keystone-verify:0.2.2-rc.3-current`（`sha256:c83ff7010c019ba455b803a2845a359abb5daf0b2f7c498ad86c309ead9cd14c`，运行时显示 `0.2.2-rc.3-a1fa14c`）。对候选 `dsh-keystone-0.7.6.tgz`（SHA-256 `5505373a8eed2edac31c09629b2c6ccba263bddbbe3bbebf9a8b249039d98b53`）执行干净 HOME、无网络离线安装与 12 步浏览器回归，全部 exit 0：首次工程行 586.8 ms（CLI 842 ms，单次合成场景）无需 Refresh/focus/visibility 出现；当前工作区 2 行、全部工作区 3 行；非负责人会话归档/取消归档（revision 13/14，`cmd-8ec76265-2` / `cmd-8ec76265-4`，`actor.kind=user`，原负责人不变）；移交表单打开后取消；设置页只读渲染正常（Save 禁用，截图 `13-settings-readonly.png`）；页面错误为空，宿主日志无运行时错误，浏览器与容器均已清理（`.cache/verify-home-actions/current-rc3/runs/candidate-5505373a/`）。补记本段仅改动 `docs/verification.md`，不改变运行时代码。
- 未覆盖：desktop Electron 窗口、真实模型执行、用户真实历史数据性能基准、移交提交。候选验证是 desktop 同源隔离 `dsh web`，不等同于 Electron 窗口或用户历史数据验证。

## 0.7.5 归档、工作区范围与洞察重做

日期：2026-11-16。变更记录：`.changes/keystone-archive-workspace-insight/`。

| 层级 | 结果 |
|---|---|
| 源码/测试 | `npm run verify` 通过：`check.mjs` 17 个入口/模块、双语键与合同检查；`node --test test/*.js` **300 通过 0 失败** |
| 客户端构建 | `npm run build:client` 生成 `client.js`（0.7.5 候选）；`node scripts/build-client.mjs --check` 通过 |
| 发行检查 | `npm pack --dry-run --ignore-scripts` 成员与 package 合同一致；未生成交付归档 |
| 独立复审 | r01：无 P1；P2 1–4 已修复，P2 5（缺复审记录）已由 r01 关闭；详见 `.changes/keystone-archive-workspace-insight/reviews/r01-independent.md` |
| 真实鼠标回归 | `test/browser/insight-graph-click.mjs` 在容器内通过：11 个节点 → 鼠标点击 stage 展开为 12 → 再次点击收起到 11；截图 `graph-expanded-by-click.png`、`graph-collapsed-by-click.png` |

### 容器渲染（desktop dsh 精确运行时）

- 镜像：`dsh-keystone-verify:0.2.2-rc.1-desktop`，`dsh --version` 为 `0.2.2-rc.1`；候选包安装 `dsh-keystone 0.7.5`，无 exemption。
- 运行：隔离 `DSH_HOME`，`dsh web` 127.0.0.1:3080；无模型凭据，只做宿主与客户端渲染，不执行真实模型任务。
- 种子：当前工作区一个进行中工程、一个已归档工程（自定义三阶段模板并完成交付与归档）、另一个工作区一个工程；数据只写隔离 HOME。
- 实际截取：
  - `01-catalog-current.png`：目录默认只显示当前工作区工程，归档工程与其他工作区工程不出现；工作区/归档/状态筛选可见，`Loaded 1 / 1`。
  - `02-catalog-archived.png`：切换到“已归档”后显示归档工程卡片、归档徽标与归档时间。
  - `03-archived-detail.png`：归档工程显示只读横幅“archived and read-only”与归档时间。
  - `06-graph-expanded.png`：依赖图使用不同图形/颜色，展开全部后显示节点/边与子节点徽标；点击“Expand all”后重新布局。
  - `07-timeline.png`、`08-timeline-open.png`：时间线按天显示横向轴；本次种子事件都在同一天，因此截图为单日满宽列，事件详情展开为可读字段。
  - `09-settings.png`：设置页显示“归档与清理”开关、保留天数与软清理说明。
- 真实鼠标：`test/browser/insight-graph-click.mjs` 使用 `agent-browser mouse` 点击画布 stage 节点，node 数 11→12→11；结果见 `graph-click-result.json`。
- 证据目录：`.cache/verify-0.7.5/out/`，脚本 `.cache/verify-0.7.5/verify.sh`；候选包 SHA-256 见 `bundle.sha256`。

### 独立复审（r01）

- 结论：无 P1；P2 1–4 已修复（重新归档重置 `purgedAt`、真实用户恢复、`workspaceRoot` canonicalize、图 fit/center 使用 `GRAPH_NODE_SIZES`），P2 5 的复审记录缺失由本次关闭。
- P3：child workspaces 拒绝、re-archive/恢复/事件/symlink 测试、空状态、重复拉取、清理 catch、`purgeReason` 删除、README 指针已处理；活动执行归档、清理失败重试、`expiresAt` 仍缺专门用例。
- 记录：`.changes/keystone-archive-workspace-insight/reviews/r01-independent.md`。

### 未覆盖

- 容器内没有当前归档工程的 leader 会话，因此未截取“取消归档”按钮的实际点击；`canUnarchive`、真实用户命令恢复与 `set_archived(false)` 由服务/core 测试覆盖。
- 画布点击已由 `test/browser/insight-graph-click.mjs` 真实鼠标验证；画布拖拽、缩放和居中按钮的坐标行为未单独断言。
- 未在桌面 Electron 窗口/GTK 路径内重启验证；本轮是 desktop 同源 `dsh web` 容器渲染，不是 desktop 窗口启动验证。
- 未复测中文界面、暗色主题和 1440/820/480/390 全部宽度下的新图/时间线布局；默认英文 1280×577 已截图。
- 无模型凭据，未执行真实模型端到端路径。

## 0.7.1 插件缺陷修复（A 批）

来源：UI 工程实证的 14 项问题（`.changes/keystone-ui-calm-energy/evidence/plugin-findings.md`）。本批只改契约描述与文档，不改状态机。

| 项 | 结果 |
|---|---|
| 文档 | README 新增「流程顺序与失效边界」；docs/usage 增补同组规则；5 个动作描述更新 |
| 自动化 | `check.mjs` 通过；`node --test` **285 通过** |
| 未覆盖 | 渲染诊断脚本未改；B 批行为见下方 0.7.1 A/B 节（已完成） |

## 0.7.1 插件缺陷修复（A/B 批）

来源：UI 工程实证的 14 项问题（`.changes/keystone-ui-calm-energy/evidence/plugin-findings.md`）。

| 项 | 结果 |
|---|---|
| A 批 | README「流程顺序与失效边界」、docs/usage 同组规则、5 个动作描述更新；`check.mjs` 通过、285 tests |
| B1 | `review_task` 错误 details 做 lossless 清洗并返回最多 5 条候选；`checks` 允许仅传 `criterionId`；新增测试 |
| B2 | `update_task` 允许仅 `reason`（不 bump 版本，仍记录事件）；`supersedes` 可指向上一 iteration 成果；新增测试 |
| B3 | `insight` 支持 `parts` 分节返回，未知 part 返回 `INVALID_INPUT`，默认全量兼容；新增测试 |
| 自动化 | `check.mjs` 通过；`node --test` **289 通过 0 失败** |
| 未覆盖 | C 批（批量验证、mutate 投影）未做；渲染诊断脚本未改 |

## 0.7.0 界面刷新（本地容器）

需求与设计：`.changes/keystone-ui-calm-energy/`（requirements、design、design-system、plan、evidence）。

| 项 | 值 |
|---|---|
| 自动化 | `check.mjs` 通过；`node --test test/*.js` **285 项通过**；`build-client --check` 通过；仅新增测试未引入运行时依赖，G6 仍为 5.1.1 |
| 真实渲染 | 隔离 desktop 容器（`dsh-keystone-verify:0.2.2-rc.1-desktop`）离线安装归档；亮/暗 × 1440/820/480/390 共 40 张页签截图；`overflow.jsonl` 显示 8 组页面与根容器横向溢出均为 **0** |
| 键盘 | `keyboard.jsonl`：聚焦页签后 ArrowRight 将 `aria-selected` 移到 Work，焦点保留在 `.ks-tab`；编辑/详情弹窗的 Tab 陷阱与 Esc 归焦**仅代码核对**，只读会话无法打开表单或详情弹窗，未实测 |
| 减少动画 | `reduced-motion.json`：`matchMedia('(prefers-reduced-motion: reduce)')` 为 true 时页签 `transition-duration: 0s`，`scenario-G-reduced-motion.png` 功能可用 |
| 场景 | A 空工程（`evidence/story8/empty/`）、B 多 Story seed、D 失效（Inputs changed）、E 只读横幅、F 四宽度矩阵、G 键盘与减少动画有截图/测量与构造说明；**C（执行中/未知）未取得实时截图**，由 `test/client-data` 的 lane/reason 断言覆盖 |
| 未覆盖 | 场景 C 实时走查；780–820 中间宽度；真实模型质量与完整端到端验收不在本轮渲染证据内 |
| 证据位置 | `.changes/keystone-ui-calm-energy/evidence/{baseline,story2,story3,story4,story5,story6,story7,story8}/`；`story8/capture.sh` 是采集脚本，`story8/manifest.json` 记录 0.7.0 包与 44 个文件 |

## 0.6.5 Quickstart 工作区归属（本地试用）

| 项 | 值 |
|---|---|
| 修复 | quickstart 先用 `workspaceRegistry.resolveByPath()` 找到选中目录的 `workspaceId`，再传给 `sessionController.create()`；新草稿会话归入对应 DSH 工作区，不再落入未分组 |
| 自动化 | `check.mjs` 通过；`node --test test/*.js` **285 项通过**；`build-client --check` 通过 |
| 隔离桌面 | 精确 desktop 镜像安装 0.6.5；quickstart 弹窗与工作区选择通过；截图 `.cache/compat/0.6.5-out/keystone-quickstart.png` |
| 边界 | 已存在的 `session-72794ee4...` 是修复前创建的；代码修复只保证后续会话。重启后是否重新归组由 DSH 的持久索引决定 |
| 未覆盖 | 真实模型草稿流程仍未端到端验证 |

## 0.6.4 Quickstart 字段间距（本地试用）

| 项 | 值 |
|---|---|
| 修复 | quickstart 表单的相邻字段增加固定垂直间距，工作区标签不再压住原始需求文本区 |
| 自动化 | `check.mjs` 通过；`node --test test/*.js` **285 项通过**；`build-client --check` 通过 |
| 隔离桌面 | 精确 desktop 镜像安装 0.6.4；截图 `.cache/compat/0.6.4-out/keystone-quickstart.png` |
| 未覆盖 | 真实模型草稿流程仍未端到端验证 |

## 0.6.3 Quickstart 合并 DSH 工作区（本地试用）

| 项 | 值 |
|---|---|
| 修复 | `workspaces` 查询合并 `workspaceRegistry.list()` 与最近会话目录，按路径去重；下拉显示“标题 — 路径”；同路径补全 registry 标题 |
| 自动化 | `check.mjs` 通过；`node --test test/*.js` **285 项通过**；`build-client --check` 通过 |
| 隔离桌面 | 精确 desktop 镜像安装 0.6.3；quickstart 工作区下拉显示标题+路径并保留“选择目录…”；截图 `.cache/compat/0.6.3-out/keystone-quickstart.png` |
| 未覆盖 | 真实模型草案/确认/创建仍未端到端验证 |

## 0.6.2 Quickstart 目录选择（本地试用）

| 项 | 值 |
|---|---|
| 修复 | 工作区字段在 desktop 暴露 `uiWorkspace.pickDirectory()` 时提供“选择目录…”；只有单选项时的只读下拉改为可编辑绝对路径 |
| 自动化 | `check.mjs` 通过；`node --test test/*.js` **285 项通过**；`build-client --check` 通过 |
| 隔离桌面 | 精确 desktop 镜像安装 0.6.2；quickstart 弹窗工作区字段可编辑/候选选择；截图 `.cache/compat/0.6.2-out/keystone-quickstart.png` |
| 未覆盖 | 目录选择器在 remote/非 desktop 连接不可用，此时依赖绝对路径输入；真实模型草稿流程仍未端到端验证 |

## 0.6.1 Quickstart 工作区选择（本地试用）

| 项 | 值 |
|---|---|
| 修复 | 工作区改为从当前/最近会话目录选择；选中目录用于 quickstart 草稿会话；占位文案改为通用说明 |
| 自动化 | `check.mjs` 通过；`node --test test/*.js` **285 项通过**；`build-client --check` 通过 |
| 隔离桌面 | 精确 desktop 镜像安装 0.6.1；quickstart 弹窗显示工作区选择与通用占位文案；截图 `.cache/compat/0.6.1-out/keystone-quickstart.png` |
| 受测归档 | 0.6.1 本地归档，28 成员；SHA 记录在 `.changes/keystone-quickstart/README.md` |
| 未覆盖 | 真实模型草案/确认/创建工作流仍未端到端验证 |

## 0.6.0 快速启动（本地试用）

| 项 | 值 |
|---|---|
| 版本 | 0.6.0（`package.json`），预 1.0 |
| 原子创建 | `create_requirement` 可选 `initialStories`；requirement/Story/依赖同事务创建；不创建 Task |
| 自动化 | `check.mjs` 通过；`node --test test/*.js` **285 项通过**；`build-client --check` 通过 |
| 隔离桌面 | 精确 desktop 镜像、全新 `DSH_HOME` 安装 0.6.0；项目列表显示“从需求开始”弹窗，使用当前工作区启动草稿会话；截图 `.cache/compat/0.6.0-out/keystone-quickstart.png` |
| 受测归档 | 0.6.0 本地归档，28 成员；SHA 记录在 `.changes/keystone-quickstart/README.md` |
| 未覆盖 | 容器无模型凭据，未完成真实 Agent 草案生成/确认/创建；草案页仍是会话内文本，不是独立 UI |

## 0.5.1 UI 布局修复（本地试用）

| 项 | 值 |
|---|---|
| 修复 | 插件页面使用全宽；root 保留滚动条槽位；单子页时保留固定高度子页签槽；tab panel 作为全高 shell 的 flex 子项 |
| 自动化 | `node scripts/check.mjs` 通过；`node --test test/*.js` **282 项通过**；`node scripts/build-client.mjs --check` 通过 |
| 隔离桌面 | 精确 desktop 镜像、全新 `DSH_HOME` 安装 0.5.1；列表/设置/Insight/Design/Flow 渲染；截图 `.cache/compat/ui-fix-out/` |
| 边界 | 0.5.1 是本地试用构建，未打 tag、未发布；视觉尺寸由截图和浏览器断言检查，不是自动化布局测试 |

## 0.5.0 发行验证（预 1.0，未发布正式版）

| 项 | 值 |
|---|---|
| 版本 | 0.5.0（`package.json`）；1.0.0 只是未发布的草案，不构成正式版 |
| 自动化 | `node scripts/check.mjs` 通过；`node --test test/*.js` **282 项通过**；`node scripts/build-client.mjs --check` 通过 |
| 归档 | `dist/dsh-keystone-0.5.0.tgz`，28 成员；SHA-256 记录在 `.changes/keystone-release-0.5.0/README.md` |
| 隔离 profile | 精确 desktop 镜像内使用全新 `DSH_HOME`，`dsh plugin --profile web add --offline --ignore-scripts` 安装；无需 exact-version exemption；`installedVersion=0.5.0`，bundle selected |
| 渲染 | Keystone 列表、设置、Insight、Design、Flow 实际渲染；`result.json` 全部 true |
| 未覆盖 | 真实模型端到端、从 0.4.1 的真实用户数据升级、发正式版所需的进一步验证 |
| 边界 | 0.5.0 仍是预 1.0 版本，不应被描述为正式版或 1.0 能力完成 |

## Phase A1 事件日志（未发布）

| 项 | 值 |
|---|---|
| 基线 | 1.0.0 工作树，schema 3 |
| 自动化 | `node scripts/check.mjs` 通过；`node --test test/*.js` **265 项通过，0 失败/取消/跳过** |
| 事件日志 | 每次事务在同事务写入 `events`；字段含 eventId/revision/type/payload/actor/occurredAt/recordedAt/correlationId/idempotencyKey/schemaVersion |
| 查询 | `keystone_query view=events` 分页；工具输出只返回摘要，不带 before/after 实体 |
| 迁移 | schema 2 → 3 从 history 回填 `legacy.history` 事件；schema 1 旧库仍只走显式导入 |
| 受测归档 | `.cache/compat/1.0.0-a1-bundle/keystone.tgz`，23 成员；SHA-256 见 `1.0.0-a1-out/bundle.sha256`，最终 SHA 记录在 `.changes/keystone-insight/README.md`（避免文档自指） |
| 精确 desktop Docker 门禁 | 镜像 `dsh-keystone-verify:0.2.2-rc.1-desktop`，运行时来自 app.asar 的 `dsh/` 子树；离线安装无 exemption，1.0.0 被接受；面板/设置渲染 |
| Docker 证据 | `.cache/compat/1.0.0-a1-out/result.json`、`manifest.json`、`bundle.sha256`、两张截图 |
| 未覆盖 | 纯事件溯源重建、Criterion/Relation 身份（A2/A3）、UI（B） |

## Phase C/D 设计与 Flow（未发布）

| 项 | 值 |
|---|---|
| 基线 | Phase B + 客户端构建管线 |
| 自动化 | `node scripts/check.mjs` 通过；`node --test test/*.js` **282 项通过，0 失败/取消/跳过**；`build-client --check` 通过 |
| 设计成果 | Delivery > Design：design/design-render artifact，源文本 + 预渲染成品，格式含 Mermaid/PlantUML/C4/UML/BPMN/SVG/PNG；review_design 只追加评审 |
| Flow | `query view=flow` 与 Insight > Flow：按天剩余 Story/Task、任务/Story 状态计数、活动轨道；从事件推导的只读近似 |
| 边界 | 客户端不实时渲染 C4/UML/BPMN/Mermaid；对象级 ACL 与外部同步未实现，需要明确身份/权限与同步协议 |
| 受测归档 | `.cache/compat/1.0.0-cd-bundle/keystone.tgz`，28 成员；SHA-256 见 `1.0.0-cd-out/bundle.sha256`，最终 SHA 记录在 `.changes/keystone-insight/README.md` |
| Docker 门禁 | 同源 desktop 镜像；Seed 工程带设计源/成品与评审；Design、Insight Flow、G6、追踪、时间线实际渲染；exit 0 |
| Docker 证据 | `.cache/compat/1.0.0-cd-out/result.json`、`keystone-design.png`、`keystone-flow.png`、`keystone-insight-*.png` |
| 未覆盖 | ACL/外部同步、真实模型端到端、窄屏/键盘完整走查、精确历史状态回放 |

## Phase B Insight UI（未发布）

| 项 | 值 |
|---|---|
| 基线 | Phase A4 + 客户端构建管线 |
| 自动化 | `node scripts/check.mjs` 通过；`node --test test/*.js` **280 项通过，0 失败/取消/跳过**；`node scripts/build-client.mjs --check` 通过 |
| 构建 | `client.src.js` + `@antv/g6 5.1.1` 经 esbuild 生成 `client.js`；运行时依赖 0，构建依赖只在 devDependencies |
| 导航 | 新增 Insight 顶级页签：Dependencies / Traceability / Timeline |
| 依赖图 | AntV G6 渲染 nodes/edges，拖动/缩放；渲染失败时保留边表回退 |
| 追踪 | 表格显示 criterion、scope、coveredBy、current/result；覆盖来自 A3 relations |
| 时间线 | DOM 列表显示当前 events 页，不含 before/after |
| 受测归档 | `.cache/compat/1.0.0-b-bundle/keystone.tgz`，27 成员；SHA-256 见 `1.0.0-b-out/bundle.sha256`，最终 SHA 记录在 `.changes/keystone-insight/README.md` |
| Docker 门禁 | 同源 desktop 镜像；植入一个带 story/relation/criterion 的工程；Insight 页签、G6 canvas、追踪表、时间线实际渲染；exit 0 |
| Docker 证据 | `.cache/compat/1.0.0-b-out/result.json`、`manifest.json`、`keystone-insight-dependencies.png`、`keystone-insight-traceability.png`、`keystone-insight-timeline.png` |
| 未覆盖 | Mermaid 设计图（C）、CFD/燃尽/甘特、C4/UML/BPMN、对象级 ACL、真实模型端到端、窄屏/键盘完整走查 |

## Phase A4 insight 投影（未发布）

| 项 | 值 |
|---|---|
| 基线 | Phase A3 + schema 5 |
| 自动化 | `node scripts/check.mjs` 通过；`node --test test/*.js` **280 项通过，0 失败/取消/跳过** |
| 视图 | `query view=insight` 返回 `schemaVersion`、summary、status、graph、coverage、timeline；`limit/offset` 控制时间线页 |
| 图 | 节点 requirement/story/stage/task/criterion；边为 active relations 加派生 `contains` |
| 覆盖 | coverage 来自 `trace`；时间线来自 `events`，不读 before/after |
| 只读 | 查询前后 requirement revision 不变，不写事件/history；工具输出截断 graph/coverage；timeline 保持当前页 |
| 受测归档 | `.cache/compat/1.0.0-a4-bundle/keystone.tgz`，26 成员；SHA-256 见 `1.0.0-a4-out/bundle.sha256`，最终 SHA 记录在 `.changes/keystone-insight/README.md` |
| 精确 desktop Docker 门禁 | 同源镜像 `dsh-keystone-verify:0.2.2-rc.1-desktop`；离线安装无 exemption，面板/设置渲染，exit 0 |
| Docker 证据 | `.cache/compat/1.0.0-a4-out/result.json`、`manifest.json`、`bundle.sha256`、截图 |
| 未覆盖 | Insight UI/G6/时间线渲染（B）、设计图（C）、统计/权限（D）、真实模型端到端 |

## Phase A3 语义关系（未发布）

| 项 | 值 |
|---|---|
| 基线 | Phase A2 + schema 5 |
| 自动化 | `node scripts/check.mjs` 通过；`node --test test/*.js` **278 项通过，0 失败/取消/跳过** |
| 关系 | `depends_on`/`implements`/`references`/`contract_with`/`blocks`/`supersedes`，带 id、from/to、condition、status、revision |
| 依赖 | `add_dependency` 写关系并同步 Story/Task `dependencies` 投影；图算法读关系；schema 4 旧数据迁移出 `depends_on` |
| 覆盖 | `implements` 从 Story/Task 指向 requirement criterion；`trace` 行返回 `coveredBy`；`remove_relation` 只退役 |
| 查询 | `query view=relations` 分页并按 kind/fromType/toType 过滤 |
| 受测归档 | `.cache/compat/1.0.0-a3-bundle/keystone.tgz`，25 成员；SHA-256 见 `1.0.0-a3-out/bundle.sha256`，最终 SHA 记录在 `.changes/keystone-insight/README.md` |
| 精确 desktop Docker 门禁 | 同源镜像 `dsh-keystone-verify:0.2.2-rc.1-desktop`；离线安装无 exemption，面板/设置渲染，exit 0 |
| Docker 证据 | `.cache/compat/1.0.0-a3-out/result.json`、`manifest.json`、`bundle.sha256`、截图 |
| 未覆盖 | Insight UI/G6（B）、设计图（C）、统计/权限（D）、真实模型端到端 |

## Phase A2 验收项身份（未发布）

| 项 | 值 |
|---|---|
| 基线 | Phase A1 + schema 4 |
| 自动化 | `node scripts/check.mjs` 通过；`node --test test/*.js` **273 项通过，0 失败/取消/跳过** |
| 验收项 | requirement/story/task 的 acceptance/qualityChecks 生成稳定 `criterionId`、`revision`、`position`；文本数组仍是编辑投影 |
| 改名 | `acceptanceIds`/`qualityCheckIds` 可保留 id 并递增 revision；纯文本改名会移除旧项并新建 |
| 验证 | `record_verification` 支持 `criterionId`；文本歧义时要求显式 id；`trace` 与完成判定按 id + revision，且必须匹配当前 targetVersion |
| StageRun | 阶段记录带 `definitionKey`/`templateId`/`templateVersion`/`checkDefinitions` |
| 迁移 | schema 3 聚合在打开时从文本回填 criteria、StageRun 元数据，user_version 4；重复文本不阻塞迁移；schema 1 导入也会回填 criteria |
| 迁移证据 | 迁移/导入时，旧文本验证关联到文本匹配的第一个 active criterion（重复文本时也是第一个），因此旧失败可被该 criterion 的新 passed 证据取代；要区分重复项必须显式 criterionId |
| 升级摩擦 | A1 中重复文本且已被接受的 task/story 迁移后可能缺第二个 criterion 的当前证据；完成判定会 fail closed，按 `criterionId` 补记后如需报告则 reopen/report |
| 受测归档 | `.cache/compat/1.0.0-a2-bundle/keystone.tgz`，24 成员；SHA-256 见 `1.0.0-a2-out/bundle.sha256`，最终 SHA 记录在 `.changes/keystone-insight/README.md` |
| 精确 desktop Docker 门禁 | 同源镜像 `dsh-keystone-verify:0.2.2-rc.1-desktop`；离线安装无 exemption，面板/设置渲染，exit 0 |
| Docker 证据 | `.cache/compat/1.0.0-a2-out/result.json`、`manifest.json`、`bundle.sha256`、截图 |
| 未覆盖 | 覆盖关系（A3）、Insight UI（B）、真实模型端到端 |

## 1.0.0 草案工程方法验证（2026-11-06，未发布）

| 项 | 值 |
|---|---|
| 版本 | 1.0.0 草案（`package.json`；未发布） |
| 自动化 | `node scripts/check.mjs` 通过；`node --test test/*.js` **257 项通过，0 失败/取消/跳过** |
| 阶段合同 | 默认模板 v2；scope/design/validation/delivery 的必需成果与 design/validation/delivery 的合同检查；缺成果、N/A 检查、自定义模板空合同均有负例 |
| 证据来源 | `record_verification.basis` 六类；`user_acceptance` 需真实用户 `commandId`；`review_task` 自动记 `review`；`tool_run`/`ci_run`/`external_record` 需非空证据 |
| 影响失效 | `update_requirement` 默认失效所有已开始 Story，`unaffected` 逐条留理由；重复、无进展、依赖已失效 Story/任务的豁免被拒 |
| 发布与追踪 | `delivery.kind=release` 需最终交付阶段汇报中的 `release-record` 与 requirement 上 `Release <target>` 且 `passed` 的 `external_record` 验证；`query view=trace` 分页汇总验收覆盖，不冒充稳定 ID |
| 受测归档 | `.cache/compat/1.0.0-bundle/keystone.tgz`，22 成员；SHA-256 见 `1.0.0-out/bundle.sha256`，最终归档 SHA 记录在 `.changes/keystone-engineering-contracts/README.md`（避免文档自指） |
| 精确 desktop Docker 门禁 | 镜像 `dsh-keystone-verify:0.2.2-rc.1-desktop`，运行时来自 `/opt/DeepSeek Harness/resources/app.asar` 的 `dsh/` 子树；`--network=none --read-only --user 1000:1000 --cap-drop=ALL`；离线安装无 exemption，1.0.0 被接受；Keystone 面板与设置页实际渲染 |
| 镜像与退出码 | `sha256:1745b7c74f44f8609a3137bc0fc107bd4142c283e73ffe88bf7127debf829bc4`；exit 0 |
| Docker 证据 | `.cache/compat/1.0.0-out/result.json`、`manifest.json`、`bundle.sha256`、`keystone-list.png`、`keystone-settings.png` |

Docker 结果：`installWithoutExemption=true`、`bundleSelected=true`、`panelOpened=true`、`settingsRendered=true`、`desktopBuildHashMatch=true`。该门禁验证的是**同源 desktop 运行时下的安装、启用与渲染**；容器内没有可用的模型凭据，工程列表为空，未验证真实工程查询或模型执行。

未覆盖：真实模型端到端、部署/回滚、验收条件的稳定 ID 与类型化追踪；`trace` 当前按验收文本匹配。

## 0.4.2 版本与身份

0.4.2 处理 0.4.1 在 dsh desktop 上的两件事：一是 `engines.dsh` 精确钉在 `0.2.2-alpha.2`，desktop 升级到 `0.2.2-rc.1` 后安装被兼容门禁拒绝；二是 desktop 0.2.2-rc.1 的实际构建缺少插件依赖的两个宿主 API，导致 Keystone 面板只能返回 `INFRASTRUCTURE_ERROR`。本文同时给出 2026-11-05 崩溃日志的定位证据：**现有证据不支持“插件安装导致 desktop 崩溃”的因果归因**，崩溃发生在 Keystone 已打开并返回工程约 12 分钟后的一次宿主 CDP 探测期间。

本文区分源码/测试事实、精确 desktop 运行时的隔离验证、Docker 实际渲染、独立复审和仍未覆盖的范围，不以静态检查或修复意图代替运行事实。

## 版本与身份

| 项 | 值 |
|---|---|
| 版本 | 0.4.2（`package.json`） |
| 适用 DSH | `>=0.2.2-alpha.2 <0.2.3-0`（含 0.2.2-rc.1 与 desktop 0.2.2-rc.1-4e7f363） |
| Node | >=22.13（使用 `node:sqlite`）；desktop 运行时实际 Node 24.21.0，Docker 验证镜像 Node 24.22.2 |
| 受测候选 | `.cache/compat/dsh-keystone-0.4.2-candidate-r02.tgz`（另存 `dist/dsh-keystone-0.4.2-candidate-r02.tgz`），178,273 B，22 成员，SHA-256 `9ef5890588cb14b169060663a9f1941574a23c25cd2f9f2368478956538aa9c8` |
| 最终归档 | `dist/dsh-keystone-0.4.2.tgz`，22 成员；运行资源与受测候选逐字节一致，差异仅为更新后的 README/验证记录；最终 SHA 记录在 `.changes/keystone-0.4.2-desktop-compat/README.md`（避免文档自指） |
| 受测源码 | `client.js` SHA-256 `e41bc626b0acde820fe7beb90a1a7658c27890cca5277a553491bc865ce86729`；`src/service.js` `9a446d0918716c8284afcab313dd3403a741d5ce4d5af95f731a4ae9d655c88d`；`src/runtime.js` `83f1db5faf09f819e9f06bc1459b62bf2bd97eb1c36edc6ec58b37bb1433bcc3`；`package.json` `f5f9734f007c41b07889075b0cc2cf724b55d0cbd707f34ecd582e4a8864fd1d` |
| desktop 构建 | `/opt/DeepSeek Harness/resources/app.asar` 的 `dsh/` 子树，`@deepseek-ai/dsh-desktop-runtime 0.2.2-rc.1`，Web UI 构建串 `0.2.2-rc.1-4e7f363` |
| 安装状态 | **未安装到当前 desktop profile**；本轮不修改用户 profile、不重启 desktop。 |

`client.js` 与 0.4.1 逐字节一致；本轮运行时代码只改 `src/service.js`、`src/runtime.js`、`package.json`，并更新测试/文档。最终归档由冻结源码重新打包，运行资源与受测候选逐字节一致，差异仅为更新后的 README/验证记录/变更记录。

## 问题与根因

### 1. 0.2.2-rc.1 安装被精确版本门禁拒绝

0.4.1 的 `engines.dsh` 是精确值 `0.2.2-alpha.2`。用 desktop 同源的 dsh 0.2.2-rc.1 执行本地归档安装时，门禁在 pnpm 前拒绝：

```text
dsh: installation rejected: Plugin dsh-keystone@0.4.1 is incompatible with dsh 0.2.2-rc.1:
requirements {"engines.dsh":"0.2.2-alpha.2"}. Running it may cause crashes or data loss.
...
dsh: restored package.json, pnpm-lock.yaml, and node_modules.
```

这正是“升级 desktop 到 0.2.2-rc.1 后不兼容”的直接原因，不是运行时异常。0.4.2 改为 `>=0.2.2-alpha.2 <0.2.3-0`；DSH 门禁使用 `semver.satisfies(..., { includePrerelease: true })`，该范围同时接受 alpha.2、rc.1、0.2.2 正式版，并排除 0.2.3 预发布。

### 2. desktop 0.2.2-rc.1 的实际构建与 npm 0.2.2-rc.1 不是同一份代码

desktop 的 `@deepseek-ai/dsh-desktop-runtime` 版本号是 0.2.2-rc.1，但 `dsh/` 子树里的 `dsh-agent` 和 `dsh-subagent` 虽然版本号相同，构建却不同（缺少运行所有权与 `roots()` 等能力）。对 desktop 运行中的 Host 调用 `cordis_inspect_query`（Service 目录）与直接在 app.asar 中读取 `dsh-agent/lib/index.js`，得到：

| 插件使用的 API | desktop 0.2.2-rc.1-4e7f363 | npm 0.2.2-rc.1 | 0.4.1 行为 | 0.4.2 处置 |
|---|---|---|---|---|
| `ctx.agents.roots()` | **不存在**（`AgentRegistry` 只有 `get/list/register/enter/announce`） | 存在 | `assertRoot`/负责人移交直接抛 `TypeError: roots is not a function` | 新增 `isRootAgent`：有 `roots()` 时保留原检查；没有时以 `get(id) === agent` 与持久 `header.origin !== 'subagent'` 判定，任一项不满足即拒绝 |
| `ctx.subagents.drainChildren(parent, ids)` | **不存在**（只有整树 `drainDescendants(parents)`） | 存在 | 冷启动后的显式停止路径会抛 `TypeError`，尝试被记为 `unknown` | 新增 `releaseColdChild`：有目标释放时用目标释放；desktop 没有时只中断精确子会话（ancestor 授权用真实父会话）并以 `RUNTIME_UNCONFIRMED` 保留未知；**不调用整树 `drainDescendants`**，避免关闭仍在继续的主会话的子代理准入 |
| `engines.dsh` | 运行版本 0.2.2-rc.1 | 0.2.2-rc.1 | 精确 `0.2.2-alpha.2`，安装被拒 | `>=0.2.2-alpha.2 <0.2.3-0` |
| `@deepseek-ai/schemastery` peer | 3.19.0 | 3.19.0 | 声明 `~3.18.6-alpha.1`，与 3.19.0 不匹配；未在本次安装门禁中报错（optional） | `>=3.18.6-alpha.1 <4`，避免 pnpm 警告并明确运行时解析范围 |

复现证据：在精确 desktop 运行时（Electron-as-Node，Node 24.21.0）建立独立 HOME，给 0.4.1 授予 exact-version exemption 后安装并打开 Keystone，面板显示 `业务操作被拒绝 · INFRASTRUCTURE_ERROR`；宿主 stderr 为：

```text
TypeError: this.ctx.agents.roots is not a function
    at KeystoneService.assertRoot (.../src/service.js:101:28)
    at KeystoneService.entryFor (...)
    at KeystoneService.handleAdmitted (...)
```

修复后同一运行时、同一独立 HOME 不再出现该错误，工程列表正常返回（见下文“精确 desktop 运行时”）。

### 3. 2026-11-05 的 desktop 崩溃时间线

崩溃日志：`~/.config/@deepseek-ai/dsh-desktop/logs/crash-2026-11-05T14-42-10-368Z-host.log`。0.4.1 是**热应用**到已运行两天的宿主，不是重启后加载：`plugin-operations/operations.jsonl` 的 0.4.1 记录与 11-03 起同一 `runId a4135612`，下一次宿主生命周期 `3e0a3d2e` 在 14:50 才出现；该记录的 `application: applied` 没有 `restartReason`，与 HMR 在运行宿主内应用一致。

| 时间（UTC / 本地） | 事实 | 来源 |
|---|---|---|
| 14:20:18 / 22:20:18 | 0.4.1 安装并热启用，`application: applied` | `plugin-operations/operations.jsonl` |
| 14:25:11、14:25:31、14:32:01 | 更早的宿主 Electron binding 探测已发生；当时没有立即写出崩溃日志 | 会话工具调用 |
| 14:29:57 | Keystone 面板已打开，实际返回 1 个工程（`loaded 1/1`） | 会话 assistant/message |
| 14:34:03 | 点击进入 Keystone 设置页 | 会话 assistant/message |
| 14:38:38 | 工具结果 `remounted keystone` | 会话工具结果 |
| 14:41:13 / 22:41:13 | CDP 在宿主目标执行 `process.getBuiltinModule('module')._load('electron', null, true)` | 会话工具调用 |
| 14:41:24 / 22:41:24 | 该调用返回 `ERR Cannot find module 'electron'`；桌面主进程开始输出 `GLib-GObject-CRITICAL: g_object_ref/g_object_unref: assertion 'G_IS_OBJECT (object)' failed` | 工具结果 + 崩溃日志 |
| 14:41:34 / 22:41:34 | 下一次工具调用继续在宿主进程探测 `process._linkedBinding('electron_browser_*')`；未产生结果 | 会话工具调用 |
| 14:41:45 / 22:41:45 | turn 被 interrupted | 会话记录 |
| 14:42:10 / 22:42:10 | desktop 记录 `dsh desktop host stopped` | 崩溃日志 |

崩溃日志的 `app` 为 `@deepseek-ai/dsh-desktop 0.2.2-alpha.2.20261029.17`；错误详情只有宿主停止和 GLib 断言，没有插件 JS 异常、SQLite 错误或 Keystone 调用栈。插件在崩溃前不是空闲的：它已经打开面板、返回工程并进入设置页。这使“插件从未运行所以无关”的简单解释不成立。

**结论**：现有日志没有把崩溃归因到插件代码，也不能排除热应用、UI 交互或宿主探测的组合；**因果未证实**。时间上最接近的机制仍是宿主内的 Electron binding 探测：`_load('electron')` 返回错误后约 67 ms 出现第一条 GLib 断言；但 14:25/14:32 已有同类探测，因此它也不是唯一关联。本轮没有重复该高危探测，也没有复现插件驱动的 desktop 崩溃。如果用户能提供“只安装/启用插件、不做 live 宿主探测”路径下的新崩溃日志，应以新日志重新定位；当前不把安装成功或时间相邻当作崩溃证据，也不宣称插件已被排除。

## 修复内容

| 文件 | 改动 |
|---|---|
| `package.json` | 0.4.2；`engines.dsh` 改为 `>=0.2.2-alpha.2 <0.2.3-0`；schemastery peer 改为 `>=3.18.6-alpha.1 <4` |
| `src/service.js` | 新增 `isRootAgent` 能力探测回退；`assertRoot`、负责人移交与目录复核统一使用它 |
| `src/runtime.js` | 新增 `releaseColdChild`：有 `drainChildren` 时做目标释放；desktop 缺失时只中断确切子会话并保留 `RUNTIME_UNCONFIRMED`，绝不调用会关闭仍在继续的主会话子代理准入的整树 `drainDescendants`；中断授权在父会话存在时使用真实父会话 |
| `test/service.test.js` | 新增 desktop 无 `roots()` 时顶层会话可用、子会话不可用、移交拒绝的回归 |
| `test/runtime.test.js` | 新增两条冷停止回归：有目标释放的宿主可完成并置 `interrupted`；desktop 无 `drainChildren()` 时不得调用整树释放，只中断确切的子会话并保留 `unknown`，且 ancestor 授权使用真实父会话 |
| `scripts/check.mjs` | 静态检查同步新的 engines/peer 值 |

未改 Host/Engine/Store/RPC/CAS/权限/文件读取合同；`client.js`、locale、`index.js`、`cordis.patch.yml`、`icon.svg` 与 0.4.1 逐字节一致。

## 静态与自动化

| 检查 | 结果 |
|---|---|
| `node scripts/check.mjs` | 通过：13 入口/模块、双语键平衡、locale 与消息表一致、无颜色字面量、manifest/图标安全 |
| `node --test test/*.js` | **240 项通过，0 失败/取消/跳过**（0.4.2 记录；当前 282 项见 `AGENTS.md`）；0.4.1 基线为 237，新增 3 项 desktop API 回归 |
| 回归价值 | 无 `roots()` 与无 `drainChildren()` 两组用例在 0.4.1 上会失败；其余为既有行为护栏 |

## 隔离 Docker 实际启用

- 镜像 `dsh-keystone-verify:0.2.2-rc.1-desktop`（ID `sha256:1745b7c74f44f8609a3137bc0fc107bd4142c283e73ffe88bf7127debf829bc4`）以现有隔离验证镜像为底，把 desktop app.asar 的 `dsh/` 子树逐文件复制到 `/opt/desktop-dsh`；**容器内 dsh 就是 desktop 的同一份代码**，`dsh --version` 为 `0.2.2-rc.1`，运行时包为 `@deepseek-ai/dsh-desktop-runtime 0.2.2-rc.1`，Web UI 构建串 `0.2.2-rc.1-4e7f363` 与 desktop 一致。容器 Node 为 24.22.2（desktop 内置 24.21.0），这是本验证与 desktop 的唯一运行时补丁级差异。
- 运行参数：`--network=none --read-only --user 1000:1000 --cap-drop=ALL --security-opt=no-new-privileges --pids-limit=512 --memory=4g --cpus=4 --tmpfs /tmp`；插件只从只读 `/bundle/keystone.tgz` 离线安装。
- 安装命令：`dsh plugin --profile web add --offline --ignore-scripts /bundle/keystone.tgz`；**未授予任何 exact-version exemption**，exit 0。挂载的归档 SHA-256 为 `9ef58905…`，已记录在 `/out/bundle.sha256`。结果：`+ dsh-keystone file:/bundle/keystone.tgz`，profile dependency 记录为 `file:/bundle/keystone.tgz`，`dsh.profile.bundles` 包含 `dsh-keystone`，安装版本 `0.4.2`，门禁判定 desktop 0.2.2-rc.1 被 `engines.dsh` 接受。
- 为了得到真实会话而不引入模型凭据，先在容器内执行 `dsh --profile headless "smoke session for compat"`；该命令因没有 `DEEPSEEK_API_KEY` 以 `MISSING_CREDENTIAL` 结束，但已持久化一个真实会话日志。随后启动 `dsh web --no-open --host 127.0.0.1 --port 3080`，用 Chromium 通过真实 token URL 打开。
- 浏览器断言全部通过：侧栏出现 `Keystone`；点击后面板出现 `New project`、`Loaded 0 / 0`、`Start your first project`，说明 Host 的 `overview` 查询已执行并返回 0 个工程；设置页出现 `Keystone settings`；没有 `业务操作被拒绝`、`INFRASTRUCTURE_ERROR` 或 `WORKSPACE_MISMATCH`。若 `roots()` 回退不生效，这里会直接显示 `INFRASTRUCTURE_ERROR`。
- 宿主日志 `/tmp/web.log` 无 `TypeError`、`is not a function`、`INFRASTRUCTURE_ERROR`、`drainChildren` 或 `roots is not`。
- 最终输出：

```json
{"ok":true,"dshVersion":"0.2.2-rc.1","runtimePackage":"@deepseek-ai/dsh-desktop-runtime 0.2.2-rc.1","desktopBuildHashMatch":true,"installWithoutExemption":true,"bundleSelected":true,"panelOpened":true,"hostQueryRendered":true,"settingsRendered":true}
```

- 证据：`.cache/compat/rc1-out/keystone-list.png`、`keystone-settings.png`、`result.json`、`manifest.json`、`bundle.sha256`；脚本 `.cache/compat/verify-rc1.sh`、Dockerfile `.cache/compat/Dockerfile.desktop-rc1`；镜像通过 `.cache/compat/extract-asar-dsh.mjs` 从 app.asar 提取的 `dsh/` 子树构建（提取树在验证后清理，镜像保留）。

## 精确 desktop 运行时（Electron-as-Node + 真实数据）

- 用 desktop 的 Electron 44.7.0 以 `ELECTRON_RUN_AS_NODE=1` 运行 app.asar 内的 dsh 0.2.2-rc.1，Node 24.21.0；独立 `DSH_HOME`，安装 0.4.2 源码（link），不授予 exemption。
- 将既有 UI 夹具数据库复制到独立 HOME，并把 `projects.workspace_root`/`data_path` 与尝试的 `projectRoot` 重写到该 HOME 的真实目录；这是测试夹具适配，不改变插件业务逻辑。
- 实际渲染：工程列表 2 个工程；打开第一个工程后概览（阶段、需要你处理、成果）、工作、交付、记录、设置页均正常；日期为本地 `YYYY-MM-DD HH:mm`；无 `INFRASTRUCTURE_ERROR`。截图：`.cache/compat/host-verify/01-project-list.png`、`02-overview.png`、`03-records.png`、`04-settings.png`。
- 这是对 desktop 的 dsh 宿主与 Web 客户端的验证，不是 desktop Electron 窗口/GTK 路径的启动验证；本轮没有重启用户的 desktop GUI。

## 独立复审

| 轮次 | 结论 | 证据 |
|---|---|---|
| 深度复审 r01 | 第一轮 **NOT_READY**：desktop 冷停止误用整树 `drainDescendants` 会让继续中的主会话关闭子代理准入；归档滞后；崩溃章节声称“插件空闲”与会话证据矛盾。修复后复核 **READY_WITH_NOTES**：无 `src/` 级 P1，剩余 P2 为文档旧句并已修正。 | `.changes/keystone-0.4.2-desktop-compat/reviews/r01-independent.md` |
| 简化复审 r01 | **SIMPLIFY** → 删除整树分支、dead payload、重复授权映射与 dead `signal`，合并冷停止测试；复核 **KEEP_AS_IS**。 | 同上 |

## 未覆盖与边界

- 容器和精确运行时都没有模型凭据：真实成功执行、运行中状态、停止成功后的交付、原生模型端到端路径未实测。`drainChildren` 回退用真实服务接口形状的夹具覆盖，不等同于真实 spawn 子会话在 desktop 进程内的释放。
- desktop 缺少 `drainChildren()` 时，冷停止只能中断确切子会话并把尝试保留为 `unknown`；宿主没有公开的“按子会话 dispose”API，不能把中断当作已结束，后续仍需核对。
- 没有在 desktop Electron 窗口内重新安装/重启验证，也没有复现或重跑导致 2026-11-05 崩溃的 CDP 探测；desktop 主进程/GTK 崩溃路径不在 Docker 的 `dsh web` 范围内。
- desktop 构建与 npm 0.2.2-rc.1 的 API 差异只按插件实际使用面核对；future 0.2.2 预发布若再改 API，仍需按同一方法确认。
- Docker 默认英文界面；中文界面在同一 client 代码上已由 0.4.1 的历史中文验证覆盖，本轮未在容器内切换语言再跑一遍。
- 容器 Node 24.22.2 与 desktop 24.21.0 的补丁级差异未单独做 A/B；dsh 代码与 desktop 完全相同。
- 无 commit/push/远程发布；0.4.1 归档与源码基线保留，可回装。


## v0.9.0 阶段可视化简报与 Swarm 合约门禁验证

- **静态契约与构建门禁**：`node scripts/build-client.mjs --check` 与 `node scripts/check.mjs` 全部通过（22 个 JS 入口/模块语法校验、0 运行时依赖、`client.src.js` 零硬编码 `#hex/rgb()/rgba()` 颜色字面量、中英文 `MESSAGES` 键集合 1:1 对齐、SVG 安全清洗门禁通过）。
- **全量单元与并发回归测试**：`node --test test/*.js` 共执行 569 项测试（532 通过、0 失败、37 按平台条件跳过），其中 `test/v090-swarm-visual.test.js` 覆盖：
  1. `visualBrief` 结构契约校验、伪造 `source` 拦截、越界锚点 ID 拒绝与零幻觉自动合成；
  2. `layoutVisualBriefGraph` 与 `StageVisualBriefCard` 在含环与中英文混排标签下的 LR/TB 无重叠 SVG 渲染；
  3. `src/scopes.js` 乘积自动机相交判定、同 Story worktree 互斥 `ownedPaths` 并发双写与逐提交 SHA 精确归因、DSH `agentTeams` `writeScopes` 透传、以及零 Token 越界自动打回重做闭环；
  4. 异构 `workerSeat` / `reviewerSeat` 路由、原生 `outputSchema` 结构化审查、`scaffold_audit` 三轨只读并发摸底与多模态块保留/转发。
