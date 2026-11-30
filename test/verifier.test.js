import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fixture, scopeData } from './host-fixtures.js';
import { captureWorkspaceDiff, provisionWorkspace } from '../src/git.js';

const exec = promisify(execFile);
const git = async (directory, ...args) => (await exec('git', ['-C', directory, ...args], {
  encoding: 'utf8', timeout: 10000, maxBuffer: 1024 * 1024,
  env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
})).stdout.trim();

async function initRepo(root) {
  await git(root, 'init', '-b', 'main');
  await git(root, 'config', 'user.name', 'Keystone Test');
  await git(root, 'config', 'user.email', 'keystone@example.invalid');
  await writeFile(path.join(root, 'app.js'), 'export const value = 1;\n');
  await git(root, 'add', 'app.js');
  await git(root, 'commit', '-m', 'init');
}

async function commitFile(directory, name, content) {
  await writeFile(path.join(directory, name), content);
  await git(directory, 'add', '--', name);
  await git(directory, 'commit', '-m', `update ${name}`);
}

test('provision_workspace creates a real worktree and is idempotent on re-run', async t => {
  const f = await fixture(t);
  await initRepo(f.root);
  const { stories } = await f.readyTask();

  const first = await f.mutate('provision_workspace', { storyId: stories[0].id });
  const ws = first.result.entity;
  assert.ok(ws.path.includes('.worktree/keystone/'));
  assert.ok(ws.branch.startsWith('keystone/'));
  assert.ok((await stat(ws.path)).isDirectory());

  const second = await f.mutate('provision_workspace', { storyId: stories[0].id });
  assert.equal(second.result.entity.path, ws.path);
  assert.equal(second.result.entity.branch, ws.branch);
  assert.equal(second.result.entity.head, ws.head);

  const outside = await f.raw({
    type: 'mutate', action: 'provision_workspace', requirementId: f.requirementId,
    expectedRevision: (await f.read()).revision, requestId: 'outside-repo-path',
    data: { storyId: stories[0].id, path: '/tmp/outside-keystone-worktree' },
  }, 'agent');
  assert.equal(outside.ok, false);
  assert.equal(outside.error.code, 'INVALID_INPUT');
});

test('captureWorkspaceDiff reports commits ahead, dirty files, stat, and UTF-8 safe diff', async t => {
  const f = await fixture(t);
  await initRepo(f.root);
  const baseHead = await git(f.root, 'rev-parse', 'HEAD');
  const ws = await provisionWorkspace(f.root, { storyId: 'story-diff-check' });
  await writeFile(path.join(ws.path, 'app.js'), 'export const value = 2;\n');

  const modifiedOnly = await captureWorkspaceDiff(ws.path, baseHead, { maxBytes: 4096 });
  assert.equal(modifiedOnly.dirty, true);
  assert.ok(modifiedOnly.changedFiles.includes('app.js'), `expected full filename app.js, got ${JSON.stringify(modifiedOnly.changedFiles)}`);

  await commitFile(ws.path, 'feature.txt', '你好世界\n'.repeat(20));
  await writeFile(path.join(ws.path, 'scratch.txt'), 'uncommitted\n');

  const diff = await captureWorkspaceDiff(ws.path, baseHead, { maxBytes: 120 });
  assert.equal(diff.branch, ws.branch);
  assert.equal(diff.commitsAhead, 1);
  assert.equal(diff.dirty, true);
  assert.ok(diff.changedFiles.includes('feature.txt'));
  assert.ok(diff.changedFiles.includes('scratch.txt'));
  assert.equal(diff.diffTruncated, true);
  assert.ok(Buffer.byteLength(diff.diff) <= 120);
  assert.ok(!diff.diff.includes('\uFFFD'));
});

test('host verification runs real commands, anchors gitHead and SHA-256, and prevents agent spoofing', async t => {
  const f = await fixture(t);
  await initRepo(f.root);
  const { stories, task } = await f.readyTask();
  await f.mutate('provision_workspace', { storyId: stories[0].id });

  const spoofed = await f.raw({
    type: 'mutate',
    action: 'record_verification',
    requirementId: f.requirementId,
    expectedRevision: (await f.read()).revision,
    requestId: 'spoof-host-run',
    data: {
      targetType: 'task',
      targetId: task.id,
      targetVersion: task.version,
      check: task.acceptance[0],
      result: 'passed',
      basis: 'host_run',
      evidence: 'forged by agent',
    },
  }, 'agent');
  assert.equal(spoofed.ok, false);
  assert.equal(spoofed.error.code, 'FORBIDDEN');

  const passRes = await f.raw({
    type: 'run',
    action: 'verify',
    requirementId: f.requirementId,
    data: {
      targetType: 'task',
      targetId: task.id,
      check: task.acceptance[0],
      command: process.execPath,
      args: ['-e', 'console.log("real-host-ok")'],
    },
  }, 'agent');
  assert.equal(passRes.ok, true, JSON.stringify(passRes));
  assert.equal(passRes.result.allPassed, true);
  const vPass = passRes.result.verifications[0];
  assert.equal(vPass.basis, 'host_run');
  assert.equal(vPass.result, 'passed');
  assert.equal(vPass.hostProof.exitCode, 0);
  assert.equal(vPass.hostProof.timedOut, false);
  assert.equal(vPass.hostProof.gitHead, (await f.read()).workspaces[0].head);

  const savedRaw = await readFile(fileURLToPath(vPass.hostProof.outputUri), 'utf8');
  assert.equal(createHash('sha256').update(savedRaw).digest('hex'), vPass.hostProof.outputSha256);
  assert.match(savedRaw, /real-host-ok/);

  const failRes = await f.raw({
    type: 'run',
    action: 'verify',
    requirementId: f.requirementId,
    data: {
      targetType: 'task',
      targetId: task.id,
      check: 'failing command check',
      command: process.execPath,
      args: ['-e', 'console.error("boom"); process.exit(3)'],
    },
  }, 'agent');
  assert.equal(failRes.ok, true);
  assert.equal(failRes.result.allPassed, false);
  assert.equal(failRes.result.verifications[0].result, 'failed');
  assert.equal(failRes.result.verifications[0].hostProof.exitCode, 3);
});

test('host verification timeout kills child and records timedOut=true, result=failed', async t => {
  const f = await fixture(t);
  await initRepo(f.root);
  const { task } = await f.readyTask();

  const res = await f.raw({
    type: 'run',
    action: 'verify',
    requirementId: f.requirementId,
    data: {
      targetType: 'task',
      targetId: task.id,
      check: 'timeout check',
      command: process.execPath,
      args: ['-e', 'setInterval(() => {}, 1000)'],
      timeoutMs: 1000,
    },
  }, 'agent');
  assert.equal(res.ok, true, JSON.stringify(res));
  assert.equal(res.result.allPassed, false);
  const v = res.result.verifications[0];
  assert.equal(v.result, 'failed');
  assert.equal(v.hostProof.timedOut, true);
});

test('report_stage auto-collects current artifacts/verifications and conclude_stage is atomic', async t => {
  const f = await fixture(t);
  await f.create({
    policy: { mode: 'selected_stages', checkpoints: ['design'] },
    delivery: { kind: 'documents', target: 'docs' },
  });
  let req = await f.read();
  const scope = req.stages.find(s => s.stageKey === 'scope');
  await f.mutate('start_stage', { stageId: scope.id });

  const revBeforeFail = (await f.read()).revision;
  const failedConclude = await f.raw({
    type: 'mutate',
    action: 'conclude_stage',
    requirementId: f.requirementId,
    expectedRevision: revBeforeFail,
    requestId: 'conclude-missing-artifact',
    data: { stageId: scope.id, summary: 'No artifact yet' },
  }, 'agent');
  assert.equal(failedConclude.ok, false);
  assert.equal(failedConclude.error.code, 'MISSING_ARTIFACT');
  assert.equal((await f.read()).revision, revBeforeFail);

  const okConclude = await f.mutate('conclude_stage', {
    stageId: scope.id,
    summary: 'Scope concluded atomically',
    artifact: { kind: 'scope-brief', title: 'Scope Brief', uri: 'inline:scope-brief', content: 'Scope content' },
  });
  assert.equal(okConclude.result.entity.status, 'completed');
  req = await f.read();
  assert.equal(req.stages.find(s => s.id === scope.id).status, 'completed');
});

test('attempt settlement captures gitSnapshot and fast-forwards workspace HEAD without invalidating Story', async t => {
  let count = 0;
  const f = await fixture(t, {
    onStart: async control => {
      const name = count === 0 ? 'work.js' : `work-${count}.js`;
      count++;
      await commitFile(control.spec.request.cwd, name, `export const ok = ${count};\n`);
      control.finish({ stopReason: 'completed', output: [{ type: 'text', text: `committed ${name}` }] });
    },
  });
  await initRepo(f.root);
  const { stories, stage, task } = await f.readyTask({ readOnly: false });
  const ws = (await f.mutate('provision_workspace', { storyId: stories[0].id })).result.entity;
  const oldHead = ws.head;

  const dispatched = await f.run('dispatch', { taskId: task.id });
  assert.equal(dispatched.ok, true, JSON.stringify(dispatched));
  await f.run('wait', { afterRevision: dispatched.revision, timeoutMs: 5000 });

  const req = await f.read();
  const settled = req.attempts.find(a => a.id === dispatched.result.entity.id);
  assert.equal(settled.status, 'completed');
  assert.ok(settled.gitSnapshot);
  assert.equal(settled.gitSnapshot.baseHead, oldHead);
  assert.notEqual(settled.gitSnapshot.currentHead, oldHead);
  assert.ok(settled.gitSnapshot.changedFiles.includes('work.js'));

  const updatedWs = req.workspaces.find(w => w.id === ws.id);
  assert.equal(updatedWs.head, settled.gitSnapshot.currentHead);
  assert.equal(req.stories[0].needsReassessment, false);

  // A second task in the same Story can immediately dispatch against the fast-forwarded HEAD.
  const task2 = (await f.mutate('add_task', {
    ...scopeData('第二个任务', { scope: '继续在同一 worktree 实现' }),
    stageId: stage.id, inputs: '基于 work.js', outputs: '更多功能', assignee: '专家', readOnly: false,
  })).result.entity;
  const dispatched2 = await f.run('dispatch', { taskId: task2.id });
  assert.equal(dispatched2.ok, true, JSON.stringify(dispatched2));
});
