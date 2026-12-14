import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fixture } from './host-fixtures.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('DSH 0.3.0-rc.1: package.json engines.dsh covers 0.2.2 through 0.3.0-rc.1', async () => {
  const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.engines.dsh, '>=0.2.2-alpha.2 <0.3.1-0');
  assert.equal(pkg.peerDependencies['@deepseek-ai/schemastery'], '>=3.18.6-alpha.1 <4 || ^3.20.0-alpha.3');
});

test('DSH 0.3.0-rc.1: declarative continuable spawn provider routes to workflow and settles cleanly', async t => {
  const f = await fixture(t, { workflow: true, nativeShape: 'current', providerMode: 'continuable' });
  const { task } = await f.readyTask();
  const response = await f.run('dispatch', { taskId: task.id });
  assert.equal(response.ok, true, JSON.stringify(response));
  assert.equal(response.result.entity.executionMode, 'workflow');
  assert.equal(f.workflows.length, 1);
  assert.equal(f.controls.length, 1);
  assert.equal(f.controls[0].child.session.cwd, f.root);
  f.controls[0].finish();
  await Promise.allSettled([...f.service.runtime.launches]);
  await new Promise(resolve => setTimeout(resolve, 20));
  const current = await f.read();
  assert.equal(current.attempts[0].status, 'completed');
  assert.equal(current.tasks[0].status, 'submitted');
});

test('DSH 0.3.0-rc.1: declarative continuable guard rejects Team/ensure cwd drift before materializing any child', async t => {
  const f = await fixture(t, { workflow: true, team: true, nativeShape: 'current', providerMode: 'continuable' });
  const { task } = await f.readyTask({ readOnly: false });
  const create = f.ctx.agentTeams.createTask;
  f.ctx.agentTeams.createTask = async (...args) => {
    const result = await create(...args);
    f.leader.session.cwd = '/';
    return result;
  };
  const response = await f.run('dispatch', { taskId: task.id });
  assert.equal(response.ok, false);
  assert.equal(response.error.code, 'WORKSPACE_MISMATCH');
  assert.equal(f.workflows.length, 1);
  assert.equal(f.controls.length, 0);
  assert.equal(f.preparations.length, 0);
  assert.equal((await f.read()).attempts[0].status, 'interrupted');

  const f2 = await fixture(t, { workflow: true, nativeShape: 'current', providerMode: 'continuable' });
  const ready2 = await f2.readyTask({ readOnly: false });
  f2.ctx.workingDirectory.ensure = agent => Promise.resolve().then(() => {
    agent.session.cwd = '/';
    return f2.ctx.workingDirectory.get(agent.session);
  });
  const response2 = await f2.run('dispatch', { taskId: ready2.task.id });
  assert.equal(response2.ok, false);
  assert.equal(response2.error.code, 'WORKSPACE_MISMATCH');
  assert.equal(f2.controls.length, 0);
  assert.equal((await f2.read()).attempts[0].status, 'interrupted');
});

test('DSH 0.3.0-rc.1: declarative continuable guard keeps captured cwd when parent moves later and detects PROVIDER_CHANGED', async t => {
  const f = await fixture(t, {
    workflow: true,
    nativeShape: 'current',
    providerMode: 'continuable',
    beforeWorkflowChild() {
      // Simulate parent session moving directory while PTC worker boots AFTER engine.start captured ensure().
      f.leader.session.cwd = '/';
    },
  });
  const { task } = await f.readyTask();
  const response = await f.run('dispatch', { taskId: task.id });
  assert.equal(response.ok, true, JSON.stringify(response));
  assert.equal(f.controls[0].child.session.cwd, f.root);
  f.controls[0].finish();

  const fReplaced = await fixture(t, {
    workflow: true,
    nativeShape: 'current',
    providerMode: 'continuable',
    beforeNativePrepare() {
      fReplaced.providers.set('spawn', { ...fReplaced.spawn });
    },
  });
  const readyReplaced = await fReplaced.readyTask();
  const resReplaced = await fReplaced.run('dispatch', { taskId: readyReplaced.task.id }, { requestId: randomUUID() });
  assert.equal(resReplaced.ok, false);
  assert.equal(resReplaced.error.code, 'PROVIDER_CHANGED');
  assert.equal(fReplaced.controls.length, 0);
  assert.equal((await fReplaced.read()).attempts[0].status, 'interrupted');
});
