import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ARTIFACT_KINDS, DEFAULT_TEMPLATE } from '../src/templates.js';
import { getContract } from '../src/contracts.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => readFile(path.join(root, file), 'utf8');
const pkg = JSON.parse(await read('package.json'));
assert.equal(pkg.name, 'dsh-keystone');
assert.equal(pkg.type, 'module');
assert.equal(pkg.private, true);
assert.equal(pkg.engines.dsh, '>=0.2.2-alpha.2 <0.2.3-0');
assert.equal(pkg.engines.node, '>=22.13.0');
assert.equal(pkg.peerDependencies['@deepseek-ai/schemastery'], '>=3.18.6-alpha.1 <4');
assert.equal(Object.keys(pkg.dependencies ?? {}).length, 0, 'No new runtime dependency is needed.');
for (const hook of ['preinstall', 'install', 'postinstall', 'prepare', 'prepack']) assert.equal(pkg.scripts?.[hook], undefined);
for (const name of ['.', './client', './icon', './locale/*.json']) assert.ok(pkg.exports[name]);
assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml');
assert.equal(pkg.dsh.client.platform, 'web');
assert.equal(pkg.dsh.client.immediately, true);

const source = (await readdir(path.join(root, 'src'))).filter(name => name.endsWith('.js')).map(name => `src/${name}`);
const files = ['index.js', 'client.js', ...source];
for (const file of files) {
  assert.ok((await stat(path.join(root, file))).isFile(), `${file} exists`);
  execFileSync(process.execPath, ['--check', path.join(root, file)], { stdio: 'pipe' });
  const text = await read(file);
  if (file !== 'client.js') {
    for (const match of text.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
      assert.ok(match[1].startsWith('.') || match[1].startsWith('node:'), `Unexpected runtime import ${match[1]}`);
    }
  }
  assert.ok(file === 'index.js' ? pkg.files.includes(file) : file === 'client.js'
    ? pkg.files.includes(file) : pkg.files.includes('src/**/*.js'), `Distribution includes ${file}`);
}
const client = await read('client.js');
assert.ok(client.includes("id: 'dsh-keystone'") || client.includes('id:"dsh-keystone"') || client.includes('id: "dsh-keystone"'));
assert.ok(!/require\(\s*['"]@deepseek-ai\//.test(client), 'Client cannot import private Harness UI packages.');
assert.ok(!/document\.body\.(append|replace)|createElement\(\s*['"]iframe['"]/.test(client), 'Use allocated Slots, not an extra application.');
assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(/i.test(client), 'UI colors must use Host theme tokens.');

function leaves(value, prefix = '') {
  return Object.entries(value).flatMap(([key, item]) => typeof item === 'string'
    ? [[`${prefix}${key}`, item]] : leaves(item, `${prefix}${key}.`));
}
const locales = await Promise.all(['en', 'zh'].map(async language => JSON.parse(await read(`locale/${language}.json`))));
const messageTable = JSON.parse(client.match(/\/\* KEYSTONE_MESSAGES_START \*\/\s*([\s\S]*?)\s*\/\* KEYSTONE_MESSAGES_END \*\//)[1]);
const basisEnum = getContract('record_verification').schema.properties.basis?.enum;
assert.ok(Array.isArray(basisEnum) && basisEnum.length > 0, 'record_verification declares an evidence basis enum.');
for (const value of basisEnum) assert.ok(messageTable[`enum.${value}`], `Every verification basis has a client label: ${value}`);
for (const [index, locale] of locales.entries()) {
  assert.deepEqual(Object.fromEntries(leaves(locale)), Object.fromEntries(Object.entries(messageTable).map(([key, pair]) => [key, pair[index]])), 'Exported locales match the actual client messages.');
}
for (const locale of locales) {
  assert.ok(locale.meta?.title?.trim() && locale.meta?.description?.trim(), 'Localized display metadata is required.');
}
assert.deepEqual(leaves(locales[0]).map(([key]) => key).sort(), leaves(locales[1]).map(([key]) => key).sort(), 'Bilingual keys stay balanced.');
const icon = await read('icon.svg');
assert.ok(Buffer.byteLength(icon) <= 256 * 1024);
assert.match(icon, /<svg\b[^>]*xmlns=["']http:\/\/www\.w3\.org\/2000\/svg["']/);
assert.ok(!/<script|<foreignObject|\bon\w+\s*=|(?:href|src)\s*=\s*["'](?:https?:|data:|javascript:)/i.test(icon), 'Icon is self-contained artwork.');
assert.match(icon, /<\/svg>\s*$/);
const shippedDocs = pkg.files.filter(name => name.startsWith('docs/'));
assert.deepEqual(shippedDocs, ['docs/requirements.md', 'docs/usage.md', 'docs/verification.md'],
  'The distribution allowlist ships exactly the three public docs; repository-only docs stay out.');

const kinds = Object.values(DEFAULT_ARTIFACT_KINDS);
assert.equal(DEFAULT_TEMPLATE.version, '2');
assert.deepEqual(DEFAULT_TEMPLATE.stages.map(s => s.stageKey), ['scope', 'design', 'implementation', 'validation', 'delivery']);
const contracts = Object.fromEntries(DEFAULT_TEMPLATE.stages.map(s => [s.stageKey, s]));
for (const item of DEFAULT_TEMPLATE.stages) {
  for (const kind of item.requiredArtifacts) assert.ok(kinds.includes(kind), `Default stage ${item.stageKey} uses the documented artifact kind ${kind}.`);
  for (const check of item.checks) assert.ok(check.trim().length > 0, `Default stage ${item.stageKey} checks cannot be empty.`);
}
for (const key of ['scope', 'design', 'validation', 'delivery']) {
  assert.ok(contracts[key].requiredArtifacts.length > 0, `Default stage ${key} must declare required artifact kinds.`);
}
assert.equal(contracts.implementation.requiredArtifacts.length, 0, 'Implementation relies on accepted task artifacts instead of a duplicate stage document.');
for (const key of ['design', 'validation', 'delivery']) {
  assert.ok(contracts[key].checks.length > 0, `Default stage ${key} keeps a contract check.`);
}

const patch = await read('cordis.patch.yml');
assert.match(patch, /id:\s*keystone\s*\n\s*name:\s*dsh-keystone/);
for (const file of ['README.md', 'docs/usage.md', 'locale/en.json', 'locale/zh.json', 'icon.svg', 'cordis.patch.yml']) {
  assert.ok((await stat(path.join(root, file))).isFile());
}
console.log(`Verified ${files.length} JavaScript entry/modules, balanced locales, original SVG safety, and bundle manifest.`);
console.log('Static checks do not establish rendered appearance or native provider execution.');
