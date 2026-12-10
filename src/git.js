import { createHash } from 'node:crypto';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { KeystoneError } from './errors.js';

const exec = promisify(execFile);
const COMMIT = /^[a-f0-9]{7,64}$/i;

function clipBufferUtf8(bytes, maxBytes, alreadyTruncated = false) {
  if (bytes.length <= maxBytes) return { text: bytes.toString('utf8'), truncated: alreadyTruncated };
  let end = Math.max(0, maxBytes);
  while (end > 0 && (bytes[end] & 0xc0) === 0x80) end--;
  return { text: bytes.subarray(0, end).toString('utf8'), truncated: true };
}

export function clipUtf8(text, maxBytes) {
  const value = String(text ?? '');
  return clipBufferUtf8(Buffer.from(value, 'utf8'), maxBytes, false);
}

function gitBounded(directory, args, { signal, maxBytes = 32 * 1024 } = {}) {
  if (signal?.aborted) return Promise.reject(new KeystoneError('CANCELLED', 'Git 核对已取消。'));
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn('git', ['--no-optional-locks', '-C', directory, ...args], {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    });
    const outChunks = [];
    const errChunks = [];
    let totalOut = 0;
    let totalErr = 0;
    let overflowed = false;
    let aborted = false;
    let settled = false;
    let killTimer = null;

    const finish = (err, val) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      if (killTimer) clearTimeout(killTimer);
      signal?.removeEventListener('abort', onAbort);
      if (err) rejectPromise(err);
      else resolvePromise(val);
    };

    const stopChild = () => {
      try { child.kill('SIGTERM'); } catch {}
      if (!killTimer) {
        killTimer = setTimeout(() => { try { child.kill('SIGKILL'); } catch {} }, 1000);
        killTimer.unref?.();
      }
    };

    const onAbort = () => {
      aborted = true;
      stopChild();
      finish(new KeystoneError('CANCELLED', 'Git 核对已取消。'));
    };

    signal?.addEventListener('abort', onAbort, { once: true });
    const timer = setTimeout(() => {
      stopChild();
      finish(new KeystoneError('GIT_CHECK_FAILED', '无法核对 Git 事实。', { path: directory, operation: args[0], reason: 'timeout' }));
    }, 10_000);
    timer.unref?.();

    child.stdout.on('data', chunk => {
      if (overflowed || aborted) return;
      const keep = Math.max(0, maxBytes - totalOut);
      if (chunk.length > keep) {
        if (keep > 0) {
          outChunks.push(chunk.subarray(0, keep));
          totalOut += keep;
        }
        overflowed = true;
        stopChild();
      } else {
        outChunks.push(chunk);
        totalOut += chunk.length;
      }
    });

    child.stderr.on('data', chunk => {
      if (totalErr < 4096) {
        const piece = chunk.subarray(0, 4096 - totalErr);
        errChunks.push(piece);
        totalErr += piece.length;
      }
    });

    child.on('error', cause => {
      finish(new KeystoneError('GIT_CHECK_FAILED', '无法核对 Git 事实。', {
        path: directory, operation: args[0], reason: String(cause.message).slice(0, 4096),
      }));
    });

    child.on('close', code => {
      if (aborted || signal?.aborted) {
        finish(new KeystoneError('CANCELLED', 'Git 核对已取消。'));
        return;
      }
      if (overflowed || code === 0) {
        finish(null, clipBufferUtf8(Buffer.concat(outChunks), maxBytes, overflowed));
        return;
      }
      finish(new KeystoneError('GIT_CHECK_FAILED', '无法核对 Git 事实。', {
        path: directory, operation: args[0],
        reason: Buffer.concat(errChunks).toString('utf8').trim().slice(0, 4096),
      }));
    });
  });
}

function storySlug(storyId) {
  const raw = String(storyId ?? '').replace(/^story-/i, '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  return (raw || 'story').slice(0, 48);
}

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

async function git(directory, args, { signal, allowExitOne = false, preserveLeading = false, raw = false } = {}) {
  try {
    const { stdout } = await exec('git', ['--no-optional-locks', '-C', directory, ...args], {
      encoding: 'utf8', timeout: 10_000, maxBuffer: 1024 * 1024, signal,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    });
    if (raw) return stdout;
    return preserveLeading ? stdout.replace(/[\r\n]+$/, '') : stdout.trim();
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

function insideDirectory(parent, child) {
  const rel = path.relative(parent, child);
  return rel === '' || (!rel.startsWith(`..${path.sep}`) && rel !== '..' && !path.isAbsolute(rel));
}

async function resolveExistingAncestor(targetPath) {
  const pending = [];
  let cursor = path.resolve(targetPath);
  while (true) {
    try {
      const real = await realpath(cursor);
      return path.join(real, ...pending.reverse());
    } catch (cause) {
      if (cause.code !== 'ENOENT') throw cause;
      const parent = path.dirname(cursor);
      if (parent === cursor) throw cause;
      pending.push(path.basename(cursor));
      cursor = parent;
    }
  }
}

export async function provisionWorkspace(projectRoot, { storyId, branch, directory, baseRef, signal } = {}) {
  const project = await inspectWorkspace(projectRoot, { signal });
  const slug = storySlug(storyId);
  const branchName = (typeof branch === 'string' && branch.trim()) ? branch.trim() : `keystone/${slug}`;
  if (branchName.startsWith('-') || branchName.startsWith('refs/')) {
    throw new KeystoneError('INVALID_INPUT', '分支名格式无效。', { field: 'branch' });
  }
  await git(project.repository, ['check-ref-format', '--branch', branchName], { signal });
  if (baseRef !== undefined) {
    if (typeof baseRef !== 'string' || !baseRef.trim() || baseRef.trim().startsWith('-')) {
      throw new KeystoneError('INVALID_INPUT', '基线引用格式无效。', { field: 'baseRef' });
    }
    await git(project.repository, ['rev-parse', '--verify', `${baseRef.trim()}^{commit}`], { signal });
  }
  let rawTarget;
  if (directory !== undefined) {
    if (typeof directory !== 'string' || !path.isAbsolute(directory)) {
      throw new KeystoneError('INVALID_INPUT', '工作区目录必须是绝对路径。', { field: 'path' });
    }
    rawTarget = path.resolve(directory);
  } else {
    rawTarget = path.join(project.repository, '.worktree', 'keystone', slug);
  }
  const targetDir = await resolveExistingAncestor(rawTarget);
  if (targetDir.split(path.sep).includes('.git') || !insideDirectory(project.repository, targetDir) || targetDir === project.repository) {
    throw new KeystoneError('INVALID_INPUT', '工作区必须位于当前仓库目录内且不能在 .git 内部。', { field: 'path' });
  }
  let exists = false;
  try {
    const info = await stat(targetDir);
    if (!info.isDirectory()) throw new KeystoneError('WORKSPACE_MISMATCH', '目标路径已存在且不是目录。', { path: targetDir });
    exists = true;
  } catch (cause) {
    if (cause instanceof KeystoneError) throw cause;
    if (cause.code !== 'ENOENT') throw cause;
  }
  if (exists) {
    return await bindWorkspace(projectRoot, targetDir, branchName, { signal });
  }
  await mkdir(path.dirname(targetDir), { recursive: true });
  const branchExists = await git(project.repository, ['rev-parse', '--verify', '--quiet', `refs/heads/${branchName}^{commit}`], {
    signal, allowExitOne: true,
  });
  const args = branchExists
    ? ['worktree', 'add', targetDir, branchName]
    : ['worktree', 'add', '-b', branchName, targetDir, baseRef ? baseRef.trim() : 'HEAD'];
  await git(project.repository, args, { signal });
  return await bindWorkspace(projectRoot, targetDir, branchName, { signal });
}

export async function isStrictOrEqualAncestor(directory, olderCommit, newerCommit, { signal } = {}) {
  if (!COMMIT.test(olderCommit) || !COMMIT.test(newerCommit)) return false;
  const canonicalPath = await canonicalDirectory(directory);
  const res = await git(canonicalPath, ['merge-base', '--is-ancestor', olderCommit, newerCommit], {
    signal, allowExitOne: true,
  });
  return res !== null;
}

export async function isWorkspaceDirty(directory, { signal } = {}) {
  const statusRaw = await git(directory, ['status', '--porcelain', '--untracked-files=all'], { signal, preserveLeading: true });
  return Boolean(statusRaw && statusRaw.split(/\r?\n/).some(Boolean));
}

export function storyDiffBaseHead(requirement, story, workspace) {
  if (typeof workspace?.baseHead === 'string' && COMMIT.test(workspace.baseHead)) return workspace.baseHead;
  const storyTaskIds = new Set((requirement?.tasks ?? []).filter(t => t.storyId === story?.id).map(t => t.id));
  const firstSnapshot = (requirement?.attempts ?? []).find(a =>
    storyTaskIds.has(a.taskId) && typeof a.gitSnapshot?.baseHead === 'string' && COMMIT.test(a.gitSnapshot.baseHead));
  return firstSnapshot?.gitSnapshot?.baseHead ?? null;
}

function parseDiffNumstat(raw) {
  if (!raw) return [];
  const entries = [];
  if (raw.includes('\0')) {
    const tokens = raw.split('\0');
    let i = 0;
    while (i < tokens.length && entries.length < 200) {
      const record = tokens[i++];
      if (!record) continue;
      const match = /^(\d+|-)\t(\d+|-)\t(.*)$/.exec(record);
      if (!match) continue;
      let filePath = match[3];
      if (filePath === '') {
        const oldPath = tokens[i++] ?? '';
        const newPath = tokens[i++] ?? '';
        filePath = newPath || oldPath;
      }
      if (!filePath) continue;
      const binary = match[1] === '-' || match[2] === '-';
      entries.push({
        path: filePath,
        additions: binary ? 0 : Number.parseInt(match[1], 10) || 0,
        deletions: binary ? 0 : Number.parseInt(match[2], 10) || 0,
        binary,
      });
    }
    return entries;
  }
  for (const line of String(raw).split(/\r?\n/)) {
    if (!line) continue;
    const match = /^(\d+|-)\t(\d+|-)\t(.+)$/.exec(line);
    if (!match) continue;
    const binary = match[1] === '-' || match[2] === '-';
    entries.push({
      path: match[3],
      additions: binary ? 0 : Number.parseInt(match[1], 10) || 0,
      deletions: binary ? 0 : Number.parseInt(match[2], 10) || 0,
      binary,
    });
    if (entries.length >= 200) break;
  }
  return entries;
}

async function collectWorkspaceChanges(directory, baseHead, { signal } = {}) {
  const rethrowCancelled = cause => {
    if (cause?.code === 'CANCELLED' || signal?.aborted) throw cause;
  };
  const hasBase = typeof baseHead === 'string' && COMMIT.test(baseHead);
  const baseRef = hasBase ? baseHead : 'HEAD';

  let snapshot = null;
  for (let pass = 0; pass < 4; pass++) {
    const current = await inspectWorkspace(directory, { signal });
    const statusRaw = await git(current.path, ['-c', 'core.quotePath=false', 'status', '--porcelain', '-z', '--untracked-files=all'], { signal, raw: true });
    const untracked = [];
    const workingChanged = [];
    let dirty = false;
    if (statusRaw) {
      const tokens = statusRaw.split('\0');
      for (let i = 0; i < tokens.length; i++) {
        const entry = tokens[i];
        if (!entry) continue;
        dirty = true;
        const x = entry[0];
        const y = entry[1];
        const filePath = entry.length >= 3 && entry[2] === ' ' ? entry.slice(3) : entry.slice(2);
        if (x === '?' && y === '?') {
          if (filePath) untracked.push(filePath);
        } else {
          if (filePath) workingChanged.push(filePath);
          if (x === 'R' || x === 'C' || y === 'R' || y === 'C') {
            const origPath = tokens[++i];
            if (origPath) workingChanged.push(origPath);
          }
        }
      }
    }

    let diffNames = [];
    try {
      const namesRaw = await git(current.path, ['-c', 'core.quotePath=false', 'diff', '--no-renames', '-z', '--name-only', baseRef], { signal, raw: true });
      diffNames = namesRaw ? namesRaw.split('\0').filter(Boolean) : [];
    } catch (cause) { rethrowCancelled(cause); diffNames = []; }

    let headAfter = current.head;
    if (current.head) {
      try {
        const rev = await git(current.path, ['rev-parse', 'HEAD'], { signal });
        if (COMMIT.test(rev)) headAfter = rev;
      } catch (cause) { rethrowCancelled(cause); }
    }
    if (headAfter !== current.head && pass < 3) continue;

    if (hasBase && current.head && diffNames.length > 0) {
      try {
        const committedRaw = await git(current.path, ['-c', 'core.quotePath=false', 'diff', '--no-renames', '-z', '--name-only', baseRef, current.head], { signal, raw: true });
        const committedSet = new Set(committedRaw ? committedRaw.split('\0').filter(Boolean) : []);
        const workingSet = new Set(workingChanged);
        const untrackedSet = new Set(untracked);
        for (const name of diffNames) {
          if (!committedSet.has(name) && !workingSet.has(name) && !untrackedSet.has(name)) {
            workingChanged.push(name);
            workingSet.add(name);
            dirty = true;
          }
        }
      } catch (cause) { rethrowCancelled(cause); }
    }

    const allChangedFiles = [...new Set([...diffNames, ...workingChanged, ...untracked])];
    const changedFiles = allChangedFiles.slice(0, 200);
    snapshot = { current, dirty, hasBase, baseRef, diffNames, workingChanged, untracked, changedFiles, allChangedFiles, rethrowCancelled };
    break;
  }
  return snapshot;
}

export async function collectTaskCommitAttribution(directory, baseHead, currentHead, excludedShas = new Set(), { signal, isCoWriterCommit = null } = {}) {
  if (typeof baseHead !== 'string' || !COMMIT.test(baseHead) || typeof currentHead !== 'string' || !COMMIT.test(currentHead) || baseHead === currentHead) {
    return { commitShas: [], committedFiles: [], hadExcludedCommits: false };
  }
  const canonicalPath = await canonicalDirectory(directory);
  const revRaw = await git(canonicalPath, ['rev-list', `${baseHead}..${currentHead}`], { signal });
  const allShas = revRaw ? revRaw.split(/\r?\n/).map(x => x.trim()).filter(x => COMMIT.test(x)) : [];
  const needPerCommitInspection = typeof isCoWriterCommit === 'function';
  let commitShas = allShas.filter(sha => !excludedShas.has(sha));
  let hadExcludedCommits = commitShas.length < allShas.length;

  if (!hadExcludedCommits && !needPerCommitInspection) {
    return { commitShas: commitShas.slice(0, 200), committedFiles: null, hadExcludedCommits: false };
  }

  const keptShas = [];
  const fileSet = new Set();
  for (const sha of commitShas) {
    const namesRaw = await git(canonicalPath, ['-c', 'core.quotePath=false', 'diff-tree', '--no-renames', '--root', '--no-commit-id', '-r', '-m', '-z', '--name-only', sha], { signal, raw: true });
    const commitFiles = namesRaw ? namesRaw.split('\0').filter(Boolean) : [];
    if (needPerCommitInspection && commitFiles.length > 0 && isCoWriterCommit(commitFiles)) {
      hadExcludedCommits = true;
      continue;
    }
    keptShas.push(sha);
    for (const name of commitFiles) fileSet.add(name);
  }
  return {
    commitShas: keptShas.slice(0, 200),
    committedFiles: hadExcludedCommits ? [...fileSet] : null,
    hadExcludedCommits,
  };
}

export async function captureWorkspaceDiff(directory, baseHead, { signal, maxBytes = 32 * 1024, onlyPaths = null } = {}) {
  const { current, dirty, hasBase, baseRef, workingChanged, untracked, changedFiles, allChangedFiles, rethrowCancelled } = await collectWorkspaceChanges(directory, baseHead, { signal });

  let commitsAhead = 0;
  if (hasBase) {
    try {
      const countRaw = await git(current.path, ['rev-list', '--count', `${baseHead}..HEAD`], { signal });
      commitsAhead = Math.max(0, Number.parseInt(countRaw, 10) || 0);
    } catch (cause) { rethrowCancelled(cause); commitsAhead = 0; }
  }

  const scopedPaths = Array.isArray(onlyPaths)
    ? [...new Set(onlyPaths.filter(p => typeof p === 'string' && p.length > 0 && !p.includes('\0')))].slice(0, 200)
    : null;
  if (scopedPaths && scopedPaths.length === 0) {
    return {
      baseHead: hasBase ? baseHead : current.head,
      currentHead: current.head,
      branch: current.branch,
      dirty,
      commitsAhead,
      workingChanged,
      untracked,
      changedFiles: [],
      allChangedFiles: [],
      fileStats: [],
      stat: '',
      diff: '',
      diffTruncated: false,
      capturedAt: new Date().toISOString(),
    };
  }

  const prefixArgs = scopedPaths ? ['--literal-pathspecs', '-c', 'core.quotePath=false'] : ['-c', 'core.quotePath=false'];
  const pathTail = scopedPaths ? ['--', ...scopedPaths] : [];
  const diffRoot = scopedPaths ? current.repository : current.path;
  let statClipped = { text: '', truncated: false };
  let numstatClipped = { text: '', truncated: false };
  let diffClipped = { text: '', truncated: false };
  try { statClipped = await gitBounded(diffRoot, [...prefixArgs, 'diff', '--stat', baseRef, ...pathTail], { signal, maxBytes: 8 * 1024 }); }
  catch (cause) { rethrowCancelled(cause); statClipped = { text: '', truncated: false }; }
  try { numstatClipped = await gitBounded(diffRoot, [...prefixArgs, 'diff', '-z', '--numstat', baseRef, ...pathTail], { signal, maxBytes: 16 * 1024 }); }
  catch (cause) { rethrowCancelled(cause); numstatClipped = { text: '', truncated: false }; }
  try { diffClipped = await gitBounded(diffRoot, [...prefixArgs, 'diff', baseRef, ...pathTail], { signal, maxBytes }); }
  catch (cause) { rethrowCancelled(cause); diffClipped = { text: '', truncated: false }; }

  const effectiveAllChanged = scopedPaths
    ? allChangedFiles.filter(f => scopedPaths.includes(f))
    : allChangedFiles;
  const effectiveChanged = effectiveAllChanged.slice(0, 200);

  return {
    baseHead: hasBase ? baseHead : current.head,
    currentHead: current.head,
    branch: current.branch,
    dirty,
    commitsAhead,
    workingChanged,
    untracked,
    changedFiles: effectiveChanged,
    allChangedFiles: effectiveAllChanged,
    fileStats: parseDiffNumstat(numstatClipped.text),
    stat: statClipped.text.trim(),
    diff: diffClipped.text,
    diffTruncated: diffClipped.truncated,
    capturedAt: new Date().toISOString(),
  };
}

/** Capture a bounded diff for a single file strictly present in changedFiles. */
export async function captureWorkspaceFileDiff(directory, baseHead, filePath, { signal, maxBytes = 128 * 1024 } = {}) {
  if (typeof filePath !== 'string' || !filePath.length || filePath.includes('\0')) {
    throw new KeystoneError('INVALID_INPUT', '文件路径无效。', { field: 'path' });
  }
  const { current, baseRef, diffNames, workingChanged, untracked, changedFiles } = await collectWorkspaceChanges(directory, baseHead, { signal });
  if (!changedFiles.includes(filePath)) {
    throw new KeystoneError('NOT_FOUND', '目标文件不在当前变更列表中。', { path: filePath });
  }
  const capturedAt = new Date().toISOString();
  if (!diffNames.includes(filePath) && !workingChanged.includes(filePath) && untracked.includes(filePath)) {
    return { path: filePath, untracked: true, diff: '', diffTruncated: false, capturedAt };
  }
  const clipped = await gitBounded(current.repository, ['--literal-pathspecs', '-c', 'core.quotePath=false', 'diff', baseRef, '--', filePath], { signal, maxBytes });
  return {
    path: filePath,
    untracked: false,
    diff: clipped.text,
    diffTruncated: clipped.truncated,
    capturedAt,
  };
}

/** Snapshot dirty/untracked file digests prior to launching an attempt in a shared worktree. */
export async function captureWorkingFingerprints(directory, { signal } = {}) {
  const { current, workingChanged, untracked } = await collectWorkspaceChanges(directory, null, { signal });
  const map = new Map();
  const candidates = [...new Set([...workingChanged, ...untracked])].slice(0, 200);
  for (const rel of candidates) {
    if (rel.includes('\0') || rel.startsWith('/') || rel.split(/[\\/]/).includes('..')) continue;
    try {
      const full = path.join(current.repository, rel);
      const st = await stat(full);
      if (st.isFile() && st.size <= 4 * 1024 * 1024) {
        const buf = await readFile(full);
        map.set(rel, `sha256:${createHash('sha256').update(buf).digest('hex')}`);
      } else {
        map.set(rel, `stat:${st.mode}:${st.size}:${Math.trunc(st.mtimeMs)}`);
      }
    } catch {
      map.set(rel, 'missing');
    }
  }
  return map;
}
