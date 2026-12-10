import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));
const npm = process.env.npm_execpath;
const rootFiles = new Set([
  'package.json', 'README.md', 'LICENSE', 'SKILL.md', 'ROADMAP.md', 'CHANGELOG.md',
  'CONTRIBUTING.md', 'SECURITY.md', 'demo.html', 'docs/demo.png',
  'scripts/ajeito-canvas.js', 'scripts/server/codex-result.json',
]);

async function freePort() {
  const socket = net.createServer();
  socket.listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const { port } = socket.address();
  await new Promise((resolve) => socket.close(resolve));
  return port;
}

test('pacote instalado em projeto limpo inclui a licença, instala a skill e serve a demo', { timeout: 90_000 }, async () => {
  assert.ok(npm, 'Execute com npm run test:package');
  const tempRoot = path.resolve(os.tmpdir());
  const temp = await fs.mkdtemp(path.join(tempRoot, 'ajeito-package-'));
  const project = path.join(temp, 'app');
  const upstream = path.join(temp, 'ajeito.bundle');
  const env = {
    ...process.env,
    npm_config_cache: path.join(temp, 'npm-cache'),
    npm_config_update_notifier: 'false',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: path.join(temp, 'gitconfig'),
    GIT_TERMINAL_PROMPT: '0',
    AJEITO_REPO_URL: upstream,
  };
  const runNpm = (args, cwd = project) => execFileSync(process.execPath, [npm, ...args], {
    cwd, env, encoding: 'utf8', timeout: 30_000,
  });
  let demo;
  let ajeitoUrl;
  try {
    await fs.mkdir(project);
    await fs.writeFile(path.join(project, 'package.json'), '{"name":"app-teste","private":true}');
    const [pack] = JSON.parse(runNpm(['pack', '--json', '--ignore-scripts', '--pack-destination', temp], repo));
    const packedPaths = pack.files.map((file) => file.path);
    const unexpected = packedPaths.filter((file) => !rootFiles.has(file)
      && !/^reference\/[\w-]+\.md$/.test(file)
      && !/^scripts\/(?:[\w-]+\/)*[\w-]+\.mjs$/.test(file));
    assert.deepEqual(unexpected, [], 'O pacote incluiu arquivos fora da lista pública');
    for (const file of rootFiles) assert.ok(packedPaths.includes(file), `Arquivo ausente no pacote: ${file}`);

    const trackedPaths = new Set(execFileSync('git', ['ls-files', '-z'], {
      cwd: repo, env, encoding: 'utf8',
    }).split('\0'));
    for (const file of packedPaths) {
      assert.ok(rootFiles.has(file) || trackedPaths.has(file), `Arquivo local entrou no pacote: ${file}`);
    }

    runNpm(['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', path.join(temp, pack.filename)]);
    const installed = path.join(project, 'node_modules', pack.name);
    assert.match(await fs.readFile(path.join(installed, 'LICENSE'), 'utf8'), /^MIT License/);
    assert.equal(runNpm(['exec', '--offline', '--', 'ajeito', '--version']).trim(), `v${pack.version}`);

    const git = (...args) => execFileSync('git', args, { cwd: installed, env, stdio: 'pipe', timeout: 30_000 });
    git('init', '-q', '-b', 'main');
    git('add', '--', '.');
    git('-c', 'user.name=Ajeito Teste', '-c', 'user.email=teste@example.invalid', 'commit', '-qm', 'Pacote de teste');
    git('bundle', 'create', upstream, 'HEAD', 'refs/heads/main');
    runNpm(['exec', '--offline', '--', 'ajeito', 'install', '--claude']);
    const skill = path.join(project, '.claude', 'skills', 'ajeito');
    await fs.access(path.join(skill, 'SKILL.md'));
    await fs.access(path.join(skill, 'scripts', 'ajeito-canvas.js'));
    assert.equal(execFileSync(process.execPath, [path.join(skill, 'scripts', 'ajeito-cli.mjs'), '--version'], {
      cwd: project, env, encoding: 'utf8', timeout: 5_000,
    }).trim(), `v${pack.version}`);

    const port = await freePort();
    ajeitoUrl = `http://127.0.0.1:${port}`;
    demo = spawn(process.execPath, [path.join(installed, 'scripts', 'serve-demo.mjs')], {
      cwd: project,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...env, AJEITO_PORT: String(port), AJEITO_DEMO_PORT: '0' },
    });
    let output = '';
    const demoUrl = await new Promise((resolve, reject) => {
      const deadline = setTimeout(() => reject(new Error(`A demo não iniciou.\n${output}`)), 15_000);
      demo.once('error', (error) => {
        clearTimeout(deadline);
        reject(error);
      });
      demo.once('exit', (code) => {
        clearTimeout(deadline);
        reject(new Error(`A demo encerrou com código ${code}.\n${output}`));
      });
      demo.stderr.on('data', (data) => { output += data; });
      demo.stdout.on('data', (data) => {
        output += data;
        const url = output.match(/Demo Ajeito em (http:\/\/127\.0\.0\.1:\d+)/)?.[1];
        if (url) {
          clearTimeout(deadline);
          resolve(url);
        }
      });
    });
    const opts = { signal: AbortSignal.timeout(5_000) };
    const response = await fetch(demoUrl, opts);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /id="cta-btn"/);
    const injected = html.match(/<script src="(http:\/\/localhost:\d+\/ajeito-canvas\.js)" defer data-ajeito="true"/);
    assert.equal(injected?.[1], `http://localhost:${port}/ajeito-canvas.js`);
    const bundle = await fetch(`${ajeitoUrl}/ajeito-canvas.js`, opts);
    assert.equal(bundle.status, 200);
    assert.ok((await bundle.arrayBuffer()).byteLength > 50_000);
  } finally {
    if (demo?.exitCode === null && demo.signalCode === null) {
      const exited = once(demo, 'exit');
      try {
        const response = await fetch(`${ajeitoUrl}/shutdown`, { method: 'POST', signal: AbortSignal.timeout(2_000) });
        if (!response.ok) demo.kill();
      } catch {
        demo.kill();
      }
      await exited;
    }
    if (path.dirname(path.resolve(temp)) === tempRoot) {
      await fs.rm(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
    }
  }
});
