# A 批证据：契约与文档前置说明

| 发现 | 落点 |
|---|---|
| 1 绑定失效范围 | `README.md`「流程顺序与失效边界」；`src/contracts.js` `complete_story`/`record_verification` 描述 |
| 2 Story 验证 touch 最终阶段 | `README.md` 同节；`record_verification` 描述 |
| 4 report_stage 验证覆盖 | `README.md` 同节；`report_stage` 描述 |
| 6 complete_story 前置 | `complete_story` 描述；README 同节 |
| 7 summary 必填 | `complete_story` 描述 |
| 11 渲染诊断 | 验证脚本失败时输出页面文本/弹窗/窗口；见 `story2/open-failure.txt` 既有行为（本轮不改脚本） |
| 12 未定义令牌兜底 | README 同节注明 `--dsw-alias-bg-elevated` 未确认定义与兜底写法；客户端当前未引用该 token |
| 3/8 规则预告 | `review_task`/`update_task` 描述标注现状与 B 批计划 |

门禁：`node scripts/check.mjs` 通过；`node --test test/*.js` 285 通过 0 失败。
