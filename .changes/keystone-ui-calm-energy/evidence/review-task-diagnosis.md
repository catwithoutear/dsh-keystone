---
artifact: evidence
status: draft
tags: [evidence]
description: "review_task 返回 value is not lossless JSON 的真实原因与处置"
---
# review_task 失败原因（已定位）

## 结论

`review_task` 的失败**不是数据库或写事务问题，也不只是响应过大**，而是：

1. 我提交的 6 条检查文本与任务验收项**不逐字一致**（验收项带反引号，如 ``在 `.ks-root` 上…``、``node scripts/check.mjs``），
2. 引擎因此抛出 `INVALID_INPUT: Review check must uniquely name a current task criterion`，
3. 工具层把该**业务错误**投影成了 `value is not lossless JSON`，掩盖了真实错误；调用确实没有写入（revision 未变、任务仍 `submitted`）。

## 验证方式

在 `.cache/diag/keystone.sqlite`（只读备份）上用同一引擎复现：

- 用不带反引号的检查文本：`INVALID_INPUT`；
- 用数据库里的原文（或 `criterionId`）：review 成功，且返回结果通过 JSON 无损检查（violation: null）。

随后在真实工程上用 `criterionId` + 原文重试，`review_task` 成功：任务 `accepted`，revision 66。

## 两个可复用教训

1. **review 检查必须逐字匹配，优先传 `criterionId`**；不要凭记忆重写验收文本。
2. `report_stage` 的 `verificationIds` 必须包含该阶段**所有 current 验证**。早前为排查额外记的一条 `agent_report` 验证（`verification-f570b3e4`）也必须列入，否则 `advance_stage` 报 `STALE_REPORT`。

## 工具层缺陷（仍成立）

业务拒绝（`INVALID_INPUT`/`CHECK_FAILED`）在 `review_task` 上被报成 “not lossless JSON”，会误导排查方向；建议宿主把业务错误原样透出，而不是在错误投影阶段失败。
