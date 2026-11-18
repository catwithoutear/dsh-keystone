---
artifact: research
status: draft
tags: [research]
description: "Bounded current-source evidence for the selected fixes."
---
# Research

## Context and Sources

This record was prepared from the shared working tree, not an isolated snapshot. Siblings may edit implementation concurrently. Stable symbol references identify ownership; the lead must reconcile final source and test evidence.

| Source | Inspected responsibility |
|---|---|
| [CHANGELOG.md](../../CHANGELOG.md), 0.7.5 | Archive, retention, workspace filters and Insight changes are existing features. |
| [src/service.js](../../src/service.js), KeystoneService.entryFor/response/capabilities | Root/child routing; stable requirement ID resolves stored execution binding; capability projection controls UI affordances. |
| [src/service.js](../../src/service.js), workspaces | Adds current root, project binding roots, registry entries, then awaits sessionController.list; canonicalizes/deduplicates and caps candidates. |
| [src/service.js](../../src/service.js), handleAdmitted/assertChildWrite/mutate | Trusted actor construction, source/commandId, child writes, transfer target identity and canonical workspace validation. |
| [client.src.js](../../client.src.js), useWorkbench | Workspace/overview effects were declared before reset; reset advances epoch and cleanup aborts tracked controllers. |
| [client.src.js](../../client.src.js), rpc/ActionForm/Workbench | User decision transport, client permission selection, action menu and archive banner must consume independent maintenance capabilities. |
| [src/engine.js](../../src/engine.js), authorize/execute/set_archived/transfer_leader | Transaction authorization, terminal-state allowlist, terminal-only archive, active-attempt guard, explicit leader identity update. |
| [test/service.test.js](../../test/service.test.js), [test/core.test.js](../../test/core.test.js), [test/client-data.test.js](../../test/client-data.test.js) | Existing authorization, archive, transfer and client projection regression locations. Test files were located; no test run is claimed here. |

## Findings

1. Loading has two separable causes: optional persisted session enumeration adds latency to workspace discovery, and effect declaration order lets reset invalidate initial request epochs. Fix the owner of each behavior rather than adding a retry or delay.
2. Ordinary mutation and archive maintenance are different permissions. Broadening canMutate would enable unrelated actions in a foreign root session; the UI needs explicit eligibility and the Host/engine remain authoritative.
3. The trusted project ID already routes reads/mutations to the stored execution root. Cross-root user maintenance can reuse that routing without moving data or requiring an ownership change.
4. Child restrictions apply before engine execution, and unbound subagents fail root admission. Preserve both paths even when a request claims user source.
5. Transfer currently validates live target identity, root status, canonical same-workspace directory and identity stability after await. Replay precedes fresh target observation. These are retained safeguards.
6. Source changed concurrently while this record was prepared. Any new authorization branch visible during inspection is implementation work in progress, not independently verified completion.

## Minimal Implementation Disposition

Selected levels: reuse the repository's routing, actor and capability model, then make direct local changes. Deleting unnecessary persisted enumeration and moving reset before dependent effects needs no new cache, retry framework or state model. Explicit archive eligibility avoids a broad permission relaxation. Retain epoch, abort, sequence and current-session guards because delayed/obsolete responses can otherwise win. Preserve command transport and engine commandId checks for real-user exceptions. No dependency, migration or new abstraction is justified.

## Tool and Knowledge Gaps

CodeGraph reported no index for this repository; built-in source reads were used and no index was created. The projected workflow skill's loop-contract reference was missing; the canonical agent-harness-core/rules/loop-contract.md was read as permitted by the lead. The change helpers are not on PATH; their Node entry points are used directly. No external project knowledge was needed for the settled task; current source and the explicit user design control.

## Evidence Status

Source inspection is partial evidence of the failure paths. No timing benchmark, browser regression, implementation test or independent review has been performed by this writer. The artifact validator result belongs in the change-record slice after it runs.
