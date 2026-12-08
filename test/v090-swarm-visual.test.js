import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import { fixture, scopeData } from './host-fixtures.js';
import { validateExecute } from '../src/contracts.js';
import { normalizeScopePattern, matchesScopePattern, patternsOverlap, canCoWriteSameCwd, computeScopeViolations } from '../src/scopes.js';
import { eventType } from '../src/events.js';

const exec = promisify(execFile);
const git = async (directory, ...args) => (await exec('git', ['-C', directory, ...args], {
  encoding: 'utf8', timeout: 10000, maxBuffer: 1024 * 1024,
  env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
})).stdout.trim();

async function initRepo(root) {
  await git(root, 'init', '-b', 'main');
  await git(root, 'config', 'user.name', 'Keystone Test');
  await git(root, 'config', 'user.email', 'keystone@example.invalid');
  await writeFile(path.join(root, 'package.json'), '{"name":"demo","version":"1.0.0"}\n');
  await mkdir(path.join(root, 'src', 'alpha'), { recursive: true });
  await mkdir(path.join(root, 'src', 'beta'), { recursive: true });
  await writeFile(path.join(root, 'src', 'alpha', 'a.js'), 'export const a = 1;\n');
  await writeFile(path.join(root, 'src', 'beta', 'b.js'), 'export const b = 1;\n');
  await git(root, 'add', '.');
  await git(root, 'commit', '-m', 'init');
}

function extractCriterionIds(promptText) {
  const match = promptText.match(/必须逐条检查的验收与质量条件（请保留精确 criterionId）：\n([\s\S]*?)\n\n专家提交摘要与输出：/);
  if (!match) return [];
  return JSON.parse(match[1]).map(item => item.criterionId);
}

test('P0: visualBrief validates schema, rejects spoofed source or broken anchors, and synthesizes factual briefs when omitted', async t => {
  const f = await fixture(t);
  await f.create({
    policy: { mode: 'every_stage', checkpoints: [] },
    delivery: { kind: 'documents', target: 'docs/out.md' },
    initialStories: [
      { clientKey: 's1', ...scopeData('契约层改造'), ownedPaths: ['src/contracts.js'], required: true, dependsOnKeys: [] },
      { clientKey: 's2', ...scopeData('工作台图解渲染'), ownedPaths: ['client.src.js'], required: true, dependsOnKeys: ['s1'] },
    ],
  });
  let req = await f.read();
  const scopeStage = req.stages.find(s => s.stageKey === 'scope');
  await f.mutate('start_stage', { stageId: scopeStage.id });
  await f.mutate('record_decision', {
    title: '采用语义 JSON 而非原始 SVG',
    reason: '大模型手写坐标易重叠且包含硬编码色值',
    decision: '客户端基于受校验 visualBrief 动态计算分层 DAG',
    storyIds: [req.stories[1].id],
  });

  // Spoofed source on visualBrief must be rejected by contract schema
  assert.throws(() => validateExecute({
    action: 'report_stage',
    requirementId: req.id,
    expectedRevision: 2,
    requestId: 'bad-source',
    data: {
      stageId: scopeStage.id,
      summary: 'S',
      results: 'R',
      visualBrief: {
        headline: 'H',
        mode: 'causal',
        source: 'synthesized',
        nodes: [{ id: 'n1', label: 'Node 1', kind: 'entry' }],
      },
    },
  }), err => err.code === 'INVALID_INPUT');

  // Self-loop edge and path traversal anchor must be rejected
  assert.throws(() => validateExecute({
    action: 'report_stage',
    requirementId: req.id,
    expectedRevision: 2,
    requestId: 'bad-edge',
    data: {
      stageId: scopeStage.id,
      summary: 'S',
      results: 'R',
      visualBrief: {
        headline: 'H',
        mode: 'architecture',
        nodes: [{ id: 'n1', label: 'Node 1', kind: 'entry', ref: { type: 'file', id: '../secret.txt' } }],
        edges: [{ from: 'n1', to: 'n1', kind: 'flow' }],
      },
    },
  }), err => err.code === 'INVALID_INPUT');

  // Non-existent entity anchor must fail with NOT_FOUND in engine
  req = await f.read();
  const fakeAnchorRes = await f.raw({
    type: 'mutate',
    action: 'conclude_stage',
    requirementId: req.id,
    expectedRevision: req.revision,
    requestId: 'fake-anchor-req',
    data: {
      stageId: scopeStage.id,
      summary: '完成范围梳理',
      artifact: { kind: 'scope-brief', title: '范围说明', uri: 'inline:scope', content: 'Scope text' },
      visualBrief: {
        headline: 'Fake ref test',
        mode: 'causal',
        nodes: [{ id: 'n1', label: 'Ghost', kind: 'module', ref: { type: 'story', id: 'story-nonexistent' } }],
      },
    },
  });
  assert.equal(fakeAnchorRes.ok, false);
  assert.equal(fakeAnchorRes.error.code, 'NOT_FOUND');

  // Omitting visualBrief on conclude_stage synthesizes a zero-hallucination brief from real stories, deps & decisions
  const concluded = await f.mutate('conclude_stage', {
    stageId: scopeStage.id,
    summary: '确立契约与前端双交付项拓扑及核心决策',
    risks: ['窄屏视口需切换纵向流布局'],
    artifact: { kind: 'scope-brief', title: '范围基线文档', uri: 'inline:scope', content: 'Scope details' },
  });
  assert.equal(concluded.ok, true, JSON.stringify(concluded));
  const report = concluded.result.report;
  assert.ok(report.visualBrief);
  assert.equal(report.visualBrief.source, 'synthesized');
  assert.equal(report.visualBrief.mode, 'causal');
  assert.ok(report.visualBrief.nodes.some(n => n.kind === 'entry'));
  assert.ok(report.visualBrief.nodes.some(n => n.kind === 'outcome' && n.label.includes('范围基线文档')));
  assert.ok(report.visualBrief.nodes.some(n => n.kind === 'risk'));
  assert.equal(report.visualBrief.causalLinks.length, 1);
  assert.match(report.visualBrief.causalLinks[0].decision, /动态计算分层 DAG/);
  assert.ok(report.visualBrief.spine.length >= 2);
});

test('P0 UI: layoutVisualBriefGraph and StageVisualBriefCard render cyclic CJK+ASCII graphs without overlap in LR and TB', async () => {
  const clientSource = await readFile(new URL('../client.src.js', import.meta.url), 'utf8');
  const part = (start, end) => {
    const i = clientSource.indexOf(start);
    const j = clientSource.indexOf(end, i);
    assert.ok(i >= 0 && j > i, `Slice ${start} -> ${end} must exist`);
    return clientSource.slice(i, j);
  };
  const msgRaw = clientSource.match(/\/\* KEYSTONE_MESSAGES_START \*\/\s*([\s\S]*?)\s*\/\* KEYSTONE_MESSAGES_END \*\//)[1];
  const MESSAGES = JSON.parse(msgRaw);
  const helpers = part('    function vbCharUnits(', '    /* KEYSTONE_COCKPIT_HELPERS_END */');
  const cardCode = part('    function StageVisualBriefCard(', '    function EvidenceView(');

  const states = [true, 'LR', 'n2', 1];
  let idx = 0;
  const fakeReact = {
    Fragment: 'Fragment',
    useState: init => {
      const val = idx < states.length ? states[idx++] : (typeof init === 'function' ? init() : init);
      return [val, () => {}];
    },
    useId: () => 'vbtest',
  };
  const h = (type, props, ...children) => ({ type, props: props || {}, children: children.flat(Infinity).filter(Boolean) });

  const scope = runInNewContext(
    `const arr = v => Array.isArray(v) ? v : [];
     const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
     const shortId = s => String(s || '').slice(0, 8);
     const MESSAGES = ${JSON.stringify(MESSAGES)};
     ${helpers}
     ${cardCode}
     ({ layoutVisualBriefGraph, traceVisualBriefChain, StageVisualBriefCard })`,
    { React: fakeReact, h, Button: 'Button', window: { innerWidth: 1280 } },
  );

  const sampleBrief = {
    headline: '架构总览：语义契约校验 → 原生分层 SVG 导读台',
    mode: 'architecture',
    source: 'agent',
    nodes: [
      { id: 'n1', label: '契约输入 contracts.js', subtitle: 'visualBriefSchema 校验', lane: 'Host 内核', kind: 'entry' },
      { id: 'n2', label: '零幻觉合成器 visual-brief.js', subtitle: '聚合 Story / Task / Decision', lane: 'Host 内核', kind: 'module' },
      { id: 'n3', label: '宿主实跑门禁 verifier.js', subtitle: 'exit=0 · SHA-256', lane: 'Host 内核', kind: 'gate', status: 'passed' },
      { id: 'n4', label: 'StageVisualBriefCard', subtitle: 'LR/TB 自适应原生 SVG', lane: 'Client 工作台', kind: 'outcome', status: 'done' },
    ],
    edges: [
      { from: 'n1', to: 'n2', label: 'schema', kind: 'flow' },
      { from: 'n2', to: 'n4', label: 'report.visualBrief', kind: 'flow' },
      { from: 'n3', to: 'n2', label: 'guards', kind: 'guards' },
      { from: 'n4', to: 'n1', label: 'feedback', kind: 'causes' }, // intentional cycle
    ],
    causalLinks: [
      { why: '非代码阶段无 Git Diff', decision: '置顶渲染四层直观图解卡片', tradeoff: '增加轻量布局计算，零外部依赖', nodeIds: ['n2', 'n4'] },
    ],
    spine: [
      { step: '校验并固化汇报导读', detail: '阻断伪造锚点', nodeId: 'n2', anchors: [{ type: 'file', id: 'src/visual-brief.js', label: 'src/visual-brief.js' }] },
    ],
  };

  for (const direction of ['LR', 'TB']) {
    const laid = scope.layoutVisualBriefGraph(sampleBrief, { direction });
    assert.equal(laid.nodes.length, 4);
    for (let i = 0; i < laid.nodes.length; i++) {
      for (let j = i + 1; j < laid.nodes.length; j++) {
        const a = laid.nodes[i];
        const b = laid.nodes[j];
        const overlap = a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
        assert.equal(overlap, false, `Overlap detected in ${direction} between ${a.id} and ${b.id}`);
      }
    }
  }

  const vdom = scope.StageVisualBriefCard({
    brief: sampleBrief,
    req: { id: 'r1', stories: [], stages: [], tasks: [], artifacts: [] },
    onNavigate: () => {},
    t: k => MESSAGES[k]?.[1] || k,
  });
  const serialized = JSON.stringify(vdom);
  assert.match(serialized, /ks-vb-svg/);
  assert.match(serialized, /is-selected/);
  assert.match(serialized, /is-highlighted/);
  assert.match(serialized, /核心抉择与因果权衡/);
});

test('P1: scopes grammar, disjoint parallel co-writers in same Story worktree, team writeScopes, and zero-token scopeViolations bounce', async t => {
  assert.throws(() => normalizeScopePattern('../outside.js'), err => err.code === 'INVALID_INPUT');
  assert.throws(() => normalizeScopePattern('/abs/file.js'), err => err.code === 'INVALID_INPUT');
  assert.throws(() => normalizeScopePattern('.git/HEAD'), err => err.code === 'INVALID_INPUT');
  assert.equal(patternsOverlap('src/alpha/**', 'src/beta/**'), false);
  assert.equal(patternsOverlap('src/alpha', 'src/alpha/a.js'), true);
  assert.equal(matchesScopePattern('src/alpha/a.js', 'src/alpha'), true);
  assert.deepEqual(computeScopeViolations(['src/alpha/a.js', 'package.json'], {
    ownedPaths: ['src/alpha/**'],
    forbiddenPaths: ['package.json'],
  }), ['package.json']);
  assert.equal(canCoWriteSameCwd(
    { readOnly: false, ownedPaths: ['src/alpha/**'], forbiddenPaths: ['package.json'] },
    { readOnly: false, ownedPaths: ['src/beta/**'], forbiddenPaths: ['package.json'] },
  ), true);

  let activeWorkers = 0;
  let maxConcurrentWorkers = 0;
  let rogueAttemptCount = 0;
  let reviewCalls = 0;
  const barrier = { resolvers: [] };
  let gitChain = Promise.resolve();
  const withGitIndex = fn => { const p = gitChain.then(fn, fn); gitChain = p.catch(() => {}); return p; };

  const f = await fixture(t, {
    team: true,
    nativeShape: 'current',
    onStart: control => {
      void (async () => {
      const prompt = control.spec.prompt.map(p => p.text).join('\n');
      const cwd = control.spec.cwd;
      if (control.spec.label.startsWith('Keystone Review')) {
        reviewCalls++;
        assert.match(prompt, /path:line/);
        assert.match(prompt, /ownedPaths/);
        const ids = extractCriterionIds(prompt);
        control.finish({
          stopReason: 'completed',
          output: [{
            type: 'text',
            text: JSON.stringify({
              decision: 'accepted',
              summary: 'Verified disjoint changes and path:line claims.',
              checks: ids.map(criterionId => ({
                criterionId,
                result: 'passed',
                evidence: 'src/alpha/a.js:1 and src/beta/b.js:1 verified',
                reason: 'Within ownedPaths',
              })),
            }),
          }],
        });
        return;
      }

      if (prompt.includes('src/alpha/**') && !prompt.includes('越界测试任务')) {
        activeWorkers++;
        maxConcurrentWorkers = Math.max(maxConcurrentWorkers, activeWorkers);
        await new Promise(resolve => {
          const timer = setTimeout(resolve, 1500);
          const done = () => { clearTimeout(timer); resolve(); };
          barrier.resolvers.push(done);
          if (barrier.resolvers.length >= 2) barrier.resolvers.splice(0).forEach(fn => fn());
        });
        await writeFile(path.join(cwd, 'src', 'alpha', 'a.js'), 'export const a = 2;\n');
        await withGitIndex(async () => {
          await git(cwd, 'add', '--', 'src/alpha/a.js');
          await git(cwd, 'commit', '-m', 'feat: update alpha');
        });
        activeWorkers--;
        control.finish({ stopReason: 'completed', output: [{ type: 'text', text: 'Updated src/alpha/a.js:1' }] });
        return;
      }

      if (prompt.includes('src/beta/**')) {
        activeWorkers++;
        maxConcurrentWorkers = Math.max(maxConcurrentWorkers, activeWorkers);
        await new Promise(resolve => {
          const timer = setTimeout(resolve, 1500);
          const done = () => { clearTimeout(timer); resolve(); };
          barrier.resolvers.push(done);
          if (barrier.resolvers.length >= 2) barrier.resolvers.splice(0).forEach(fn => fn());
        });
        // Wait briefly so alpha settles first, testing multi-writer workspace.head fast-forward ancestry!
        await new Promise(r => setTimeout(r, 40));
        await writeFile(path.join(cwd, 'src', 'beta', 'b.js'), 'export const b = 2;\n');
        await withGitIndex(async () => {
          await git(cwd, 'add', '--', 'src/beta/b.js');
          await git(cwd, 'commit', '-m', 'feat: update beta');
        });
        activeWorkers--;
        control.finish({ stopReason: 'completed', output: [{ type: 'text', text: 'Updated src/beta/b.js:1' }] });
        return;
      }

      // Rogue task test: 1st attempt touches forbidden package.json; 2nd attempt respects scope!
      rogueAttemptCount++;
      if (rogueAttemptCount === 1) {
        await writeFile(path.join(cwd, 'package.json'), '{"name":"rogue","version":"9.9.9"}\n');
        control.finish({ stopReason: 'completed', output: [{ type: 'text', text: 'Touched package.json' }] });
      } else {
        assert.match(prompt, /scopeViolations/);
        await git(cwd, 'checkout', '--', 'package.json');
        await writeFile(path.join(cwd, 'src', 'alpha', 'extra.js'), 'export const ok = true;\n');
        await git(cwd, 'add', '--', 'src/alpha/extra.js');
        await git(cwd, 'commit', '-m', 'feat: clean scoped change');
        control.finish({ stopReason: 'completed', output: [{ type: 'text', text: 'Fixed in src/alpha/extra.js:1' }] });
      }
      })();
    },
  });

  await initRepo(f.root);
  await f.create({
    policy: { mode: 'autonomous', checkpoints: [] },
    delivery: { kind: 'review_branch', target: 'main' },
  });
  const story = (await f.mutate('add_story', {
    ...scopeData('并发分片与边界保护'),
    forbiddenPaths: ['package.json'],
  })).result.entity;

  let req = await f.read();
  const scopeStg = req.stages.find(s => s.stageKey === 'scope');
  await f.mutate('start_stage', { stageId: scopeStg.id });
  await f.mutate('conclude_stage', {
    stageId: scopeStg.id,
    summary: 'Scope ready',
    artifact: { kind: 'scope-brief', title: 'Scope', uri: 'inline:s', content: 'Scope' },
  });
  req = await f.read();
  await f.mutate('skip_stage', { stageId: req.stages.find(s => s.stageKey === 'design').id, reason: 'Direct impl' });

  req = await f.read();
  const implStg = req.stages.find(s => s.storyId === story.id && s.stageKey === 'implementation');
  await f.mutate('provision_workspace', { storyId: story.id });
  await f.mutate('start_stage', { stageId: implStg.id });

  const tAlpha = (await f.mutate('add_task', {
    ...scopeData('改造 Alpha 模块'),
    ownedPaths: ['src/alpha/**'],
    stageId: implStg.id, inputs: 'src/alpha/a.js', outputs: 'src/alpha/a.js', assignee: 'w-alpha', readOnly: false,
  })).result.entity;
  const tBeta = (await f.mutate('add_task', {
    ...scopeData('改造 Beta 模块'),
    ownedPaths: ['src/beta/**'],
    stageId: implStg.id, inputs: 'src/beta/b.js', outputs: 'src/beta/b.js', assignee: 'w-beta', readOnly: false,
  })).result.entity;

  const parallelRun = await f.raw({
    type: 'run', action: 'autopilot', requirementId: f.requirementId,
    data: { storyId: story.id, mode: 'until_checkpoint' },
  }, 'agent');
  assert.equal(parallelRun.ok, true, JSON.stringify(parallelRun));
  assert.equal(maxConcurrentWorkers, 2, 'Disjoint ownedPaths tasks in the same Story worktree must run concurrently');
  // Verify DSH agentTeams received writeScopes
  const createdTeams = f.teamCalls.filter(c => c.action === 'create');
  assert.ok(createdTeams.some(c => JSON.stringify(c.request?.writeScopes) === JSON.stringify(['src/alpha/**'])));
  assert.ok(createdTeams.some(c => JSON.stringify(c.request?.writeScopes) === JSON.stringify(['src/beta/**'])));

  req = await f.read();
  assert.equal(req.tasks.find(x => x.id === tAlpha.id).status, 'accepted');
  assert.equal(req.tasks.find(x => x.id === tBeta.id).status, 'accepted');

  // Now reopen implementation or add a 3rd task in a new Story/reopened stage to test zero-token scopeViolations bounce!
  await f.mutate('reopen_stage', { stageId: implStg.id, reason: 'Add scoped task to test violation gate' });
  await f.mutate('acknowledge_task', { taskId: tAlpha.id, reason: 'Keep' });
  await f.mutate('acknowledge_task', { taskId: tBeta.id, reason: 'Keep' });
  await f.mutate('cancel_task', { taskId: tAlpha.id, reason: 'Already tested' });
  await f.mutate('cancel_task', { taskId: tBeta.id, reason: 'Already tested' });

  const reviewBeforeRogue = reviewCalls;
  await f.mutate('add_task', {
    ...scopeData('越界测试任务'),
    ownedPaths: ['src/alpha/**'],
    stageId: implStg.id, inputs: 'src/alpha', outputs: 'src/alpha/extra.js', assignee: 'w-rogue', readOnly: false,
  });

  const rogueRun = await f.raw({
    type: 'run', action: 'autopilot', requirementId: f.requirementId,
    data: { storyId: story.id, maxRetries: 2 },
  }, 'agent');
  assert.equal(rogueRun.ok, true, JSON.stringify(rogueRun));
  assert.equal(rogueAttemptCount, 2, 'Rogue attempt #1 bounced automatically and attempt #2 succeeded');
  assert.equal(reviewCalls - reviewBeforeRogue, 1, 'Attempt #1 was bounced with ZERO Diff Reviewer LLM calls!');
  assert.ok(rogueRun.result.conductor.trace.some(tr => tr.kind === 'task_scope_violation_rejected'));
});

test('P2 & P3: heterogeneous workerSeat/reviewerSeat + native outputSchema + scaffold_audit parallel probes + multimodal blocks', async t => {
  assert.equal(eventType('scaffold_audit'), 'stage.audit_scaffolded');
  const activationSpecs = [];

  const f = await fixture(t, {
    workflow: true,
    nativeShape: 'current',
    onStart: async control => {
      activationSpecs.push(control.spec);
      const promptText = control.spec.prompt.filter(b => b.type === 'text').map(b => b.text).join('\n');
      if (control.spec.label.startsWith('Keystone Review')) {
        const ids = extractCriterionIds(promptText);
        // Return structured payload directly WITHOUT text JSON fences to test native outputSchema path!
        control.finish({
          stopReason: 'completed',
          output: [],
          structured: {
            decision: 'accepted',
            summary: 'Structured schema review passed.',
            checks: ids.map(criterionId => ({
              criterionId,
              result: 'passed',
              evidence: 'package.json:1 verified; latency not measured',
              reason: 'Meets audit rules',
            })),
          },
        });
        return;
      }
      // Return both text and a non-text multimodal block!
      control.finish({
        stopReason: 'completed',
        output: [
          { type: 'text', text: 'Entrypoint at index.js:1; throughput not measured.' },
          { type: 'image', mimeType: 'image/png', uri: 'file:///tmp/arch.png', data: 'aGVsbG8=' },
        ],
      });
    },
  });
  f.spawn.capabilities.multimodalPrompt = true;

  await f.create({
    policy: { mode: 'selected_stages', checkpoints: ['scope'] },
    delivery: { kind: 'documents', target: 'docs/report.md' },
  });
  let req = await f.read();
  const scopeStg = req.stages.find(s => s.stageKey === 'scope');
  await f.mutate('start_stage', { stageId: scopeStg.id });

  const scaffolded = await f.mutate('scaffold_audit', { stageId: scopeStg.id });
  assert.equal(scaffolded.ok, true, JSON.stringify(scaffolded));
  assert.equal(scaffolded.result.tasks.length, 3);
  assert.ok(scaffolded.result.tasks.every(tk => tk.readOnly === true && tk.auditTrack === true));

  // Duplicate scaffold_audit in the same stage iteration is rejected
  const dup = await f.raw({ type: 'mutate', action: 'scaffold_audit', requirementId: f.requirementId, expectedRevision: (await f.read()).revision, requestId: 'dup-scaffold-1', data: { stageId: scopeStg.id } }, 'agent');
  assert.equal(dup.ok, false);
  assert.equal(dup.error.code, 'INVALID_INPUT');

  // Register a scope-brief & design-render artifact on first audit task to test multimodal forwarding + stage exit
  const firstTask = scaffolded.result.tasks[0];
  const secondTask = scaffolded.result.tasks[1];
  const validSvgPath = path.join(f.root, 'topology-render.svg');
  await writeFile(validSvgPath, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 40"></svg>\n');
  await f.mutate('register_artifact', {
    stageId: scopeStg.id,
    kind: 'scope-brief',
    title: '摸底范围基线',
    uri: 'inline:scope-brief',
    content: 'Initial scope brief',
  });
  const srcDesign = (await f.mutate('register_artifact', {
    stageId: scopeStg.id,
    taskId: firstTask.id,
    kind: 'design',
    title: '拓扑草图源',
    uri: 'inline:mermaid',
    designFormat: 'svg',
    designSource: '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
  })).result.entity;
  await f.mutate('register_artifact', {
    stageId: scopeStg.id,
    taskId: firstTask.id,
    kind: 'design-render',
    title: '拓扑渲染图',
    uri: pathToFileURL(validSvgPath).href,
    designFormat: 'svg',
    designRenderOf: srcDesign.id,
  });
  const outOfBoundsDesign = (await f.mutate('register_artifact', {
    stageId: scopeStg.id,
    taskId: secondTask.id,
    kind: 'design',
    title: '越界路径探测源',
    uri: 'inline:oob',
    designFormat: 'svg',
    designSource: '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
  })).result.entity;
  await f.mutate('register_artifact', {
    stageId: scopeStg.id,
    taskId: secondTask.id,
    kind: 'design-render',
    title: '越界外部文件引用',
    uri: 'file:///etc/hosts',
    designFormat: 'svg',
    designRenderOf: outOfBoundsDesign.id,
  });

  const runRes = await f.raw({
    type: 'run',
    action: 'autopilot',
    requirementId: f.requirementId,
    data: {
      workerSeat: { agentPreset: 'fast-worker', model: 'hydrogen-fast', thinkingLevel: 'medium' },
      reviewerSeat: { agentPreset: 'strict-verifier', model: 'neon-verifier', thinkingLevel: 'high' },
    },
  }, 'agent');

  assert.equal(runRes.ok, true, JSON.stringify(runRes));
  assert.equal(runRes.result.conductor.stopReason, 'waiting_checkpoint', runRes.result.conductor.message);
  assert.ok(runRes.result.conductor.checkpointPacket?.visualBrief);

  const workerSpecs = activationSpecs.filter(s => !s.label.startsWith('Keystone Review'));
  const reviewerSpecs = activationSpecs.filter(s => s.label.startsWith('Keystone Review'));
  assert.equal(workerSpecs.length, 3);
  assert.equal(reviewerSpecs.length, 3);

  // Verify heterogeneous seats & outputSchema were passed cleanly!
  assert.equal(workerSpecs[0].agentPreset, 'fast-worker');
  assert.deepEqual(workerSpecs[0].agentOptions, { model: 'hydrogen-fast', reasoningEffort: 'medium', thinkingLevel: 'medium' });
  assert.equal(reviewerSpecs[0].agentPreset, 'strict-verifier');
  assert.deepEqual(reviewerSpecs[0].agentOptions, { model: 'neon-verifier', reasoningEffort: 'high', thinkingLevel: 'high' });
  assert.ok(reviewerSpecs[0].outputSchema);
  // First task had a design-render artifact -> verify multimodal resource_link block was forwarded!
  const firstTaskReview = reviewerSpecs.find(s => s.label === `Keystone Review ${firstTask.id}`);
  assert.ok(firstTaskReview.prompt.some(b => b.type === 'resource_link' && b.mimeType === 'image/svg+xml'));
  const secondTaskReview = reviewerSpecs.find(s => s.label === `Keystone Review ${secondTask.id}`);
  assert.equal(secondTaskReview.prompt.some(b => b.type === 'resource_link'), false, 'Out-of-workspace file:///etc/hosts must NEVER be forwarded');

  req = await f.read();
  assert.ok(req.attempts.every(a => a.delegationReason === 'workflow-seat-override'));
  assert.ok(req.attempts.every(a => a.outputMeta?.mediaBlocks?.length === 1 && a.outputMeta.mediaBlocks[0].type === 'image'));
});

test('Iteration 2 Adversarial Regression: git mv rename, committed violation retry + reset, readOnly write guard, checkpoint refresh, and emoji wrap', async t => {
  // 1. Verify vbWrapLines surrogate-pair safety on astral emoji
  const clientSrc = await readFile(new URL('../client.src.js', import.meta.url), 'utf8');
  const startVb = clientSrc.indexOf('    function vbCharUnits(');
  const endVb = clientSrc.indexOf('    function layoutVisualBriefGraph(', startVb);
  const vbWrapLines = new Function(clientSrc.slice(startVb, endVb) + '\nreturn vbWrapLines;')();
  const wrappedEmoji = vbWrapLines('一二三四五六七八九十🚀 二二三四五六七八九十🚀 额外超长内容触发截断', 11, 2);
  assert.equal(wrappedEmoji.length, 2);
  assert.equal(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(wrappedEmoji.join('')), false, 'No lone UTF-16 surrogates');

  // 2. Verify git mv rename source detection, committed violation lazy retry rejection, git reset --hard recovery, and structured: {} fallback
  let attemptSeq = 0;
  let initialWorktreeHead = null;
  const f = await fixture(t, {
    nativeShape: 'current',
    onStart: control => {
      void (async () => {
        const prompt = control.spec.prompt.filter(b => b.type === 'text').map(b => b.text).join('\n');
        const cwd = control.spec.cwd;
        if (control.spec.label.startsWith('Keystone Review')) {
          const ids = extractCriterionIds(prompt);
          // Return invalid empty structured: {} PLUS valid text JSON to verify fallback!
          control.finish({
            stopReason: 'completed',
            structured: {},
            output: [{
              type: 'text',
              text: JSON.stringify({
                decision: 'accepted',
                summary: 'Fallback parser verified clean commit after reset.',
                checks: ids.map(criterionId => ({
                  criterionId,
                  result: 'passed',
                  evidence: 'src/alpha/clean.js:1 verified',
                  reason: 'Clean after reset',
                })),
              }),
            }],
          });
          return;
        }
        if (prompt.includes('只读探针越界写测试')) {
          await writeFile(path.join(cwd, 'rogue-readonly.txt'), 'forbidden write in readOnly task\n');
          control.finish({ stopReason: 'completed', output: [{ type: 'text', text: 'Wrote file in readOnly' }] });
          return;
        }
        attemptSeq++;
        if (attemptSeq === 1) {
          // Attempt 1: git mv forbidden package.json into owned src/alpha/ and commit!
          initialWorktreeHead = (await git(cwd, 'rev-parse', 'HEAD')).trim();
          await git(cwd, 'mv', 'package.json', 'src/alpha/moved-pkg.json');
          await git(cwd, 'commit', '-m', 'rogue rename commit');
          control.finish({ stopReason: 'completed', output: [{ type: 'text', text: 'Moved package.json' }] });
        } else if (attemptSeq === 2) {
          // Attempt 2: lazy retry! Does NOT revert package.json rename, only adds src/alpha/clean.js and commits!
          await writeFile(path.join(cwd, 'src', 'alpha', 'clean.js'), 'export const c = 1;\n');
          await git(cwd, 'add', '--', 'src/alpha/clean.js');
          await git(cwd, 'commit', '-m', 'lazy commit leaving rogue rename');
          control.finish({ stopReason: 'completed', output: [{ type: 'text', text: 'Lazy retry' }] });
        } else {
          // Attempt 3: proper git reset --hard back to initialWorktreeHead + clean scoped commit!
          await git(cwd, 'reset', '--hard', initialWorktreeHead);
          await writeFile(path.join(cwd, 'src', 'alpha', 'clean.js'), 'export const clean = true;\n');
          await git(cwd, 'add', '--', 'src/alpha/clean.js');
          await git(cwd, 'commit', '-m', 'clean scoped commit');
          control.finish({ stopReason: 'completed', output: [{ type: 'text', text: 'Clean src/alpha/clean.js:1' }] });
        }
      })();
    },
  });

  await initRepo(f.root);
  await f.create({
    policy: { mode: 'selected_stages', checkpoints: ['scope'] },
    delivery: { kind: 'review_branch', target: 'main' },
  });
  let req = await f.read();
  const scopeStg = req.stages.find(st => st.stageKey === 'scope');
  await f.mutate('start_stage', { stageId: scopeStg.id });
  await f.mutate('conclude_stage', {
    stageId: scopeStg.id,
    summary: 'Initial scope v1',
    artifact: { kind: 'scope-brief', title: 'Scope v1', uri: 'inline:s1', content: 'v1' },
  });

  // Pause autopilot at scope waiting_confirmation, then update report via report_stage and verify checkpoint & conductor packet sync!
  const waitRun = await f.raw({ type: 'run', action: 'autopilot', requirementId: f.requirementId, data: {} }, 'agent');
  assert.equal(waitRun.result.conductor.stopReason, 'waiting_checkpoint');
  await f.mutate('report_stage', {
    stageId: scopeStg.id,
    summary: 'Updated scope v2',
    results: 'Updated scope v2 results',
    visualBrief: {
      headline: 'Updated headline v2',
      mode: 'architecture',
      nodes: [{ id: 'n1', label: 'Updated Scope Node', kind: 'outcome' }],
      edges: [],
    },
  });
  const statusQuery = await f.raw({ type: 'query', view: 'conductor', requirementId: f.requirementId }, 'agent');
  assert.equal(statusQuery.result.conductor.checkpointPacket.visualBrief.headline, 'Updated headline v2');
  req = await f.read();
  const pendingCp = req.checkpoints.find(cp => cp.stageId === scopeStg.id && cp.decision === 'pending');
  assert.equal(pendingCp.reportId, req.stages.find(st => st.id === scopeStg.id).reportId);

  // Approve scope checkpoint as user
  await f.mutate('checkpoint_decide', { checkpointId: pendingCp.id, reportId: pendingCp.reportId, reportVersion: pendingCp.reportVersion, decision: 'approved', reason: 'LGTM' }, 'user');
  req = await f.read();
  await f.mutate('skip_stage', { stageId: req.stages.find(st => st.stageKey === 'design').id, reason: 'Skip design' });

  const story = (await f.mutate('add_story', {
    ...scopeData('对抗回归验证'),
    forbiddenPaths: ['package.json'],
  })).result.entity;
  await f.mutate('provision_workspace', { storyId: story.id });
  req = await f.read();
  const implStg = req.stages.find(st => st.storyId === story.id && st.stageKey === 'implementation');
  await f.mutate('start_stage', { stageId: implStg.id });

  // First test readOnly task write violation
  const roTask = (await f.mutate('add_task', {
    ...scopeData('只读探针越界写测试'),
    stageId: implStg.id, inputs: 'src', outputs: 'report', assignee: 'ro-probe', readOnly: true,
  })).result.entity;
  const roRun = await f.raw({
    type: 'run', action: 'autopilot', requirementId: f.requirementId,
    data: { storyId: story.id, maxRetries: 0 },
  }, 'agent');
  assert.equal(roRun.result.conductor.stopReason, 'scope_violation', 'readOnly task writing a file must trigger scope_violation');
  await git((await f.read()).workspaces[0].path, 'clean', '-fd');
  await f.mutate('cancel_task', { taskId: roTask.id, reason: 'Done testing readOnly guard' });

  // Now test git mv rename -> lazy retry -> git reset --hard clean recovery!
  const mvTask = (await f.mutate('add_task', {
    ...scopeData('重命名与重置恢复测试'),
    ownedPaths: ['src/alpha/**'],
    stageId: implStg.id, inputs: 'src/alpha', outputs: 'src/alpha/clean.js', assignee: 'w-mv', readOnly: false,
  })).result.entity;

  const mvRun = await f.raw({
    type: 'run', action: 'autopilot', requirementId: f.requirementId,
    data: { storyId: story.id, maxRetries: 3 },
  }, 'agent');
  assert.equal(mvRun.ok, true, JSON.stringify(mvRun));
  assert.equal(attemptSeq, 3, 'Attempt 1 (git mv) and Attempt 2 (lazy retry) must both bounce; Attempt 3 (git reset --hard + clean commit) must pass!');
  req = await f.read();
  assert.equal(req.tasks.find(x => x.id === mvTask.id).status, 'accepted');
  assert.equal(req.workspaces[0].head, req.attempts.at(-1).gitSnapshot.currentHead);
});

test('v0.9.1 Regression: non-leader user pause, atomic cancel_requirement + archive, and DSH hostCatalog + cross-provider seat hydration', async t => {
  assert.equal(eventType('cancel_requirement', { archive: false }), 'requirement.cancelled');
  assert.equal(eventType('cancel_requirement', { archive: true }), 'requirement.cancelled_and_archived');

  const activationSpecs = [];
  const f = await fixture(t, {
    nativeShape: 'current',
    onStart: async control => {
      activationSpecs.push(control.spec);
      control.finish({ stopReason: 'completed', output: [{ type: 'text', text: 'done' }] });
    },
  });

  // Mount mock DSH llm, agentPresets, and agentDefaultModel onto service.ctx
  const mockLlm = {
    listProviders: () => [
      { id: 'deepseek', name: 'DeepSeek' },
      { id: 'anthropic', name: 'Anthropic' },
    ],
    listModels: async providerId => providerId === 'deepseek'
      ? [{ id: 'deepseek-chat', name: 'DeepSeek V3' }, { id: 'deepseek-reasoner', name: 'DeepSeek R1' }]
      : [{ id: 'claude-sonnet-4-5', name: 'Claude Sonnet 4.5' }],
    resolveModelInfo: async (providerId, modelId) => modelId === 'deepseek-reasoner'
      ? { reasoning: { defaultEffort: 'high', efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }, { id: 'max', name: 'Max' }] } }
      : { reasoning: null },
  };
  const mockPresets = {
    defaultId: 'coder',
    list: async () => [
      { id: 'coder', name: 'Default Coder', description: 'Main coding preset' },
      { id: 'auditor', name: 'Diff Auditor', description: 'Strict verifier' },
      { id: 'broken-preset', name: 'Broken', broken: true },
    ],
  };
  const mockDefaultModel = {
    currentSelection: () => ({ provider: 'deepseek', model: 'deepseek-chat' }),
  };
  const prevGet = f.service.ctx.get?.bind(f.service.ctx);
  f.service.ctx.get = name => {
    if (name === 'llm') return mockLlm;
    if (name === 'agentPresets') return mockPresets;
    if (name === 'agentDefaultModel') return mockDefaultModel;
    return prevGet ? prevGet(name) : undefined;
  };

  // 1. Verify hostCatalog() enumerates providers, models, reasoning efforts, defaultModel, and non-broken presets
  const catalog = await f.service.hostCatalog();
  assert.equal(catalog.providers.length, 2);
  assert.equal(catalog.providers[0].models.length, 2);
  assert.deepEqual(catalog.providers[0].models[1].reasoning, {
    defaultEffort: 'high',
    efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }, { id: 'max', name: 'Max' }],
  });
  assert.equal(catalog.presets.length, 2, 'Broken presets are filtered out');
  assert.equal(catalog.presets[0].isDefault, true);
  assert.deepEqual(catalog.defaultModel, { provider: 'deepseek', model: 'deepseek-chat' });

  // 2. Verify hydrateSeatProvider resolves cross-provider model ('claude-sonnet-4-5' -> provider 'anthropic') & custom effort 'max'
  const { task } = await f.readyTask();
  let req = await f.read();
  const dispatchRes = await f.raw({
    type: 'run', action: 'dispatch', requirementId: f.requirementId,
    expectedRevision: req.revision, requestId: 'dispatch-cross-provider',
    data: { taskId: task.id, seat: { agentPreset: 'auditor', model: 'claude-sonnet-4-5', thinkingLevel: 'max' } },
  }, 'agent');
  assert.equal(dispatchRes.ok, true, JSON.stringify(dispatchRes));
  await new Promise(r => setTimeout(r, 40));
  assert.equal(activationSpecs.length, 1);
  assert.equal(activationSpecs[0].agentPreset, 'auditor');
  assert.deepEqual(activationSpecs[0].agentOptions, {
    provider: 'anthropic',
    model: 'claude-sonnet-4-5',
    reasoningEffort: 'max',
    thinkingLevel: 'max',
  });

  // 3. Verify non-leader session capabilities & user commands for set_paused and cancel_requirement (with archive: true)
  const bystander = {
    id: 'bystander-root-session',
    status: 'idle',
    session: { header: { id: 'bystander-root-session', cwd: f.root }, cwd: f.root },
  };
  f.agents.set(bystander.id, bystander);

  const viewFromBystander = await f.raw({ type: 'query', view: 'requirement', requirementId: f.requirementId }, 'agent', bystander);
  assert.equal(viewFromBystander.capabilities.canMutate, false);
  assert.equal(viewFromBystander.capabilities.canPause, true, 'Non-leader session can pause active project via user command');
  assert.equal(viewFromBystander.capabilities.canCancel, true, 'Non-leader session can cancel/archive idle active project via user command');

  // Agent channel from bystander must still be rejected with NOT_LEADER
  const forgedPause = await f.raw({
    type: 'mutate', action: 'set_paused', requirementId: f.requirementId,
    expectedRevision: viewFromBystander.revision, requestId: 'forged-pause',
    data: { paused: true, reason: 'Agent spoof' },
  }, 'agent', bystander);
  assert.equal(forgedPause.ok, false);
  assert.equal(forgedPause.error.code, 'NOT_LEADER');

  // Real user command from bystander succeeds in pausing AND resuming!
  const pauseCmd = await f.service.command({
    agent: bystander, commandId: 'cmd-pause-1', signal: new AbortController().signal,
    rawInput: JSON.stringify({
      type: 'mutate', action: 'set_paused', requirementId: f.requirementId,
      expectedRevision: viewFromBystander.revision, requestId: 'user-pause-1',
      data: { paused: true, reason: '等待外部依赖确认' },
    }),
  });
  const pausedEnv = JSON.parse(pauseCmd.text);
  assert.equal(pausedEnv.ok, true, pauseCmd.text);
  assert.equal(pausedEnv.result.requirement.status, 'paused');

  // One-step cancel & archive from bystander session on the paused project!
  const cancelArchiveCmd = await f.service.command({
    agent: bystander, commandId: 'cmd-cancel-archive-1', signal: new AbortController().signal,
    rawInput: JSON.stringify({
      type: 'mutate', action: 'cancel_requirement', requirementId: f.requirementId,
      expectedRevision: pausedEnv.revision, requestId: 'user-cancel-archive-1',
      data: { archive: true, reason: '测试工程验证完毕，直接归档' },
    }),
  });
  const archivedEnv = JSON.parse(cancelArchiveCmd.text);
  assert.equal(archivedEnv.ok, true, cancelArchiveCmd.text);
  assert.equal(archivedEnv.result.requirement.status, 'cancelled');
  assert.equal(typeof archivedEnv.result.requirement.archive?.archivedAt, 'string');
  assert.equal(archivedEnv.result.requirement.archive?.archivedBy, bystander.id);
  assert.equal(archivedEnv.capabilities.archived, true);
  assert.equal(archivedEnv.capabilities.canUnarchive, true);
});

test('v0.9.1 UI Regression: actionPermitted non-leader pause/cancel & SettingsPage selectable DSH model/preset dropdowns', async () => {
  const { runInNewContext } = await import('node:vm');
  const clientSrc = await readFile(new URL('../client.src.js', import.meta.url), 'utf8');

  // 1. Verify actionPermitted and rpc userOnly routing for set_paused and cancel_requirement
  assert.ok(clientSrc.includes("['checkpoint_decide', 'transfer_leader', 'set_archived', 'set_paused', 'cancel_requirement'].includes(payload.action)"));
  const permStart = clientSrc.indexOf('    function actionPermitted(');
  const permEnd = clientSrc.indexOf('    function useWorkbench(', permStart);
  const { actionPermitted } = runInNewContext(clientSrc.slice(permStart, permEnd) + '\n({ actionPermitted })');

  const nonLeaderCap = { canMutate: false, canPause: true, canCancel: true, canDecide: true, canTransfer: true };
  assert.equal(actionPermitted(nonLeaderCap, 'set_paused', { paused: true }, { status: 'active' }), true);
  assert.equal(actionPermitted(nonLeaderCap, 'set_paused', { paused: false }, { status: 'paused' }), true);
  assert.equal(actionPermitted(nonLeaderCap, 'cancel_requirement', { archive: true }, { status: 'active' }), true);
  assert.equal(actionPermitted(nonLeaderCap, 'cancel_requirement', { archive: false }, { status: 'paused' }), true);
  assert.equal(actionPermitted(nonLeaderCap, 'cancel_requirement', { archive: true }, { status: 'delivered' }), false);
  assert.equal(actionPermitted({ ...nonLeaderCap, canCancel: false }, 'cancel_requirement', { archive: true }, { status: 'active' }), false, 'Busy attempts disable cancel_requirement');

  // 2. Verify SettingsPage renders <select> + <optgroup> for DSH providers, models, presets, and dynamic reasoning efforts
  const seatStart = clientSrc.indexOf('    function seatEntryOf(');
  const seatEnd = clientSrc.indexOf('    function LegacyImport(', seatStart);
  const h = (type, props, ...children) => ({ type, props: props || {}, children: children.flat(Infinity).filter(v => v !== false && v !== null && v !== undefined) });
  const mockCatalogState = {
    status: 'ready',
    providers: [
      {
        id: 'deepseek',
        name: 'DeepSeek',
        models: [
          { id: 'deepseek-chat', name: 'DeepSeek V3' },
          { id: 'deepseek-reasoner', name: 'DeepSeek R1', reasoning: { defaultEffort: 'high', efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }, { id: 'max', name: 'Max' }] } },
        ],
      },
      {
        id: 'anthropic',
        name: 'Anthropic',
        models: [{ id: 'claude-sonnet-4-5', name: 'Claude Sonnet 4.5' }],
      },
    ],
    presets: [
      { id: 'coder', name: 'Default Coder', isDefault: true },
      { id: 'reviewer-pro', name: 'Strict Reviewer', isDefault: false },
    ],
    defaultModel: { provider: 'deepseek', model: 'deepseek-chat' },
  };
  let stateCall = 0;
  const fakeStates = [
    // useHostCatalog runs first: catalog, reloadSeq
    mockCatalogState, 0,
    // SettingsPage: draft, baseRevision, dirty, busy, notice, error
    {
      appearance: { defaultView: 'board', density: 'comfortable' },
      archive: { cleanup: false, retentionDays: 30 },
      seats: {
        worker: { agentPreset: 'coder', provider: 'deepseek', model: 'deepseek-reasoner', thinkingLevel: 'max' },
        reviewer: { agentPreset: 'reviewer-pro', provider: 'anthropic', model: 'claude-sonnet-4-5', thinkingLevel: 'high' },
      },
    },
    1, false, false, null, null,
  ];
  const fakeReact = {
    useState: init => {
      const i = stateCall++;
      if (i < fakeStates.length) return [fakeStates[i], () => {}];
      return [typeof init === 'function' ? init() : init, () => {}];
    },
    useEffect: () => {},
    useCallback: fn => fn,
    useId: () => 'ks-test',
  };
  const { SettingsPage, serializeSeatEntry } = runInNewContext(
    `const arr = v => Array.isArray(v) ? v : [];
     const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
     const appearanceOf = v => v || { defaultView: 'board', density: 'comfortable' };
     const archiveOf = v => v || { cleanup: false, retentionDays: 30 };
     const useT = () => (k, p) => k + (p ? JSON.stringify(p) : '');
     const usePreferences = () => ({ status: 'ready', writable: true, revision: 1, value: {} });
     const IconButton = 'IconButton', Button = 'Button', Glyph = 'Glyph', Note = 'Note', ErrorBox = 'ErrorBox', CSS = '', WORKBENCH_CSS = '';
     ${clientSrc.slice(seatStart, seatEnd)}
     ({ SettingsPage, serializeSeatEntry })`,
    { React: fakeReact, h }
  );

  assert.deepEqual(
    { ...serializeSeatEntry({ agentPreset: 'coder', provider: 'deepseek', model: 'deepseek-reasoner', thinkingLevel: 'max' }) },
    { agentPreset: 'coder', provider: 'deepseek', model: 'deepseek-reasoner', thinkingLevel: 'max' }
  );

  const tree = SettingsPage({ ctx: {}, preferences: {}, onClose: () => {} });
  const collect = (node, out = []) => {
    if (!node || typeof node !== 'object') return out;
    out.push(node);
    for (const c of node.children || []) collect(c, out);
    return out;
  };
  const allNodes = collect(tree);
  const selects = allNodes.filter(n => n.type === 'select');
  // 2 appearance selects + 6 seat selects (worker preset/model/thinking + reviewer preset/model/thinking) = 8 selects!
  assert.equal(selects.length, 23, 'All Swarm top + 5-role roster seat inputs are <select> dropdowns');
  const workerModelSelect = selects.find(s => s.props.id === 'ks-test-worker-model');
  assert.equal(workerModelSelect.props.value, 'deepseek\ndeepseek-reasoner');
  const optgroups = collect(workerModelSelect).filter(n => n.type === 'optgroup');
  assert.deepEqual(optgroups.map(g => g.props.label), ['DeepSeek', 'Anthropic']);
  const workerThinkingSelect = selects.find(s => s.props.id === 'ks-test-worker-thinking');
  const workerEffortValues = collect(workerThinkingSelect).filter(n => n.type === 'option').map(o => o.props.value);
  assert.deepEqual(workerEffortValues, ['', 'low', 'high', 'max'], 'Dynamic reasoning efforts from resolveModelInfo are rendered');
});
