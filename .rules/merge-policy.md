# 合并策略

本文件是 dsh-keystone 的分支与合并规则。发版规则见[发版策略](release-policy.md)，本地命令见[开发规则](development.md)。

## 一、分支模型

`main` 是唯一长期分支，也是发布线：它始终对应一个可安装、已验证的版本。工作分支短命，一任务一分支，基于最新的 `origin/main`。

```text
feat/<topic>      新能力
fix/<topic>       修复
docs/<topic>      文档与策略文本
test/<topic>      只改测试
refactor/<topic>  行为不变的重构
chore/<topic>     工具、依赖、维护
```

- 前缀与预期提交类型一致：`docs/policy` 分支上就用 `docs(policy): ...`。
- 不把无关改动混进同一分支；任务依赖未合并的工作时，显式基于该分支，而不是复制改动。
- 任务 worktree 放在 `.worktree/<type>/<topic>`，规则见[worktree 与分支策略](worktree-branch-policy.md)。

## 二、`main` 的保护

在 `main` 上允许：读取、搜索、`git fetch`、`git pull --ff-only`、查看 tag、合并已批准的 PR、创建分支/worktree。

在 `main` 上禁止：暂存或提交任何改动（含文档）、`stash apply`、直接 push、强推、删除分支。

GitHub 侧应设置：要求 PR 才能合并；禁止直接推送与强推；禁止删除；禁止管理员绕过（`enforce_admins`）；合并方式只保留 **squash**，关闭 merge commit 与 rebase。

**现实约束**：本仓库当前是 GitHub 免费账户下的 **private** 仓库，分支保护 API 返回

```text
403 Upgrade to GitHub Pro or make this repository public to enable this feature.
```

所以在仓库转 public 或升级 Pro 之前，上述规则由维护者执行，服务器不会拦。**"服务器没拦住"不构成授权**：不要为了省事直推 `main`，也不要在未授权时把仓库改成 public 来解锁保护。

## 三、提交

- 一律 Conventional Commits：`feat: ...`、`fix(store): ...`、`docs(policy): ...`、`chore: ...`。
- 一个提交只做一件事；测试改动跟随它支持的行为改动，不要单独制造测试噪声。
- 提交作者是实际执行工作的人；不要改写他人署名。
- 不提交 `.cache/**`、`.worktree/**`、`*.tgz`、`.keystone/**`、`node_modules/**`；`.changes/**` 与 `docs/**` 是有意入库的内容。

## 四、PR 流程

1. 在任务分支/worktree 内完成改动，跑完[开发规则](development.md)第七节的检查清单。
2. 开 PR，目标 `main`。PR 描述必须写清：
   - 范围：改了什么、明确不做什么；
   - 证据：跑过的命令与结果（`node scripts/check.mjs`、`node --test test/*.js`、`npm pack --dry-run` 的成员数）、相关截图或会话记录；
   - 未验证项：例如 desktop 重装、DSH 重启、真实模型执行；
   - 关联的 `.changes/<change-id>`（如有）。
3. CI 必须绿：`verify` 工作流（Node 22 与 24 的静态检查 + 测试 + 打包检查 + 相对 `origin/main` 的 `git diff --check`）。红着不合并。
4. 合并方式只能是 **squash merge**：一个 PR 在 `main` 上产生一个提交，提交标题沿用 PR 标题（Conventional 格式），正文保留 PR 摘要。
5. 合并后删除远程分支并移除本地 worktree。

## 五、评审

- 实质性改动（跨模块、改契约、改权限/存储/执行路径、改用户可见行为）需要独立评审：由非作者的 subagent 或维护者按本轮范围复审，结论写进 PR 或 `.changes/<id>/reviews/`。
- 评审覆盖"本轮范围"而不是整个历史；复审结论不是验收替代品，合并前维护者仍需自己核对关键文件。
- 作者不得在没有任何证据的情况下合并自己的 PR。至少要有可核对的操作证据（命令输出、测试项、截图、diff 自检）。
- 纯错字、注释、内部链接修复可以简化流程，但仍走 PR；不为省事跳过 CI。

## 六、发布 PR

发布 PR 是唯一允许"只改版本与记录"的 PR：

- 分支名固定 `chore/release-v<version>`，只包含 `package.json` 版本、`CHANGELOG.md` 新版本节、以及必需的兼容性文档同步。
- 不夹带功能或修复；如果发现还缺代码改动，先合入功能 PR，再重开发布 PR。
- 描述必须列出该版本的"新特性"与"修复的 bug"（可为 none，但要明说）。
- 发布 PR 合并后按[发版策略](release-policy.md)打 tag；不要先打 tag 再补 PR。

## 七、引导期的例外

仓库初始化导入（baseline 提交）是一次性例外：它直接落在 `main`，因为此前没有任何分支可比较，PR 也没有意义。除此之外没有例外——包括 `AGENTS.md`、`.rules/**`、CI 配置与 `.gitignore` 的任何后续修改，都必须走分支 + PR。

## 八、禁止事项

- 直推 `main`；强推 `main`；删除 `main`。
- 用 merge commit 或 rebase 合并 PR（破坏一条 PR 一个提交的对应关系）。
- 在 `main` 上 `stash apply`、cherry-pick 未审改动、或临时改保护设置"先合再补"。
- 把未经验证的结论写成已验证（例如把 CI 绿当作 desktop 渲染通过）。
- 为绕过流程修改或关闭分支保护。
