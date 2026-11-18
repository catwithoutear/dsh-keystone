---
artifact: change-index
status: draft
tags: [workflow]
description: "Fix first home loading and terminal project actions within existing ownership boundaries."
---
# Keystone Home Loading and Delivered Actions

## Task Summary

- Task: `keystone-home-load-delivered-actions`; documentation assignment `change-record`.
- Source: direct user-authorized fix + workflow; Timeline `tree-bbbe023cbd99662e`, parent/plan owner `session-7bcf7427-2cce-46d1-b25d-c0cfce2ee78b` (lead).
- Confirmed decisions: exactly two bugs; 0.7.5 features already shipped. Remove persisted session lookup, reset before loads, preserve leader-only mutation and child scope, allow real-command cross-root archive/unarchive, keep transfer explicit and same-workspace validated.
- State/code root: `/home/scutech-yyh/WORKSPACE/harness/dsh-keystone`; branch `fix/home-load-delivered-actions`; no linked worktree.
- User explicitly approved including the five regression test files, PR+squash merge, release 0.7.6 and plugin-manager installation through the confirmation tool on 2026-11-18. No migration, new dependency or ACL expansion.

## Change Relations

| change | type | reason |
|---|---|---|

Standalone user-defined two-bug correction. No dependency on implementing already-shipped 0.7.5 features. Behavior slices jointly repair access to the existing home/catalog and terminal-project actions under the accepted scope.

## Current Phase

- Phase/gate: **READY_WITH_NOTES — implementation verified**. User approved test inclusion and delivery; PR/CI/release/install receipts remain to be recorded. No project user_acceptance is recorded.
- Owner: lead for delivery/approval; agent-4 finishes assigned record updates and stops.
- Authoritative evidence: [implementation-r01.md](reviews/implementation-r01.md). Independent agent-6 accepted source/R1 and final copy (Client 72 and Service+Routing 27 pass/0 skip); actual hook regression is [test/client-workbench.test.js](../../test/client-workbench.test.js#L247-L270).
- r2 gate: full 317 pass/0 fail/0 skip, build/static/generated checks and 27-member package. Browser result and screenshots verified exact r2 archive SHA-256 `27f0c1f63911a7e409f6d425a754684f5281ce58bb070b9dca4352411b5d077a`: first opening without refresh/focus/visibility, nonleader archive/unarchive with persisted commandIds/unchanged leader, archive visibility roundtrip and explicit transfer form cancelled. Browser/container cleanup complete.
- Final copy gate: lead reports build (client.js 1,828,531 bytes), 17 static checks, generated check, Client 72, diff check and package dry-run exit 0; independent copy review READY with no logic difference. The final copy build is not claimed to share the r2 browser-tested package hash; no r3 browser rerun was required by the lead.
- Limits: isolated desktop-code Web runtime, not Electron window or real profile/model execution; one synthetic 668.4ms sample includes CLI overhead, not a benchmark; optional DOM cases may skip without their dependency. Synthetic commandIds are not project user acceptance.
- Artifact validation: actual helper 0 errors / 0 warnings; final rerun after these record edits.
- Next checkpoint: lead submits the approved test/source/document scope, merges through PR+CI, and prepares the separate 0.7.6 release.
- Superseded interpretation: a prior independent plan treated 0.7.5 features as unshipped. The current direct request controls.

## Task Tag Registry

| tag | description |
|---|---|
| `change-scope` | Evidence and decisions specific to this change. |

## Artifact Index

All statuses remain draft unless a real review changes them; artifact validation alone does not establish readiness. The regulated helper's `index` command returns the complete machine inventory; child indexes below list regulated files.

| Artifact | Status | Purpose |
|---|---|---|
| [requirements.md](requirements.md) | draft | Two-bug scope and AC-H1–H3 / AC-D1–D6. |
| [research.md](research.md) | draft | Inspected source owners, minimality and evidence limits. |
| [proposal.md](proposal.md) | draft | Selected bounded repair and alternatives. |
| [terminology.md](terminology.md) | draft | Root, leader, maintenance and command vocabulary. |
| [design.md](design.md) | draft | Load lifecycle and authority/terminal-action contract. |
| [implementation-design/README.md](implementation-design/README.md) | draft | Index for seven populated topology/interface/flow/error/plan/constraint documents. |
| [plan.md](plan.md) | draft | Ordered integration and validation plan. |
| [tasks.md](tasks.md) | reviewed | Executed checks complete; real user decisions remain unchecked. |
| [tasks/README.md](tasks/README.md) | draft | Three helper-created task slices. |
| [decisions/README.md](decisions/README.md) | draft | Accepted-direction record; no independent review claim. |
| [timeline/README.md](timeline/README.md) | draft | Scope correction and stable handoff boundary. |
| [reviews/README.md](reviews/README.md) | reviewed | READY_WITH_NOTES: implementation/browser/copy verified; user commit and delivery decisions pending. |
| [specs/README.md](specs/README.md) | draft | No separate delta spec; requirements/design own acceptance. |
