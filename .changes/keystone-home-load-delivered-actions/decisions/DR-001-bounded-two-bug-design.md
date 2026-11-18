---
artifact: decision-record
status: draft
tags: [decision]
description: "Record the user's already selected two-bug design and boundaries."
---
# Decision: Bounded Two-Bug Design

## Context and Authority

The direct user assignment and lead's follow-up authorize fixing home loading and delivered actions, with the design already selected. Timeline tree `tree-bbbe023cbd99662e`, task `change-record`. This records that instruction; it is not a new user acceptance event or independent design review.

## Options and Criteria

| Decision | Selected approach | Alternative and rejection reason |
|---|---|---|
| Workspace loading | Remove persisted session enumeration; keep current/project/registry roots | Cache/timeout would preserve unnecessary I/O and add lifecycle state. |
| Hook lifecycle | Reset before dependent load effects; preserve stale guards | Delayed refresh/retry hides initial invalidation and adds work. |
| Maintenance authority | Separate archive/unarchive from generic leader mutation; real command exception | Broad canMutate enables unrelated writes; automatic transfer conflates user intentions. |
| Transfer | Explicit user action with existing live same-workspace target validation | Implicit takeover weakens the settled ownership boundary. |

Criteria: reliable initial load, stable project identity, least change, child/task isolation, truthful user command authority, no new dependency/migration or ACL expansion.

## Evidence and Assumptions

[research.md](../research.md) names inspected source. 0.7.5 changelog establishes shipped features. The shared working tree is being implemented concurrently, so final semantic and test evidence must be reconciled by the lead. No timing benchmark is assumed.

## Reopen Trigger

A source/verification finding that contradicts the accepted behavior, trusted command path, child isolation or transfer validation returns to design.md and the lead. Routine implementation details do not reopen settled user decisions.

## Consequences

A topology pack is needed across Host/engine/Client boundaries. Record review and actual test evidence separately; do not label this decision as reviewed/frozen or as real user acceptance.
