---
artifact: tasks
status: reviewed
tags: [implementation]
description: "Verified implementation checklist; real user commit and delivery decisions pending."
---
# Tasks

**READY_WITH_NOTES — implementation verified**. [Review r01](reviews/implementation-r01.md) owns the executed evidence, independent review, browser fidelity and remaining limits. The lead's Timeline governs assignments.

## 1. Implementation

- [x] Home-loading AC-H1–AC-H3: [slice-001](tasks/slice-001-home-loading.md); source/hook/service checks and first browser opening without refresh/focus/visibility.
- [x] Delivered-actions AC-D1–AC-D6: [slice-002](tasks/slice-002-delivered-actions.md); authorization/state regressions, R1 fix, foreign-root click/form archive/unarchive and transfer form without submission.
- [x] Source-backed change record and symptom changelog: [slice-003](tasks/slice-003-change-record.md).
- [x] Final inline/en/zh banner copy corrected; independent no-logic-change review and fresh build/static/Client checks passed.

## 2. Validation

- [x] r2 full suite: 317 passed, 0 failed, 0 skipped; focused and independent re-runs recorded.
- [x] r2 build/static/generated-client and package identity recorded; final copy build/static/Client/package dry-run passed.
- [x] Independent agent-6 source and copy reviews READY; R1 resolved, simplify read-only no additional recommendations.
- [x] Exact r2 browser candidate verified with result/timing/state/screenshots and cleanup evidence; no Electron window or performance benchmark claim.
- [x] Actual change-workspace validator: 0 errors / 0 warnings; rerun after final record edits.

## 3. Real User Decisions

- [ ] User confirms whether local test changes may enter a commit (explicit approval required).
- [ ] User confirms the intended delivery action; no commit/push/release/real-profile installation has been authorized by this record.
- [ ] Real user acceptance, if required, comes from an actual user command; no user_acceptance is recorded here.

These pending decisions do not invalidate completed implementation checks and are not silently inferred from test fixture commandIds or review readiness.
