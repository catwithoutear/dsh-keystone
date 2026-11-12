# B3 证据：insight 分节返回

| 发现 | 落点 |
|---|---|
| 14 `insight` 单次返回偏大 | `src/engine.js` query 支持 `parts`（summary/status/graph/coverage/timeline），未知 part 返回 `INVALID_INPUT` |
| 工具投影 | `src/tools.js` 对无 graph 的分节结果单独裁剪 status/timeline；`src/contracts.js` 的 query schema 增加 `parts` |
| 兼容 | 省略 `parts` 时保持全量返回 |
| 测试 | `test/core.test.js`：分节只返回请求节、未知 part 拒绝、全量仍含 graph/coverage/timeline |

门禁：`node scripts/check.mjs` 通过；`node --test test/*.js` 289 通过 0 失败。
