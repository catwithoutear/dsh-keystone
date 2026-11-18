---
artifact: design
status: draft
tags: [design]
description: "Settled loading and terminal-action design with explicit authority boundaries."
---
# Design

## Behavior Summary

A first home opening should show the available projects without waiting on a saved session catalog or losing its initial responses to reset. A real user in another root session can archive/unarchive the same terminal project without acquiring leadership. Editing and execution continue to require the current leader. Transfer remains an explicit user decision.

## Current Behavior and Source Owners

[research.md](research.md) records inspected source. KeystoneService owns trusted actor/routing and capabilities; KeystoneEngine owns transaction admission and persisted facts; useWorkbench owns request lifecycle; the workbench menu/form/transport consume projected authority.

## D1: Deterministic Loading

Remove sessionController.list from KeystoneService.workspaces. Reuse current root, stored project binding roots and the optional registry; preserve canonicalization, deduplication, titles, current marker and existing result bounds. Do not change quickstart's create/prompt path or general session services.

Declare the useWorkbench reset effect before workspace/overview loading effects. Reset and abort obsolete session work before capturing the new load epoch. Keep existing fresh-response guards and cleanup. No arbitrary delay, retry loop, background cache or new persistent state.

## D2: Independent Maintenance Eligibility

Keep canMutate tied to the leader and non-archived context. Preserve the leader's existing native execution control permissions: terminal action/menu eligibility must not newly reject run cancel/reconcile on cancelled projects when the existing runtime contract allows them. Expose archive and unarchive eligibility separately, considering terminal status, current archive state, active attempts and caller binding. The client may offer an action only when the projected capability permits it; it must not infer write authority from a loaded project or archive status alone.

A cross-root archive/unarchive exception is valid only for actor.kind=user with a trusted commandId. Client archive UI must use the command transport when obtaining this authority; an authenticated HTTP user source alone is insufficient for the exception. Quickstart already requires a user at the Host boundary; routing its Client call through the command transport repairs the same caller-channel omission and does not introduce a new feature or new authority. Preserve existing leader/agent mutation behavior. The service rejects bound children before engine execution and rejects unbound subagents at root admission. Do not add archive to the child write allowlist or broaden generic mutation authority.

Route by requirementId using the existing stored project binding. The caller's workspace may differ for archive maintenance; the project ID, binding and leaderSessionId stay unchanged. Archive guards still require delivered/cancelled status, no active attempts and an actual archive-state transition. Archived facts remain read-only except allowed maintenance.

## D3: Terminal Menu and Explicit Transfer

Hide pause/resume and deliver when the terminal/archived state rejects them. Show edit/reopen-related entries only where the existing domain state permits them. Offer archive/unarchive through their independent capabilities. Provide an explicit transfer action when available; never perform takeover as a side effect of opening or archiving a project.

Transfer continues to require a real user command. The target must be a different live root agent in the same canonical execution workspace, with identity/root status rechecked after directory canonicalization. Preserve replay before target observations and do not silently rewrite workspace bindings. Existing user-acceptance and checkpoint checks are unchanged.

## Compatibility and Failure

No migration, schema change, new dependencies or public action removal. The capability projection may add explicit fields; all consumers must deny absent/false eligibility and preserve existing read-only reasons. Core guards remain authoritative when a stale menu races another mutation. CAS and idempotent receipts stay in SqliteStore; uncertain writes retain their original requestId for inspection/retry. Invalid targets and permission failures must produce the existing structured errors without saving unintended facts.

## Implementation-Design Trigger

The change crosses Host/engine/client boundaries and changes load lifecycle plus action admission. A topology pack is required. This populated draft records the user's settled direction; no solution, pack or task-set review is claimed. The lead owns readiness and review evidence before closing implementation.

## Detailed Design Index

| Area | Document |
|---|---|
| Source and problem | [research.md](research.md), [requirements.md](requirements.md) |
| Code ownership | [implementation-design/02-code-topology.md](implementation-design/02-code-topology.md) |
| Interface responsibilities | [implementation-design/03-class-design.md](implementation-design/03-class-design.md) |
| Runtime and stale work | [implementation-design/04-runtime-flow.md](implementation-design/04-runtime-flow.md) |
| Failure, retry and rollback | [implementation-design/05-error-model.md](implementation-design/05-error-model.md) |
| Ordered verification plan | [plan.md](plan.md), [implementation-design/06-implementation-plan.md](implementation-design/06-implementation-plan.md) |

## Verification and Open Evidence

Acceptance IDs AC-H1–AC-H3 and AC-D1–AC-D6 in requirements.md own the behavior. Focused local tests and static checks do not prove desktop rendering or a real user acceptance event. This writer records no completed test/review/acceptance; the lead will attach final evidence and any remaining gaps.
