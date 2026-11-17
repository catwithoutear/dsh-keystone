import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, stat, symlink } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fixture, scopeData } from './host-fixtures.js';
import { defaultStorageRoot } from '../src/config.js';
import { registerTools } from '../src/tools.js';

const creation = (requestId = randomUUID()) => ({ type: 'mutate', action: 'create_requirement', requestId,
  data: scopeData('独立工程', { policy: { mode: 'autonomous', checkpoints: [] }, delivery: { kind: 'documents', target: '测试文档' } }) });
const overview = async f => {
  const response = await f.raw({ type: 'query', view: 'overview' });
  assert.equal(response.ok, true, JSON.stringify(response));
  return response.result.requirements;
};

test('HOME defaults and stored project identity survive caller workspace changes and creation replay', async t => {
  assert.equal(defaultStorageRoot({ DSH_HOME: '/tmp/explicit-dsh-home' }, '/tmp/user'), '/tmp/explicit-dsh-home/keystone');
  assert.equal(defaultStorageRoot({}, '/tmp/user'), '/tmp/user/.dsh/keystone');
  const f = await fixture(t);
  const payload = creation();
  const first = await f.raw(payload);
  assert.equal(first.ok, true, JSON.stringify(first));
  assert.equal(first.project.id, first.requirementId);
  assert.equal(first.project.workspaceRoot, f.root);
  assert.equal(first.project.dataPath, path.join(f.config.storageRoot, 'projects', first.requirementId));
  assert.equal(first.project.databasePath, path.join(f.config.storageRoot, 'keystone.sqlite'));
  const other = path.join(f.root, 'other-workspace');
  await mkdir(other);
  f.leader.session.cwd = other;
  const replay = await f.raw(payload);
  assert.equal(replay.ok, true, JSON.stringify(replay));
  assert.equal(replay.requirementId, first.requirementId);
  assert.equal(replay.projectRoot, f.root);
  assert.deepEqual(replay.project, first.project);
  const next = await f.raw(creation());
  assert.equal(next.ok, true, JSON.stringify(next));
  assert.equal(next.project.workspaceRoot, other);
  assert.notEqual(next.project.id, first.project.id);
  assert.notEqual(next.project.dataPath, first.project.dataPath);
  const records = await overview(f);
  assert.deepEqual(records.map(item => item.id), [next.requirementId]);
  const all = await f.raw({ type: 'query', view: 'overview', scope: 'all' });
  assert.equal(all.ok, true, JSON.stringify(all));
  const every = all.result.requirements;
  assert.equal(every.length, 2);
  const rootScoped = await f.raw({ type: 'query', view: 'overview', workspaceRoot: f.root });
  assert.deepEqual(rootScoped.result.requirements.map(item => item.id), [first.requirementId]);
  const link = path.join(f.root, 'workspace-link');
  await symlink(f.root, link, 'dir');
  const linked = await f.raw({ type: 'query', view: 'overview', workspaceRoot: link });
  assert.deepEqual(linked.result.requirements.map(item => item.id), [first.requirementId]);
  const relative = await f.raw({ type: 'query', view: 'overview', workspaceRoot: 'relative-workspace' });
  assert.equal(relative.ok, false);
  assert.equal(relative.error.code, 'INVALID_INPUT');
  assert.equal(rootScoped.result.filters.workspaceRoot, f.root);
  const invalid = await f.raw({ type: 'query', view: 'overview', scope: 'all', workspaceRoot: f.root });
  assert.equal(invalid.ok, false);
  assert.equal(invalid.error.code, 'INVALID_INPUT');
  const spaces = await f.raw({ type: 'query', view: 'workspaces' });
  assert.equal(spaces.ok, true, JSON.stringify(spaces));
  assert.ok(spaces.result.workspaces.some(item => item.path === other && item.current === true));
  assert.ok(spaces.result.workspaces.some(item => item.path === f.root));
  assert.equal(every.find(item => item.id === first.requirementId).project.workspaceRoot, f.root);
  assert.equal(every.find(item => item.id === next.requirementId).project.workspaceRoot, other);
  for (const record of every) {
    assert.equal(record.tasks, undefined);
    assert.equal(record.attempts, undefined);
    assert.equal(record.artifacts, undefined);
    assert.equal(record.counts.tasks, 0);
  }
  await assert.rejects(stat(path.join(f.root, '.keystone')), error => error.code === 'ENOENT');
  await assert.rejects(stat(path.join(other, '.keystone')), error => error.code === 'ENOENT');
});

test('selected project execution uses its saved workspace and HOME output rather than the caller cwd', async t => {
  const f = await fixture(t);
  const { task } = await f.readyTask();
  const other = path.join(f.root, 'another-workspace');
  await mkdir(other);
  f.leader.session.cwd = other;
  const started = await f.run('dispatch', { taskId: task.id });
  assert.equal(started.ok, true, JSON.stringify(started));
  assert.equal(f.controls[0].spec.request.cwd, f.root);
  f.controls[0].finish({ stopReason: 'completed', output: [{ type: 'text', text: '原工程结果' }] });
  await Promise.all([...f.service.runtime.records.values()].map(record => record.settled));
  const current = await f.read();
  const file = fileURLToPath(current.attempts[0].outputUri);
  assert.equal(path.dirname(file), path.join(f.config.storageRoot, 'projects', f.requirementId, 'outputs'));
  assert.equal(JSON.parse(await readFile(file, 'utf8')).output[0].text, '原工程结果');
  const response = await f.raw({ type: 'query', view: 'requirement', requirementId: f.requirementId });
  assert.equal(response.projectRoot, f.root);
  assert.equal(response.project.workspaceRoot, f.root);
});

test('two projects sharing one execution root save independent current output files', async t => {
  const f = await fixture(t);
  const first = await f.readyTask();
  const firstId = f.requirementId;
  const second = await f.readyTask();
  const secondId = f.requirementId;
  f.requirementId = firstId;
  assert.equal((await f.run('dispatch', { taskId: first.task.id })).ok, true);
  f.requirementId = secondId;
  assert.equal((await f.run('dispatch', { taskId: second.task.id })).ok, true);
  assert.equal(f.service.entries.size, 1, 'entries may share the workspace, never a current project path');
  f.controls[0].finish({ stopReason: 'completed', output: [{ type: 'text', text: '工程一' }] });
  f.controls[1].finish({ stopReason: 'completed', output: [{ type: 'text', text: '工程二' }] });
  await Promise.all([...f.service.runtime.records.values()].map(record => record.settled));
  for (const [id, text] of [[firstId, '工程一'], [secondId, '工程二']]) {
    const result = await f.raw({ type: 'query', view: 'requirement', requirementId: id });
    assert.equal(result.ok, true, JSON.stringify(result));
    const file = fileURLToPath(result.result.requirement.attempts[0].outputUri);
    assert.equal(path.dirname(file), path.join(f.config.storageRoot, 'projects', id, 'outputs'));
    assert.equal(JSON.parse(await readFile(file, 'utf8')).output[0].text, text);
    assert.equal(result.result.requirement.tasks[0].status, 'submitted');
  }
});

test('the existing transactional writer guard covers distinct projects in the unified HOME store', async t => {
  const f = await fixture(t);
  const first = await f.readyTask({ readOnly: false });
  const firstId = f.requirementId;
  const second = await f.readyTask({ readOnly: false });
  const secondId = f.requirementId;
  f.requirementId = firstId;
  assert.equal((await f.run('dispatch', { taskId: first.task.id })).ok, true);
  f.requirementId = secondId;
  const denied = await f.run('dispatch', { taskId: second.task.id });
  assert.equal(denied.ok, false);
  assert.equal(denied.error.code, 'WORKSPACE_BUSY');
  assert.equal(f.controls.length, 1);
  assert.equal((await f.read()).attempts.length, 0);
});

test('directory counts distinguish active, ready for review, accepted, and invalidated input', async t => {
  const f = await fixture(t);
  const { task } = await f.readyTask();
  let record = (await overview(f))[0];
  assert.equal(record.counts.tasks, 1);
  assert.equal(record.counts.acceptedTasks, 0);
  assert.equal((await f.run('dispatch', { taskId: task.id })).ok, true);
  record = (await overview(f))[0];
  assert.equal(record.counts.activeAttempts, 1);
  assert.equal(record.counts.uncertainAttempts, 0);
  assert.equal(record.counts.submittedTasks, 0);
  f.controls[0].finish();
  await Promise.all([...f.service.runtime.records.values()].map(item => item.settled));
  record = (await overview(f))[0];
  assert.equal(record.counts.activeAttempts, 0);
  assert.equal(record.counts.submittedTasks, 1);
  await f.mutate('review_task', { taskId: task.id, decision: 'accepted', summary: '已核对测试产物',
    checks: task.acceptance.map(criterion => ({ criterion, result: 'passed', evidence: '真实临时文件已保存控制边界测试输出' })) });
  assert.equal((await overview(f))[0].counts.acceptedTasks, 1);
  await f.mutate('update_requirement', { goal: '输入已更新，需要重新核对', reason: '验证目录不会沿用失效验收' });
  record = (await overview(f))[0];
  assert.equal(record.counts.acceptedTasks, 0);
  assert.equal(record.counts.reassessmentTasks, 1);
});

test('storage inspection has one Tool/command implementation and rejects bound child access', async t => {
  const f = await fixture(t);
  const definitions = [];
  registerTools({ tools: { register(value) { definitions.push(value); return () => {}; } } }, f.service);
  const tool = definitions.find(item => item.name === 'keystone_storage');
  const inspected = await tool.execute({ action: 'inspect', expectedFingerprint: '' }, { agent: f.leader });
  assert.equal(inspected.ok, true, JSON.stringify(inspected));
  assert.equal(inspected.result.legacy.available, false);
  const command = await f.service.command({ agent: f.leader, commandId: randomUUID(),
    rawInput: JSON.stringify({ type: 'storage', action: 'inspect' }) });
  assert.deepEqual(JSON.parse(command.text).result, inspected.result);
  const malformed = await tool.execute({ action: 'inspect', expectedFingerprint: 'a'.repeat(64) }, { agent: f.leader });
  assert.equal(malformed.error.code, 'INVALID_INPUT');
  const { task } = await f.readyTask();
  assert.equal((await f.run('dispatch', { taskId: task.id })).ok, true);
  const child = await tool.execute({ action: 'inspect' }, { agent: f.controls[0].child });
  assert.equal(child.ok, false);
  assert.equal(child.error.code, 'PROJECT_NOT_OPEN');
});

test('a failed audit rolls back a new project binding with its facts and receipt', async t => {
  const f = await fixture(t);
  await f.create();
  const store = f.service.store;
  const requests = store.db.prepare('SELECT count(*) AS n FROM requests').get().n;
  store.db.exec("CREATE TEMP TRIGGER reject_creation BEFORE INSERT ON history BEGIN SELECT RAISE(ABORT, 'audit refused'); END;");
  const rejected = await f.raw(creation());
  assert.equal(rejected.ok, false);
  assert.equal(store.directory().total, 1);
  assert.equal(store.db.prepare('SELECT count(*) AS n FROM projects').get().n, 1);
  assert.equal(store.db.prepare('SELECT count(*) AS n FROM requests').get().n, requests);
});
