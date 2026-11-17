#!/usr/bin/env node
// Real-mouse regression for the Insight dependency graph.
// Requires agent-browser plus a running DSH page with a project that has an Insight graph.
// Usage: KEYSTONE_BROWSER_URL=http://127.0.0.1:3080 node test/browser/insight-graph-click.mjs
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const outDir = process.env.KEYSTONE_BROWSER_OUT || '.cache/browser-graph-click';
const waitMs = Number(process.env.KEYSTONE_BROWSER_WAIT_MS || 800);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
mkdirSync(outDir, { recursive: true });

function run(args) {
  const result = spawnSync('agent-browser', args, { encoding: 'utf8', timeout: 120_000 });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`agent-browser ${args.join(' ')} failed (${result.status}): ${result.stderr || result.stdout}`);
  return result.stdout.trim();
}

function evaluate(expression) {
  const output = run(['--json', 'eval', expression]);
  let parsed;
  try { parsed = JSON.parse(output); } catch { throw new Error(`agent-browser eval returned non-JSON: ${output.slice(0, 500)}`); }
  if (parsed.error || parsed.data?.error) throw new Error(parsed.error || parsed.data.error);
  return parsed.data?.result ?? parsed.result;
}

function evalValue(expression) {
  return evaluate(expression);
}

async function waitFor(expression, timeout = 30_000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    try { if (evalValue(expression)) return true; } catch { /* Page may still be loading. */ }
    await sleep(250);
  }
  return false;
}

const clickExpression = texts => `(()=>{
  const wanted = ${JSON.stringify(texts)};
  const nodes = [...document.querySelectorAll('button,summary,[role=button],.ks-card-title,.ks-tab,.ks-subtab')];
  const el = nodes.find(node => node.offsetParent !== null && wanted.includes((node.textContent || '').trim()));
  if (!el) return { clicked: false, available: nodes.filter(n => n.offsetParent !== null).map(n => (n.textContent || '').trim()).filter(Boolean).slice(0, 40) };
  el.scrollIntoView({ block: 'center' });
  el.click();
  return { clicked: true, text: (el.textContent || '').trim() };
})()`;

async function click(texts) {
  const result = evalValue(clickExpression(texts));
  if (!result?.clicked) throw new Error(`could not click ${JSON.stringify(texts)}; available: ${JSON.stringify(result?.available)}`);
  await sleep(400);
  return result;
}

async function main() {
  if (process.env.KEYSTONE_BROWSER_URL && process.env.KEYSTONE_BROWSER_REUSE !== '1') {
    run(['open', process.env.KEYSTONE_BROWSER_URL]);
    await sleep(2500);
    evalValue('window.dispatchEvent(new Event("online"))');
    evalValue(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>['Continue','继续','Close','关闭'].includes((x.textContent||'').trim())); if(b){b.click();return true;} return false;})()`);
    await sleep(500);
    const sessionTitle = process.env.KEYSTONE_BROWSER_SESSION_TITLE;
    if (sessionTitle) {
      evalValue(`(()=>{const el=[...document.querySelectorAll('treeitem')].find(x=>(x.textContent||'').includes(${JSON.stringify(sessionTitle)})); if(el){el.click(); return true;} return false;})()`);
      await sleep(1000);
    }
  }
  if (!(await waitFor('!!globalThis.__KEYSTONE_G6__?.Graph', 20_000))) {
    const raw = run(['--json', 'eval', '({ g6: typeof globalThis.__KEYSTONE_G6__, panel: !!document.querySelector(".ks-root"), text: (document.body.innerText || "").slice(0, 120) })']);
    const debug = raw.slice(0, 1200);
    throw new Error(`Keystone G6 runtime is not loaded: ${JSON.stringify(debug)}`);
  }
  // Capture graph instances created after this point. Switching tabs forces a fresh instance.
  evalValue(`(()=>{
    const G = globalThis.__KEYSTONE_G6__;
    if (!G.__clickRegressionWrapped) {
      const Original = G.Graph;
      G.Graph = class extends Original {
        constructor(...args) { super(...args); (globalThis.__KEYSTONE_TEST_GRAPHS__ ||= []).push(this); }
      };
      G.__clickRegressionWrapped = true;
    }
    globalThis.__KEYSTONE_TEST_GRAPHS__ = [];
    return true;
  })()`);
  if (!(await waitFor('!!document.querySelector(".ks-root")', 20_000))) await click(['Keystone', '拱心石']);
  if (await waitFor('!!document.querySelector(".ks-card-title")', 5_000)) {
    const card = evalValue(`(()=>{const el=[...document.querySelectorAll('.ks-card-title')].find(x=>x.offsetParent!==null); if(!el) return false; el.click(); return true;})()`);
    if (!card) throw new Error('no visible project card');
    await sleep(800);
  }
  await click(['Insight', '洞察']);
  await click(['Dependencies', '依赖']);
  // Re-enter the graph after wrapping so the instance is captured, then reset expansion.
  await click(['Timeline', '时间线']);
  await click(['Dependencies', '依赖']);
  if (!(await waitFor('!!(globalThis.__KEYSTONE_TEST_GRAPHS__ || []).length', 10_000))) throw new Error('no G6 graph instance was captured');
  await click(['Reset view', '重置视图']);
  await sleep(waitMs);

  const candidates = evalValue(`(()=>{
    const graph = (globalThis.__KEYSTONE_TEST_GRAPHS__ || []).at(-1);
    if (!graph) return { error: 'no graph' };
    const nodes = graph.getNodeData();
    const stages = nodes.filter(node => node.data?.type === 'stage');
    return { before: nodes.length, stages: stages.map(node => ({ id: node.id, type: node.data?.type, title: node.data?.title })) };
  })()`);
  if (candidates?.error) throw new Error(`graph target unavailable: ${JSON.stringify(candidates)}`);
  if (!candidates.stages.length) throw new Error(`graph has no stage node to expand: ${JSON.stringify(candidates)}`);

  evalValue(`(()=>{document.querySelector('.ks-insight-graph')?.scrollIntoView({block:'center'}); return true;})()`);
  await sleep(300);
  const mouse = async (x, y) => {
    run(['mouse', 'move', String(Math.round(x)), String(Math.round(y))]);
    run(['mouse', 'down']);
    run(['mouse', 'up']);
    await sleep(waitMs);
  };
  const pointFor = id => evalValue(`(()=>{
    const graph = (globalThis.__KEYSTONE_TEST_GRAPHS__ || []).at(-1);
    const node = graph.getNodeData(${JSON.stringify(id)});
    const box = document.querySelector('.ks-insight-graph canvas').getBoundingClientRect();
    const p = graph.getViewportByCanvas([node.style.x, node.style.y]);
    return { x: box.left + p[0], y: box.top + p[1] };
  })()`);
  let target = null;
  let expanded = null;
  for (const candidate of candidates.stages) {
    const point = pointFor(candidate.id);
    await mouse(point.x, point.y);
    const count = evalValue(`(()=>{const g=(globalThis.__KEYSTONE_TEST_GRAPHS__||[]).at(-1); return g.getNodeData().length;})()`);
    if (count > candidates.before) { target = candidate; expanded = count; break; }
  }
  if (!target) throw new Error(`real mouse click did not expand any stage node: ${JSON.stringify(candidates)}`);
  const point = pointFor(target.id);
  const inside = point.x > 0 && point.y > 0 && point.x < 2000 && point.y < 1200;
  if (!inside) throw new Error(`graph node is outside the visible viewport: ${JSON.stringify(point)}`);
  const expandedCount = expanded;
  if (expandedCount <= candidates.before) throw new Error(`real mouse click did not expand ${target.id}: before=${candidates.before} after=${expandedCount}`);
  const shot = `${outDir}/graph-expanded-by-click.png`;
  run(['screenshot', shot]);

  const same = pointFor(target.id);
  await mouse(same.x, same.y);
  const collapsed = evalValue(`(()=>{const g=(globalThis.__KEYSTONE_TEST_GRAPHS__||[]).at(-1); return g.getNodeData().length;})()`);
  if (collapsed !== candidates.before) throw new Error(`second real mouse click did not collapse ${target.id}: before=${candidates.before} after=${collapsed}`);
  run(['screenshot', `${outDir}/graph-collapsed-by-click.png`]);
  console.log(JSON.stringify({ ok: true, nodeId: target.id, nodeType: target.type, before: candidates.before,
    expanded: expandedCount, collapsed, screenshots: [`${outDir}/graph-expanded-by-click.png`, `${outDir}/graph-collapsed-by-click.png`] }));
}

main().catch(error => { console.error(JSON.stringify({ ok: false, error: error.message })); process.exit(1); });
