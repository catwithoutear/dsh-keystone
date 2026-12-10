import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('DSH 0.2.3-alpha.4: index.js registers /api/keystone/action with requestBody: buffered', async () => {
  const source = await readFile(path.join(root, 'index.js'), 'utf8');
  assert.match(
    source,
    /connection\.fetch\.register\(\{\s*path:\s*'\/api\/keystone\/action',\s*methods:\s*\['POST'\],\s*requestBody:\s*'buffered'/s,
    'POST /api/keystone/action must declare requestBody: "buffered" so DSH 0.2.3+ http-bridge buffers the JSON body.',
  );
});

test('DSH 0.2.3-alpha.4: client.js prefers remote.models.catalog() and falls back to remote.session.modelCatalog()', async () => {
  const built = await readFile(path.join(root, 'client.js'), 'utf8');
  assert.match(
    built,
    /ctx\?\.remote\?\.models\?\.catalog\s*===\s*'function'\s*\?\s*await\s+ctx\.remote\.models\.catalog\(\)/,
    'client.js must call ctx.remote.models.catalog() when available (DSH 0.2.3-alpha.3+).',
  );
  assert.match(
    built,
    /ctx\?\.remote\?\.session\?\.modelCatalog\s*===\s*'function'\s*\?\s*await\s+ctx\.remote\.session\.modelCatalog\(\{\},\s*ac\.signal\)/,
    'client.js must retain fallback to ctx.remote.session.modelCatalog({}, ac.signal) for DSH 0.2.2.',
  );
});

test('DSH 0.2.3-alpha.4: package.json engines.dsh and schemastery peer cover 0.2.3-alpha.4', async () => {
  const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.engines.dsh, '>=0.2.2-alpha.2 <0.2.4-0');
  assert.equal(pkg.peerDependencies['@deepseek-ai/schemastery'], '>=3.18.6-alpha.1 <4 || ^3.20.0-alpha.3');
});
