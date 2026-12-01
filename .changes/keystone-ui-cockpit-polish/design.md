# 设计说明：`keystone-ui-cockpit-polish`

## 纯数据助手区块（`KEYSTONE_COCKPIT_HELPERS`）

在 `client.src.js` 的 `KEYSTONE_BOARD_HELPERS_END` 之后新增独立标记块，保留全部既有测试的 `part()` 切片边界：

- `autopilotPipelineSteps(conductor, req, scope)`: 按当前 `scope`（`*`、共享 `''` 或特定 `storyId`）过滤 stage / workspace / task / attempt / `host_run` 验证，返回 `{ key, state }[5]`（状态取值 `'done' | 'active' | 'waiting' | 'failed' | 'idle'`）。
- `classifyDiffLines(diffText, maxLines = 400)`: 按 `\r?\n` 拆分、裁剪单个末尾空行并将每行归类为 `'meta' | 'hunk' | 'add' | 'del' | 'ctx'`，超过 `maxLines` 显式返回 `truncated: true` 与 `totalLines`。
- `sortVerificationsForDisplay(verifications)`: 非破坏性返回新数组，`host_run` / `hostProof` 优先，其次按 `createdAt` 降序、原序号升序。

## 主题与静检不变式

- 全部新增样式仅引用 `--ks-*`（映射到宿主 `--dsw-alias-*`）与 `color-mix(in srgb, ...)`，不引入任何 `#hex`、`rgb()` 或 `rgba()` 字面量。
- 全部 17 个新增 UI 文案键在 `client.src.js` `MESSAGES`、`locale/en.json` 和 `locale/zh.json` 保持 1:1 严格一致。

## 安全与权限边界

- `ReportsView` 的「批准检查点 / 退回修改」仅预填 `decision: 'approved' | 'changes_requested'` 并锁定 `['checkpointId', 'reportId', 'reportVersion']` 后打开 `ActionForm`；提交仍强制走 `user` 真实命令信道（`USER_ONLY`）。
- 兼容无上下文的隔离 VM 单元测试：`ReportsView` 使用 `typeof ReadinessContext !== 'undefined'` 与直接权限字段判断，避免引入全局隐式依赖。
