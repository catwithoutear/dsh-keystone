---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Scope and authority constraints plus honest readiness checks."
---
# Constraints and Self Check

## Hard Constraints

- Two bugs only. 0.7.5 features are shipped and must not be reimplemented.
- No commit/push/release/install, dependency, migration or ACL broadening.
- Ordinary mutation remains leader-only. Cross-root archive/unarchive needs a real command and preserves project/leader identity.
- Children cannot archive, unarchive or transfer and cannot widen task ownership. Real user acceptance and transfer remain explicit user actions.
- Transfer targets a live different root in the same canonical execution workspace, retaining post-await identity validation and replay behavior.
- Client output is generated from hand-written source; no manual bundle patch.
- Shared filesystem scopes are disjoint; the documentation writer owns only this change workspace and CHANGELOG.md.

## Anti-pattern Checks

Do not fix slow discovery with an unrelated session cache; do not hide the first-response bug with delayed refresh. Do not enable archive by widening canMutate or auto-transferring leadership. Do not trust source='user' without commandId for the foreign-root exception. Do not allow a child through because its payload uses the user channel. Do not claim a structural validator or static contract proves GUI rendering or acceptance.

## Readiness Self Review

| Item | State |
|---|---|
| User direction and strict non-goals recorded | Recorded; not an independent design review. |
| Current source owners, topology and failure paths | Draft source-backed record. |
| Acceptance and planned regression targets | Recorded in requirements/plan/slices. |
| Solution/pack/task-set independent review | Pending lead. |
| Implementation/build/tests | Pending executor evidence. |
| Rendered GUI and real user acceptance | Not claimed; lead/user boundaries preserved. |
| Artifact validator | See change-record slice for actual execution. |

## Gate

READY_WITH_NOTES for verified implementation, per [r01](../reviews/implementation-r01.md), which supersedes the initial planning-time evidence states above. Source/R1/copy review and r2 browser evidence are complete with recorded limits. Test-commit and delivery approval remain with the real user; no user_acceptance is recorded and no separate retrospective planning review is fabricated.
