import test from 'node:test';
import assert from 'node:assert/strict';
import { PUBLIC_ACTIONS, USER_ACTIONS, INTERNAL_ACTIONS } from '../src/contracts.js';
import { eventType, EVENT_SCHEMA_VERSION, LEGACY_EVENT_SCHEMA_VERSION } from '../src/events.js';

test('every contract action and run intent maps to a namespaced domain event type', () => {
  const applyOnly = new Set(['_bind_workspace', '_queue_integration', '_record_integration']);
  for (const action of [...PUBLIC_ACTIONS, ...USER_ACTIONS, ...INTERNAL_ACTIONS, 'cancel', 'reconcile'].filter(action => !applyOnly.has(action))) {
    const type = eventType(action, {});
    assert.match(type, /^[a-z]+(?:\.[a-z_]+)+$/, `${action} maps to ${type}`);
    assert.ok(!type.startsWith(`action.${action}`), `${action} must not fall back to a command name`);
  }
  assert.equal(eventType('set_paused', { paused: true }), 'requirement.paused');
  assert.equal(eventType('set_paused', { paused: false }), 'requirement.resumed');
  assert.equal(eventType('set_archived', { archived: true }), 'requirement.archived');
  assert.equal(eventType('set_archived', { archived: false }), 'requirement.unarchived');
  assert.equal(eventType('_purge_archive'), 'archive.purged');
  assert.equal(eventType('cancel'), 'attempt.cancellation_requested');
  assert.equal(eventType('reconcile'), 'attempt.reconciliation_requested');
  assert.equal(EVENT_SCHEMA_VERSION, 1);
  assert.equal(LEGACY_EVENT_SCHEMA_VERSION, 0);
});
