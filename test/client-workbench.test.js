import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { randomUUID } from 'node:crypto';
import { fixture as hostFixture, scopeData } from './host-fixtures.js';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { buildInsight } from '../src/insight.js';

const source = await readFile(new URL('../client.src.js', import.meta.url), 'utf8');
const part = (start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));
const basic = part('    const arr =', '    /* KEYSTONE_BOARD_HELPERS_START */');
const metadata = part('    function metadataLocation(', '    function stagePrerequisites(');
const hook = part('    function useWorkbench(', '    const LONG_FIELDS');
const transport = part('    function uiError(', '    const ICON_PATHS');
const permission = part('    function actionPermitted(', '    function useWorkbench(');
// These optional local test dependencies are not bundled with the zero-runtime-dependency plugin.
// Use real React effects and DOM mounting; the RPC boundary alone is controlled.
let domTools;
try {
  const [React, { createRoot }, { parseHTML }, { renderToStaticMarkup }] = await Promise.all([import('react'), import('react-dom/client'), import('linkedom'), import('react-dom/server')]);
  domTools = { React, createRoot, parseHTML, renderToStaticMarkup };
} catch (error) {
  if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
}
const mountTest = (name, fn) => test(name, { skip: !domTools && 'Requires local react, react-dom and linkedom test dependencies' }, fn);

async function mountHook(t, initialSession = 'first') {
  const { React, createRoot, parseHTML } = domTools;
  const { window } = parseHTML('<html><body><div id="root"></div></body></html>');
  const previous = Object.fromEntries(['window', 'document', 'IS_REACT_ACT_ENVIRONMENT'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  Object.assign(globalThis, { window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true });
  const requests = [];
  const rpc = (_ctx, sessionId, payload, signal) => new Promise((resolve, reject) => requests.push({ sessionId, payload, signal, resolve, reject }));
  const { useWorkbench } = runInNewContext(`${basic}\n${metadata}\n${transport}\n${permission}\n${hook}\n({useWorkbench})`, {
    React, window, document: window.document, AbortController, uuid: randomUUID, fetch: async () => ({ ok: false, status: 404 }),
  });
  // Replace transport in this context through the captured ctx command, using the real envelope protocol.
  const ctx = { remote: { commands: { execute: async (sessionId, line, _attachments, signal) => {
    const envelope = await rpc(ctx, sessionId, JSON.parse(line.slice('/keystone '.length)), signal);
    return { ok: true, value: { result: { kind: 'success', text: JSON.stringify(envelope) } } };
  } } } };
  let state;
  function Probe({ sessionId }) { state = useWorkbench(ctx, sessionId); return React.createElement('output', null, state.overview.loaded ? 'loaded' : 'loading'); }
  const root = createRoot(window.document.getElementById('root'));
  const render = sessionId => React.act(async () => { root.render(React.createElement(Probe, { sessionId })); });
  const settle = (request, result, extra = {}) => React.act(async () => request.resolve({ ok: true, result, projectRoot: '/workspace/' + request.sessionId, storage: { root: '/home/keystone' }, ...extra }));
  t.after(async () => {
    await React.act(async () => root.unmount());
    for (const [key, descriptor] of Object.entries(previous)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
    }
  });
  await render(initialSession);
  return { requests, render, settle, act: React.act, get state() { return state; }, document: window.document };
}
const overview = id => ({ requirements: [{ id, title: id }], total: 1, allTotal: 1, hasMore: false, nextOffset: 1, templates: [] });

// Mount the complete production plugin with real React/DOM and a real isolated
// KeystoneService. Only network delivery and browser layout/focus APIs are controlled.
async function mountWorkbench(t, f, options = {}) {
  const { React, createRoot, parseHTML } = domTools;
  const { window } = parseHTML('<html><body><div id="root"></div></body></html>');
  const previous = Object.fromEntries(['window', 'document', 'HTMLElement', 'IS_REACT_ACT_ENVIRONMENT'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  Object.assign(globalThis, { window, document: window.document, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
  let focused = window.document.body;
  Object.defineProperty(window.document, 'activeElement', { configurable: true, get: () => focused });
  window.HTMLElement.prototype.focus = function () { focused = this; };
  window.HTMLElement.prototype.scrollIntoView = function () {};
  // linkedom omits textarea.defaultValue reflection used by React on mount.
  // Reflect the native text content only; this adds no form policy or layout model.
  Object.defineProperty(window.HTMLTextAreaElement.prototype, 'defaultValue', { configurable: true, get() { return this.textContent; }, set(value) { this.textContent = String(value ?? ''); } });
  // linkedom omits the native details.open attribute reflection (no layout emulation).
  Object.defineProperty(window.HTMLElement.prototype, 'open', { configurable: true, get() { return this.hasAttribute('open'); }, set(value) { if (value) this.setAttribute('open', ''); else this.removeAttribute('open'); } });
  const frames = new Map(); let frameId = 0;
  window.requestAnimationFrame = callback => { frames.set(++frameId, callback); return frameId; };
  window.cancelAnimationFrame = id => frames.delete(id);
  const confirmations = [];
  window.confirm = text => { confirmations.push(text); return options.confirm !== false; };
  Object.defineProperty(window, 'crypto', { value: { randomUUID } });
  const requests = [], held = [], slots = [], dictionaries = {}, inFlight = new Set();
  let plugin, nextHold = null, session = f.leader.id;
  const wrap = envelope => ({ ok: true, value: { result: { kind: 'success', text: JSON.stringify(envelope) } } });
  const deliver = async (payload, signal, channel) => {
    const request = { payload, signal, channel, sessionId: session }; requests.push(request);
    if (nextHold?.(payload) || payload.type === 'run' && payload.action === 'wait') {
      nextHold = null;
      return new Promise(resolve => { request.resolve = resolve; held.push(request); });
    }
    const operation = (async () => {
      let envelope = await options.respond?.(payload);
      if (!envelope) envelope = await f.raw(payload, channel, f.agents.get(session) || f.leader);
      return options.networkWrapper ? options.networkWrapper(wrap(envelope), request) : wrap(envelope);
    })();
    inFlight.add(operation);
    try { return await operation; } finally { inFlight.delete(operation); }
  };
  window.__ModuleLoader__ = { load: definition => { plugin = definition.factory(name => { assert.equal(name, 'react'); return React; }); } };
  // The form seam exposes the production component and translator from the same
  // factory; it changes no component body or dependency used by that component.
  const executable = options.actionForm ? source.replace("    return {\n      inject: ['slots'", "    return { ActionForm, useT,\n      inject: ['slots'") : source;
  runInNewContext(executable, { window, document: window.document, HTMLElement: window.HTMLElement, AbortController, console,
    fetch: async (_url, request) => ({ ok: true, json: async () => deliver(JSON.parse(request.body).payload, request.signal, 'agent') }),
  });
  const ctx = {
    locale: { subscribe: () => () => {}, getSnapshot: () => options.locale || 'en', register: (_ns, values) => { Object.assign(dictionaries, values); return () => {}; }, bind: () => key => dictionaries[options.locale || 'en']?.[key] || key },
    effect: fn => fn(), inject: () => {}, slots: { inject: (_name, fn) => fn(), register: (entry, component) => slots.push({ entry, component }) },
    layout: { selectPanel: () => {} }, get: () => null,
    remote: { commands: { execute: async (_session, line, _attachments, signal) => deliver(JSON.parse(line.slice('/keystone '.length)), signal, 'user') } },
  };
  plugin.apply(ctx);
  const Conversation = slots.find(row => row.entry.name === 'conversation.view').component;
  const root = createRoot(window.document.getElementById('root'));
  let unmounted = false;
  const flush = async () => {
    for (let round = 0; round < 30; round++) {
      await React.act(async () => { await Promise.all([...inFlight]); });
      if (!inFlight.size) return;
    }
    assert.fail('Workbench RPC feedback did not settle');
  };
  let formProps = options.actionForm;
  function FormProbe(props) { return React.createElement(plugin.ActionForm, { ctx, ...props, t: plugin.useT(ctx) }); }
  const render = async (id = session, overrides = {}) => {
    session = id;
    if (formProps) formProps = { ...formProps, ...overrides, sessionId: id };
    await React.act(async () => root.render(formProps ? React.createElement(FormProbe, { ...formProps, key: formProps.spec.id }) : React.createElement(Conversation, { sessionId: id })));
    await flush();
  };
  const unmount = async () => { if (!unmounted) { unmounted = true; await React.act(async () => root.unmount()); } };
  t.after(async () => { await unmount(); for (const [key, descriptor] of Object.entries(previous)) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; } });
  const click = async node => { assert.ok(node, 'Expected a rendered control'); assert.equal(node.disabled, false, node.textContent); await React.act(async () => { node.focus(); node.dispatchEvent(new window.Event('click', { bubbles: true })); }); await flush(); };
  const change = async (node, value) => {
    assert.ok(node);
    if (node.tagName === 'SELECT') for (const option of node.options) option.selected = option.value === value;
    else node.value = value;
    await React.act(async () => node.dispatchEvent(new window.Event('change', { bubbles: true }))); await flush();
  };
  const button = (label, within = window.document) => [...within.querySelectorAll('button')].find(node => node.textContent === label);
  const flushFrames = async () => React.act(async () => { const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback()); });
  // linkedom does not implement React's native text-input change detection.
  // Invoke the mounted node's actual production handler, with real state/effects.
  const input = async (node, value) => {
    assert.ok(node, 'Expected a mounted input'); assert.equal(node.disabled, false); assert.ok(!node.readOnly);
    const props = node[Object.keys(node).find(key => key.startsWith('__reactProps$'))];
    assert.equal(typeof props?.onChange, 'function');
    await React.act(async () => { node.value = value; props.onChange({ target: node }); }); await flush();
  };
  await render();
  if (!options.actionForm) await click(button(options.locale === 'zh' ? '打开' : 'Open'));
  return { document: window.document, window, requests, held, confirmations, click, change, input, button, render, unmount, flushFrames,
    hold: predicate => { nextHold = predicate; },
    settle: async (request, envelope) => { await React.act(async () => request.resolve(wrap(envelope))); await flush(); },
    get frames() { return frames.size; },
  };
}

mountTest('production timeline renders literal raw entity types from the real Host projection', async t => {
  const React = await import('react');
  const { InsightTimeline } = runInNewContext(`${basic}\n${part('    /* KEYSTONE_INSIGHT_HELPERS_START */', '    /* KEYSTONE_INSIGHT_HELPERS_END */')}\n${part('    function internalActionLabel(', '    function historyEntityLabel(')}\n${part('    function InsightTimeline(', '    function DesignView(')}\n({InsightTimeline})`, {
    React, h: React.createElement, MESSAGES: {}, Button: 'button', Note: 'aside', Empty: 'section',
    when: value => value, shortId: value => value,
  });
  const requirement = { id: 'r', revision: 1, stories: [], stages: [], tasks: [], criteria: [], issues: [], attempts: [], integrations: [] };
  for (const entityType of ['future.type', ['task'], {}, { toString: 'task' }]) await t.test(JSON.stringify(entityType), () => {
    const data = buildInsight({ requirement, trace: { rows: [] }, relations: { relations: [] }, events: { total: 1, offset: 0, limit: 50, hasMore: false, nextOffset: null,
      events: [{ seq: 1, eventId: 'e', type: 'future.type', revision: 1, occurredAt: '2026-11-23T00:00:00Z', payload: { action: 'future_action', entityType, entityId: 'original-id' } }] } });
    assert.deepEqual(data.timeline[0].entityType, entityType, 'Host must preserve the raw entity type');
    let markup;
    assert.doesNotThrow(() => { markup = domTools.renderToStaticMarkup(React.createElement(InsightTimeline, { state: { status: 'ready', data }, t: key => key, onPage: () => {} })); });
    assert.ok(markup.includes('future.type'));
    const raw = JSON.parse(domTools.parseHTML(markup).document.querySelector('pre').textContent);
    assert.deepEqual(raw.entityType, entityType, 'complete safe JSON output, without primitive coercion');
    assert.deepEqual(raw.description, data.timeline[0].description); assert.deepEqual(raw.refs, data.timeline[0].refs);
  });
});

// Real producers build all fifteen targets in an owned SQLite/Git fixture.
// Host identity/native execution and DOM focus/layout remain controlled boundaries.
async function eventFixture(t) {
  const f = await hostFixture(t), git = promisify(execFile);
  const runGit = (...args) => git('git', ['-C', f.root, ...args], { timeout: 10000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
  await runGit('init', '-b', 'fixture-main');
  await runGit('-c', 'user.name=Keystone test', '-c', 'user.email=keystone@example.invalid', 'commit', '--allow-empty', '-m', 'fixture baseline');
  await f.create({ policy: { mode: 'every_stage', checkpoints: [] }, template: { id: 'event-client-fixture', version: '1', title: 'event fixture', stages: [
    { stageKey: 'scope', scope: 'requirement', title: 'Scope', requiredArtifacts: ['scope-brief'] },
    { stageKey: 'implementation', scope: 'story', title: 'Implementation' },
  ] } });
  const story = (await f.mutate('add_story', scopeData('同名', { acceptance: ['同文检查'] }))).result.entity;
  const delivery = (await f.mutate('add_story', scopeData('同名', { acceptance: ['同文检查'] }))).result.entity;
  const workspace = (await f.mutate('bind_workspace', { storyId: delivery.id, path: f.root })).result.entity;
  const req = await f.read(), stage = req.stages.find(row => row.storyId === story.id), deliveryStage = req.stages.find(row => row.storyId === delivery.id);
  await f.mutate('start_stage', { stageId: stage.id }); await f.mutate('start_stage', { stageId: deliveryStage.id });
  const task = (await f.mutate('add_task', { ...scopeData('同名', { acceptance: ['同文检查'] }), stageId: stage.id, inputs: 'fixture input', outputs: 'fixture output', assignee: 'fixture', readOnly: true, skills: [] })).result.entity;
  const artifact = (await f.mutate('register_artifact', { stageId: stage.id, taskId: task.id, kind: 'analysis', title: '同名', uri: 'inline:event-client', content: 'Actual registered evidence' })).result.entity;
  const criterion = (await f.read()).criteria.find(row => row.ownerId === task.id);
  const verification = (await f.mutate('record_verification', { targetType: 'task', targetId: task.id, targetVersion: task.version, criterionId: criterion.id, check: criterion.text, result: 'passed', basis: 'tool_run', evidence: 'isolated fixture check' })).result.entity;
  const issue = (await f.mutate('record_issue', { taskId: task.id, title: '同名', detail: 'isolated fixture issue', severity: 'advisory', owner: 'fixture' })).result.entity;
  const decision = (await f.mutate('record_decision', { title: '同名', reason: 'isolated fixture reason', decision: 'continue', storyIds: [story.id], taskIds: [task.id] })).result.entity;
  const relation = (await f.mutate('add_relation', { kind: 'references', fromType: 'task', fromId: task.id, toType: 'criterion', toId: criterion.id, reason: 'exact criterion ID' })).result.entity;
  await f.mutate('remove_relation', { relationId: relation.id, reason: 'history retained' });
  const attempt = (await f.run('dispatch', { taskId: task.id })).result.entity;
  const storyCheck = (await f.mutate('record_verification', { targetType: 'story', targetId: delivery.id, targetVersion: delivery.version, check: delivery.acceptance[0], result: 'passed', basis: 'tool_run', evidence: 'isolated fixture story check' })).result.entity;
  const checkpoint = (await f.report(deliveryStage.id, { verificationIds: [storyCheck.id] })).result.entity;
  await f.mutate('checkpoint_decide', { checkpointId: checkpoint.id, reportId: checkpoint.reportId, reportVersion: checkpoint.reportVersion, decision: 'approved', reason: 'fixture user command' }, 'user');
  const integration = (await f.mutate('queue_integration', { storyId: delivery.id, sourceCommit: workspace.head, targetBranch: 'fixture-main' })).result.entity;
  return { f, targets: { requirement: { id: f.requirementId }, story, stage, task, artifact, attempt, report: { id: checkpoint.reportId }, checkpoint, issue, decision, criterion, verification, integration, workspace, relation } };
}
const businessTables = f => Object.fromEntries(['requirements', 'requests', 'history', 'events'].map(table => [table, f.service.store.db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all()]));
const refControl = (mounted, type, id) => [...mounted.document.querySelectorAll('[data-ks-ref]')].find(node => node.getAttribute('data-ks-ref') === type + ':' + id);
async function openTimeline(mounted, locale = 'en') {
  await mounted.click(mounted.document.querySelector('[data-tab="insight"]'));
  await mounted.click(mounted.button(locale === 'zh' ? '时间线' : 'Timeline'));
}

mountTest('complete production Workbench navigates fifteen real event ref classes by exact ID and returns to reading', async t => {
  for (const locale of ['en', 'zh']) await t.test(locale, async t => {
    const { f, targets } = await eventFixture(t), before = businessTables(f);
    const mounted = await mountWorkbench(t, f, { locale }); await openTimeline(mounted, locale);
    for (const [type, row] of Object.entries(targets)) {
      const control = refControl(mounted, type, row.id); assert.ok(control, type + ' must have a real projected ref');
      const focusId = control.id, reading = control.closest('.ks-timeline-event'); reading.open = true;
      const technical = reading.querySelector('.ks-tech'); technical.open = true;
      const readingId = reading.id, technicalId = technical.id;
      await mounted.click(control); await mounted.flushFrames();
      const target = [...mounted.document.querySelectorAll('[data-ks-object]')].find(node => node.getAttribute('data-ks-object') === type + ':' + row.id);
      assert.ok(target, type + ' must render the exact target'); assert.equal(mounted.document.activeElement, target, type + ' programmatic focus');
      if (type === 'story') assert.equal(mounted.document.querySelector('.ks-scope select').value, row.id);
      if (type === 'criterion') assert.equal(target.textContent.includes('同文检查'), true);
      if (type === 'relation') assert.match(target.textContent, /removed|已移除/);
      await mounted.click(mounted.button(locale === 'zh' ? '返回原阅读位置' : 'Return to reading position')); await mounted.flushFrames();
      assert.equal(mounted.document.getElementById(readingId).open, true, type + ' expanded event');
      assert.equal(mounted.document.getElementById(technicalId).open, true, type + ' expanded trace');
      assert.equal(mounted.document.activeElement.id, focusId, type + ' stable return focus after DOM replacement');
    }
    assert.deepEqual(businessTables(f), before, 'navigation and all reads must leave four business tables unchanged');
    assert.equal(mounted.requests.filter(row => row.payload.type === 'mutate').length, 0);
    t.diagnostic(locale + ': fifteen actual controls/targets and return-focus assertions; isolated mount, not browser layout');
  });
});

mountTest('event original-page reads preserve raw identity and reject mismatches and late responses', async t => {
  for (const fault of ['none', 'identity', 'request', 'late', 'unmount', 'session']) await t.test(fault, async t => {
    const { f } = await eventFixture(t), before = businessTables(f);
    const mounted = await mountWorkbench(t, f); await openTimeline(mounted);
    const first = mounted.document.querySelector('.ks-timeline-event'); first.open = true;
    const button = mounted.button('Open original event record', first);
    mounted.hold(payload => payload.view === 'events'); await mounted.click(button);
    const request = mounted.held.at(-1); assert.equal(request.payload.limit, 1); assert.equal(request.payload.offset, 0);
    let result = await f.raw(request.payload); assert.equal(result.ok, true);
    if (fault === 'identity') result.result.events[0].eventId = 'wrong-event';
    if (fault === 'request') result = { ok: false, error: { code: 'NOT_FOUND', message: 'fixture missing original page' } };
    if (fault === 'late') await mounted.click(mounted.document.querySelector('[data-tab="delivery"]'));
    if (fault === 'unmount') await mounted.unmount();
    if (fault === 'session') await mounted.render('second-session');
    await mounted.settle(request, result); await mounted.flushFrames();
    if (['late', 'unmount', 'session'].includes(fault)) { assert.equal(request.signal.aborted, true); assert.equal(mounted.document.querySelector('.ks-timeline-event'), null); }
    else if (fault !== 'none') assert.match(first.textContent, /original event could not be confirmed/);
    else {
      const raw = JSON.parse([...first.querySelectorAll('pre')].at(-1).textContent);
      assert.equal(raw.eventId, result.result.events[0].eventId); assert.equal(raw.seq, result.result.events[0].seq); assert.equal(raw.requirementId, f.requirementId);
    }
    assert.deepEqual(businessTables(f), before);
  });
});

mountTest('relation navigation searches real original pages and late pages cannot overwrite the next target', async t => {
  const f = await hostFixture(t), { task } = await f.readyTask();
  for (let index = 0; index < 101; index++) {
    const check = (await f.mutate('record_verification', { targetType: 'task', targetId: task.id, targetVersion: task.version, check: '分页记录 ' + index, result: 'passed', basis: 'agent_report', evidence: 'fixture pagination only' })).result.entity;
    await f.mutate('add_relation', { kind: 'references', fromType: 'task', fromId: task.id, toType: 'verification', toId: check.id, reason: 'page ' + index });
  }
  const relation = (await f.read()).relations.at(-1), before = businessTables(f);
  const mounted = await mountWorkbench(t, f, { respond: async payload => {
    if (payload.view !== 'requirement') return null;
    const envelope = await f.raw(payload); envelope.result.requirement.relations = []; return envelope;
  } });
  await openTimeline(mounted);
  const source = refControl(mounted, 'relation', relation.id); source.closest('.ks-timeline-event').open = true;
  await mounted.click(source); await mounted.flushFrames();
  assert.deepEqual(mounted.requests.filter(row => row.payload.view === 'relations').map(row => row.payload.offset), [0, 100]);
  assert.equal(mounted.document.activeElement.getAttribute('data-ks-object'), 'relation:' + relation.id);
  await mounted.click(mounted.button('Return to reading position')); await mounted.flushFrames();
  mounted.hold(payload => payload.view === 'relations' && payload.offset === 100);
  await mounted.click(refControl(mounted, 'relation', relation.id)); const held = mounted.held.at(-1);
  assert.equal(held.payload.offset, 100);
  await mounted.click(refControl(mounted, 'task', task.id)); await mounted.flushFrames();
  assert.equal(held.signal.aborted, true);
  await mounted.settle(held, await f.raw(held.payload)); await mounted.flushFrames();
  assert.equal(mounted.document.activeElement.getAttribute('data-ks-object'), 'task:' + task.id);
  assert.equal(mounted.document.querySelector('[data-ks-object="relation:' + relation.id + '"]'), null);
  assert.deepEqual(businessTables(f), before);
});

mountTest('timeline return restores the older page, expanded trace, scrolling and stable focus after remount', async t => {
  const { f, targets } = await eventFixture(t);
  for (let index = 0; index < 60; index++) await f.mutate('record_decision', { title: 'Later record ' + index, reason: 'page boundary fixture', decision: 'continue', storyIds: [], taskIds: [] });
  const before = businessTables(f), mounted = await mountWorkbench(t, f); await openTimeline(mounted);
  assert.ok(mounted.requests.filter(row => row.payload.view === 'insight').at(-1).payload.offset > 0, 'initial latest page');
  await mounted.click(mounted.button('Older'));
  const offset = mounted.requests.filter(row => row.payload.view === 'insight').at(-1).payload.offset;
  assert.equal(offset, 0);
  const control = refControl(mounted, 'task', targets.task.id); assert.ok(control);
  const eventId = control.closest('.ks-timeline-event').id, focusId = control.id;
  control.closest('.ks-timeline-event').open = true; control.closest('.ks-timeline-event').querySelector('.ks-tech').open = true;
  mounted.document.querySelector('.ks-root').scrollTop = 123; mounted.document.querySelector('.ks-timeline-scroll').scrollLeft = 47;
  await mounted.click(control); await mounted.flushFrames();
  await mounted.click(mounted.button('Return to reading position')); await mounted.flushFrames();
  assert.equal(mounted.requests.filter(row => row.payload.view === 'insight').at(-1).payload.offset, offset);
  assert.equal(mounted.document.getElementById(eventId).open, true); assert.equal(mounted.document.getElementById(eventId).querySelector('.ks-tech').open, true);
  assert.equal(mounted.document.activeElement.id, focusId); assert.equal(mounted.document.querySelector('.ks-root').scrollTop, 123); assert.equal(mounted.document.querySelector('.ks-timeline-scroll').scrollLeft, 47);
  assert.deepEqual(businessTables(f), before);
});

mountTest('Story reading rows use real readiness facts, complete Story pages and honest empty states', async t => {
  const f = await hostFixture(t), { stories, stage } = await f.readyTask();
  for (let index = 0; index < 100; index++) await f.mutate('add_task', { title: 'Paged task ' + index, goal: 'Fixture-only paged task',
    scope: 'Fixture-only paged task', nonGoals: [], acceptance: ['Recorded'], qualityChecks: [], stageId: stage.id, inputs: 'Fixture input', outputs: 'Recorded output', assignee: 'fixture' });
  const requirement = await f.read(), story = stories[0], empty = stories[1];
  assert.equal(requirement.tasks.filter(row => row.storyId === story.id).length, 101);
  const before = businessTables(f), mounted = await mountWorkbench(t, f);
  const overview = mounted.document.querySelector('.ks-overview');
  assert.ok(overview.textContent.includes('Accepted 0 / 101'), 'the Host readiness n/m is shown verbatim');
  assert.ok(overview.textContent.includes('No execution tasks yet'));
  assert.ok(overview.textContent.includes('No registered results yet'));
  assert.ok(!/\b0\s?%|\b100\s?%/.test(overview.textContent), 'no invented percentage');
  assert.ok(!overview.textContent.includes('0 / 0'), 'an empty Story never renders a zero fraction');
  const requestsBefore = mounted.requests.filter(row => row.payload.view === 'readiness' && row.payload.storyId === story.id).length;
  await mounted.click(mounted.document.getElementById('ks-story-toggle-' + story.id));
  const pages = mounted.requests.filter(row => row.payload.view === 'readiness' && row.payload.storyId === story.id).slice(requestsBefore);
  const offsets = pages.map(row => row.payload.offset);
  assert.ok(pages.length > 1, 'the Host caps one response below 101 Story rows, so a single first page is not the Story total');
  assert.equal(offsets[0], 0);
  assert.equal(new Set(offsets).size, offsets.length, 'no page is requested twice');
  assert.deepEqual(offsets, [...offsets].sort((a, b) => a - b), 'pages advance through the full Story scope');
  assert.ok(pages.every(row => row.payload.limit === 100));
  assert.equal(mounted.document.querySelectorAll('[data-ks-story-task]').length, 101, 'the expanded Story lists every task row');
  assert.match(mounted.document.querySelector('[data-ks-story-task]').textContent, /Current acceptance is not established/);
  await mounted.click(mounted.document.getElementById('ks-story-toggle-' + empty.id));
  const shared = (await f.read()).stages.find(row => row.stageKey === 'scope');
  assert.equal(mounted.document.querySelectorAll('[data-ks-story-shared-stage="' + shared.id + '"]').length, 1, 'shared stage appears once');
  assert.equal(mounted.document.querySelectorAll('[data-ks-story-stage="' + shared.id + '"]').length, 0, 'shared stage never repeats inside a Story panel');
  assert.equal(mounted.document.querySelectorAll('[data-ks-story-stage="' + stage.id + '"]').length, 1, 'own stage appears once');
  assert.deepEqual(businessTables(f), before);
  t.diagnostic('101 real tasks forced readiness page 2; the expanded Story listed all rows and the shared stage rendered once');
});

mountTest('Story expansion restores tab, scope, open rows, focus and scroll after exact object navigation', async t => {
  const { f, task, stories, mounted } = await navigationWorkbench(t);
  const story = stories.find(row => row.id === task.storyId);
  const before = businessTables(f);
  await mounted.click(mounted.document.getElementById('ks-story-toggle-' + story.id));
  const locate = mounted.document.getElementById('ks-story-task-' + task.id);
  assert.ok(locate, 'the expanded Story exposes an exact task control');
  assert.equal(locate.textContent, 'Locate task');
  mounted.document.querySelector('.ks-root').scrollTop = 87;
  await mounted.click(locate); await mounted.flushFrames();
  assert.equal(mounted.document.querySelector('[data-tab="work"]').getAttribute('aria-selected'), 'true');
  assert.equal(mounted.document.querySelector('.ks-scope select').value, story.id);
  assert.ok(mounted.document.querySelector('[data-ks-object="task:' + task.id + '"]'), 'the exact task is located');
  await mounted.click(mounted.button('Return to reading position')); await mounted.flushFrames();
  assert.equal(mounted.document.querySelector('[data-tab="overview"]').getAttribute('aria-selected'), 'true');
  assert.equal(mounted.document.querySelector('.ks-scope select').value, '*');
  assert.equal(mounted.document.getElementById('ks-story-toggle-' + story.id).getAttribute('aria-expanded'), 'true');
  assert.equal(mounted.document.activeElement.id, 'ks-story-task-' + task.id, 'the exact Story control keeps focus');
  assert.equal(mounted.document.querySelector('.ks-root').scrollTop, 87);
  assert.equal(mounted.button('Return to reading position'), undefined);
  assert.deepEqual(businessTables(f), before);
  t.diagnostic('Story expansion survived exact task navigation with tab/scope/focus/scroll restored; no business write');
});

mountTest('late Story page reads cannot navigate back from a newer manual view', async t => {
  const { f, task, stories, mounted } = await navigationWorkbench(t);
  const story = stories.find(row => row.id === task.storyId);
  mounted.hold(payload => payload.view === 'readiness' && payload.storyId === story.id);
  await mounted.click(mounted.document.getElementById('ks-story-toggle-' + story.id));
  const held = mounted.held.at(-1);
  assert.ok(held, 'the expanded Story read is in flight');
  assert.equal(held.payload.offset, 0); assert.equal(held.payload.limit, 100);
  await mounted.click(mounted.document.querySelector('[data-tab="delivery"]'));
  const panel = mounted.document.querySelector('[role="tabpanel"]').getAttribute('aria-labelledby');
  await mounted.settle(held, await f.raw(held.payload)); await mounted.flushFrames();
  assert.equal(mounted.document.querySelector('[role="tabpanel"]').getAttribute('aria-labelledby'), panel);
  assert.equal(mounted.document.querySelector('[data-tab="delivery"]').getAttribute('aria-selected'), 'true');
  assert.equal(mounted.document.querySelector('.ks-scope select').value, '*');
  assert.equal(mounted.button('Return to reading position'), undefined);
});

mountTest('return focuses the Story and explains when the original Story control disappeared', async t => {
  const { f, task, stories, mounted } = await navigationWorkbench(t);
  const story = stories.find(row => row.id === task.storyId);
  await mounted.click(mounted.document.getElementById('ks-story-toggle-' + story.id));
  await mounted.click(mounted.document.getElementById('ks-story-task-' + task.id)); await mounted.flushFrames();
  assert.equal(mounted.document.querySelector('.ks-scope select').value, story.id);
  await f.mutate('cancel_task', { taskId: task.id, reason: 'focus fallback fixture' });
  await mounted.click(mounted.document.querySelector('button[aria-label="Refresh"]'));
  await mounted.click(mounted.button('Return to reading position')); await mounted.flushFrames();
  assert.equal(mounted.document.activeElement, mounted.document.getElementById('ks-story-toggle-' + story.id));
  assert.match(mounted.document.body.textContent, /focus returned to its Story/i);
});

mountTest('opening the latest result returns focus to that exact Story control instead of a false fallback', async t => {
  const { f, task, stories, mounted } = await navigationWorkbench(t);
  const story = stories.find(row => row.id === task.storyId);
  const latest = (await f.read()).artifacts.find(row => row.taskId === task.id);
  const before = businessTables(f);
  const entry = mounted.document.getElementById('ks-story-latest-' + story.id);
  assert.ok(entry, 'the Story exposes an exact latest-result control');
  mounted.document.querySelector('.ks-root').scrollTop = 64;
  await mounted.click(entry); await mounted.flushFrames();
  assert.equal(mounted.document.querySelector('[data-tab="delivery"]').getAttribute('aria-selected'), 'true', 'evidence belongs to the delivery tab group');
  assert.equal(mounted.document.querySelector('.ks-scope select').value, story.id);
  await mounted.click(mounted.button('Return to reading position')); await mounted.flushFrames();
  assert.equal(mounted.document.activeElement.id, 'ks-story-latest-' + story.id, 'the same result control regains focus');
  assert.doesNotMatch(mounted.document.body.textContent, /focus returned to its Story/i, 'no false disappearance notice');
  assert.equal(mounted.document.querySelector('.ks-root').scrollTop, 64);
  assert.deepEqual(businessTables(f), before);
  assert.ok(latest, 'fixture registered one exact artifact');
});

mountTest('missing current targets, unavailable refs and off-page criteria never select same text', async t => {
  const { f, targets } = await eventFixture(t);
  const mounted = await mountWorkbench(t, f, { respond: async payload => {
    if (!['requirement', 'insight'].includes(payload.view)) return null;
    const envelope = await f.raw(payload);
    if (payload.view === 'requirement') envelope.result.requirement.issues = [];
    else {
      envelope.result.coverage = [];
      // Controlled stale availability annotation; the real object stays in the fixture.
      for (const event of envelope.result.timeline) for (const ref of event.refs.items) if (ref.type === 'workspace') ref.available = false;
    }
    return envelope;
  } });
  await openTimeline(mounted);
  const unavailable = refControl(mounted, 'workspace', targets.workspace.id);
  assert.equal(unavailable.disabled, true); assert.match(unavailable.parentElement.textContent, /Current object unavailable/);
  await mounted.click(refControl(mounted, 'issue', targets.issue.id)); await mounted.flushFrames();
  assert.match(mounted.document.body.textContent, /exact target is unavailable/);
  assert.equal(mounted.document.querySelector('[data-ks-object="issue:' + targets.issue.id + '"]'), null);
  assert.equal(mounted.requests.some(row => row.payload.view === 'issue'), false, 'no invented detail API');
  await mounted.click(mounted.button('Return to reading position')); await mounted.flushFrames();
  await mounted.click(refControl(mounted, 'criterion', targets.criterion.id)); await mounted.flushFrames();
  assert.equal(mounted.document.activeElement.getAttribute('data-ks-object'), 'criterion:' + targets.criterion.id);
  assert.match(mounted.document.activeElement.textContent, /同文检查/);
});

mountTest('loading insight targets do not report a false missing target and foreign details remain explicit failures', async t => {
  const { f, targets } = await eventFixture(t);
  const mounted = await mountWorkbench(t, f, { respond: async payload => {
    if (payload.view === 'requirement') { const envelope = await f.raw(payload); envelope.result.requirement.artifacts = []; return envelope; }
    if (payload.view === 'artifact') { const envelope = await f.raw(payload); envelope.result.artifact.storyId = 'foreign-story'; return envelope; }
    return null;
  } });
  await openTimeline(mounted);
  mounted.hold(payload => payload.view === 'insight');
  await mounted.click(refControl(mounted, 'criterion', targets.criterion.id)); const held = mounted.held.at(-1);
  await mounted.flushFrames(); assert.doesNotMatch(mounted.document.body.textContent, /exact target has no visible row/);
  await mounted.settle(held, await f.raw(held.payload)); await mounted.flushFrames();
  assert.equal(mounted.document.activeElement.getAttribute('data-ks-object'), 'criterion:' + targets.criterion.id);
  await mounted.click(mounted.button('Return to reading position')); await mounted.flushFrames();
  await mounted.click(refControl(mounted, 'artifact', targets.artifact.id)); await mounted.flushFrames();
  assert.match(mounted.document.body.textContent, /INVALID_DETAIL/); assert.doesNotMatch(mounted.document.body.textContent, /separately read detail/);
});

// Real contract, fields and readonly readiness DTOs; only the form's read delivery
// is deferred so edits can occur before the successful observation returns.
async function rebaseForm(t, { json = false } = {}) {
  assert.ok(domTools, 'Rebase regressions require React/ReactDOM/linkedom; do not silently skip');
  const f = await hostFixture(t), { task } = await f.readyTask();
  const artifact = (await f.mutate('register_artifact', { stageId: task.stageId, taskId: task.id, title: 'Form fixture', kind: 'document', uri: 'inline:form-fixture', content: 'Isolated form evidence' })).result.entity;
  const snapshot = await f.read();
  const query = { type: 'query', view: 'readiness', requirementId: f.requirementId, taskId: task.id, offset: 0, limit: 1 };
  const original = (await f.raw(query)).result;
  const originalAction = original.items[0].actions.find(row => row.action === 'submit_task');
  assert.ok(originalAction);
  const spec = { id: 'rebase-form', action: 'submit_task', sessionId: f.leader.id, projectRoot: f.root,
    requirementId: f.requirementId, revision: snapshot.revision, snapshot, advanced: json,
    seed: { ...originalAction.seed, summary: 'before click', artifactIds: [artifact.id] },
    projection: { observation: original, action: originalAction } };
  const added = (await f.mutate('add_task', { ...scopeData('New directory target'), stageId: task.stageId, inputs: 'fixture', outputs: 'fixture', assignee: 'fixture', readOnly: true, skills: [] })).result.entity;
  const requirement = await f.read(), before = businessTables(f), reads = [], submissions = [];
  let current = original;
  const readiness = { current: observation => observation === current,
    observe: target => new Promise((resolve, reject) => reads.push({ target, resolve, reject })) };
  const mounted = await mountWorkbench(t, f, { actionForm: { spec, requirement, projectRoot: f.root,
    capabilities: { canMutate: true }, writeBusy: false, unresolved: false, readiness, onNavigate: () => {}, onClose: () => {},
    onSubmit: async (...args) => { submissions.push(args); return { ok: true }; } } });
  const field = name => { const label = [...mounted.document.querySelectorAll('label')].find(node => node.textContent.replace(/\s*\*$/, '').trim() === name); return mounted.document.getElementById(label?.getAttribute('for')); };
  const begin = async () => { await mounted.click(mounted.button('I reviewed the new snapshot; use its revision')); assert.ok(reads.length); return reads.at(-1); };
  const settle = async (read, { error, transform = value => value, isCurrent = true } = {}) => {
    const observation = transform((await f.raw(query)).result); current = isCurrent ? observation : null;
    await domTools.React.act(async () => { if (error) read.reject(error); else read.resolve(observation); });
  };
  const assertReadOnly = () => assert.deepEqual(businessTables(f), before, 'Fixture preparation precedes this snapshot; form reads write none of four business tables');
  return { f, task, added, mounted, spec, requirement, reads, submissions, field, begin, settle, assertReadOnly };
}

mountTest('ActionForm rebase preserves edits made during a successful deferred observation', async t => {
  for (const mode of ['form', 'valid JSON', 'invalid JSON']) await t.test(mode, async t => {
    const probe = await rebaseForm(t, { json: mode !== 'form' }), { mounted } = probe;
    const read = await probe.begin();
    const latest = mode === 'invalid JSON' ? '{latest invalid input' : mode === 'valid JSON' ? JSON.stringify({ ...probe.spec.seed, summary: 'typed while awaiting' }) : 'typed while awaiting';
    await mounted.input(mode === 'form' ? probe.field('Summary') : mounted.document.querySelector('.ks-json'), latest);
    await probe.settle(read);
    assert.equal(mode === 'form' ? probe.field('Summary').value : mounted.document.querySelector('.ks-json').value, latest, 'A successful old read must preserve the literal latest input');
    assert.match(mounted.document.querySelector('.ks-meta').textContent, new RegExp(String(probe.spec.revision) + '$'), 'Discarded result must not partially advance the base revision');
    assert.doesNotMatch(mounted.document.body.textContent, /Using revision/);
    assert.equal(mounted.document.querySelector('button[type="submit"]').disabled, true, 'Old projection/base remain stale');
    probe.assertReadOnly();
  });
});

mountTest('ActionForm rebase commits an unedited result with its current directory, projection and revision', async t => {
  for (const json of [false, true]) await t.test(json ? 'JSON' : 'form', async t => {
    const probe = await rebaseForm(t, { json }), { mounted } = probe;
    if (!json) assert.equal([...probe.field('Task').options].some(row => row.value === probe.added.id), false);
    await probe.settle(await probe.begin());
    assert.match(mounted.document.body.textContent, new RegExp('Using revision ' + probe.requirement.revision));
    assert.equal(mounted.document.querySelector('button[type="submit"]').disabled, false);
    if (json) assert.equal(JSON.parse(mounted.document.querySelector('.ks-json').value).summary, 'before click');
    else { assert.equal(probe.field('Summary').value, 'before click'); assert.equal([...probe.field('Task').options].some(row => row.value === probe.added.id), true); }
    const form = mounted.document.querySelector('form');
    await domTools.React.act(async () => form.dispatchEvent(new mounted.window.Event('submit', { bubbles: true, cancelable: true })));
    assert.equal(probe.submissions.length, 1);
    const [spec, data, revision, projection] = probe.submissions[0];
    assert.equal(spec, probe.spec); assert.equal(data.summary, 'before click'); assert.equal(revision, probe.requirement.revision);
    assert.equal(projection.observation.requirementRevision, revision); assert.equal(projection.action.seed.taskId, probe.task.id);
    probe.assertReadOnly(); // onSubmit is deliberately captured, not a business write.
  });
});

mountTest('ActionForm rebase invalidates reads on reset, mode changes, changed targets and close', async t => {
  for (const intent of ['reset', 'to JSON', 'to form', 'invalid mode switch', 'JSON target', 'form target', 'close', 'cancel']) await t.test(intent, async t => {
    const json = ['to form', 'invalid mode switch', 'JSON target'].includes(intent);
    const probe = await rebaseForm(t, { json }), { mounted } = probe;
    if (intent === 'reset') await mounted.input(probe.field('Summary'), 'discarded by explicit reset');
    const read = await probe.begin(); let expected = 'before click';
    if (intent === 'reset') {
      await mounted.click(mounted.button('Reset to captured data'));
    } else if (intent === 'to JSON') await mounted.click(mounted.button('Use schema-prefilled JSON'));
    else if (intent === 'to form') await mounted.click(mounted.button('Use form'));
    else if (intent === 'invalid mode switch') {
      expected = '{invalid mode input'; await mounted.input(mounted.document.querySelector('.ks-json'), expected);
      await mounted.click(mounted.button('Use form')); assert.match(mounted.document.body.textContent, /INVALID_JSON/);
    } else if (intent === 'JSON target') {
      expected = JSON.stringify({ ...probe.spec.seed, taskId: probe.added.id, summary: 'new target draft' });
      await mounted.input(mounted.document.querySelector('.ks-json'), expected);
    } else if (intent === 'form target') await mounted.change(probe.field('Task'), '');
    else await mounted.click(mounted.button(intent === 'close' ? 'Close' : 'Cancel editing'));
    await probe.settle(read);
    const textarea = mounted.document.querySelector('.ks-json');
    if (intent === 'to JSON') assert.equal(JSON.parse(textarea.value).summary, expected);
    else if (textarea) assert.equal(textarea.value, intent === 'to form' ? JSON.stringify(probe.spec.seed) : expected);
    else assert.equal(probe.field('Summary').value, expected);
    if (intent === 'form target') assert.equal(probe.field('Task').value, '');
    assert.doesNotMatch(mounted.document.body.textContent, /Using revision/);
    assert.match(mounted.document.querySelector('.ks-meta').textContent, new RegExp(String(probe.spec.revision) + '$'));
    probe.assertReadOnly();
  });
});

mountTest('ActionForm rebase ignores responses after context replacement or unmount', async t => {
  for (const change of ['requirement', 'session', 'projectRoot', 'ctx', 'spec', 'unmount']) await t.test(change, async t => {
    const probe = await rebaseForm(t), { mounted } = probe;
    const read = await probe.begin();
    if (change === 'unmount') await mounted.unmount();
    else if (change === 'session') await mounted.render('second-session');
    else if (change === 'ctx') await mounted.render(undefined, { ctx: { locale: { subscribe: () => () => {}, getSnapshot: () => 'en', bind: () => key => key } } });
    else await mounted.render(undefined, { [change]: change === 'projectRoot' ? '/changed-workspace' : change === 'spec' ? { ...probe.spec, id: 'new-spec', seed: { ...probe.spec.seed, summary: 'new editor input' } } : { ...probe.requirement, revision: probe.requirement.revision + 1 } });
    await probe.settle(read);
    assert.doesNotMatch(mounted.document.body.textContent, /Using revision/);
    if (change !== 'unmount') assert.equal(mounted.document.querySelector('textarea:not(.ks-json)')?.value, change === 'spec' ? 'new editor input' : 'before click');
    else assert.equal(mounted.document.querySelector('form'), null);
    probe.assertReadOnly();
  });
});

mountTest('ActionForm rebase cannot regain ownership after a context changes away and back', async t => {
  for (const context of ['session', 'requirement']) await t.test(context, async t => {
    const probe = await rebaseForm(t), { mounted } = probe;
    const read = await probe.begin();
    if (context === 'session') { await mounted.render('second-session'); await mounted.render(probe.spec.sessionId); }
    else { await mounted.render(undefined, { requirement: { ...probe.requirement } }); await mounted.render(undefined, { requirement: probe.requirement }); }
    await probe.settle(read);
    assert.doesNotMatch(mounted.document.body.textContent, /Using revision/);
    assert.match(mounted.document.querySelector('.ks-meta').textContent, new RegExp(String(probe.spec.revision) + '$'));
    probe.assertReadOnly();
  });
});

mountTest('ActionForm rebase keeps the newest request owner through old success and failure finalizers', async t => {
  for (const order of ['old first', 'new first', 'old rejects']) await t.test(order, async t => {
    const probe = await rebaseForm(t), { mounted } = probe;
    const old = await probe.begin();
    await mounted.input(probe.field('Summary'), 'new request input');
    const latest = await probe.begin(); assert.notEqual(old, latest);
    if (order === 'new first') {
      await probe.settle(latest); await probe.settle(old);
    } else { await probe.settle(old, order === 'old rejects' ? { error: new Error('old failed read') } : {}); await probe.settle(latest); }
    assert.equal(probe.field('Summary').value, 'new request input');
    assert.match(mounted.document.body.textContent, new RegExp('Using revision ' + probe.requirement.revision));
    assert.doesNotMatch(mounted.document.body.textContent, /old failed read/);
    probe.assertReadOnly();
  });
});

mountTest('ActionForm rebase retains seed/current guards and reports only a current read failure', async t => {
  for (const fault of ['seed mismatch', 'not current', 'failure']) await t.test(fault, async t => {
    const probe = await rebaseForm(t), { mounted } = probe;
    const read = await probe.begin();
    await probe.settle(read, fault === 'failure' ? { error: new Error('current failed read') } : fault === 'not current' ? { isCurrent: false } : {
      transform: observation => { observation.items[0].actions.find(row => row.action === 'submit_task').seed.taskId = 'foreign-task'; return observation; },
    });
    assert.equal(probe.field('Summary').value, 'before click');
    assert.doesNotMatch(mounted.document.body.textContent, /Using revision/);
    assert.match(mounted.document.body.textContent, fault === 'failure' ? /current failed read/ : /READINESS_STALE/);
    assert.equal(mounted.document.querySelector('button[type="submit"]').disabled, true);
    probe.assertReadOnly();
  });
});

mountTest('complete Workbench rebase preserves live edits with real useReadiness and refreshes on a later unedited attempt', async t => {
  assert.ok(domTools, 'Real DOM dependencies are required');
  const f = await hostFixture(t), { task } = await f.readyTask();
  await f.mutate('register_artifact', { stageId: task.stageId, taskId: task.id, title: 'Workbench form fixture', kind: 'document', uri: 'inline:workbench-form', content: 'Isolated evidence' });
  const capturedRevision = (await f.read()).revision;
  const mounted = await mountWorkbench(t, f);
  await mounted.click(mounted.document.querySelector('[data-tab="work"]'));
  await mounted.click(mounted.button('View task and next steps'));
  await mounted.click(mounted.button('Submit existing results'));
  const summary = () => mounted.document.querySelector('.ks-editor textarea:not(.ks-json)');
  await mounted.input(summary(), 'before click');
  // Deliver the real revision watcher rather than clicking background controls
  // behind the modal. Preparation writes only the isolated fixture.
  await f.mutate('record_issue', { title: 'Concurrent work', detail: 'Fixture watcher delivery', severity: 'advisory', owner: 'fixture' });
  const before = businessTables(f), currentRevision = (await f.read()).revision;
  const watcher = mounted.held.find(row => row.payload.action === 'wait' && !row.signal.aborted);
  assert.ok(watcher); await mounted.settle(watcher, await f.raw(watcher.payload));
  const rebase = async () => {
    mounted.hold(payload => payload.view === 'readiness' && payload.limit === 1);
    await mounted.click(mounted.button('I reviewed the new snapshot; use its revision'));
    const request = mounted.held.at(-1); assert.equal(request.payload.view, 'readiness'); return request;
  };
  const old = await rebase();
  await mounted.input(summary(), 'typed while awaiting');
  await mounted.settle(old, await f.raw(old.payload));
  assert.equal(summary().value, 'typed while awaiting');
  assert.equal(mounted.document.querySelector('.ks-editor button[type="submit"]').disabled, true);
  assert.match(mounted.document.querySelector('.ks-editor .ks-meta').textContent, new RegExp(String(capturedRevision) + '$'));
  assert.doesNotMatch(mounted.document.querySelector('.ks-editor').textContent, /Using revision/);
  const latest = await rebase(); await mounted.settle(latest, await f.raw(latest.payload));
  assert.equal(summary().value, 'typed while awaiting');
  assert.match(mounted.document.querySelector('.ks-editor').textContent, new RegExp('Using revision ' + currentRevision));
  assert.equal(mounted.document.querySelector('.ks-editor button[type="submit"]').disabled, false);
  assert.deepEqual(businessTables(f), before, 'All post-preparation reads leave requirements/requests/history/events unchanged');
  assert.equal(mounted.requests.filter(row => row.payload.type === 'mutate').length, 0);
});

const unavailableReadiness = payload => payload.view === 'readiness' ? { ok: false, error: { code: 'UNKNOWN_ACTION', message: 'Old Host readiness unavailable' } } : null;

mountTest('complete Workbench exposes original run intent when readiness is unavailable or errors', async t => {
  for (const code of ['UNKNOWN_ACTION', 'READINESS_FAILED']) await t.test(code, async t => {
    const f = await hostFixture(t); const { task } = await f.readyTask();
    const mounted = await mountWorkbench(t, f, { respond: payload => payload.view === 'readiness' ? { ok: false, error: { code, message: code } } : null });
    await mounted.click(mounted.document.querySelector('[data-tab="work"]'));
    await mounted.click(mounted.button('View task and next steps'));
    const fallback = mounted.button('Try original action (Host checks apply) · Start execution');
    assert.ok(fallback, 'Dispatch fallback must remain reachable');
    await mounted.click(fallback);
    const dispatch = mounted.requests.find(row => row.payload.type === 'run' && row.payload.action === 'dispatch');
    assert.equal(dispatch.channel, 'agent'); assert.equal(dispatch.payload.data.taskId, task.id);
    assert.equal(f.controls.length, 1);
    for (const action of ['reconcile', 'cancel']) {
      const label = action === 'cancel' ? 'Request stop' : 'Check execution status';
      const control = mounted.button('Try original action (Host checks apply) · ' + label);
      assert.ok(control, action + ' fallback must remain reachable');
      await mounted.click(control);
      const request = mounted.requests.filter(row => row.payload.type === 'run' && row.payload.action === action).at(-1);
      assert.equal(request.channel, 'agent'); assert.equal(request.payload.data.attemptId, f.service.store.get(f.requirementId).attempts[0].id);
    }
    assert.equal(mounted.confirmations.length, 1);
    assert.match(mounted.document.body.textContent, /Stop intent recorded/);
  });
});

mountTest('complete Workbench original run keeps capability, busy, confirmation, CAS and uncertain retry guards', async t => {
  for (const restriction of ['permission', 'native']) await t.test(restriction, async t => {
    const f = await hostFixture(t); await f.readyTask();
    const mounted = await mountWorkbench(t, f, { respond: async payload => {
      if (payload.view === 'readiness') return unavailableReadiness(payload);
      if (payload.view !== 'requirement') return null;
      const value = await f.raw(payload);
      value.capabilities[restriction === 'permission' ? 'canMutate' : 'nativeExecution'] = false;
      return value;
    } });
    await mounted.click(mounted.document.querySelector('[data-tab="work"]'));
    await mounted.click(mounted.button('View task and next steps'));
    assert.equal(mounted.button('Try original action (Host checks apply) · Start execution').disabled, true);
    assert.equal(mounted.requests.filter(row => row.payload.type === 'run' && row.payload.action !== 'wait').length, 0);
  });
  await t.test('busy and stale Host CAS', async t => {
    const f = await hostFixture(t); await f.readyTask();
    const mounted = await mountWorkbench(t, f, { respond: unavailableReadiness });
    await mounted.click(mounted.document.querySelector('[data-tab="work"]'));
    await mounted.click(mounted.button('View task and next steps'));
    mounted.hold(payload => payload.type === 'run' && payload.action === 'dispatch');
    await mounted.click(mounted.button('Try original action (Host checks apply) · Start execution'));
    const request = mounted.held.at(-1);
    assert.equal(mounted.button('Try original action (Host checks apply) · Start execution').disabled, true);
    await f.mutate('record_issue', { title: 'Concurrent fixture write', detail: 'CAS guard must reject captured revision', severity: 'advisory', owner: 'fixture' });
    const refused = await f.raw(request.payload); assert.equal(refused.error.code, 'STALE_REVISION');
    await mounted.settle(request, refused);
    assert.match(mounted.document.body.textContent, /STALE_REVISION/); assert.equal(f.controls.length, 0);
    assert.equal(mounted.button('Retry the exact request'), undefined);
    assert.doesNotMatch(mounted.document.body.textContent, /The operation outcome is unconfirmed\./);
  });
  await t.test('stop confirmation', async t => {
    const f = await hostFixture(t); const { task } = await f.readyTask(); await f.run('dispatch', { taskId: task.id });
    const mounted = await mountWorkbench(t, f, { respond: unavailableReadiness, confirm: false });
    await mounted.click(mounted.document.querySelector('[data-tab="work"]'));
    await mounted.click(mounted.button('Try original action (Host checks apply) · Request stop'));
    assert.equal(mounted.confirmations.length, 1);
    assert.equal(mounted.requests.filter(row => row.payload.action === 'cancel').length, 0);
  });
  await t.test('saved write and uncertain replay', async t => {
    const f = await hostFixture(t); await f.readyTask();
    const mounted = await mountWorkbench(t, f, { respond: unavailableReadiness });
    await mounted.click(mounted.document.querySelector('[data-tab="work"]'));
    await mounted.click(mounted.button('View task and next steps'));
    mounted.hold(payload => payload.type === 'run' && payload.action === 'dispatch');
    await mounted.click(mounted.button('Try original action (Host checks apply) · Start execution'));
    const first = mounted.held.at(-1), saved = await f.raw(first.payload);
    assert.equal(saved.ok, true); assert.equal(f.controls.length, 1);
    await mounted.settle(first, null); // Write happened; only its response was lost/malformed.
    mounted.hold(payload => payload.type === 'run' && payload.action === 'dispatch');
    await mounted.click(mounted.button('Retry the exact request'));
    const replay = mounted.held.at(-1);
    assert.deepEqual(replay.payload, first.payload); assert.equal(first.channel, 'agent'); assert.equal(replay.channel, 'agent');
    await mounted.settle(replay, await f.raw(replay.payload));
    assert.equal(f.controls.length, 1);
    assert.equal((await f.read()).revision, saved.revision);
  });
});

mountTest('complete Workbench retains an incomplete dispatch receipt and replays the same saved intent once', async t => {
  for (const [label, wrapper] of [
    ['null result', { ok: true, value: { result: null } }],
    ['missing result', { ok: true, value: {} }], ['null value', { ok: true, value: null }],
    ['missing value', { ok: true }], ['non-object result', { ok: true, value: { result: false } }],
  ]) for (const projected of [false, true]) await t.test(label + (projected ? ' projected' : ' original'), async t => {
    const f = await hostFixture(t); const { task } = await f.readyTask();
    let delivered = 0;
    const mounted = await mountWorkbench(t, f, {
      respond: projected ? undefined : unavailableReadiness,
      networkWrapper: (response, request) => {
        if (request.payload.action !== 'dispatch') return response;
        assert.equal(JSON.parse(response.value.result.text).ok, true, 'Only a successful Host write is perturbed');
        return delivered++ === 0 ? wrapper : response;
      },
    });
    await mounted.click(mounted.document.querySelector('[data-tab="work"]'));
    await mounted.click(mounted.button('View task and next steps'));
    if (projected && !mounted.button('Start execution')) await mounted.click(mounted.button('Check: Start execution'));
    await mounted.click(mounted.button(projected ? 'Start execution' : 'Try original action (Host checks apply) · Start execution'));
    const first = mounted.requests.find(row => row.payload.action === 'dispatch');
    const saved = await f.read();
    assert.equal(first.channel, 'agent'); assert.equal(first.payload.data.taskId, task.id);
    assert.equal(saved.attempts.length, 1); assert.equal(saved.attempts[0].requestId, first.payload.requestId);
    assert.equal(saved.attempts[0].inputVersion.taskVersion, task.version); assert.equal(f.controls.length, 1);
    const retry = mounted.button('Retry the exact request');
    t.diagnostic(JSON.stringify({ label, projected, savedAttempt: true, nativeStarts: f.controls.length,
      retryVisible: !!retry, uncertainNotice: mounted.document.body.textContent.includes('The operation outcome is unconfirmed.'), channel: first.channel }));
    assert.ok(retry, 'A saved dispatch with a missing result must retain its exact-request retry');
    assert.equal(retry.disabled, false, 'The write finalizer must release busy');
    assert.match(mounted.document.body.textContent, /The operation outcome is unconfirmed\./);
    assert.ok(mounted.document.body.textContent.includes(first.payload.requestId));
    await mounted.click(mounted.button('Refresh to check outcome'));
    assert.equal(mounted.requests.filter(row => row.payload.action === 'dispatch').length, 1, 'Refreshing facts must not retry the write');
    await mounted.click(mounted.button('Retry the exact request'));
    const replay = mounted.requests.filter(row => row.payload.action === 'dispatch').at(-1);
    assert.deepEqual(replay.payload, first.payload); assert.equal(replay.channel, first.channel); assert.equal(replay.sessionId, first.sessionId);
    assert.equal(delivered, 2); assert.equal(f.controls.length, 1);
    const after = await f.read();
    assert.equal(after.revision, saved.revision); assert.equal(after.attempts.length, 1);
    assert.equal(mounted.button('Retry the exact request'), undefined);
    assert.doesNotMatch(mounted.document.body.textContent, /The operation outcome is unconfirmed\./);
    assert.match(mounted.document.body.textContent, /Execution has been arranged/);
    t.diagnostic(JSON.stringify({ label, projected, replaySamePayload: true, revisionUnchanged: true, nativeStarts: f.controls.length, pendingCleared: true }));
  });
});

async function navigationWorkbench(t) {
  const f = await hostFixture(t); const { task, stories } = await f.readyTask();
  await f.mutate('register_artifact', { stageId: task.stageId, taskId: task.id, title: 'Task evidence', kind: 'document', uri: 'inline:task-evidence', content: 'Navigation fixture' });
  const reportId = (await f.read()).reports[0].id;
  const mounted = await mountWorkbench(t, f, { respond: async payload => {
    if (!['requirement', 'readiness'].includes(payload.view)) return null;
    const envelope = await f.raw(payload);
    if (payload.view === 'requirement') envelope.result.requirement.reports = []; // Detail remains in the real Service.
    else for (const row of envelope.result.items) if (row.targetType === 'task') row.facts.acceptanceReason = {
      code: 'MISSING_ARTIFACT', reasonKey: 'readiness.targetMissing', params: {}, refs: [
        { type: 'report', id: reportId, title: 'Delayed report' }, { type: 'report', id: 'missing-report', title: 'Missing report' },
        { type: 'task', id: task.id, title: 'Exact task' },
      ],
    };
    return envelope;
  } });
  return { f, task, stories, reportId, mounted };
}

mountTest('complete Workbench late detail success and NOT_FOUND cannot overwrite a newer group or subtab intent', async t => {
  for (const [label, subtab] of [['Delayed report', false], ['Missing report', true]]) await t.test(label, async t => {
    const { f, mounted } = await navigationWorkbench(t);
    await mounted.click(mounted.document.querySelector('[data-tab="work"]'));
    await mounted.click(mounted.button('Tasks'));
    mounted.hold(payload => payload.view === 'report');
    await mounted.click(mounted.button(label));
    const detail = mounted.held.at(-1);
    assert.equal(detail.payload.view, 'report');
    await mounted.click(mounted.document.querySelector('[data-tab="delivery"]'));
    if (subtab) await mounted.click(mounted.button('Results'));
    const active = mounted.document.querySelector('[role="tabpanel"]').getAttribute('aria-labelledby');
    await mounted.settle(detail, await f.raw(detail.payload));
    await mounted.flushFrames();
    assert.equal(mounted.document.querySelector('[data-tab="delivery"]').getAttribute('aria-selected'), 'true', label);
    assert.equal(mounted.document.querySelector('[role="tabpanel"]').getAttribute('aria-labelledby'), active);
    if (subtab) assert.equal(mounted.button('Results').getAttribute('aria-pressed'), 'true');
    assert.equal(mounted.button('Return to reading position'), undefined);
  });
});

mountTest('complete Workbench later scope, subtab and manual task reading invalidate pending detail ownership', async t => {
  for (const intent of ['scope', 'subtab', 'task', 'legacy navigation', 'settings']) await t.test(intent, async t => {
    const { f, task, stories, mounted } = await navigationWorkbench(t);
    await mounted.click(mounted.document.querySelector('[data-tab="work"]'));
    mounted.hold(payload => payload.view === 'report');
    await mounted.click(mounted.button('Missing report'));
    const detail = mounted.held.at(-1);
    if (intent === 'scope') await mounted.change(mounted.document.querySelector('.ks-scope select'), stories[1].id);
    if (intent === 'subtab') await mounted.click(mounted.button('Stages'));
    if (intent === 'task') await mounted.click(mounted.button('View task and next steps'));
    if (intent === 'legacy navigation') {
      await mounted.click(mounted.button('View task and next steps'));
      // Existing two-argument caller: no object ref or detail API is involved.
      await mounted.click(mounted.button("View this task's results"));
    }
    if (intent === 'settings') await mounted.click(mounted.document.querySelector('button[aria-label="Settings"]'));
    assert.equal(detail.signal.aborted, true, intent);
    const snapshot = mounted.document.querySelector('[role="tabpanel"]')?.textContent;
    await mounted.settle(detail, await f.raw(detail.payload)); await mounted.flushFrames();
    assert.equal(mounted.document.querySelector('[role="tabpanel"]')?.textContent, snapshot, intent);
    assert.equal(mounted.button('Return to reading position'), undefined);
    if (intent === 'scope') assert.equal(mounted.document.querySelector('.ks-scope select').value, stories[1].id);
    if (intent === 'task') assert.equal(mounted.document.querySelector('.ks-drawer [data-ks-object]').getAttribute('data-ks-object'), 'task:' + task.id);
  });
});

mountTest('complete Workbench preserves exact cross-scope navigation, normal details, missing notice and reading return', async t => {
  const { f, task, mounted } = await navigationWorkbench(t);
  await mounted.click(mounted.document.querySelector('[data-tab="work"]'));
  await mounted.click(mounted.button('Exact task')); await mounted.flushFrames();
  assert.equal(mounted.document.querySelector('.ks-scope select').value, task.storyId);
  assert.equal(mounted.document.querySelector('.ks-drawer [data-ks-object]').getAttribute('data-ks-object'), 'task:' + task.id);
  await mounted.click(mounted.button('Return to reading position')); await mounted.flushFrames();
  assert.equal(mounted.document.querySelector('.ks-scope select').value, '*');
  assert.equal(mounted.document.querySelector('.ks-drawer'), null);
  assert.equal(mounted.document.activeElement.getAttribute('role'), 'tabpanel');
  for (const [label, expected] of [['Delayed report', /separately read detail/], ['Missing report', /exact target is unavailable/]]) {
    mounted.hold(payload => payload.view === 'report');
    await mounted.click(mounted.button(label)); const request = mounted.held.at(-1);
    await mounted.settle(request, await f.raw(request.payload));
    assert.match(mounted.document.body.textContent, expected);
    assert.ok(mounted.button('Return to reading position'));
    await mounted.click(mounted.button('Return to reading position')); await mounted.flushFrames();
    assert.equal(mounted.document.querySelector('[data-tab="work"]').getAttribute('aria-selected'), 'true');
    assert.equal(mounted.document.querySelector('.ks-scope select').value, '*');
  }
});

mountTest('complete Workbench session switch and unmount reject held details and return-focus frames', async t => {
  for (const intent of ['session', 'unmount', 'return frame']) await t.test(intent, async t => {
    const { f, mounted } = await navigationWorkbench(t);
    await mounted.click(mounted.document.querySelector('[data-tab="work"]'));
    mounted.hold(payload => payload.view === 'report');
    await mounted.click(mounted.button('Delayed report')); const request = mounted.held.at(-1);
    if (intent === 'session') await mounted.render('second-session');
    if (intent === 'unmount') await mounted.unmount();
    if (intent === 'return frame') {
      await mounted.settle(request, await f.raw(request.payload));
      await mounted.click(mounted.button('Return to reading position'));
      await mounted.click(mounted.document.querySelector('[data-tab="delivery"]'));
      const focus = mounted.document.activeElement;
      await mounted.flushFrames(); assert.equal(mounted.document.activeElement, focus);
    } else {
      assert.equal(request.signal.aborted, true);
      await mounted.settle(request, await f.raw(request.payload)); await mounted.flushFrames();
      assert.equal(mounted.button('Return to reading position'), undefined);
    }
  });
});

mountTest('initial hook mount accepts the first overview without focus or manual refresh', async t => {
  const mounted = await mountHook(t);
  const loads = mounted.requests.filter(request => request.payload.view === 'overview');
  assert.equal(loads.length, 1);
  assert.equal(mounted.state.listBusy, true);
  await mounted.settle(loads[0], overview('first-project'));
  assert.equal(mounted.state.overview.loaded, true);
  assert.equal(mounted.state.overview.requirements[0].id, 'first-project');
  assert.equal(mounted.state.listBusy, false);
  assert.equal(mounted.document.querySelector('output').textContent, 'loaded');
});

mountTest('session switch resets every filter and rejects old overview, workspace and detail responses', async t => {
  const mounted = await mountHook(t);
  const oldWorkspace = mounted.requests.find(request => request.payload.view === 'workspaces');
  await mounted.settle(mounted.requests.find(request => request.payload.view === 'overview'), overview('old-project'));
  await mounted.act(async () => mounted.state.setListFilters({ scope: 'workspace', workspaceRoot: '/other', archive: 'only', status: 'delivered' }));
  const oldOverview = mounted.requests.at(-1);
  assert.equal(oldOverview.payload.workspaceRoot, '/other');
  assert.equal(oldOverview.payload.archive, 'only');
  assert.equal(oldOverview.payload.status, 'delivered');
  await mounted.act(async () => mounted.state.choose('old-project'));
  const oldDetail = mounted.requests.at(-1);
  assert.equal(oldDetail.payload.view, 'requirement');
  await mounted.render('second');
  for (const request of [oldWorkspace, oldOverview, oldDetail]) assert.equal(request.signal.aborted, true);
  const newLoads = mounted.requests.filter(request => request.sessionId === 'second' && request.payload.view === 'overview');
  assert.ok(newLoads.length >= 1);
  for (const request of newLoads) {
    assert.equal(request.payload.scope, 'workspace');
    assert.equal(request.payload.archive, 'exclude');
    assert.equal(request.payload.workspaceRoot, undefined);
    assert.equal(request.payload.status, undefined);
  }
  await mounted.settle(newLoads.at(-1), overview('new-project'));
  await mounted.settle(mounted.requests.find(request => request.sessionId === 'second' && request.payload.view === 'workspaces'), { workspaces: [{ path: '/new' }] });
  await mounted.settle(oldOverview, overview('stale-project'));
  await mounted.settle(oldWorkspace, { workspaces: [{ path: '/stale' }] });
  await mounted.settle(oldDetail, { requirement: { id: 'old-project', revision: 5 } });
  assert.equal(mounted.state.overview.requirements[0].id, 'new-project');
  assert.equal(mounted.state.workspaceChoices[0].path, '/new');
  assert.equal(mounted.state.selectedId, null);
  assert.equal(mounted.state.requirement, null);
  assert.equal(mounted.state.listBusy, false);
  assert.equal(mounted.state.listFilters.workspaceRoot, null);
  assert.equal(mounted.state.listFilters.archive, 'exclude');
  assert.equal(mounted.state.listFilters.status, null);
});

test('archive permissions use the submitted direction independently of leader mutation authority', () => {
  const { actionPermitted } = runInNewContext(`${permission}\n({actionPermitted})`);
  const browsing = { canMutate: false, canArchive: true, canUnarchive: false, canDecide: true, canTransfer: true };
  assert.equal(actionPermitted(browsing, 'set_archived', { archived: true }), true);
  assert.equal(actionPermitted(browsing, 'set_archived', { archived: false }), false);
  assert.equal(actionPermitted({ ...browsing, canArchive: false, canUnarchive: true }, 'set_archived', { archived: false }), true);
  assert.equal(actionPermitted({ canMutate: true }, 'set_archived', { archived: true }), false);
  assert.equal(actionPermitted({ canMutate: true, canArchive: true }, 'set_archived', {}), false);
  for (const action of ['checkpoint_decide', 'transfer_leader']) assert.equal(actionPermitted(browsing, action), true);
  assert.equal(actionPermitted(browsing, 'update_requirement'), false);
  for (const requirement of [{ status: 'cancelled' }, { status: 'delivered', archive: { archivedAt: 'saved' } }]) {
    assert.equal(actionPermitted({ canMutate: true }, 'update_requirement', {}, requirement), false);
  }
  for (const action of ['set_paused', 'deliver_requirement', 'add_task', 'register_artifact', 'cancel_task']) assert.equal(actionPermitted({ canMutate: true }, action, {}, { status: 'delivered' }), false);
  for (const action of ['update_requirement', 'reopen_stage', 'record_verification', 'record_issue']) assert.equal(actionPermitted({ canMutate: true }, action, {}, { status: 'delivered' }), true);
  for (const action of ['cancel', 'reconcile']) {
    assert.equal(actionPermitted({ canMutate: true }, action, {}, { status: 'cancelled' }, 'run'), true);
    assert.equal(actionPermitted({ canMutate: false }, action, {}, { status: 'cancelled' }, 'run'), false);
    assert.equal(actionPermitted({ canMutate: true }, action, {}, { status: 'cancelled' }, 'mutate'), false);
    assert.equal(actionPermitted({ canMutate: true }, action, {}, { status: 'cancelled', archive: { archivedAt: 'saved' } }, 'run'), false);
  }
  assert.equal(actionPermitted({ canMutate: true }, 'cancel_task', {}, { status: 'cancelled' }, 'run'), false);
  for (const requirement of [{ status: 'delivered' }, { status: 'cancelled' }, { status: 'active', archive: { archivedAt: 'saved' } }]) {
    assert.equal(actionPermitted({ canDecide: true }, 'checkpoint_decide', {}, requirement), false);
    assert.equal(actionPermitted({ canTransfer: true }, 'transfer_leader', {}, requirement), true);
  }
});

// Element probes exercise the actual permission consumers; hook lifecycle tests above use React DOM.
const element = (type, props, ...children) => ({ type, props: props || {}, children: children.flat(Infinity).filter(Boolean) });
const nodes = tree => tree && typeof tree === 'object' ? [tree, ...tree.children.flatMap(nodes)] : [];
const componentProbe = states => {
  let index = 0;
  return {
    Fragment: 'Fragment',
    useState: initial => [index < states.length ? states[index++] : (index++, typeof initial === 'function' ? initial() : initial), () => {}],
    useRef: () => ({ current: null }),
    useEffect: () => {},
    useId: () => 'probe',
    useCallback: fn => fn,
    useMemo: fn => fn(),
  };
};

test('ActionForm gates archive using the current form and JSON data, not the original seed', () => {
  const requirement = { id: 'delivered', revision: 3, status: 'delivered' };
  const spec = { action: 'set_archived', seed: { archived: false }, sessionId: 'current', projectRoot: '/workspace', requirementId: requirement.id, revision: 3, snapshot: requirement };
  const contract = { schema: { type: 'object', properties: {} } };
  for (const [jsonMode, data, allowed] of [[false, { archived: true }, true], [false, { archived: false }, false], [true, { archived: true }, true], [true, { archived: false }, false]]) {
    const { ActionForm } = runInNewContext(`${basic}\n${permission}\n${part('    function ActionForm(', '    function ArtifactLink(')}\n({ActionForm})`, {
      React: componentProbe([contract, data, JSON.stringify(data), jsonMode]), h: element, MESSAGES: {},
      Heading: 'Heading', Button: 'Button', Note: 'Note', ErrorBox: 'ErrorBox', FormFields: 'FormFields',
    });
    const tree = ActionForm({ spec, requirement, sessionId: 'current', projectRoot: '/workspace', capabilities: { canMutate: false, canArchive: true, canUnarchive: false }, t: key => key });
    const submit = nodes(tree).find(node => node.type === 'Button' && node.props.type === 'submit');
    assert.equal(submit.props.disabled, !allowed, `${jsonMode ? 'JSON' : 'form'} ${JSON.stringify(data)}`);
  }
});

test('AdvancedChooser enables terminal archive and transfer while disabling decisions and ordinary mutation', () => {
  const contracts = ['set_archived', 'transfer_leader', 'checkpoint_decide', 'update_requirement'].map(action => ({ action }));
  for (const archived of [false, true]) {
    const opened = [];
    for (const selected of ['set_archived', 'transfer_leader']) {
      const { AdvancedChooser } = runInNewContext(`${basic}\n${permission}\n${part('    function AdvancedChooser(', '    function ProjectOverview(')}\n({AdvancedChooser})`, {
        React: componentProbe([true, contracts, null, selected]), h: element, Button: 'Button', ErrorBox: 'ErrorBox',
      });
      const tree = AdvancedChooser({ sessionId: 'current', req: { status: 'delivered', archive: archived ? { archivedAt: 'saved' } : null },
        capabilities: { canMutate: false, canArchive: !archived, canUnarchive: archived, canTransfer: true, canDecide: true }, disabled: false,
        open: (...args) => opened.push(args), t: key => key });
      const options = nodes(tree).filter(node => node.type === 'option' && node.props.value);
      assert.deepEqual(options.map(node => [node.props.value, node.props.disabled]), [
        ['set_archived', false], ['transfer_leader', false], ['checkpoint_decide', true], ['update_requirement', true],
      ]);
      const button = nodes(tree).find(node => node.type === 'Button');
      assert.equal(button.props.disabled, false);
      button.props.onClick();
      assert.equal(opened.at(-1)[0], selected);
      if (selected === 'set_archived') assert.equal(opened.at(-1)[1].archived, !archived);
      else assert.equal(opened.at(-1)[1].newSessionId, 'current');
    }
  }
});

test('AdvancedChooser keeps active non-leader decisions available and limits delivered leader mutations', () => {
  const actions = ['checkpoint_decide', 'update_requirement', 'reopen_stage', 'record_verification', 'record_issue', 'add_task', 'register_artifact', 'cancel_task'];
  for (const [status, capabilities, allowed] of [
    ['active', { canMutate: false, canDecide: true }, ['checkpoint_decide']],
    ['delivered', { canMutate: true, canDecide: true }, ['update_requirement', 'reopen_stage', 'record_verification', 'record_issue']],
  ]) {
    const { AdvancedChooser } = runInNewContext(`${basic}\n${permission}\n${part('    function AdvancedChooser(', '    function ProjectOverview(')}\n({AdvancedChooser})`, {
      React: componentProbe([true, actions.map(action => ({ action })), null, '']), h: element, Button: 'Button', ErrorBox: 'ErrorBox',
    });
    const tree = AdvancedChooser({ sessionId: 'current', req: { status }, capabilities, disabled: false, t: key => key });
    const enabled = nodes(tree).filter(node => node.type === 'option' && node.props.value && !node.props.disabled).map(node => node.props.value);
    assert.deepEqual(enabled, allowed);
  }
});

test('archive, unarchive, checkpoint, transfer and quickstart use real-user command transport exclusively', async () => {
  const calls = [];
  const envelope = { ok: true, result: {} };
  const response = { ok: true, value: { result: { kind: 'success', text: JSON.stringify(envelope) } } };
  let fetches = 0;
  const { rpc } = runInNewContext(`${basic}\n${transport}\n({rpc})`, { fetch: async () => { fetches++; return { ok: true, json: async () => response }; } });
  const ctx = { remote: { commands: { execute: async (...args) => { calls.push(args); return response; } } } };
  const signal = new AbortController().signal;
  const payloads = [
    { type: 'mutate', action: 'set_archived', data: { archived: true } },
    { type: 'mutate', action: 'set_archived', data: { archived: false } },
    { type: 'mutate', action: 'checkpoint_decide' },
    { type: 'mutate', action: 'transfer_leader', data: { newSessionId: 'current' } },
    { type: 'quickstart', raw: 'Requirement', workspace: '/workspace' },
  ];
  for (const payload of payloads) await rpc(ctx, 'current', payload, signal);
  assert.equal(fetches, 0);
  assert.equal(calls.length, payloads.length);
  calls.forEach(([sessionId, line, attachments, actualSignal], index) => {
    assert.equal(sessionId, 'current');
    assert.deepEqual(JSON.parse(line.slice('/keystone '.length)), payloads[index]);
    assert.equal(attachments.length, 0);
    assert.equal(actualSignal, signal);
  });
  await rpc(ctx, 'current', { type: 'query', view: 'overview' }, signal);
  assert.equal(fetches, 1);
  assert.equal(calls.length, payloads.length);
});

mountTest('actual execute permits non-leader archive and rejects ordinary edits', async t => {
  const mounted = await mountHook(t);
  await mounted.settle(mounted.requests.find(request => request.payload.view === 'overview'), overview('delivered'));
  await mounted.act(async () => mounted.state.choose('delivered'));
  const requirement = { id: 'delivered', revision: 3, status: 'delivered' };
  await mounted.settle(mounted.requests.at(-1), { requirement }, { capabilities: { canMutate: false, canArchive: true } });
  const before = mounted.requests.length;
  await mounted.act(async () => assert.equal((await mounted.state.mutate('update_requirement', { title: 'blocked' }, 3)).ok, false));
  assert.equal(mounted.requests.length, before);
  let outcome;
  await mounted.act(async () => { outcome = mounted.state.mutate('set_archived', { archived: true, reason: 'Done' }, 3); });
  const archiveRequest = mounted.requests.at(-1);
  assert.equal(archiveRequest.payload.action, 'set_archived');
  assert.equal(archiveRequest.payload.expectedRevision, 3);
  assert.equal(archiveRequest.payload.requirementId, 'delivered');
  await mounted.settle(archiveRequest, { requirement: { ...requirement, revision: 4, archive: { archivedAt: 'saved' } } }, { capabilities: { canMutate: false, canUnarchive: true } });
  assert.equal((await outcome).ok, true);
  assert.equal(mounted.state.requirement.archive.archivedAt, 'saved');
  assert.equal(mounted.state.writeBusy, false);
});

mountTest('actual execute preserves leader cancel and reconcile on cancelled unknown attempts', async t => {
  const mounted = await mountHook(t);
  await mounted.settle(mounted.requests.find(request => request.payload.view === 'overview'), overview('cancelled'));
  await mounted.act(async () => mounted.state.choose('cancelled'));
  let requirement = { id: 'cancelled', revision: 3, status: 'cancelled', attempts: [{ id: 'unknown', status: 'unknown' }] };
  await mounted.settle(mounted.requests.at(-1), { requirement }, { capabilities: { canMutate: true } });
  for (const [action, type] of [['cancel_task', 'mutate'], ['cancel_task', 'run'], ['cancel', 'mutate'], ['dispatch', 'run']]) {
    const before = mounted.requests.length;
    await mounted.act(async () => assert.equal((await mounted.state.mutate(action, { attemptId: 'unknown' }, requirement.revision, type)).ok, false));
    assert.equal(mounted.requests.length, before);
  }
  for (const action of ['cancel', 'reconcile']) {
    let outcome;
    await mounted.act(async () => { outcome = mounted.state.mutate(action, { attemptId: 'unknown' }, requirement.revision, 'run'); });
    const request = mounted.requests.at(-1);
    assert.equal(request.payload.type, 'run');
    assert.equal(request.payload.action, action);
    assert.equal(request.payload.data.attemptId, 'unknown');
    assert.equal(request.payload.requirementId, 'cancelled');
    requirement = { ...requirement, revision: requirement.revision + 1 };
    await mounted.settle(request, { requirement }, { capabilities: { canMutate: true } });
    assert.equal((await outcome).ok, true);
    assert.equal(mounted.state.writeBusy, false);
  }
});

test('ArtifactFile demotes download button from primary emphasis', () => {
  const { ArtifactFile } = runInNewContext(
    `${basic}\n${part('    /* KEYSTONE_FILE_HELPERS_START */', '    /* KEYSTONE_FILE_HELPERS_END */')}\n${part('    function ArtifactFile(', '    function uiLocale(')}\n({ArtifactFile})`,
    {
      React: componentProbe([{ key: 'k', status: 'idle' }]),
      h: element, Button: 'Button', Note: 'Note', pretty: value => JSON.stringify(value),
      URL, AbortController,
    },
  );
  const tree = ArtifactFile({ ctx: {}, sessionId: 's', req: { id: 'r' }, artifact: { id: 'a1', uri: 'file:///workspace/report.md' }, attempt: null, t: key => key });
  const buttons = nodes(tree).filter(node => node.type === 'Button');
  const download = buttons.find(node => node.children.includes('file.download'));
  assert.ok(download);
  assert.notEqual(download.props.primary, true);
});

test('EvidenceView elevates host_run verifications above artifact cards with gate summary badge', () => {
  const cockpitHelpers = part('    /* KEYSTONE_COCKPIT_HELPERS_START */', '    /* KEYSTONE_COCKPIT_HELPERS_END */');
  const { EvidenceView } = runInNewContext(
    `${basic}\n${part('    function versionsFor(', '    function choicesFor(')}\n${part('    /* KEYSTONE_BOARD_HELPERS_START */', '    /* KEYSTONE_BOARD_HELPERS_END */')}\n${cockpitHelpers}\n${part('    function EvidenceView(', '    function ReportsView(')}\n({EvidenceView})`,
    {
      h: element, MESSAGES: {}, Button: 'Button', Status: 'Status', ActionButton: 'ActionButton',
      ArtifactFile: 'ArtifactFile', Values: 'Values',
      inlineArtifactText: item => item.content || '',
      entityReference: () => null,
      contentVersion: entity => entity?.version ?? 1,
      referenceLabel: () => 'ref',
      enumLabel: value => value,
      actorLabel: value => String(value || ''),
      displayStageTitle: (_req, stage) => stage?.title || '',
      text: value => String(value ?? ''),
    },
  );
  const req = {
    id: 'req-1', version: 2, stages: [], tasks: [], stories: [], attempts: [],
    artifacts: [{ id: 'art-1', title: 'Scope brief', kind: 'scope-brief', version: 1, content: 'Brief text' }],
    verifications: [
      { id: 'v-agent', check: 'Agent check', result: 'passed', basis: 'agent_report', targetType: 'requirement', targetId: 'req-1', targetVersion: 2, createdAt: '2026-12-01T10:00:00Z' },
      { id: 'v-host-stale', check: 'Old v1 run', result: 'failed', basis: 'host_run', targetType: 'requirement', targetId: 'req-1', targetVersion: 1, createdAt: '2026-12-01T08:00:00Z',
        hostProof: { command: 'node', args: ['--test'], exitCode: 1, gitDirty: false, durationMs: 30 } },
      { id: 'v-host', check: 'Run node test', result: 'passed', basis: 'host_run', targetType: 'requirement', targetId: 'req-1', targetVersion: 2, createdAt: '2026-12-01T09:00:00Z',
        hostProof: { command: 'node', args: ['--test'], exitCode: 0, gitDirty: false, durationMs: 42 } },
    ],
  };
  const tree = EvidenceView({ ctx: {}, sessionId: 's1', req, scope: '*', open() {}, disabled: false, onNavigate() {}, t: key => key });
  const all = nodes(tree);
  const firstVerif = all.find(node => node.props?.['data-ks-object']?.startsWith('verification:'));
  const firstArt = all.find(node => node.props?.['data-ks-object']?.startsWith('artifact:'));
  assert.ok(firstVerif && firstArt);
  assert.equal(firstVerif.props['data-ks-object'], 'verification:v-host');
  assert.ok(String(firstVerif.props.className).includes('is-host-proof'));
  assert.equal(firstVerif.props['data-result'], 'passed');
  assert.ok(all.indexOf(firstVerif) < all.indexOf(firstArt), 'verifications must render before artifacts when present');
  const gateBadge = all.find(node => String(node.props?.className || '').includes('ks-badge') && node.children?.includes('result.hostGateBadge'));
  assert.ok(gateBadge);
  assert.ok(gateBadge.props.className.includes('success'), 'stale failed host_run must not poison current gate badge tone');
});

test('CheckpointEvidencePacket renders changed file chips, host checks, overflow/truncation, and diff lines', () => {
  const cockpitHelpers = part('    /* KEYSTONE_COCKPIT_HELPERS_START */', '    /* KEYSTONE_COCKPIT_HELPERS_END */');
  const expand = node => {
    if (node == null || typeof node !== 'object' || typeof node === 'boolean') return node;
    if (Array.isArray(node)) return node.flat(Infinity).map(expand).filter(x => x != null && x !== false);
    if (typeof node.type === 'function') return expand(node.type({ ...(node.props || {}), children: node.children }));
    return { ...node, children: (node.children || []).flat(Infinity).map(expand).flat(Infinity).filter(x => x != null && x !== false) };
  };
  const buildProbe = (packetState, reqPatch = {}) => {
    const scope = runInNewContext(
      `${basic}\n${cockpitHelpers}\n${part('    function DiffCodeSpans(', '    function storyScopeOfReport(')}\n({CheckpointEvidencePacket, DiffFileCard, classifyDiffLines})`,
      {
        React: componentProbe([packetState]),
        h: element, Status: 'Status', ErrorBox: 'ErrorBox', Button: 'Button', IconButton: 'IconButton', Glyph: 'Glyph', SlideOverDrawer: 'SlideOverDrawer',
        rpc: async () => ({ ok: true }), assertOK: x => x,
      },
    );
    const tree = expand(scope.CheckpointEvidencePacket({
      ctx: {}, sessionId: 's1',
      req: { id: 'r1', version: 1, revision: 2, stories: [], stages: [], tasks: [], verifications: [], ...reqPatch },
      stage: { id: 'st1', storyId: 's-1', contentVersion: 1 },
      t: key => key,
    }));
    return { tree, ...scope };
  };

  const manyFiles = Array.from({ length: 14 }, (_, idx) => `src/f-${idx}.js`);
  const largeDiff = ['diff --git a/src/f-0.js b/src/f-0.js', '@@ -1,450 +1,450 @@', ...Array.from({ length: 420 }, (_, idx) => '+line ' + idx)].join('\n');
  const largeProbe = buildProbe({
    status: 'ready',
    error: null,
    diffs: [{
      workspaceId: 'ws-1', storyId: 's-1', storyTitle: 'Story 1', branch: 'feat/demo', currentHead: 'abcdef123456',
      commitsAhead: 1, changedFiles: manyFiles, dirty: true, diffTruncated: true, stat: '14 files changed', diff: largeDiff,
    }],
  }, {
    tasks: [{ id: 't1', stageId: 'st1', status: 'accepted', version: 1 }],
    verifications: [{
      id: 'v1', targetType: 'task', targetId: 't1', targetVersion: 1, basis: 'host_run', result: 'failed', check: 'Smoke',
      evidence: 'timeout log', hostProof: { command: 'npm', args: ['test'], exitCode: null, timedOut: true, gitDirty: false, durationMs: 5000 },
    }],
  });
  const largeTree = nodes(largeProbe.tree);
  assert.equal(largeTree.filter(node => node.props?.className === 'ks-diff-file-chip').length, 14);
  assert.ok(largeTree.some(node => node.children?.includes('verify.timedOut')));
  const collapsedToggles = largeTree.filter(node => node.props?.className === 'ks-diff-file-toggle');
  assert.equal(collapsedToggles.length, 14);
  assert.ok(collapsedToggles.every(node => node.props['aria-expanded'] === false));

  const parsedLarge = largeProbe.DiffFileCard({
    filePath: 'src/f-0.js',
    fileDiff: { path: 'src/f-0.js', hunks: [{ header: '@@ -1,450 +1,450 @@', rows: Array.from({ length: 420 }, (_, idx) => ({ kind: 'add', oldLine: null, newLine: idx + 1, text: 'line ' + idx })) }], additions: 420, deletions: 0, binary: false },
    expanded: true,
    splitMode: false,
    syntaxOn: false,
    truncated: true,
    t: key => key,
  });
  const expandedNodes = nodes(expand(parsedLarge));
  assert.equal(expandedNodes.filter(node => String(node.props?.className || '').startsWith('ks-diff-row')).length, 200);
  assert.ok(expandedNodes.some(node => node.children?.includes('diff.showMoreLines')));
  assert.ok(expandedNodes.some(node => node.children?.includes('diff.truncated')));

  const loadingNodes = nodes(buildProbe({ status: 'loading', diffs: [], error: null }).tree);
  assert.ok(loadingNodes.some(node => node.children?.includes('diff.loading')));
  const emptyNodes = nodes(buildProbe({ status: 'ready', diffs: [], error: null }).tree);
  assert.ok(emptyNodes.some(node => node.children?.includes('diff.none')));
  const errNodes = nodes(buildProbe({ status: 'error', diffs: [], error: new Error('boom') }).tree);
  assert.ok(errNodes.some(node => node.type === 'ErrorBox'));
});

test('CheckpointEvidencePacket renders small diff open and classifies lines accurately', () => {
  const cockpitHelpers = part('    /* KEYSTONE_COCKPIT_HELPERS_START */', '    /* KEYSTONE_COCKPIT_HELPERS_END */');
  const expand = node => {
    if (node == null || typeof node !== 'object' || typeof node === 'boolean') return node;
    if (Array.isArray(node)) return node.flat(Infinity).map(expand).filter(x => x != null && x !== false);
    if (typeof node.type === 'function') return expand(node.type({ ...(node.props || {}), children: node.children }));
    return { ...node, children: (node.children || []).flat(Infinity).map(expand).flat(Infinity).filter(x => x != null && x !== false) };
  };
  const { CheckpointEvidencePacket, classifyDiffLines } = runInNewContext(
    `${basic}\n${cockpitHelpers}\n${part('    function DiffCodeSpans(', '    function storyScopeOfReport(')}\n({CheckpointEvidencePacket, classifyDiffLines})`,
    {
      React: componentProbe([{
        status: 'ready',
        error: null,
        diffs: [{
          workspaceId: 'ws-1',
          storyId: 's-1',
          storyTitle: 'Story 1',
          branch: 'feat/demo',
          currentHead: 'abcdef123456',
          commitsAhead: 1,
          changedFiles: ['src/index.js', 'test/index.test.js'],
          dirty: false,
          stat: '1 file changed',
          diff: 'diff --git a/src/index.js b/src/index.js\n@@ -1,2 +1,2 @@\n-old\n+new\n ctx\n',
        }],
      }]),
      h: element, Status: 'Status', ErrorBox: 'ErrorBox', Button: 'Button', IconButton: 'IconButton', Glyph: 'Glyph', SlideOverDrawer: 'SlideOverDrawer',
      rpc: async () => ({ ok: true }), assertOK: x => x,
    },
  );
  const tree = expand(CheckpointEvidencePacket({
    ctx: {}, sessionId: 's1',
    req: { id: 'r1', version: 1, revision: 2, stories: [], stages: [], tasks: [], verifications: [] },
    stage: { id: 'st1', storyId: 's-1', contentVersion: 1 },
    t: key => key,
  }));
  const all = nodes(tree);
  assert.deepEqual(
    all.filter(node => String(node.props?.className || '').includes('ks-diff-file-chip')).map(node => node.children.map(c => c.children?.join('') || '').join('')),
    ['src/index.js', 'test/index.test.js'],
  );
  const toggles = all.filter(node => node.props?.className === 'ks-diff-file-toggle');
  assert.equal(toggles[0].props['aria-expanded'], true);
  assert.equal(toggles[1].props['aria-expanded'], false);
  assert.deepEqual(
    all.filter(node => String(node.props?.className || '').includes('ks-diff-row')).map(node => node.props.className),
    ['ks-diff-row is-hunk', 'ks-diff-row is-del', 'ks-diff-row is-add', 'ks-diff-row is-ctx'],
  );
  const gutters = all.filter(node => node.props?.className === 'ks-diff-gutter').map(node => node.children[0] ?? '');
  assert.deepEqual(gutters, [1, '', '', 1, 2, 2]);
  assert.deepEqual(
    Array.from(classifyDiffLines('diff --git a/src/index.js b/src/index.js\n@@ -1,2 +1,2 @@\n-old\n+new\n ctx\n').lines.map(row => row.kind)),
    ['meta', 'hunk', 'del', 'add', 'ctx'],
  );
});

mountTest('CommandPalette respects Escape stacking over SlideOverDrawer, excludes USER_ONLY actions, and locks on pending writes', async t => {
  const { React } = domTools;
  const f = await hostFixture(t);
  await f.readyTask();
  const mounted = await mountWorkbench(t, f);
  await mounted.click(mounted.document.querySelector('[data-tab="work"]'));
  await mounted.click(mounted.button('View task and next steps'));
  await mounted.flushFrames();
  assert.ok(mounted.document.querySelector('.ks-drawer'));

  const press = async (key, extra = {}) => {
    await React.act(async () => {
      const target = mounted.document.querySelector('.ks-root') || mounted.document.body;
      const ev = Object.assign(new mounted.window.Event('keydown', { bubbles: true, cancelable: true }), { key, ...extra });
      target.dispatchEvent(ev);
    });
  };
  await press('k', { ctrlKey: true });
  const dialog = mounted.document.querySelector('.ks-cmdk-dialog');
  assert.ok(dialog, 'Ctrl+K opens CommandPalette');
  const labels = [...dialog.querySelectorAll('.ks-cmdk-item')].map(el => el.textContent);
  assert.equal(labels.some(text => /Approve checkpoint|checkpoint_decide|transfer_leader|Archive project|Pause project|Resume project|Cancel project|set_paused|cancel_requirement|set_archived/i.test(text)), false);

  await press('Escape');
  assert.equal(mounted.document.querySelector('.ks-cmdk-backdrop'), null, 'Escape closes CommandPalette');
  assert.ok(mounted.document.querySelector('.ks-drawer'), 'underlying SlideOverDrawer stays open when CommandPalette closes');

  // Trigger a pending uncertain write inside the task drawer, then verify Ctrl+K and Jump respect locked.
  mounted.hold(payload => payload.type === 'run' && payload.action === 'dispatch');
  const startBtn = mounted.button('Start execution') || mounted.button('Try original action (Host checks apply) · Start execution');
  if (startBtn) {
    await mounted.click(startBtn);
    const heldDispatch = mounted.held.at(-1);
    assert.ok(heldDispatch, 'dispatch should be held');
    await mounted.settle(heldDispatch, null);
    assert.ok(mounted.button('Retry the exact request'), 'data.pending should be active');
    const jumpBtn = mounted.button('Jump');
    assert.equal(jumpBtn.disabled, true);
    await press('Escape'); // closes SlideOverDrawer
    assert.equal(mounted.document.querySelector('.ks-drawer'), null);
    await press('k', { ctrlKey: true });
    assert.equal(mounted.document.querySelector('.ks-cmdk-backdrop'), null, 'Ctrl+K must not open while data.pending is locked');
  } else {
    await press('Escape');
    assert.equal(mounted.document.querySelector('.ks-drawer'), null, 'next Escape closes SlideOverDrawer');
  }
});

mountTest('DiagramCanvas computes Fit scale from image and viewport sizes and updates on fullscreen', async t => {
  const { React, createRoot, parseHTML } = domTools;
  const { window } = parseHTML('<html><body><div id="root"></div></body></html>');
  const previous = Object.fromEntries(['window', 'document', 'HTMLElement', 'IS_REACT_ACT_ENVIRONMENT'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  Object.assign(globalThis, { window, document: window.document, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });

  let viewportSize = { width: 760, height: 360 };
  Object.defineProperty(window.HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get() { return String(this.className || '').includes('ks-canvas-viewport') ? viewportSize.width : 0; },
  });
  Object.defineProperty(window.HTMLElement.prototype, 'clientHeight', {
    configurable: true,
    get() { return String(this.className || '').includes('ks-canvas-viewport') ? viewportSize.height : 0; },
  });
  Object.defineProperty(window.HTMLImageElement.prototype, 'naturalWidth', { configurable: true, get: () => 1600 });
  Object.defineProperty(window.HTMLImageElement.prototype, 'naturalHeight', { configurable: true, get: () => 900 });
  window.HTMLElement.prototype.focus = function () {};
  window.requestAnimationFrame = callback => { callback(); return 1; };
  window.cancelAnimationFrame = () => {};

  const fileHelpers = part('    /* KEYSTONE_FILE_HELPERS_START */', '    /* KEYSTONE_FILE_HELPERS_END */');
  const diagramSource = part('    function DiagramCanvas(', '    function ArtifactFile(');
  const { DiagramCanvas } = runInNewContext(
    `${basic}\n${fileHelpers}\n${diagramSource}\n({DiagramCanvas})`,
    {
      React,
      h: React.createElement,
      window,
      document: window.document,
      URL,
      Blob,
      Button: ({ children, small: _s, ghost: _g, ...rest }) => React.createElement('button', { type: 'button', ...rest }, children),
      IconButton: ({ label, children, ...rest }) => React.createElement('button', { type: 'button', 'aria-label': label, ...rest }, children),
      Glyph: ({ name }) => React.createElement('span', { 'data-glyph': name }),
    },
  );

  const root = createRoot(window.document.getElementById('root'));
  t.after(async () => {
    await React.act(async () => root.unmount());
    for (const [key, descriptor] of Object.entries(previous)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
    }
  });

  await React.act(async () => {
    root.render(React.createElement(DiagramCanvas, { src: 'blob:diagram-1', title: 'Architecture', t: key => key }));
  });
  const label = () => window.document.querySelector('.ks-canvas-bar .ks-help')?.textContent;
  const stage = () => window.document.querySelector('.ks-canvas-stage')?.getAttribute('style') || '';
  const btn = text => [...window.document.querySelectorAll('button')].find(el => el.textContent === text || el.getAttribute('aria-label') === text);

  assert.equal(label(), '37%');
  assert.match(stage(), /scale\(0\.37\)/);

  await React.act(async () => { btn('canvas.actualSize').dispatchEvent(new window.Event('click', { bubbles: true })); });
  assert.equal(label(), '100%');
  assert.match(stage(), /scale\(1\)/);

  await React.act(async () => { btn('canvas.fit').dispatchEvent(new window.Event('click', { bubbles: true })); });
  assert.equal(label(), '37%');
  assert.match(stage(), /scale\(0\.37\)/);

  viewportSize = { width: 1100, height: 700 };
  await React.act(async () => { btn('canvas.fullscreen').dispatchEvent(new window.Event('click', { bubbles: true })); });
  assert.equal(label(), '67%');
  assert.match(stage(), /scale\(0\.67\)/);
});

mountTest('CheckpointEvidencePacket surfaces per-workspace single-file diff errors and retries on reopen', async t => {
  const { React, createRoot, parseHTML } = domTools;
  const { window } = parseHTML('<html><body><div id="root"></div></body></html>');
  const previous = Object.fromEntries(['window', 'document', 'HTMLElement', 'IS_REACT_ACT_ENVIRONMENT'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  Object.assign(globalThis, { window, document: window.document, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });

  const calls = [];
  const rpc = async (_ctx, _sessionId, payload) => {
    calls.push(payload);
    if (!payload.path) {
      return {
        ok: true,
        result: {
          diffs: [{
            workspaceId: 'ws-1',
            storyId: 's-1',
            storyTitle: 'Story 1',
            branch: 'feat/demo',
            currentHead: 'abcdef123456',
            commitsAhead: 1,
            changedFiles: ['src/big.js'],
            dirty: false,
            stat: '1 file changed',
            diff: '',
            diffTruncated: true,
          }],
        },
      };
    }
    const singleCount = calls.filter(p => p.path === 'src/big.js').length;
    if (singleCount === 1) {
      return { ok: true, result: { diffs: [{ workspaceId: 'ws-1', storyId: 's-1', error: 'workspace directory missing' }] } };
    }
    return {
      ok: true,
      result: {
        diffs: [{
          workspaceId: 'ws-1',
          storyId: 's-1',
          path: 'src/big.js',
          diff: 'diff --git a/src/big.js b/src/big.js\n@@ -1 +1 @@\n-old\n+new\n',
        }],
      },
    };
  };

  const cockpitHelpers = part('    /* KEYSTONE_COCKPIT_HELPERS_START */', '    /* KEYSTONE_COCKPIT_HELPERS_END */');
  const packetSource = part('    function DiffCodeSpans(', '    function storyScopeOfReport(');
  const { CheckpointEvidencePacket } = runInNewContext(
    `${basic}\n${cockpitHelpers}\n${packetSource}\n({CheckpointEvidencePacket})`,
    {
      React,
      h: React.createElement,
      window,
      document: window.document,
      AbortController,
      uiError: (layer, code, message, details) => Object.assign(new Error(message || code), { layer, code, details }),
      Status: ({ value }) => React.createElement('span', null, value),
      ErrorBox: ({ error }) => error ? React.createElement('div', { className: 'ks-error', role: 'alert' }, error.message) : null,
      Button: ({ children, small: _s, ghost: _g, ...rest }) => React.createElement('button', { type: 'button', ...rest }, children),
      IconButton: ({ label, children, ...rest }) => React.createElement('button', { type: 'button', 'aria-label': label, ...rest }, children),
      Glyph: ({ name }) => React.createElement('span', { 'data-glyph': name }),
      SlideOverDrawer: ({ open, children }) => open ? React.createElement('div', null, children) : null,
      rpc,
      assertOK: envelope => envelope.result,
    },
  );

  const root = createRoot(window.document.getElementById('root'));
  t.after(async () => {
    await React.act(async () => root.unmount());
    for (const [key, descriptor] of Object.entries(previous)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
    }
  });

  await React.act(async () => {
    root.render(React.createElement(CheckpointEvidencePacket, {
      ctx: {},
      sessionId: 's1',
      req: { id: 'r1', version: 1, revision: 2, stories: [], stages: [], tasks: [], verifications: [] },
      stage: { id: 'st1', storyId: 's-1', contentVersion: 1 },
      t: key => key,
    }));
  });

  const toggle = () => window.document.querySelector('.ks-diff-file-toggle');
  const cardText = () => window.document.querySelector('.ks-diff-file-card')?.textContent || '';

  // Open file: receives per-workspace error inside ok:true envelope -> must surface error instead of empty diff notice.
  await React.act(async () => { toggle().dispatchEvent(new window.Event('click', { bubbles: true })); });
  assert.equal(calls.filter(p => p.path === 'src/big.js').length, 1);
  assert.match(cardText(), /workspace directory missing/);
  assert.doesNotMatch(cardText(), /diff\.noDiffContent/);

  // Collapse and reopen: must retry the failed single-file request and render the recovered diff.
  await React.act(async () => { toggle().dispatchEvent(new window.Event('click', { bubbles: true })); });
  await React.act(async () => { toggle().dispatchEvent(new window.Event('click', { bubbles: true })); });
  assert.equal(calls.filter(p => p.path === 'src/big.js').length, 2);
  assert.doesNotMatch(cardText(), /workspace directory missing/);
  assert.match(cardText(), /new/);
});

mountTest('CheckpointEvidencePacket renders mode-only, pure rename, and rename+edit metadata in DiffFileCard', async t => {
  const { React, createRoot, parseHTML } = domTools;
  const { window } = parseHTML('<html><body><div id="root"></div></body></html>');
  const previous = Object.fromEntries(['window', 'document', 'HTMLElement', 'IS_REACT_ACT_ENVIRONMENT'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  Object.assign(globalThis, { window, document: window.document, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });

  const combinedDiff = [
    'diff --git a/bin/run.sh b/bin/run.sh',
    'old mode 100644',
    'new mode 100755',
    'diff --git a/old.js b/new.js',
    'similarity index 100%',
    'rename from old.js',
    'rename to new.js',
    'diff --git a/src/a.js b/src/b.js',
    'similarity index 80%',
    'rename from src/a.js',
    'rename to src/b.js',
    '--- a/src/a.js',
    '+++ b/src/b.js',
    '@@ -1 +1 @@',
    '-const a = 1;',
    '+const a = 2;',
  ].join('\n');

  const cockpitHelpers = part('    /* KEYSTONE_COCKPIT_HELPERS_START */', '    /* KEYSTONE_COCKPIT_HELPERS_END */');
  const packetSource = part('    function DiffCodeSpans(', '    function storyScopeOfReport(');
  const { CheckpointEvidencePacket } = runInNewContext(
    `${basic}\n${cockpitHelpers}\n${packetSource}\n({CheckpointEvidencePacket})`,
    {
      React,
      h: React.createElement,
      window,
      document: window.document,
      AbortController,
      uiError: (layer, code, message, details) => Object.assign(new Error(message || code), { layer, code, details }),
      Status: ({ value }) => React.createElement('span', null, value),
      ErrorBox: ({ error }) => error ? React.createElement('div', { className: 'ks-error', role: 'alert' }, error.message) : null,
      Button: ({ children, small: _s, ghost: _g, ...rest }) => React.createElement('button', { type: 'button', ...rest }, children),
      IconButton: ({ label, children, ...rest }) => React.createElement('button', { type: 'button', 'aria-label': label, ...rest }, children),
      Glyph: ({ name }) => React.createElement('span', { 'data-glyph': name }),
      SlideOverDrawer: ({ open, children }) => open ? React.createElement('div', null, children) : null,
      rpc: async () => ({
        ok: true,
        result: {
          diffs: [{
            workspaceId: 'ws-1',
            storyId: 's-1',
            storyTitle: 'Story 1',
            branch: 'feat/meta',
            changedFiles: ['bin/run.sh', 'new.js', 'src/b.js'],
            diff: combinedDiff,
          }],
        },
      }),
      assertOK: envelope => envelope.result,
    },
  );

  const root = createRoot(window.document.getElementById('root'));
  t.after(async () => {
    await React.act(async () => root.unmount());
    for (const [key, descriptor] of Object.entries(previous)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
    }
  });

  await React.act(async () => {
    root.render(React.createElement(CheckpointEvidencePacket, {
      ctx: {},
      sessionId: 's1',
      req: { id: 'r1', version: 1, revision: 2, stories: [], stages: [], tasks: [], verifications: [] },
      stage: { id: 'st1', storyId: 's-1', contentVersion: 1 },
      t: key => key,
    }));
  });

  const cards = [...window.document.querySelectorAll('.ks-diff-file-card')];
  assert.equal(cards.length, 3);

  const modeMeta = cards[0].querySelector('.ks-diff-meta')?.textContent || '';
  assert.match(modeMeta, /old mode 100644/);
  assert.match(modeMeta, /new mode 100755/);
  assert.doesNotMatch(cards[0].textContent, /diff\.noDiffContent/);

  const renameMeta = cards[1].querySelector('.ks-diff-meta')?.textContent || '';
  assert.match(renameMeta, /similarity index 100%/);
  assert.match(renameMeta, /rename from old\.js/);
  assert.match(renameMeta, /rename to new\.js/);
  assert.doesNotMatch(cards[1].textContent, /diff\.noDiffContent/);

  const editedMeta = cards[2].querySelector('.ks-diff-meta')?.textContent || '';
  assert.match(editedMeta, /rename from src\/a\.js/);
  assert.match(cards[2].textContent, /const a = 2;/);
});

mountTest('CommandPalette and SlideOverDrawer keep state and focus across parent rerenders with fresh onClose callbacks', async t => {
  const { React, createRoot, parseHTML } = domTools;
  const { window } = parseHTML('<html><body><div id="root"></div></body></html>');
  const previous = Object.fromEntries(['window', 'document', 'HTMLElement', 'IS_REACT_ACT_ENVIRONMENT'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  Object.assign(globalThis, { window, document: window.document, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });

  let focused = window.document.body;
  Object.defineProperty(window.document, 'activeElement', { configurable: true, get: () => focused });
  window.HTMLElement.prototype.focus = function () { focused = this; };

  const drawerSource = part('    function SlideOverDrawer(', '    function TasksView(');
  const paletteSource = part('    function CommandPalette(', '    function Workbench(');
  const { SlideOverDrawer, CommandPalette } = runInNewContext(
    `${basic}\n${drawerSource}\n${paletteSource}\n({SlideOverDrawer, CommandPalette})`,
    {
      React,
      h: React.createElement,
      window,
      document: window.document,
      actionPermitted: () => false,
      displayStageTitle: (_r, s) => s.title || s.stageKey,
      Glyph: ({ name }) => React.createElement('span', { 'data-glyph': name }),
    },
  );

  const root = createRoot(window.document.getElementById('root'));
  t.after(async () => {
    await React.act(async () => root.unmount());
    for (const [key, descriptor] of Object.entries(previous)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
    }
  });

  const paletteClosed = [];
  const projects = [{ id: 'p1', title: 'Alpha' }, { id: 'p2', title: 'Beta' }, { id: 'p3', title: 'Alpha Two' }];
  const renderPalette = cb => React.act(async () => {
    root.render(React.createElement(CommandPalette, {
      open: true, onClose: cb, req: null, projects, cap: {}, disabled: false,
      onSelectTab: () => {}, onNavigate: () => {}, onOpenAction: () => {}, onChooseProject: () => {}, t: key => key,
    }));
  });

  await renderPalette(() => paletteClosed.push('v1'));
  const input = window.document.querySelector('.ks-cmdk-input');
  const inputProps = input[Object.keys(input).find(key => key.startsWith('__reactProps$'))];
  await React.act(async () => { input.value = 'alpha'; inputProps.onChange({ target: input }); });
  const dialog = window.document.querySelector('.ks-cmdk-dialog');
  await React.act(async () => {
    dialog.dispatchEvent(Object.assign(new window.Event('keydown', { bubbles: true, cancelable: true }), { key: 'ArrowDown' }));
  });
  const activeBefore = [...window.document.querySelectorAll('.ks-cmdk-item')].findIndex(el => el.getAttribute('aria-selected') === 'true');
  assert.equal(activeBefore, 1);

  await renderPalette(() => paletteClosed.push('v2'));
  assert.equal(window.document.querySelector('.ks-cmdk-input').value, 'alpha');
  const activeAfter = [...window.document.querySelectorAll('.ks-cmdk-item')].findIndex(el => el.getAttribute('aria-selected') === 'true');
  assert.equal(activeAfter, 1);

  await React.act(async () => {
    window.dispatchEvent(Object.assign(new window.Event('keydown', { bubbles: true, cancelable: true }), { key: 'Escape' }));
  });
  assert.deepEqual(paletteClosed, ['v2']);

  const drawerClosed = [];
  const renderDrawer = cb => React.act(async () => {
    root.render(React.createElement(SlideOverDrawer, {
      open: true, label: 'Drawer', onClose: cb, t: key => key,
    }, React.createElement('button', { id: 'inner-btn', type: 'button' }, 'Inner')));
  });
  await renderDrawer(() => drawerClosed.push('v1'));
  const innerBtn = window.document.getElementById('inner-btn');
  innerBtn.focus();
  assert.equal(window.document.activeElement, innerBtn);

  await renderDrawer(() => drawerClosed.push('v2'));
  assert.equal(window.document.activeElement, innerBtn, 'SlideOverDrawer must not steal focus on parent rerenders');

  await React.act(async () => {
    window.dispatchEvent(Object.assign(new window.Event('keydown', { bubbles: true, cancelable: true }), { key: 'Escape' }));
  });
  assert.deepEqual(drawerClosed, ['v2']);

  // Verify focused result buttons sync activeIndex and keep Enter native instead of running stale index 0.
  const chosen = [];
  await React.act(async () => {
    root.render(React.createElement(CommandPalette, {
      open: true,
      onClose: () => {},
      req: null,
      projects: [{ id: 'p1', title: 'Alpha' }, { id: 'p2', title: 'Beta' }],
      cap: {},
      disabled: false,
      onSelectTab: () => {},
      onNavigate: () => {},
      onOpenAction: () => {},
      onChooseProject: id => chosen.push(id),
      t: key => key,
    }));
  });
  const btns = [...window.document.querySelectorAll('.ks-cmdk-item')];
  assert.equal(btns.length, 2);
  const secondBtnProps = btns[1][Object.keys(btns[1]).find(key => key.startsWith('__reactProps$'))];
  await React.act(async () => {
    btns[1].focus();
    secondBtnProps.onFocus();
  });
  assert.equal(btns[1].getAttribute('aria-selected'), 'true');
  assert.equal(btns[0].getAttribute('aria-selected'), 'false');

  const btnEnter = Object.assign(new window.Event('keydown', { bubbles: true, cancelable: true }), { key: 'Enter' });
  await React.act(async () => { btns[1].dispatchEvent(btnEnter); });
  assert.equal(btnEnter.defaultPrevented, false, 'Enter on a focused result button must not be hijacked');
  assert.deepEqual(chosen, []);

  // Enter on search input activates the highlighted result via keydown handler.
  const searchInput = window.document.querySelector('.ks-cmdk-input');
  const currentDialog = window.document.querySelector('.ks-cmdk-dialog');
  const dialogProps = currentDialog[Object.keys(currentDialog).find(key => key.startsWith('__reactProps$'))];
  let inputEnterPrevented = false;
  await React.act(async () => {
    dialogProps.onKeyDown({
      key: 'Enter',
      target: searchInput,
      preventDefault() { inputEnterPrevented = true; },
      stopPropagation() {},
    });
  });
  assert.equal(inputEnterPrevented, true);
  assert.deepEqual(chosen, ['p2']);
});

mountTest('QuickstartDialog closes on Escape without closing the Keystone panel and ignores Escape during IME or busy submit', async t => {
  const { React } = domTools;
  const f = await hostFixture(t);
  await f.readyTask();
  const mounted = await mountWorkbench(t, f);
  await mounted.click(mounted.button('All projects'));
  await mounted.flushFrames();

  const openBtn = mounted.button('New project');
  assert.ok(openBtn, 'New project button renders on empty overview');
  await mounted.click(openBtn);
  await mounted.flushFrames();

  const dialog = () => mounted.document.querySelector('[aria-label="Start from a requirement"]');
  assert.ok(dialog(), 'QuickstartDialog opens');

  const pressEsc = async (extra = {}) => {
    await React.act(async () => {
      const target = mounted.document.querySelector('.ks-root') || mounted.document.body;
      const ev = Object.assign(new mounted.window.Event('keydown', { bubbles: true, cancelable: true }), { key: 'Escape', ...extra });
      target.dispatchEvent(ev);
    });
  };

  await pressEsc({ isComposing: true });
  assert.ok(dialog(), 'Escape during IME composition must not close QuickstartDialog');

  await pressEsc();
  assert.equal(dialog(), null, 'Escape closes QuickstartDialog even when textarea is focused');
  assert.ok(mounted.document.querySelector('.ks-root'), 'Workbench remains mounted after closing QuickstartDialog');

  // Reopen and verify Escape is blocked while quickstart submission is in flight
  await mounted.click(mounted.button('New project'));
  await mounted.flushFrames();
  await mounted.input(dialog().querySelector('textarea'), 'Ship feature X');
  mounted.hold(payload => payload.type === 'quickstart');
  const form = dialog().querySelector('form');
  const formProps = form[Object.keys(form).find(key => key.startsWith('__reactProps$'))];
  await React.act(async () => { void formProps.onSubmit({ preventDefault() {} }); });
  const qsReq = mounted.held.find(r => r.payload.type === 'quickstart');
  assert.ok(qsReq, 'quickstart RPC is held in flight');

  await pressEsc();
  assert.ok(dialog(), 'Escape while quickstart RPC is busy must not close QuickstartDialog');

  await mounted.settle(qsReq, { ok: false, error: { code: 'INVALID_INPUT', message: 'cancelled' } });
  await pressEsc();
  assert.equal(dialog(), null, 'Escape closes QuickstartDialog after busy state clears');
});

test('QA regressions: panel focus preserves scroll, choose resets scrollTop, styles mount in document.head, and npm test excludes browser scripts', async () => {
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(pkg.scripts.test, 'node --test test/*.js');
  assert.equal(pkg.scripts.verify, 'node scripts/check.mjs && node --test test/*.js');

  assert.match(source, /\.ks-root\{[^}]*scroll-padding-top:\s*64px/);
  assert.match(source, /panelRef\.current\?\.focus\(\{\s*preventScroll:\s*true\s*\}\)/);
  assert.match(source, /const choose = id => \{[^\n]*root\.current\.scrollTop = 0/);

  // Verify apply(ctx) mounts head styles and Shortcut renders no inline <style> when document.head exists
  const headChildren = [];
  const head = {
    appendChild(el) { headChildren.push(el); return el; },
    querySelector(sel) {
      const m = sel.match(/data-ks-style="([^"]+)"/);
      return m ? headChildren.find(el => el.attrs?.['data-ks-style'] === m[1]) || null : null;
    },
  };
  const fakeDoc = {
    head,
    getElementById(id) { return headChildren.find(el => el.id === id) || null; },
    createElement(tag) {
      const el = {
        tagName: tag.toUpperCase(),
        id: '',
        textContent: '',
        attrs: {},
        setAttribute(k, v) { this.attrs[k] = v; },
        remove() { const idx = headChildren.indexOf(el); if (idx >= 0) headChildren.splice(idx, 1); },
      };
      return el;
    },
  };
  const prevDoc = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { value: fakeDoc, configurable: true });
  try {
    let loaded = null;
    const ReactStub = {
      Fragment: Symbol('Fragment'),
      createElement(type, props, ...children) { return { type, props, children }; },
      useState: init => [typeof init === 'function' ? init() : init, () => {}],
      useEffect: () => {},
      useRef: init => ({ current: init }),
      useCallback: fn => fn,
      useMemo: fn => fn(),
      useContext: () => ({}),
      useSyncExternalStore: (_sub, get) => get(),
      createContext: v => ({ Provider: Symbol('Provider'), _default: v }),
    };
    runInNewContext(source, {
      window: { __ModuleLoader__: { load(entry) { loaded = entry; } } },
      document: fakeDoc,
      console,
    });
    const plugin = loaded.factory(id => {
      if (id === 'react') return ReactStub;
      throw new Error(`unexpected require ${id}`);
    });
    const effects = [];
    const registered = new Map();
    const ctx = {
      effect(fn) { const d = fn(); if (typeof d === 'function') effects.push(d); },
      inject() {},
      locale: { register: () => () => {}, bind: () => k => k, subscribe: () => () => {}, getSnapshot: () => 'en', get: () => 'en' },
      slots: {
        inject(_name, fn) { fn(); },
        register(opts, comp) { registered.set(opts.id || opts.key, comp); },
      },
      layout: { selectPanel() {} },
    };
    plugin.apply(ctx);
    assert.equal(headChildren.length, 2, 'apply(ctx) mounts entry and workbench <style> tags in document.head');
    const Shortcut = registered.get('keystone-shortcut');
    const rendered = Shortcut();
    const hasInlineStyle = rendered.children.some(child => child && child.type === 'style');
    assert.equal(hasInlineStyle, false, 'Shortcut must not emit inline <style> when head style is mounted');
    for (const dispose of effects) dispose();
    assert.equal(headChildren.length, 0, 'disposing plugin effects removes head <style> tags');
  } finally {
    if (prevDoc) Object.defineProperty(globalThis, 'document', prevDoc);
    else delete globalThis.document;
  }
});
