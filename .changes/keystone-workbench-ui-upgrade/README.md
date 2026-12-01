---
artifact: change-index
status: done
tags: [workflow]
description: "Upgrade Keystone workbench visual hierarchy, restrained motion, diff reviewer, safe design diagram canvas, native SVG DAG replacing G6, execution swimlanes, slide-over inspector drawer, and Cmd+K command palette."
---
# Change Workspace

## Task Summary

- Task: `keystone-workbench-ui-upgrade`
- Source: User approved full UI/UX, motion, diff reviewer, design diagram canvas, native SVG DAG (replacing `@antv/g6`), execution swimlanes, slide-over drawer, and `Cmd+K` upgrade on `feat/workbench-ui-upgrade`.
- Confirmed decisions:
  - Replace `@antv/g6` 5.1.1 + `esbuild` bundle with a zero-dependency native SVG + HTML card DAG and pure-JS deterministic layout engine.
  - Extend Host `query view=diff` with `fileStats` (`--numstat`) and allowlisted single-file `path` / `workspaceId` on-demand diff capture.
  - Keep all existing theme-token (`--ks-*` / `--dsw-alias-*`), zero-color-literal, zero-runtime-dependency, slot-isolation, and `USER_ONLY` security boundaries intact.
- Output: Host diff extensions, zero-dep client build pipeline, upgraded `client.src.js`/`client.js`, bilingual locales, unit & browser regression updates, documentation, and independent review.

## Current Phase

- Phase: completed
- Owner: lead
- Next checkpoint: Review on `feat/workbench-ui-upgrade` (ready for PR into `main`)

## Task Tag Registry

| tag | description |
|---|---|
| `change-scope` | Evidence and decisions specific to this change. |

## Artifact Index

| Artifact | Status | Purpose |
|---|---|---|
| [requirements](requirements.md) | draft | Requirements, invariants, and acceptance criteria |
| [proposal](proposal.md) | draft | Scope, trade-offs, and rollback |
| [design](design.md) | draft | Host diff API, native SVG DAG, diff/design/drawer/Cmd+K design |
| [plan](plan.md) | draft | Execution and verification plan |
| [tasks](tasks.md) | draft | Task slices and validation checklist |
