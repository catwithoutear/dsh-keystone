# Changelog

All notable changes to `dsh-keystone` are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions use
Semantic Versioning. The package is private and distributed as a local archive;
there is no npm publication.

## [Unreleased]

### Changed

- Repository governance only: added `AGENTS.md`, `.rules/*` policies, architecture
  and compatibility docs, CI verify/release workflows, and an explicit
  distribution allowlist. No runtime behavior changed; the shipped 0.4.2 archive
  still contains 22 members.

## [0.4.2] - 2026-11-06

### Fixed

- Installing 0.4.1 on DSH desktop 0.2.2-rc.1 was rejected because
  `engines.dsh` pinned the exact `0.2.2-alpha.2` value. The declared range is now
  `>=0.2.2-alpha.2 <0.2.3-0`, which accepts alpha.2, rc.1 and the 0.2.2 final
  line while rejecting 0.2.3 prereleases.
- Opening Keystone on the desktop 0.2.2-rc.1 build failed with
  `INFRASTRUCTURE_ERROR` because that build's `AgentRegistry` has no `roots()`.
  Root access is now capability-detected: when `roots()` is absent, the plugin
  uses the live identity and the durable `header.origin !== 'subagent'` check.
- Cancelling a cold attempt failed on the same desktop build because its
  `subagents` service has no `drainChildren()`. The plugin now targets the exact
  child with `interrupt` and keeps the attempt `unknown` instead of claiming a
  stop; it never calls tree-wide `drainDescendants` on a continuing leader.

### Changed

- The `@deepseek-ai/schemastery` peer range is `>=3.18.6-alpha.1 <4`, matching
  the 3.19.0 host dependency while retaining alpha.2 compatibility.

### Notes

- The 2026-11-05 desktop crash remains **unproven causation**. The crash log
  contains host-stop and GLib assertions without a plugin stack; Keystone had
  already served project data before the crash, and the closest temporal event
  was an in-host CDP probe. Do not repeat that probe or treat installation
  success as a crash attribution.

## [0.4.1] - 2026-11-05

### Fixed

- Modal layering and inline error visibility when opening submit/cancel forms
  from task details; Escape and focus now stay on the current layer.
- Project-level issues and decisions are visible in every scope and refresh
  after a write; activity entries render readable action, time, actor, target
  and reason instead of `[object Object]`.
- Localized `YYYY-MM-DD HH:mm` dates, Chinese validation messages for required
  fields and enum values, and localization for common engine errors.
- Artifact candidates are limited to the current task/version/attempt; failed
  or superseded artifacts no longer appear as submittable results.
- Read-only mode explains the human-decision exception; downloads report the
  file name and byte count; delivery records and counts are consistent.

## [0.4.0] - 2026-11-05

### Changed

- Replaced the previous multi-panel workbench with four navigation tabs
  (Overview, Work, Delivery, Records), a stage spine, grouped work items and a
  focused "what needs you" path. Existing engine, storage and permission
  contracts were retained.

## [0.3.0] - 2026-11-05

### Changed

- Reworked the project overview for ordinary users: project-wide status and
  counts, real task acceptance, planned deliverables, visible stage progress,
  colored board/list views and direct access to delivered results.

## [0.2.1] - 2026-11-04

### Changed

- Refined the workbench after product-manager and UI-designer review:
  clearer hierarchy, reduced duplicated content, friendlier colors and more
  legible progress and result entry points.

## [0.2.0] - 2026-11-04

### Changed

- Added card and board views, independent appearance settings, and HOME-based
  project storage with explicit inspection/import of 0.1.1 legacy data.

## [0.1.1] - 2026-11-03

### Added

- Initial complete Keystone workflow: requirements, stories, tasks, stages,
  evidence, reports, human checkpoints, native expert dispatch, workspace and
  integration checks, delivery registration and legacy snapshot import.

## [0.1.0] - 2026-11-03

### Added

- First packaged plugin skeleton with the host service, SQLite persistence,
  client workbench and the `keystone` command/tool surface.
