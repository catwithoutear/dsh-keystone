import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import path from 'node:path';

export const DEFAULT_APPEARANCE = Object.freeze({ defaultView: 'board', density: 'comfortable' });
export const DEFAULT_ARCHIVE = Object.freeze({ cleanup: false, retentionDays: 30 });
export const DEFAULT_SEATS = Object.freeze({
  worker: Object.freeze({ agentPreset: '', provider: '', model: '', thinkingLevel: '' }),
  reviewer: Object.freeze({ agentPreset: '', provider: '', model: '', thinkingLevel: '' }),
});

export function seatPolicy(config) {
  const raw = configValue(config?.seats, DEFAULT_SEATS);
  const norm = role => {
    const v = raw?.[role] ?? {};
    const out = {};
    if (typeof v.agentPreset === 'string' && v.agentPreset.trim()) out.agentPreset = v.agentPreset.trim();
    if (typeof v.provider === 'string' && v.provider.trim()) out.provider = v.provider.trim();
    if (typeof v.model === 'string' && v.model.trim()) out.model = v.model.trim();
    const effort = typeof v.reasoningEffort === 'string' && v.reasoningEffort.trim()
      ? v.reasoningEffort.trim()
      : typeof v.thinkingLevel === 'string' ? v.thinkingLevel.trim() : '';
    if (effort && effort.length <= 64 && !/\s/.test(effort)) {
      out.thinkingLevel = effort;
    }
    return out;
  };
  return { worker: norm('worker'), reviewer: norm('reviewer') };
}

export function defaultStorageRoot(env = process.env, userHome = homedir()) {
  return path.resolve(env.DSH_HOME?.trim() || path.join(userHome, '.dsh'), 'keystone');
}

export function configValue(value, fallback) {
  return value?.get instanceof Function ? value.get() : value ?? fallback;
}

/** Read the live archive policy; retentionDays 0 means archived projects never expire. */
export function archivePolicy(config) {
  const value = configValue(config?.archive, DEFAULT_ARCHIVE);
  const retentionDays = Number.isSafeInteger(value?.retentionDays) ? value.retentionDays : DEFAULT_ARCHIVE.retentionDays;
  return { cleanup: value?.cleanup === true, retentionDays: Math.max(0, retentionDays) };
}

/** Resolve the public schema peer from the running Host, including linked bundles. */
function hostSchema() {
  for (const anchor of [process.argv[1], import.meta.url]) {
    if (!anchor) continue;
    try {
      const value = createRequire(anchor.startsWith('file:') ? anchor : path.resolve(anchor))('@deepseek-ai/schemastery');
      return value.default ?? value;
    } catch (cause) {
      if (cause.code !== 'MODULE_NOT_FOUND') throw cause;
    }
  }
  throw new Error('Keystone requires the DSH Host public @deepseek-ai/schemastery peer.');
}

export function createKeystoneConfig() {
  const Schema = hostSchema();
  const storageRoot = defaultStorageRoot();
  return Schema.object({
    storageRoot: Schema.const(storageRoot).default(storageRoot)
      .description('Keystone data directory in DSH HOME; the current storage strategy is home.').volatile(),
    appearance: Schema.object({
      defaultView: Schema.union([Schema.const('board'), Schema.const('list')]).default(DEFAULT_APPEARANCE.defaultView),
      density: Schema.union([Schema.const('comfortable'), Schema.const('compact')]).default(DEFAULT_APPEARANCE.density),
    }).default({ ...DEFAULT_APPEARANCE }).volatile(),
    archive: Schema.object({
      cleanup: Schema.boolean().default(DEFAULT_ARCHIVE.cleanup),
      retentionDays: Schema.number().min(0).max(3650).step(1).default(DEFAULT_ARCHIVE.retentionDays),
    }).default({ ...DEFAULT_ARCHIVE }).volatile(),
    seats: Schema.object({
      worker: Schema.object({
        agentPreset: Schema.string().default(''),
        provider: Schema.string().default(''),
        model: Schema.string().default(''),
        thinkingLevel: Schema.string().default(''),
      }).default({ ...DEFAULT_SEATS.worker }),
      reviewer: Schema.object({
        agentPreset: Schema.string().default(''),
        provider: Schema.string().default(''),
        model: Schema.string().default(''),
        thinkingLevel: Schema.string().default(''),
      }).default({ ...DEFAULT_SEATS.reviewer }),
    }).default({ worker: { ...DEFAULT_SEATS.worker }, reviewer: { ...DEFAULT_SEATS.reviewer } }).volatile(),
  }).default({});
}
