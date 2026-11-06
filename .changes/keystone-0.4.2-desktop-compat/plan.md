---
artifact: plan
status: reviewed
tags: [plan]
description: "0.4.2 的兼容修复、回归测试、精确 desktop 运行时与 Docker 验证口径"
---
# 计划

## 修复

1. `engines.dsh` 从精确 `0.2.2-alpha.2` 放宽为 `>=0.2.2-alpha.2 <0.2.3-0`；schemastery peer 放宽为 `>=3.18.6-alpha.1 <4`。
2. `assertRoot`/负责人移交改用 `isRootAgent`：`roots()` 存在时保留原检查；不存在时以存活身份 + `header.origin !== 'subagent'` 判定。
3. 冷停止新增 `releaseColdChild`：`drainChildren` 存在时目标释放；desktop 不存在时只中断确切子会话并返回 `RUNTIME_UNCONFIRMED`，**不调用整树 `drainDescendants`**——它会让仍在继续的主会话关闭子代理准入直到会话销毁。
4. 增加无 `roots()`、无 `drainChildren()` 的两组回归测试。

## 验收

- `node scripts/check.mjs` 通过；`node --test test/*.js` 全绿（基线 237 + 新增 3）。
- 精确 desktop 运行时（Electron-as-Node，Node 24.21.0）安装 0.4.2、打开 Keystone 正常，无 `INFRASTRUCTURE_ERROR`。
- Docker 内 dsh 必须是 desktop 同一份 `app.asar` 的 `dsh/` 子树；安装**不授予 exemption**、bundle 被选中、面板 Host 查询与设置页渲染；截图与宿主日志留证。
- 崩溃归因只写证据支持的结论；未复现就明确写未复现，不以安装成功替代崩溃证据。

## 回滚

- 保留 0.4.1 归档与源码基线；若 0.4.2 在用户 desktop 上仍失败，可回装 0.4.1 并用 exact-version exemption 仅在确认兼容时临时启用，不作为发布方案。
- 不修改用户 profile；本轮验证全部在独立 HOME/容器中完成。
