import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fixture, scopeData } from './host-fixtures.js';
import { bindWorkspace, inspectWorkspace, validateWorkspace, queueIntegration, verifyIntegration, assertDeliveryBaseline, captureWorkspaceDiff, captureWorkspaceFileDiff } from '../src/git.js';

const exec = promisify(execFile);
const git = async (directory, ...args) => (await exec('git', ['-C', directory, ...args], {
  encoding: 'utf8', timeout: 10000, maxBuffer: 1024 * 1024,
  env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
})).stdout.trim();

async function repository(f) {
  await git(f.root, 'init', '-b', 'main');
  await git(f.root, 'config', 'user.name', 'Keystone test');
  await git(f.root, 'config', 'user.email', 'keystone@example.invalid');
  await writeFile(path.join(f.root, 'result.txt'), 'baseline\n');
  await git(f.root, 'add', 'result.txt');
  await git(f.root, 'commit', '-m', 'test baseline');
  const worktree = path.join(f.root, 'story-worktree');
  await git(f.root, 'worktree', 'add', '-b', 'story-result', worktree);
  return worktree;
}

async function commit(directory, name, content) {
  await writeFile(path.join(directory, name), content);
  await git(directory, 'add', '--', name);
  await git(directory, 'commit', '-m', `test ${name}`);
}

test('native dispatch actually receives the bound Git worktree and child tools still use the original database', async t => {
  const f = await fixture(t);
  const worktree = await repository(f);
  const { task, stories } = await f.readyTask();
  const bound = await f.mutate('bind_workspace', { storyId: stories[0].id, path: worktree, expectedBranch: 'story-result' });
  assert.equal(bound.result.entity.path, worktree);
  assert.equal(bound.result.entity.branch, 'story-result');
  const dispatched = await f.run('dispatch', { taskId: task.id });
  assert.equal(dispatched.ok, true, JSON.stringify(dispatched));
  assert.equal(f.controls[0].spec.request.cwd, worktree);
  assert.equal(dispatched.result.entity.baseline.commonDir, path.join(f.root, '.git'));
  assert.equal(f.ctx.workingDirectory.get(f.leader.session), f.root);
  const child = f.controls[0].child;
  const context = await f.raw({ type: 'query', view: 'context', requirementId: f.requirementId, taskId: task.id }, 'agent', child);
  assert.equal(context.ok, true, JSON.stringify(context));
  assert.equal(context.projectRoot, f.root);
  assert.equal(context.result.context.workspace.path, worktree);
  await assert.rejects(stat(path.join(worktree, '.keystone')), error => error.code === 'ENOENT');
});

test('Host Git facts do not change the identity of a retried binding intent', async t => {
  const f = await fixture(t);
  const worktree = await repository(f);
  const { stories } = await f.readyTask();
  const requirement = await f.read();
  const payload = { type: 'mutate', action: 'bind_workspace', requestId: randomUUID(), requirementId: requirement.id,
    expectedRevision: requirement.revision, data: { storyId: stories[0].id, path: worktree, expectedBranch: 'story-result' } };
  const first = await f.raw(payload, 'user');
  assert.equal(first.ok, true, JSON.stringify(first));
  const second = await f.raw({ ...payload, expectedRevision: first.revision }, 'user');
  assert.equal(second.ok, true, JSON.stringify(second));
  assert.equal(first.result.entity.id, second.result.entity.id);
  assert.equal(second.revision, first.revision);
  assert.equal((await f.read()).workspaces.length, 1);
});

test('dispatch refuses a changed actual worktree baseline before starting any child', async t => {
  const f = await fixture(t);
  const worktree = await repository(f);
  const { stories, task } = await f.readyTask();
  await f.mutate('bind_workspace', { storyId: stories[0].id, path: worktree });
  await commit(worktree, 'result.txt', 'new unchecked code\n');
  const refused = await f.run('dispatch', { taskId: task.id });
  assert.equal(refused.ok, false);
  assert.equal(refused.error.code, 'WORKSPACE_MISMATCH');
  assert.equal(f.controls.length, 0);
  assert.equal((await f.read()).attempts.length, 0);
});

test('real Git ancestry and frozen target versions distinguish local success, integration, and later drift', async t => {
  const f = await fixture(t);
  const worktree = await repository(f);
  await commit(worktree, 'result.txt', 'reviewed story result\n');
  const source = await bindWorkspace(f.root, worktree, 'story-result');
  const queued = { id: 'integration-fixture', storyId: 'story-fixture', status: 'queued',
    ...await queueIntegration(f.root, source, source.head, 'main') };
  await assert.rejects(verifyIntegration(f.root, queued), error => error.code === 'NOT_INTEGRATED');
  await git(f.root, 'merge', '--ff-only', 'story-result');
  await assert.rejects(verifyIntegration(f.root, queued), error => error.code === 'BASELINE_CHANGED');
  const requeued = { ...queued, ...await queueIntegration(f.root, source, source.head, 'main'), status: 'integrated' };
  const verified = await verifyIntegration(f.root, requeued);
  assert.equal(verified.targetCommit, source.head);
  assert.equal(verified.targetTree, requeued.targetTree);
  const requirement = { delivery: { kind: 'integrated_branch', target: 'main' },
    stories: [{ id: 'story-fixture', required: true, workspaceId: 'workspace-fixture' }],
    workspaces: [{ ...source, id: 'workspace-fixture' }], integrations: [requeued] };
  await assertDeliveryBaseline(f.root, requirement);
  await commit(f.root, 'combination.txt', 'target changed after verification\n');
  await assert.rejects(assertDeliveryBaseline(f.root, requirement), error => error.code === 'BASELINE_CHANGED');
  assert.equal((await inspectWorkspace(worktree)).head, source.head);
});

test('invalid refs, a different repository, and a mismatched expected branch cannot become verified facts', async t => {
  const f = await fixture(t);
  const worktree = await repository(f);
  const source = await inspectWorkspace(worktree);
  await assert.rejects(bindWorkspace(f.root, worktree, 'not-the-actual-branch'), error => error.code === 'WORKSPACE_MISMATCH');
  await assert.rejects(queueIntegration(f.root, source, '--help', 'main'), error => error.code === 'INVALID_INPUT');
  await assert.rejects(queueIntegration(f.root, source, source.head, '--help'), error => error.code === 'INVALID_INPUT');
  await commit(worktree, 'changed.txt', 'actual new baseline\n');
  await assert.rejects(validateWorkspace(f.root, source), error => error.code === 'WORKSPACE_MISMATCH');
});

test('R2: delivered branch receipt replays after later Git drift, while a new intent still revalidates facts', async t => {
  const f = await fixture(t), worktree = await repository(f);
  await f.create({ delivery: { kind: 'review_branch', target: 'story-result' } });
  const story = (await f.mutate('add_story', scopeData('可审查成果'))).result.entity;
  await f.mutate('bind_workspace', { storyId: story.id, path: worktree });
  const stage = async (key, storyId = null) => (await f.read()).stages.find(s => s.stageKey === key && s.storyId === storyId);
  const finish = async (key, storyId = null, verificationIds = []) => {
    const s = await stage(key, storyId); await f.mutate('start_stage', { stageId: s.id });
    return f.report(s.id, { verificationIds });
  };
  await finish('scope');
  await f.mutate('skip_stage', { stageId: (await stage('design')).id, reason: 'Existing baseline suffices' });
  await finish('implementation', story.id);
  const storyCheck = (await f.mutate('record_verification', { targetType: 'story', targetId: story.id,
    targetVersion: story.version, check: story.acceptance[0], result: 'passed', basis: 'tool_run', evidence: 'Inspected current branch output' })).result.entity;
  await finish('validation', story.id, [storyCheck.id]);
  await f.mutate('complete_story', { storyId: story.id, summary: 'Current branch reviewed' });
  const r = await f.read();
  const overall = (await f.mutate('record_verification', { targetType: 'requirement', targetId: r.id,
    targetVersion: r.version, check: r.acceptance[0], result: 'passed', basis: 'tool_run', evidence: 'Overall result verified' })).result.entity;
  await finish('delivery', null, [overall.id]);
  const before = await f.read(), delivery = await stage('delivery');
  const artifact = before.artifacts.findLast(a => a.stageId === delivery.id);
  const payload = { type: 'mutate', action: 'deliver_requirement', requirementId: before.id, requestId: randomUUID(),
    expectedRevision: before.revision, data: { summary: 'Reviewable branch delivered', artifactIds: [artifact.id], verificationIds: [overall.id] } };
  const first = await f.raw(payload);
  assert.equal(first.ok, true, JSON.stringify(first));
  await commit(worktree, 'later.txt', 'Independent later work\n');
  const replay = await f.raw(payload);
  assert.equal(replay.ok, true, JSON.stringify(replay));
  assert.deepEqual(replay.result, first.result);
  assert.equal((await f.read()).revision, first.revision);
  const newIntent = await f.raw({ ...payload, requestId: randomUUID(), expectedRevision: first.revision });
  assert.equal(newIntent.ok, false);
  assert.equal(newIntent.error.code, 'WORKSPACE_MISMATCH');
});

test('captureWorkspaceDiff includes fileStats and captureWorkspaceFileDiff enforces changedFiles allowlist', async t => {
  const f = await fixture(t);
  const worktree = await repository(f);
  const baseHead = await git(worktree, 'rev-parse', 'HEAD');
  await commit(worktree, 'result.txt', 'line 1\nline 2\nline 3\n');
  await writeFile(path.join(worktree, 'untracked.txt'), 'brand new file\n');

  const full = await captureWorkspaceDiff(worktree, baseHead);
  assert.ok(Array.isArray(full.fileStats));
  assert.deepEqual(full.fileStats, [{ path: 'result.txt', additions: 3, deletions: 1, binary: false }]);

  const single = await captureWorkspaceFileDiff(worktree, baseHead, 'result.txt');
  assert.equal(single.path, 'result.txt');
  assert.equal(single.untracked, false);
  assert.match(single.diff, /\+line 2/);

  const bounded = await captureWorkspaceFileDiff(worktree, baseHead, 'result.txt', { maxBytes: 40 });
  assert.equal(bounded.diffTruncated, true);
  assert.ok(Buffer.byteLength(bounded.diff) <= 40);

  const untracked = await captureWorkspaceFileDiff(worktree, baseHead, 'untracked.txt');
  assert.equal(untracked.untracked, true);
  assert.equal(untracked.diff, '');

  for (const bad of ['../secret.txt', '.git/config', '--help', 'nonexistent.txt']) {
    await assert.rejects(captureWorkspaceFileDiff(worktree, baseHead, bad), error => error.code === 'NOT_FOUND');
  }
  await assert.rejects(captureWorkspaceFileDiff(worktree, baseHead, 'bad\0path'), error => error.code === 'INVALID_INPUT');
});

test('captureWorkspaceDiff and captureWorkspaceFileDiff handle non-ASCII UTF-8 and renamed filenames', async t => {
  const f = await fixture(t);
  const worktree = await repository(f);
  await commit(worktree, 'old name.js', 'export const v = 1;\n');
  const baseHead = await git(worktree, 'rev-parse', 'HEAD');
  await git(worktree, 'mv', 'old name.js', '中文 new.js');
  await writeFile(path.join(worktree, '中文 new.js'), 'export const v = 2;\n');
  await writeFile(path.join(worktree, 'docs 说明.md'), '# hello\n');

  const full = await captureWorkspaceDiff(worktree, baseHead);
  assert.equal(full.changedFiles.includes('中文 new.js'), true);
  assert.equal(full.changedFiles.includes('docs 说明.md'), true);
  assert.ok(full.fileStats.some(s => s.path === '中文 new.js'));

  const singleUtf8 = await captureWorkspaceFileDiff(worktree, baseHead, '中文 new.js');
  assert.equal(singleUtf8.path, '中文 new.js');
  assert.equal(singleUtf8.untracked, false);
  assert.match(singleUtf8.diff, /export const v = 2/);

  const singleUntracked = await captureWorkspaceFileDiff(worktree, baseHead, 'docs 说明.md');
  assert.equal(singleUntracked.untracked, true);
});

test('captureWorkspaceFileDiff treats glob metacharacters in filenames as literal pathspecs', async t => {
  const f = await fixture(t);
  const worktree = await repository(f);
  await commit(worktree, 'a*.js', 'export const glob = 1;\n');
  await commit(worktree, 'aaa.js', 'export const exact = 1;\n');
  const baseHead = await git(worktree, 'rev-parse', 'HEAD');
  await writeFile(path.join(worktree, 'a*.js'), 'export const glob = 2;\n');
  await writeFile(path.join(worktree, 'aaa.js'), 'export const exact = 2;\n');

  const single = await captureWorkspaceFileDiff(worktree, baseHead, 'a*.js');
  assert.equal(single.path, 'a*.js');
  assert.match(single.diff, /diff --git a\/a\*\.js b\/a\*\.js/);
  assert.match(single.diff, /\+export const glob = 2;/);
  assert.doesNotMatch(single.diff, /aaa\.js/);
  assert.doesNotMatch(single.diff, /exact = 2/);
});

test('captureWorkspaceFileDiff resolves repo-relative paths when workspace is a repository subdirectory', async t => {
  const f = await fixture(t);
  const worktree = await repository(f);
  const appDir = path.join(worktree, 'app');
  await mkdir(appDir, { recursive: true });
  await commit(worktree, 'app/file.js', 'export const sub = 1;\n');
  const baseHead = await git(worktree, 'rev-parse', 'HEAD');
  await writeFile(path.join(appDir, 'file.js'), 'export const sub = 2;\n');

  const full = await captureWorkspaceDiff(appDir, baseHead);
  assert.equal(full.changedFiles.includes('app/file.js'), true);

  const single = await captureWorkspaceFileDiff(appDir, baseHead, 'app/file.js');
  assert.equal(single.path, 'app/file.js');
  assert.equal(single.untracked, false);
  assert.match(single.diff, /diff --git a\/app\/file\.js b\/app\/file\.js/);
  assert.match(single.diff, /\+export const sub = 2;/);
});
