---
artifact: task-slice
status: draft
tags: [implementation]
description: "Separate terminal maintenance from leader mutation and preserve user command boundaries."
---
# Slice: Delivered Actions

## Objective and Scope

AC-D1–AC-D6 from [requirements.md](../requirements.md), design D2/D3. Host service/engine and Client transport/forms/menu separate maintenance from leader mutation while retaining root/child/real-command and explicit transfer boundaries. No ACL expansion, migration or implicit takeover. Existing Host user-only quickstart was corrected onto the Client command path, not added as a new feature.

## Steps and Acceptance

- [x] Keep canMutate leader-only and current project authority guards.
- [x] Provide independent archive/unarchive eligibility with state/attempt/binding conditions.
- [x] Permit foreign-root maintenance only through a real command; preserve ID, binding and leader.
- [x] Keep agents, command-less foreign user requests and children outside the maintenance exception; retain task isolation.
- [x] Align trusted command transport, forms and terminal actions; expose explicit transfer.
- [x] Preserve transfer replay/live root/same canonical workspace/post-await validation.
- [x] Resolve R1: preserve native run cancel/reconcile permissions before cancelled terminal action filtering; correct terminal decide/whitelist.
- [x] Correct inline/en/zh banner wording so available archive actions are not contradicted; independent copy review confirms no logic difference.

## Validation and Review

[r01](../reviews/implementation-r01.md) records 317 full-suite passes/0 skips, independent Client 72 and Service+Routing 27 passes/0 skips, generated/static/build checks and final copy checks. Independent agent-6 accepted R1 at client.src.js:1918,2173 with actual hook tests in [test/client-workbench.test.js](../../../test/client-workbench.test.js#L247-L270).

Browser r2 actual nonleader click/form archive/unarchive persisted revision 13/14 with trusted commandIds, same project/leader, hide/archive-only/restore and valid terminal menu. Transfer form was opened then cancelled; no transfer was committed. Active-attempt/child/negative actor and transfer-race cases are local test/review evidence, not additional browser claims.

**READY_WITH_NOTES — implementation verified**. Exact r2 package SHA/screenshots remain separate from the final copy build. No desktop window or real user acceptance claim.

## Rollback and Remaining Decisions

Revert only in-scope source/generated/docs, preserve genuine facts. No migration exists. Test-commit and delivery approval remain pending with the real user.
