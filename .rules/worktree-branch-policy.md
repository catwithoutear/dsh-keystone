# worktree 与分支策略

本文件描述 dsh-keystone 的并行开发方式。合并规则见[合并策略](merge-policy.md)，验证命令见[开发规则](development.md)。

## 一、基本模型

- `main` 是集成线与控制面，不在上面提交任何工作（见[合并策略](merge-policy.md)第二节）。
- 一个任务一个分支，一个分支一个 worktree，路径与分支名对应：

```text
.worktree/<type>/<topic>     对应 <type>/<topic>
```

`.worktree/` 已在仓库 `.gitignore` 中忽略，不入库；不要在里面放唯一副本。

## 二、创建

```sh
git fetch origin
git worktree add .worktree/feat/<topic> -b feat/<topic> origin/main
```

- 分支必须基于最新的 `origin/main`（或它上面尚未合并、本任务明确依赖的分支）。
- 依赖未合并的工作时，显式基于那个分支，并在 PR 里说明依赖关系；不要复制一份改动绕过依赖。
- 一个 worktree 只服务一个任务；不要复用脏 worktree 做另一件事，也不要两个不相关任务共用一个目录。

## 三、在 worktree 中工作

- 开发、跑测试、打包检查都在 worktree 内执行，避免污染主检出的 `main`。
- 不要在 worktree 里修改 `.gitignore` 之外的共享状态（例如手工改 `main` 的索引、切换主检出的分支）。
- 不要在共享分支上强推。他人正在使用的分支需要同步时，用 merge 或先沟通；确认无人使用才可 rebase + `--force-with-lease`。
- 任务实质改动另派独立非作者复审时，复审对象是本 worktree 的 diff 与证据，不是 `main`。

## 四、DSH 项目技能与 worktree

DSH 的项目级技能与代理配置位于仓库根的 `.agents/`，该目录被用户全局 ignore、不随仓库分发，也不会出现在 `git worktree add` 创建的新目录里。因此在 worktree 中启动的会话可能看不到主检出的项目技能。

处置（任选其一，按实际环境确认）：

- 让会话的工作目录保持在主检出，只在 worktree 内执行命令（推荐：最小副作用）；
- 或在 worktree 内创建指向主检出的符号链接：`ln -s ../../.agents .worktree/<type>/<topic>/.agents`（`.agents/` 已被忽略，不会入库）；
- 或确认该任务不需要项目技能，并在交付说明里写明这一点。

同一仓库同时打开多个 Keystone 工程或会话时，注意工作目录与会话绑定是两件事：Keystone 以工程的执行工作目录做 Git/原生执行，以 HOME 做数据存储，不要用 worktree 路径去"修"工程数据位置。

## 五、验证

在 worktree 内、提交 PR 前运行：

```sh
node scripts/check.mjs
node --test test/*.js
npm pack --dry-run --ignore-scripts
git diff --check
```

- `npm pack --dry-run` 用于确认发行成员与 `files` 白名单一致；只有 requirements/usage/verification 三份文档随包，新增仓库文档不改变成员数。
- 需要桌面证据时按[开发规则](development.md)第四节在本地跑精确 desktop 门禁；CI 不覆盖桌面渲染。
- 验证结果写进 PR 描述；未验证项（desktop 重装、DSH 重启、真实模型执行）要明说。

## 六、清理

合并后：

```sh
git worktree remove .worktree/<type>/<topic>
git branch -d <type>/<topic>
git worktree prune
```

- 远程分支随 PR 合并删除；不要留下永久分支。
- 遗留 worktree 会隐藏漂移、误导后续会话；分支合并或任务放弃后立即清理。
- 不要为了"留着以后看"保留已合并的 worktree，需要复查时从 `main` 的提交历史取。

## 七、禁止事项

- 在主检出上直接为新任务改文件（应使用 worktree）。
- 强推共享或已推送的分支。
- 把 `.worktree/` 加入版本控制，或在其中保存唯一副本。
- 完成后留下 worktree 或远程任务分支。
- 用 worktree 的便利绕过 PR 流程。
