import { createHash, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { lstat, mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { LIMITS } from './contracts.js';
import { activeCriteria } from './criteria.js';
import { KeystoneError, ensure } from './errors.js';
import { canonicalDirectory, clipUtf8, inspectWorkspace, isWorkspaceDirty } from './git.js';

const DEFAULT_TIMEOUT_MS = 120_000;
const MAX_OUTPUT_BYTES = 512 * 1024;
const EVIDENCE_TAIL_BYTES = 4 * 1024;

function clipTailUtf8(text, maxBytes) {
  const bytes = Buffer.from(String(text ?? ''), 'utf8');
  if (bytes.length <= maxBytes) return String(text ?? '');
  let start = bytes.length - maxBytes;
  while (start < bytes.length && (bytes[start] & 0xc0) === 0x80) start++;
  return bytes.subarray(start).toString('utf8');
}

function decodeBoundedBuffer(buffer, truncated) {
  if (!truncated || buffer.length === 0) return buffer.toString('utf8');
  let end = buffer.length;
  // Walk back past trailing incomplete UTF-8 multi-byte sequence if truncated mid-char.
  let back = 0;
  while (end > 0 && back < 4 && (buffer[end - 1] & 0xc0) === 0x80) { end--; back++; }
  if (end > 0 && (buffer[end - 1] & 0x80) !== 0) {
    const lead = buffer[end - 1];
    const expectedLen = (lead & 0xe0) === 0xc0 ? 2 : (lead & 0xf0) === 0xe0 ? 3 : (lead & 0xf8) === 0xf0 ? 4 : 1;
    if (back + 1 < expectedLen) end--;
    else end = buffer.length;
  } else {
    end = buffer.length;
  }
  return buffer.subarray(0, end).toString('utf8');
}

function stableVersion(targetType, target) {
  return targetType === 'stage' ? target.contentVersion : target.version;
}

function findTarget(requirement, targetType, targetId) {
  if (targetType === 'requirement') {
    ensure(requirement.id === targetId, 'NOT_FOUND', '没有找到目标需求。', { targetType, targetId });
    return requirement;
  }
  const collectionMap = {
    story: 'stories',
    stage: 'stages',
    task: 'tasks',
    integration: 'integrations',
  };
  const collection = collectionMap[targetType];
  ensure(collection, 'INVALID_INPUT', '不支持的验证目标类型。', { targetType });
  const target = (requirement[collection] ?? []).find(item => item.id === targetId);
  ensure(target, 'NOT_FOUND', '没有找到验证目标。', { targetType, targetId });
  return target;
}

export async function resolveVerificationCwd(entry, requirement, targetType, targetId) {
  const target = findTarget(requirement, targetType, targetId);
  const storyId = targetType === 'story' ? target.id : ['task', 'stage', 'integration'].includes(targetType) ? target.storyId : null;
  const story = storyId ? (requirement.stories ?? []).find(item => item.id === storyId) : null;
  const workspace = story?.workspaceId ? (requirement.workspaces ?? []).find(item => item.id === story.workspaceId) : null;
  const rawPath = workspace?.path ?? entry.root;
  const cwd = await canonicalDirectory(rawPath);
  return { cwd, workspace: workspace ?? null, target };
}

function terminateProcessTree(child) {
  if (!child?.pid) return;
  if (process.platform !== 'win32') {
    try { process.kill(-child.pid, 'SIGTERM'); } catch {
      try { child.kill('SIGTERM'); } catch {}
    }
    const killer = setTimeout(() => {
      try { process.kill(-child.pid, 'SIGKILL'); } catch {
        try { child.kill('SIGKILL'); } catch {}
      }
    }, 2000);
    killer.unref?.();
    return killer;
  }
  try { child.kill('SIGTERM'); } catch {}
  return null;
}

export function executeCommand({ command, args, cwd, timeoutMs = DEFAULT_TIMEOUT_MS, signal, maxOutputBytes = MAX_OUTPUT_BYTES }) {
  ensure(typeof command === 'string' && command.trim().length > 0, 'INVALID_INPUT', '验证命令不能为空。');
  if (signal?.aborted) return Promise.reject(new KeystoneError('CANCELLED', '宿主验证已取消。'));
  const useShell = !Array.isArray(args);
  const startedAt = Date.now();
  return new Promise((resolvePromise, rejectPromise) => {
    let settled = false;
    let timedOut = false;
    let truncated = false;
    let totalBytes = 0;
    const chunks = [];
    let timeoutTimer = null;
    let killTimer = null;

    const child = spawn(command, useShell ? [] : args, {
      cwd,
      shell: useShell,
      detached: process.platform !== 'win32',
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', CI: process.env.CI ?? 'true' },
    });

    const appendChunk = chunk => {
      if (!chunk || !chunk.length) return;
      if (totalBytes >= maxOutputBytes) { truncated = true; return; }
      const remaining = maxOutputBytes - totalBytes;
      if (chunk.length > remaining) {
        chunks.push(chunk.subarray(0, remaining));
        totalBytes += remaining;
        truncated = true;
      } else {
        chunks.push(chunk);
        totalBytes += chunk.length;
      }
    };

    const cleanup = ({ clearKillTimer = true } = {}) => {
      if (timeoutTimer) { clearTimeout(timeoutTimer); timeoutTimer = null; }
      if (clearKillTimer && killTimer) { clearTimeout(killTimer); killTimer = null; }
      signal?.removeEventListener('abort', onAbort);
    };

    const onAbort = () => {
      if (!killTimer) killTimer = terminateProcessTree(child) ?? null;
      if (!settled) {
        settled = true;
        cleanup({ clearKillTimer: false });
        rejectPromise(new KeystoneError('CANCELLED', '宿主验证已取消。'));
      }
    };

    signal?.addEventListener('abort', onAbort, { once: true });
    timeoutTimer = setTimeout(() => {
      timedOut = true;
      if (!killTimer) killTimer = terminateProcessTree(child) ?? null;
    }, Math.max(1000, timeoutMs));
    timeoutTimer.unref?.();

    child.stdout?.on('data', appendChunk);
    child.stderr?.on('data', appendChunk);

    child.on('error', error => {
      cleanup({ clearKillTimer: true });
      if (settled) return;
      settled = true;
      resolvePromise({
        exitCode: -1,
        timedOut,
        durationMs: Math.max(0, Date.now() - startedAt),
        output: Buffer.concat(chunks).toString('utf8') + (chunks.length ? '\n' : '') + String(error?.message || error),
        truncated,
      });
    });

    child.on('close', (code, termSignal) => {
      cleanup({ clearKillTimer: true });
      if (settled) return;
      settled = true;
      const exitCode = typeof code === 'number' ? code : (termSignal ? -1 : 1);
      resolvePromise({
        exitCode,
        timedOut,
        durationMs: Math.max(0, Date.now() - startedAt),
        output: decodeBoundedBuffer(Buffer.concat(chunks), truncated),
        truncated,
      });
    });
  });
}

async function saveVerificationOutput(entry, requirementId, verificationKey, payload) {
  ensure(/^[A-Za-z0-9_-]+$/.test(verificationKey), 'INVALID_INPUT', '验证记录文件名包含非法字符。');
  const project = await entry.storage.prepareProject(entry.store, requirementId);
  const directory = path.join(project.dataPath, 'outputs');
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const info = await lstat(directory);
  ensure(info.isDirectory() && !info.isSymbolicLink(), 'WORKSPACE_MISMATCH', '执行产物目录不可为符号链接。');
  const actual = await realpath(directory);
  ensure(actual === directory, 'WORKSPACE_MISMATCH', '执行产物目录离开了原工程。');
  const raw = JSON.stringify(payload, null, 2) + '\n';
  const sha256 = createHash('sha256').update(raw).digest('hex');
  const file = path.join(directory, `verify-${verificationKey}-${sha256}.json`);
  try {
    await writeFile(file, raw, { flag: 'wx', mode: 0o600 });
  } catch (cause) {
    if (cause.code !== 'EEXIST') throw cause;
    ensure((await readFile(file, 'utf8')) === raw, 'OUTPUT_CONFLICT', '宿主验证产物摘要冲突。');
  }
  return { sha256, outputUri: pathToFileURL(file).href };
}

async function captureGitFacts(cwd, signal) {
  try {
    const inspected = await inspectWorkspace(cwd, { signal });
    const gitDirty = await isWorkspaceDirty(inspected.path, { signal });
    return { gitHead: inspected.head, gitBranch: inspected.branch, gitDirty };
  } catch (cause) {
    if (cause?.code === 'CANCELLED' || signal?.aborted) throw cause;
    return { gitHead: null, gitBranch: null, gitDirty: false };
  }
}

export async function runHostVerification(entry, requirementId, request, actorSessionId, { signal } = {}) {
  const requirement = entry.engine.query({ view: 'requirement', requirementId }).result.requirement;
  ensure(requirement.leaderSessionId === actorSessionId, 'NOT_LEADER', '只有当前有效主会话可以发起宿主验真。');
  ensure(!requirement.archive?.archivedAt, 'ARCHIVED', '已归档工程为只读，不能发起宿主验真。', { requirementId });
  ensure(requirement.status === 'active', 'STAGE_BLOCKED', '只有 active 状态的工程可以执行宿主验真。', { requirementId, status: requirement.status });
  const { targetType, targetId } = request;
  const { cwd, target } = await resolveVerificationCwd(entry, requirement, targetType, targetId);
  ensure(target.status !== 'cancelled', 'STAGE_BLOCKED', '已取消对象不能执行宿主验真。', { targetType, targetId });
  const targetVersion = stableVersion(targetType, target);

  const specs = request.command
    ? [{
      command: request.command,
      ...(Array.isArray(request.args) ? { args: request.args } : {}),
      check: request.check ?? request.label ?? request.command,
      ...(request.criterionId ? { criterionId: request.criterionId } : {}),
      timeoutMs: request.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    }]
    : (target.verifyCommands ?? []).map(item => ({
      command: item.command,
      ...(Array.isArray(item.args) ? { args: item.args } : {}),
      check: item.check ?? item.label ?? item.command,
      ...(item.criterionId ? { criterionId: item.criterionId } : {}),
      timeoutMs: item.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    }));

  ensure(specs.length > 0, 'INVALID_INPUT', '未提供验证命令，且目标对象未声明 verifyCommands。', { targetType, targetId });

  const criterionTarget = ['requirement', 'story', 'task'].includes(targetType);
  const ownerCriteria = criterionTarget ? activeCriteria(requirement, targetType, targetId) : [];
  for (const spec of specs) {
    if (spec.criterionId) {
      ensure(criterionTarget, 'INVALID_INPUT', '只有需求、Story 或 Task 的验收项支持 criterionId。', { targetType });
      ensure(ownerCriteria.some(item => item.id === spec.criterionId), 'NOT_FOUND', '指定的 criterionId 不属于当前目标或已失效。', {
        targetType, targetId, criterionId: spec.criterionId,
      });
    } else if (criterionTarget) {
      const matched = ownerCriteria.filter(item => item.text === spec.check);
      ensure(matched.length <= 1, 'INVALID_INPUT', 'Criterion text is ambiguous; pass criterionId.', {
        targetType, targetId, check: spec.check,
      });
    }
  }

  const verifications = [];
  const results = [];
  for (const spec of specs) {
    const run = await executeCommand({
      command: spec.command,
      args: spec.args,
      cwd,
      timeoutMs: spec.timeoutMs,
      signal,
    });
    const gitFacts = await captureGitFacts(cwd, signal);
    const key = randomUUID().replace(/[^A-Za-z0-9_-]/g, '');
    const { sha256, outputUri } = await saveVerificationOutput(entry, requirementId, key, {
      requirementId,
      targetType,
      targetId,
      targetVersion,
      check: spec.check,
      command: spec.command,
      args: spec.args ?? [],
      cwd,
      exitCode: run.exitCode,
      timedOut: run.timedOut,
      durationMs: run.durationMs,
      ...gitFacts,
      truncated: run.truncated,
      output: run.output,
      recordedAt: new Date().toISOString(),
    });
    const passed = run.exitCode === 0 && !run.timedOut;
    const tail = clipTailUtf8(run.output.trim(), EVIDENCE_TAIL_BYTES);
    const headTag = gitFacts.gitHead ? `${gitFacts.gitHead.slice(0, 12)}${gitFacts.gitDirty ? ' (dirty)' : ''}` : 'no-git';
    const rawCmdText = Array.isArray(spec.args) && spec.args.length ? `${spec.command} ${spec.args.join(' ')}` : spec.command;
    const cmdClipped = clipUtf8(rawCmdText, 1024);
    const cmdText = cmdClipped.truncated ? `${cmdClipped.text}…` : cmdClipped.text;
    const rawEvidence = [
      `cmd=${cmdText}`,
      `exit=${run.exitCode}${run.timedOut ? ' (timeout)' : ''}`,
      `duration=${run.durationMs}ms`,
      `git=${headTag}`,
      `sha256=${sha256.slice(0, 16)}`,
      tail ? `output:\n${tail}` : '',
    ].filter(Boolean).join(' | ');
    const evidenceClipped = clipUtf8(rawEvidence, LIMITS.textBytes);
    const checkClipped = clipUtf8(spec.check, LIMITS.textBytes);

    const fresh = entry.engine.query({ view: 'requirement', requirementId }).result.requirement;
    const committed = entry.engine.execute({
      action: '_record_host_verification',
      requirementId,
      expectedRevision: fresh.revision,
      requestId: `host-verify:${randomUUID()}`,
      data: {
        targetType,
        targetId,
        targetVersion,
        check: checkClipped.text,
        ...(spec.criterionId ? { criterionId: spec.criterionId } : {}),
        result: passed ? 'passed' : 'failed',
        evidence: evidenceClipped.text,
        hostProof: {
          command: clipUtf8(spec.command, LIMITS.textBytes).text,
          args: (spec.args ?? []).map(arg => clipUtf8(arg, LIMITS.textBytes).text),
          cwd,
          exitCode: run.exitCode,
          timedOut: run.timedOut,
          durationMs: run.durationMs,
          gitHead: gitFacts.gitHead ?? '',
          gitBranch: gitFacts.gitBranch ?? '',
          gitDirty: gitFacts.gitDirty,
          outputSha256: sha256,
          outputUri,
          truncated: run.truncated,
        },
      },
    }, { kind: 'runtime', sessionId: actorSessionId });
    verifications.push(committed.result.entity);
    results.push({ verificationId: committed.result.entity.id, check: checkClipped.text, passed, exitCode: run.exitCode, timedOut: run.timedOut, durationMs: run.durationMs, outputUri, sha256 });
  }
  return { verifications, allPassed: results.every(item => item.passed), results };
}
