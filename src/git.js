import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { KeystoneError } from './errors.js';

const exec = promisify(execFile);
const COMMIT = /^[a-f0-9]{7,64}$/i;

export async function canonicalDirectory(directory) {
  if (typeof directory !== 'string' || !path.isAbsolute(directory)) {
    throw new KeystoneError('INVALID_INPUT', '工作区必须是绝对目录。', { field: 'path' });
  }
  try {
    const resolved = await realpath(directory);
    if (!(await stat(resolved)).isDirectory()) throw new Error('not a directory');
    return resolved;
  } catch (cause) {
    throw new KeystoneError('WORKSPACE_MISMATCH', '工作区目录不存在或不可访问。', {
      path: directory, reason: cause.message,
    });
  }
}

async function git(directory, args, { signal, allowExitOne = false } = {}) {
  try {
    const { stdout } = await exec('git', ['--no-optional-locks', '-C', directory, ...args], {
      encoding: 'utf8', timeout: 10_000, maxBuffer: 1024 * 1024, signal,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    });
    return stdout.trim();
  } catch (cause) {
    if (allowExitOne && cause.code === 1) return null;
    if (cause.name === 'AbortError') throw new KeystoneError('CANCELLED', 'Git 核对已取消。');
    throw new KeystoneError('GIT_CHECK_FAILED', '无法核对 Git 事实。', {
      path: directory, operation: args[0],
      reason: String(cause.stderr || cause.message).trim().slice(0, 4096),
    });
  }
}

export async function inspectWorkspace(directory, { signal } = {}) {
  const canonicalPath = await canonicalDirectory(directory);
  const repository = await canonicalDirectory(await git(canonicalPath, ['rev-parse', '--show-toplevel'], { signal }));
  const commonPath = await git(canonicalPath, ['rev-parse', '--git-common-dir'], { signal });
  const commonDir = await realpath(path.resolve(canonicalPath, commonPath));
  const head = await git(canonicalPath, ['rev-parse', '--verify', 'HEAD^{commit}'], { signal });
  if (!COMMIT.test(head)) throw new KeystoneError('WORKSPACE_MISMATCH', 'Git 没有有效的提交基线。');
  const branch = await git(canonicalPath, ['symbolic-ref', '--quiet', '--short', 'HEAD'], {
    signal, allowExitOne: true,
  });
  return {
    path: canonicalPath, repository, commonDir, branch: branch ?? '(detached)', head,
    verifiedAt: new Date().toISOString(),
  };
}

export async function bindWorkspace(projectRoot, directory, expectedBranch, { signal } = {}) {
  const project = await inspectWorkspace(projectRoot, { signal });
  const workspace = await inspectWorkspace(directory, { signal });
  if (project.commonDir !== workspace.commonDir) {
    throw new KeystoneError('WORKSPACE_MISMATCH', 'Story 工作区不属于当前工程的 Git 仓库。', {
      projectCommonDir: project.commonDir, workspaceCommonDir: workspace.commonDir,
    });
  }
  if (expectedBranch && workspace.branch !== expectedBranch) {
    throw new KeystoneError('WORKSPACE_MISMATCH', '实际分支与指定分支不一致。', {
      expectedBranch, actualBranch: workspace.branch,
    });
  }
  return workspace;
}

export async function validateWorkspace(projectRoot, binding, { signal } = {}) {
  const observed = await bindWorkspace(projectRoot, binding.path, binding.branch, { signal });
  for (const field of ['path', 'commonDir', 'branch', 'head']) {
    if (binding[field] !== observed[field]) {
      throw new KeystoneError('WORKSPACE_MISMATCH', '已绑定的工作区或提交基线发生变化，请核对后重新绑定。', {
        field, expected: binding[field], actual: observed[field], observed,
      });
    }
  }
  return observed;
}

export async function inspectTarget(projectRoot, branch, { signal } = {}) {
  if (typeof branch !== 'string' || !branch || branch.startsWith('-') || branch.startsWith('refs/')) {
    throw new KeystoneError('INVALID_INPUT', '集成目标必须是有效的本地分支名。', { field: 'targetBranch' });
  }
  await git(projectRoot, ['check-ref-format', '--branch', branch], { signal });
  const targetCommit = await git(projectRoot, ['rev-parse', '--verify', `refs/heads/${branch}^{commit}`], { signal });
  if (!COMMIT.test(targetCommit)) throw new KeystoneError('WORKSPACE_MISMATCH', '目标分支没有有效提交。');
  const targetTree = await git(projectRoot, ['rev-parse', '--verify', `${targetCommit}^{tree}`], { signal });
  return { targetBranch: branch, targetCommit, targetTree, verifiedAt: new Date().toISOString() };
}

export async function queueIntegration(projectRoot, workspace, sourceCommit, targetBranch, { signal } = {}) {
  const source = await validateWorkspace(projectRoot, workspace, { signal });
  const requested = sourceCommit || source.head;
  if (!COMMIT.test(requested)) {
    throw new KeystoneError('INVALID_INPUT', '来源提交必须是 Git 提交哈希。', { field: 'sourceCommit' });
  }
  const exactSource = await git(source.path, ['rev-parse', '--verify', `${requested}^{commit}`], { signal });
  if (exactSource !== source.head) {
    throw new KeystoneError('WORKSPACE_MISMATCH', '来源提交与当前 Story 已核对的基线不一致。', {
      sourceCommit: exactSource, workspaceHead: source.head,
    });
  }
  return { sourceCommit: exactSource, ...await inspectTarget(projectRoot, targetBranch, { signal }) };
}

export async function verifyIntegration(projectRoot, integration, { signal } = {}) {
  const target = await inspectTarget(projectRoot, integration.targetBranch, { signal });
  if (target.targetCommit !== integration.targetCommit) {
    throw new KeystoneError('BASELINE_CHANGED', '集成目标基线已变化，需要重新排队并验证当前目标。', {
      integrationId: integration.id, expected: integration.targetCommit, actual: target.targetCommit,
    });
  }
  if (!COMMIT.test(integration.sourceCommit)) {
    throw new KeystoneError('WORKSPACE_MISMATCH', '集成记录没有有效的来源提交。');
  }
  const ancestor = await git(projectRoot, [
    'merge-base', '--is-ancestor', integration.sourceCommit, target.targetCommit,
  ], { signal, allowExitOne: true });
  if (ancestor === null) {
    throw new KeystoneError('NOT_INTEGRATED', '来源提交尚未进入目标分支，局部验证不能替代集成。', {
      sourceCommit: integration.sourceCommit, targetCommit: target.targetCommit,
    });
  }
  return target;
}

export async function assertDeliveryBaseline(projectRoot, requirement, { signal } = {}) {
  if (requirement.delivery.kind === 'documents') return;
  for (const story of requirement.stories.filter(item => item.required !== false && item.status !== 'cancelled')) {
    const workspace = requirement.workspaces.find(item => item.id === story.workspaceId);
    if (!workspace) throw new KeystoneError('WORKSPACE_MISMATCH', '代码交付的 Story 尚未绑定真实工作区。', { storyId: story.id });
    await validateWorkspace(projectRoot, workspace, { signal });
    if (requirement.delivery.kind === 'integrated_branch') {
      const integration = requirement.integrations.findLast(item =>
        item.storyId === story.id && ['integrated', 'verified', 'completed'].includes(item.status));
      if (!integration) throw new KeystoneError('NOT_INTEGRATED', 'Story 尚无已验证的集成记录。', { storyId: story.id });
      await verifyIntegration(projectRoot, integration, { signal });
    }
  }
  if (requirement.delivery.kind === 'review_branch' || requirement.delivery.kind === 'integrated_branch') {
    await inspectTarget(projectRoot, requirement.delivery.target, { signal });
  } else if (requirement.delivery.kind === 'pull_request') {
    let target;
    try { target = new URL(requirement.delivery.target); } catch { /* Report the public validation error below. */ }
    if (!target || !['https:', 'http:'].includes(target.protocol)) {
      throw new KeystoneError('INVALID_INPUT', 'PR 交付需要可定位的 HTTP(S) 地址。', { field: 'delivery.target' });
    }
  }
}
