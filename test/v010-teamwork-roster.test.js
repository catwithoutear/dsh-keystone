import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { runInNewContext } from 'node:vm';
import { fixture, scopeData } from './host-fixtures.js';
import { seatPolicy } from '../src/config.js';
import { effectiveTaskScopes, findOverlappingOwnedPaths, QA_CHALLENGER_FORBIDDEN_PATHS } from '../src/scopes.js';
import { resolveSpecialistKey, rolePromptDirectives, semanticAgentName } from '../src/runtime.js';
import { synthesizeLearningProposal } from '../src/learning.js';

function git(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

test('v0.10.0 P0: two-layer progressive Specialist Roster inheritance & DSH-compliant semantic agent names', async t => {
  const policy = seatPolicy({
    seats: {
      worker: { provider: 'deepseek', model: 'deepseek-chat', thinkingLevel: 'low' },
      reviewer: { provider: 'deepseek', model: 'deepseek-reasoner', thinkingLevel: 'high' },
      roster: {
        architect: { model: 'claude-opus-4-5', thinkingLevel: 'max' },
        qaChallenger: { agentPreset: 'standard' },
      },
    },
  });
  assert.equal(policy.worker.model, 'deepseek-chat');
  assert.equal(policy.reviewer.model, 'deepseek-reasoner');
  assert.equal(policy.roster.architect.model, 'claude-opus-4-5');
  assert.equal(policy.roster.qaChallenger.agentPreset, 'standard');

  // Verify semanticAgentName DSH contract: 1..32 lowercase [a-z0-9-], starts with letter, never 'lead'
  for (const roleKey of ['domainAnalyst', 'architect', 'implementer', 'qaChallenger', 'releaseSteward', 'reviewer', 'worker', '']) {
    const name = semanticAgentName(roleKey, 'attempt-9F2A_33B');
    assert.match(name, /^[a-z][a-z0-9-]{0,31}$/, `valid DSH name for ${roleKey}: ${name}`);
    assert.notEqual(name, 'lead');
  }
  assert.equal(resolveSpecialistKey({ role: 'qa_challenger' }, { stageKey: 'implementation' }), 'qaChallenger');
  assert.equal(resolveSpecialistKey({}, { stageKey: 'design' }), 'architect');
  assert.equal(resolveSpecialistKey({}, { stageKey: 'validation' }), 'qaChallenger');

  // Exercise live runtime dispatch inheriting top-level reviewer for domainAnalyst & using roster override for architect
  const activationSpecs = [];
  const f = await fixture(t, {
    nativeShape: 'current',
    onStart: async control => {
      activationSpecs.push(control.spec);
      control.finish({ stopReason: 'completed', output: [{ type: 'text', text: 'ok' }] });
    },
  });
  f.service.config.seats = {
    worker: { provider: 'deepseek', model: 'deepseek-chat', thinkingLevel: 'medium' },
    reviewer: { provider: 'deepseek', model: 'deepseek-reasoner', thinkingLevel: 'high' },
    roster: {
      architect: { provider: 'anthropic', model: 'claude-opus-4-5', thinkingLevel: 'max' },
    },
  };

  await f.create({ policy: { mode: 'autonomous', checkpoints: [] } });
  const req0 = await f.read();
  const scopeStg = req0.stages.find(s => s.stageKey === 'scope' && !s.storyId);
  await f.mutate('start_stage', { stageId: scopeStg.id });

  const archTask = (await f.mutate('add_task', {
    ...scopeData('架构边界梳理'),
    stageId: scopeStg.id,
    role: 'architect',
    inputs: 'README.md',
    outputs: 'docs/arch.md',
    assignee: 'lead',
  })).result.entity;
  assert.equal(archTask.readOnly, true, 'architect role defaults to readOnly=true');

  const domainTask = (await f.mutate('add_task', {
    ...scopeData('领域风险探查'),
    stageId: scopeStg.id,
    role: 'domain_analyst',
    inputs: 'README.md',
    outputs: 'docs/domain.md',
    assignee: 'lead',
  })).result.entity;
  assert.equal(domainTask.readOnly, true, 'domain_analyst role defaults to readOnly=true');

  let req = await f.read();
  const d1 = await f.raw({ type: 'run', action: 'dispatch', requirementId: f.requirementId, expectedRevision: req.revision, requestId: 'disp-arch', data: { taskId: archTask.id } }, 'agent');
  assert.equal(d1.ok, true, JSON.stringify(d1));
  await new Promise(r => setTimeout(r, 40));
  req = await f.read();
  const d2 = await f.raw({ type: 'run', action: 'dispatch', requirementId: f.requirementId, expectedRevision: req.revision, requestId: 'disp-dom', data: { taskId: domainTask.id } }, 'agent');
  assert.equal(d2.ok, true, JSON.stringify(d2));
  await new Promise(r => setTimeout(r, 40));

  assert.equal(activationSpecs.length, 2);
  const archSpec = activationSpecs.find(s => s.label.includes(archTask.id));
  const domSpec = activationSpecs.find(s => s.label.includes(domainTask.id));
  assert.match(archSpec.name, /^architect-/);
  assert.equal(archSpec.agentOptions.provider, 'anthropic');
  assert.equal(archSpec.agentOptions.model, 'claude-opus-4-5');
  assert.equal(archSpec.agentOptions.reasoningEffort, 'max');

  assert.match(domSpec.name, /^domain-analyst-/);
  assert.equal(domSpec.agentOptions.provider, 'deepseek', 'domainAnalyst inherits top-level reviewer tier');
  assert.equal(domSpec.agentOptions.model, 'deepseek-reasoner');
  assert.equal(domSpec.agentOptions.reasoningEffort, 'high');
});

test('v0.10.0 P0 & P1: QA Challenger anti-cheat src/** write fence, overlapping ownedPaths detection, and @monitor stalled_loop', async t => {
  // 1. Unit check QA_CHALLENGER_FORBIDDEN_PATHS & findOverlappingOwnedPaths
  const qaScopes = effectiveTaskScopes({ role: 'qa_challenger', ownedPaths: ['test/**'] });
  for (const forbidden of QA_CHALLENGER_FORBIDDEN_PATHS) {
    assert.ok(qaScopes.forbiddenPaths.includes(forbidden), `qa_challenger forbids ${forbidden}`);
  }
  const overlaps = findOverlappingOwnedPaths([
    { id: 't1', readOnly: false, status: 'planned', ownedPaths: ['src/core/**'] },
    { id: 't2', readOnly: false, status: 'planned', ownedPaths: ['src/core/auth.js'] },
    { id: 't3', readOnly: false, status: 'planned', ownedPaths: ['test/**'] },
  ]);
  assert.equal(overlaps.length, 1);
  assert.equal(overlaps[0].taskA, 't1');
  assert.equal(overlaps[0].taskB, 't2');

  // 2. Real Git worktree test: qa_challenger cheats by editing src/app.js -> bounced with zero reviewer tokens;
  //    then fails 3x identically on host_run verify with maxRetries=4 -> @monitor stops with stalled_loop!
  let qaAttempt = 0;
  let reviewCalls = 0;
  const f = await fixture(t, {
    nativeShape: 'current',
    onStart: control => {
      void (async () => {
        if (control.spec.label.startsWith('Keystone Review')) {
          reviewCalls++;
          control.finish({ stopReason: 'completed', output: [{ type: 'text', text: '{}' }] });
          return;
        }
        qaAttempt++;
        const cwd = control.spec.cwd;
        if (qaAttempt === 1) {
          // Attempt 1: QA Challenger tries to cheat by weakening src/app.js!
          await mkdir(path.join(cwd, 'src'), { recursive: true });
          await writeFile(path.join(cwd, 'src/app.js'), 'export const answer = 999;\n');
        } else {
          // Attempt 2..4: Revert illegal src/app.js edit and only edit test/edge.test.js (legal), while verify command keeps failing identically
          if (qaAttempt === 2) git(cwd, ['checkout', '--', 'src/app.js']);
          await mkdir(path.join(cwd, 'test'), { recursive: true });
          await writeFile(path.join(cwd, 'test/edge.test.js'), `// attempt ${qaAttempt}\n`);
        }
        control.finish({ stopReason: 'completed', output: [{ type: 'text', text: `qa run ${qaAttempt}` }] });
      })();
    },
  });

  // Init git repo in f.root
  git(f.root, ['init', '-b', 'main']);
  git(f.root, ['config', 'user.email', 'test@example.com']);
  git(f.root, ['config', 'user.name', 'Test']);
  await mkdir(path.join(f.root, 'src'), { recursive: true });
  await writeFile(path.join(f.root, 'src/app.js'), 'export const answer = 42;\n');
  git(f.root, ['add', '.']);
  git(f.root, ['commit', '-m', 'init']);

  await f.create({
    policy: { mode: 'autonomous', checkpoints: [] },
    delivery: { kind: 'review_branch', target: 'feat/qa-fence' },
  });
  const story = (await f.mutate('add_story', { ...scopeData('对抗测试 Story'), required: true })).result.entity;
  const req0 = await f.read();
  const scopeStg = req0.stages.find(s => s.stageKey === 'scope' && !s.storyId);
  const designStg = req0.stages.find(s => s.stageKey === 'design' && !s.storyId);
  await f.mutate('start_stage', { stageId: scopeStg.id });
  await f.mutate('conclude_stage', {
    stageId: scopeStg.id, summary: 'scope done',
    artifact: { kind: 'scope-brief', title: 'Scope', uri: 'inline:scope', content: 'ok' },
  });
  await f.mutate('skip_stage', { stageId: designStg.id, reason: 'skip design' });

  const implStg = (await f.read()).stages.find(s => s.stageKey === 'implementation' && s.storyId === story.id);
  await f.mutate('provision_workspace', { storyId: story.id });
  await f.mutate('start_stage', { stageId: implStg.id });

  await f.mutate('add_task', {
    ...scopeData('编写破坏性边界测试'),
    stageId: implStg.id,
    role: 'qa_challenger',
    ownedPaths: ['test/**'],
    inputs: 'src/app.js',
    outputs: 'test/edge.test.js',
    assignee: 'qa-challenger',
    readOnly: false,
    verifyCommands: [{ label: 'Edge check', command: process.execPath, args: ['-e', 'process.exit(1)'] }],
  });

  const runRes = await f.raw({
    type: 'run',
    action: 'autopilot',
    requirementId: f.requirementId,
    data: { storyId: story.id, maxRetries: 5, complexityTier: 'fast' },
  }, 'agent');

  assert.equal(runRes.ok, true, JSON.stringify(runRes));
  assert.equal(reviewCalls, 0, 'Both scope bounce and complexityTier=fast spend zero Diff Reviewer tokens');
  assert.ok(runRes.result.conductor.trace.some(tr => tr.kind === 'task_scope_violation_rejected'), 'QA Challenger src/app.js edit bounced automatically');
  assert.equal(runRes.result.conductor.stopReason, 'stalled_loop', '@monitor stops after 3 consecutive identical verify failures before burning maxRetries=5');
  assert.equal(qaAttempt, 4, 'Attempt 1 bounced on scope violation, Attempts 2-4 triggered @monitor stalled_loop on 3rd identical verify failure');
});

test('v0.10.0 P1 & P2: checkpoint inline annotations persistence & read-only learning_proposal synthesis', async t => {
  const f = await fixture(t);
  await f.create({ policy: { mode: 'selected_stages', checkpoints: ['scope'] } });
  const req0 = await f.read();
  const scopeStg = req0.stages.find(s => s.stageKey === 'scope' && !s.storyId);
  await f.mutate('start_stage', { stageId: scopeStg.id });
  await f.mutate('conclude_stage', {
    stageId: scopeStg.id, summary: '立项方案完成',
    artifact: { kind: 'scope-brief', title: 'Scope', uri: 'inline:scope', content: 'ok' },
  });

  const reqWait = await f.read();
  const cp = reqWait.checkpoints.find(c => c.stageId === scopeStg.id);
  assert.ok(cp);

  const decRes = await f.raw({
    type: 'mutate',
    action: 'checkpoint_decide',
    requirementId: f.requirementId,
    expectedRevision: reqWait.revision,
    requestId: 'cp-ann-1',
    data: {
      checkpointId: cp.id,
      reportId: cp.reportId,
      reportVersion: cp.reportVersion,
      decision: 'changes_requested',
      reason: '请按行内批注补充边界约束',
      annotations: [
        { targetType: 'node', targetId: 'node-auth', targetLabel: '认证网关', comment: '需要显式声明限流阈值' },
        { targetType: 'causal', targetId: 'causal-1', targetLabel: '使用本地缓存', comment: '需补充多实例一致性权衡' },
      ],
    },
  }, 'user');
  assert.equal(decRes.ok, true, JSON.stringify(decRes));
  const afterDec = await f.read();
  const savedCp = afterDec.checkpoints.find(c => c.id === cp.id);
  assert.equal(savedCp.annotations.length, 2);
  assert.equal(savedCp.decisionHistory[0].annotations.length, 2);

  // Query view=learning_proposal (read-only: must not change revision!)
  const revBefore = afterDec.revision;
  const learnRes = await f.raw({ type: 'query', view: 'learning_proposal', requirementId: f.requirementId }, 'agent');
  assert.equal(learnRes.ok, true, JSON.stringify(learnRes));
  assert.equal((await f.read()).revision, revBefore, 'learning_proposal is strictly read-only');
  assert.ok(learnRes.result.proposal.findingsCount >= 1);
  assert.match(learnRes.result.proposal.markdown, /认证网关/);
  assert.match(learnRes.result.proposal.markdown, /需要显式声明限流阈值/);

  // Pure synthesizer empty state
  const emptyProp = synthesizeLearningProposal({ id: 'empty', title: 'Clean' });
  assert.equal(emptyProp.findingsCount, 0);
  assert.match(emptyProp.markdown, /暂无需新增约束规则/);
});

test('v0.10.0 UI Regression: SettingsPage two-layer progressive roster selects & StageVisualBriefCard inline annotation trigger', async () => {
  const clientSrc = await readFile(new URL('../client.src.js', import.meta.url), 'utf8');
  const h = (type, props, ...children) => ({
    type, props: props || {},
    children: children.flat(Infinity).filter(v => v !== false && v !== null && v !== undefined),
  });
  const collect = (node, out = []) => {
    if (!node || typeof node !== 'object') return out;
    out.push(node);
    for (const c of node.children || []) collect(c, out);
    return out;
  };

  // 1. SettingsPage renders 2 appearance + 2 top seats * 3 + 5 specialist roster * 3 = 23 <select> elements
  const seatStart = clientSrc.indexOf('    function seatEntryOf(');
  const seatEnd = clientSrc.indexOf('    function LegacyImport(', seatStart);
  let stateIdx = 0;
  const fakeStates = [
    { status: 'ready', providers: [{ id: 'deepseek', name: 'DeepSeek', models: [{ id: 'deepseek-chat', name: 'DeepSeek V3' }] }], presets: [{ id: 'standard', name: 'Standard', isDefault: true }], defaultModel: null },
    0,
    {
      appearance: { defaultView: 'board', density: 'comfortable' },
      archive: { cleanup: false, retentionDays: 30 },
      seats: {
        worker: { agentPreset: '', provider: '', model: '', thinkingLevel: '' },
        reviewer: { agentPreset: '', provider: '', model: '', thinkingLevel: '' },
        roster: {
          domainAnalyst: { agentPreset: '', provider: '', model: '', thinkingLevel: '' },
          architect: { agentPreset: '', provider: 'deepseek', model: 'deepseek-chat', thinkingLevel: 'high' },
          implementer: { agentPreset: '', provider: '', model: '', thinkingLevel: '' },
          qaChallenger: { agentPreset: '', provider: '', model: '', thinkingLevel: '' },
          releaseSteward: { agentPreset: '', provider: '', model: '', thinkingLevel: '' },
        },
      },
    },
    1, false, false, null, null,
  ];
  const fakeReact = {
    useState: init => {
      const i = stateIdx++;
      if (i < fakeStates.length) return [fakeStates[i], () => {}];
      return [typeof init === 'function' ? init() : init, () => {}];
    },
    useEffect: () => {},
    useCallback: fn => fn,
    useId: () => 'ks-v010',
  };
  const { SettingsPage, serializeSeats } = runInNewContext(
    `const arr = v => Array.isArray(v) ? v : [];
     const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
     const appearanceOf = v => v || { defaultView: 'board', density: 'comfortable' };
     const archiveOf = v => v || { cleanup: false, retentionDays: 30 };
     const useT = () => (k) => k;
     const usePreferences = () => ({ status: 'ready', writable: true, revision: 1, value: {} });
     const IconButton = 'IconButton', Button = 'Button', Glyph = 'Glyph', Note = 'Note', ErrorBox = 'ErrorBox', CSS = '', WORKBENCH_CSS = '';
     ${clientSrc.slice(seatStart, seatEnd)}
     ({ SettingsPage, serializeSeats })`,
    { React: fakeReact, h }
  );
  const tree = SettingsPage({ ctx: {}, preferences: {}, onClose: () => {} });
  const selects = collect(tree).filter(n => n.type === 'select');
  assert.equal(selects.length, 23, '2 appearance + 2 top seats (6) + 5 roster seats (15) = 23 selects');
  const serialized = serializeSeats(fakeStates[2].seats);
  assert.equal(serialized.roster.architect.model, 'deepseek-chat');
});

test('v0.10.0 Iteration 2 Adversarial Closure: update_task role, monorepo src/** fence, DUPLICATE_AGENT_NAME fallback, and roster inherit labels', async t => {
  const { matchesAnyScope } = await import('../src/scopes.js');
  // 1. Monorepo src/lib/app paths are blocked for qa_challenger
  const qaScope = effectiveTaskScopes({ role: 'qa_challenger' });
  for (const blocked of ['src/a.js', 'packages/core/src/index.js', 'apps/web/app/page.tsx', 'services/auth/lib/token.js']) {
    assert.equal(matchesAnyScope(blocked, qaScope.forbiddenPaths), true, `monorepo path ${blocked} must be forbidden`);
  }
  assert.equal(matchesAnyScope('packages/core/test/index.test.js', qaScope.forbiddenPaths), false, 'monorepo test path allowed');

  // 2. update_task accepts and persists role changes without silently dropping them
  const f = await fixture(t, {
    nativeShape: 'current',
    onStart: async control => {
      control.finish({ stopReason: 'completed', output: [{ type: 'text', text: 'ok' }] });
    },
  });
  await f.create({ policy: { mode: 'autonomous', checkpoints: [] } });
  const scopeStg = (await f.read()).stages.find(s => s.stageKey === 'scope' && !s.storyId);
  await f.mutate('start_stage', { stageId: scopeStg.id });
  const task = (await f.mutate('add_task', {
    ...scopeData('角色切换验证'),
    stageId: scopeStg.id,
    inputs: 'README.md',
    outputs: 'test/x.test.js',
    assignee: 'lead',
  })).result.entity;
  await f.mutate('update_task', { taskId: task.id, role: 'qa_challenger', reason: 'Upgrade to adversarial QA' });
  const updatedTask = (await f.read()).tasks.find(x => x.id === task.id);
  assert.equal(updatedTask.role, 'qa_challenger');

  // 3. DUPLICATE_AGENT_NAME pre-materialization fallback omits name and succeeds on retry
  let startCalls = 0;
  const origStart = f.ctx.subagents.startActivation.bind(f.ctx.subagents);
  f.ctx.subagents.startActivation = async params => {
    startCalls++;
    if (startCalls === 1 && params.name) {
      const err = new Error('Duplicate name');
      err.code = 'DUPLICATE_AGENT_NAME';
      throw err;
    }
    return origStart(params);
  };
  const req = await f.read();
  const disp = await f.raw({
    type: 'run', action: 'dispatch', requirementId: f.requirementId,
    expectedRevision: req.revision, requestId: 'disp-dup-fallback',
    data: { taskId: task.id },
  }, 'agent');
  assert.equal(disp.ok, true, JSON.stringify(disp));
  assert.equal(startCalls, 2, 'Retried once without name on DUPLICATE_AGENT_NAME');

  // 4. Verify ActionForm skips annotations from FormFields and SettingsPage shows parent inherit labels
  const clientSrc = await readFile(new URL('../client.src.js', import.meta.url), 'utf8');
  assert.ok(clientSrc.includes("'visualBrief', 'tracks', 'annotations'"), 'ActionForm skips annotations from FormFields');
  assert.ok(clientSrc.includes("patchSeat(role, { provider: '', model: '', thinkingLevel: '' }, isRoster)"), 'Clearing model also clears orphaned thinkingLevel');
  assert.ok(clientSrc.includes("settings.inheritFromReviewer"), 'Roster rows display parent Worker/Reviewer inherit label');
});

test('v0.10.2: all 5 stage specialists emit dedicated built-in rolePromptDirectives (explicit role & stage fallback)', async t => {
  assert.match(rolePromptDirectives({ role: 'domain_analyst' }, null), /领域专家（只读）/);
  assert.match(rolePromptDirectives({}, { stageKey: 'scope' }), /领域专家（只读）/);

  assert.match(rolePromptDirectives({ role: 'architect' }, null), /系统架构师（只读）/);
  assert.match(rolePromptDirectives({}, { stageKey: 'design' }), /系统架构师（只读）/);

  assert.match(rolePromptDirectives({ role: 'implementer' }, null), /开发工程师.*最小必要变更.*严守 ownedPaths/);
  assert.match(rolePromptDirectives({}, { stageKey: 'implementation' }), /开发工程师.*禁止通过删改或弱化断言来掩盖失败/);

  assert.match(rolePromptDirectives({ role: 'qa_challenger' }, null), /对抗测试专家（Challenger）/);
  // validation stage without explicit qa_challenger role should not falsely claim src/** write fence
  assert.equal(rolePromptDirectives({}, { stageKey: 'validation' }), '');

  assert.match(rolePromptDirectives({ role: 'release_steward' }, null), /交付官.*工作区干净度.*回滚路径/);
  assert.match(rolePromptDirectives({}, { stageKey: 'delivery' }), /交付官.*禁止乐观放行/);

  // Verify live runtime dispatch injects implementer and release_steward directives into subagent prompt
  const dispatchedPrompts = [];
  const f = await fixture(t, {
    nativeShape: 'current',
    onStart: async control => {
      const promptText = Array.isArray(control.spec.prompt) ? control.spec.prompt.map(b => b.text || '').join('\n') : String(control.spec.prompt || '');
      dispatchedPrompts.push({ label: control.spec.label, prompt: promptText });
      control.finish({ stopReason: 'completed', output: [{ type: 'text', text: 'ok' }] });
    },
  });
  await f.create({ policy: { mode: 'autonomous', checkpoints: [] } });
  const req0 = await f.read();
  const scopeStg = req0.stages.find(s => s.stageKey === 'scope' && !s.storyId);
  await f.mutate('start_stage', { stageId: scopeStg.id });

  const implTask = (await f.mutate('add_task', {
    ...scopeData('实现核心模块'),
    stageId: scopeStg.id,
    role: 'implementer',
    inputs: 'README.md',
    outputs: 'src/core.js',
    assignee: 'lead',
  })).result.entity;

  const relTask = (await f.mutate('add_task', {
    ...scopeData('发布前最终核验'),
    stageId: scopeStg.id,
    role: 'release_steward',
    inputs: 'package.json',
    outputs: 'dist/release.tgz',
    assignee: 'lead',
  })).result.entity;

  let req = await f.read();
  const r1 = await f.raw({ type: 'run', action: 'dispatch', requirementId: f.requirementId, expectedRevision: req.revision, requestId: 'disp-impl-0102', data: { taskId: implTask.id } }, 'agent');
  assert.equal(r1.ok, true, JSON.stringify(r1));
  await new Promise(r => setTimeout(r, 40));

  req = await f.read();
  const r2 = await f.raw({ type: 'run', action: 'dispatch', requirementId: f.requirementId, expectedRevision: req.revision, requestId: 'disp-rel-0102', data: { taskId: relTask.id } }, 'agent');
  assert.equal(r2.ok, true, JSON.stringify(r2));
  await new Promise(r => setTimeout(r, 40));

  const implSpec = dispatchedPrompts.find(item => item.label.includes(implTask.id));
  const relSpec = dispatchedPrompts.find(item => item.label.includes(relTask.id));
  assert.ok(implSpec && /【角色契约：开发工程师】/.test(implSpec.prompt), 'implementer prompt contains built-in directive');
  assert.ok(relSpec && /【角色契约：交付官】/.test(relSpec.prompt), 'release_steward prompt contains built-in directive');
});

test('v0.10.5 Codex P1 & P2: disjoint co-writers committing before either settles & >200 changed files scope enforcement', async t => {
  const controls = new Map();
  const f = await fixture(t, {
    team: true,
    nativeShape: 'current',
    onStart: async control => {
      controls.set(control.spec.label, control);
    },
  });
  await writeFile(path.join(f.root, 'README.md'), '# init\n');
  git(f.root, ['init', '-b', 'main']);
  git(f.root, ['config', 'user.email', 'test@example.com']);
  git(f.root, ['config', 'user.name', 'Test']);
  git(f.root, ['add', '.']);
  git(f.root, ['commit', '-m', 'init']);

  await f.create({
    policy: { mode: 'autonomous', checkpoints: [] },
    delivery: { kind: 'review_branch', target: 'main' },
  });
  const story = (await f.mutate('add_story', { ...scopeData('Parallel Story') })).result.entity;
  let req = await f.read();
  const scopeStg = req.stages.find(s => s.stageKey === 'scope' && !s.storyId);
  await f.mutate('start_stage', { stageId: scopeStg.id });
  await f.mutate('conclude_stage', {
    stageId: scopeStg.id,
    summary: 'Scope ready',
    artifact: { kind: 'scope-brief', title: 'Scope', uri: 'inline:s', content: 'Scope' },
  });
  req = await f.read();
  await f.mutate('skip_stage', { stageId: req.stages.find(s => s.stageKey === 'design' && !s.storyId).id, reason: 'Direct impl' });

  req = await f.read();
  const implStg = req.stages.find(s => s.storyId === story.id && s.stageKey === 'implementation');
  await f.mutate('provision_workspace', { storyId: story.id });
  await f.mutate('start_stage', { stageId: implStg.id });

  const taskA = (await f.mutate('add_task', {
    ...scopeData('Co-writer A'),
    storyId: story.id, stageId: implStg.id, role: 'implementer',
    inputs: 'README.md', outputs: 'src/a.js', assignee: 'lead',
    ownedPaths: ['src/a.js'],
  })).result.entity;
  const taskB = (await f.mutate('add_task', {
    ...scopeData('Co-writer B'),
    storyId: story.id, stageId: implStg.id, role: 'implementer',
    inputs: 'README.md', outputs: 'src/b.js', assignee: 'lead',
    ownedPaths: ['src/b.js'],
  })).result.entity;

  req = await f.read();
  const dA = await f.raw({ type: 'run', action: 'dispatch', requirementId: f.requirementId, expectedRevision: req.revision, requestId: 'codex-p1-a', data: { taskId: taskA.id } }, 'agent');
  assert.equal(dA.ok, true, JSON.stringify(dA));
  req = await f.read();
  const dB = await f.raw({ type: 'run', action: 'dispatch', requirementId: f.requirementId, expectedRevision: req.revision, requestId: 'codex-p1-b', data: { taskId: taskB.id } }, 'agent');
  assert.equal(dB.ok, true, JSON.stringify(dB));
  await new Promise(r => setTimeout(r, 60));

  const cwdA = controls.get('Keystone ' + taskA.id).spec.cwd;
  // Both co-writers commit before either settles
  await mkdir(path.join(cwdA, 'src'), { recursive: true });
  await writeFile(path.join(cwdA, 'src/a.js'), 'export const a = 1;\n');
  git(cwdA, ['add', 'src/a.js']);
  git(cwdA, ['commit', '-m', 'task A commit']);

  await writeFile(path.join(cwdA, 'src/b.js'), 'export const b = 2;\n');
  git(cwdA, ['add', 'src/b.js']);
  git(cwdA, ['commit', '-m', 'task B commit']);

  // Settle A first, then B (poll deterministically for CI stability)
  controls.get('Keystone ' + taskA.id).finish({ stopReason: 'completed', output: [{ type: 'text', text: 'done A' }] });
  for (let i = 0; i < 60; i++) {
    req = await f.read();
    if (req.attempts.find(a => a.taskId === taskA.id)?.gitSnapshot) break;
    await new Promise(r => setTimeout(r, 30));
  }
  controls.get('Keystone ' + taskB.id).finish({ stopReason: 'completed', output: [{ type: 'text', text: 'done B' }] });
  for (let i = 0; i < 60; i++) {
    req = await f.read();
    if (req.attempts.find(a => a.taskId === taskB.id)?.gitSnapshot) break;
    await new Promise(r => setTimeout(r, 30));
  }

  req = await f.read();
  const attA = req.attempts.find(a => a.taskId === taskA.id);
  const attB = req.attempts.find(a => a.taskId === taskB.id);
  assert.deepEqual(attA.gitSnapshot.scopeViolations ?? [], [], 'Task A must not flag sibling commit src/b.js as a violation');
  assert.deepEqual(attA.gitSnapshot.changedFiles, ['src/a.js'], 'Task A attributes only src/a.js');
  assert.deepEqual(attB.gitSnapshot.scopeViolations ?? [], [], 'Task B must have zero scope violations');
  assert.deepEqual(attB.gitSnapshot.changedFiles, ['src/b.js'], 'Task B retains its own commit diff src/b.js');

  // P2: 205 allowed files + 1 forbidden file z-forbidden.js must still trigger scope violation
  const taskC = (await f.mutate('add_task', {
    ...scopeData('Bulk change + forbidden'),
    storyId: story.id, stageId: implStg.id, role: 'implementer',
    inputs: 'README.md', outputs: 'bulk/**', assignee: 'lead',
    ownedPaths: ['bulk/**'],
  })).result.entity;
  req = await f.read();
  const dC = await f.raw({ type: 'run', action: 'dispatch', requirementId: f.requirementId, expectedRevision: req.revision, requestId: 'codex-p2-c', data: { taskId: taskC.id } }, 'agent');
  assert.equal(dC.ok, true, JSON.stringify(dC));
  await new Promise(r => setTimeout(r, 60));

  const cwdC = controls.get('Keystone ' + taskC.id).spec.cwd;
  await mkdir(path.join(cwdC, 'bulk'), { recursive: true });
  for (let i = 0; i < 205; i++) {
    await writeFile(path.join(cwdC, 'bulk', 'f' + String(i).padStart(3, '0') + '.txt'), 'ok\n');
  }
  await writeFile(path.join(cwdC, 'z-forbidden.js'), 'bad\n');
  git(cwdC, ['add', 'bulk', 'z-forbidden.js']);
  git(cwdC, ['commit', '-m', 'bulk + forbidden']);

  controls.get('Keystone ' + taskC.id).finish({ stopReason: 'completed', output: [{ type: 'text', text: 'done C' }] });
  let attC = null;
  for (let i = 0; i < 40; i++) {
    await new Promise(r => setTimeout(r, 40));
    req = await f.read();
    attC = req.attempts.find(a => a.taskId === taskC.id);
    if (attC?.gitSnapshot) break;
  }
  assert.ok(attC?.gitSnapshot, 'attC should settle with gitSnapshot');
  assert.ok((attC.gitSnapshot.scopeViolations ?? []).includes('z-forbidden.js'), '201st+ forbidden file must still be caught by scope enforcement: ' + JSON.stringify(attC.gitSnapshot.scopeViolations));
});

test('v0.10.5 Codex Round 2 P2: read-only sibling excludes active writer commit & scoped attempt without gitSnapshot is blocked in review_task', async t => {
  const controls = new Map();
  const f = await fixture(t, {
    team: true,
    nativeShape: 'current',
    onStart: async control => {
      controls.set(control.spec.label, control);
    },
  });
  await writeFile(path.join(f.root, 'README.md'), '# init\n');
  git(f.root, ['init', '-b', 'main']);
  git(f.root, ['config', 'user.email', 'test@example.com']);
  git(f.root, ['config', 'user.name', 'Test']);
  git(f.root, ['add', '.']);
  git(f.root, ['commit', '-m', 'init']);

  await f.create({
    policy: { mode: 'autonomous', checkpoints: [] },
    delivery: { kind: 'review_branch', target: 'main' },
  });
  const story = (await f.mutate('add_story', { ...scopeData('Reader + Writer Story') })).result.entity;
  let req = await f.read();
  const scopeStg = req.stages.find(s => s.stageKey === 'scope' && !s.storyId);
  await f.mutate('start_stage', { stageId: scopeStg.id });
  await f.mutate('conclude_stage', {
    stageId: scopeStg.id, summary: 'Scope ready',
    artifact: { kind: 'scope-brief', title: 'Scope', uri: 'inline:s', content: 'Scope' },
  });
  req = await f.read();
  await f.mutate('skip_stage', { stageId: req.stages.find(s => s.stageKey === 'design' && !s.storyId).id, reason: 'Direct impl' });

  req = await f.read();
  const implStg = req.stages.find(s => s.storyId === story.id && s.stageKey === 'implementation');
  await f.mutate('provision_workspace', { storyId: story.id });
  await f.mutate('start_stage', { stageId: implStg.id });

  const writerTask = (await f.mutate('add_task', {
    ...scopeData('Active Writer'),
    storyId: story.id, stageId: implStg.id, role: 'implementer',
    inputs: 'README.md', outputs: 'src/a.js', assignee: 'lead',
    ownedPaths: ['src/a.js'],
  })).result.entity;
  const readerTask = (await f.mutate('add_task', {
    ...scopeData('Read-only Auditor'),
    storyId: story.id, stageId: implStg.id, role: 'architect',
    inputs: 'README.md', outputs: 'docs/audit.md', assignee: 'lead',
  })).result.entity;
  assert.equal(readerTask.readOnly, true);

  req = await f.read();
  assert.equal((await f.raw({ type: 'run', action: 'dispatch', requirementId: f.requirementId, expectedRevision: req.revision, requestId: 'r2-w', data: { taskId: writerTask.id } }, 'agent')).ok, true);
  req = await f.read();
  assert.equal((await f.raw({ type: 'run', action: 'dispatch', requirementId: f.requirementId, expectedRevision: req.revision, requestId: 'r2-r', data: { taskId: readerTask.id } }, 'agent')).ok, true);
  await new Promise(r => setTimeout(r, 60));

  const cwd = controls.get('Keystone ' + writerTask.id).spec.cwd;
  await mkdir(path.join(cwd, 'src'), { recursive: true });
  await writeFile(path.join(cwd, 'src/a.js'), 'export const a = 42;\n');
  git(cwd, ['add', 'src/a.js']);
  git(cwd, ['commit', '-m', 'writer commit before reader settles']);

  // Reader settles BEFORE active writer
  controls.get('Keystone ' + readerTask.id).finish({ stopReason: 'completed', output: [{ type: 'text', text: 'read ok' }] });
  let attReader = null;
  for (let i = 0; i < 40; i++) {
    await new Promise(r => setTimeout(r, 40));
    req = await f.read();
    attReader = req.attempts.find(a => a.taskId === readerTask.id);
    if (attReader?.gitSnapshot) break;
  }
  assert.deepEqual(attReader?.gitSnapshot?.scopeViolations ?? [], [], 'Read-only task must exclude active writer commit src/a.js');
  controls.get('Keystone ' + writerTask.id).finish({ stopReason: 'completed', output: [{ type: 'text', text: 'write ok' }] });
  for (let i = 0; i < 60; i++) {
    req = await f.read();
    if (req.attempts.find(a => a.taskId === writerTask.id)?.gitSnapshot) break;
    await new Promise(r => setTimeout(r, 30));
  }

  // Verify fail-closed in review_task when a scoped Git attempt lacks gitSnapshot
  const qaTask = (await f.mutate('add_task', {
    ...scopeData('QA Challenger Recovery'),
    storyId: story.id, stageId: implStg.id, role: 'qa_challenger',
    inputs: 'src/a.js', outputs: 'test/a.test.js', assignee: 'lead',
    ownedPaths: ['test/**'],
  })).result.entity;
  req = await f.read();
  assert.equal((await f.raw({ type: 'run', action: 'dispatch', requirementId: f.requirementId, expectedRevision: req.revision, requestId: 'r2-qa', data: { taskId: qaTask.id } }, 'agent')).ok, true);
  await new Promise(r => setTimeout(r, 60));
  controls.get('Keystone ' + qaTask.id).finish({ stopReason: 'completed', output: [{ type: 'text', text: 'qa done' }] });
  await new Promise(r => setTimeout(r, 150));

  // Strip gitSnapshot on the settled attempt to simulate missing recovery scope evidence
  let rObj = null;
  for (let i = 0; i < 40; i++) {
    rObj = structuredClone(await f.read());
    const tObj = rObj.tasks.find(x => x.id === qaTask.id);
    if (tObj?.status === 'submitted') break;
    await new Promise(r => setTimeout(r, 40));
  }
  const entry = [...f.service.entries.values()][0];
  const qaAtt = rObj.attempts.find(a => a.taskId === qaTask.id);
  assert.ok(qaAtt?.baseline?.head, 'qaAtt has Git baseline head');
  delete qaAtt.gitSnapshot;
  const qaCriteria = rObj.criteria.filter(c => c.targetType === 'task' && c.targetId === qaTask.id);
  let caught = null;
  try {
    entry.engine.review_task(rObj, {
      taskId: qaTask.id, decision: 'accepted', summary: 'attempt accept without scope evidence',
      checks: qaCriteria.map(c => ({ criterionId: c.id, result: 'passed', evidence: 'ok' })),
    }, { kind: 'agent', sessionId: f.leader.id });
  } catch (e) { caught = e; }
  assert.equal(caught?.code, 'CHECK_FAILED', 'review_task must fail closed with CHECK_FAILED: ' + (caught?.code + ': ' + caught?.message));
});

test('v0.10.5 Codex Round 3 P2: failed attempt captures scope violation baseline for retry & read-only retry preserves violation baseline', async t => {
  const controls = [];
  const f = await fixture(t, {
    nativeShape: 'current',
    onStart: async control => { controls.push(control); },
  });
  await writeFile(path.join(f.root, 'README.md'), '# init\n');
  git(f.root, ['init', '-b', 'main']);
  git(f.root, ['config', 'user.email', 'test@example.com']);
  git(f.root, ['config', 'user.name', 'Test']);
  git(f.root, ['add', '.']);
  git(f.root, ['commit', '-m', 'init']);

  await f.create({ policy: { mode: 'autonomous', checkpoints: [] } });
  let req = await f.read();
  const scopeStg = req.stages.find(s => s.stageKey === 'scope' && !s.storyId);
  await f.mutate('start_stage', { stageId: scopeStg.id });

  // Unbound writer commits forbidden.txt then fails; no-op retry must still inherit violation baseline & flag forbidden.txt
  const wTask = (await f.mutate('add_task', {
    ...scopeData('Writer error then retry'),
    stageId: scopeStg.id, role: 'implementer',
    inputs: 'README.md', outputs: 'allowed/ok.js', assignee: 'lead',
    ownedPaths: ['allowed/**'],
  })).result.entity;

  req = await f.read();
  assert.equal((await f.raw({ type: 'run', action: 'dispatch', requirementId: f.requirementId, expectedRevision: req.revision, requestId: 'r3-w1', data: { taskId: wTask.id } }, 'agent')).ok, true);
  for (let i = 0; i < 40 && controls.length < 1; i++) await new Promise(r => setTimeout(r, 20));
  await writeFile(path.join(f.root, 'forbidden.txt'), 'oops\n');
  git(f.root, ['add', 'forbidden.txt']);
  git(f.root, ['commit', '-m', 'rogue commit before error']);
  controls[0].finish({ stopReason: 'error', diagnostic: 'crashed' });
  let att1 = null;
  for (let i = 0; i < 60; i++) {
    req = await f.read();
    att1 = req.attempts.find(a => a.taskId === wTask.id);
    if (att1?.gitSnapshot) break;
    await new Promise(r => setTimeout(r, 30));
  }
  assert.ok((att1?.gitSnapshot?.scopeViolations ?? []).includes('forbidden.txt'), 'failed attempt must capture scopeViolations');

  // No-op retry
  req = await f.read();
  assert.equal((await f.raw({ type: 'run', action: 'dispatch', requirementId: f.requirementId, expectedRevision: req.revision, requestId: 'r3-w2', data: { taskId: wTask.id } }, 'agent')).ok, true);
  for (let i = 0; i < 40 && controls.length < 2; i++) await new Promise(r => setTimeout(r, 20));
  controls[1].finish({ stopReason: 'completed', output: [{ type: 'text', text: 'noop retry' }] });
  let att2 = null;
  for (let i = 0; i < 60; i++) {
    req = await f.read();
    att2 = req.attempts.filter(a => a.taskId === wTask.id).at(-1);
    if (att2 && att2.id !== att1.id && att2.gitSnapshot) break;
    await new Promise(r => setTimeout(r, 30));
  }
  assert.ok((att2?.gitSnapshot?.scopeViolations ?? []).includes('forbidden.txt'), 'no-op retry after failed violating attempt must retain violation baseline');
});

test('v0.10.5 Codex Round 4 P2: reverting an out-of-scope commit after a sibling commit clears scopeViolations', async t => {
  const controls = new Map();
  const f = await fixture(t, {
    team: true,
    nativeShape: 'current',
    onStart: async control => { controls.set(control.spec.label + ':' + controls.size, control); },
  });
  await writeFile(path.join(f.root, 'README.md'), '# init\n');
  git(f.root, ['init', '-b', 'main']);
  git(f.root, ['config', 'user.email', 'test@example.com']);
  git(f.root, ['config', 'user.name', 'Test']);
  git(f.root, ['add', '.']);
  git(f.root, ['commit', '-m', 'init']);

  await f.create({ policy: { mode: 'autonomous', checkpoints: [] }, delivery: { kind: 'review_branch', target: 'main' } });
  const story = (await f.mutate('add_story', { ...scopeData('Revert Violation Story') })).result.entity;
  let req = await f.read();
  const scopeStg = req.stages.find(s => s.stageKey === 'scope' && !s.storyId);
  await f.mutate('start_stage', { stageId: scopeStg.id });
  await f.mutate('conclude_stage', { stageId: scopeStg.id, summary: 'ok', artifact: { kind: 'scope-brief', title: 'Scope', uri: 'inline:s', content: 'Scope' } });
  req = await f.read();
  await f.mutate('skip_stage', { stageId: req.stages.find(s => s.stageKey === 'design' && !s.storyId).id, reason: 'Direct impl' });
  req = await f.read();
  const implStg = req.stages.find(s => s.storyId === story.id && s.stageKey === 'implementation');
  await f.mutate('provision_workspace', { storyId: story.id });
  await f.mutate('start_stage', { stageId: implStg.id });

  const taskA = (await f.mutate('add_task', { ...scopeData('Task A'), storyId: story.id, stageId: implStg.id, role: 'implementer', inputs: 'README.md', outputs: 'a.txt', assignee: 'lead', ownedPaths: ['a.txt'] })).result.entity;
  const taskB = (await f.mutate('add_task', { ...scopeData('Task B'), storyId: story.id, stageId: implStg.id, role: 'implementer', inputs: 'README.md', outputs: 'b.txt', assignee: 'lead', ownedPaths: ['b.txt'] })).result.entity;

  // Attempt 1 of A commits forbidden.txt -> scopeViolations: ['forbidden.txt']
  req = await f.read();
  assert.equal((await f.raw({ type: 'run', action: 'dispatch', requirementId: f.requirementId, expectedRevision: req.revision, requestId: 'r4-a1', data: { taskId: taskA.id } }, 'agent')).ok, true);
  for (let i = 0; i < 40 && controls.size < 1; i++) await new Promise(r => setTimeout(r, 20));
  const cA1 = [...controls.values()][0];
  await writeFile(path.join(cA1.spec.cwd, 'forbidden.txt'), 'bad\n');
  git(cA1.spec.cwd, ['add', 'forbidden.txt']);
  git(cA1.spec.cwd, ['commit', '-m', 'bad commit']);
  const badSha = git(cA1.spec.cwd, ['rev-parse', 'HEAD']);
  cA1.finish({ stopReason: 'completed', output: [{ type: 'text', text: 'bad' }] });
  for (let i = 0; i < 60; i++) {
    req = await f.read();
    if (req.attempts.find(a => a.taskId === taskA.id)?.gitSnapshot) break;
    await new Promise(r => setTimeout(r, 30));
  }
  assert.ok((req.attempts.find(a => a.taskId === taskA.id)?.gitSnapshot?.scopeViolations ?? []).includes('forbidden.txt'));

  // Sibling task B commits permitted b.txt and settles cleanly
  req = await f.read();
  assert.equal((await f.raw({ type: 'run', action: 'dispatch', requirementId: f.requirementId, expectedRevision: req.revision, requestId: 'r4-b1', data: { taskId: taskB.id } }, 'agent')).ok, true);
  for (let i = 0; i < 40 && controls.size < 2; i++) await new Promise(r => setTimeout(r, 20));
  const cB1 = [...controls.values()][1];
  await writeFile(path.join(cB1.spec.cwd, 'b.txt'), 'ok b\n');
  git(cB1.spec.cwd, ['add', 'b.txt']);
  git(cB1.spec.cwd, ['commit', '-m', 'good b commit']);
  cB1.finish({ stopReason: 'completed', output: [{ type: 'text', text: 'good b' }] });
  for (let i = 0; i < 60; i++) {
    req = await f.read();
    if (req.attempts.find(a => a.taskId === taskB.id)?.gitSnapshot) break;
    await new Promise(r => setTimeout(r, 30));
  }

  // Reject A, then Attempt 2 of A reverts badSha and writes a.txt -> scopeViolations must be empty!
  req = await f.read();
  const aCriteria = req.criteria.filter(c => c.targetType === 'task' && c.targetId === taskA.id);
  await f.mutate('review_task', { taskId: taskA.id, decision: 'changes_requested', summary: 'revert forbidden', checks: aCriteria.map(c => ({ criterionId: c.id, result: 'failed', evidence: 'forbidden.txt' })) });
  req = await f.read();
  assert.equal((await f.raw({ type: 'run', action: 'dispatch', requirementId: f.requirementId, expectedRevision: req.revision, requestId: 'r4-a2', data: { taskId: taskA.id } }, 'agent')).ok, true);
  for (let i = 0; i < 40 && controls.size < 3; i++) await new Promise(r => setTimeout(r, 20));
  const cA2 = [...controls.values()][2];
  git(cA2.spec.cwd, ['revert', '--no-edit', badSha]);
  await writeFile(path.join(cA2.spec.cwd, 'a.txt'), 'ok a\n');
  git(cA2.spec.cwd, ['add', 'a.txt']);
  git(cA2.spec.cwd, ['commit', '-m', 'good a commit']);
  cA2.finish({ stopReason: 'completed', output: [{ type: 'text', text: 'fixed a' }] });
  let attA2 = null;
  for (let i = 0; i < 60; i++) {
    req = await f.read();
    const list = req.attempts.filter(a => a.taskId === taskA.id);
    if (list.length >= 2 && list.at(-1).gitSnapshot) { attA2 = list.at(-1); break; }
    await new Promise(r => setTimeout(r, 30));
  }
  assert.deepEqual(attA2?.gitSnapshot?.scopeViolations ?? [], [], 'Reverting forbidden.txt after sibling commit must clear scopeViolations');
});

test('v0.10.5 Codex Round 5 P2: untracked directories enumerate individual files for ownedPaths & QA Challenger fences', async t => {
  const controls = [];
  const f = await fixture(t, {
    nativeShape: 'current',
    onStart: async control => { controls.push(control); },
  });
  await writeFile(path.join(f.root, 'README.md'), '# init\n');
  git(f.root, ['init', '-b', 'main']);
  git(f.root, ['config', 'user.email', 'test@example.com']);
  git(f.root, ['config', 'user.name', 'Test']);
  git(f.root, ['add', '.']);
  git(f.root, ['commit', '-m', 'init']);

  await f.create({ policy: { mode: 'autonomous', checkpoints: [] } });
  let req = await f.read();
  const scopeStg = req.stages.find(s => s.stageKey === 'scope' && !s.storyId);
  await f.mutate('start_stage', { stageId: scopeStg.id });

  const qaTask = (await f.mutate('add_task', {
    ...scopeData('QA untracked dirs'),
    stageId: scopeStg.id, role: 'qa_challenger',
    inputs: 'README.md', outputs: 'test/new.test.js', assignee: 'lead',
    ownedPaths: ['test/**'],
  })).result.entity;

  req = await f.read();
  assert.equal((await f.raw({ type: 'run', action: 'dispatch', requirementId: f.requirementId, expectedRevision: req.revision, requestId: 'r5-qa', data: { taskId: qaTask.id } }, 'agent')).ok, true);
  for (let i = 0; i < 40 && controls.length < 1; i++) await new Promise(r => setTimeout(r, 20));

  // Create wholly untracked directories test/ and src/
  await mkdir(path.join(f.root, 'test'), { recursive: true });
  await writeFile(path.join(f.root, 'test/new.test.js'), 'export const ok = true;\n');
  await mkdir(path.join(f.root, 'src'), { recursive: true });
  await writeFile(path.join(f.root, 'src/production.js'), 'export const bad = true;\n');

  controls[0].finish({ stopReason: 'completed', output: [{ type: 'text', text: 'qa untracked' }] });
  let att = null;
  for (let i = 0; i < 60; i++) {
    req = await f.read();
    att = req.attempts.find(a => a.taskId === qaTask.id);
    if (att?.gitSnapshot) break;
    await new Promise(r => setTimeout(r, 30));
  }
  assert.deepEqual(att?.gitSnapshot?.scopeViolations ?? [], ['src/production.js'], 'untracked test/new.test.js must pass ownedPaths while untracked src/production.js must trigger QA fence');
});
