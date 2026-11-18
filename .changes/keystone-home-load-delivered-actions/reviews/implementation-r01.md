---
artifact: review-round
status: reviewed
tags: [review]
description: "READY_WITH_NOTES: implementation verified; commit and delivery approval pending"
---
# Implementation Review Round 1

## Decision

`READY_WITH_NOTES` — implementation verified. Independent source review, r2 browser candidate verification and final banner-copy checks are complete. Test-commit approval and delivery confirmation remain pending with the real user; no user_acceptance is recorded.

Independent reviewer agent-6 completed the post-R1 re-review with no open source blockers and separately marked the final inline/en/zh copy correction READY. Read-only simplification review recommended no additional changes: removing the full persisted-session scan needs no cache, existing epoch/abort/sequence guards protect distinct races, and the shared eligibility predicate is proportionate. The isolated browser r2 result is verified for its exact candidate SHA. Final source differs only by reviewed banner wording; no final rebuilt package is claimed to have the browser-tested r2 hash.

## Scope and Authority

Exactly two bugs: first home loading and delivered-project action permissions. [design.md](../design.md) and [requirements.md](../requirements.md) own behavior and acceptance. Timeline `tree-bbbe023cbd99662e`, documentation task `change-record`; lead owns delivery and supplied execution/review results. This writer only updates this change workspace. Browser fixture user commands exercise the application command channel; they are not real project user acceptance or authority to commit tests.

## Findings

| ID | Severity | Source | Finding | Resolution |
|---|---|---|---|---|
| R1 | P2 (confidence 9) | Independent reviewer agent-6 | Client action eligibility incorrectly rejected native run cancel/reconcile on cancelled projects. | Resolved in [client.src.js](../../../client.src.js#L1918) and [client.src.js](../../../client.src.js#L2173): exact run cancel/reconcile preserves !archived and canMutate before the cancelled gate; terminal decide/whitelist also corrected. Actual hook regression in [test/client-workbench.test.js](../../../test/client-workbench.test.js#L247-L270) verifies both RPCs and rejects invalid terminal actions. Agent-6 re-review accepted the fix. |

## r2 Build, Tests and Package

| Check | Evidence / status | Limits |
|---|---|---|
| `npm run build:client` | Lead reports r2 passed; generated client 1,828,258 bytes. | Describes the r2 candidate, before subsequent banner-copy changes. |
| `node scripts/check.mjs` | Lead reports 17 passed, exit 0. | Static contracts, not rendering proof. |
| `node scripts/build-client.mjs --check` | Lead reports exit 0. | Generated output fresh at r2 gate. |
| `git diff --check` | Lead and independent reviewer report exit 0. | Whitespace check. |
| `node --test --test-reporter=spec test/*.js` | Inspected [unit-r2.log](../../../.cache/verify-home-actions/unit-r2.log#L342-L349): 317 passed, 0 failed/cancelled/skipped/todo, duration 8496.820673ms. Supersedes the pre-R1 315-test run. | Real SQLite/filesystem/temporary Git with controlled model doubles; no real-model or desktop-window claim. |
| Focused tests | Lead reports Client 72 pass and Host service 25 pass. Independent agent-6 rerun: Client 72 pass/0 skip; Service+Routing 27 pass/0 skip. | Four optional DOM cases skip where their optional DOM dependency is absent; the local 317-test r2 run had zero skips. |
| Package | Lead's r2 [tarball](../../../.cache/verify-home-actions/bundle-r2/dsh-keystone-0.7.5.tgz): SHA-256 `27f0c1f63911a7e409f6d425a754684f5281ce58bb070b9dca4352411b5d077a`, 27 members. Browser result independently names the same archive SHA. | Identity belongs to this candidate, not a later copy rebuild or release. |

## Browser r2 Evidence

Read [result.json](../../../.cache/verify-home-actions/runs/candidate-27f0c1f6/result.json), [runtime-identity.json](../../../.cache/verify-home-actions/runs/candidate-27f0c1f6/runtime-identity.json), [initial-load-timing.json](../../../.cache/verify-home-actions/runs/candidate-27f0c1f6/initial-load-timing.json), archive/unarchive state snapshots, console/error output and cleanup receipt. Lead separately inspected the screenshots. This writer did not operate the browser or independently inspect screenshot pixels.

- Result: verified; fidelity exactly as reported: **equivalent for isolated desktop-code Web runtime; not Electron window or real profile**. Clean HOME, offline runtime, DSH 0.2.2-rc.1 / Node v24.22.2, image `sha256:1745b7c74f44f8609a3137bc0fc107bd4142c283e73ffe88bf7127debf829bc4` and archive SHA above. Lead reports runtime exit 0.
- Initial project rows rendered with zero refresh clicks, zero focus events and zero visibility events after first Keystone opening. Current scope showed two cards and all-workspace scope three (counts supplied by lead; result records the filter check). Timing 668.4000015258789ms from instrumentation to rows, CLI wall 912ms: one synthetic sample including CLI setup/click overhead, **not a performance benchmark**. The visible Host Reconnect control was used before opening Keystone; no silent claim of an initially connected Host.
- Delivered foreign-root menu enabled archive and explicit transfer, disabled ordinary edit, and hid pause/deliver. Actual click/form archive persisted revision 13; [state-archived.json](../../../.cache/verify-home-actions/runs/candidate-27f0c1f6/state-archived.json) shows user commandId `cmd-5f807fbd-2`. Actual unarchive persisted revision 14; [state-unarchived.json](../../../.cache/verify-home-actions/runs/candidate-27f0c1f6/state-unarchived.json) shows commandId `cmd-5f807fbd-4`. Same requirement ID and `leaderSessionId=nonexistent-home-actions-seed-leader` remained unchanged.
- Archive hid the card from default view; archive-only showed it; unarchive restored it. Explicit transfer opened its form and was cancelled without submission, so no leader transfer was committed.
- [browser-errors.txt](../../../.cache/verify-home-actions/runs/candidate-27f0c1f6/browser-errors.txt) is empty. [browser-console.txt](../../../.cache/verify-home-actions/runs/candidate-27f0c1f6/browser-console.txt) contains one startup connection retry warning. Evidence includes 01–12 screenshot/snapshot groups and [host.log](../../../.cache/verify-home-actions/runs/candidate-27f0c1f6/host.log).
- [cleanup.json](../../../.cache/verify-home-actions/runs/candidate-27f0c1f6/cleanup.json): browser close, Docker stop and runtime collection exit 0; container absent. Browser worker edited no source/docs/tests, changed no real profile, committed/published nothing. Retained evidence owner is lead / tree-bbbe023cbd99662e / review-verify-release.

## Acceptance Coverage and Remaining Limits

| Acceptance | Current evidence |
|---|---|
| AC-H1/H2/H3 | Initial browser opening without refresh/focus/visibility plus inspected source and hook/service regression evidence. Session-switch/stale response behavior is covered by local tests, not a separate browser session-switch claim. |
| AC-D1/D4 | Foreign-root archive/unarchive click+form, menu observations, persisted revision/commandId and unchanged identity/leader; hide/archive-only/restore. |
| AC-D2/D3/D6 | Local actor/child/state/active-execution regression tests and independent source review; browser uses an isolated terminal fixture. |
| AC-D5 | Local transfer validation/replay/race tests; browser opens and cancels explicit transfer form only. |

## Final Copy Gate

The inline/en/zh viewing-banner wording was corrected because the former "To change anything" statement contradicted available archive buttons. Lead reports managed job `bash-a1ceb39e86c049ea` exited 0 for final `npm run build:client` (client.js 1,828,531 bytes), 17 static checks, generated-client check, Client 72 tests, git diff whitespace check and package dry-run. These are reported results from the lead; this writer did not execute the implementation commands.

Independent agent-6 marked the copy change READY: the two keys agree across inline/en/zh; restoring those two lines yields the previously reviewed Git blob (lead supplied abbreviated identity `3eb630c4...`), establishing the bounded no-logic-change comparison. The lead therefore did not repeat r3 browser verification. The actual r2 browser pass and screenshots remain attached to SHA-256 `27f0c1f63911a7e409f6d425a754684f5281ce58bb070b9dca4352411b5d077a`; the final copy build is different and has no asserted matching hash.

Desktop Electron window rendering, real user profile/model execution and actual user acceptance remain outside this evidence. Four optional DOM cases may skip in CI without the optional dependency. The user requires confirmation before tests enter a commit; the user explicitly granted that approval and selected PR+squash merge, release 0.7.6 and plugin-manager installation through the confirmation tool on 2026-11-18. That human answer authorizes delivery; readiness and fixture commandIds do not themselves confer authority.
