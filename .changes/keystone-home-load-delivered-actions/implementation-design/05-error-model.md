---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Existing rejection, replay and cleanup contracts retained by the fixes."
---
# Error Model

## Error Categories

| Failure | Owning boundary | Caller-visible effect | Retry / recovery | Planned check |
|---|---|---|---|---|
| Aborted/obsolete load | useWorkbench | Discard old response; retain new session data | New session's normal load or explicit refresh | Delayed session-switch response. |
| Optional registry failure | Service workspaces | Current/project candidates remain | Normal query retry; no saved-session fallback | Throwing registry fixture. |
| Foreign ordinary mutation | Engine authorize | NOT_LEADER / existing denial | Explicit real-user transfer if desired | Foreign root/agent negative. |
| User authority absent | Service/engine command checks | Existing USER_ONLY or NOT_LEADER as appropriate | Real command, not forged JSON | Foreign user without commandId. |
| Bound/unbound child | assertChildWrite / assertRoot | FORBIDDEN / PROJECT_NOT_OPEN | Parent owns any project action | Child user-source and archive/transfer negatives. |
| Non-terminal/archive-state mismatch | set_archived / execute | STAGE_BLOCKED / INVALID_INPUT / ARCHIVED | Inspect current fact; choose valid action | State matrix. |
| Active execution | set_archived | WORKSPACE_BUSY | Reconcile actual execution before archive | dispatching/running/cancelling/unknown cases. |
| Invalid transfer target | Service mutate | NOT_FOUND / FORBIDDEN / WORKSPACE_MISMATCH | Choose a valid live root in same canonical workspace | Existing target-race/replay regressions. |
| Stale revision | Store transaction | STALE_REVISION | Refresh and reassess intent | CAS regression. |
| Uncertain write | Client transport | Existing pending outcome surface | Inspect then preserve original requestId | Existing replay semantics; focused regression if changed. |

## Idempotency

Keep (session,requestId) receipt semantics and same-key parameter checks. Do not change transaction shape. Transfer replay must precede fresh target validation; a target closing after successful transfer must not invalidate the saved receipt. New command transport must not turn an ambiguous outcome into an automatic fresh write.

## Cleanup and Partial Failure

Hook cleanup advances epoch and aborts tracked controllers; completed requests release their controller. Queries do not mutate facts. Failed authorization or domain guards must leave revision/event/leader/archive facts unchanged. No new persisted intermediate state or data cleanup is introduced.

## Rollback

Code rollback is limited to the fix and matching generated output. No schema migration exists. Do not erase real archive/transfer facts to make a test pass, change the user's HOME/profile, or revert sibling edits. Controlled regression fixtures use temporary data only.

## Observability

Use existing structured envelopes and UI error/pending surfaces. No new logs, metrics or instrumentation dependency is required. Record actual focused/full command results with fidelity and browser gaps in the lead's evidence; structural artifact validation is not runtime evidence.
