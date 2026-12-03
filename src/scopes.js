import { ensure } from './errors.js';

const MAX_PATTERN_LENGTH = 512;
const MAX_PATTERNS = 64;
const MAX_SEGMENTS = 32;
const FORBIDDEN_CHARS = /[\x00-\x1f\x7f\\?[\]{}]/;

export function normalizeScopePattern(raw, pathLabel = '$.path') {
  ensure(typeof raw === 'string', 'INVALID_INPUT', 'Path pattern must be a string.', { path: pathLabel });
  const trimmed = raw.trim();
  ensure(trimmed.length > 0 && trimmed.length <= MAX_PATTERN_LENGTH, 'INVALID_INPUT',
    'Path pattern must be 1..512 characters.', { path: pathLabel, value: raw });
  ensure(!FORBIDDEN_CHARS.test(trimmed), 'INVALID_INPUT',
    'Path pattern contains unsupported characters or backslashes; use POSIX forward slashes and * / ** wildcards.', { path: pathLabel, value: raw });
  ensure(!trimmed.startsWith('/') && !trimmed.startsWith('~') && !/^[A-Za-z]:/.test(trimmed), 'INVALID_INPUT',
    'Path pattern must be repository-relative, not absolute.', { path: pathLabel, value: raw });

  const dirOnly = trimmed.endsWith('/') && trimmed.length > 1;
  const body = dirOnly ? trimmed.slice(0, -1) : trimmed;
  ensure(!body.endsWith('/'), 'INVALID_INPUT', 'Path pattern cannot contain empty trailing segments.', { path: pathLabel, value: raw });

  const rawSegments = body.split('/');
  ensure(rawSegments.length <= MAX_SEGMENTS, 'INVALID_INPUT', 'Path pattern exceeds maximum segment depth.', { path: pathLabel, value: raw });

  const segments = [];
  for (const seg of rawSegments) {
    ensure(seg.length > 0 && seg !== '.' && seg !== '..', 'INVALID_INPUT',
      'Path pattern cannot contain empty, "." or ".." traversal segments.', { path: pathLabel, value: raw });
    if (seg.includes('**')) {
      ensure(seg === '**', 'INVALID_INPUT', '"**" wildcard must occupy a full path segment.', { path: pathLabel, value: raw });
    }
    const collapsedSeg = seg === '**' ? '**' : seg.replace(/\*+/g, '*');
    if (collapsedSeg === '**' && segments.at(-1) === '**') continue;
    segments.push(collapsedSeg);
  }
  if (dirOnly && segments.at(-1) !== '**') segments.push('**');
  ensure(segments[0] !== '.git', 'INVALID_INPUT', 'Path pattern cannot target .git internals.', { path: pathLabel, value: raw });
  return segments.join('/');
}

export function normalizeScopeList(list, pathLabel = '$.paths') {
  if (list === undefined) return [];
  ensure(Array.isArray(list) && list.length <= MAX_PATTERNS, 'INVALID_INPUT',
    `Path pattern list must be an array of at most ${MAX_PATTERNS} items.`, { path: pathLabel });
  const out = [];
  const seen = new Set();
  for (let i = 0; i < list.length; i++) {
    const normalized = normalizeScopePattern(list[i], `${pathLabel}[${i}]`);
    if (!seen.has(normalized)) {
      seen.add(normalized);
      out.push(normalized);
    }
  }
  return out;
}

function expandMatchVariants(normalizedPattern) {
  const segs = normalizedPattern.split('/');
  const hasWildcard = segs.some(s => s.includes('*'));
  return hasWildcard ? [segs] : [segs, [...segs, '**']];
}

function matchSegment(text, pattern) {
  let ti = 0;
  let pi = 0;
  let starIdx = -1;
  let matchIdx = 0;
  while (ti < text.length) {
    if (pi < pattern.length && pattern[pi] === text[ti]) { ti++; pi++; }
    else if (pi < pattern.length && pattern[pi] === '*') { starIdx = pi++; matchIdx = ti; }
    else if (starIdx !== -1) { pi = starIdx + 1; ti = ++matchIdx; }
    else return false;
  }
  while (pi < pattern.length && pattern[pi] === '*') pi++;
  return pi === pattern.length;
}

function matchVariant(pathSegs, patSegs) {
  const stride = patSegs.length + 1;
  const memo = new Uint8Array((pathSegs.length + 1) * stride);
  function dp(i, j) {
    const idx = i * stride + j;
    if (memo[idx] !== 0) return memo[idx] === 1;
    let ok = false;
    if (j === patSegs.length) ok = i === pathSegs.length;
    else if (patSegs[j] === '**') {
      const isTrailing = j === patSegs.length - 1 && j > 0;
      ok = (!isTrailing && dp(i, j + 1))
        || (isTrailing && i < pathSegs.length && (i + 1 === pathSegs.length || dp(i + 1, j)))
        || (!isTrailing && i < pathSegs.length && dp(i + 1, j));
    } else if (i < pathSegs.length && matchSegment(pathSegs[i], patSegs[j])) {
      ok = dp(i + 1, j + 1);
    }
    memo[idx] = ok ? 1 : 2;
    return ok;
  }
  return dp(0, 0);
}

export function matchesScopePattern(repoRelPath, normalizedPattern) {
  if (typeof repoRelPath !== 'string' || !repoRelPath) return false;
  const clean = repoRelPath.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  if (!clean) return false;
  const pathSegs = clean.split('/');
  if (pathSegs.some(s => !s || s === '.' || s === '..')) return false;
  return expandMatchVariants(normalizedPattern).some(v => matchVariant(pathSegs, v));
}

export function matchesAnyScope(repoRelPath, patterns = []) {
  return patterns.some(pattern => matchesScopePattern(repoRelPath, pattern));
}

function segmentsIntersect(patA, patB) {
  if (patA === '*' || patB === '*') return true;
  if (!patA.includes('*') && !patB.includes('*')) return patA === patB;
  if (!patA.includes('*')) return matchSegment(patA, patB);
  if (!patB.includes('*')) return matchSegment(patB, patA);
  const stride = patB.length + 1;
  const memo = new Uint8Array((patA.length + 1) * stride);
  function dp(i, j) {
    const idx = i * stride + j;
    if (memo[idx] !== 0) return memo[idx] === 1;
    let ok = false;
    const aEnd = i === patA.length;
    const bEnd = j === patB.length;
    if (aEnd && bEnd) ok = true;
    else {
      const ca = aEnd ? null : patA[i];
      const cb = bEnd ? null : patB[j];
      if (ca === '*') ok = dp(i + 1, j) || (!bEnd && dp(i, j + 1));
      else if (cb === '*') ok = dp(i, j + 1) || (!aEnd && dp(i + 1, j));
      else if (!aEnd && !bEnd && ca === cb) ok = dp(i + 1, j + 1);
    }
    memo[idx] = ok ? 1 : 2;
    return ok;
  }
  return dp(0, 0);
}

function variantsIntersect(segsA, segsB) {
  const stride = segsB.length + 1;
  const memo = new Uint8Array((segsA.length + 1) * stride);
  function dp(i, j) {
    const idx = i * stride + j;
    if (memo[idx] !== 0) return memo[idx] === 1;
    let ok = false;
    const aEnd = i === segsA.length;
    const bEnd = j === segsB.length;
    if (aEnd && bEnd) ok = true;
    else {
      const sa = aEnd ? null : segsA[i];
      const sb = bEnd ? null : segsB[j];
      if (sa === '**' && sb === '**') ok = dp(i + 1, j) || dp(i, j + 1) || dp(i + 1, j + 1);
      else if (sa === '**') ok = dp(i + 1, j) || (!bEnd && dp(i, j + 1));
      else if (sb === '**') ok = dp(i, j + 1) || (!aEnd && dp(i + 1, j));
      else if (!aEnd && !bEnd && segmentsIntersect(sa, sb)) ok = dp(i + 1, j + 1);
    }
    memo[idx] = ok ? 1 : 2;
    return ok;
  }
  return dp(0, 0);
}

export function patternsOverlap(patternA, patternB) {
  const varsA = expandMatchVariants(patternA);
  const varsB = expandMatchVariants(patternB);
  for (const va of varsA) {
    for (const vb of varsB) {
      if (variantsIntersect(va, vb)) return true;
    }
  }
  return false;
}

export function scopeSetsOverlap(listA = [], listB = []) {
  for (const a of listA) {
    for (const b of listB) {
      if (patternsOverlap(a, b)) return true;
    }
  }
  return false;
}

export const QA_CHALLENGER_FORBIDDEN_PATHS = Object.freeze(['src/**', 'lib/**', 'app/**', '**/src/**', '**/lib/**', '**/app/**']);

export function effectiveTaskScopes(task, story = null) {
  const ownedPaths = Array.isArray(task?.ownedPaths) && task.ownedPaths.length > 0
    ? task.ownedPaths
    : (Array.isArray(story?.ownedPaths) ? story.ownedPaths : []);
  const roleForbidden = task?.role === 'qa_challenger' ? QA_CHALLENGER_FORBIDDEN_PATHS : [];
  const forbiddenPaths = [...new Set([
    ...(Array.isArray(story?.forbiddenPaths) ? story.forbiddenPaths : []),
    ...(Array.isArray(task?.forbiddenPaths) ? task.forbiddenPaths : []),
    ...roleForbidden,
  ])];
  return { ownedPaths, forbiddenPaths };
}

export function findOverlappingOwnedPaths(tasks = [], storiesById = new Map()) {
  const overlaps = [];
  const writable = tasks.filter(t => t && !t.readOnly && t.status !== 'cancelled');
  for (let i = 0; i < writable.length; i++) {
    for (let j = i + 1; j < writable.length; j++) {
      const a = writable[i];
      const b = writable[j];
      const storyA = a.storyId ? storiesById.get(a.storyId) ?? null : null;
      const storyB = b.storyId ? storiesById.get(b.storyId) ?? null : null;
      const scopeA = effectiveTaskScopes(a, storyA);
      const scopeB = effectiveTaskScopes(b, storyB);
      if (scopeA.ownedPaths.length > 0 && scopeB.ownedPaths.length > 0
        && scopeSetsOverlap(scopeA.ownedPaths, scopeB.ownedPaths)) {
        overlaps.push({
          taskA: a.id,
          taskB: b.id,
          pathsA: scopeA.ownedPaths,
          pathsB: scopeB.ownedPaths,
        });
      }
    }
  }
  return overlaps;
}

export function canCoWriteSameCwd(taskA, taskB, storyA = null, storyB = null) {
  if (taskA?.readOnly || taskB?.readOnly) return true;
  const scopeA = effectiveTaskScopes(taskA, storyA);
  const scopeB = effectiveTaskScopes(taskB, storyB);
  if (scopeA.ownedPaths.length === 0 || scopeB.ownedPaths.length === 0) return false;
  if (scopeSetsOverlap(scopeA.ownedPaths, scopeB.ownedPaths)) return false;
  if (scopeSetsOverlap(scopeA.ownedPaths, scopeB.forbiddenPaths)) return false;
  if (scopeSetsOverlap(scopeB.ownedPaths, scopeA.forbiddenPaths)) return false;
  return true;
}

export function computeScopeViolations(changedFiles = [], { ownedPaths = [], forbiddenPaths = [], readOnly = false } = {}) {
  const violations = [];
  for (const file of changedFiles) {
    if (typeof file !== 'string' || !file) continue;
    if (readOnly) {
      violations.push(file);
      continue;
    }
    const isForbidden = matchesAnyScope(file, forbiddenPaths);
    const isOutOfOwned = ownedPaths.length > 0 && !matchesAnyScope(file, ownedPaths);
    if (isForbidden || isOutOfOwned) violations.push(file);
  }
  return [...new Set(violations)];
}
