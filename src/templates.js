import { ensure } from './errors.js';

export const DEFAULT_ARTIFACT_KINDS = Object.freeze({
  scopeBrief: 'scope-brief',
  design: 'design',
  testReport: 'test-report',
  deliveryRecord: 'delivery-record',
  releaseRecord: 'release-record',
});

const stage = (stageKey, scope, title, {
  dependsOn = [], optional = false, requiresStoriesCompleted = false, requiredArtifacts = [], checks = [],
} = {}) => ({ stageKey, scope, title, optional, requiresStoriesCompleted, dependsOn, requiredArtifacts, checks });

// Methods are advice, not an undeclared dependency on an installed skill package.
const definition = {
  id: 'keystone-default', version: '2', title: 'Keystone',
  stages: [
    stage('scope', 'requirement', 'Scope', {
      requiredArtifacts: [DEFAULT_ARTIFACT_KINDS.scopeBrief],
    }),
    stage('design', 'requirement', 'Design', {
      dependsOn: ['scope'], optional: true,
      requiredArtifacts: [DEFAULT_ARTIFACT_KINDS.design],
      checks: ['Design names interfaces, ownership and dependencies for every planned Story'],
    }),
    stage('implementation', 'story', 'Implementation', {
      dependsOn: ['design'],
      // Implementation is proven by accepted task artifacts; a separate stage document would duplicate them.
    }),
    stage('validation', 'story', 'Validation', {
      dependsOn: ['implementation'],
      requiredArtifacts: [DEFAULT_ARTIFACT_KINDS.testReport],
      checks: ['Validation report states executed checks, observed results and uncovered areas'],
    }),
    stage('delivery', 'requirement', 'Delivery', {
      dependsOn: ['validation'], requiresStoriesCompleted: true,
      requiredArtifacts: [DEFAULT_ARTIFACT_KINDS.deliveryRecord],
      checks: ['Delivery record states included results, exclusions and known limitations'],
    }),
  ],
};

function freeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

export const DEFAULT_TEMPLATE = freeze(definition);
export function getTemplates() { return [structuredClone(DEFAULT_TEMPLATE)]; }

/** Input shape is checked by contracts; this checks referential/graph semantics. */
export function normalizeTemplate(input) {
  if (input === undefined || input === DEFAULT_TEMPLATE.id) return structuredClone(DEFAULT_TEMPLATE);
  ensure(input && typeof input === 'object' && !Array.isArray(input), 'INVALID_INPUT', 'Unknown workflow template.');
  // The builtin id always resolves to the builtin contract; this keeps view=templates output safe to pass back.
  if (input.id === DEFAULT_TEMPLATE.id) return structuredClone(DEFAULT_TEMPLATE);
  const template = structuredClone(input);
  const byKey = new Map(template.stages.map(s => [s.stageKey, s]));
  ensure(byKey.size === template.stages.length, 'INVALID_INPUT', 'Template stageKey values must be unique.');
  ensure(template.stages.some(s => s.scope === 'requirement'), 'INVALID_INPUT', 'A template needs a requirement activity.');
  ensure(template.stages.some(s => s.scope === 'story'), 'INVALID_INPUT', 'A template needs a Story activity.');
  const visited = new Set();
  const visiting = new Set();
  function visit(key, path) {
    ensure(!visiting.has(key), 'CYCLE', 'Workflow stage dependencies contain a cycle.', { path: [...path, key] });
    if (visited.has(key)) return;
    const current = byKey.get(key);
    ensure(current, 'INVALID_INPUT', 'Template dependency does not exist.', { stageKey: key });
    visiting.add(key);
    for (const dependency of current.dependsOn ?? []) visit(dependency, [...path, key]);
    visiting.delete(key);
    visited.add(key);
  }
  for (const s of template.stages) {
    s.optional ??= false;
    s.requiresStoriesCompleted ??= false;
    ensure(!s.requiresStoriesCompleted || s.scope === 'requirement', 'INVALID_INPUT', 'Only a shared requirement activity may wait for completed Stories.');
    s.dependsOn ??= [];
    s.requiredArtifacts ??= [];
    s.checks ??= [];
    ensure(s.scope !== 'requirement' || s.requiredArtifacts.length > 0 || s.checks.length > 0,
      'INVALID_INPUT', 'A shared requirement activity must declare at least one required artifact or check.', { stageKey: s.stageKey });
    visit(s.stageKey, []);
  }
  return template;
}
