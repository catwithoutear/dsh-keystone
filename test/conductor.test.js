import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile, writeFile } from 'node:fs/promises';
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
  assert.equal(res.result.conductor.checkpointPacket.diffs[0].commitsAhead, 2);
  assert.ok(res.result.conductor.checkpointPacket.diffs[0].changedFiles.includes('impl-1.js'));
  assert.ok(res.result.conductor.checkpointPacket.diffs[0].changedFiles.includes('impl-2.js'));
  assert.match(res.result.conductor.checkpointPacket.diffs[0].diff, /impl-2\.js/);

  const diffQuery = await f.raw({ type: 'query', view: 'diff', requirementId: f.requirementId, storyId: story.id }, 'agent');
  assert.equal(diffQuery.ok, true);
  assert.equal(diffQuery.result.diffs[0].commitsAhead, 2);
  assert.ok(diffQuery.result.diffs[0].changedFiles.includes('impl-1.js'));
  assert.match(diffQuery.result.diffs[0].diff, /impl-1\.js/);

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

test('autopilot respects Story dependencies without premature worktree provisioning or DEPENDENCY_UNMET crash', async t => {
  const executedStories = [];
  const f = await fixture(t, {
    onStart: async control => {
      const prompt = control.spec.request.prompt.map(p => p.text).join('\n');
      if (control.spec.label.startsWith('Keystone Review')) {
        const ids = extractCriterionIds(prompt);
        control.finish({
          stopReason: 'completed',
          output: [{
            type: 'text',
            text: [
              'Review code note:',
              '```js',
              'const checked = true;',
              '```',
              'Final verdict:',
              '```json',
              JSON.stringify({
                decision: 'accepted',
                summary: 'Verified via multiple fenced blocks.',
                checks: ids.map(criterionId => ({ criterionId, result: 'passed', evidence: 'ok', reason: 'ok' })),
              }),
              '```',
            ].join('\n'),
          }],
        });
        return;
      }
      const match = prompt.match(/当前任务所属边界[\s\S]*?"title":\s*"([^"]+)"/);
      executedStories.push(match?.[1] || control.spec.label);
      await commitFile(control.spec.request.cwd, `story-${executedStories.length}.js`, `export const n = ${executedStories.length};\n`);
      control.finish({ stopReason: 'completed', output: [{ type: 'text', text: 'done' }] });
    },
  });

  await initRepo(f.root);
  await f.create({
    policy: { mode: 'autonomous', checkpoints: [] },
    delivery: { kind: 'review_branch', target: 'main' },
    template: {
      id: 'story-dep-flow',
      version: 1,
      title: 'Story Dependency Flow',
      stages: [
        { stageKey: 'scope', scope: 'requirement', title: 'Scope', optional: false, requiresStoriesCompleted: false, dependsOn: [], requiredArtifacts: ['scope-brief'], checks: [] },
        { stageKey: 'implementation', scope: 'story', title: 'Implementation', optional: false, requiresStoriesCompleted: false, dependsOn: ['scope'], requiredArtifacts: [], checks: [] },
        { stageKey: 'delivery', scope: 'requirement', title: 'Delivery', optional: false, requiresStoriesCompleted: true, dependsOn: ['implementation'], requiredArtifacts: ['delivery-record'], checks: ['Delivered'] },
      ],
    },
  });
  const storyA = (await f.mutate('add_story', scopeData('基础 Story A'))).result.entity;
  const storyB = (await f.mutate('add_story', scopeData('依赖 Story B'))).result.entity;
  await f.mutate('add_dependency', { kind: 'story', fromId: storyB.id, toId: storyA.id });
  for (const st of [storyA, storyB]) {
    const curReq = await f.read();
    const curStory = curReq.stories.find(s => s.id === st.id);
    const crits = curReq.criteria.filter(c => c.ownerType === 'story' && c.ownerId === st.id && c.status === 'active');
    for (const crit of crits) {
      await f.mutate('record_verification', {
        targetType: 'story', targetId: st.id, targetVersion: curStory.version,
        criterionId: crit.id, check: crit.text, result: 'passed', basis: 'tool_run', evidence: 'story check ok',
      });
    }
  }

  let req = await f.read();
  const scope = req.stages.find(s => s.stageKey === 'scope');
  await f.mutate('start_stage', { stageId: scope.id });
  await f.mutate('conclude_stage', {
    stageId: scope.id, summary: 'scope ok',
    artifact: { kind: 'scope-brief', title: 'Scope', uri: 'inline:scope', content: 'ok' },
  });

  req = await f.read();
  const implA = req.stages.find(s => s.storyId === storyA.id && s.stageKey === 'implementation');
  const implB = req.stages.find(s => s.storyId === storyB.id && s.stageKey === 'implementation');
  await f.mutate('add_task', {
    ...scopeData('A 任务'), stageId: implA.id, inputs: 'main', outputs: 'story-1.js', assignee: 'worker-a', readOnly: false,
  });
  await f.mutate('add_task', {
    ...scopeData('B 任务'), stageId: implB.id, inputs: 'A', outputs: 'story-2.js', assignee: 'worker-b', readOnly: false,
  });

  const res = await f.raw({
    type: 'run', action: 'autopilot', requirementId: f.requirementId,
    data: { mode: 'until_checkpoint', maxSteps: 25 },
  }, 'agent');
  assert.equal(res.ok, true, JSON.stringify(res));
  assert.equal(res.result.conductor.stopReason, 'idle');
  const finalReq = await f.read();
  assert.equal(finalReq.stories.find(s => s.id === storyA.id).status, 'completed');
  assert.equal(finalReq.stories.find(s => s.id === storyB.id).status, 'completed');
  // Verify Story A provisioned/started/completed strictly before Story B provisioned/started
  const traceKinds = res.result.conductor.trace.map(t => `${t.kind}:${t.detail}`);
  const idxCompleteA = traceKinds.findIndex(s => s.startsWith('story_completed:') && s.includes('基础 Story A'));
  const idxProvB = traceKinds.findIndex(s => s.startsWith('workspace_provisioned:') && s.includes('依赖 Story B'));
  assert.ok(idxCompleteA >= 0 && idxProvB > idxCompleteA, JSON.stringify(traceKinds));
});

test('validation + story.verifyCommands executes host check once and stops at needs_review on template check', async t => {
  let hostRunCount = 0;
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
              decision: 'accepted', summary: 'ok',
              checks: ids.map(criterionId => ({ criterionId, result: 'passed', evidence: 'ok', reason: 'ok' })),
            }),
          }],
        });
        return;
      }
      control.finish({ stopReason: 'completed', output: [{ type: 'text', text: 'done' }] });
    },
  });
  await f.create({
    policy: { mode: 'autonomous', checkpoints: [] },
    delivery: { kind: 'documents', target: 'docs' },
  });
  const countFile = path.join(f.root, 'host-count.txt');
  const story = (await f.mutate('add_story', scopeData('验证 Story', {
    verifyCommands: [{
      label: 'count-once',
      command: process.execPath,
      args: ['-e', `const fs=require('node:fs'); const p=${JSON.stringify(countFile)}; const n=fs.existsSync(p)?Number(fs.readFileSync(p,'utf8'))+1:1; fs.writeFileSync(p,String(n));`],
    }],
  }))).result.entity;
  let req = await f.read();
  const scope = req.stages.find(s => s.stageKey === 'scope');
  await f.mutate('start_stage', { stageId: scope.id });
  await f.mutate('conclude_stage', {
    stageId: scope.id, summary: 'scope ok',
    artifact: { kind: 'scope-brief', title: 'Scope', uri: 'inline:scope', content: 'ok' },
  });
  req = await f.read();
  await f.mutate('skip_stage', { stageId: req.stages.find(s => s.stageKey === 'design').id, reason: 'skip' });
  req = await f.read();
  const impl = req.stages.find(s => s.storyId === story.id && s.stageKey === 'implementation');
  await f.mutate('start_stage', { stageId: impl.id });
  await f.mutate('add_task', {
    ...scopeData('impl task'), stageId: impl.id, inputs: 'none', outputs: 'ok', assignee: 'worker',
  });

  const res = await f.raw({
    type: 'run', action: 'autopilot', requirementId: f.requirementId,
    data: { storyId: story.id, maxSteps: 10 },
  }, 'agent');
  assert.equal(res.ok, true, JSON.stringify(res));
  assert.equal(res.result.conductor.stopReason, 'needs_review');
  const runs = Number(await readFile(countFile, 'utf8'));
  assert.equal(runs, 1);
  hostRunCount = (await f.read()).verifications.filter(v => v.basis === 'host_run' && v.targetType === 'story').length;
  assert.equal(hostRunCount, 1);
});

test('autopilot_stop validates runId, service.wait ignores non-revision notify, and runReadOnlyPrompt disposes once', async t => {
  let activeControl = null;
  const f = await fixture(t, {
    onStart: async control => {
      activeControl = control;
    },
  });
  const { stories } = await f.readyTask();
  const req = await f.read();

  // 1. service.wait ignores non-revision notify() calls
  const entry = await f.service.open(f.root);
  let settledEarly = false;
  const waitPromise = f.service.wait(entry, f.requirementId, req.revision, 300).then(res => {
    settledEarly = true;
    return res;
  });
  f.service.notify(entry, f.requirementId);
  await new Promise(r => setTimeout(r, 40));
  assert.equal(settledEarly, false);
  const waitOutcome = await waitPromise;
  assert.equal(waitOutcome.result.changed, false);

  // 2. autopilot_stop rejects mismatched runId cleanly
  const runningPromise = f.raw({
    type: 'run', action: 'autopilot', requirementId: f.requirementId,
    data: { storyId: stories[0].id },
  }, 'agent');
  while (!activeControl) await new Promise(r => setTimeout(r, 10));
  const wrongStop = await f.raw({
    type: 'run', action: 'autopilot_stop', requirementId: f.requirementId,
    data: { runId: 'cond-wrong-id' },
  }, 'agent');
  assert.equal(wrongStop.ok, false);
  assert.equal(wrongStop.error.code, 'NOT_FOUND');

  // Stop without mismatched runId cleans up active run
  const statusNow = await f.raw({ type: 'query', view: 'conductor', requirementId: f.requirementId }, 'agent');
  const realStop = await f.raw({
    type: 'run', action: 'autopilot_stop', requirementId: f.requirementId,
    data: { runId: statusNow.result.conductor.runId },
  }, 'agent');
  assert.equal(realStop.ok, true);
  const outcome = await runningPromise;
  assert.equal(outcome.result.conductor.stopReason, 'cancelled');

  // 3. runReadOnlyPrompt abort calls dispose() once and returns CANCELLED cleanly
  activeControl = null;
  const ac = new AbortController();
  const roPromise = f.service.runtime.runReadOnlyPrompt(entry, f.requirementId, f.leader, {
    cwd: f.root, prompt: 'review', signal: ac.signal,
  });
  let roEarlyError = null;
  roPromise.catch(err => { roEarlyError = err; });
  while (!activeControl && !roEarlyError) await new Promise(r => setTimeout(r, 10));
  if (roEarlyError) throw roEarlyError;
  ac.abort();
  await assert.rejects(roPromise, err => err.code === 'CANCELLED');
  assert.equal(activeControl.disposed, 1);
});
