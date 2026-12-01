# 实施计划：`keystone-ui-cockpit-polish`

1. 在 `.worktree/feat/ui-cockpit-polish` 隔离分支 `feat/ui-cockpit-polish` 开展改造，并离线符号链接主工作区 `node_modules` 以便无网构建 `client.js`。
2. 新增 `KEYSTONE_COCKPIT_HELPERS`（`autopilotPipelineSteps`、`classifyDiffLines`、`sortVerificationsForDisplay`）与零字面量主题 CSS 规则、双语词条（17 个键）。
3. 改造 `Workbench`（`.ks-readiness-status`）、`LeaderContinue`、 `ReadinessPanel`、`ArtifactFile`、`EvidenceView`、`ReportsView`、`CheckpointEvidencePacket`、`ProjectOverview` 与 `AutopilotBar`。
4. 在 `test/client-data.test.js` 和 `test/client-workbench.test.js` 补充纯函数及组件探针测试；运行 Node 22 与离线 Node 24 容器全量静态与单元测试。
5. 使用本地 `dsh-keystone-verify:0.2.2-rc.3-current` 精确桌面运行时容器执行无网 Chromium Web UI 渲染，检查 1440 亮/暗、390 窄屏及 Delivery/Records/Modal 截图并核对 `docOverflow === 0`。
6. 进行独立 UI 与契约复审，修补发现项，更新 `docs/usage.md`、`docs/verification.md`、`CHANGELOG.md` 与 `.changes/` 并提交分支。
