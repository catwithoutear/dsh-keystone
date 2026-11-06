---
artifact: timeline-index
status: draft
tags: [timeline]
description: "0.4.2 desktop 兼容修复的事实时间线"
---
# Timeline

| 时间（Asia/Shanghai） | 事件 | 证据 |
|---|---|---|
| 2026-11-05 22:20 | 0.4.1 安装并启用（applied） | `plugin-operations/operations.jsonl` |
| 2026-11-05 22:41-22:42 | 宿主 CDP 探测期间 desktop 崩溃并写出日志 | `diagnosis.md` §3 |
| 2026-11-06 08:33 | desktop 当前 profile 已升级到 0.2.2-rc.1；keystone 未在 bundles 中 | profile `package.json` |
| 2026-11-06 09:12 | 构建同源 desktop dsh 的 Docker 验证镜像 | `.cache/compat/Dockerfile.desktop-rc1` |
| 2026-11-06 10:09 | Docker 启用验证复跑通过（r02 归档，安装无 exemption、面板查询、设置页） | `.cache/compat/rc1-out/result.json`、`manifest.json`、`bundle.sha256`、截图 |
| 2026-11-06 10:11 | 精确 desktop 运行时真实数据界面截图复跑完成（当前源码） | `.cache/compat/host-verify/*.png` |
| 2026-11-06 10:12 | 最终归档 `dist/dsh-keystone-0.4.2.tgz` 打包；runtime 与 r02 候选逐字节一致 | SHA-256 `9734d0e6…`，`docs/verification.md` |
