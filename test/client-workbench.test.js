import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { randomUUID } from 'node:crypto';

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
  const [React, { createRoot }, { parseHTML }] = await Promise.all([import('react'), import('react-dom/client'), import('linkedom')]);
  domTools = { React, createRoot, parseHTML };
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
  return { useState: initial => [index < states.length ? states[index++] : (index++, typeof initial === 'function' ? initial() : initial), () => {}],
    useRef: () => ({ current: null }), useEffect: () => {}, useId: () => 'probe' };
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
