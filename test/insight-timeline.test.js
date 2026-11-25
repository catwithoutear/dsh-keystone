import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { randomUUID } from 'node:crypto';
import { buildInsight } from '../src/insight.js';
import { registerTools } from '../src/tools.js';
import { fixture, scopeData } from './host-fixtures.js';

const query = (f, extra = {}) => f.raw({ type: 'query', view: 'insight', requirementId: f.requirementId, ...extra });
const render = value => {
  const definitions = [];
  registerTools({ tools: { register(definition) { definitions.push(definition); return () => {}; } } }, {});
  return definitions.find(item => item.name === 'keystone_query').output.render({}, value)[0].text;
};
const project = (requirement, events) => buildInsight({ requirement,
  events: { events, total: events.length, offset: 0, limit: events.length, hasMore: false, nextOffset: null },
  trace: { rows: [] }, relations: { relations: requirement.relations ?? [] }, generatedAt: 'fixed' });

test('real start_stage preserves pending to active through SQLite, Service and final Tool text', async t => {
  const f = await fixture(t);
  const requirement = await f.create();
  const stage = requirement.stages.find(item => item.stageKey === 'scope');
  assert.equal(stage.status, 'pending');
  const store = f.service.store;
  const offset = store.events(requirement.id, { limit: 1 }).total;
  await f.mutate('start_stage', { stageId: stage.id });
  const page = store.events(requirement.id, { offset, limit: 1 });
  const event = page.events[0];
  assert.equal(event.type, 'stage.started');
  assert.equal(event.payload.entityId, stage.id);
  assert.equal(event.payload.before.status, 'pending');
  assert.equal(event.payload.after.status, 'active');
  const snapshot = () => ['requirements', 'requests', 'history', 'events'].map(table =>
    store.db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all());
  const before = snapshot();
  const aggregate = JSON.stringify(await f.read());
  const originalEvents = store.events.bind(store);
  const calls = [];
  store.events = (id, options) => { calls.push({ id, ...options }); return originalEvents(id, options); };
  const definitions = [];
  registerTools({ tools: { register(definition) { definitions.push(definition); return () => {}; } } }, f.service);
  const tool = definitions.find(item => item.name === 'keystone_query');
  const args = { view: 'insight', requirementId: requirement.id, offset, limit: 1, parts: ['summary', 'timeline'] };
  const raw = await tool.execute(args, { agent: f.leader });
  assert.equal(raw.ok, true);
  assert.deepEqual(calls, [{ id: requirement.id, offset, limit: 1 }]);
  const parsed = JSON.parse(tool.output.render(args, raw)[0].text);
  assert.equal(parsed.ok, true);
  t.diagnostic(`real stage.started raw=${event.payload.before.status}/${event.payload.after.status}; final=${parsed.result.timeline[0].description.params.statusBefore}/${parsed.result.timeline[0].description.params.statusAtEvent}`);
  for (const model of [parsed.result, raw.result]) {
    assert.equal(model.timeline.length, 1);
    const row = model.timeline[0];
    assert.equal(row.description.params.statusBefore, 'pending');
    assert.equal(row.description.params.statusAtEvent, 'active');
    assert.equal(row.seq, event.seq);
    assert.equal(row.eventId, event.eventId);
    assert.equal(row.type, 'stage.started');
    assert.equal(row.action, 'start_stage');
    assert.equal(row.entityId, stage.id);
    assert.equal(row.revision, event.revision);
    assert.deepEqual(row.actor, event.actor);
    assert.deepEqual(row.refs.detailQuery, { view: 'events', requirementId: requirement.id, offset, limit: 1 });
    assert.deepEqual(model.summary.events, { total: page.total, returned: 1, offset, limit: 1,
      hasMore: false, nextOffset: null });
  }
  // Controlled future-state contrast at the pure projection boundary only.
  const unknown = structuredClone(event);
  unknown.payload.before.status = 'future.status';
  unknown.payload.after.status = 17;
  const unknownRow = project(await f.read(), [unknown]).timeline[0];
  assert.equal(unknownRow.description.params.statusBefore, null);
  assert.equal(unknownRow.description.params.statusAtEvent, null);
  assert.equal(JSON.stringify(await f.read()), aggregate);
  assert.deepEqual(snapshot(), before);
  t.diagnostic('real start_stage producer; one event page; aggregate and four tables unchanged by query; unknown states are controlled pure inputs, Host identity is a fixture');
});

test('real event snapshots keep historical titles and summaries after rename, cancellation and stale evidence', async t => {
  const f = await fixture(t);
  const { task, stage, stories } = await f.readyTask();
  const artifact = (await f.mutate('register_artifact', { stageId: stage.id, taskId: task.id,
    kind: 'analysis', title: '原成果', uri: 'inline:historical', content: 'not projected' })).result.entity;
  const criterion = (await f.read()).criteria.find(item => item.ownerId === task.id);
  const verification = (await f.mutate('record_verification', { targetType: 'task', targetId: task.id,
    targetVersion: task.version, criterionId: criterion.id, check: criterion.text, result: 'passed',
    basis: 'tool_run', evidence: 'fixture tool evidence' })).result.entity;
  await f.mutate('submit_task', { taskId: task.id, artifactIds: [artifact.id], summary: '本次提交说明' });
  await f.mutate('review_task', { taskId: task.id, decision: 'accepted', summary: '本次评审说明',
    checks: [{ criterionId: criterion.id, result: 'passed', evidence: 'fixture review' }] });
  const before = (await query(f, { limit: 100 })).result;
  const reviewed = before.timeline.find(item => item.type === 'task.reviewed');
  assert.equal(reviewed.description.summaryAtEvent, '本次评审说明');
  assert.equal(reviewed.description.titleAtEvent, task.title);
  assert.equal(reviewed.description.params.statusAtEvent, 'accepted');
  assert.ok(before.timeline.find(item => item.entityId === verification.id).refs.items.some(item => item.id === criterion.id));
  await f.mutate('register_artifact', { stageId: stage.id, taskId: task.id, title: '新版成果', kind: 'analysis',
    uri: 'inline:new', content: 'new', supersedes: artifact.id });
  await f.mutate('update_task', { taskId: task.id, title: '当前任务名', reason: '重新命名并使旧验证过期' });
  await f.mutate('cancel_task', { taskId: task.id, reason: '取消当前任务' });
  await f.mutate('update_story', { storyId: stories[0].id, title: '当前 Story 名', reason: '改名', impactStoryIds: [] });
  const after = (await query(f, { limit: 100 })).result;
  for (const row of before.timeline) {
    const current = after.timeline.find(item => item.seq === row.seq);
    assert.deepEqual(current.description, row.description);
    assert.deepEqual(current.descriptionTruncation, row.descriptionTruncation);
  }
  const currentReviewed = after.timeline.find(item => item.seq === reviewed.seq);
  assert.equal(currentReviewed.refs.items.find(item => item.id === task.id).title, '当前任务名');
  assert.equal(currentReviewed.refs.items.find(item => item.id === task.id).available, true);
  assert.equal(currentReviewed.description.params.statusAtEvent, 'accepted');
  const final = await f.read();
  assert.equal(final.tasks.find(item => item.id === task.id).status, 'cancelled');
  assert.ok(final.artifacts.some(item => item.supersedes === artifact.id));
  assert.ok(final.tasks.find(item => item.id === task.id).version > verification.targetVersion);
  assert.equal(after.timeline.find(item => item.entityId === artifact.id).description.titleAtEvent, '原成果');
});

test('insight queries read exactly the requested event page and never write business tables', async t => {
  const f = await fixture(t);
  await f.readyTask();
  const store = f.service.store;
  const snapshot = () => Object.fromEntries(['requirements', 'requests', 'history', 'events'].map(table =>
    [table, store.db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all()]));
  const originalEvents = store.events.bind(store);
  const calls = [];
  store.events = (id, page) => { calls.push({ id, ...page }); return originalEvents(id, page); };
  const page = originalEvents(f.requirementId, { offset: 2, limit: 3 });
  const state = snapshot();
  const aggregate = JSON.stringify(await f.read());
  const full = await query(f, { offset: 2, limit: 3 });
  assert.equal(full.ok, true);
  assert.deepEqual(calls, [{ id: f.requirementId, offset: 2, limit: 3 }]);
  assert.deepEqual(full.result.timeline.map(item => item.seq), page.events.map(item => item.seq));
  assert.deepEqual(full.result.summary.events, { total: page.total, returned: 3, hasMore: page.hasMore,
    nextOffset: page.nextOffset, offset: 2, limit: 3 });
  for (const [i, row] of full.result.timeline.entries()) {
    assert.equal(row.eventId, page.events[i].eventId);
    assert.equal(row.revision, page.events[i].revision);
    assert.deepEqual(row.actor, { kind: page.events[i].actor.kind, sessionId: page.events[i].actor.sessionId });
    assert.deepEqual(row.refs.detailQuery, { view: 'events', requirementId: f.requirementId, offset: 2 + i, limit: 1 });
  }
  for (const parts of [['timeline'], ['status'], ['summary', 'coverage', 'graph']]) {
    const result = (await query(f, { offset: 2, limit: 3, parts })).result;
    assert.deepEqual(Object.keys(result).sort(), ['schemaVersion', 'requirementId', 'requirementRevision', 'generatedAt', ...parts].sort());
    for (const part of parts) assert.deepEqual(result[part], full.result[part]);
  }
  const end = (await query(f, { offset: page.total, limit: 3 })).result;
  assert.deepEqual(end.timeline, []);
  assert.deepEqual(end.summary.events, { total: page.total, returned: 0, hasMore: false,
    nextOffset: null, offset: page.total, limit: 3 });
  assert.equal(JSON.stringify(await f.read()), aggregate);
  assert.deepEqual(snapshot(), state);
});

test('legacy, unknown and missing payload events keep identities without borrowing current history', async t => {
  const f = await fixture(t);
  const r = await f.create();
  const rows = [
    { seq: 7, eventId: 'legacy', schemaVersion: 0, type: 'legacy.history', payload: { action: 'update_requirement',
      entityType: 'requirement', entityId: r.id, after: { id: r.id, title: '历史旧名' } } },
    { seq: 8, eventId: 'unknown', schemaVersion: 1, type: 'future.unknown', payload: { action: 'future',
      entityType: 'task', entityId: 'missing-task', after: { id: 'missing-task', title: '显式历史名称' } } },
    { seq: 9, eventId: 'empty', schemaVersion: 1, type: 'task.updated', payload: null },
  ];
  const model = project(r, rows);
  assert.deepEqual(model.timeline.map(item => item.seq), [7, 8, 9]);
  assert.equal(model.timeline[0].description.reasonKey, 'event.legacy');
  assert.equal(model.timeline[0].description.titleAtEvent, '历史旧名');
  assert.equal(model.timeline[1].description.reasonKey, 'event.unknown');
  assert.equal(model.timeline[1].refs.items[0].id, 'missing-task');
  assert.equal(model.timeline[1].refs.items[0].available, false);
  assert.equal(model.timeline[1].refs.items[0].title, null);
  assert.equal(model.timeline[2].description.titleAtEvent, null);
  assert.equal(model.timeline[2].refs.total, 0);
  assert.equal(JSON.parse(render({ ok: true, result: model })).result.timeline[1].description.titleAtEvent, '显式历史名称');
});

test('snapshots require nonempty string identities and preserve exact matching without normalization', async t => {
  const f = await fixture(t);
  const requirement = await f.create();
  const invalid = [undefined, null, '', 0, 7, false, true, {}, [], 'different-task'];
  const snapshot = { title: '无归属标题', status: 'accepted', version: 3, decision: 'accepted',
    result: 'passed', basis: 'tool_run', summary: '无归属提交', resolution: '无归属处置',
    review: { summary: '无归属评审', decision: 'accepted', checks: [{ criterionId: 'unowned-criterion' }] },
    designReview: { notes: '无归属设计', decision: 'approved' }, taskId: 'unowned-task',
    submittedArtifactIds: ['unowned-artifact'], dependencies: ['unowned-dependency'] };
  const emptyParams = { statusBefore: null, statusAtEvent: null, versionBefore: null, versionAtEvent: null,
    decision: null, result: null, basis: null };
  for (const action of ['review_task', 'review_design', 'resolve_issue', 'submit_task', 'report_stage', 'complete_story']) {
    for (const id of invalid) for (const reason of [null, '显式事件原因']) {
      const entityId = id === 'different-task' ? 'owned-task' : id;
      const payload = { action, entityType: 'task', reason,
        ...(entityId === undefined ? {} : { entityId }),
        before: { ...snapshot, ...(id === undefined ? {} : { id }), status: 'planned', version: 2 },
        after: { ...snapshot, ...(id === undefined ? {} : { id }) } };
      const event = { seq: 17, eventId: 'identity-fault', type: 'future.unknown', schemaVersion: 0,
        requirementId: requirement.id, revision: 2, actor: { kind: 'agent', sessionId: 'fixture' }, payload };
      const row = project(requirement, [event]).timeline[0];
      assert.equal(row.description.titleAtEvent, null, `${action}: ${String(id)}`);
      assert.equal(row.description.summaryAtEvent, reason);
      assert.deepEqual(row.description.params, emptyParams);
      assert.deepEqual(row.descriptionTruncation.titleAtEvent, { totalBytes: 0, truncated: false });
      assert.ok(!row.refs.items.some(ref => ref.id.startsWith('unowned-')));
      assert.equal(row.refs.items.at(-1).id, requirement.id);
      assert.equal(row.entityId, entityId ?? null);
      assert.equal(row.reason, reason);
      assert.equal(row.seq, 17);
      assert.equal(row.type, event.type);
      assert.equal(row.action, action);
      assert.deepEqual(row.actor, event.actor);
      assert.deepEqual(row.refs.detailQuery, { view: 'events', requirementId: requirement.id, offset: 0, limit: 1 });
    }
  }
  for (const id of ['task-explicit', '中😀\\\"\n', ' \t', 'e\u0301']) {
    const row = project(requirement, [{ seq: 18, type: 'task.reviewed', schemaVersion: 1,
      payload: { action: 'review_task', entityType: 'task', entityId: id,
        before: { id, status: 'submitted', version: 2 }, after: { ...snapshot, id } } }]).timeline[0];
    assert.equal(row.entityId, id);
    assert.equal(row.refs.items[0].id, id);
    assert.equal(row.description.titleAtEvent, '无归属标题');
    assert.equal(row.description.summaryAtEvent, '无归属评审');
    assert.deepEqual(row.description.params, { statusBefore: 'submitted', statusAtEvent: 'accepted',
      versionBefore: 2, versionAtEvent: 3, decision: 'accepted', result: 'passed', basis: 'tool_run' });
    assert.ok(row.refs.items.some(ref => ref.id === 'unowned-task'), 'matching snapshots own their explicit links');
  }
  for (const [beforeId, afterId] of [['task-explicit', ' task-explicit'], ['é', 'e\u0301']]) {
    const row = project(requirement, [{ seq: 19, type: 'task.reviewed', payload: { action: 'review_task',
      entityType: 'task', entityId: beforeId, before: { id: beforeId, status: 'submitted', version: 2 },
      after: { ...snapshot, id: afterId } } }]).timeline[0];
    assert.equal(row.description.params.statusBefore, 'submitted');
    assert.equal(row.description.params.versionBefore, 2);
    assert.equal(row.description.params.statusAtEvent, null);
    assert.equal(row.description.titleAtEvent, null);
    assert.equal(row.description.summaryAtEvent, null);
    assert.ok(!row.refs.items.some(ref => ref.id.startsWith('unowned-')));
  }
  const afterOnly = project(requirement, [{ seq: 20, type: 'task.reviewed', payload: { action: 'review_task',
    entityType: 'task', entityId: 'owned-task', before: { id: 'other-task', status: 'submitted', version: 2,
      taskId: 'unowned-before' }, after: { id: 'owned-task', title: '有归属标题', status: 'accepted', version: 3 } } }]).timeline[0];
  assert.equal(afterOnly.description.titleAtEvent, '有归属标题');
  assert.equal(afterOnly.description.params.statusBefore, null);
  assert.equal(afterOnly.description.params.versionBefore, null);
  assert.equal(afterOnly.description.params.statusAtEvent, 'accepted');
  assert.ok(!afterOnly.refs.items.some(ref => ref.id === 'unowned-before'));
});

test('actual Tool and SQLite reject unowned snapshots while keeping raw event facts and read-only pages', async t => {
  const f = await fixture(t);
  const requirement = await f.create();
  const store = f.service.store;
  const offset = store.events(f.requirementId, { limit: 1 }).total;
  const insert = store.db.prepare(`INSERT INTO events (event_id, requirement_id, revision, type, payload, actor,
    occurred_at, recorded_at, schema_version) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const actor = { kind: 'agent', sessionId: 'identity-fixture' };
  const faults = [undefined, null, '', 7, false, 'mismatch'];
  const ids = [];
  // Append-only fault preparation is separate from the observed read phase.
  for (const [i, id] of faults.entries()) {
    const eventId = randomUUID();
    ids.push(eventId);
    const entityId = id === 'mismatch' ? 'owned-task' : id;
    const payload = { action: 'review_task', entityType: 'task', reason: i % 2 ? '显式原因' : null,
      ...(entityId === undefined ? {} : { entityId }),
      before: { ...(id === undefined ? {} : { id }), status: 'submitted', version: 2, taskId: 'unowned-before' },
      after: { ...(id === undefined ? {} : { id }), title: 'Unowned title', status: 'accepted', version: 3,
        result: 'passed', basis: 'tool_run', taskId: 'unowned-task', submittedArtifactIds: ['unowned-artifact'],
        review: { decision: 'accepted', summary: 'Unowned review', checks: [{ criterionId: 'unowned-criterion' }] } } };
    insert.run(eventId, requirement.id, requirement.revision, i % 2 ? 'future.unknown' : 'task.reviewed',
      JSON.stringify(payload), JSON.stringify(actor), 'fixed', 'fixed', i % 2);
  }
  const snapshot = () => ['requirements', 'requests', 'history', 'events'].map(table => store.db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all());
  const before = snapshot();
  const aggregate = JSON.stringify(await f.read());
  const page = store.events(requirement.id, { offset, limit: 100 });
  const originalEvents = store.events.bind(store);
  const calls = [];
  store.events = (id, options) => { calls.push({ id, ...options }); return originalEvents(id, options); };
  const definitions = [];
  registerTools({ tools: { register(definition) { definitions.push(definition); return () => {}; } } }, f.service);
  const tool = definitions.find(item => item.name === 'keystone_query');
  const args = { view: 'insight', requirementId: requirement.id, offset, limit: 100, parts: ['summary', 'timeline'] };
  const raw = await tool.execute(args, { agent: f.leader });
  assert.equal(raw.ok, true);
  assert.deepEqual(calls, [{ id: requirement.id, offset, limit: 100 }]);
  const parsed = JSON.parse(tool.output.render(args, raw)[0].text);
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.result.timeline.map(row => row.eventId), ids);
  assert.deepEqual(parsed.result.timeline.map(row => row.seq), page.events.map(event => event.seq));
  assert.deepEqual(parsed.result.summary.events, { total: offset + 6, returned: 6, offset, limit: 100, hasMore: false, nextOffset: null });
  for (const [i, row] of parsed.result.timeline.entries()) {
    const event = page.events[i];
    assert.equal(row.description.titleAtEvent, null);
    assert.equal(row.description.summaryAtEvent, i % 2 ? '显式原因' : null);
    assert.deepEqual(Object.values(row.description.params), [null, null, null, null, null, null, null]);
    assert.ok(!row.refs.items.some(ref => ref.id.startsWith('unowned-')));
    assert.equal(row.entityId, event.payload.entityId ?? null);
    assert.equal(row.reason, event.payload.reason);
    assert.equal(row.type, event.type);
    assert.equal(row.action, 'review_task');
    assert.equal(row.revision, requirement.revision);
    assert.deepEqual(row.actor, actor);
    assert.deepEqual(row.refs.detailQuery, { view: 'events', requirementId: requirement.id, offset: offset + i, limit: 1 });
  }
  assert.equal(JSON.stringify(await f.read()), aggregate);
  assert.deepEqual(snapshot(), before);
  t.diagnostic('six appended identity faults: actual Tool -> Service -> SQLite, one event page and four tables unchanged; synthetic faults, not an import/GUI claim');
});

test('malformed reference types are ignored locally without coercing top-level or snapshot links', async t => {
  const f = await fixture(t);
  const requirement = await f.create();
  const invalidTypes = [undefined, null, 0, 7, false, true, {}, [], ['task'], { toString: 'task' },
    new String('task'), '', 'future.type', 'constructor', '__proto__', ' task', 'TASK'];
  const event = { seq: 23, eventId: 'typed-ref-fault', type: 'future.typed', schemaVersion: 0,
    requirementId: requirement.id, revision: 1, actor: { kind: 'agent', sessionId: 'typed-fixture' },
    payload: { action: 'future', entityId: 'owned-task', reason: '显式原因',
      before: { id: 'owned-task', status: 'submitted', version: 2 },
      after: { id: 'owned-task', title: '历史标题', status: 'accepted', version: 3 } } };
  const expectedParams = { statusBefore: 'submitted', statusAtEvent: 'accepted', versionBefore: 2,
    versionAtEvent: 3, decision: null, result: null, basis: null };
  for (const type of invalidTypes) {
    const top = structuredClone(event);
    top.payload.entityType = type;
    const row = project(requirement, [top]).timeline[0];
    assert.deepEqual(row.entityType, type ?? null);
    assert.deepEqual(row.refs.items.map(ref => [ref.type, ref.id]), [['requirement', requirement.id]]);
    assert.equal(row.refs.total, 1);
    assert.equal(row.refs.truncated, false);
    assert.equal(row.description.titleAtEvent, '历史标题');
    assert.equal(row.description.summaryAtEvent, '显式原因');
    assert.deepEqual(row.description.params, expectedParams);
    for (const side of ['before', 'after']) for (const prefix of ['target', 'from', 'to', 'owner']) {
      const nested = structuredClone(event);
      nested.payload.entityType = 'task';
      nested.payload[side][`${prefix}Type`] = type;
      nested.payload[side][`${prefix}Id`] = 'rejected-ref';
      nested.payload[side].storyId = 'explicit-story';
      const linked = project(requirement, [nested]).timeline[0];
      assert.deepEqual(linked.refs.items.map(ref => [ref.type, ref.id]), [
        ['task', 'owned-task'], ['requirement', requirement.id], ['story', 'explicit-story']]);
      assert.equal(linked.refs.total, 3);
      assert.deepEqual(linked.description.params, expectedParams);
      assert.equal(linked.description.titleAtEvent, '历史标题');
      assert.equal(linked.description.summaryAtEvent, '显式原因');
      assert.equal(linked.seq, 23);
      assert.equal(linked.action, 'future');
      assert.deepEqual(linked.actor, event.actor);
      assert.deepEqual(linked.refs.detailQuery, { view: 'events', requirementId: requirement.id, offset: 0, limit: 1 });
    }
  }
  const valid = structuredClone(event);
  valid.payload.entityType = 'task';
  valid.payload.after.targetType = 'task';
  valid.payload.after.targetId = 'explicit-target';
  assert.deepEqual(project(requirement, [valid]).timeline[0].refs.items.map(ref => [ref.type, ref.id]), [
    ['task', 'owned-task'], ['requirement', requirement.id], ['task', 'explicit-target']]);
});

test('malformed reference types stay readable through actual SQLite, Service and final Tool text', async t => {
  const f = await fixture(t);
  const requirement = await f.create();
  const store = f.service.store;
  const offset = store.events(requirement.id, { limit: 1 }).total;
  const cases = [
    { entityType: 'future.type' }, { entityType: ['task'] }, { entityType: { toString: 'task' } },
    { entityType: 7 }, { entityType: false }, { entityType: null },
  ];
  for (const side of ['before', 'after']) for (const prefix of ['target', 'from', 'to', 'owner']) {
    for (const type of [['task'], { toString: 'task' }]) cases.push({ entityType: 'task', side, prefix, type });
  }
  cases.push({ entityType: 'task', side: 'after', prefix: 'target', type: 'task' });
  const insert = store.db.prepare(`INSERT INTO events (event_id, requirement_id, revision, type, payload, actor,
    occurred_at, recorded_at, schema_version) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const actor = { kind: 'agent', sessionId: 'typed-ref-fixture' };
  const ids = [];
  // Append explicit faults only in this disposable database; observation starts after preparation.
  for (const [i, fault] of cases.entries()) {
    const payload = { action: 'future', entityType: fault.entityType, entityId: 'owned-task', reason: '显式原因',
      before: { id: 'owned-task', status: 'submitted', version: 2 },
      after: { id: 'owned-task', title: '历史标题', status: 'accepted', version: 3 } };
    if (fault.side) {
      payload[fault.side][`${fault.prefix}Type`] = fault.type;
      payload[fault.side][`${fault.prefix}Id`] = 'explicit-target';
      payload[fault.side].storyId = 'explicit-story';
    }
    const eventId = randomUUID();
    ids.push(eventId);
    insert.run(eventId, requirement.id, requirement.revision, 'future.typed', JSON.stringify(payload),
      JSON.stringify(actor), 'fixed', 'fixed', i % 2);
  }
  const snapshot = () => ['requirements', 'requests', 'history', 'events'].map(table =>
    store.db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all());
  const before = snapshot();
  const aggregate = JSON.stringify(await f.read());
  const originalEvents = store.events.bind(store);
  const page = originalEvents(requirement.id, { offset, limit: 100 });
  const calls = [];
  store.events = (id, options) => { calls.push({ id, ...options }); return originalEvents(id, options); };
  const definitions = [];
  registerTools({ tools: { register(definition) { definitions.push(definition); return () => {}; } } }, f.service);
  const tool = definitions.find(item => item.name === 'keystone_query');
  const args = { view: 'insight', requirementId: requirement.id, offset, limit: 100, parts: ['summary', 'timeline'] };
  try {
    const controlArgs = { ...args, limit: 1 };
    const control = await tool.execute(controlArgs, { agent: f.leader });
    assert.equal(control.ok, true);
    assert.equal(JSON.parse(tool.output.render(controlArgs, control)[0].text).result.timeline[0].description.reasonKey, 'event.legacy');
    assert.deepEqual(calls, [{ id: requirement.id, offset, limit: 1 }]);
    calls.length = 0;
    const raw = await tool.execute(args, { agent: f.leader });
    t.diagnostic(`unknown string control=${control.ok}; malformed page=${raw.ok}; error=${raw.error?.code ?? 'none'} ${raw.error?.details?.reason ?? ''}`);
    assert.equal(raw.ok, true, JSON.stringify(raw.error));
    assert.deepEqual(calls, [{ id: requirement.id, offset, limit: 100 }]);
    const text = tool.output.render(args, raw)[0].text;
    const parsed = JSON.parse(text);
    assert.equal(parsed.ok, true);
    assert.deepEqual(parsed.result.timeline.map(row => row.eventId), ids);
    assert.deepEqual(parsed.result.timeline.map(row => row.seq), page.events.map(event => event.seq));
    assert.deepEqual(parsed.result.summary.events, { total: offset + 23, returned: 23, offset, limit: 100, hasMore: false, nextOffset: null });
    for (const [i, row] of parsed.result.timeline.entries()) {
      assert.deepEqual(row.entityType, cases[i].entityType);
      assert.equal(row.entityId, 'owned-task');
      assert.equal(row.type, 'future.typed');
      assert.equal(row.action, 'future');
      assert.equal(row.reason, '显式原因');
      assert.deepEqual(row.actor, actor);
      assert.equal(row.revision, requirement.revision);
      assert.equal(row.description.reasonKey, i % 2 ? 'event.unknown' : 'event.legacy');
      assert.equal(row.description.titleAtEvent, '历史标题');
      assert.equal(row.description.summaryAtEvent, '显式原因');
      assert.deepEqual(row.description.params, { statusBefore: 'submitted', statusAtEvent: 'accepted',
        versionBefore: 2, versionAtEvent: 3, decision: null, result: null, basis: null });
      const expected = i < 6 ? [['requirement', requirement.id]] : [
        ['task', 'owned-task'], ['requirement', requirement.id], ['story', 'explicit-story']];
      if (i === 22) expected.push(['task', 'explicit-target']);
      assert.deepEqual(row.refs.items.map(ref => [ref.type, ref.id]), expected);
      assert.equal(row.refs.total, i < 6 ? 1 : i === 22 ? 4 : 3);
      assert.equal(row.refs.truncated, false);
      assert.deepEqual(row.refs.detailQuery, { view: 'events', requirementId: requirement.id, offset: offset + i, limit: 1 });
    }
    t.diagnostic(`23 prepared typed-ref cases; final Tool text=${Buffer.byteLength(text)}B; one event page per query; Host identity is a fixture`);
  } finally {
    assert.equal(JSON.stringify(await f.read()), aggregate);
    assert.deepEqual(snapshot(), before);
    t.diagnostic('read phase: aggregate and requirements/requests/history/events unchanged; disposable fixture cleanup registered');
  }
});

test('real producers supply fifteen typed ref classes without guessing reconcile selections or criterion text', async t => {
  const f = await fixture(t);
  const { task, stage, stories } = await f.readyTask();
  await f.mutate('register_artifact', { stageId: stage.id, taskId: task.id, kind: 'analysis', title: '同名', uri: 'inline:refs' });
  const criterion = (await f.read()).criteria.find(item => item.ownerId === task.id);
  await f.mutate('record_verification', { targetType: 'task', targetId: task.id, targetVersion: task.version,
    criterionId: criterion.id, check: criterion.text, result: 'passed', basis: 'tool_run', evidence: 'fixture check' });
  const unboundCheck = (await f.mutate('record_verification', { targetType: 'task', targetId: task.id,
    targetVersion: task.version, check: '独立的同文本检查', result: 'passed', basis: 'agent_report', evidence: 'fixture claim' })).result.entity;
  await f.mutate('add_story', scopeData('同名', { acceptance: ['独立的同文本检查'] }));
  const issue = (await f.mutate('record_issue', { taskId: task.id, title: '同名', detail: 'fixture detail', severity: 'advisory', owner: 'fixture' })).result.entity;
  await f.mutate('record_decision', { title: '同名', reason: 'fixture decision reason', decision: '继续',
    storyIds: [stories[0].id], taskIds: [task.id] });
  const relation = (await f.mutate('add_relation', { kind: 'references', fromType: 'task', fromId: task.id,
    toType: 'criterion', toId: criterion.id, reason: 'explicit criterion identity' })).result.entity;
  await f.mutate('remove_relation', { relationId: relation.id, reason: 'retained history' });
  await f.mutate('resolve_issue', { issueId: issue.id, resolution: '实际处置说明', decision: '继续' });
  const dispatch = await f.run('dispatch', { taskId: task.id });
  assert.equal(dispatch.ok, true, JSON.stringify(dispatch));
  const reconciliation = await f.run('reconcile', { attemptId: dispatch.result.entity.id });
  assert.equal(reconciliation.ok, true, JSON.stringify(reconciliation));
  const first = (await query(f, { limit: 100 })).result;
  const reconciled = first.timeline.find(item => item.type === 'attempt.reconciliation_requested');
  assert.equal(reconciled.entityType, 'requirement');
  assert.ok(!reconciled.refs.items.some(item => item.type === 'attempt'), 'selected request target was not saved in the event payload');
  const withoutCriterion = first.timeline.find(item => item.entityId === unboundCheck.id);
  assert.ok(!withoutCriterion.refs.items.some(item => item.type === 'criterion'), 'matching later text cannot invent an historical criterionId');
  const relationRow = first.timeline.find(item => item.entityId === relation.id);
  assert.ok(relationRow.refs.items.some(item => item.type === 'criterion' && item.id === criterion.id));
  assert.equal(first.timeline.find(item => item.type === 'issue.resolved').description.summaryAtEvent, '实际处置说明');

  // A second real SQLite/Git fixture reaches workspace/integration/checkpoint
  // producers without borrowing their objects from fabricated event payloads.
  const g = await fixture(t);
  const git = promisify(execFile);
  const runGit = (...args) => git('git', ['-C', g.root, ...args], { timeout: 10000,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
  await runGit('init', '-b', 'fixture-main');
  await runGit('-c', 'user.name=Keystone test', '-c', 'user.email=keystone@example.invalid', 'commit', '--allow-empty', '-m', 'fixture baseline');
  await g.create({ policy: { mode: 'every_stage', checkpoints: [] }, template: { id: 'event-test-template', version: '1', title: 'event test', stages: [
    { stageKey: 'scope', scope: 'requirement', title: 'Scope', requiredArtifacts: ['scope-brief'] },
    { stageKey: 'implementation', scope: 'story', title: 'Implementation' },
  ] } });
  const story = (await g.mutate('add_story', scopeData('同名'))).result.entity;
  const workspace = (await g.mutate('bind_workspace', { storyId: story.id, path: g.root })).result.entity;
  const storyStage = (await g.read()).stages.find(item => item.storyId === story.id);
  await g.mutate('start_stage', { stageId: storyStage.id });
  const storyCheck = (await g.mutate('record_verification', { targetType: 'story', targetId: story.id, targetVersion: story.version,
    check: story.acceptance[0], result: 'passed', basis: 'tool_run', evidence: 'fixture story check' })).result.entity;
  const checkpoint = (await g.report(storyStage.id, { verificationIds: [storyCheck.id] })).result.entity;
  assert.ok(checkpoint.id.startsWith('checkpoint-'));
  await g.mutate('checkpoint_decide', { checkpointId: checkpoint.id, reportId: checkpoint.reportId,
    reportVersion: checkpoint.reportVersion, decision: 'approved', reason: 'isolated fixture command only' }, 'user');
  await g.mutate('queue_integration', { storyId: story.id, sourceCommit: workspace.head, targetBranch: 'fixture-main' });
  const second = (await query(g, { limit: 100 })).result;
  const types = new Set([...first.timeline, ...second.timeline].flatMap(row => row.refs.items.map(ref => ref.type)));
  assert.deepEqual([...types].sort(), ['requirement', 'story', 'stage', 'task', 'artifact', 'attempt', 'report',
    'checkpoint', 'issue', 'decision', 'criterion', 'verification', 'integration', 'workspace', 'relation'].sort());
  for (const row of [...first.timeline, ...second.timeline]) for (const ref of row.refs.items) {
    assert.equal(ref.available, true, `${ref.type} ${ref.id}`);
  }
  t.diagnostic('fifteen classes use real producers; native execution/user identity are host-fixture substitutes, no Client click assertion');
});

test('actual Tool execute/render preserves historical facts in normal, scaled and minimal final JSON', async t => {
  const f = await fixture(t);
  await f.create();
  const storyIds = [];
  const title = '😀中\\\"\n'.repeat(200);
  for (let i = 0; i < 24; i++) storyIds.push((await f.mutate('add_story', scopeData(title))).result.entity.id);
  const offset = f.service.store.events(f.requirementId, { limit: 1 }).total;
  for (let i = 0; i < 100; i++) await f.mutate('record_decision', { title: title + i, reason: title.repeat(2),
    decision: 'fixture decision', storyIds });
  const definitions = [];
  registerTools({ tools: { register(definition) { definitions.push(definition); return () => {}; } } }, f.service);
  const tool = definitions.find(item => item.name === 'keystone_query');
  const sizes = [];
  for (const [mode, limit] of [['normal', 1], ['scaled', 20], ['minimal', 100]]) {
    const args = { view: 'insight', requirementId: f.requirementId, offset, limit, parts: ['summary', 'timeline'] };
    const envelope = await tool.execute(args, { agent: f.leader });
    assert.equal(envelope.ok, true);
    const text = tool.output.render(args, envelope)[0].text;
    const bytes = Buffer.byteLength(text);
    sizes.push({ mode, bytes });
    assert.ok(bytes <= 128 * 1024, `${mode} ${bytes}`);
    const rendered = JSON.parse(text);
    assert.equal(rendered.ok, true, text);
    assert.deepEqual(rendered.result.summary.events, envelope.result.summary.events);
    assert.equal(rendered.result.timeline.length, limit);
    for (const [i, row] of rendered.result.timeline.entries()) {
      const original = envelope.result.timeline[i];
      for (const key of ['seq', 'eventId', 'type', 'action', 'revision', 'actor', 'entityType', 'entityId', 'occurredAt', 'recordedAt']) {
        assert.deepEqual(row[key], original[key], `${mode} ${key}`);
      }
      assert.deepEqual(row.description.params, original.description.params);
      assert.equal(row.description.reasonKey, 'event.recorded');
      for (const key of ['titleAtEvent', 'summaryAtEvent']) {
        assert.ok(original.description[key].startsWith(row.description[key]));
        assert.equal(row.descriptionTruncation[key].totalBytes, original.descriptionTruncation[key].totalBytes);
        assert.equal(row.descriptionTruncation[key].truncated, true);
        assert.ok(row.description[key].isWellFormed());
      }
      assert.deepEqual(row.refs.detailQuery, { view: 'events', requirementId: f.requirementId, offset: offset + i, limit: 1 });
      assert.equal(row.refs.total, 26); // decision itself, owning requirement, 24 explicit Story ids
      assert.equal(row.refs.truncated, true);
      assert.deepEqual(row.refs.items.map(ref => [ref.type, ref.id]), original.refs.items.slice(0, row.refs.items.length).map(ref => [ref.type, ref.id]));
      assert.equal(row.payload, undefined);
    }
    if (mode === 'normal') assert.equal(rendered.result.timeline[0].refs.items.length, 20);
    if (mode === 'scaled') assert.ok(rendered.result.timeline[0].refs.items.length > 0 && rendered.result.timeline[0].refs.items.length < 20);
    if (mode === 'minimal') {
      assert.match(rendered.note, /精简时间线/);
      assert.equal(rendered.result.timeline[0].refs.items.length, 0);
      assert.equal(rendered.result.timeline[0].description.summaryAtEvent, '');
    }
  }
  t.diagnostic(JSON.stringify(sizes));
});

test('prepared legacy/unknown/corrupt optional payloads stay traceable through real SQLite and Service reads', async t => {
  const f = await fixture(t);
  await f.create();
  const story = (await f.mutate('add_story', scopeData('保存在事件中的名称'))).result.entity;
  await f.mutate('update_story', { storyId: story.id, title: '当前名称', reason: '改名', impactStoryIds: [] });
  const store = f.service.store;
  const events = store.events(f.requirementId, { limit: 100 }).events;
  const historical = events.find(row => row.type === 'story.added');
  // Explicit append-only fault preparation in the disposable fixture. These
  // synthetic legacy/future rows do not claim coverage of the import producer.
  const append = (type, payload, schema) => {
    const id = randomUUID();
    store.db.prepare(`INSERT INTO events (event_id, requirement_id, revision, type, payload, actor,
      occurred_at, recorded_at, schema_version) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(id, f.requirementId, historical.revision, type, JSON.stringify(payload), JSON.stringify(historical.actor),
        historical.occurredAt, historical.recordedAt, schema);
    return id;
  };
  const legacyId = append('legacy.history', historical.payload, 0);
  append('future.unknown', { action: 'future', entityType: 'task', entityId: 'missing',
    after: { id: 'missing', title: '未知对象历史名', dependencies: 42, attemptIds: null, submittedArtifactIds: {}, review: { checks: 'invalid' } } }, 1);
  append('task.updated', null, 1);
  const snapshot = () => ['requirements', 'requests', 'history', 'events'].map(table => store.db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all());
  const before = snapshot();
  const envelope = await query(f, { offset: events.length, limit: 100 });
  assert.equal(envelope.ok, true, JSON.stringify(envelope));
  const parsed = JSON.parse(render(envelope));
  assert.equal(parsed.result.timeline.find(row => row.eventId === legacyId).description.titleAtEvent, '保存在事件中的名称');
  assert.equal(parsed.result.timeline.find(row => row.eventId === legacyId).refs.items.find(ref => ref.id === story.id).title, '当前名称');
  const unknown = parsed.result.timeline[1];
  assert.equal(unknown.type, 'future.unknown');
  assert.equal(unknown.description.reasonKey, 'event.unknown');
  assert.equal(unknown.refs.items.find(ref => ref.id === 'missing').available, false);
  assert.equal(parsed.result.timeline.at(-1).description.titleAtEvent, null);
  assert.deepEqual(snapshot(), before);
});

test('unshortened long reference identities and irreducible final envelopes have explicit limits', async t => {
  const f = await fixture(t);
  const requirement = await f.create();
  const ids = Array.from({ length: 30 }, (_, i) => '中😀'.repeat(80) + i);
  const model = project(requirement, [{ seq: 234, eventId: 'long-refs', type: 'decision.recorded', schemaVersion: 1,
    payload: { action: 'record_decision', entityType: 'decision', entityId: 'decision-explicit',
      reason: '\\u0000😀'.repeat(300), after: { id: 'decision-explicit', title: '\\u0000😀'.repeat(300), storyIds: ids } } }]);
  const row = model.timeline[0];
  assert.equal(row.refs.total, 31);
  assert.equal(row.refs.items.length, 20);
  assert.equal(row.refs.truncated, true);
  assert.deepEqual(row.refs.items.slice(1).map(ref => ref.id), ids.slice(0, 19));
  assert.ok(Buffer.byteLength(row.description.titleAtEvent) <= 256);
  assert.ok(Buffer.byteLength(row.description.summaryAtEvent) <= 512);
  assert.ok(row.description.titleAtEvent.isWellFormed());
  const final = JSON.parse(render({ ok: true, result: model }));
  assert.equal(final.result.timeline[0].seq, 234);
  assert.deepEqual(final.result.timeline[0].refs.items.slice(1).map(ref => ref.id), ids.slice(0, 19));
  const failure = render({ ok: true, result: model, fixtureEnvelopePressure: 'x'.repeat(200000) });
  assert.ok(Buffer.byteLength(failure) <= 128 * 1024);
  const error = JSON.parse(failure);
  assert.equal(error.ok, false);
  assert.equal(error.error.code, 'INPUT_TOO_LARGE');
  assert.equal(error.error.details.detailQuery.requirementId, requirement.id);
  t.diagnostic('long ids and irreducible outer pressure are controlled render-boundary inputs, not claimed to be normal producer output');
});

test('actual Tool execute/render fails irreducible identities explicitly and its smaller-page query recovers', async t => {
  const f = await fixture(t);
  await f.create();
  const store = f.service.store;
  const offset = store.events(f.requirementId, { limit: 1 }).total;
  const insert = store.db.prepare(`INSERT INTO events (event_id, requirement_id, revision, type, payload, actor,
    occurred_at, recorded_at, schema_version) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const longId = '中😀'.repeat(80); // 240 UTF-16 units: within the existing 256-character id contract
  const ids = [];
  for (let i = 0; i < 100; i++) {
    const eventId = longId + i;
    ids.push(eventId);
    insert.run(eventId, f.requirementId, 1, 'future.' + longId,
      JSON.stringify({ action: 'future.' + longId, entityType: 'task', entityId: longId + i }),
      JSON.stringify({ kind: 'agent', sessionId: longId }), 'fixed', 'fixed', 1);
  }
  const snapshot = () => ['requirements', 'requests', 'history', 'events'].map(table => store.db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all());
  const before = snapshot();
  const definitions = [];
  registerTools({ tools: { register(definition) { definitions.push(definition); return () => {}; } } }, f.service);
  const tool = definitions.find(item => item.name === 'keystone_query');
  const args = { view: 'insight', requirementId: f.requirementId, offset, limit: 100, parts: ['timeline'] };
  const raw = await tool.execute(args, { agent: f.leader });
  assert.equal(raw.ok, true, 'Raw Service insight is not covered by the Tool text budget');
  assert.equal(raw.result.timeline.length, 100);
  const text = tool.output.render(args, raw)[0].text;
  assert.ok(Buffer.byteLength(text) <= 128 * 1024);
  const error = JSON.parse(text);
  assert.equal(error.ok, false);
  assert.equal(error.error.code, 'INPUT_TOO_LARGE');
  const retry = error.error.details.detailQuery;
  assert.deepEqual(retry, { view: 'insight', requirementId: f.requirementId, parts: ['timeline'], offset, limit: 1 });
  const recovered = await tool.execute(retry, { agent: f.leader });
  const recoveredText = tool.output.render(retry, recovered)[0].text;
  const result = JSON.parse(recoveredText);
  assert.equal(result.ok, true);
  assert.equal(result.result.timeline.length, 1);
  const row = result.result.timeline[0];
  assert.equal(row.eventId, ids[0]);
  assert.equal(row.entityId, longId + 0);
  assert.equal(row.actor.sessionId, longId);
  assert.equal(row.type, 'future.' + longId);
  assert.equal(row.action, 'future.' + longId);
  assert.equal(row.description.reasonKey, 'event.unknown');
  assert.equal(row.description.titleAtEvent, null);
  assert.equal(row.refs.items[0].available, false);
  assert.deepEqual(snapshot(), before);
  t.diagnostic(`prepared future/legacy-shaped identity pressure: raw=${Buffer.byteLength(JSON.stringify(raw))}B; Tool error=${Buffer.byteLength(text)}B; limit1=${Buffer.byteLength(recoveredText)}B; not an HTTP budget claim`);
});

