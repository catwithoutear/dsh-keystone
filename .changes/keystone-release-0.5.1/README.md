---
artifact: change-index
status: draft
tags: [release]
description: "dsh-keystone 0.5.1 UI 布局修复：铺满与稳定尺寸"
---
# 0.5.1 UI layout fix

## Issue

- The Keystone surface was capped at a centered 1180 px column, leaving unused space in wide panels; settings had a separate 700 px cap.
- Switching tabs could shift the page horizontally when a vertical scrollbar appeared, and the subtab row was removed on single-subview tabs, changing the vertical offset.
- Short subviews could collapse the content region when switching.

## Fix

- The shell uses the full available width (`width:100%`, no max-width); settings use the same width.
- The root reserves a stable scrollbar gutter and disables scroll anchoring.
- A fixed-height subtab slot is rendered on single-subview tabs; tab scrollbars are hidden.
- The tab panel is a flex child of a full-height shell, so short views fill the remaining height and the content width stays stable.

## Verification

- `node scripts/check.mjs` pass; `node --test test/*.js` 282/282; `build-client --check` pass.
- Exact desktop image, fresh isolated `DSH_HOME`: install 0.5.1, list/settings/Insight/Design/Flow rendered.
- Screenshots: `.cache/compat/ui-fix-out/keystone-design.png`, `keystone-flow.png`, `keystone-list.png`.
- Final archive SHA-256: `7233d5cde15cc3caf21fb88a56de615363e862af0fd98c4de8e8ce101765a990`; 0.5.1 is a local trial build, not tagged or published.
