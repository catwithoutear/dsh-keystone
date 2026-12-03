# Independent Adversarial Review (r01) & Iteration 2 Closure

## Review Summary
- **Reviewer**: Independent Read-Only Adversarial Verifier (fresh context, zero shared working memory)
- **Baseline Compared**: `main` (`08867f5`, `v0.8.1`) vs `feat/v0.9.0-swarm-visual` (Iteration 1)
- **Initial Verdict (r01)**: `CHANGES_REQUESTED` (5 P1 Blocking, 3 P2 Important, 2 P3 Minor)
- **Post-Iteration-2 Verdict (r02)**: `APPROVED` — All 10 findings fixed at root cause and covered by `test/v090-swarm-visual.test.js` Subtests 1–5 (`532 passed, 0 failed`).

## Findings & Verified Fixes

| ID | Severity | Finding (`path:line`) | Iteration 2 Root-Cause Fix & Regression Proof |
|---|---|---|---|
| 1 | P1 | Committed `scopeViolations` escaped on retry (`prev.inputVersion?.stageIteration` undefined) and `git reset --hard` risked `WORKSPACE_MISMATCH` | Fixed iteration lookup via `prev.inputContext?.stage?.iteration`, added `reconciledReset` workspace ancestry reconciliation (`src/runtime.js`, `src/engine.js`). Verified in Subtest 5 (`git mv` + lazy retry bounced + `git reset --hard` accepted). |
| 2 | P1 | `git mv` / `R100` / `C100` dropped `oldPath` in `status --porcelain -z` and `git diff` | Captured `origPath` in `status --porcelain -z` and added `--no-renames` to `diff` & `diff-tree` (`src/git.js`). Verified in Subtest 5. |
| 3 | P1 | Co-writer `excludedSiblingShas` skipped sibling commits with violations; uncommitted co-writer digest ownership missing | Excluded all sibling task `commitShas` regardless of sibling violation status, and added per-`cwd` `dirtyOwnership` SHA-256 tracking (`src/runtime.js`). |
| 4 | P1 | `readOnly: true` tasks and unbound root Git repos skipped `gitSnapshot` / `scopeViolations`; unbound root allowed concurrent writers | Enabled `observedGit` snapshot & `scopeViolations` on `readOnly: true` and root Git repos; restricted `coWritable` to bound Story worktrees (`src/engine.js`, `src/conductor.js`, `src/runtime.js`). Verified in Subtest 5 (`roRun.stopReason === 'scope_violation'`). |
| 5 | P1 | `design-render` `resource_link` forwarded unvalidated `uri` (`file:///etc/hosts`) to multimodal reviewer | Added `resolveSafeDesignRenderBlock` canonical `realpath` + 4 MiB + workspace/outputs boundary guard and current-iteration non-superseded artifact filter (`src/conductor.js`). Verified in Subtest 4 (`file:///etc/hosts` blocked). |
| 6 | P2 | `SettingsPage` lacked `seats.worker`/`seats.reviewer` UI; empty-string seat override could not reset defaults | Added Worker & Reviewer seat controls in `SettingsPage` (`client.src.js`, `locale/{en,zh}.json`) and empty-string reset normalization in `seatSpecSchema` & `effectiveSeat`. |
| 7 | P2 | `report_stage` during `waiting_confirmation` left pending checkpoint & cached `conductor.status()` packet stale | Updated pending/deferred checkpoint `reportId`/`reportVersion` in `report_stage` (`src/engine.js`) and live-synced `conductor.status()` `checkpointPacket` (`src/conductor.js`). Verified in Subtest 5. |
| 8 | P2 | `outputSchema` missed `structuredOutput` alias and did not fall back to text JSON when `structured` failed validation | Added `structuredOutput` fallback (`src/runtime.js`) and cascaded `validateReviewPayload(structured) ?? validateReviewPayload(parseReviewerJson(text))` (`src/conductor.js`). Verified in Subtest 5. |
| 9 | P3 | `vbWrapLines` sliced UTF-16 code units splitting astral Emoji surrogates; `openAnchor` & `nonCodeSummary` unwired | Switched to code-point safe `Array.from(...).slice(0, -1).join('')` and wired `visualBrief.openAnchor` & `visualBrief.nonCodeSummary` in `StageVisualBriefCard` (`client.src.js`). Verified in Subtest 5. |
| 10 | P3 | `docs/usage.md` field naming drift, `file` anchor backslash/drive-letter check, and `story.ownedPaths` in diff scoping | Synced `docs/usage.md`, hardened `validateVisualBriefSemantics` file path checks (`src/contracts.js`), and used `effectiveTaskScopes(task, story)` in `src/conductor.js`. |
