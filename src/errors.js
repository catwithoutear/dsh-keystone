/** A caller-visible, deterministic refusal. Infrastructure exceptions are not successes. */
export class KeystoneError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'KeystoneError';
    this.code = code;
    this.details = details;
  }
}

export function ensure(condition, code, message, details = {}) {
  if (!condition) throw new KeystoneError(code, message, details);
}
