---
artifact: implementation-design-detail
status: draft
tags: [design, implementation]
description: "Problem, goals and strict boundaries for the two fixes."
---
# Problem and Boundaries

## Goals

Make first home loading reliable (AC-H1–AC-H3) and terminal project maintenance usable across root sessions without changing leader ownership (AC-D1–AC-D6). [requirements.md](../requirements.md) owns acceptance; [design.md](../design.md) owns the settled solution.

## Boundary Conditions

- One existing Keystone subsystem with Host service, transactional engine and Client workbench runtime boundaries.
- Stable requirement ID and stored execution binding; HOME remains the data owner.
- canMutate stays leader-only; terminal archive/unarchive use independent eligibility.
- Cross-root maintenance needs a trusted real user command. Bound children remain scoped to their current tasks; unbound subagents cannot open a project.
- Explicit user transfer retains live root identity and same canonical workspace target validation.

## Non-goals

No migration, dependency, ACL expansion, new 0.7.5 features, install, release, commit or push. No additional data cleanup or archive retention change.

## Source Evidence

[research.md](../research.md) names source symbols and gaps. The pack is a draft prepared from the user's settled direction; source and test evidence may change concurrently. No solution-design review or implementation readiness is asserted by directory presence.
