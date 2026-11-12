# B2 证据：重评与跨 iteration 替代

| 发现 | 落点 |
|---|---|
| 8 `update_task` 仅 reason 被拒 | `src/engine.js`：无字段变化但 `reason` 非空时直接返回 outcome，事件仍记录，任务版本不变 |
| 5 `supersedes` 无法跨 iteration | `src/engine.js`：允许 `previous.iteration === s.iteration - 1` 的成果被替代 |
| 测试 | `test/core.test.js`：reason-only 不 bump 版本且产生一条 `task.updated` 事件；reopen 后 supersedes 旧成果，旧成果不再 current |

门禁：`node scripts/check.mjs` 通过；`node --test test/*.js` 289 通过 0 失败。
