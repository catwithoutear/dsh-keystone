import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fixture, scopeData } from './host-fixtures.js';

const exec = promisify(execFile);
const git = async (directory, ...args) => (await exec('git', ['-C', directory, ...args], {
  encoding: 'utf8', timeout: 10000, maxBuffer: 1024 * 1024,
  env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
})).stdout.trim();

async function initRepo(root) {
  await git(root, 'init', '-b', 'main');
  await git(root, 'config', 'user.name', 'Keystone Test');
  await git(root, 'config', 'user.email', 'keystone@example.invalid');
  await writeFile(path.join(root, 'index.js'), 'export const ready = false;\n');
  await git(root, 'add', 'index.js');
  await git(root, 'commit', '-m', 'init');
}

async function commitFile(directory, name, content) {
  await writeFile(path.join(directory, name), content);
  await git(directory, 'add', '--', name);
  await git(directory, 'commit', '-m', `update ${name}`);
}

function extractCriterionIds(promptText) {
  const match = promptText.match(/必须逐条检查的验收与质量条件（请保留精确 criterionId）：\n([\s\S]*?)\n\n专家提交摘要与输出：/);
  if (!match) return [];
  return JSON.parse(match[1]).map(item => item.criterionId);
}

test('autopilot provisions worktree, dispatches, runs host verify + isolated diff review, concludes stage, and stops at human checkpoint with packet', async t => {
  let implCalls = 0;
  let reviewCalls = 0;
  const f = await fixture(t, {
    onStart: async control => {
      const prompt = control.spec.request.prompt.map(p => p.text).join('\n');
      if (control.spec.label.startsWith('Keystone Review')) {
        reviewCalls++;
        const ids = extractCriterionIds(prompt);
        control.finish({
          stopReason: 'completed',
          output: [{
            type: 'text',
            text: JSON.stringify({
              decision: 'accepted',
              summary: 'Diff and host_run proof verified.',
              checks: ids.map(criterionId => ({
                criterionId,
                result: 'passed',
                evidence: 'Verified real diff and host_run exit=0',
                reason: 'Criterion satisfied',
              })),
            }),
          }],
        });
        return;
      }
      implCalls++;
      await commitFile(control.spec.request.cwd, `impl-${implCalls}.js`, `export const step${implCalls} = true;\n`);
      control.finish({ stopReason: 'completed', output: [{ type: 'text', text: `Implemented step ${implCalls}` }] });
    },
  });

  await initRepo(f.root);
  await f.create({
    policy: { mode: 'selected_stages', checkpoints: ['implementation'] },
    delivery: { kind: 'review_branch', target: 'main' },
  });
  const story = (await f.mutate('add_story', scopeData('核心功能', { scope: '实现核心逻辑', nonGoals: ['不改 UI'] }))).result.entity;
  let req = await f.read();
  const scope = req.stages.find(s => s.stageKey === 'scope');
  await f.mutate('start_stage', { stageId: scope.id });
  await f.mutate('conclude_stage', {
    stageId: scope.id,
    summary: 'Scope done',
    artifact: { kind: 'scope-brief', title: 'Scope Brief', uri: 'inline:scope', content: 'Scope' },
  });
  req = await f.read();
  const design = req.stages.find(s => s.stageKey === 'design');
  await f.mutate('skip_stage', { stageId: design.id, reason: 'Simple implementation' });

  req = await f.read();
  const impl = req.stages.find(s => s.storyId === story.id && s.stageKey === 'implementation');
  await f.mutate('provision_workspace', { storyId: story.id });
  await f.mutate('start_stage', { stageId: impl.id });
  await f.mutate('add_task', {
    ...scopeData('实现步骤一', {
      verifyCommands: [{ label: 'check-impl-1', command: process.execPath, args: ['-e', 'process.exit(0)'] }],
    }),
    stageId: impl.id, inputs: 'main', outputs: 'impl-1.js', assignee: 'worker-1', readOnly: false,
  });
  await f.mutate('add_task', {
    ...scopeData('实现步骤二', {
      verifyCommands: [{ label: 'check-impl-2', command: process.execPath, args: ['-e', 'process.exit(0)'] }],
    }),
    stageId: impl.id, inputs: 'impl-1.js', outputs: 'impl-2.js', assignee: 'worker-2', readOnly: false,
  });

  const res = await f.raw({
    type: 'run',
    action: 'autopilot',
    requirementId: f.requirementId,
    data: { storyId: story.id, mode: 'until_checkpoint' },
  }, 'agent');

  assert.equal(res.ok, true, JSON.stringify(res));
  assert.equal(res.result.conductor.stopReason, 'waiting_checkpoint');
  assert.equal(implCalls, 2);
  assert.equal(reviewCalls, 2);
  assert.ok(res.result.conductor.checkpointPacket);
  assert.equal(res.result.conductor.checkpointPacket.stageId, impl.id);
  assert.ok(res.result.conductor.checkpointPacket.checkpointId);
  assert.equal(res.result.conductor.checkpointPacket.hostVerifications.length, 2);
  assert.equal(res.result.conductor.checkpointPacket.diffs.length, 1);

  // USER_ONLY boundary: checkpoint remains waiting_confirmation until real user command decides.
  const latestReq = await f.read();
  assert.equal(latestReq.stages.find(s => s.id === impl.id).status, 'waiting_confirmation');
  const viewStatus = await f.raw({ type: 'query', view: 'conductor', requirementId: f.requirementId }, 'agent');
  assert.equal(viewStatus.ok, true);
  assert.equal(viewStatus.result.conductor.stopReason, 'waiting_checkpoint');
});

test('autopilot retries when host verification fails, passes retry feedback, and succeeds on fix', async t => {
  let attempts = 0;
  const prompts = [];
  const f = await fixture(t, {
    onStart: async control => {
      const prompt = control.spec.request.prompt.map(p => p.text).join('\n');
      if (control.spec.label.startsWith('Keystone Review')) {
        const ids = extractCriterionIds(prompt);
        control.finish({
          stopReason: 'completed',
          output: [{
            type: 'text',
            text: JSON.stringify({
              decision: 'accepted',
              summary: 'Fixed and host verified.',
              checks: ids.map(criterionId => ({ criterionId, result: 'passed', evidence: 'ok', reason: 'ok' })),
            }),
          }],
        });
        return;
      }
      attempts++;
      prompts.push(prompt);
      if (attempts === 1) {
        await commitFile(control.spec.request.cwd, 'flag.txt', 'bad');
      } else {
        await commitFile(control.spec.request.cwd, 'flag.txt', 'good');
      }
      control.finish({ stopReason: 'completed', output: [{ type: 'text', text: `attempt ${attempts}` }] });
    },
  });

  await initRepo(f.root);
  await f.create({
    policy: { mode: 'autonomous', checkpoints: [] },
    delivery: { kind: 'review_branch', target: 'main' },
  });
  const story = (await f.mutate('add_story', scopeData('自动修复测试'))).result.entity;
  let req = await f.read();
  const scope = req.stages.find(s => s.stageKey === 'scope');
  await f.mutate('start_stage', { stageId: scope.id });
  await f.mutate('conclude_stage', {
    stageId: scope.id, summary: 'ok',
    artifact: { kind: 'scope-brief', title: 'Scope', uri: 'inline:scope', content: 'ok' },
  });
  req = await f.read();
  await f.mutate('skip_stage', { stageId: req.stages.find(s => s.stageKey === 'design').id, reason: 'N/A' });

  req = await f.read();
  const impl = req.stages.find(s => s.storyId === story.id && s.stageKey === 'implementation');
  await f.mutate('provision_workspace', { storyId: story.id });
  await f.mutate('start_stage', { stageId: impl.id });
  await f.mutate('add_task', {
    ...scopeData('需要修复的任务', {
      verifyCommands: [{
        label: 'check-flag',
        command: process.execPath,
        args: ['-e', 'const fs = require("node:fs"); process.exit(fs.readFileSync("flag.txt","utf8") === "good" ? 0 : 1)'],
      }],
    }),
    stageId: impl.id, inputs: 'none', outputs: 'flag.txt', assignee: 'worker', readOnly: false,
  });

  const res = await f.raw({
    type: 'run',
    action: 'autopilot',
    requirementId: f.requirementId,
    data: { storyId: story.id, maxRetries: 2 },
  }, 'agent');

  assert.equal(res.ok, true, JSON.stringify(res));
  assert.equal(attempts, 2);
  assert.match(prompts[1], /宿主实跑门禁失败|changes_requested/);
  const after = await f.read();
  assert.equal(after.stages.find(s => s.id === impl.id).status, 'completed');
});

test('autopilot stops cleanly on retry exhaustion, unparseable review, unknown attempts, and stop request', async t => {
  // 1. Retry exhaustion on failing host check
  {
    const f = await fixture(t, {
      onStart: async control => {
        control.finish({ stopReason: 'completed', output: [{ type: 'text', text: 'still broken' }] });
      },
    });
    const { stories, task } = await f.readyTask();
    await f.mutate('update_task', {
      taskId: task.id,
      reason: 'Add failing host check',
      verifyCommands: [{ label: 'always-fail', command: process.execPath, args: ['-e', 'process.exit(4)'] }],
    });
    const res = await f.raw({
      type: 'run', action: 'autopilot', requirementId: f.requirementId,
      data: { storyId: stories[0].id, maxRetries: 1 },
    }, 'agent');
    assert.equal(res.ok, true);
    assert.equal(res.result.conductor.stopReason, 'verification_failed');
  }

  // 2. Unparseable diff reviewer never fabricates acceptance
  {
    const f = await fixture(t, {
      onStart: async control => {
        if (control.spec.label.startsWith('Keystone Review')) {
          control.finish({ stopReason: 'completed', output: [{ type: 'text', text: 'not valid json' }] });
          return;
        }
        control.finish({ stopReason: 'completed', output: [{ type: 'text', text: 'done' }] });
      },
    });
    const { stories } = await f.readyTask();
    const res = await f.raw({
      type: 'run', action: 'autopilot', requirementId: f.requirementId,
      data: { storyId: stories[0].id },
    }, 'agent');
    assert.equal(res.ok, true);
    assert.equal(res.result.conductor.stopReason, 'needs_review');
    assert.equal((await f.read()).tasks[0].status, 'submitted');
  }

  // 3. Unknown execution stops immediately with needs_reconcile
  {
    const f = await fixture(t);
    const { stories, task } = await f.readyTask();
    const disp = await f.run('dispatch', { taskId: task.id });
    assert.equal(disp.ok, true);
    const req = await f.read();
    await f.raw({
      type: 'run', action: 'cancel', requirementId: f.requirementId,
      expectedRevision: req.revision, requestId: 'cancel-to-hold',
      data: { attemptId: disp.result.entity.id },
    }, 'agent');
    const res = await f.raw({
      type: 'run', action: 'autopilot', requirementId: f.requirementId,
      data: { storyId: stories[0].id },
    }, 'agent');
    assert.equal(res.ok, true);
    assert.equal(res.result.conductor.stopReason, 'needs_reconcile');
  }

  // 4. autopilot_stop cancels an in-flight conductor cleanly
  {
    let activeControl = null;
    const f = await fixture(t, {
      onStart: async control => { activeControl = control; },
    });
    const { stories } = await f.readyTask();
    const runningPromise = f.raw({
      type: 'run', action: 'autopilot', requirementId: f.requirementId,
      data: { storyId: stories[0].id },
    }, 'agent');
    while (!activeControl) await new Promise(r => setTimeout(r, 10));
    const stopped = await f.raw({
      type: 'run', action: 'autopilot_stop', requirementId: f.requirementId, data: {},
    }, 'agent');
    assert.equal(stopped.ok, true);
    const outcome = await runningPromise;
    assert.equal(outcome.ok, true);
    assert.equal(outcome.result.conductor.stopReason, 'cancelled');
    activeControl.finish({ stopReason: 'aborted', output: [] });
  }
});
