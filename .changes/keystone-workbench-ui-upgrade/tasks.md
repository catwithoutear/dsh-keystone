---
artifact: tasks
status: done
tags: [implementation, validation]
description: "Implementation and validation tasks"
---
# Tasks

## 1. Implementation

- [x] Create isolated worktree `.worktree/feat/workbench-ui-upgrade` and change workspace
- [x] Extend Host `view=diff` with `fileStats` and allowlisted single-file diff query
- [x] Remove `@antv/g6` & `esbuild`, update `build-client.mjs`, `check.mjs`, `THIRD_PARTY_NOTICES.md`
- [x] Upgrade `client.src.js` (motion, depth, diff reviewer, design canvas, native SVG DAG, coverage bar, swimlanes, drawer, `Cmd+K`) & locales
- [x] Update `test/browser/insight-graph-click.mjs` and add unit/mount tests in `test/client-data.test.js`, `test/client-workbench.test.js`, `test/git.test.js`, `test/service.test.js`, `test/contracts.test.js`
- [x] Update `README.md`, `docs/architecture.md`, `docs/usage.md`, `docs/verification.md`, `CHANGELOG.md`

## 2. Validation

- [x] `npm run build:client && node scripts/build-client.mjs --check`
- [x] `node scripts/check.mjs`
- [x] `node --test test/*.js`
- [x] `npm pack --dry-run --ignore-scripts`
- [x] Independent review & all P1/P2/P3 findings resolved
