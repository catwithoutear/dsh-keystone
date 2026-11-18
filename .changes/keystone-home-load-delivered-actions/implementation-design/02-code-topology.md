---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Current subsystem ownership, file mapping and dependency limits."
---
# Code Topology

## Subsystem Topology

Keystone is the single business subsystem. The Client renders projected facts and user actions; the Host service resolves trusted actor and project context; the engine authorizes and changes facts inside the existing store transaction. Host workspace/session APIs are external capabilities, not a new subsystem owned by this change.

## Module Topology

| Module | Source anchor | Change / retained responsibility |
|---|---|---|
| Host entry/routing | [src/service.js](../../../src/service.js): entryFor, handleAdmitted | Preserve stable project binding and root/child admission. |
| Workspace discovery | [src/service.js](../../../src/service.js): workspaces | Remove persisted session enumeration; keep current/project/registry sources, canonicalization and result bounds. |
| Capability projection | [src/service.js](../../../src/service.js): capabilities | Separate archive/unarchive eligibility from canMutate; match actual caller and terminal/attempt conditions. |
| Domain admission | [src/engine.js](../../../src/engine.js): authorize, execute, set_archived | Real-command exception for cross-root maintenance; preserve leader/child/terminal guards and CAS. |
| Transfer validation | [src/service.js](../../../src/service.js): mutate | Retain live root, canonical same-workspace, post-await identity and replay checks. |
| Client request lifecycle | [client.src.js](../../../client.src.js): useWorkbench | Reset before loads; retain tracked abort controllers and epoch/sequence checks. |
| Client permissions and transport | [client.src.js](../../../client.src.js): rpc, execute, ActionForm | Consume independent maintenance eligibility; real command transport for user exception. |
| Client actions | [client.src.js](../../../client.src.js): Workbench menu, ArchiveBanner | Hide invalid terminal actions; expose explicit transfer and eligible archive/unarchive. |
| Generated/localized surfaces | [client.js](../../../client.js), [locale/en.json](../../../locale/en.json), [locale/zh.json](../../../locale/zh.json) | Build generated output; maintain exact locale key parity when touched. |
| Regression seams | [test/service.test.js](../../../test/service.test.js), [test/core.test.js](../../../test/core.test.js), [test/client-data.test.js](../../../test/client-data.test.js) | Focused behavior and authorization checks; add a bounded hook seam if existing client tests cannot execute effects. |

## Dependency Rules

| Rule | Allowed | Forbidden | Reason |
|---|---|---|---|
| Workspace sources | Current root, project bindings, public registry | Persisted session enumeration in home candidate discovery | Avoid unnecessary blocking I/O. |
| Client authority | Host capabilities plus domain-valid presentation | canMutate broadened to make archive clickable | Preserve generic ownership. |
| User authority | Trusted service actor + real commandId | JSON-provided identity or synthetic user acceptance | Preserve human decision boundary. |
| Child writes | Existing CHILD_WRITES/task validation | Adding archive/transfer or alternate project access | Preserve delegated scope. |
| Persistence | Existing engine/store contracts | Schema changes or data move | Unnecessary for these repairs. |
| DSH integration | Existing public services and Slot | Private DSH import or replacement server | Repository/runtime boundary. |

## Write Coordination

The lead owns Timeline scheduling. Host/engine writer and Client writer coordinate behavior but do not edit each other's files. A service writer owns all service changes even though they serve both bug slices. The change-record writer owns only `.changes/keystone-home-load-delivered-actions/**` and CHANGELOG.md. Tests/generated/client locale ownership must be explicitly allocated by the lead before simultaneous writes.
