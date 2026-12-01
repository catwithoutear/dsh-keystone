---
artifact: timeline-index
status: done
tags: [workflow]
description: "Timeline index."
---
# Timeline

## Responsibility

This directory indexes timeline child documents and milestones for `keystone-workbench-ui-upgrade`.

## Milestones

- **2026-12-01**: Created `.worktree/feat/workbench-ui-upgrade` and `.changes/keystone-workbench-ui-upgrade/`; extended Host `view=diff` (`fileStats` + allowlisted `path`/`workspaceId`); removed `@antv/g6` & `esbuild` in favor of pure Node build (`client.js` 588,793 bytes) and native SVG DAG + upgraded workbench UI.
- **2026-12-01**: Independent `research` review identified 3 P1, 2 P2, and 3 P3 issues; fixed all findings, expanded test coverage (623/623 passing on Node `v22.22.3`), updated documentation & change records, and verified package manifest (30 files, 364.8 kB tarball).
