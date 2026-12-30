# Keystone 兼容性

本文说明 0.4.2 支持的运行环境、desktop 与 npm 同版本构建的差异、精确 desktop 验证门禁，以及仍未覆盖的范围。详细取证过程见[验证记录](verification.md)，桌面兼容变更的过程记录见 [.changes/keystone-0.4.2-desktop-compat](../.changes/keystone-0.4.2-desktop-compat/README.md)。

## DSH 0.4.0-rc.1 兼容与 L3 Desktop QA 修复（`fix/dsh-040-qa-fixes`，2026-12-29）

- **版本范围**：`engines.dsh` 扩展至 `>=0.2.2-alpha.2 <0.4.1-0`，覆盖 DSH `0.4.0-rc.1`（实测桌面构建 `0.4.0-rc.1-925d291`）。
- **DSH 0.4 工作区环境解析（`src/service.js`）**：`workspaceRegistry.list()` 不再直接返回 `path` 时，通过 `workspaceRegistry.environments.mainDirectory(defaultEnvironmentId)` 解析工作区主目录，并保留旧版 `item.path` 兼容路径。
- **客户端交互与无障碍修复（`client.src.js` / `client.js`）**：`QuickstartDialog` 补齐 `Escape` 退场（忽略 IME 组合与提交进行中状态）；`Workbench` 切换工程/页签改用 `panelRef.current?.focus({ preventScroll: true })` 并配合 `.ks-root { scroll-padding-top: 64px }` 与 `choose()` 滚动复位，消除吸顶栏下沿裁切；样式表通过 `ctx.effect` 挂载至 `document.head` 消除输入框快捷按钮 ARIA `accName` 的 CSS 源码污染；`package.json` 的 `test`/`verify` 统一限定 `node --test test/*.js`。
- **验证边界**：已在隔离 Linux X11 Desktop（`dsh-desktop-qa`，DSH `0.4.0-rc.1-925d291`）完成离线安装、亮/暗双主题渲染、依赖图真鼠点击展开/收起（`15→17→15`）及录屏/无损 PNG 复核；未覆盖真实模型端到端执行与日常 `~/.dsh` 热升级（详见[验证记录](verification.md)）。

## DSH 0.3.0-rc.1 兼容与上游自动同步（v0.10.7，2026-12-13）

- **版本范围与依赖栈**：`engines.dsh` 扩展至 `>=0.2.2-alpha.2 <0.3.1-0`，覆盖 `@deepseek-ai/dsh@0.3.0-rc.1`（宿主要求 Node `^24.22.3 || >=26.13.1`，配套 `@deepseek-ai/cordis@4.2.0`、`@deepseek-ai/schemastery@3.20.0`）。
- **声明式 `continuable` SubagentProvider 兼容（`src/delegation.js`）**：DSH `0.3.0`（`@deepseek-ai/dsh-subagent@0.3.0-rc.1` 与 `@deepseek-ai/dsh-subagent-spawn-in-process@0.3.0-rc.1`）移除了 `SubagentProvider.prepareContinuable()`，改用声明式 `continuable: true` 与 `inheritsParentContext`。`DelegationCoordinator` 现同时识别 `continuable === true` 与旧版 `prepareContinuable`：在新版宿主上，临时单次 `workflowGuard` provider 声明 `continuable: true`，并在 `startLocalNamed` 调用 `materialize()` 之前读取 `get inheritsParentContext()` 的精确时机完成父级身份、不可变 `cwd` 与 `workingDirectory.ensure` 检查，消除升级到 `0.3.0-rc.1` 后所有同目录任务静默降级为 `workflow-guard-unavailable` 的问题，同时完整保留 `0.2.2`–`0.2.3-alpha.4` 的 `prepareContinuable()` 路径。
- **上游自动巡检与自动 PR 工作流**：新增 `scripts/sync-dsh-version.mjs` 与 `.github/workflows/dsh-upstream-sync.yml`（每 6 小时及手动触发），自动检测 npm `@deepseek-ai/dsh` 新发布版本、更新兼容范围、执行真实 `dsh plugin --profile web add` + `--dump-config` 实装门禁，并在全绿时自动创建/更新 PR（失败时提取随包 `docs/upgrade-guide` 摘要创建诊断 Issue）。

## 原生委派接入（未发布变更，2026-11-19）

以下新增行为按公开能力探测，不更改现有 `engines.dsh` 或 Team 默认模式。后续章节继续保留 0.4.2 的历史身份/验证记录，不作为本次新代码的实测证据。

- 可选 `workflowEngine.start`、`workflow/agent-start`、公开 `subagents.registerProvider` 与原 `spawn.prepareContinuable` 齐备、父 cwd 与任务 cwd 相同时使用固定单专家 Workflow。每次运行的局部公开 provider 在 manager 捕获不可变 cwd 后、child 创建前核对身份/目录及原 spawn 仍有效，再原样调用其准备方法；每条结束路径注销局部名，manager 负责后续冷恢复。其他 worktree 或缺能力走原 `spawn`，不修改父 cwd。
- 可选 `agentTeams` 提供完整公开方法且用户已启用 Team 时创建/关联任务；不可用或关闭时保留工程受管执行，不伪造 Team 关联。
- 当前安装的 `subagents.startActivation` 使用顶层 `parent/prompt/cwd`，旧支持版本使用 `request`；在一次调用中携带一致的兼容字段，绝不在启动结果不明后换形状重启。
- 当前安装的 Workflow 实现会吞掉 child 清理错误。完成/取消需要独立核对真实成员、后代、队列与结束事件，不能仅据 Workflow dispose fulfilled 释放责任；缺被动观察能力时保持 `unknown`。未绑定 child 且失去 holder 也保持未知。

源码/夹具与真实模型、精确 Desktop 安装分开记在[验证记录](verification.md)，不把可安装版本范围当作每个可选 API 都存在。

## 一、版本与身份

| 项 | 值 |
|---|---|
| 插件版本 | 0.4.2（[package.json](../package.json)） |
| 适用 DSH | `>=0.2.2-alpha.2 <0.2.3-0`（含 0.2.2-alpha.2、0.2.2-rc.1、0.2.2 正式版；排除 0.2.3 预发布） |
| Node | `>=22.13.0`（使用 `node:sqlite`） |
| `@deepseek-ai/schemastery` | peer `>=3.18.6-alpha.1 <4`（optional；匹配 0.2.2-rc.1 的 3.19.0，同时保留 alpha.2 可用性） |
| desktop 构建 | `@deepseek-ai/dsh-desktop-runtime 0.2.2-rc.1`，Web UI 构建串 `0.2.2-rc.1-4e7f363`，内置 Node 24.21.0 |
| 分发 | 本地归档（`npm pack` 产物），由 DSH 插件管理安装；不发布到 npm |

安装门禁使用 `semver.satisfies(..., { includePrerelease: true })` 判断 `engines.dsh`（实现观察；本轮由本地安装结果验证，未由 CI 复跑该检查）；因此 0.4.1 的精确值 `0.2.2-alpha.2` 会把 desktop 升级到 0.2.2-rc.1 后的安装直接拒绝（错误文本见[验证记录](verification.md)「问题与根因」第 1 节）。0.4.2 改为范围后，alpha.2、rc.1 与正式版都被接受。

## 二、desktop 与 npm 同版本构建不同

desktop 的 `@deepseek-ai/dsh-desktop-runtime` 版本号是 0.2.2-rc.1，但 `dsh/` 子树里的 `dsh-agent` 与 `dsh-subagent` 构建与 npm 同名同版本包不同。插件实际使用面核对结果：

| 插件使用的 API | desktop 0.2.2-rc.1-4e7f363 | npm 0.2.2-rc.1 | 0.4.2 处置 |
|---|---|---|---|
| `ctx.agents.roots()` | **不存在**（`AgentRegistry` 只有 `get/list/register/enter/announce`） | 存在 | 新增 `isRootAgent` 能力探测：有 `roots()` 时保留原检查；缺失时以 `get(id) === agent` 与持久 `header.origin !== 'subagent'` 判定，任一项不满足即拒绝 |
| `ctx.subagents.drainChildren(parent, ids)` | **不存在**（只有整树 `drainDescendants`） | 存在 | 新增 `releaseColdChild`：有目标释放时释放确切子会话；desktop 缺失时只中断该子会话并以 `RUNTIME_UNCONFIRMED` 保留未知，**不**调用整树释放 |
| `engines.dsh` | 运行版本 0.2.2-rc.1 | 0.2.2-rc.1 | 从精确值改为 `>=0.2.2-alpha.2 <0.2.3-0` |
| `@deepseek-ai/schemastery` peer | 3.19.0 | 3.19.0 | 放宽到 `>=3.18.6-alpha.1 <4` |

复现证据：在精确 desktop 运行时（Electron-as-Node，Node 24.21.0）为 0.4.1 授予 exact-version exemption 后安装并打开面板，显示 `业务操作被拒绝 · INFRASTRUCTURE_ERROR`，宿主 stderr 为 `TypeError: this.ctx.agents.roots is not a function`（0.4.1 的 `assertRoot`；0.4.2 的回退实现见 `src/service.js:99-106`）。修复后同一运行时、同一独立 HOME 不再出现该错误，工程列表正常返回。

**结论**：不要把"版本号相同"当作"代码相同"。新增宿主 API 依赖时，必须在精确 desktop 运行时或同源代码的容器里核对，而不是只看 npm 包版本。

## 三、精确 desktop 验证门禁（只能本地执行）

被接受的 desktop 证据必须满足"容器内 dsh 与 desktop 是同一份代码"：

1. 从 `/opt/DeepSeek Harness/resources/app.asar` 提取 `dsh/` 子树到本地目录（脚本 `.cache/compat/extract-asar-dsh.mjs`）。
2. 以现有隔离验证镜像为底，把子树复制到 `/opt/desktop-dsh` 构建镜像（`.cache/compat/Dockerfile.desktop-rc1`），校验映像内 `dsh --version` 为 `0.2.2-rc.1`、运行时包与 Web UI 构建串与 desktop 一致。
3. 以 `--network=none --read-only --user 1000:1000 --cap-drop=ALL --security-opt=no-new-privileges --pids-limit=512 --memory=4g --cpus=4 --tmpfs /tmp` 运行，插件只从只读 `/bundle/keystone.tgz` 离线安装，**不授予任何 exact-version exemption**。
4. 浏览器断言：侧栏出现 Keystone、面板可打开并返回工程计数、设置页可渲染，且没有 `INFRASTRUCTURE_ERROR`、`WORKSPACE_MISMATCH` 或 `TypeError`。
5. 记录归档 SHA-256、镜像 ID、退出码与截图（脚本 `.cache/compat/verify-rc1.sh`，输出在 `.cache/compat/rc1-out/`）。

这一步**无法在 GitHub Actions 中重建**：`app.asar` 只存在于本机 desktop 安装，仓库不入库该二进制，公开 CI 也没有它。因此 CI 只跑静态检查与单元测试（见 [.github/workflows/verify.yml](../.github/workflows/verify.yml)）；发版说明必须写明 desktop 证据来自本地隔离镜像。

0.6.5 沿用相同的 `engines.dsh` 范围与 desktop 能力探测；1.0.0 只是未发布的草案标签，本轮 Docker 同源验证记录见[验证记录](verification.md)的 1.0.0 草案节。

## 四、已验证与未验证

**已实际验证**（详见[验证记录](verification.md)）：

- 隔离 Docker 中，容器内 dsh 与 desktop 同源：离线安装 0.4.2 无 exemption 成功，门禁接受 0.2.2-rc.1，面板与设置页可渲染，无 `TypeError` 或 `INFRASTRUCTURE_ERROR`。
- 精确 desktop 运行时（Electron-as-Node + 独立 `DSH_HOME` + 既有 UI 夹具数据库）：工程列表、概览、工作、交付、记录、设置页均打开过；截图保存列表、概览、记录、设置四个页面（工作/交付页未截图）。
- 静态检查与单元测试：18 个入口/模块、双语键、locale 与消息表一致、无颜色字面量、manifest/图标；282 项测试通过。

**未验证或有限**：

- 没有模型凭据：真实成功执行、运行中状态、停止成功后的交付与原生模型端到端路径未实测。
- desktop 缺少 `drainChildren()` 时，冷停止只能中断确切子会话并把尝试保留为 `unknown`；宿主没有公开的「按子会话 dispose」API，不能把中断当作已结束。
- 没有在 desktop Electron 窗口内重新安装/重启验证，也没有重跑 2026-11-05 崩溃前的高危宿主 CDP 探测；desktop 主进程/GTK 崩溃路径不在 Docker 的 `dsh web` 范围内。
- 容器 Node 24.22.2 与 desktop 内置 24.21.0 存在补丁级差异，未单独做 A/B（dsh 代码相同）。
- 容器默认英文界面；0.4.2 未在容器内切到中文再跑一遍，中文文案由 0.4.1 的历史验证覆盖。
- 桌面外壳、真实模型输出质量与所有视口/语言仍未自动化。

## 五、升级时的注意事项

- **崩溃因果未证实**：2026-11-05 的 desktop 崩溃日志只有宿主停止与 GLib 断言，没有插件栈；0.4.1 是热应用到已运行两天的宿主，时间相邻不足以归因。不要据此声称插件安全，也不要据此声称插件有罪（[README](../README.md)、[验证记录](verification.md)）。
- 新增或收窄 DSH 支持范围时，同步 `engines.dsh`、`package.json`、[README](../README.md) 兼容行、本文件与 `docs/verification.md` 的版本表，并重跑本地桌面门禁。
- 宿主 API 差异按插件实际使用面核对；0.2.2 后续预发布若再改 API，需要按同一方法重新确认。
