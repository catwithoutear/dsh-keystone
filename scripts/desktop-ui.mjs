#!/usr/bin/env node
// Drive the running DSH desktop window over Chrome DevTools Protocol.
// Requires the desktop app to be launched with --remote-debugging-port=9222.
import fs from 'node:fs';
import path from 'node:path';

const port = Number(process.env.DSH_DESKTOP_CDP_PORT || 9222);
const outDir = process.env.DSH_DESKTOP_UI_OUT || '.cache/desktop-ui';
const base = `http://127.0.0.1:${port}`;

async function targets() {
  const response = await fetch(`${base}/json/list`);
  if (!response.ok) throw new Error(`CDP list failed: ${response.status} (launch the app with --remote-debugging-port=${port})`);
  return (await response.json()).filter(target => target.type === 'page');
}

class CDP {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.id = 0;
    this.pending = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', event => {
      const message = JSON.parse(event.data);
      if (!message.id || !this.pending.has(message.id)) return;
      const { resolve, reject } = this.pending.get(message.id);
      this.pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message)); else resolve(message.result);
    });
  }
  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
  async eval(expression) {
    const result = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result?.value;
  }
  async shot(file) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(data, 'base64'));
    return file;
  }
}

const clickText = (texts, selector = 'button,summary,[role=button],.ks-card-title') => `(()=>{
  const wanted = ${JSON.stringify(texts)};
  const nodes = [...document.querySelectorAll(${JSON.stringify(selector)})];
  const el = nodes.find(node => node.offsetParent !== null && wanted.includes((node.textContent || '').trim()));
  if (!el) return { clicked: false, available: nodes.slice(0, 40).map(n => (n.textContent || '').trim()).filter(Boolean) };
  el.scrollIntoView({ block: 'center' });
  el.click();
  const rect = el.getBoundingClientRect();
  return { clicked: true, text: (el.textContent || '').trim(), rect: { top: rect.top, left: rect.left, width: rect.width, height: rect.height } };
})()`;

const measure = `(()=>{
  const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { top: Math.round(r.top), left: Math.round(r.left), width: Math.round(r.width), height: Math.round(r.height) }; };
  const root = document.querySelector('.ks-root');
  const panel = document.querySelector('.ks-tabpanel');
  const about = document.querySelector('.ks-about');
  const dialog = document.querySelector('.ks-dialog');
  const tabs = document.querySelector('.ks-tabs');
  return {
    viewport: { width: innerWidth, height: innerHeight },
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    root: { rect: rect(root), overflow: root ? root.scrollWidth - root.clientWidth : null, scrollHeight: root?.scrollHeight, clientHeight: root?.clientHeight, scrollTop: root?.scrollTop },
    tabs: rect(tabs), panel: rect(panel), about: rect(about), dialog: rect(dialog),
    dialogOverflow: dialog ? dialog.scrollWidth - dialog.clientWidth : null,
    text: (root?.innerText || '').slice(0, 300),
  };
})()`;

async function main() {
  const pages = await targets();
  if (!pages.length) throw new Error('no page target');
  const page = pages.find(item => /dsh|keystone|harness/i.test(`${item.title} ${item.url}`)) || pages[0];
  const cdp = new CDP(page.webSocketDebuggerUrl);
  const mode = process.argv[2] || 'probe';
  fs.mkdirSync(outDir, { recursive: true });
  console.log(JSON.stringify({ page: { title: page.title, url: page.url } }));
  if (mode === 'probe') { console.log(JSON.stringify(await cdp.eval(measure))); cdp.ws.close(); return; }
  if (mode === 'click') {
    console.log(JSON.stringify(await cdp.eval(clickText(process.argv.slice(3)))));
    await new Promise(resolve => setTimeout(resolve, 600));
    console.log(JSON.stringify(await cdp.eval(measure)));
    cdp.ws.close(); return;
  }
  if (mode === 'shot') {
    await cdp.shot(path.join(outDir, process.argv[3] || 'shot.png'));
    console.log(JSON.stringify(await cdp.eval(measure)));
    cdp.ws.close(); return;
  }
  if (mode === 'sweep') {
    const report = { steps: [] };
    const record = async (name, action) => {
      const clicked = await cdp.eval(action);
      await new Promise(resolve => setTimeout(resolve, 700));
      const state = await cdp.eval(measure);
      const file = path.join(outDir, `${String(report.steps.length + 1).padStart(2, '0')}-${name.replace(/[^\w\u4e00-\u9fa5-]+/g, '_')}.png`);
      await cdp.shot(file);
      report.steps.push({ name, clicked, state, file });
    };
    await record('open-panel', clickText(['Keystone', '拱心石'], 'button'));
    await record('open-first-project', clickText(['Open', '打开'], '.ks-card-title,button'));
    for (const [tab, labels] of [['overview', ['Overview', '总览']], ['work', ['Work', '工作']], ['delivery', ['Delivery', '交付']], ['records', ['Records', '记录']], ['insight', ['Insight', '洞察']]]) {
      await record(`tab-${tab}`, clickText(labels, '.ks-tab'));
      const buttons = await cdp.eval(`(()=>[...document.querySelectorAll('.ks-root button,.ks-root summary')].filter(b => b.offsetParent !== null).map(b => (b.textContent || '').trim()).filter(Boolean).slice(0, 30))()`);
      for (const label of [...new Set(buttons)]) {
        if (!label || label.length > 24) continue;
        await record(`tab-${tab}-${label}`, clickText([label], '.ks-root button,.ks-root summary'));
        await cdp.eval(`(()=>{ const b=[...document.querySelectorAll('button')].find(x=>['Close','关闭','Cancel','取消'].includes((x.textContent||'').trim())); if (b) b.click(); document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); return true; })()`);
        await new Promise(resolve => setTimeout(resolve, 300));
      }
    }
    fs.writeFileSync(path.join(outDir, 'sweep.json'), JSON.stringify(report, null, 2));
    const issues = report.steps.filter(step => step.state.docOverflow > 0 || step.state.dialogOverflow > 0);
    console.log(JSON.stringify({ steps: report.steps.length, issues: issues.map(step => ({ name: step.name, docOverflow: step.state.docOverflow, dialogOverflow: step.state.dialogOverflow })), outDir }));
    cdp.ws.close(); return;
  }
  throw new Error(`unknown mode: ${mode}`);
}

main().catch(error => { console.error(JSON.stringify({ error: error.message })); process.exit(1); });
