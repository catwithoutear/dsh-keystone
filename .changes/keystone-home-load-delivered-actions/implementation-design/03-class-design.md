---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Existing class and hook responsibilities; no new class architecture."
---
# Class and Interface Responsibilities

## Structure

No new class is required. KeystoneService owns trusted context, capabilities and public operation orchestration; KeystoneEngine owns transactional domain permission and guards; useWorkbench owns asynchronous Client state. The existing store remains the sole writer of revisioned facts and receipts.

## Interface Draft

| Interface | Input | Output / proposed change | Invariant |
|---|---|---|---|
| KeystoneService.workspaces(currentRoot) | Trusted current execution directory | Existing bounded candidates from current/project/registry roots | No sessionController.list call. |
| capabilities(actor,binding,requirement) | Trusted actor, child binding, current aggregate | Existing fields plus explicit maintenance eligibility as needed | canMutate is not widened. |
| handleAdmitted / command | Current live agent, request, trusted source; command carries commandId | Existing business envelope | Child/root checks precede mutation; untrusted JSON cannot supply identity. |
| KeystoneEngine.authorize | Validated request and trusted actor | Existing error or admission | Foreign-root archive exception requires user and commandId; generic leader checks remain. |
| useWorkbench | ctx and sessionId | Existing view state and callbacks | Reset completes before load effects capture a token. |
| Client execute / ActionForm | Requested action plus capability projection | Allow valid action or explicit unavailable reason | Archive/unarchive use independent permission. |
| rpc | Existing request envelope | Existing command or HTTP result | User-only authority must come from real command transport. |

## Ownership and Lifetime

Service data storage and project routing outlive a panel mount. Hook state is session-scoped; obsolete controllers and response tokens are invalidated on session change/unmount. A selected project's authority must not be overwritten by an unrelated overview response. Transfer changes only the explicit leader fact after successful validation.

## N/A

No new class hierarchy, persisted interface, action schema, dependency injection framework or general policy engine. A class diagram would repeat the responsibility table without adding ownership information.
