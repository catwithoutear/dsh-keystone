# 发版策略

本文件描述 dsh-keystone 如何准备、验证、标记和交付一个版本。分支与合并规则见[合并策略](merge-policy.md)，验证命令见[开发规则](development.md)。

## 一、事实来源

一个版本只有在下列文件互相一致时才算成立：

| 文件 | 作用 |
|---|---|
| `package.json` 的 `version` | 发行版本；release 工作流会拒绝与 tag 不一致的提交 |
| `CHANGELOG.md` | 发行说明；`[Unreleased]` 的内容成为新版本节 |
| `package.json` 的 `engines.node` / `engines.dsh` / schemastery peer | 声明支持范围 |
| `README.md` 的「安装与兼容」 | 必须与声明范围一致 |
| `docs/compatibility.md` | 支持矩阵、desktop 差异与本地门禁说明 |
| `docs/verification.md` | 实际验证记录与未覆盖范围 |
| `scripts/check.mjs` | 对上述关键值的静态断言 |
| git tag `v<version>` | 注解 tag，打在版本提交上 |

任何一项不一致都先修文档或改检查，不要靠发版说明解释偏差。

## 二、版本语义

SemVer，并对 DSH 预发布敏感：

- `0.4.3` —— 向后兼容的修复（`### Fixed` 为主）。
- `0.5.0` —— 新的用户可见能力、新的设置项，或新增支持一个 DSH minor。
- `1.0.0` —— 破坏性变更（配置键改名、RPC 或数据结构变化、收窄 DSH 支持范围）。
- 预发布用 `-rc.N`（DSH 金丝雀场景可用 `-alpha.N`/`-beta.N`），`N` 对每个新 `X.Y.Z` 从 1 开始。
- 每个预发布有独立 CHANGELOG 小节；正式版小节必须**包含**此前预发布交付的全部内容，而不是只写增量。

## 三、发版前置条件

在开 `chore/release-v<version>` 之前：

1. 计划内的功能与修复已经合入 `main`。
2. `CHANGELOG.md` 的 `[Unreleased]` 已写清用户可见的新特性与修复的 bug（按用户看到的症状描述，不按内部函数名）。
3. 兼容性变化已同步 `engines`、`README.md`、`docs/compatibility.md`、`docs/verification.md` 与 `scripts/check.mjs`。

## 四、发布 PR 流程

1. 从最新的 `origin/main` 开 `chore/release-v<version>`。
2. 改 `package.json` 版本；把 `[Unreleased]` 内容移入 `## [<version>] - <YYYY-MM-DD>`；`[Unreleased]` 留空。
3. 跑完门禁（第五、六节）。
4. 开 PR；描述重复发行说明：新特性、修复的 bug（现象/原因/影响版本）、升级步骤与"无需操作"的明说。
5. CI `verify` 全绿、独立评审完成后再合并（squash）。

发布 PR 只含版本与记录，不夹带功能改动。

## 五、门禁

没有任何版本可以从一个未通过这些检查的提交发出去：

```sh
node scripts/check.mjs
node --test test/*.js
npm pack --dry-run --ignore-scripts
git diff --check
```

- `npm pack --dry-run` 的成员必须与 `files` 白名单一致。成员数以实际输出为准；只有 `docs/requirements.md`、`docs/usage.md`、`docs/verification.md` 随包，新增仓库文档不改变成员数。不要把数字写死在文档或工作流里。
- 静态检查与测试**不**覆盖桌面渲染、真实模型与视觉布局；这些必须另有证据。
- 实质性改动的独立复审结论要能指到记录（PR 或 `.changes/<id>/reviews/`）。

## 六、精确 desktop 门禁（本地）

受支持范围包含 desktop 构建时，发布前必须在"容器内 dsh 与 desktop 同一份代码"的镜像里跑通离线安装与渲染断言（步骤见[开发规则](development.md)第四节与[兼容性](../docs/compatibility.md)第三节）：

- 不授予 exact-version exemption 即可离线安装；
- 面板、工程列表、设置页可渲染；
- 宿主日志没有 `TypeError`、`is not a function`、`INFRASTRUCTURE_ERROR`、`WORKSPACE_MISMATCH`；
- 记录归档 SHA-256、镜像 ID、退出码与截图。

这一步**不能**由 GitHub Actions 完成（`app.asar` 只在本机）。发行说明必须写"desktop 证据来自本地隔离镜像验证"，不得暗示 CI 覆盖了桌面。

## 七、tag 纪律

0.1.0 到 0.4.2 是在本策略建立前用本地归档记录的版本，仓库里没有对应的 annotated tag；第一个受本策略约束的 tag 是下一个版本。不要为了补齐历史而回打旧 tag。

1. 确认工作区干净：`git status --short` 无输出。
2. 取最新：`git switch main && git pull --ff-only`。
3. 确认 `HEAD` 与 `origin/main` 相同：`git rev-parse HEAD origin/main`，两者相等。
4. 在**该提交**上创建注解 tag：`git tag -a v<version> -m "Release v<version>"`；`git cat-file -t v<version>` 必须返回 `tag`。
5. 校验 tag 与版本一致：`v<version>` 必须等于 `v$(node -p "require('./package.json').version")`；不一致时 release 工作流会失败。
6. 推送 tag：`git push origin v<version>`。

已知失败模式：在旧 checkout 上打 tag，工作流报 `Tag v<version> does not match package version`。处理方式是删除本地与远程 tag、切到正确提交再重建——**仅限尚未产生任何发布**的 tag。

- 已发布的 tag 不可移动、不可复用。有缺陷的版本用新的 patch 版本修复，不改写历史。
- 不为"省一次发版"而在同一 tag 上重复发布不同产物。

## 八、发行物

- **不发布到 npm**：`package.json` 是 `private: true`，且 `scripts/check.mjs` 断言 `private === true` 与零 runtime 依赖。要改变这一决定，必须同时改 `package.json`、`check.mjs`、补 `repository`/`homepage`/`license` 字段与 `LICENSE` 文件，并按新的分发渠道另立规则。
- 发行物是 GitHub Release：`dsh-keystone-<version>.tgz`、`SHA256SUMS`、成员清单与安装说明（DSH 插件管理安装本地归档）。
- release 工作流（`.github/workflows/release.yml`）在 tag 推送后自动打包并创建**草稿** Release：先人工核对说明与产物，再发布草稿。工作流不做 npm publish。
- 发行物内容以 `files` 白名单为准；`test/`、`scripts/`、`.changes/`、`.rules/`、`.cache/` 不进入归档。

## 九、发版后

- 确认草稿 Release 的资产与 `SHA256SUMS` 对得上，成员数与本地一致；发布草稿。
- 确认 `[Unreleased]` 为空，下一个改动从新条目开始。
- 更新本地记录（`AGENTS.md` 的版本行、`docs/verification.md` 的当前版本与证据），这些是记录，不单独授权发版。
- 删除 `chore/release-*` 分支与其 worktree。

## 十、回滚

- tag 一旦发布就不可改写；缺陷版本用新的 patch 版本修复。
- 已发布的 Release 资产不要替换；如需撤回，把 Release 标为 pre-release 或删除，同时在 README/CHANGELOG 说明当前推荐版本。
- 保留上一个可用版本的归档（`dist/` 里的历史 tgz 与本机缓存），用于回装验证；回装后要重新核对实际运行版本。

## 十一、兼容性变更

新增、提高或降低 DSH 支持范围属于发版相关变更：

- 新版本先在本地精确 desktop 门禁与 Docker 场景验证，通过后再写进声明范围；
- `engines.dsh`、`README.md` 兼容行、`docs/compatibility.md`、`docs/verification.md` 与 `scripts/check.mjs` 必须同时改，缺一处 `node scripts/check.mjs` 就会失败；
- 收窄范围视为破坏性变更，除非该版本从未支持过该范围；
- 兼容性修复要在 CHANGELOG 的 `### Fixed` 里写清用户看到的现象（例如"升级 desktop 后安装被拒绝"），并注明新的支持范围。

## 十二、禁止事项

- 从本地 checkout 直接打包发布而不打 tag。
- 移动、重打已产生发布的 tag。
- 在 CI 红或本地门禁未跑完时合并发布 PR。
- 用"CI 绿"代替桌面/渲染证据。
- 发行说明漏写新特性或修复的 bug。
