---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Load lifecycle, maintenance command sequence and stale-response handling."
---
# Runtime Flow

## Object Lifecycle

On mount/session change, reset useWorkbench state and advance its epoch before starting workspace/overview effects. Cleanup invalidates the outgoing epoch and aborts all tracked controllers. Each new request captures session/epoch; overview/detail requests also carry the existing sequence/selection guards. Only current responses may update state.

## Home Sequence

1. React runs the reset effect and establishes clean session refs/state.
2. Workspace and overview effects start with the current epoch. Workspace discovery uses current root, persisted project bindings and the optional registry, without saved-session enumeration.
3. The Host returns the normal project/capability envelope. The Client accepts only a current response and marks the catalog loaded.
4. Selecting a project loads its requirement by stable ID; later focus/visibility refresh and watch behavior retain current guards.

A session switch during steps 2–3 invalidates the old response. The new session must still get usable loads. Test the effect/state interaction rather than checking declaration order alone.

## Maintenance Sequence

1. Open the terminal requirement by ID from any valid root session. The Host resolves the saved project binding and returns independent maintenance capabilities.
2. The user explicitly chooses archive/unarchive. The Client sends a command that obtains a trusted commandId, retaining the requestId and expectedRevision.
3. Service admission validates live actor/root status and rejects child writes. Engine authorization allows the real-user exception without changing leaderSessionId.
4. Existing terminal, active-attempt and archive-state guards run; store CAS/receipt/event behavior remains authoritative.
5. The Client accepts a current write result, updates detail/authority and refreshes the catalog under the current filters. Archiving may remove the project from the default list; that is the existing filter contract.

## Transfer Sequence

The user opens the explicit transfer action, selects a different real root target and submits a trusted command. Replay is checked first. For a new write the service validates live root identity, canonical target workspace equal to the project's stored execution root, then rechecks identity/root and directory stability after await. The engine updates leaderSessionId only after successful admission. No archive action triggers this sequence implicitly.

## Failure and Rollback Sequence

A stale/aborted load releases its controller without overwriting the new session. A current query failure uses the existing error surface and can be refreshed. Optional registry failure keeps current/project roots usable.

A forbidden child/foreign agent request, missing real command, invalid transfer target, active execution, wrong status or stale revision returns the existing structured error and must leave facts unchanged. An uncertain write is inspected/refreshed and retried with the same requestId only; it is not silently resent under a new key.

## State Transitions

| State | Entered by | Exits to | Invariant |
|---|---|---|---|
| Reset | Mount/session change | Loading | New epoch before request stamp. |
| Loading | Workspace/overview effects | Loaded/error/obsolete | No persisted session-list dependency. |
| Obsolete | Session switch/cleanup/newer request | Discarded | Cannot replace current catalog/detail/capabilities. |
| Terminal visible | Delivered/cancelled, unarchived | Archived via valid command | Same project ID and leader, no active execution. |
| Archived | Valid archive transition | Terminal visible via unarchive | Ordinary edits remain rejected. |
| Explicit transfer | Real user command | New leader or unchanged on error | Target same canonical project workspace. |

## Traceability

AC-H1/H2 map to reset-first and bounded candidate discovery; AC-H3 maps to obsolete state. AC-D1/D2/D3 map to trusted actor/child admission; AC-D4 maps to Client action presentation; AC-D5 maps to transfer validation; AC-D6 maps to domain guards. Planned tests are in [plan.md](../plan.md); no executed behavioral evidence is asserted here.
