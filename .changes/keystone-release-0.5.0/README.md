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

- Isolated bundle: `.cache/compat/0.5.0-bundle/keystone.tgz`
- Isolated output: `.cache/compat/0.5.0-out/result.json`, `keystone-list.png`, `keystone-settings.png`, `keystone-design.png`, `keystone-flow.png`, `keystone-insight-*.png`
- Runtime: `@deepseek-ai/dsh-desktop-runtime 0.2.2-rc.1`, desktop build hash match
- Exact Docker image: `dsh-keystone-verify:0.2.2-rc.1-desktop`
- Archive SHA-256: `04cc54101600a01e44cff9ae6125dc9071fde33b53b6359f2f0e99b2212f0ef9` (candidate; final tag build may change archive bytes)
- Do not publish a formal 1.0; 0.5.0 remains pre-1.0.
