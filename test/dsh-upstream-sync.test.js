import assert from 'node:assert/strict';
import { execFile, execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, copyFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'keystone-sync-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const script = 'scripts/sync-dsh-version.mjs';
  const ledger = 'scripts/dsh-verified-versions.json';
  mkdirSync(join(dir, 'scripts'));
  copyFileSync(new URL('../' + script, import.meta.url), join(dir, script));
  const range = '>=0.2.2-alpha.2 <0.3.1-0';
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ version: '0.10.7', engines: { dsh: range } }));
  writeFileSync(join(dir, ledger), JSON.stringify(['0.3.0-rc.1']));
  const args = (version, ...options) => [join(dir, script), '--target', version, ...options];
  return {
    range,
    script: join(dir, script),
    readLedger: () => JSON.parse(readFileSync(join(dir, ledger), 'utf8')),
    readRange: () => JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).engines.dsh,
    run: (version, ...options) => spawnSync(process.execPath, args(version, ...options), { encoding: 'utf8' }),
    report: (version, ...options) => JSON.parse(execFileSync(process.execPath, args(version, ...options), { encoding: 'utf8' })),
  };
}

test('sync provisions pnpm before live verification without classifying setup failures as incompatibility', () => {
  const workflow = readFileSync(new URL('../.github/workflows/dsh-upstream-sync.yml', import.meta.url), 'utf8');
  const steps = workflow.split(/^      - name: /m);
  const probe = steps.findIndex(step => step.includes('id: probe'));
  const setup = steps.findIndex(step => /npm install .*pnpm@11\.28\.5\s*$/m.test(step));
  const verify = steps.findIndex(step => step.includes('id: verify_live'));
  assert.ok(probe > 0 && probe < setup && setup < verify, 'provision pnpm between probe and verify_live');
  assert.match(steps[setup], /if: steps\.probe\.outputs\.needs_verification == 'true'/);
  assert.match(steps[setup], /node_modules\/\.bin.*>> "\$GITHUB_PATH"/);
  assert.ok(steps[verify].includes('dsh plugin --profile web add'));
  assert.ok(workflow.includes("if: failure() && steps.verify_live.outcome == 'failure'"));
});

test('an in-range version is skipped only after exact verification is recorded', t => {
  const f = fixture(t);
  const known = f.report('0.3.0-rc.1');
  assert.equal(known.covered, true);
  assert.equal(known.verified, true);
  assert.equal(known.needsVerification, false);

  const target = '0.3.0-rc.2';
  const unseen = f.report(target);
  assert.equal(unseen.covered, true);
  assert.equal(unseen.verified, false);
  assert.equal(unseen.needsVerification, true);
  assert.equal(f.report(target, '--apply').updated, false);
  assert.equal(f.readRange(), f.range);
  assert.deepEqual(f.readLedger(), ['0.3.0-rc.1']);

  assert.equal(f.run(target, '--record-verified').status, 0);
  assert.equal(f.run(target, '--record-verified').status, 0);
  assert.deepEqual(f.readLedger(), ['0.3.0-rc.1', target]);
  assert.equal(f.report(target).needsVerification, false);
  assert.equal(f.readRange(), f.range);
});

test('an out-of-range version still needs range update and explicit verification', t => {
  const f = fixture(t);
  const target = '0.3.1-rc.1';
  const probe = f.run(target);
  assert.equal(probe.status, 1);
  assert.equal(JSON.parse(probe.stdout).needsVerification, true);
  assert.equal(f.run(target, '--record-verified').status, 2);

  const applied = f.report(target, '--apply');
  assert.equal(applied.updated, true);
  assert.equal(f.readRange(), '>=0.2.2-alpha.2 <0.3.2-0');
  assert.equal(f.report(target).needsVerification, true);
  assert.deepEqual(f.readLedger(), ['0.3.0-rc.1']);
});

test('registry discovery schedules verification for the latest untested in-range release', async t => {
  const f = fixture(t);
  const server = createServer((_req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ versions: { '0.3.0-rc.1': {}, '0.3.0-rc.2': {} } }));
  });
  t.after(() => server.close());
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const { stdout } = await promisify(execFile)(process.execPath, [f.script], {
    env: { ...process.env, DSH_NPM_REGISTRY: 'http://127.0.0.1:' + server.address().port },
  });
  const report = JSON.parse(stdout);
  assert.equal(report.targetDshVersion, '0.3.0-rc.2');
  assert.equal(report.covered, true);
  assert.equal(report.needsVerification, true);
});
