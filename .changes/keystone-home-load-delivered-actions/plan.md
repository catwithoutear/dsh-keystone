---
artifact: plan
status: draft
tags: [workflow]
description: "Ordered bounded execution plan; implementation and review evidence pending."
---
# Plan

## Goal and Context

Deliver exactly the two bug fixes in [requirements.md](requirements.md). State root and code root resolve to `/home/scutech-yyh/WORKSPACE/harness/dsh-keystone`, branch `fix/home-load-delivered-actions`; this is not a linked worktree. No coupling to another change is required. The empty Change Relations table means standalone scope, not missing implementation evidence.

The user has already settled the design in [design.md](design.md). The implementation-design pack is required for lifecycle and Host/client authority boundaries; it is draft pending the lead's review. Draft slices describe acceptance and scope, not proof of readiness or dispatch.

## Approach and Order

1. Confirm current source and the two-bug requirements; review the settled design and topology pack against current implementation. Resolve findings in their owning artifact.
2. Apply the home-loading slice: remove persisted catalog enumeration in the service and move reset ahead of loads in the hook. Preserve stale-response guards. Service/client owners coordinate their disjoint files.
3. Apply delivered-actions: keep generic mutation leader-only; implement independent archive/unarchive capability/command admission; retain child/task restrictions and transfer validation; align transport, forms and menus.
4. Run focused regressions that reach first mount/session switch and cross-root user maintenance plus authorization negatives. Build generated client output and synchronize locale/usage surfaces through their assigned owners.
5. Run repository static contracts and full tests after integration. Review all scoped source, tests and generated surfaces. Record actual commands, review findings and gaps with the lead.
6. Validate the change record using the actual Node helper. The lead registers final implementation/review evidence and leaves real user acceptance to an actual user command.

## Slice Map

| Slice | Acceptance | Dependency | Write coordination |
|---|---|---|---|
| [home-loading](tasks/slice-001-home-loading.md) | AC-H1–AC-H3 | Settled design; readiness review pending | Service owner changes workspaces; client owner changes useWorkbench. |
| [delivered-actions](tasks/slice-002-delivered-actions.md) | AC-D1–AC-D6 | Shared source contract agreed with client owner | Host/engine owner admission; client owner capability consumers/menu/transport. |
| [change-record](tasks/slice-003-change-record.md) | Record completeness, honest evidence, changelog symptoms | User design and source inspection | This writer: change workspace and CHANGELOG.md only. |

The same file is never allocated to two simultaneous writers. The lead's Timeline assignments govern actual owners. These slices are behavior/verification records and grant no new filesystem scope.

## Validation Plan

| Command or scenario | Required evidence | Current status in this record |
|---|---|---|
| Focused service/core/client regression tests | First-load/race case and actor/terminal-state matrix | Not run by documentation writer; implementation owners/lead to supply output. |
| `npm run build:client` and `node scripts/build-client.mjs --check` | Generated client reflects hand-written source | Not run by documentation writer; client owner. |
| `node scripts/check.mjs` | Repository syntax, locale, theme, manifest and UI contracts | Not run by documentation writer; lead. |
| `node --test test/*.js` | Full local regression counts and failures | Not run by documentation writer; lead. |
| Existing GUI after build/refresh, if available | Original first-opening path and terminal menu behavior | Pending; no desktop/visual claim from source or Node tests. |
| `node /home/scutech-yyh/WORKSPACE/harness/agent-harness-core/bin/harness-change-validate.js --state-root . --change keystone-home-load-delivered-actions` | Structural document validation | Run and record in change-record slice. |

## Rollback and Constraints

Revert only this fix's source/generated/doc edits under the lead's coordination; no data migration requires rollback. Do not commit, push, install or release. Preserve the user's archive facts and unrelated shared-tree edits. No review/test outcome is implied by artifact status or validator success.

## Readiness

READY_WITH_NOTES — implementation verified. [Review r01](reviews/implementation-r01.md) supersedes the planning-time pending entries above with full317/focused/static/build evidence, independent source and copy reviews, exact r2 browser candidate result and cleanup, and final copy checks. Test-commit approval and delivery confirmation remain pending with the real user; no user_acceptance is recorded. Planning artifacts remain draft unless separately reviewed; no retrospective planning review is fabricated.
