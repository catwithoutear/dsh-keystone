import test from 'node:test';
import assert from 'node:assert/strict';
import { PUBLIC_ACTIONS, USER_ACTIONS, INTERNAL_ACTIONS, getContract, getRunContract, validateRunRequest, validateExecute, validateActor, validateQuery } from '../src/contracts.js';
import { QUERY_PARAMETERS } from '../src/tools.js';
import { DEFAULT_TEMPLATE, normalizeTemplate, getTemplates } from '../src/templates.js';
import { KeystoneError } from '../src/errors.js';

const base = () => ({ action: 'add_story', requirementId: 'req', expectedRevision: 1, requestId: 'intent', data: {
  title: 'A', goal: 'Observable outcome', scope: 'This responsibility', nonGoals: ['Other responsibilities'], acceptance: ['Outcome works'], qualityChecks: [],
} });
const code = expected => error => error instanceof KeystoneError && error.code === expected;

test('action catalogs are frozen, disjoint and expose isolated exact data schemas', () => {
  for (const actions of [PUBLIC_ACTIONS, USER_ACTIONS, INTERNAL_ACTIONS]) {
    assert.ok(Object.isFrozen(actions));
    for (const action of actions) {
      const contract = getContract(action);
      assert.equal(contract.action, action);
      assert.equal(contract.schema.type, 'object');
      assert.equal(contract.schema.additionalProperties, false);
      assert.equal(typeof contract.description, 'string');
    }
  }
  assert.equal(new Set([...PUBLIC_ACTIONS, ...USER_ACTIONS, ...INTERNAL_ACTIONS]).size, PUBLIC_ACTIONS.length + USER_ACTIONS.length + INTERNAL_ACTIONS.length);
  assert.ok(PUBLIC_ACTIONS.includes('bind_workspace'));
  assert.ok(!PUBLIC_ACTIONS.includes('checkpoint_decide'));
  const copy = getContract('add_story'); copy.schema.required.length = 0;
  assert.ok(getContract('add_story').schema.required.includes('scope'));
  assert.throws(() => getContract('__proto__'), code('UNKNOWN_ACTION'));
});

test('unknown envelope/data fields and spoofed authority are rejected', () => {
  validateExecute(base());
  for (const field of ['actor', 'source', 'leaderSessionId', 'verified']) {
    assert.throws(() => validateExecute({ ...base(), [field]: 'fake' }), code('INVALID_INPUT'));
    const request = base(); request.data[field] = 'fake';
    assert.throws(() => validateExecute(request), code('INVALID_INPUT'));
  }
  const polluted = base(); polluted.data = JSON.parse('{"title":"A","__proto__":{"x":1}}');
  assert.throws(() => validateExecute(polluted), code('INVALID_INPUT'));
});

test('required fields, types, empty criteria and semantic verification N/A are validated', () => {
  for (const [field, value] of [['title', '  '], ['nonGoals', 'not an array'], ['acceptance', []]]) {
    const request = base(); request.data[field] = value;
    assert.throws(() => validateExecute(request), code('INVALID_INPUT'));
  }
  assert.throws(() => validateExecute({ ...base(), expectedRevision: 1.5 }), code('INVALID_INPUT'));
  const request = { ...base(), action: 'record_verification', data: { targetType: 'stage', targetId: 's', targetVersion: 1, check: 'check', result: 'not_applicable', basis: 'agent_report', evidence: '' } };
  assert.throws(() => validateExecute(request), code('INVALID_INPUT'));
  request.data.reason = 'No executable code in this document'; validateExecute(request);
  request.data.result = 'success'; assert.throws(() => validateExecute(request), code('INVALID_INPUT'));
});

test('verification requires an explicit evidence basis and rejects unknown values', () => {
  const request = () => ({ ...base(), action: 'record_verification', data: { targetType: 'stage', targetId: 's',
    targetVersion: 1, check: 'check', result: 'passed', basis: 'tool_run', evidence: 'exit code 0' } });
  const missing = request(); delete missing.data.basis;
  assert.throws(() => validateExecute(missing), code('INVALID_INPUT'));
  const unknown = request(); unknown.data.basis = 'hearsay';
  assert.throws(() => validateExecute(unknown), code('INVALID_INPUT'));
  validateExecute(request());
});

test('byte limits reject multibyte fields and large JSON without truncating input', () => {
  const request = base(); request.data.scope = '界'.repeat(22000);
  assert.throws(() => validateExecute(request), code('INPUT_TOO_LARGE'));
  request.data.scope = 'normal'; request.data.nonGoals = Array.from({ length: 20 }, () => 'a'.repeat(60000));
  assert.throws(() => validateExecute(request), code('INPUT_TOO_LARGE'));
  const settle = { ...base(), action: '_settle_attempt', data: { attemptId: 'attempt', stopReason: 'completed', output: 'a'.repeat(32769) } };
  assert.throws(() => validateExecute(settle), code('INPUT_TOO_LARGE'));
});

test('deep/cyclic objects and sparse arrays fail as deterministic invalid input', () => {
  const deep = base(); let nested = 'leaf';
  for (let n = 0; n < 100; n++) nested = { nested };
  deep.data.scope = nested;
  assert.throws(() => validateExecute(deep), code('INVALID_INPUT'));
  const sparse = base(); sparse.data.nonGoals = Array(1);
  assert.throws(() => validateExecute(sparse), code('INVALID_INPUT'));
  const cyclic = base(); cyclic.data.scope = cyclic;
  assert.throws(() => validateExecute(cyclic), code('INVALID_INPUT'));
});

test('precise schema shapes support skills, output metadata and native message identity', () => {
  const task = getContract('add_task').schema.properties;
  assert.equal(task.assignee.type, 'string');
  assert.equal(task.inputs.type, 'string');
  assert.equal(task.outputs.type, 'string');
  assert.deepEqual(task.skills.items.required, ['name', 'version']);
  assert.equal(getContract('report_stage').schema.properties.results.type, 'string');
  validateExecute({ ...base(), action: '_attempt_status', data: { attemptId: 'a', status: 'running', messageId: 'm' } });
  validateExecute({ ...base(), action: '_settle_attempt', data: { attemptId: 'a', stopReason: 'completed', output: 'summary', outputUri: 'file:///output.json', outputMeta: { sha256: 'a'.repeat(64), originalBytes: 100000, truncated: true } } });
});

test('actors and paginated/detail queries reject ambiguous or unbounded inputs', () => {
  validateActor({ kind: 'agent', sessionId: 'leader' });
  assert.throws(() => validateActor({ kind: 'user', sessionId: 'leader', source: 'spoofed' }), code('INVALID_INPUT'));
  for (const limit of [0, 101, 1.1]) assert.throws(() => validateQuery({ view: 'overview', limit }), code('INVALID_INPUT'));
  assert.throws(() => validateQuery({ view: 'history', requirementId: 'r', offset: -1 }), code('INVALID_INPUT'));
  assert.throws(() => validateQuery({ view: 'artifact', requirementId: 'r' }), code('INVALID_INPUT'));
  validateQuery({ view: 'artifact', requirementId: 'r', artifactId: 'a' });
  validateQuery({ view: 'events', requirementId: 'r' });
  validateQuery({ view: 'insight', requirementId: 'r', limit: 10 });
  assert.throws(() => validateQuery({ view: 'events' }), code('INVALID_INPUT'));
});

test('archive actions and workspace-scoped overview filters are explicit', () => {
  validateExecute({ ...base(), action: 'set_archived', data: { archived: true, reason: 'Delivered' } });
  assert.throws(() => validateExecute({ ...base(), action: 'set_archived', data: { archived: true } }), code('INVALID_INPUT'));
  assert.throws(() => validateExecute({ ...base(), action: 'set_archived', data: { archived: 'yes', reason: 'x' } }), code('INVALID_INPUT'));
  validateExecute({ ...base(), action: '_purge_archive', data: { reason: 'Retention elapsed' } });
  validateQuery({ view: 'overview', scope: 'workspace', workspaceRoot: '/tmp/workspace', archive: 'exclude', status: 'delivered' });
  validateQuery({ view: 'overview', scope: 'all' });
  validateQuery({ view: 'workspaces' });
  assert.throws(() => validateQuery({ view: 'overview', scope: 'all', workspaceRoot: '/tmp/workspace' }), code('INVALID_INPUT'));
  assert.throws(() => validateQuery({ view: 'history', requirementId: 'r', workspaceRoot: '/tmp/workspace' }), code('INVALID_INPUT'));
  assert.throws(() => validateQuery({ view: 'flow', requirementId: 'r' }), code('INVALID_INPUT'));
});

test('the default five activities are immutable data, with only design optional', () => {
  assert.deepEqual(DEFAULT_TEMPLATE.stages.map(s => s.stageKey), ['scope', 'design', 'implementation', 'validation', 'delivery']);
  assert.deepEqual(DEFAULT_TEMPLATE.stages.filter(s => s.optional).map(s => s.stageKey), ['design']);
  assert.ok(Object.isFrozen(DEFAULT_TEMPLATE.stages));
  const copy = getTemplates()[0]; copy.stages[0].title = 'changed';
  assert.equal(DEFAULT_TEMPLATE.stages[0].title, 'Scope');
  assert.deepEqual(normalizeTemplate(), DEFAULT_TEMPLATE);
  assert.throws(() => normalizeTemplate('upstream-private-workflow'), code('INVALID_INPUT'));
});

test('custom templates reject duplicates, dangling prerequisites and cycles', () => {
  const template = { ...structuredClone(DEFAULT_TEMPLATE), id: 'custom-template' };
  template.stages[1].stageKey = 'scope';
  assert.throws(() => normalizeTemplate(template), code('INVALID_INPUT'));
  template.stages[1].stageKey = 'design'; template.stages[0].dependsOn = ['missing'];
  assert.throws(() => normalizeTemplate(template), code('INVALID_INPUT'));
  template.stages[0].dependsOn = ['delivery'];
  assert.throws(() => normalizeTemplate(template), code('CYCLE'));
});

test('relation actions and relation query filters are accepted', () => {
  validateExecute({ ...base(), action: 'add_relation', data: { kind: 'implements', fromType: 'story', fromId: 's',
    toType: 'criterion', toId: 'c', reason: 'Covers the requirement criterion' } });
  validateExecute({ ...base(), action: 'register_artifact', data: { stageId: 's', kind: 'design', title: 'Design', uri: 'file:///d.mmd', designFormat: 'mermaid', designSource: 'flowchart LR' } });
  validateExecute({ ...base(), action: 'review_design', data: { artifactId: 'a', decision: 'approved', notes: 'Reviewed' } });
  validateExecute({ ...base(), action: 'remove_relation', data: { relationId: 'relation-1', reason: 'Coverage moved' } });
  validateQuery({ view: 'relations', requirementId: 'req', kind: 'implements', fromType: 'story', toType: 'criterion' });
  validateQuery({ view: 'relations', requirementId: 'req', kind: 'depends_on' });
});

test('run contracts expose the exact isolated data schemas used by validation', () => {
  const identity = { type: 'string', minLength: 1, maxLength: 256 };
  const seat = {
    type: 'object',
    additionalProperties: false,
    required: [],
    properties: {
      agentPreset: { type: 'string', minLength: 0, maxLength: 128 },
      provider: { type: 'string', minLength: 0, maxLength: 128 },
      model: { type: 'string', minLength: 0, maxLength: 128 },
      thinkingLevel: { type: 'string', minLength: 0, maxLength: 64 },
      reasoningEffort: { type: 'string', minLength: 0, maxLength: 64 },
    },
  };
  const expected = {
    dispatch: { properties: { taskId: identity, seat }, required: ['taskId'] },
    cancel: { properties: { attemptId: identity }, required: ['attemptId'] },
    reconcile: { properties: { attemptId: identity }, required: [] },
    wait: { properties: { afterRevision: { type: 'integer', minimum: 0 },
      timeoutMs: { type: 'integer', minimum: 0, maximum: 30000 } }, required: ['afterRevision'] },
  };
  for (const [action, schema] of Object.entries(expected)) assert.deepEqual(getRunContract(action), {
    action, schema: { type: 'object', ...schema, additionalProperties: false },
  });
  const changed = getRunContract('dispatch');
  changed.schema.required.length = 0;
  changed.schema.properties.taskId.minLength = 0;
  changed.schema.properties.injected = { type: 'boolean' };
  assert.deepEqual(getRunContract('dispatch').schema.required, ['taskId']);
  assert.equal(getRunContract('cancel').schema.properties.attemptId.minLength, 1);
  assert.equal(getContract('add_task').schema.properties.assignee.minLength, 1);
  assert.throws(() => getRunContract('__proto__'), error => {
    assert.equal(error.code, 'UNKNOWN_ACTION'); assert.equal(error.message, 'Unknown Keystone run action.');
    assert.deepEqual(error.details, {}); return true;
  });
});

test('run validation retains envelope-before-data refusal order and exact errors', () => {
  const request = (action, data) => ({ action, requirementId: 'req', requestId: 'intent', expectedRevision: 1, data });
  const cases = [
    [null, 'UNKNOWN_ACTION', 'Unknown Keystone run action.', {}],
    [{ action: 'invalid' }, 'UNKNOWN_ACTION', 'Unknown Keystone run action.', {}],
    [{ action: 'dispatch' }, 'INVALID_INPUT', 'Required field is missing.', { path: '$.requirementId' }],
    [{ action: 'dispatch', requirementId: 'req', data: {} }, 'INVALID_INPUT', 'Required field is missing.', { path: '$.requestId' }],
    [{ action: 'dispatch', requirementId: 'req', requestId: 'intent', data: {} }, 'INVALID_INPUT', 'Required field is missing.', { path: '$.expectedRevision' }],
    [{ ...request('dispatch', {}), expectedRevision: 0 }, 'INVALID_INPUT', 'Integer is out of range.', { path: '$.expectedRevision' }],
    [request('dispatch', {}), 'INVALID_INPUT', 'Required field is missing.', { path: '$.data.taskId' }],
    [request('dispatch', { taskId: 'task', injected: true }), 'INVALID_INPUT', 'Unknown field.', { path: '$.data.injected' }],
    [request('dispatch', { taskId: ' ' }), 'INVALID_INPUT', 'Text cannot be empty.', { path: '$.data.taskId' }],
    [request('cancel', {}), 'INVALID_INPUT', 'Required field is missing.', { path: '$.data.attemptId' }],
    [{ action: 'wait', requirementId: 'req', data: {} }, 'INVALID_INPUT', 'Required field is missing.', { path: '$.data.afterRevision' }],
    [request('wait', { afterRevision: 0, timeoutMs: 30001 }), 'INVALID_INPUT', 'Integer is out of range.', { path: '$.data.timeoutMs' }],
    [request('wait', { afterRevision: 0, attemptId: 'a' }), 'INVALID_INPUT', 'Unknown field.', { path: '$.data.attemptId' }],
  ];
  for (const [value, expectedCode, message, details] of cases) assert.throws(() => validateRunRequest(value), error => {
    assert.ok(error instanceof KeystoneError); assert.equal(error.code, expectedCode);
    assert.equal(error.message, message); assert.deepEqual(error.details, details); return true;
  });
  for (const value of [request('dispatch', { taskId: 'task' }), request('cancel', { attemptId: 'attempt' }),
    request('reconcile', {}), request('reconcile', { attemptId: 'attempt' }),
    { action: 'wait', requirementId: 'req', data: { afterRevision: 0, timeoutMs: 30000 } }]) {
    assert.equal(validateRunRequest(value), value);
  }
});

test('diff query accepts optional path and workspaceId and rejects them on other views', () => {
  validateQuery({ view: 'diff', requirementId: 'req', storyId: 's1', workspaceId: 'ws1', path: 'src/app.js' });
  assert.ok(QUERY_PARAMETERS.properties.path);
  assert.ok(QUERY_PARAMETERS.properties.workspaceId);
  assert.throws(() => validateQuery({ view: 'overview', path: 'src/app.js' }), code('INVALID_INPUT'));
  assert.throws(() => validateQuery({ view: 'insight', requirementId: 'req', workspaceId: 'ws1' }), code('INVALID_INPUT'));
  assert.throws(() => validateQuery({ view: 'diff', requirementId: 'req', path: '' }), code('INVALID_INPUT'));
});
