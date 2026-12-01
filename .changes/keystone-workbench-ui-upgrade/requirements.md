---
artifact: requirements
status: draft
tags: [requirements]
description: "Requirements and acceptance boundaries for keystone-workbench-ui-upgrade"
---
# Requirements

## Goal

Eliminate the visual flatness, static runtime feedback, 1.55 MB G6 bundle overhead, truncated diff review, missing design diagram canvas, and modal-heavy layout of `dsh-keystone` while strictly preserving its theme-token architecture, zero runtime dependencies, slot containment, and `USER_ONLY` authority boundaries.

## Functional Requirements

1. Host diff enhancement: `captureWorkspaceDiff` returns `--numstat` `fileStats`, and `query view=diff` accepts optional `path` and `workspaceId` strictly restricted to `changedFiles` allowlist.
2. Zero-G6 native client build: remove `@antv/g6` and `esbuild` from `devDependencies`, delete `scripts/g6-entry.js`, emit `client.js` cleanly via `scripts/build-client.mjs`, and enforce `renderer: native-svg` in `scripts/check.mjs`.
3. Restrained motion & semantic visual hierarchy: add `ks-pulse`, `ks-shimmer`, `ks-pop-in`, `ks-panel-in`, `ks-drawer-in`, tactile `:active` micro-scale, sliding tab indicator, semantic elevation tokens, dual-tone `Icon`, SVG glyphs replacing `'›'`, structured skeleton cards, and illustrated empty states—all strictly using `--ks-*`/`--dsw-alias-*` tokens and respecting `prefers-reduced-motion`.
4. Upgraded Diff reviewer: dual line-number gutters, Unified / Side-by-Side toggle, word-level diff spans, zero-dep syntax highlighting via theme tokens, interactive file chips with `+N / -M` badges, and on-demand single-file diff fetching.
5. Safe Design diagram viewer: raster image magic-byte preview and DOM-sanitized SVG rendering via `<img src="blob:image/svg+xml">`, interactive zoom/pan/fit/checkerboard/fullscreen canvas, and side-by-side comparison with `supersedes` renders.
6. Native SVG + HTML card dependency graph: cycle-safe hierarchical + semantic layout, Story combo containers, upstream/downstream/blocking chain highlight, pan/zoom/minimap/fullscreen, and zero G6 dependency.
7. Insight coverage health bar & execution swimlanes: discrete-count stacked coverage bar with filters (no fabricated percentages) and factual execution duration / confirmation-wait swimlanes (`Events` | `Swimlanes`).
8. Master-Detail Inspector drawer & `Cmd+K` command palette inside `.ks-root`.

## Non-goals

- No literal `#hex`, `rgb()`, or `rgba()` colors anywhere in `client.src.js`.
- No `document.body.append`, `<iframe>`, or private `@deepseek-ai/*` UI imports.
- No fake progress percentages or fabricated completion timestamps.
- No runtime dependencies in `package.json`.

## Acceptance

- `npm run build:client && node scripts/build-client.mjs --check` succeeds.
- `node scripts/check.mjs` and `node --test test/*.js` pass completely.
- `npm pack --dry-run --ignore-scripts` verifies clean allowlist and major bundle reduction.
