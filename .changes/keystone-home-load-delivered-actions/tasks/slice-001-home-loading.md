---
artifact: task-slice
status: draft
tags: [implementation]
description: "Restore deterministic first home load."
---
# Slice: Home Loading

## Objective and Scope

AC-H1–AC-H3 from [requirements.md](../requirements.md), design D1. Service workspaces removes persisted session listing while retaining current/project/registry candidates; Client useWorkbench resets before load effects and retains stale-response guards. No cache/retry framework, dependencies or feature expansion. Host/Client owners kept disjoint writes.

## Steps and Acceptance

- [x] Remove persisted sessionController.list; preserve current/project/registry roots and canonical deduplication.
- [x] Reset before load effects; retain abort/epoch/sequence guards.
- [x] Exercise actual hook first mount/session switch and obsolete response behavior through local regression tests.
- [x] Review retained workspace candidate/failure behavior through focused service tests and independent source review.

## Validation and Review

See [r01](../reviews/implementation-r01.md): r2 full 317 pass/0 skip, independent Client 72 pass/0 skip and Service+Routing 27 pass/0 skip, generated-client and static checks passed. Browser candidate first opening rendered rows with zero refresh/focus/visibility events; current scope two cards/all scope three. One 668.4ms synthetic instrumentation sample includes CLI overhead and is not a benchmark. Browser session switching is not separately claimed; local hook regressions cover that path.

Final copy-only build/static/Client checks and independent review passed; r2 browser SHA remains tied to its pre-copy candidate. **READY_WITH_NOTES — implementation verified**; test-commit and delivery approval await the real user.

## Rollback

Revert only scoped service/hook/generated changes; no migration. Preserve neighboring changes and real project facts.

## Open Decisions

No implementation choice remains. Commit of test changes and delivery require real user confirmation; no user_acceptance recorded.
