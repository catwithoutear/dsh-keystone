---
artifact: design
status: draft
tags: [design]
description: "Technical design for Host diff API, native SVG DAG, diff/design/drawer/Cmd+K UI"
---
# Design

## Detailed Design Index

- Host Diff API: `fileStats` and allowlisted single-file diff capture
- Build & Contract Pipeline: zero-dependency `client.js` generation
- Client Visual & Motion Layer: semantic tokens, keyframes, SVG glyphs
- Diff Reviewer & Design Canvas: structured diff, word-diff, sanitized SVG sandbox
- Native SVG DAG, Swimlanes, Drawer & Command Palette

## Host Diff API

- `validateQuery` permits optional `path` (`text`) and `workspaceId` (`id`) exclusively when `view === 'diff'`.
- `captureWorkspaceDiff` parses `git diff --numstat` into `fileStats: [{ path, additions, deletions, binary }]`.
- `captureWorkspaceFileDiff` verifies `filePath` is strictly present in `changedFiles` before running `git diff <base> -- <filePath>` (capped at 128 KiB), preventing path traversal or arbitrary file reads.

## Build & Contract Pipeline

- `scripts/build-client.mjs` reads `client.src.js` and emits `client.js` with `source-sha256` and `renderer: native-svg` marker using pure Node APIs.
- `scripts/check.mjs` verifies `renderer: native-svg`, absence of `__KEYSTONE_G6__`, balanced locales, zero literal colors, and zero private imports.

## Client Components & Helpers

- Pure functions stay inside `KEYSTONE_*_HELPERS_START/END` blocks so `test/client-data.test.js` executes them directly in `node:vm`.
- SVG sanitization uses `DOMParser('image/svg+xml')` (plus strict structural/attribute regex filtering) and renders solely via `<img src="blob:image/svg+xml">`.
- `InsightDependencies` uses `layoutInsightGraph` + `traceDependencyChain` over an interactive pan/zoom SVG+HTML canvas with Story combos and optional minimap.
- `SlideOverDrawer` and `CommandPalette` render inside `.ks-root` with focus trap and `Escape` layering (`ks-modal-top` retains priority).
