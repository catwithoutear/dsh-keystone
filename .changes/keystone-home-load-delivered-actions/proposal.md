---
artifact: proposal
status: draft
tags: [proposal]
description: "Record the already authorized bounded approach."
---
# Proposal

## Why

The home catalog should load on its first opening, and a delivered project's user should be able to maintain its archive state without returning to an old leader session. These are repairs to shipped behavior, not a new 0.7.5 feature set.

## What Changes

- Use current workspace, project bindings and the workspace registry for candidates; remove persisted session-list enumeration.
- Reset workbench session state before load effects. Retain abort, epoch, sequence and capability freshness checks.
- Keep ordinary mutation leader-only. Give terminal archive/unarchive a separate capability and allow cross-root maintenance only from a trusted real user command for the same project ID.
- Keep children excluded. Preserve explicit user transfer with the existing same-workspace target validation. Hide invalid terminal menu actions and make transfer explicit.

## Impact

Host service/workspace discovery, engine admission, client lifecycle and action presentation, local regression tests, generated client/locale surfaces when needed, usage/verification documentation, this change record and the changelog. The lead allocates implementation writes; this writer touches only this change workspace and CHANGELOG.md.

## Alternatives and Decision

The user selected the direction. Retaining slow enumeration behind caching/timeout would preserve unnecessary I/O and add lifecycle state; remove it. Broadening canMutate would relax unrelated authority; keep a separate maintenance decision. Automatically transferring leadership to enable archive would conflate two user intentions; require explicit transfer. See [design.md](design.md).

## Validation

Use the acceptance matrix in [requirements.md](requirements.md). Run focused service/core/client regressions, rebuild client output, static contract checks and the full suite as appropriate. Browser evidence is separate from Node tests. The document validator checks record structure only. All behavior verification remains pending until actual command evidence is registered by its executor.

## Rollback

Revert only in-scope source, generated output and related documentation after lead review. No persisted schema/data changes need reversal. Do not undo unrelated sibling changes. This assignment does not authorize commit, push, release or install.
