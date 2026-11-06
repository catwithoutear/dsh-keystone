---
artifact: diagnosis
status: reviewed
tags: [diagnosis]
description: "0.4.1 在 desktop 0.2.2-rc.1 上的安装门禁、真实 API 差异与 2026-11-05 崩溃的因果边界"
---
# 诊断

## 1. 安装被精确版本门禁拒绝

0.4.1 `engines.dsh = "0.2.2-alpha.2"`。用 desktop 同源 dsh 0.2.2-rc.1 安装本地 tgz，dsH 在 pnpm 前拒绝并恢复 profile：

```text
Plugin dsh-keystone@0.4.1 is incompatible with dsh 0.2.2-rc.1:
requirements {"engines.dsh":"0.2.2-alpha.2"}.
dsh: restored package.json, pnpm-lock.yaml, and node_modules.
```

这是直接可复现的“升级后不兼容”，不是运行时崩溃。

## 2. desktop 0.2.2-rc.1 构建与 npm 同版本包不同

`app.asar` 的 `@deepseek-ai/dsh-desktop-runtime` 为 0.2.2-rc.1，`dsh-agent`/`dsh-subagent` 的版本号也与 npm `@deepseek-ai/dsh@0.2.2-rc.1` 相同，但构建内容不同（缺少运行所有权与 `roots()` 等能力）：

| API | desktop（app.asar，运行中 Service 目录/源码） | npm 0.2.2-rc.1 | 0.4.1 后果 |
|---|---|---|---|
| `ctx.agents.roots()` | 不存在（`get/list/register/enter/announce`） | 存在 | 打开 Keystone 即 `TypeError: roots is not a function`，面板 `INFRASTRUCTURE_ERROR` |
| `ctx.subagents.drainChildren(parent, ids)` | 不存在（只有 `drainDescendants(parents)`） | 存在 | 冷停止路径 `TypeError`，尝试只能保留 `unknown` |
| `engines.dsh` 运行时 | 0.2.2-rc.1 | 0.2.2-rc.1 | 精确 alpha.2 钉死，安装被拒 |
| schemastery | 3.19.0 | 3.19.0 | peer `~3.18.6-alpha.1` 声明不匹配（optional，未在安装门禁报错） |

复现：在 Electron-as-Node 的精确 desktop 运行时里给 0.4.1 授予 exact-version exemption，安装并打开 Keystone；宿主 stderr 捕获到 `KeystoneService.assertRoot` 的 `this.ctx.agents.roots is not a function`。这把“不兼容”从版本号猜想收窄到了两个具体 API。

## 3. 2026-11-05 崩溃

崩溃日志 `crash-2026-11-05T14-42-10-368Z-host.log`（app `0.2.2-alpha.2.20261029.17`）只记录 `dsh desktop host stopped` 与桌面主进程的 `GLib-GObject-CRITICAL ... g_object_ref/g_object_unref`，没有插件异常、SQLite 错误或 Keystone 调用栈。

0.4.1 是**热应用**到已运行两天的宿主：`operations.jsonl` 的 0.4.1 记录与 11-03 起同一 `runId a4135612`，下一次宿主生命周期 `3e0a3d2e` 在 14:50 才出现；`application: applied` 且无 `restartReason`，与 HMR 在运行宿主内应用一致。

时间线：

1. `14:20:18Z` 安装并热启用 0.4.1。
2. `14:25:11Z`、`14:25:31Z`、`14:32:01Z` 已有宿主 Electron binding 探测；当时没有立即写出崩溃日志。
3. `14:29:57Z` Keystone 面板已打开并返回 1 个工程（`loaded 1/1`）；`14:34:03Z` 进入设置页；`14:38:38Z` 工具结果 `remounted keystone`。插件不是空闲的。
4. `14:41:13Z` CDP 在宿主目标执行 `process.getBuiltinModule('module')._load('electron', null, true)`。
5. `14:41:24Z` 该调用返回 `ERR Cannot find module 'electron'`；桌面主进程开始输出 GLib 断言。
6. `14:41:34Z` 下一次工具调用继续探测 `process._linkedBinding('electron_browser_*')`；无结果。
7. `14:41:45Z` turn interrupted；`14:42:10Z` 写出崩溃日志。

结论：**因果未证实**。崩溃日志没有把崩溃归因到插件代码，但插件在崩溃前已打开面板、返回工程并进入设置页，因此“插件从未运行”的简单解释不成立，也不能排除热应用、UI 交互或宿主探测的组合。时间上最接近的机制仍是宿主内 Electron binding 探测（`_load('electron')` 返回错误后约 67 ms 出现第一条 GLib 断言），但更早的同类探测说明它不是唯一关联。本轮不重复该高危探测，也没有复现插件驱动的崩溃；如果用户能在“只安装/启用、不做 live 探测”路径复现，需要新日志重新定位。不宣称插件已被排除。
