# 开发规则

本文件描述 dsh-keystone 的本地开发、测试与验证方式。分支、PR 与发版规则分别在[合并策略](merge-policy.md)与[发版策略](release-policy.md)。

## 一、前置条件

| 项 | 要求 | 说明 |
|---|---|---|
| Node | `>=22.13.0` | 依赖内置 `node:sqlite`（`DatabaseSync`），更低版本会直接失败 |
| 依赖安装 | 仅重建客户端 | 运行时零依赖；`npm install` 只为 `build:client` 安装 devDependencies（esbuild/G6） |
| Docker | 可选 | 只有精确 desktop / 真实渲染验证需要；没有 Docker 时明确记录未验证 |
| DSH profile | 可选 | 只有安装启用验证需要；安装会改动当前 profile 的全部会话 |
| desktop app.asar | 可选 | 精确 desktop 门禁需要 `/opt/DeepSeek Harness/resources/app.asar` |

## 二、命令

```sh
node scripts/check.mjs                 # 静态合同：入口/模块、双语键、颜色、icon、manifest
npm run build:client                   # 改 client.src.js 后重新生成 client.js
node --test test/*.js                  # 全量测试（当前 282 项）
npm run verify                         # check + test
npm pack --dry-run --ignore-scripts    # 核对发行成员与 files 白名单
```

- 客户端有 `build:client` 构建步骤；不要新增 `prepack`/`prepare` 安装钩子。`scripts/check.mjs` 明确断言这些钩子不存在（`:17`）。
- `client.js` 是生成物：改 `client.src.js`，同步 `locale/en.json`、`locale/zh.json` 与内联消息表（`KEYSTONE_MESSAGES_START/END`），再运行 `npm run build:client`。check 会校验 source hash 与逐键三处消息，不一致直接失败。
- 界面颜色只能引用宿主主题变量，禁止颜色字面量（check `:41`）；禁止 import 私有 Harness UI 包（`:39`）；禁止 `document.body` 注入或 iframe 兜底（`:40`）。

## 三、测试布局

| 文件 | 覆盖 |
|---|---|
| `test/core.test.js` | 业务状态机与准入规则（阶段推进、任务验收、交付与集成前置） |
| `test/contracts.test.js` | 动作 schema、`LIMITS`、请求校验与公开动作集合 |
| `test/store.test.js` | CAS（`STALE_REVISION`）、回执幂等（`IDEMPOTENCY_CONFLICT`）、history |
| `test/storage.test.js` | HOME 根、`projects/<id>`、输出读取校验、0.1.1 旧库快照与导入冲突 |
| `test/runtime.test.js` | 派发、停止请求、settle/reconcile、冷恢复；`drainChildren` 缺失时的行为 |
| `test/service.test.js` | 入口解析、`assertRoot`、子会话写入白名单、desktop 无 `roots()` 的回退 |
| `test/git.test.js` | 工作区识别、绑定、集成入队与祖先核对 |
| `test/project-routing.test.js` | 会话→工程路由与绑定恢复 |
| `test/client-data.test.js` | 客户端数据投影与格式化 |
| `test/host-fixtures.js` | 宿主夹具：假 `agents`/`subagents`/`workingDirectory`，可配置 `drainChildren` 缺失与 spawn 不可用 |

测试使用真实 SQLite、文件系统与临时 Git 目录；模型与原生子会话边界是受控替身。因此**测试通过不等于**：真实模型可用、桌面渲染正确、视觉布局正确、desktop 崩溃路径安全。

## 四、精确 desktop 验证

门禁要求"容器内 dsh 与 desktop 同一份代码"。工作区已有的本地脚本（都在 `.cache/compat/`，不入库）：

```sh
ls .cache/compat/extract-asar-dsh.mjs    # 从 app.asar 提取 dsh/ 子树
ls .cache/compat/Dockerfile.desktop-rc1  # 以隔离验证镜像为底复制子树
ls .cache/compat/verify-rc1.sh           # 构建、运行、断言、落证据
```

步骤与断言：

1. 提取 `/opt/DeepSeek Harness/resources/app.asar` 的 `dsh/` 子树；校验 `dsh --version` 与 desktop 一致（0.2.2-rc.1）。
2. 构建镜像，确认 `runtimePackage` 为 `@deepseek-ai/dsh-desktop-runtime 0.2.2-rc.1`、Web UI 构建串为 `0.2.2-rc.1-4e7f363`。
3. 以 `--network=none --read-only --user 1000:1000 --cap-drop=ALL --security-opt=no-new-privileges --pids-limit=512 --memory=4g --cpus=4 --tmpfs /tmp` 运行；插件只从只读归档离线安装，**不得**授予 exact-version exemption。
4. 断言侧栏、工程列表、设置页可渲染，且宿主日志没有 `TypeError`、`is not a function`、`INFRASTRUCTURE_ERROR`、`WORKSPACE_MISMATCH`。
5. 记录归档 SHA-256、镜像 ID、退出码、截图路径，并写进 `docs/verification.md`。

该步骤无法在 GitHub Actions 重建（`app.asar` 只在本机）。CI 因此只跑静态检查与单元测试；任何"CI 通过即 desktop 可用"的说法都是错的。

## 五、本地安装与 profile

- 安装/升级只通过 DSH 插件管理（`plugin_manager` 或 `dsh plugin --profile <name> add <abs-path-or-tgz>`）。不要手工改 profile 的 `package.json`、`pnpm-lock.yaml`、bundle 条目。
- 安装会影响当前 profile 的**全部**会话；验证前记录安装回执（版本、依赖条目、`dsh.profile.bundles`）、安装后核对实际运行的代码，而不是只看文件时间或 `import.meta.resolve`。
- Host 侧改动（`index.js`、`src/**` 的服务/工具/投影）需要重启 DSH 才能确定已加载；Client 侧改动（`client.js`、`locale`）需要刷新页面。只刷新页面不能证明 Host 代码已更新。
- 门禁拒绝安装时读拒绝原因：`engines.dsh` 不满足属于门禁行为，不是运行时缺陷；不要为了装上而临时放宽或授予 exemption 后当作验证通过。

## 六、文档与变更记录职责

- 用户可见行为变化：更新 `README.md` 与 `docs/usage.md`。
- 架构或数据流变化：更新 `docs/architecture.md`。
- 支持范围或宿主差异变化：更新 `docs/compatibility.md`、`README.md` 兼容行、`docs/verification.md` 版本表，并同步 `scripts/check.mjs` 中的 engines/peer 断言。
- 验证结论：写 `docs/verification.md`，区分源码/测试事实、隔离运行、Docker 渲染、独立复审与未覆盖。
- 非小改动先建 `.changes/<change-id>/`（`requirements`、`research`、`proposal`、`design`、`plan`，再补 `decisions`/`timeline`/`tasks`/`reviews`），完成后运行校验：

```sh
CORE="${HARNESS_CORE:-/home/scutech-yyh/WORKSPACE/harness/agent-harness-core}"
node "$CORE/bin/harness-change-doc.js" --state-root . init <change-id> --description "..."
node "$CORE/bin/harness-change-validate.js" --state-root . --change <change-id>
```

- `.changes/**` 有意入库；`.cache/**`（本地脚本与证据）、`.worktree/**`、`*.tgz`、`.keystone/**` 不入库。

## 七、提交前检查清单

```sh
node scripts/check.mjs
node --test test/*.js
npm pack --dry-run --ignore-scripts     # 成员数与 files 白名单符合预期
git diff --check origin/main...HEAD     # 分支相对 main 无空白错误
```

- 文档与代码一致：`engines`、成员数、支持的 DSH 版本不要留旧数字。
- 新增的结论必须能指到证据（命令输出、测试项、截图或会话记录）；没有证据就写"未验证"。
- 实质性改动另派一个独立 subagent 复审本轮范围；复审结论不是最终验收，仍需自己核对源文件。
