# 交付记录：Keystone 持续追踪体验改进

日期 2026-11-26。交付物为 `dsh-keystone@0.7.6` 的本地归档，已安装到 desktop profile。

## 已交付

| 内容 | 证据 |
| --- | --- |
| PR [#41](https://github.com/catwithoutear/dsh-keystone/pull/41) 合并为 `cd73842`：Story 追踪总览、可读事件与十五类精确定位、统一准入与阻塞解释 | CI Node 22/24 通过；main 上全量 582/582、构建/静态/差异干净；隔离容器真实渲染 1440/820/390、亮/暗、键盘焦点、返回、零任务 |
| PR [#42](https://github.com/catwithoutear/dsh-keystone/pull/42) 合并为 `375bc5e`：新增 `refresh_stage`，修复「阶段完成后补记证据导致 Story 永久无法完成」 | CI Node 22/24 通过；main 上全量 588/588；独立深审 REJECT 后返工，增量复验 READY_WITH_NOTES |
| 安装 | 归档 `.cache/profile-install/375bc5e4…/dsh-keystone-0.7.6.tgz`（726163 字节、28 成员、sha256 `c7ea7221…`）；已装 `src/engine.js`、`contracts.js`、`events.js`、`client.js`、`locale/*.json` 与 main 逐字节相同；运行时已加载 `refresh_stage` |

## 未纳入本次

- F-UX1（Story 行的「N 个未解决问题」没有入口）、F-UX2（advisory「建议」计入「需要你处理」且标签重复）待产品口径。
- 简化机会清单 F1–F13、O1–O12 与 `decision 30005c67` 的处置未实施。

## 已知限制与未闭合项

- **三个 Story 停在 active**：为过工作区核对执行了 `bind_workspace` 到 `main`，该动作作废了整个 Story 的已验收任务（`story.version++` 且任务 `needsReassessment`），且已完成阶段没有轻量恢复路径。经用户决定接受现状，重做成本（29 个任务）与收益不成比例。登记为 `issue-867761aa`。
- **先前的阶段证据失效死锁**：登记为 `issue-ec047c16`，已由 PR #42 的 `refresh_stage` 修复。
- **未验证**：英文界面单独渲染、事件时间线 390 窄屏截图、真实鼠标路径、reduced-motion 实测、Electron/GTK 窗口、真实模型、Node 24 本地业务测试与真实 CI 运行、旧库导入、极限性能。

## 版本与发布

版本保持 0.7.6，未打 tag、未创建 GitHub Release。分发方式为本地归档，由 DSH 插件管理安装。
