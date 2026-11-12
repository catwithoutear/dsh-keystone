#!/usr/bin/env bash
# Story 1 baseline capture: install dsh-keystone 0.6.5 into the exact desktop runtime,
# seed one project with real business facts, and screenshot the five tabs at four widths
# in light and dark. Evidence only; nothing is installed into a live profile.
set -euo pipefail
export PATH="/usr/local/bin:/usr/bin:/bin:/home/scutech-yyh/.nvm/versions/node/v22.22.3/bin"
export HOME=/tmp/keystone-home
export DSH_HOME="$HOME/.dsh"
export DSH_TELEMETRY_DISABLED=1
export PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
export AGENT_BROWSER_SESSION=keystone-baseline
export AGENT_BROWSER_EXECUTABLE_PATH=/ms-playwright/chromium-1223/chrome-linux64/chrome
export AGENT_BROWSER_ARGS="--no-sandbox,--disable-dev-shm-usage"
export AGENT_BROWSER_CONTENT_BOUNDARIES=1
export AGENT_BROWSER_IDLE_TIMEOUT_MS=900000
WORK=/tmp/keystone-workspace
mkdir -p "$HOME" "$WORK"
cd "$WORK"
DSH=(node /opt/desktop-dsh/node_modules/@deepseek-ai/dsh/lib/bin.js)

dismiss_overlay() {
  for _ in $(seq 1 6); do
    agent-browser press Escape >/dev/null 2>&1 || true
    agent-browser eval '(()=>{const b=[...document.querySelectorAll("button,[role=button]")].find(x=>["Close","关闭"].includes((x.getAttribute("aria-label")||"").trim())||["Close","关闭"].includes(x.textContent.trim())); if(b){b.click(); return true;} return false;})()' >/dev/null 2>&1 || true
    sleep 1
    agent-browser --json eval '!!document.body.innerText.match(/Get started|开始使用/)' 2>/dev/null | grep -q '"result":false' && return 0
  done
}

echo "== identity =="
sha256sum /bundle/keystone.tgz | tee /out/bundle.sha256
"${DSH[@]}" --version | tee /tmp/dsh-version.txt

echo "== install 0.6.5 =="
"${DSH[@]}" plugin --profile web add --offline --ignore-scripts /bundle/keystone.tgz > /tmp/install.log 2>&1 || { cat /tmp/install.log; exit 1; }
grep -E 'dsh-keystone|Done in' /tmp/install.log | tail -3 || { cat /tmp/install.log; exit 1; }

echo "== seed =="
if [ "${SKIP_SEED:-0}" != "1" ]; then
node --input-type=module - <<'NODE'
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
const base = process.env.DSH_HOME + '/profiles/web/node_modules/dsh-keystone';
const { SqliteStore } = await import(pathToFileURL(base + '/src/store.js'));
const { KeystoneEngine } = await import(pathToFileURL(base + '/src/engine.js'));
const store = new SqliteStore(process.env.DSH_HOME + '/keystone/keystone.sqlite');
const engine = new KeystoneEngine(store);
const projectsRoot = process.env.DSH_HOME + '/keystone/projects';
const actor = { kind: 'agent', sessionId: 'seed-baseline-session' };
const boundary = title => ({ title, goal: `${title} 的目标：可观察的结果与证据`, scope: `${title} 的职责范围`,
  nonGoals: ['不重做数据模型', '不引入新的执行语义'], acceptance: [`${title} 的验收项已满足`], qualityChecks: ['保持真实数据语义'] });
const created = engine.execute({ action: 'create_requirement', requestId: 'seed-req',
  data: { ...boundary('基线样例工程'), policy: { mode: 'autonomous', checkpoints: [] },
    delivery: { kind: 'documents', target: 'Story 1 基线证据' } } }, actor,
  { projectBinding: { workspaceRoot: '/tmp/keystone-workspace', projectsRoot } });
const requirementId = created.requirementId;
const current = () => engine.query({ view: 'requirement', requirementId }).result.requirement;
let serial = 0;
const run = (action, data) => engine.execute({ action, requirementId, expectedRevision: current().revision, requestId: `seed-${++serial}`, data }, actor);
const stage = (key, storyId = null) => current().stages.find(s => s.stageKey === key && (s.storyId ?? null) === storyId);

const storyA = run('add_story', boundary('工程目录与概览')).result.entity;
const storyB = run('add_story', boundary('任务看板与阶段')).result.entity;
run('add_dependency', { kind: 'story', fromId: storyB.id, toId: storyA.id });
const scope = stage('scope');
run('start_stage', { stageId: scope.id });
const scopeArt = run('register_artifact', { stageId: scope.id, kind: 'scope-brief', title: '范围说明',
  uri: 'file:///seed/scope.md', content: '范围：基线样例工程，覆盖工程目录、概览与任务看板。' }).result.entity;
run('report_stage', { stageId: scope.id, summary: '范围已记录', results: '范围说明已登记',
  artifactIds: [scopeArt.id], verificationIds: [], risks: [], nextSteps: '进入设计' });
run('advance_stage', { stageId: scope.id });
const design = stage('design');
run('start_stage', { stageId: design.id });
const designArt = run('register_artifact', { stageId: design.id, kind: 'design', title: '界面设计说明',
  uri: 'file:///seed/design.md', designFormat: 'other', designSource: '# 设计说明\n信息层级与状态规则。' }).result.entity;
const designVersion = current().stages.find(s => s.id === design.id).contentVersion;
const designCheck = current().stages.find(s => s.id === design.id).checks[0];
const designVerification = run('record_verification', { targetType: 'stage', targetId: design.id, targetVersion: designVersion,
  check: designCheck, result: 'passed', basis: 'agent_report', evidence: '种子数据：设计说明已包含接口与依赖。' }).result.entity;
run('report_stage', { stageId: design.id, summary: '设计已记录', results: '设计说明与检查已登记',
  artifactIds: [designArt.id], verificationIds: [designVerification.id], risks: [], nextSteps: '进入实施' });
run('advance_stage', { stageId: design.id });

const implA = stage('implementation', storyA.id);
run('start_stage', { stageId: implA.id });
run('add_task', { stageId: implA.id, storyId: storyA.id, title: '梳理工程目录卡片',
  goal: '工程卡首行给出名称与推进状态', scope: '工程目录卡片', nonGoals: ['不改筛选逻辑'],
  acceptance: ['卡片首行含名称与状态'], qualityChecks: ['不虚构优先级'], inputs: 'client.src.js 工程目录部分',
  outputs: '工程目录卡片改造说明', assignee: 'lead' });
const t2 = run('add_task', { stageId: implA.id, storyId: storyA.id, title: '实现概览焦点卡',
  goal: '概览首屏给出当前焦点', scope: '概览焦点卡', nonGoals: ['不改数据查询'],
  acceptance: ['焦点卡显示原因与归属'], qualityChecks: ['不生成健康度'], inputs: 'overviewFacts',
  outputs: '焦点卡实现说明', assignee: 'lead' }).result.entity;
const t2art = run('register_artifact', { stageId: implA.id, taskId: t2.id, kind: 'test-report', title: '焦点卡实现说明',
  uri: 'file:///seed/focus.md', content: '焦点卡按原因与归属渲染，未生成健康度。' }).result.entity;
run('submit_task', { taskId: t2.id, artifactIds: [t2art.id], summary: '焦点卡已实现，等待验收。' });

fs.writeFileSync('/tmp/seed.json', JSON.stringify({ requirementId, title: '基线样例工程', storyA: storyA.id, storyB: storyB.id }));
store.close();
console.log(JSON.stringify({ requirementId, tasks: 2, artifacts: 3 }));
NODE
fi

if [ "${SCENARIO:-0}" = "1" ]; then
echo "== scenario fixtures (engine API) =="
node --input-type=module - <<'NODE2'
import { pathToFileURL } from 'node:url';
const base = process.env.DSH_HOME + '/profiles/web/node_modules/dsh-keystone';
const { SqliteStore } = await import(pathToFileURL(base + '/src/store.js'));
const { KeystoneEngine } = await import(pathToFileURL(base + '/src/engine.js'));
const store = new SqliteStore(process.env.DSH_HOME + '/keystone/keystone.sqlite');
const engine = new KeystoneEngine(store);
const summary = JSON.parse((await import('node:fs')).readFileSync('/tmp/seed.json', 'utf8'));
const requirementId = summary.requirementId;
const query = () => engine.query({ view: 'requirement', requirementId }).result.requirement;
const leader = query().leaderSessionId;
const actor = { kind: 'agent', sessionId: leader };
const run = (action, data) => engine.execute({ action, requirementId, expectedRevision: query().revision, requestId: 'seed-S-' + Math.random().toString(36).slice(2), data }, actor);
const req = query();
const story = req.stories.find(s => s.id === summary.storyA);
const stage = req.stages.find(s => s.storyId === story.id && s.stageKey === 'implementation');
const ver = run('record_verification', { targetType: 'story', targetId: story.id, targetVersion: story.version, check: 'SEED：过期证据场景', result: 'passed', basis: 'agent_report', evidence: 'seed scenario D' }).result.entity;
run('update_story', { storyId: story.id, scope: (story.scope || 'seed') + ' · 证据版本推进', reason: 'seed scenario D：证据版本推进' });
console.log(JSON.stringify({ verification: ver.id }));
store.close();
NODE2
fi

echo "== start web =="
"${DSH[@]}" --profile headless "baseline session" > /tmp/headless.log 2>&1 || true
"${DSH[@]}" web --no-open --host 127.0.0.1 --port 3080 > /tmp/web.log 2>&1 &
WEB_PID=$!
trap 'kill "$WEB_PID" 2>/dev/null || true; agent-browser close >/dev/null 2>&1 || true' EXIT
for _ in $(seq 1 90); do grep -q 'dsh web: http' /tmp/web.log && break; sleep 1; done
URL=$(grep -o 'dsh web: http[^ ]*' /tmp/web.log | head -1 | sed 's/^dsh web: //')
[ -n "${URL:-}" ] || { echo 'web URL missing'; cat /tmp/web.log; exit 1; }

echo "== open =="
agent-browser --json open "$URL" > /tmp/browser-open.json 2>/tmp/browser-open.err || { cat /tmp/browser-open.json /tmp/browser-open.err; exit 1; }
sleep 3
agent-browser eval 'window.dispatchEvent(new Event("online"))' >/dev/null 2>&1 || true
agent-browser --json wait --timeout 30000 --text Keystone > /tmp/browser-wait.json 2>/tmp/browser-wait.err || { cat /tmp/browser-wait.json /tmp/browser-wait.err; exit 1; }
agent-browser eval '(()=>{const b=[...document.querySelectorAll("button")].find(x=>["Continue","继续"].includes(x.textContent.trim())); if(b) b.click(); return !!b;})()' >/dev/null 2>&1 || true
for _ in $(seq 1 20); do agent-browser eval 'document.body.innerText.includes("baseline session")' 2>/dev/null | grep -q true && break; sleep 1; done
agent-browser eval '(()=>{const el=[...document.querySelectorAll("treeitem")].find(x=>x.textContent.includes("baseline session")); if(el){el.click(); return "clicked";} return "missing";})()' >/dev/null 2>&1 || true
sleep 3
OPENED=0
for _ in $(seq 1 8); do
  agent-browser eval '(()=>{const b=[...document.querySelectorAll("button")].find(x=>["Keystone","拱心石"].includes(x.textContent.trim())); if(b) b.click(); return !!document.querySelector(".ks-root");})()' >/dev/null 2>&1 || true
  sleep 2
  KS=$(agent-browser --json eval 'document.querySelectorAll(".ks-root").length' 2>/dev/null | grep -o '"result":[0-9]*' | grep -o '[0-9]*' | head -1 || true)
  [ "$KS" = "1" ] && OPENED=1 && break
done
[ "$OPENED" = "1" ] || { echo 'Keystone panel did not open'; agent-browser screenshot /out/failure.png >/dev/null 2>&1 || true; exit 1; }
dismiss_overlay
agent-browser screenshot /out/boot-check.png >/dev/null 2>&1 || true
if [ "${SKIP_SEED:-0}" = "1" ]; then
  agent-browser set media light >/dev/null 2>&1 || true
  agent-browser set viewport 1440 900 >/dev/null 2>&1 || true
  sleep 1
  agent-browser screenshot /out/projects-1440.png >/dev/null 2>&1 || true
  agent-browser set viewport 390 844 >/dev/null 2>&1 || true
  sleep 1
  agent-browser screenshot /out/projects-390.png >/dev/null 2>&1 || true
  echo "== empty scenario captured =="
  exit 0
fi
agent-browser set media light >/dev/null 2>&1 || true
agent-browser set viewport 1440 900 >/dev/null 2>&1 || true
for _ in $(seq 1 8); do
  agent-browser eval '(()=>{const b=[...document.querySelectorAll("button,[role=button]")].find(x=>["Continue","\u7ee7\u7eed","Close","\u5173\u95ed"].includes(x.textContent.trim())); if(b){b.click(); return true;} return false;})()' >/dev/null 2>&1 || true
  sleep 1
done
agent-browser screenshot /out/projects-1440.png >/dev/null 2>&1 || true

click_group() {
  agent-browser eval "(()=>{const b=document.querySelector('.ks-tab[data-tab=\"$1\"]'); if(b){b.click(); return true;} return false;})()" >/dev/null 2>&1 || true
}
click_text() { # selector, text1|text2
  local sel="$1" pair="$2" a b
  a="${pair%%|*}"; b="${pair##*|}"
  agent-browser eval "(()=>{const el=[...document.querySelectorAll('$sel')].find(x=>['$a','$b'].includes(x.textContent.trim())); if(el){el.click(); return true;} return false;})()" >/dev/null 2>&1 || true
}

clear_overlays() {
  for _ in $(seq 1 4); do
    agent-browser eval '(()=>{const labels=["Close","关闭","Continue","继续","Got it","知道了"]; const b=[...document.querySelectorAll("button,[role=button]")].find(x=>labels.includes((x.getAttribute("aria-label")||"").trim())||labels.includes(x.textContent.trim())); if(b){b.click(); return true;} return false;})()' >/dev/null 2>&1 || true
    sleep 1
  done
}
open_panel() {
  for _ in $(seq 1 6); do
    agent-browser eval '(()=>{const b=[...document.querySelectorAll("button")].find(x=>["Keystone","拱心石"].includes(x.textContent.trim())); if(b){b.click(); return true;} return false;})()' >/dev/null 2>&1 || true
    sleep 2
    KS=$(agent-browser --json eval 'document.querySelectorAll(".ks-root").length' 2>/dev/null | grep -o '"result":[0-9]*' | grep -o '[0-9]*' | head -1 || true)
    [ "$KS" = "1" ] && return 0
  done
  return 1
}

in_project() { agent-browser --json eval 'document.querySelectorAll(".ks-tab").length > 0' 2>/dev/null | grep -q '"result":true'; }
open_project() {
  open_panel || return 1
  if in_project; then return 0; fi
  for _ in $(seq 1 10); do
    agent-browser eval '(()=>{const b=[...document.querySelectorAll("button")].find(x=>["All projects","全部工程"].includes(x.textContent.trim())); if(b) b.click(); return !!b;})()' >/dev/null 2>&1 || true
    sleep 1
    agent-browser eval '(()=>{const el=[...document.querySelectorAll(".ks-card-title")].find(x=>x.textContent.includes("基线样例工程")); if(el){el.scrollIntoView({block:"center"}); el.click(); return true;} return false;})()' >/dev/null 2>&1 || true
    sleep 2
    if in_project; then return 0; fi
  done
  agent-browser eval 'document.querySelector(".ks-root")?.innerText || ""' > /out/open-failure.txt 2>/dev/null || true
  agent-browser screenshot /out/open-failure.png >/dev/null 2>&1 || true
  return 1
}

mkdir -p /out/light /out/dark
for theme in light dark; do
  mkdir -p "/out/$theme"
  agent-browser set media "$theme" >/dev/null 2>&1 || true
  for vp in "1440 900" "820 900" "480 900" "390 844"; do
    set -- $vp
    W=$1; H=$2
    agent-browser set viewport "$W" "$H" >/dev/null 2>&1 || true
    sleep 1
    mkdir -p "/out/$theme/$W"
    clear_overlays
    open_project || { echo "project open skipped at $theme/$W"; }
    sleep 1
    clear_overlays
    PANEL=$(agent-browser --json eval 'document.querySelector(".ks-root")?.clientWidth ?? null' 2>/dev/null | grep -o '"result":[0-9]*' | grep -o '[0-9]*' | head -1 || true)
    echo "theme=$theme viewport=$W panelWidth=${PANEL:-?}" | tee -a /out/panel-widths.txt
    click_group overview; sleep 1
    agent-browser screenshot "/out/$theme/$W/overview.png" >/dev/null 2>&1 || true
    click_text '.ks-tab' 'Work|工作'; sleep 1
    agent-browser screenshot "/out/$theme/$W/work.png" >/dev/null 2>&1 || true
    click_text '.ks-tab' 'Delivery|交付'; sleep 1
    agent-browser screenshot "/out/$theme/$W/delivery.png" >/dev/null 2>&1 || true
    click_text '.ks-tab' 'Records|记录'; sleep 1
    agent-browser screenshot "/out/$theme/$W/records.png" >/dev/null 2>&1 || true
    click_text '.ks-tab' 'Insight|洞察'; sleep 2
    agent-browser screenshot "/out/$theme/$W/insight.png" >/dev/null 2>&1 || true
    agent-browser --json eval '(()=>{const r=document.querySelector(".ks-root"); const d=document.documentElement; return {theme: "'"$theme"'", width: Number("'"$W"'"), doc: d.scrollWidth - d.clientWidth, root: r ? r.scrollWidth - r.clientWidth : null, panel: r ? r.clientWidth : null};})()' 2>/dev/null >> /out/overflow.jsonl || true
    echo >> /out/overflow.jsonl
  done
done

echo "== scenario D: stale verification (evidence page) =="
open_project || true
sleep 1
click_group delivery; sleep 1
click_text '.ks-subtab' 'Results|\u6210\u679c'; sleep 1
agent-browser screenshot /out/scenario-D-stale.png >/dev/null 2>&1 || true

echo "== scenario G: reduced motion =="
open_project || true
sleep 1
agent-browser set media light reduced-motion >/dev/null 2>&1 || true
click_group overview; sleep 1
agent-browser screenshot /out/scenario-G-reduced-motion.png >/dev/null 2>&1 || true
agent-browser --json eval '(()=>({reduced: matchMedia("(prefers-reduced-motion: reduce)").matches, transition: getComputedStyle(document.querySelector(".ks-root .ks-tab")||document.body).transitionDuration}))()' 2>/dev/null >> /out/reduced-motion.json || true
agent-browser set media light >/dev/null 2>&1 || true

echo "== keyboard tab check =="
agent-browser eval '(()=>{const t=document.querySelector(".ks-tab[aria-selected=true]"); if(!t) return false; t.focus(); return true;})()' >/dev/null 2>&1 || true
agent-browser press ArrowRight >/dev/null 2>&1 || true
sleep 1
agent-browser --json eval '(()=>{const tabs=[...document.querySelectorAll(".ks-tab")]; const active=tabs.findIndex(t=>t.getAttribute("aria-selected")==="true"); return {count:tabs.length, active, activeText: active>=0?tabs[active].textContent.trim():null, focus: document.activeElement?.className||null};})()' 2>/dev/null >> /out/keyboard.jsonl || true
agent-browser screenshot /out/scenario-keyboard.png >/dev/null 2>&1 || true

echo "== dialog keyboard check =="
click_group work; sleep 1
agent-browser eval '(()=>{const b=[...document.querySelectorAll("button")].find(x=>["Review and accept results","\u590d\u6838\u5e76\u9a8c\u6536\u7ed3\u679c"].includes(x.textContent.trim())&&!x.disabled); if(b){b.click(); window.__ksOpener=b.textContent.trim(); return true;} return false;})()' >/dev/null 2>&1 || true
sleep 2
agent-browser --json eval '(()=>{const d=document.querySelector(".ks-dialog"); const a=document.activeElement; return {dialog:!!d, tag:a?.tagName||null, cls:a?.className||null, inDialog: !!(d&&a&&d.contains(a))};})()' 2>/dev/null >> /out/dialog-keyboard.jsonl || true
for _ in 1 2 3; do agent-browser press Tab >/dev/null 2>&1 || true; done
agent-browser --json eval '(()=>{const d=document.querySelector(".ks-dialog"); const a=document.activeElement; return {afterTab:{tag:a?.tagName||null, cls:a?.className||null, inDialog: !!(d&&a&&d.contains(a))}};})()' 2>/dev/null >> /out/dialog-keyboard.jsonl || true
agent-browser press Escape >/dev/null 2>&1 || true
sleep 1
agent-browser --json eval '(()=>{const a=document.activeElement; return {afterEsc:{tag:a?.tagName||null, text:(a?.textContent||"").trim().slice(0,40), dialog:!!document.querySelector(".ks-dialog")}};})()' 2>/dev/null >> /out/dialog-keyboard.jsonl || true

echo "== scenario C: real dispatch attempt =="
click_group work; sleep 1
agent-browser eval '(()=>{const b=[...document.querySelectorAll("button")].find(x=>["Start execution","\u5f00\u59cb\u6267\u884c"].includes(x.textContent.trim())&&!x.disabled); if(b){b.click(); return true;} return false;})()' >/dev/null 2>&1 || true
sleep 6
agent-browser screenshot /out/scenario-C-dispatch.png >/dev/null 2>&1 || true

echo "== primitive contrast =="
cat > /tmp/prim.js <<'JS'
(() => {
  const visible = (el) => !!el && el.offsetWidth > 0 && el.offsetHeight > 0;
  const root = [...document.querySelectorAll('.ks-root')].find(visible);
  const pick = (sel) => { const el = [...document.querySelectorAll(sel)].find(visible); if (!el) return null; const cs = getComputedStyle(el); return { className: el.className, color: cs.color, background: cs.backgroundColor, fontSize: cs.fontSize, title: el.getAttribute('title') || '' }; };
  const rgb = (t) => { const m = String(t).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map(Number); return [p[0]/255,p[1]/255,p[2]/255,p[3] ?? 1]; };
  const lum = (v) => { const [r,g,b] = v.slice(0,3).map(x => x <= 0.03928 ? x/12.92 : ((x+0.055)/1.055) ** 2.4); return 0.2126*r + 0.7152*g + 0.0722*b; };
  const ratio = (a,b) => ((Math.max(lum(a),lum(b)) + 0.05) / (Math.min(lum(a),lum(b)) + 0.05)).toFixed(2);
  if (!root) return { error: 'no visible .ks-root' };
  const surface = getComputedStyle(root).backgroundColor;
  const items = [];
  for (const [name, sel] of [['root','.ks-root'],['meta','.ks-meta'],['button','.ks-button'],['badge','.ks-badge'],['disabled','.ks-button:disabled']]) {
    const item = pick(sel); if (!item) { items.push({ name, missing: true }); continue; }
    const fg = rgb(item.color);
    const bgText = item.background && item.background !== 'rgba(0, 0, 0, 0)' ? item.background : surface;
    const bg = rgb(bgText);
    items.push({ name, className: item.className, fontSize: item.fontSize, color: item.color, background: bgText, title: item.title, ratio: fg && bg ? Number(ratio(fg,bg)) : null });
  }
  return { theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light', surface, items };
})()
JS
for theme in light dark; do
  agent-browser set media "$theme" >/dev/null 2>&1 || true
  agent-browser set viewport 1440 900 >/dev/null 2>&1 || true
  sleep 1
  agent-browser --json eval "$(cat /tmp/prim.js)" > "/tmp/prim-$theme.json" 2>/dev/null || true
done
node - <<'NODE'
const fs = require('node:fs');
const out = [];
for (const theme of ['light','dark']) {
  const raw = fs.readFileSync(`/tmp/prim-${theme}.json`,'utf8');
  const m = raw.match(/"result":\s*(\{[\s\S]*?\})\s*[,}]\s*$/);
  let data = null; try { data = JSON.parse(m ? m[1] : raw); } catch { data = null; }
  out.push({ theme, data });
}
fs.writeFileSync('/out/primitives.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out.map(x => ({ theme: x.theme, font: x.data?.rootFontSize, low: (x.data?.items||[]).filter(i => i.ratio !== null && i.ratio < 4.5).map(i => `${i.name}:${i.ratio}`) }))));
NODE

echo "== manifest =="
node - <<'NODE'
const fs = require('node:fs');
const files = [];
for (const dir of ['/out/light', '/out/dark']) {
  if (!fs.existsSync(dir)) continue;
  for (const width of fs.readdirSync(dir)) {
    for (const name of fs.readdirSync(`${dir}/${width}`)) files.push(`${dir.replace('/out/', '')}/${width}/${name}`);
  }
}
const pkg = JSON.parse(fs.readFileSync(process.env.DSH_HOME + '/profiles/web/node_modules/dsh-keystone/package.json', 'utf8'));
fs.writeFileSync('/out/manifest.json', JSON.stringify({ version: pkg.version, captured: files.length, files, at: new Date().toISOString() }, null, 2));
console.log(JSON.stringify({ captured: files.length }));
NODE
agent-browser close >/dev/null 2>&1 || true
echo DONE
