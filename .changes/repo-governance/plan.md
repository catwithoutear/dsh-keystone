---
artifact: plan
status: reviewed
tags: [plan]
description: "仓库治理的范围、顺序、门禁与不做事项"
---
# 计划

## 范围

1. 保留 `docs/` 作为文档目录；`requirements/usage/verification` 随发行包，`architecture/compatibility` 仅仓库。
2. 根 `AGENTS.md`：命令、架构、兼容/崩溃边界、数据权限、文档/发版职责。
3. `.rules/`：development、merge、release、worktree 四份内部政策。
4. `CHANGELOG.md`：Keep a Changelog，回填 0.1.0→0.4.2。
5. `.github/workflows/`：verify（Node 22/24）与 release（tag → 草稿 GitHub Release，不发 npm）。
6. `package.json files` 显式三份发行文档，保持 0.4.2 归档 22 成员。
7. 初始导入一次例外直接落 `main`；治理改动走 `docs/repo-governance` 分支 + PR + squash。

## 验收

- `node scripts/check.mjs`、`node --test test/*.js` 通过；`npm pack --dry-run --ignore-scripts` 为 22 成员；`git diff --check origin/main...HEAD` 干净。
- 独立复审无 P1/P2 阻断；分支保护限制如实记录。
- 不创建 tag/Release，不安装到用户 desktop profile，不改运行时代码。

## 回滚

- 治理提交可从 `main` 回退；baseline 提交保留。远端仓库删除由用户决定，不在本变更内执行。
