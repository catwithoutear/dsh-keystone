---
artifact: proposal
status: draft
tags: [proposal]
description: "Upgrade proposal and architecture trade-offs"
---
# Proposal

## Why

The 0.8.0 workbench had strong engineering invariants but suffered from flat 1px card stacking, zero `@keyframes` motion, a 400-line/32 KiB truncated plain diff view, no live design diagram canvas, modal-heavy task inspection, and a 1.55 MB `@antv/g6` bundle powering a single read-only tab with basic geometric shapes.

## What Changes

- Host (`src/contracts.js`, `src/git.js`, `src/service.js`): add `--numstat` `fileStats` and allowlisted single-file `captureWorkspaceFileDiff` on `query view=diff`.
- Build & packaging (`package.json`, `scripts/build-client.mjs`, `scripts/check.mjs`, `THIRD_PARTY_NOTICES.md`): remove `@antv/g6` and `esbuild`; remove `scripts/g6-entry.js`; build `client.js` directly from `client.src.js`.
- Client (`client.src.js`, `locale/en.json`, `locale/zh.json`): implement semantic depth tokens, 4 restrained keyframes + drawer motion, sliding tab indicator, dual-tone icon & SVG glyphs, upgraded Diff reviewer, safe SVG/raster `DiagramCanvas`, native SVG + HTML card DAG, coverage health bar & execution swimlanes, resizable right `SlideOverDrawer`, and `Cmd+K` `CommandPalette`.
- Tests & docs (`test/*.test.js`, `test/browser/insight-graph-click.mjs`, `README.md`, `docs/*.md`): add comprehensive unit tests and update documentation/verification boundaries.

## Impact

- Bundle size drops from ~1.93 MB to ~400–500 KB with zero third-party bundled code.
- Host `view=diff` adds backward-compatible `fileStats` and optional `path`/`workspaceId` query fields.
- All UI overlays remain inside `.ks-root` and respect `USER_ONLY` command channels.

## Validation

- `npm run build:client && node scripts/build-client.mjs --check`
- `node scripts/check.mjs`
- `node --test test/*.js`
- `npm pack --dry-run --ignore-scripts`
- `git diff --check main...HEAD`

## Rollback

Revert `feat/workbench-ui-upgrade` branch commits; no SQLite schema or persisted data format changes are introduced.
