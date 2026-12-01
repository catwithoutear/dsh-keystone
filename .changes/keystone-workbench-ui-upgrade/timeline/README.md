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

- **2026-12-01**: Created `.worktree/feat/workbench-ui-upgrade` and `.changes/keystone-workbench-ui-upgrade/`; extended Host `view=diff` (`fileStats` + allowlisted `path`/`workspaceId`); removed `@antv/g6` & `esbuild` in favor of pure Node build and native SVG DAG + upgraded workbench UI.
- **2026-12-01**: Independent `research` review identified 3 P1, 2 P2, and 3 P3 issues; fixed all findings (`623/623` on Node `v22.22.3`); ran isolated real-model E2E (`dsh-keystone-e2e:0.2.2-rc.3-local`, bundle `be8d742b...`, `HEADLESS_EXIT=0`, `host_run` SHA-256 verified, `USER_ONLY` checkpoint preserved); then fixed visual layout polish (4-per-row wrapped SVG DAG + `.ks-tabpanel` focus outline removal, `client.js` `589,297` bytes) and re-verified on Node 22 (`623/623`), offline Node 24 (`557: 524 pass, 33 skipped`), and `dsh-keystone-verify:0.2.2-rc.3-current` (`4e16f6b8...`, Chromium `ok: true`, `0` overflow/overlap, visual screenshots inspected).
