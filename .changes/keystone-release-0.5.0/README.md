---
artifact: change-index
status: draft
tags: [release]
description: "dsh-keystone 0.5.0 发行验证：隔离 profile 安装、归档与 desktop 门禁"
---
# Release 0.5.0

## Decision

- Version: **0.5.0**
- 1.0.0 is an internal draft and was never released; no `v1.0.0` tag or GitHub Release exists.
- 0.5.0 is a pre-1.0 release. It is not a claim that the plugin is ready for a formal 1.0.

## Gates

| Gate | Result |
|---|---|
| `node scripts/check.mjs` | pass |
| `node --test test/*.js` | 282/282 |
| `node scripts/build-client.mjs --check` | pass |
| `npm pack --dry-run --ignore-scripts` | 28 members |
| Isolated profile install | exact desktop image, fresh `DSH_HOME`, offline `dsh plugin --profile web add --offline --ignore-scripts`; installed 0.5.0, bundle selected, no exemption |
| Desktop render | list, settings, Insight, Design, Flow rendered; `result.json` ok |
| Archive | `dist/dsh-keystone-0.5.0.tgz`, SHA-256 recorded below |

## Evidence

- Local candidate bundle: `.cache/compat/0.5.0-bundle/keystone.tgz` (rebuilt by CI; not the release asset)
- Local candidate output: `.cache/compat/0.5.0-out/result.json`, `keystone-list.png`, `keystone-settings.png`, `keystone-design.png`, `keystone-flow.png`, `keystone-insight-*.png`
- Release asset install: `.cache/compat/0.5.0-release-out/result.json`; exact release asset `150e3a837e333c391031a111c852b6684ad46c33a54dbb5e7cb3edd55918a593` was installed and rendered in a fresh isolated `DSH_HOME`
- Runtime: `@deepseek-ai/dsh-desktop-runtime 0.2.2-rc.1`, desktop build hash match
- Exact Docker image: `dsh-keystone-verify:0.2.2-rc.1-desktop`
- Release asset SHA-256: `150e3a837e333c391031a111c852b6684ad46c33a54dbb5e7cb3edd55918a593` (CI build; local candidate was `04cc54101600a01e44cff9ae6125dc9071fde33b53b6359f2f0e99b2212f0ef9`)
- Draft release: GitHub `v0.5.0`, marked pre-release; not published pending human review
- Do not publish a formal 1.0; 0.5.0 remains pre-1.0.

## Follow-up

- The 0.5.0 draft asset `MEMBERS.txt` was corrected manually to the full 28-member list.
- `.github/workflows/release.yml` now writes the full `tar -tzf` member list instead of a count, asserts `package/package.json` is present, and records the count in the workflow log. The tag and existing 0.5.0 archive are unchanged; the fix applies to the next release.
