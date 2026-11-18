---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Traceable bounded implementation and verification steps."
---
# Implementation Plan

## Verifiable Steps

| Step | Requirement / design | Owner module | Validation |
|---|---|---|---|
| Remove persisted session candidate lookup | AC-H2 / D1 | Service workspaces | Fixture fails if session list is invoked; verify current/project/registry roots remain. |
| Reset before starting load effects | AC-H1/H3 / D1 | Client useWorkbench | First mount and session switch execute actual effect/request flow; obsolete responses discarded. |
| Separate terminal maintenance eligibility | AC-D1/D2/D6 / D2 | Service capabilities | Terminal/archive/attempt/caller matrix; canMutate unchanged for foreign root. |
| Trust real commands for foreign maintenance | AC-D1/D2/D3 / D2 | Service/engine/client transport | Real command succeeds; command-less/agent/child exceptions denied; same ID/leader. |
| Align menu and form/execute permissions | AC-D4 / D3 | Client | Hide invalid terminal entries; explicit transfer visible when eligible; archive capability independent. |
| Preserve transfer safeguards | AC-D5 / D3 | Service/engine | Replay, live root, same workspace, changed target/directory cases. |
| Build and verify integrated change | All | Assigned client/test owners and lead | Generated client check, static contracts, focused/full tests; browser evidence separately. |
| Record final evidence | Record contract | Lead | Actual command results/reviews/gaps; real user acceptance only from user. |

## Dependency and Handoff

Service and Client changes may proceed in disjoint files after their capability/transport contract is agreed. A service owner applies both workspace and permission edits; a Client owner applies both hook/menu edits, avoiding same-file collisions. Draft task files map behavior, not extra writer authorization. The lead reviews the pack/task set and coordinates integration.

## Coding Guardrails

Reuse existing actor, routing, engine and receipt paths. Prefer deletion/reordering and small direct capability decisions. No cache/retry architecture, generic policy framework, dependencies, schema changes, new background services, private DSH imports, or broad canMutate relaxation. Preserve existing canonicalization, child-scoped checks and target recheck semantics.

## Evidence State

No implementation command, build, regression or independent review has been completed by the documentation writer. Structural validator evidence is recorded only after execution in [slice-003-change-record.md](../tasks/slice-003-change-record.md). Overall closure stays with the lead.
