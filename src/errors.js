/** Drop values JSON cannot carry losslessly (undefined, functions, symbols) from caller-visible details. */
function lossless(value) {
  if (Array.isArray(value)) return value.map(lossless).filter(item => item !== undefined);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, item] of Object.entries(value)) {
      const next = lossless(item);
      if (next !== undefined) out[key] = next;
    }
    return out;
  }
  if (typeof value === 'function' || typeof value === 'symbol') return undefined;
  return value;
}

/** A caller-visible, deterministic refusal. Infrastructure exceptions are not successes. */
export class KeystoneError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'KeystoneError';
    this.code = code;
    this.details = lossless(details);
  }
}

export function ensure(condition, code, message, details = {}) {
  if (!condition) throw new KeystoneError(code, message, details);
}
