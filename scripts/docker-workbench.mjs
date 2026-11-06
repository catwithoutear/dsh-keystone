import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, openSync, readFileSync, existsSync, readdirSync, statSync, writeFileSync, cpSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const IMAGE = 'sha256:16bbe7fe036cff0b5b111722037e85dbbf12e794b0ea06ecd7405be0d3799d81';
const OWNER = 'docker-scout';
const TASK = 'task-15';
const SESSION = 'keystone-task15';
const HOME_DIR = '/tmp/keystone-home';
const WORKSPACE = '/tmp/keystone-workspace';
const PRIVATE_LOG = '/tmp/keystone-startup.private.log';
const envArgs = [
  '-i', 'PATH=/usr/local/bin:/usr/bin:/bin', `HOME=${HOME_DIR}`,
  `DSH_HOME=${HOME_DIR}/.dsh`, 'DSH_TELEMETRY_DISABLED=1',
  'PLAYWRIGHT_BROWSERS_PATH=/ms-playwright', `AGENT_BROWSER_SESSION=${SESSION}`,
  'AGENT_BROWSER_EXECUTABLE_PATH=/ms-playwright/chromium-1223/chrome-linux64/chrome',
  'AGENT_BROWSER_ARGS=--no-sandbox,--disable-dev-shm-usage',
  'AGENT_BROWSER_CONTENT_BOUNDARIES=1', 'AGENT_BROWSER_IDLE_TIMEOUT_MS=1800000',
];
const [mode, ...args] = process.argv.slice(2);
// Role/UI reviews may run long; default stays 45 minutes, callers can extend via env.
const ttlMs = Number(process.env.KEYSTONE_WORKBENCH_TTL_MS) > 0 ? Number(process.env.KEYSTONE_WORKBENCH_TTL_MS) : 2700000;
const scrub = text => String(text).replace(/(https?:\/\/[^\s"'?<>]+)\?[^\s"'<>]+/gi, '$1?[redacted-query]').replace(/([?&](?:token|access_token|auth)=)[^\s"'&<>]+/gi, '$1[redacted]').replace(/dsh web: http[^\r\n]+/g, 'dsh web: [private launch URL]');
function run(command, commandArgs, options = {}) {
  const result = spawnSync(command, commandArgs, { encoding: 'utf8', maxBuffer: 2 * 1024 * 1024, ...options });
  if (result.error) throw result.error;
  return result;
}
function show(result) {
  if (result.stdout) process.stdout.write(scrub(result.stdout));
  if (result.stderr) process.stderr.write(scrub(result.stderr));
  process.exitCode = result.status ?? 1;
}
function assertOwned(name) {
  const result = run('docker', ['inspect', name, '--format', '{{json .Config.Labels}}']);
  if (result.status !== 0) throw new Error(`Container unavailable: ${name}`);
  const labels = JSON.parse(result.stdout);
  if (labels['dsh.keystone.owner'] !== OWNER || labels['dsh.keystone.task'] !== TASK) throw new Error('Container ownership mismatch');
}
function execInside(name, insideMode, extra = []) {
  assertOwned(name);
  return run('docker', ['exec', name, '/usr/bin/env', ...envArgs, '/usr/local/bin/node', '/control/docker-workbench.mjs', insideMode, ...extra], { timeout: 90000 });
}

if (mode === 'start') {
  const [name, outputArg, tarArg, seedArg] = args;
  if (!name || !outputArg || !tarArg) throw new Error('start needs container name, output directory and tarball (optional seed directory)');
  const output = path.resolve(outputArg);
  const tarball = path.resolve(tarArg);
  const seed = seedArg ? path.resolve(seedArg) : null;
  const script = fileURLToPath(import.meta.url);
  if (!output.includes('/.cache/docker-workbench/')) throw new Error('Output must be an owned docker-workbench subdirectory');
  if (!statSync(tarball).isFile()) throw new Error('Tarball unavailable');
  if (seed && !(existsSync(seed) && statSync(seed).isDirectory())) throw new Error('Seed directory unavailable');
  mkdirSync(output, { recursive: true });
  const dockerArgs = ['run', '--rm', '--init', '--name', name,
    '--label', `dsh.keystone.owner=${OWNER}`, '--label', `dsh.keystone.task=${TASK}`,
    '--pull=never', '--network=none', '--read-only', '--user', '1000:1000',
    '--cap-drop=ALL', '--security-opt=no-new-privileges', '--pids-limit=512', '--memory=4g', '--cpus=4',
    '--tmpfs', '/tmp:rw,nosuid,exec,size=1024m', '--workdir', '/tmp',
    '--mount', `type=bind,src=${tarball},dst=/bundle/keystone.tgz,readonly`,
    '--mount', 'type=bind,src=/home/scutech-yyh/.nvm/versions/node/v22.22.3/lib/node_modules/agent-browser/bin/agent-browser-linux-x64,dst=/usr/local/bin/agent-browser,readonly',
    '--mount', `type=bind,src=${script},dst=/control/docker-workbench.mjs,readonly`,
    '--mount', `type=bind,src=${output},dst=/out`,
    ...(seed ? ['--mount', `type=bind,src=${seed},dst=/seed,readonly`] : []),
    '--entrypoint', '/usr/bin/env', IMAGE, ...envArgs, ...(seed ? ['KEYSTONE_SEED_MOUNTED=1'] : []), ...(Number(process.env.KEYSTONE_WORKBENCH_TTL_MS) > 0 ? [`KEYSTONE_WORKBENCH_TTL_MS=${Number(process.env.KEYSTONE_WORKBENCH_TTL_MS)}`] : []), '/usr/local/bin/node', '/control/docker-workbench.mjs', 'inside-serve'];
  console.log(JSON.stringify({ event: 'container.start', name, image: IMAGE, owner: OWNER, task: TASK, output, seed, ttlSeconds: Math.round(ttlMs / 1000) }));
  const child = spawn('docker', dockerArgs, { stdio: 'inherit' });
  child.on('exit', code => { process.exitCode = code ?? 1; });
} else if (mode === 'auth' || mode === 'log' || mode === 'sdk') {
  show(execInside(args[0], `inside-${mode}`));
} else if (mode === 'browser') {
  show(execInside(args[0], 'inside-browser', args.slice(1)));
} else if (mode === 'stop') {
  assertOwned(args[0]);
  const close = execInside(args[0], 'inside-browser', ['close']);
  console.log(JSON.stringify({ event: 'browser.close', exit: close.status }));
  show(run('docker', ['stop', '--timeout', '12', args[0]], { timeout: 20000 }));
} else if (mode === 'inside-serve') {
  process.umask(0o077);
  mkdirSync(HOME_DIR, { recursive: true });
  mkdirSync(WORKSPACE, { recursive: true });
  const installLog = openSync('/tmp/keystone-install.private.log', 'w', 0o600);
  const install = run('timeout', ['--signal=TERM', '--kill-after=5s', '90s', 'dsh', 'plugin', '--profile', 'web', 'add', '--offline', '--ignore-scripts', '/bundle/keystone.tgz'], { cwd: WORKSPACE, stdio: ['ignore', installLog, installLog] });
  console.log(JSON.stringify({ event: 'plugin.install', exit: install.status }));
  if (install.status !== 0) {
    console.error(scrub(readFileSync('/tmp/keystone-install.private.log', 'utf8')));
    process.exit(install.status ?? 1);
  }
  if (process.env.KEYSTONE_SEED_MOUNTED === '1' || existsSync('/seed')) {
    if (!existsSync('/seed')) throw new Error('Seed mount unavailable');
    mkdirSync(`${HOME_DIR}/.dsh/keystone`, { recursive: true });
    cpSync('/seed', `${HOME_DIR}/.dsh/keystone`, { recursive: true });
    console.log(JSON.stringify({ event: 'seed.copy', source: '/seed', target: `${HOME_DIR}/.dsh/keystone` }));
  }
  const log = openSync(PRIVATE_LOG, 'w', 0o600);
  const app = spawn('dsh', ['web', '--no-open', '--host', '127.0.0.1', '--port', '3080'], { cwd: WORKSPACE, stdio: ['ignore', log, log] });
  let ready = false;
  let terminating = false;
  const stop = () => {
    if (terminating) return;
    terminating = true;
    run('agent-browser', ['close'], { timeout: 12000 });
    app.kill('SIGTERM');
    setTimeout(() => app.kill('SIGKILL'), 8000).unref();
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
  const ttl = setTimeout(stop, ttlMs);
  const poll = setInterval(() => {
    const text = existsSync(PRIVATE_LOG) ? readFileSync(PRIVATE_LOG, 'utf8') : '';
    if (!ready && /dsh web: http/.test(text)) {
      ready = true;
      console.log(JSON.stringify({ event: 'web.ready', url: 'http://127.0.0.1:3080', workspace: WORKSPACE }));
    }
  }, 500);
  app.on('exit', (code, signal) => {
    clearInterval(poll);
    clearTimeout(ttl);
    console.log(JSON.stringify({ event: 'web.exit', code, signal }));
    if (!ready || code) console.error(scrub(readFileSync(PRIVATE_LOG, 'utf8')).slice(-20000));
    process.exitCode = code ?? (terminating ? 0 : 1);
  });
} else if (mode === 'inside-auth') {
  const log = readFileSync(PRIVATE_LOG, 'utf8');
  const url = log.match(/dsh web: (http[^\s]+)/)?.[1];
  if (!url) throw new Error('Private launch URL not ready');
  const unauthenticated = await fetch('http://127.0.0.1:3080', { redirect: 'manual' });
  console.log(JSON.stringify({ event: 'http.unauthenticated', status: unauthenticated.status }));
  // Chromium reports offline with no non-loopback NIC in --network=none.
  // Deliver its standard online event so the real Connection can use loopback;
  // this replaces no HTML, BOOT, API result or application state.
  const opened = run('agent-browser', ['--json', 'batch', '--bail', `open ${url}`, 'wait --text Keystone', 'eval \'window.dispatchEvent(new Event("online"))\''], { timeout: 60000 });
  console.log(JSON.stringify({ event: 'browser.authenticated-open', loopbackOnlineEvent: true, exit: opened.status }));
  if (opened.status !== 0) {
    console.error(scrub(opened.stderr || opened.stdout));
    process.exitCode = opened.status ?? 1;
  }
} else if (mode === 'inside-browser') {
  if (['auth', 'state', 'cookies'].includes(args[0])) throw new Error('Credential export commands are not part of this test driver');
  show(run('agent-browser', args, { timeout: 70000 }));
} else if (mode === 'inside-log') {
  console.log(scrub(readFileSync(PRIVATE_LOG, 'utf8')).slice(-25000));
} else if (mode === 'inside-sdk') {
  const packages = '/usr/local/lib/node_modules/@deepseek-ai/dsh/node_modules/@deepseek-ai';
  console.log(JSON.stringify(readdirSync(packages).filter(name => /config|setting|api-remotes/.test(name))));
} else {
  throw new Error('Unknown docker-workbench mode');
}
