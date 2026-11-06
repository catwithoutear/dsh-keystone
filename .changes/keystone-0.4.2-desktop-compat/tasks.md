---
artifact: tasks
status: in_progress
tags: [tasks]
description: "0.4.2 实施、验证、证据与未覆盖项清单"
---
# 任务与证据

| # | 任务 | 状态 | 证据 |
|---|---|---|---|
| 1 | 复现 0.4.1 在 0.2.2-rc.1 的安装拒绝 | done | `docs/verification.md` §1；temp profile CLI 输出 |
| 2 | 确认 desktop 实际 API 与 npm 包差异 | done | 运行中 Host Service 目录；app.asar `dsh-agent/lib/index.js`；npm 0.2.2-rc.1 diff |
| 3 | 定位 0.4.1 打开 Keystone 的 `roots()` 失败 | done | 精确 desktop 运行时宿主 stderr `TypeError`；修复后同路径通过 |
| 4 | 修复 roots/drainChildren 兼容与版本门禁 | done | `src/service.js`、`src/runtime.js`、`package.json` |
| 5 | 增加 desktop API 回归测试 | done | `test/service.test.js`、`test/runtime.test.js`；240 项全绿 |
| 6 | 精确 desktop 运行时真实界面验证 | done | `.cache/compat/host-verify/01..04.png`；2 工程列表/概览/记录/设置 |
| 7 | 同版本 Docker 启用验证 | done | `.cache/compat/rc1-out/keystone-list.png`、`keystone-settings.png`、`result.json`、`manifest.json`、`bundle.sha256`（r02 SHA `9ef58905…`） |
| 8 | 崩溃日志时间线复核 | done | `diagnosis.md` §3；崩溃日志 + 会话两条 CDP 调用 |
| 9 | 独立复审 | pending | `reviews/` |
| 10 | 最终归档与 SHA | done | `dist/dsh-keystone-0.4.2.tgz`，178,640 B/22 成员，SHA-256 `9734d0e6…`；runtime 与 r02 候选逐字节一致 |

## 未覆盖

- 无模型凭据：真实成功执行/停止/等待未端到端实测；drain 回退只由夹具覆盖。
- 未重启用户 desktop GUI，未重复 2026-11-05 的 CDP 探测。
- Docker 默认英文界面；未在容器内切换中文复测。
- 未对 Node 24.22.2 与 24.21.0 做 A/B。
