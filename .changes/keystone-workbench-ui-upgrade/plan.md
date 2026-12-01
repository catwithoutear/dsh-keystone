---
artifact: plan
status: done
tags: [implementation, validation]
description: "Step-by-step execution and verification plan"
---
# Plan

1. Create `.worktree/feat/workbench-ui-upgrade` from `main` and initialize `.changes/keystone-workbench-ui-upgrade/`.
2. Extend `src/contracts.js`, `src/git.js`, `src/service.js`, `src/tools.js` for `fileStats` and allowlisted single-file `view=diff`, with unit tests.
3. Remove `@antv/g6` and `esbuild`, update `scripts/build-client.mjs`, `scripts/check.mjs`, `THIRD_PARTY_NOTICES.md`.
4. Upgrade `client.src.js` and `locale/{en,zh}.json`: motion/depth, diff reviewer, design canvas, native SVG DAG, coverage health bar & swimlanes, slide-over drawer, `Cmd+K` palette.
5. Update `test/browser/insight-graph-click.mjs` and expand `test/client-data.test.js`, `test/client-workbench.test.js`, `test/git.test.js`, `test/service.test.js`, `test/contracts.test.js`.
6. Rebuild `client.js`, update docs, run independent review (`workbench-ui-upgrade-review.md`), fix all P1/P2/P3 findings, and run full verification.

## Validation

- [x] `npm run build:client && node scripts/build-client.mjs --check`
- [x] `node scripts/check.mjs`
- [x] `node --test test/*.js`
- [x] `npm pack --dry-run --ignore-scripts`
- [x] `git diff --check main...HEAD`
- [x] Independent review completed & all P1/P2/P3 findings resolved
