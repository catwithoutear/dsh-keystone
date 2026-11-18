---
artifact: requirements
status: draft
tags: [requirements]
description: "Two authorized bug fixes and observable acceptance criteria."
---
# Requirements

## Motivation

The user authorized a fix and workflow for slow/unfinished home loading and unusable actions on delivered projects. The source baseline is 0.7.5; its archive, workspace filtering, timeline and graph features have already shipped. A prior plan describing those features as new work is superseded by this request.

## Problem

- The workbench can start loads before resetting its session epoch, then discard or abort its own first responses. Workspace candidate discovery also awaits a persisted session catalog that is unnecessary for opening the current project catalog.
- A delivered project's maintenance entry points can inherit ordinary leader mutation restrictions. A different root session cannot reliably archive/unarchive it, while invalid pause/deliver actions remain visible and explicit transfer is hard to discover.
- Current workaround: refresh/reopen the panel and return to the original leader session. This is a source-based inference, not a measured user workaround.

## Goal

Repair home loading and delivered-project maintenance while retaining project identity, existing leader ownership, task-child responsibility, and real-user decision boundaries.

## Acceptance Criteria

| ID | Observable success signal | Planned verification |
|---|---|---|
| AC-H1 | Opening the workbench starts usable overview/workspace loads after session reset; a valid first response can render without a manual refresh. | Hook lifecycle regression covering first mount and session switch; browser observation if available. |
| AC-H2 | Workspace candidates include the current directory, saved project bindings and available registry entries without awaiting persisted session-list lookup. | Service fixture whose session catalog would throw or never settle; assert the service does not call it. |
| AC-H3 | Session changes abort obsolete work; stale responses cannot replace the new session's catalog/detail/capabilities. | Hook regression with delayed responses across a session switch. |
| AC-D1 | A real user command in another live root session can archive/unarchive the same requirement ID, without implicit leader transfer. | Service/engine scenarios using a trusted commandId; check ID and leaderSessionId remain unchanged. |
| AC-D2 | Ordinary mutations remain leader-only; an agent or command-less foreign user request cannot use the cross-root maintenance exception. | Negative authorization tests; leader behavior remains covered. |
| AC-D3 | Bound children and unbound subagents cannot archive/unarchive, transfer leadership, or escape their task scope. | Service tests for bound and unbound children, including user-source impersonation attempts. |
| AC-D4 | Delivered/cancelled/archived menus omit invalid terminal actions and expose only eligible archive/unarchive and explicit transfer actions. | Client permission/menu regression and rendered check when available. |
| AC-D5 | Transfer remains a real user action, validates a different live root target in the same canonical execution workspace, and preserves replay/target-race safeguards. | Existing transfer success, replay and target-change tests plus applicable new cases. |
| AC-D6 | Existing archive guards reject non-terminal projects and active executions; archived projects remain read-only apart from permitted maintenance. | Core/service archive regressions and ordinary mutation negatives. |

## Constraints

- Canonical state/code root: `/home/scutech-yyh/WORKSPACE/harness/dsh-keystone`; branch `fix/home-load-delivered-actions`.
- Timeline tree `tree-bbbe023cbd99662e`; plan owner/parent `session-7bcf7427-2cce-46d1-b25d-c0cfce2ee78b`. This documentation assignment is `change-record`.
- Shared filesystem: preserve sibling implementation scopes. This writer owns only this change workspace and CHANGELOG.md.
- Remove persisted session-list lookup; reset the hook before starting loads. Use existing public seams only.
- Keep canMutate leader-only; express maintenance eligibility independently. Cross-root archive/unarchive requires an authenticated real command; ordinary leader behavior is preserved.
- Preserve trusted commandId checks for user acceptance, checkpoint decisions and transfer. Agents cannot manufacture user acceptance or transfer.
- Same requirement ID routes to its stored project binding; maintenance does not rewrite project binding or current working directory.

## Non-goals

No new 0.7.5 features, ACL expansion, data/schema migration, new dependencies, profile mutation, install, commit, push, release or publication. No rewriting neighboring Story responsibilities, broader menu redesign, or automatic leader takeover.

## Open Questions

No open product choice is delegated to this writer. Implementation tests, browser evidence, independent review and final acceptance are pending with the lead; source observations do not establish those outcomes.
