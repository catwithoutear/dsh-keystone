import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import path from 'node:path';

export const DEFAULT_APPEARANCE = Object.freeze({ defaultView: 'board', density: 'comfortable' });

export function defaultStorageRoot(env = process.env, userHome = homedir()) {
  return path.resolve(env.DSH_HOME?.trim() || path.join(userHome, '.dsh'), 'keystone');
}

export function configValue(value, fallback) {
  return value?.get instanceof Function ? value.get() : value ?? fallback;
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
  }).default({});
}
