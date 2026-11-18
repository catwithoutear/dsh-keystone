---
artifact: terminology
status: draft
tags: [terminology]
description: "Terms for loading and root-session maintenance boundaries."
---
# Terminology

| Term | Meaning in this change | Boundary |
|---|---|---|
| Home loading | First catalog/workspace load when the workbench opens or its session changes | Includes request epoch/reset order, not a new dashboard. |
| Project / requirement ID | Stable identifier used to resolve stored execution binding and facts | Current caller directory does not relocate data. |
| Root session | A live Host agent admitted by existing root identity/origin checks | A child is not admitted merely by claiming user source. |
| Leader | requirement.leaderSessionId, changed only by explicit transfer | Distinct from the current viewing root session. |
| Maintenance | Archive/unarchive terminal project, plus existing explicitly allowed maintenance | Does not grant planning/edit/dispatch authority. |
| Real user command | Trusted command invocation carrying actor.kind=user and commandId | JSON fields or an HTTP user source alone do not create command authority. |
| canMutate | Existing generic leader mutation capability | Must not be broadened for archive convenience. |
| Obsolete response | Result whose session/epoch/sequence/selection is no longer current | Must not overwrite current data or capabilities. |
| 0.7.5 baseline | Already shipped archive/filter/Insight functionality | Not work to implement in this fix. |

## Unresolved Terms

None. Concrete new capability field names remain implementation details coordinated by the Host and Client owners; their meaning is fixed by design.md.
