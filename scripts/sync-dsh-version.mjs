#!/usr/bin/env node
/**
 * Check npm for newer @deepseek-ai/dsh releases and optionally bump
 * dsh-keystone's declared compatibility range (`--apply`). The exact versions
 * in the verification list are independent of that range.
 *
 * Exit codes:
 *   0  current range already covers the target DSH version (or `--apply` updated files)
 *   1  a newer DSH release is outside `engines.dsh` (check mode)
 *   2  invalid metadata
 *   3  registry lookup failed
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const apply = process.argv.includes('--apply');
const recordVerified = process.argv.includes('--record-verified');
const includeAlpha = process.argv.includes('--include-alpha');
const registry = process.env.DSH_NPM_REGISTRY || 'https://registry.npmjs.org';

const idx = flag => {
  const i = process.argv.indexOf(flag);
  return i === -1 ? '' : (process.argv[i + 1] ?? '');
};
const jsonOut = idx('--json-out');
const targetArg = idx('--target');
if (recordVerified && (!targetArg || apply)) {
  console.error('--record-verified requires --target and cannot be combined with --apply');
  process.exit(2);
}

const VERSION_RE = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;

function parseVersion(text) {
  const m = VERSION_RE.exec(String(text ?? '').trim().replace(/^v/, ''));
  if (!m) return null;
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    prerelease: m[4] ? m[4].split('.') : [],
  };
}

function compareVersions(left, right) {
  const a = typeof left === 'string' ? parseVersion(left) : left;
  const b = typeof right === 'string' ? parseVersion(right) : right;
  if (!a || !b) throw new Error(`Invalid version comparison: ${left} vs ${right}`);
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  if (a.patch !== b.patch) return a.patch - b.patch;
  if (!a.prerelease.length && !b.prerelease.length) return 0;
  if (!a.prerelease.length) return 1;
  if (!b.prerelease.length) return -1;
  const len = Math.max(a.prerelease.length, b.prerelease.length);
  for (let i = 0; i < len; i++) {
    const x = a.prerelease[i];
    const y = b.prerelease[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    const xn = /^\d+$/.test(x);
    const yn = /^\d+$/.test(y);
    if (xn && yn) {
      if (Number(x) !== Number(y)) return Number(x) - Number(y);
    } else if (x !== y) {
      return xn ? -1 : yn ? 1 : (x < y ? -1 : 1);
    }
  }
  return 0;
}

function satisfies(version, enginesDsh) {
  const parts = String(enginesDsh ?? '').split('||').map(s => s.trim()).filter(Boolean);
  return parts.some(part => {
    const m = /^>=\s*(\S+)\s+<\s*(\S+)$/.exec(part);
    if (!m) throw new Error(`Unsupported engines.dsh clause: ${part}`);
    return compareVersions(version, m[1]) >= 0 && compareVersions(version, m[2]) < 0;
  });
}

function isAlphaOrBeta(version) {
  return /-(?:alpha|beta)(?:[.-]|$)/i.test(version);
}

function nextPatchCeiling(version) {
  const v = parseVersion(version);
  return `${v.major}.${v.minor}.${v.patch + 1}-0`;
}

const verifiedPath = path.join(root, 'scripts/dsh-verified-versions.json');
const verifiedVersions = JSON.parse(await readFile(verifiedPath, 'utf8'));
const pkgPath = path.join(root, 'package.json');
const lockPath = path.join(root, 'package-lock.json');
const checkPath = path.join(root, 'scripts/check.mjs');
const readmePath = path.join(root, 'README.md');
const compatTestPath = path.join(root, 'test/dsh-023-compat.test.js');
const compat030TestPath = path.join(root, 'test/dsh-030-compat.test.js');

const pkg = JSON.parse(await readFile(pkgPath, 'utf8'));
const oldRange = pkg.engines?.dsh;
if (!oldRange) {
  console.error('Missing engines.dsh in package.json');
  process.exit(2);
}

let targetVersion = targetArg;
let schemasteryDep = '';
if (!targetVersion) {
  const res = await fetch(`${registry.replace(/\/+$/, '')}/@deepseek-ai%2fdsh`, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) {
    console.error(`Registry HTTP ${res.status}`);
    process.exit(3);
  }
  const doc = await res.json();
  const candidates = Object.keys(doc.versions ?? {})
    .filter(v => parseVersion(v) && (includeAlpha || !isAlphaOrBeta(v)))
    .sort(compareVersions);
  targetVersion = candidates.at(-1) ?? '';
  schemasteryDep = doc.versions?.[targetVersion]?.dependencies?.['@deepseek-ai/schemastery'] ?? '';
}

if (!targetVersion) {
  console.error('No candidate DSH version found');
  process.exit(3);
}

const covered = satisfies(targetVersion, oldRange);
const verified = verifiedVersions.includes(targetVersion);

// Only the workflow's successful verification step calls this mode.
if (recordVerified) {
  if (!covered) {
    console.error(`Cannot record ${targetVersion}: outside engines.dsh`);
    process.exit(2);
  }
  if (!verified) {
    const versions = [...verifiedVersions, targetVersion].sort(compareVersions);
    await writeFile(verifiedPath, `${JSON.stringify(versions, null, 2)}\n`);
  }
  process.exit(0);
}
const minMatch = /^>=\s*(\S+)\s+<\s*(\S+)$/.exec(oldRange.trim());
const newRange = covered || !minMatch
  ? oldRange
  : `>=${minMatch[1]} <${nextPatchCeiling(targetVersion)}`;

const report = {
  checkedAt: new Date().toISOString(),
  currentVersion: pkg.version,
  targetDshVersion: targetVersion,
  schemasteryHostRange: schemasteryDep,
  previousEnginesDsh: oldRange,
  nextEnginesDsh: newRange,
  covered,
  verified,
  needsVerification: !covered || !verified,
  updated: false,
};

if (!covered && apply) {
  pkg.engines.dsh = newRange;
  await writeFile(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);
  try {
    const lock = JSON.parse(await readFile(lockPath, 'utf8'));
    if (lock.packages?.['']?.engines) {
      lock.packages[''].engines.dsh = newRange;
      await writeFile(lockPath, `${JSON.stringify(lock, null, 2)}\n`);
    }
  } catch { /* optional lockfile sync */ }
  for (const file of [checkPath, readmePath, compatTestPath, compat030TestPath]) {
    try {
      const content = await readFile(file, 'utf8');
      if (content.includes(oldRange)) {
        await writeFile(file, content.replaceAll(oldRange, newRange));
      }
    } catch { /* ignore absent test files */ }
  }
  report.updated = true;
}

if (jsonOut) await writeFile(jsonOut, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
process.exit(covered || report.updated ? 0 : 1);
