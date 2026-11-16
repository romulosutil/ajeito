/**
 * Servidor — `GET /tailwind-theme` (cores do tailwind.config do projeto-alvo, Tailwind v3).
 * Sobe o `scripts/ajeito-server.mjs` REAL em porta efêmera, com o cwd apontando para um projeto
 * temporário. Cobre: extração por import dinâmico em processo isolado (js/cjs/mjs/ts), achatamento
 * (`brand.500` -> `brand-500`), fallback gracioso (sem config, TS não importável, erro, `process.exit`,
 * loop infinito/timeout), ausência de caminhos absolutos, cache por mtime e proteção de origem.
 */
import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SERVER_SCRIPT = path.join(ROOT, 'scripts', 'ajeito-server.mjs');

const tmpDirs = [];
const children = new Set();

after(() => {
  for (const child of children) {
    try {
      child.kill('SIGKILL');
    } catch {}
  }
  for (const dir of tmpDirs) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {}
  }
});

function makeProject(files = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-theme-'));
  tmpDirs.push(dir);
  for (const [rel, content] of Object.entries(files)) writeFile(dir, rel, content);
  return dir;
}

function writeFile(dir, rel, content) {
  const full = path.join(dir, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
  return full;
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function request(port, pathname, { method = 'GET', headers = {} } = {}) {
  return new Promise((resolve) => {
    const req = http.request({ host: '127.0.0.1', port, path: pathname, method, headers }, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on('error', (e) => resolve({ error: e.code || e.message }));
    req.setTimeout(15000, () => req.destroy(new Error('timeout')));
    req.end();
  });
}

async function startServer(cwd, env = {}) {
  const port = await freePort();
  const child = spawn(process.execPath, [SERVER_SCRIPT], {
    cwd,
    env: { ...process.env, AJEITO_PORT: String(port), AJEITO_HOST: '127.0.0.1', AJEITO_SSE_HEARTBEAT_MS: '600000', AJEITO_WATCH: '', ...env },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  children.add(child);
  let exited = false;
  let stderr = '';
  child.stderr.on('data', (d) => (stderr += d));
  child.on('exit', () => {
    exited = true;
  });
  for (let i = 0; i < 80; i++) {
    await new Promise((r) => setTimeout(r, 100));
    if (exited) throw new Error(`servidor encerrou ao iniciar: ${stderr}`);
    const res = await request(port, '/health');
    if (res.status === 200) break;
  }
  return {
    port,
    isAlive: () => !exited,
    stderr: () => stderr,
    theme: async (opts) => {
      const res = await request(port, '/tailwind-theme', opts);
      return { ...res, json: res.body && res.status === 200 ? JSON.parse(res.body) : null };
    },
    health: () => request(port, '/health'),
    stop: () => {
      try {
        child.kill('SIGKILL');
      } catch {}
    },
  };
}

/** Roda `fn(srv, dir)` com um servidor cujo cwd é um projeto com os `files` dados. */
async function withProject(files, fn, env) {
  const dir = makeProject(files);
  const srv = await startServer(dir, env);
  try {
    return await fn(srv, dir);
  } finally {
    srv.stop();
  }
}

const NODE_MAJOR = Number(process.versions.node.split('.')[0]);

describe('GET /tailwind-theme — extração do tailwind.config', () => {
  it('sem tailwind.config: { colors: {} } (nunca erro)', async () => {
    await withProject({}, async (srv) => {
      const res = await srv.theme();
      assert.equal(res.status, 200);
      assert.deepEqual(res.json.colors, {});
      assert.equal(res.json.source, null);
      assert.equal(res.json.status, 'no-config');
      assert.match(res.headers['content-type'], /application\/json/);
    });
  });

  it('CJS: theme.colors + theme.extend.colors, aninhados achatados (brand.500 -> brand-500, DEFAULT -> brand)', async () => {
    await withProject(
      {
        'tailwind.config.js': `module.exports = {
          content: ['./src/**/*.{js,jsx}'],
          theme: {
            colors: { ink: '#111111', brand: { 100: '#dbeafe', 500: '#3b82f6', DEFAULT: '#2563eb', dark: { 900: '#0b1220' } } },
            extend: { colors: { accent: { 500: '#ff0066' }, ink: '#222222' } },
          },
        };\n`,
      },
      async (srv) => {
        const res = await srv.theme();
        assert.equal(res.status, 200);
        assert.equal(res.json.status, 'ok');
        assert.equal(res.json.source, 'tailwind.config.js');
        assert.deepEqual(res.json.colors, {
          ink: '#222222', // extend sobrepõe theme.colors
          'brand-100': '#dbeafe',
          'brand-500': '#3b82f6',
          brand: '#2563eb',
          'brand-dark-900': '#0b1220',
          'accent-500': '#ff0066',
        });
      }
    );
  });

  it('ESM (.mjs) com export default e .cjs', async () => {
    await withProject({ 'tailwind.config.mjs': `export default { theme: { extend: { colors: { esm: '#010203' } } } };\n` }, async (srv) => {
      assert.deepEqual((await srv.theme()).json.colors, { esm: '#010203' });
    });
    await withProject({ 'tailwind.config.cjs': `module.exports = { theme: { extend: { colors: { cjs: '#040506' } } } };\n` }, async (srv) => {
      const res = await srv.theme();
      assert.deepEqual(res.json.colors, { cjs: '#040506' });
      assert.equal(res.json.source, 'tailwind.config.cjs');
    });
  });

  it('o config é executado no diretório do projeto: require("tailwindcss/colors") e spread resolvem', async () => {
    await withProject(
      {
        'node_modules/tailwindcss/package.json': JSON.stringify({ name: 'tailwindcss', version: '3.4.0', main: 'colors.js' }),
        'node_modules/tailwindcss/colors.js': `module.exports = { sky: { 500: '#0ea5e9' }, white: '#ffffff' };\n`,
        'tailwind.config.js': `const colors = require('tailwindcss/colors');
          module.exports = { theme: { extend: { colors: { primary: colors.sky, white: colors.white } } } };\n`,
      },
      async (srv) => {
        const res = await srv.theme();
        assert.equal(res.json.status, 'ok');
        assert.deepEqual(res.json.colors, { 'primary-500': '#0ea5e9', white: '#ffffff' });
      }
    );
  });

  it('theme.colors como função (v3) e valores não estáticos (funções, números, null, arrays) são ignorados', async () => {
    await withProject(
      {
        'tailwind.config.js': `module.exports = { theme: {
          colors: ({ colors }) => ({ fromFn: '#0a0a0a', ...colors }),
          extend: { colors: { dyn: ({ opacityValue }) => 'rgb(0 0 0 / ' + opacityValue + ')', n: 5, z: null, arr: ['#fff'], keep: '#0f0f0f' } },
        } };\n`,
      },
      async (srv) => {
        const res = await srv.theme();
        assert.equal(res.json.status, 'ok');
        assert.deepEqual(res.json.colors, { fromFn: '#0a0a0a', keep: '#0f0f0f' });
      }
    );
  });

  it('console.log do config não corrompe a resposta', async () => {
    await withProject(
      {
        'tailwind.config.js': `console.log('{"colors":{"fake":"#ffffff"}}'); console.error('ruído'); module.exports = { theme: { extend: { colors: { real: '#123456' } } } };\n`,
      },
      async (srv) => {
        assert.deepEqual((await srv.theme()).json.colors, { real: '#123456' });
      }
    );
  });

  it('prioridade dos candidatos: tailwind.config.js vence .ts', async () => {
    await withProject(
      {
        'tailwind.config.js': `module.exports = { theme: { extend: { colors: { fromjs: '#111111' } } } };\n`,
        'tailwind.config.ts': `export default { theme: { extend: { colors: { fromts: '#222222' } } } };\n`,
      },
      async (srv) => {
        const res = await srv.theme();
        assert.equal(res.json.source, 'tailwind.config.js');
        assert.deepEqual(res.json.colors, { fromjs: '#111111' });
      }
    );
  });
});

describe('GET /tailwind-theme — TypeScript', () => {
  it('tailwind.config.ts: lido quando o Node importa TS; senão { colors: {} } com status unsupported', async () => {
    await withProject(
      {
        'tailwind.config.ts': `import type { Config } from 'tailwindcss';
          const config: Config = { content: [], theme: { extend: { colors: { tsbrand: { 500: '#abcdef' } } } } };
          export default config;\n`,
      },
      async (srv) => {
        const res = await srv.theme();
        assert.equal(res.status, 200);
        assert.equal(res.json.source, 'tailwind.config.ts');
        if (res.json.status === 'ok') {
          assert.deepEqual(res.json.colors, { 'tsbrand-500': '#abcdef' });
        } else {
          assert.ok(
            res.json.status === 'unsupported' || res.json.status === 'unsupported-node',
            `status inesperado: ${res.json.status}`
          );
          assert.deepEqual(res.json.colors, {});
          assert.ok(NODE_MAJOR < 24, `Node ${process.versions.node} deveria importar .ts de forma nativa`);
        }
      }
    );
  });

  it('Node sem type-stripping (< 22.6) em tailwind.config.ts devolve status unsupported-node com minNodeVersion e emite aviso único no log do servidor', async () => {
    await withProject(
      { 'tailwind.config.ts': 'export default { theme: { extend: { colors: { brand: "#123456" } } } };\n' },
      async (srv, dir) => {
        const res1 = await srv.theme();
        assert.equal(res1.status, 200);
        assert.equal(res1.json.ok, true);
        assert.equal(res1.json.source, 'tailwind.config.ts');
        assert.equal(res1.json.status, 'unsupported-node');
        assert.equal(res1.json.minNodeVersion, '22.6.0');
        assert.deepEqual(res1.json.colors, {});

        // Altera o tamanho do arquivo para invalidar o cache mtime/size e forçar nova chamada a runThemeReader
        writeFile(dir, 'tailwind.config.ts', 'export default { theme: { extend: { colors: { brand: "#123456", extra: "#654321" } } } };\n');
        const res2 = await srv.theme();
        assert.equal(res2.status, 200);
        assert.equal(res2.json.status, 'unsupported-node');
        assert.equal(res2.json.minNodeVersion, '22.6.0');
        assert.deepEqual(res2.json.colors, {});

        await new Promise((r) => setTimeout(r, 50));
        const log = srv.stderr();
        const matches = log.match(/\[Ajeito Server\] Aviso: ler tailwind\.config\.ts exige Node >= 22\.6\.0/g) || [];
        assert.equal(matches.length, 1, `esperava 1 aviso no stderr, recebeu: ${log}`);
        assert.ok(!log.includes(dir), 'aviso no log não deve vazar o caminho do projeto');
      },
      { AJEITO_NODE_VERSION_OVERRIDE: '20.18.0' }
    );

    await withProject(
      { 'tailwind.config.ts': 'export default { theme: { extend: { colors: { brand: "#123456" } } } };\n' },
      async (srv) => {
        const res = await srv.theme();
        assert.equal(res.status, 200);
        assert.equal(res.json.status, 'unsupported-node');
        assert.equal(res.json.minNodeVersion, '22.6.0');
        assert.deepEqual(res.json.colors, {});
      },
      { AJEITO_NODE_VERSION_OVERRIDE: '22.5.0' }
    );
  });

  it('TS que o Node não consegue importar (enum) -> { colors: {} } sem derrubar o servidor', async () => {
    await withProject(
      {
        'tailwind.config.ts': `enum Brand { A = 'a' }\nexport default { theme: { extend: { colors: { x: '#123456' } } } };\n`,
      },
      async (srv) => {
        const res = await srv.theme();
        assert.equal(res.status, 200);
        assert.deepEqual(res.json.colors, {});
        assert.equal(res.json.status, 'unsupported');
        assert.equal(srv.isAlive(), true);
        assert.equal((await srv.health()).status, 200);
      }
    );
  });
});

describe('GET /tailwind-theme — falhas nunca derrubam o servidor nem vazam caminhos', () => {
  it('erro de sintaxe e throw no config -> { colors: {} }, servidor vivo', async () => {
    await withProject({ 'tailwind.config.js': `module.exports = { theme: {\n` }, async (srv, dir) => {
      const res = await srv.theme();
      assert.equal(res.status, 200);
      assert.deepEqual(res.json.colors, {});
      assert.equal(res.json.status, 'error');
      assert.ok(!res.body.includes(dir), 'a resposta não pode conter o caminho do projeto');
      assert.equal(srv.isAlive(), true);
    });
    await withProject({ 'tailwind.config.js': `throw new Error('boom em ' + __filename);\n` }, async (srv, dir) => {
      const res = await srv.theme();
      assert.deepEqual(res.json.colors, {});
      assert.ok(!res.body.includes(dir) && !res.body.includes('boom'), 'mensagem de erro do config não vaza');
      assert.equal(srv.isAlive(), true);
    });
  });

  it('config que chama process.exit() só mata o processo filho', async () => {
    await withProject({ 'tailwind.config.js': `process.exit(7);\n` }, async (srv) => {
      const res = await srv.theme();
      assert.deepEqual(res.json.colors, {});
      assert.equal(res.json.status, 'error');
      assert.equal(srv.isAlive(), true);
      assert.equal((await srv.health()).status, 200);
    });
  });

  it('config em loop infinito: timeout, { colors: {} } e o servidor continua respondendo', async () => {
    await withProject(
      { 'tailwind.config.js': `while (true) {}\n` },
      async (srv) => {
        const started = Date.now();
        const res = await srv.theme();
        const elapsed = Date.now() - started;
        assert.equal(res.status, 200);
        assert.deepEqual(res.json.colors, {});
        assert.equal(res.json.status, 'timeout');
        assert.ok(elapsed < 8000, `demorou ${elapsed}ms`);
        assert.equal(srv.isAlive(), true);
        assert.equal((await srv.health()).status, 200, 'servidor segue de pé após o timeout');
      },
      { AJEITO_THEME_TIMEOUT_MS: '800' }
    );
  });

  it('a resposta traz só o nome base do arquivo: nenhum caminho absoluto', async () => {
    await withProject({ 'tailwind.config.js': `module.exports = { theme: { extend: { colors: { a: '#123456' } } } };\n` }, async (srv, dir) => {
      const res = await srv.theme();
      assert.equal(res.json.source, 'tailwind.config.js');
      for (const needle of [dir, path.dirname(dir), os.tmpdir(), ROOT, 'ajeito-theme-']) {
        assert.ok(!res.body.includes(needle), `vazou "${needle}" na resposta`);
      }
      assert.doesNotMatch(res.body, /[A-Za-z]:\\/);
      assert.doesNotMatch(res.body, /"\/(?:home|Users|tmp|var)\//);
    });
  });

  it('cache por mtime/tamanho: mesma resposta sem mudança; arquivo alterado é relido', async () => {
    await withProject({ 'tailwind.config.js': `module.exports = { theme: { extend: { colors: { v1: '#111111' } } } };\n` }, async (srv, dir) => {
      assert.deepEqual((await srv.theme()).json.colors, { v1: '#111111' });
      assert.deepEqual((await srv.theme()).json.colors, { v1: '#111111' });
      writeFile(dir, 'tailwind.config.js', `module.exports = { theme: { extend: { colors: { v2: '#222222', outra: '#333333' } } } };\n`);
      assert.deepEqual((await srv.theme()).json.colors, { v2: '#222222', outra: '#333333' });
    });
  });

  it('chamadas simultâneas são atendidas (uma leitura compartilhada)', async () => {
    await withProject({ 'tailwind.config.js': `module.exports = { theme: { extend: { colors: { p: '#123456' } } } };\n` }, async (srv) => {
      const all = await Promise.all(Array.from({ length: 6 }, () => srv.theme()));
      for (const res of all) assert.deepEqual(res.json.colors, { p: '#123456' });
    });
  });
});

describe('GET /tailwind-theme — proteção de origem (como as demais rotas)', () => {
  const CONFIG = { 'tailwind.config.js': `module.exports = { theme: { extend: { colors: { p: '#123456' } } } };\n` };

  it('origem de loopback em qualquer porta é aceita e refletida no CORS', async () => {
    await withProject(CONFIG, async (srv) => {
      for (const origin of ['http://localhost:5173', 'http://127.0.0.1:3000', 'http://[::1]:8080']) {
        const res = await srv.theme({ headers: { Origin: origin } });
        assert.equal(res.status, 200, origin);
        assert.equal(res.headers['access-control-allow-origin'], origin);
        assert.deepEqual(res.json.colors, { p: '#123456' });
      }
      const noOrigin = await srv.theme();
      assert.equal(noOrigin.status, 200, 'curl/agentes (sem Origin) passam');
    });
  });

  it('origem externa e Sec-Fetch-Site cross-site são recusados (403) sem executar o config', async () => {
    await withProject(
      { 'tailwind.config.js': `require('node:fs').writeFileSync(require('node:path').join(__dirname, 'executou.txt'), 'x'); module.exports = {};\n` },
      async (srv, dir) => {
        for (const headers of [{ Origin: 'https://evil.example' }, { Origin: 'http://localhost.evil.example' }, { 'Sec-Fetch-Site': 'cross-site' }]) {
          const res = await srv.theme({ headers });
          assert.equal(res.status, 403, JSON.stringify(headers));
          if (headers.Origin) assert.notEqual(res.headers['access-control-allow-origin'], headers.Origin);
        }
        assert.equal(fs.existsSync(path.join(dir, 'executou.txt')), false, 'config de usuário não pode rodar para origem não confiável');
      }
    );
  });

  it('POST /tailwind-theme não existe (404)', async () => {
    await withProject(CONFIG, async (srv) => {
      const res = await request(srv.port, '/tailwind-theme', { method: 'POST' });
      assert.equal(res.status, 404);
    });
  });
});
