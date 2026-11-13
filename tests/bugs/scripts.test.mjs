/**
 * Testes de caça a bugs em scripts/ (bundler, validador AST, servidor HTTP, CLI).
 * Cada teste afirma o comportamento CORRETO; testes que falham expõem bugs reais.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import http from 'node:http';
import path from 'node:path';
import vm from 'node:vm';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  transformModuleCode,
  buildDependencyGraph,
  bundle,
} from '../../scripts/ajeito-bundler.mjs';
import {
  validateSyntax,
  safeWriteFile,
  validateFile,
} from '../../scripts/ast-validator.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const SERVER_SCRIPT = path.join(ROOT, 'scripts', 'ajeito-server.mjs');
const CLI_SCRIPT = path.join(ROOT, 'scripts', 'ajeito-cli.mjs');

// ---------------------------------------------------------------------------
// Utilitários
// ---------------------------------------------------------------------------

const tmpDirs = [];
const children = new Set();

function makeTmpDir(prefix = 'ajeito-bugs-') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tmpDirs.push(dir);
  return dir;
}

function write(dir, rel, content) {
  const full = path.join(dir, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
  return full;
}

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

function request(port, method, urlPath, body, headers = {}, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const req = http.request(
      { host, port, method, path: urlPath, headers: { Connection: 'close', ...headers }, agent: false },
      (res) => {
        let data = '';
        res.setEncoding('utf8');
        res.on('data', (c) => (data += c));
        res.on('end', () => resolve({ status: res.statusCode, body: data, headers: res.headers }));
        res.on('error', (e) => resolve({ error: e.code || e.message }));
      }
    );
    req.on('error', (e) => resolve({ error: e.code || e.message }));
    req.setTimeout(8000, () => req.destroy(new Error('timeout')));
    if (body !== undefined) req.write(body);
    req.end();
  });
}

function rawRequest(port, text) {
  return new Promise((resolve) => {
    const sock = net.connect(port, '127.0.0.1', () => sock.write(text));
    let data = '';
    sock.on('data', (c) => (data += c));
    sock.on('close', () => resolve(data));
    sock.on('error', (e) => resolve(`ERR ${e.code || e.message}`));
    setTimeout(() => sock.destroy(), 2000);
  });
}

async function startServer({ host = '127.0.0.1', env = {}, cwd } = {}) {
  const port = await freePort();
  const workdir = cwd || makeTmpDir('ajeito-srv-');
  const childEnv = {
    ...process.env,
    AJEITO_PORT: String(port),
    AJEITO_SSE_HEARTBEAT_MS: '600000',
    ...env,
  };
  delete childEnv.AJEITO_WATCH;
  if (host === null) delete childEnv.AJEITO_HOST;
  else childEnv.AJEITO_HOST = host;

  const child = spawn(process.execPath, [SERVER_SCRIPT], { cwd: workdir, env: childEnv, stdio: ['ignore', 'ignore', 'pipe'] });
  children.add(child);
  let stderr = '';
  child.stderr.on('data', (d) => (stderr += d));
  let exited = false;
  child.on('exit', () => {
    exited = true;
  });

  for (let i = 0; i < 50; i++) {
    await new Promise((r) => setTimeout(r, 100));
    if (exited) throw new Error(`servidor encerrou ao iniciar: ${stderr}`);
    const res = await request(port, 'GET', '/health');
    if (res.status === 200) break;
  }
  return {
    port,
    cwd: workdir,
    isAlive: () => !exited,
    health: () => request(port, 'GET', '/health'),
    stderr: () => stderr,
    stop: () => {
      try {
        child.kill('SIGKILL');
      } catch {}
    },
  };
}

function parses(code) {
  // módulos do bundler rodam dentro de um IIFE: valida como corpo de função
  new vm.Script(`(function(){\n${code}\n})`, { filename: 'transformed.js' });
}

// ---------------------------------------------------------------------------
// BUNDLER
// ---------------------------------------------------------------------------

describe('Bundler — transformModuleCode / stripTypes', () => {
  it('não altera linhas "import ... from" dentro de template literal multilinha', () => {
    const src = "export const SNIPPET = `\nimport { Foo } from './foo';\n`;\nexport const x = 1;\n";
    const out = transformModuleCode(src, '/x/snippet.ts');
    assert.ok(out.includes("import { Foo } from './foo';"), `import dentro do template foi apagado:\n${out}`);
  });

  it('não remove "export" de linhas dentro de template literal multilinha', () => {
    const src = 'export const CODE = `\nexport function bar() {}\n`;\n';
    const out = transformModuleCode(src, '/x/snippet.ts');
    assert.ok(out.includes('export function bar() {}'), `texto do template foi corrompido:\n${out}`);
  });

  it('remove import com default + nomeados (import def, { z } from ...)', () => {
    const src = "import def, { z } from './z';\nexport const k = def + z;\n";
    const out = transformModuleCode(src, '/x/k.ts');
    assert.ok(!/\bimport\b/.test(out), `import sobrou no bundle:\n${out}`);
    parses(out);
  });

  it('converte "export { x } from" (re-export) em JS válido dentro do IIFE', () => {
    const src = "export { c } from './c';\nexport const k = 1;\n";
    const out = transformModuleCode(src, '/x/k.ts');
    parses(out);
  });

  it('converte "export * from" em JS válido dentro do IIFE', () => {
    const src = "export * from './d';\nexport const k = 1;\n";
    const out = transformModuleCode(src, '/x/k.ts');
    parses(out);
  });

  it('converte "export default async function" em JS válido', () => {
    const out = transformModuleCode('export default async function foo() { return 1; }\n', '/x/k.ts');
    parses(out);
  });

  it('converte "export default <expressão>" em JS válido', () => {
    const out = transformModuleCode('export default { a: 1 };\n', '/x/k.ts');
    parses(out);
  });

  it('remove tipos de propriedades de parâmetro de construtor (private x: number)', () => {
    const src = 'export class A {\n  constructor(private x: number, public y = 2) {}\n}\n';
    const out = transformModuleCode(src, '/x/a.ts');
    parses(out);
  });

  it('compila enum TypeScript para JS válido', () => {
    const out = transformModuleCode('export enum Color { Red, Green }\nexport const c = Color.Red;\n', '/x/a.ts');
    parses(out);
  });

  it('collapseDeclarationSignatures preserva valor default string com vírgula', () => {
    const src = "export function join(items: string[], sep = ',') {\n  return items.join(sep);\n}\n";
    const out = transformModuleCode(src, '/x/a.ts');
    assert.ok(out.includes("sep = ','"), `default de parâmetro foi alterado:\n${out}`);
  });

  it('collapseDeclarationSignatures preserva espaços múltiplos em string default', () => {
    const src = "export function g(label = 'a   b') {\n  return label;\n}\n";
    const out = transformModuleCode(src, '/x/a.ts');
    assert.ok(out.includes("'a   b'"), `string default foi alterada:\n${out}`);
  });

  it('collapseDeclarationSignatures não engole parâmetros após comentário de linha', () => {
    const src = 'export function f(\n  a: number, // primeiro\n  b: number\n) {\n  return a + b;\n}\n';
    const out = transformModuleCode(src, '/x/a.ts');
    parses(out);
    assert.match(out, /\bb\b[^/]*\{/);
  });

  it('preserva texto "as"/"export"/"import" em strings de uma linha', () => {
    const src = "const s = 'import x from \"y\"; export default z; a as b';\nexport const t = s;\n";
    const out = transformModuleCode(src, '/x/a.ts');
    assert.ok(out.includes("'import x from \"y\"; export default z; a as b'"), out);
  });

  it('não trunca o resto de um arquivo cujo nome apenas termina em "index.ts"', () => {
    const src = "const a = 1;\nif (typeof window !== 'undefined') { void a; }\nconst after = 2;\nvoid after;\n";
    const out = transformModuleCode(src, '/x/core/search-index.ts');
    assert.ok(out.includes('const after = 2'), `código após o "if (typeof window" foi truncado:\n${out}`);
  });

  it('não trunca código legítimo após "if (typeof window" no meio de index.ts', () => {
    const src =
      "export function isBrowser() {\n  if (typeof window !== 'undefined') {\n    return true;\n  }\n  return false;\n}\nexport const after = 2;\n";
    const out = transformModuleCode(src, '/x/ui/index.ts');
    assert.ok(out.includes('const after = 2'), `export após isBrowser foi perdido:\n${out}`);
  });
});

describe('Bundler — grafo de dependências e bundle()', () => {
  it('lança erro claro quando um import relativo não pode ser resolvido', () => {
    const dir = makeTmpDir();
    write(dir, 'index.ts', "import { gone } from './missing';\nexport const a = gone;\n");
    assert.throws(
      () => buildDependencyGraph(path.join(dir, 'index.ts')),
      /missing/,
      'import relativo quebrado deveria falhar o build em vez de ser ignorado silenciosamente'
    );
  });

  it('segue "export { x } from" como dependência (módulo reexportado entra no bundle)', () => {
    const dir = makeTmpDir();
    write(dir, 'c.ts', 'export const c = 1;\n');
    write(dir, 'index.ts', "export { c } from './c';\n");
    const order = buildDependencyGraph(path.join(dir, 'index.ts')).map((f) => path.basename(f));
    assert.ok(order.includes('c.ts'), `c.ts ausente do grafo: ${order.join(',')}`);
  });

  it('ignora imports comentados ao montar o grafo', () => {
    const dir = makeTmpDir();
    write(dir, 'old.ts', "export const old = 'DEAD_CODE_MARKER';\n");
    write(dir, 'index.ts', "// import { old } from './old';\nexport const a = 1;\n");
    const order = buildDependencyGraph(path.join(dir, 'index.ts')).map((f) => path.basename(f));
    assert.ok(!order.includes('old.ts'), `módulo só citado em comentário entrou no bundle: ${order.join(',')}`);
  });

  it('ciclo de imports não trava, não duplica módulos e mantém todos no grafo', () => {
    const dir = makeTmpDir();
    write(dir, 'a.ts', "import { b } from './b';\nexport function a() { return b; }\n");
    write(dir, 'b.ts', "import { a } from './a';\nexport function b() { return a; }\n");
    write(dir, 'index.ts', "import { a } from './a';\nexport const x = a;\n");
    const order = buildDependencyGraph(path.join(dir, 'index.ts')).map((f) => path.basename(f));
    assert.deepEqual([...order].sort(), ['a.ts', 'b.ts', 'index.ts']);
    assert.equal(order[order.length - 1], 'index.ts');
  });

  it('bundle() com entradas diferentes na mesma pasta não devolve o bundle em cache da outra entrada', async () => {
    const dir = makeTmpDir();
    write(dir, 'a.ts', "export const A = 'MARKER_AAA';\n");
    write(dir, 'b.ts', "export const B = 'MARKER_BBB';\n");
    const out = path.join(dir, 'out.js');
    const first = await bundle({ entry: path.join(dir, 'a.ts'), output: out, write: false });
    assert.ok(first.code.includes('MARKER_AAA'));
    const second = await bundle({ entry: path.join(dir, 'b.ts'), output: out, write: false });
    assert.ok(second.code.includes('MARKER_BBB'), 'segundo bundle() devolveu o código da entrada anterior (cache global ignora entry)');
    assert.ok(!second.code.includes('MARKER_AAA'));
  });

  it('bundle() reflete mudança em dependência fora da pasta da entrada (cache não pode ficar obsoleto)', async () => {
    const dir = makeTmpDir();
    write(dir, 'src/index.ts', "import { v } from '../lib/util';\nexport const x = v;\n");
    const util = write(dir, 'lib/util.ts', "export const v = 'VERSION_ONE';\n");
    const entry = path.join(dir, 'src', 'index.ts');
    const first = await bundle({ entry, write: false });
    assert.ok(first.code.includes('VERSION_ONE'));
    fs.writeFileSync(util, "export const v = 'VERSION_TWO_CHANGED';\n");
    const future = new Date(Date.now() + 5000);
    fs.utimesSync(util, future, future);
    const second = await bundle({ entry, write: false });
    assert.ok(second.code.includes('VERSION_TWO_CHANGED'), 'bundle() devolveu versão obsoleta de arquivo fora da pasta da entrada');
  });

  it('bundle() sem escrita não cria o arquivo de saída', async () => {
    const dir = makeTmpDir();
    write(dir, 'index.ts', 'export const a = 1;\n');
    const out = path.join(dir, 'dist', 'out.js');
    await bundle({ entry: path.join(dir, 'index.ts'), output: out, write: false, dev: true });
    assert.equal(fs.existsSync(out), false);
  });

  it('bundle() falha com mensagem clara em sintaxe inválida e não escreve a saída', async () => {
    const dir = makeTmpDir();
    write(dir, 'index.ts', 'export const a = ;\n');
    const out = path.join(dir, 'out.js');
    await assert.rejects(() => bundle({ entry: path.join(dir, 'index.ts'), output: out, dev: true }), /Ajeito Bundler/);
    assert.equal(fs.existsSync(out), false);
  });

  it('bundle() com entrada inexistente lança erro em português com o caminho', async () => {
    await assert.rejects(() => bundle({ entry: path.join(os.tmpdir(), 'nao-existe-ajeito.ts'), dev: true }), /nao-existe-ajeito\.ts/);
  });
});

// ---------------------------------------------------------------------------
// VALIDADOR AST
// ---------------------------------------------------------------------------

describe('Validador AST — falsos positivos em JSX/TSX/TS', () => {
  const ok = (code, file) => {
    const r = validateSyntax(code, file);
    assert.equal(r.valid, true, `${file}: ${r.errors && r.errors[0] && r.errors[0].message}\n${code}`);
  };

  it('aceita apóstrofo em texto JSX (Don\'t, L\'état, d\'água)', () => {
    ok("export const A = () => <p>Don't</p>;", 'a.tsx');
    ok("export const A = () => <p>Água d'água</p>;", 'a.jsx');
  });

  it('aceita crase em texto JSX', () => {
    ok('export const A = () => <p>use `npm i`</p>;', 'a.tsx');
  });

  it('aceita arrow function genérica <T,> em .tsx', () => {
    ok('export const g = <T,>(x: T) => x;', 'a.tsx');
  });

  it('aceita arrow function genérica com extends em .tsx', () => {
    ok('export const A = <T extends object>(p: T) => <div />;', 'a.tsx');
  });

  it('aceita type assertion <T>x e arrow genérica em .ts (sem JSX)', () => {
    ok('const c = <HTMLInputElement>document.body;', 'a.ts');
    ok('const f = <T>(x: T) => x;', 'a.ts');
  });

  it('aceita elemento JSX com argumentos de tipo (<Item<number> />)', () => {
    ok('export const A = () => <div><Item<number> key={1} /></div>;', 'a.tsx');
  });

  it('aceita comparação < e > em expressões JSX e .ts', () => {
    ok('export const A = () => <div>{a < b ? 1 : 2}</div>;', 'a.tsx');
    ok('const x = a < b && c > d;', 'a.ts');
  });
});

describe('Validador AST — HTML', () => {
  const ok = (code, file = 'a.html') => {
    const r = validateSyntax(code, file);
    assert.equal(r.valid, true, `${r.errors && r.errors[0] && r.errors[0].message}\n${code}`);
  };

  it('trata conteúdo de <script> como texto bruto (if (a<b))', () => {
    ok('<html><body><script>if (a<b) { x(); }</script></body></html>');
  });

  it('trata strings com HTML dentro de <script> como texto bruto', () => {
    ok('<html><body><script>document.write("<div>");</script></body></html>');
  });

  it('trata "</scr"+"ipt>" dentro de string de <script> sem confundir fechamentos', () => {
    ok('<html><body><script>var s = "</scr" + "ipt>";</script></body></html>');
  });

  it('trata <textarea> como texto bruto (RCDATA)', () => {
    ok('<html><body><textarea><div></textarea></body></html>');
  });

  it('aceita tags de fechamento opcionais (<li>, <p>, <td>) válidas em HTML5', () => {
    ok('<html><body><ul><li>a<li>b</ul></body></html>');
    ok('<html><body><p>um<p>dois</body></html>');
    ok('<html><body><table><tr><td>a<td>b</table></body></html>');
  });

  it('detecta tags realmente desbalanceadas (controle)', () => {
    const r = validateSyntax('<div><span></div>', 'a.html');
    assert.equal(r.valid, false);
  });
});

describe('Validador AST — tipos de arquivo que não são código', () => {
  const ok = (code, file) => {
    const r = validateSyntax(code, file);
    assert.equal(r.valid, true, `${file}: ${r.errors && r.errors[0] && r.errors[0].message}`);
  };

  it('Markdown com "<" e "{" soltos é válido', () => ok('# Título\n\nuse a < b e {chaves abertas\n', 'notes.md'));
  it('texto simples com tag solta é válido', () => ok('hello <div> world', 'notes.txt'));
  it('YAML com "<" e "{" é válido', () => ok('a: <b\nc: {d\n', 'conf.yml'));

  it('JSON inválido (vírgula sobrando) é rejeitado', () => {
    assert.equal(validateSyntax('{"a": 1,}', 'data.json').valid, false);
    assert.equal(validateSyntax('{"a": [1 2]}', 'data.json').valid, false);
    assert.equal(validateSyntax('{a: 1}', 'data.json').valid, false);
  });

  it('JSON válido é aceito (controle)', () => ok('{"a": 1, "b": [1, 2], "c": {"d": null}}', 'data.json'));
});

describe('Validador AST — JavaScript e entradas malformadas', () => {
  it('.cjs aceita return no topo (CommonJS)', () => {
    const r = validateSyntax('if (!process.argv[2]) return;\nmodule.exports = 1;\n', 'a.cjs');
    assert.equal(r.valid, true, r.errors && r.errors[0] && r.errors[0].message);
  });

  it('.cjs aceita modo sloppy (with statement)', () => {
    const r = validateSyntax('with (Math) { var x = PI; }\n', 'a.cjs');
    assert.equal(r.valid, true, r.errors && r.errors[0] && r.errors[0].message);
  });

  it('entrada null/undefined devolve resultado inválido estruturado em vez de lançar TypeError', () => {
    for (const bad of [null, undefined]) {
      let res;
      assert.doesNotThrow(() => {
        res = validateSyntax(bad, 'a.tsx');
      });
      assert.equal(res.valid, false);
      assert.ok(Array.isArray(res.errors) && res.errors.length > 0);
    }
  });

  it('rejeita casos claramente malformados com linha/coluna', () => {
    const cases = [
      ['export const A = () => <div><p></div>;', 'a.tsx'],
      ['export const A = () => <div className="x></div>;', 'a.tsx'],
      ['export const A = () => <div>{</div>;', 'a.tsx'],
      ['export const A = () => <div></span>;', 'a.tsx'],
      ['a{color:red', 'a.css'],
      ['a{b:c}}', 'a.css'],
      ['function ({', 'a.js'],
      ['<template>\n<div>\n</template>', 'a.vue'],
    ];
    for (const [code, file] of cases) {
      const r = validateSyntax(code, file);
      assert.equal(r.valid, false, `${file}: ${code}`);
      assert.equal(typeof r.errors[0].line, 'number');
      assert.equal(typeof r.errors[0].column, 'number');
    }
  });

  it('aceita construções válidas que parecem delimitadores (controle)', () => {
    const cases = [
      ['export const A = () => <div>{`}`}</div>;', 'a.tsx'],
      ['export const A = () => <div>{"{"}</div>;', 'a.tsx'],
      ['export const A = () => <div>{/* } */}</div>;', 'a.tsx'],
      ['export const A = () => <div className={`a ${b ? "x" : `y${z}`}`} />;', 'a.tsx'],
      ['const re = /<div>/g;\n// </span>\nexport const A = () => <p>{"</p>"}</p>;', 'a.tsx'],
      ['/* } */ a{content:"}"}', 'a.css'],
      ['﻿export const A = () => <div/>;', 'a.tsx'],
      ['export const A = () => <div>\r\n  <p>x</p>\r\n</div>;', 'a.tsx'],
    ];
    for (const [code, file] of cases) {
      const r = validateSyntax(code, file);
      assert.equal(r.valid, true, `${file}: ${code} -> ${r.errors && r.errors[0] && r.errors[0].message}`);
    }
  });

  it('validateFile em arquivo inexistente devolve erro estruturado', () => {
    const r = validateFile(path.join(os.tmpdir(), 'ajeito-nao-existe-xyz.tsx'));
    assert.equal(r.valid, false);
    assert.equal(r.errors[0].rule, 'fs/file-not-found');
  });
});

describe('safeWriteFile', () => {
  it('bloqueio por sintaxe inválida deixa o arquivo existente intacto e não cria diretórios', () => {
    const dir = makeTmpDir();
    const file = write(dir, 'a.tsx', 'export const A = () => <div/>;\n');
    const res = safeWriteFile(file, 'export const A = () => <div>;\n');
    assert.equal(res.success, false);
    assert.equal(fs.readFileSync(file, 'utf8'), 'export const A = () => <div/>;\n');

    const nested = path.join(dir, 'novo', 'dir', 'b.tsx');
    const res2 = safeWriteFile(nested, 'export const B = () => <div>;\n');
    assert.equal(res2.success, false);
    assert.equal(fs.existsSync(path.join(dir, 'novo')), false, 'diretório pai criado apesar do bloqueio');
  });

  it('dryRun valida sem gravar', () => {
    const dir = makeTmpDir();
    const file = path.join(dir, 'a.tsx');
    const res = safeWriteFile(file, 'export const A = () => <div/>;\n', { dryRun: true });
    assert.equal(res.success, true);
    assert.equal(fs.existsSync(file), false);
  });

  it('createBackup guarda o conteúdo anterior em .bak', () => {
    const dir = makeTmpDir();
    const file = write(dir, 'a.tsx', 'export const A = () => <div/>;\n');
    const res = safeWriteFile(file, 'export const A = () => <span/>;\n', { createBackup: true });
    assert.equal(res.success, true);
    assert.equal(fs.readFileSync(`${file}.bak`, 'utf8'), 'export const A = () => <div/>;\n');
  });

  it('preserva BOM, CRLF e acentos byte a byte', () => {
    const dir = makeTmpDir();
    const file = path.join(dir, 'a.tsx');
    const content = '﻿export const A = () => (\r\n  <div>Olá, mundão</div>\r\n);\r\n';
    const res = safeWriteFile(file, content);
    assert.equal(res.success, true);
    assert.deepEqual(fs.readFileSync(file), Buffer.from(content, 'utf8'));
    assert.equal(res.bytesWritten, Buffer.byteLength(content, 'utf8'));
  });

  it('permite gravar Markdown/texto com "<" e "{" (não é código)', () => {
    const dir = makeTmpDir();
    const file = path.join(dir, 'notes.md');
    const res = safeWriteFile(file, '# Notas\n\nuse a < b e {chaves abertas\n');
    assert.equal(res.success, true, res.error && res.error.message);
  });
});

// ---------------------------------------------------------------------------
// SERVIDOR HTTP
// ---------------------------------------------------------------------------

describe('Servidor — robustez e /apply', () => {
  let srv;
  before(async () => {
    srv = await startServer();
  });
  after(() => srv && srv.stop());

  it('GET /health responde ok', async () => {
    const res = await srv.health();
    assert.equal(res.status, 200);
    assert.equal(JSON.parse(res.body).status, 'ok');
  });

  it('POST /apply com JSON inválido devolve 400 e o servidor continua vivo', async () => {
    for (const bad of ['{bad', '', '{"a":']) {
      const res = await request(srv.port, 'POST', '/apply', bad, { 'Content-Type': 'application/json' });
      assert.equal(res.status, 400, `corpo ${JSON.stringify(bad)}`);
      assert.equal(JSON.parse(res.body).ok, false);
    }
    assert.equal((await srv.health()).status, 200);
  });

  it('POST /apply rejeita payload que não é objeto (null, array, número, string)', async () => {
    for (const bad of ['null', '[]', '123', '"texto"']) {
      const res = await request(srv.port, 'POST', '/apply', bad, { 'Content-Type': 'application/json' });
      assert.equal(res.status, 400, `payload ${bad} foi aceito com ${res.status} e seria entregue ao agente`);
    }
  });

  it('POST /apply persiste o payload (UTF-8 íntegro) e entrega ao ouvinte de /wait', async () => {
    const payload = { sessionId: 's1', modifications: [{ selector: '.a', note: 'ação — çãõ 😀' }] };
    const waiter = request(srv.port, 'GET', '/wait');
    await new Promise((r) => setTimeout(r, 250));
    const res = await request(srv.port, 'POST', '/apply', JSON.stringify(payload), { 'Content-Type': 'application/json' });
    assert.equal(res.status, 200);
    const delivered = await waiter;
    assert.deepEqual(JSON.parse(delivered.body), payload);
    const saved = JSON.parse(fs.readFileSync(path.join(srv.cwd, '.ajeito-last-payload.json'), 'utf8'));
    assert.deepEqual(saved, payload);
  });

  it('POST /apply informa deliveredToListeners = número de agentes que receberam o payload', async () => {
    const waiter = request(srv.port, 'GET', '/wait');
    await new Promise((r) => setTimeout(r, 250));
    const res = await request(srv.port, 'POST', '/apply', JSON.stringify({ sessionId: 'x', modifications: [] }), {
      'Content-Type': 'application/json',
    });
    await waiter;
    assert.equal(JSON.parse(res.body).deliveredToListeners, 1, 'o contador é lido depois de waitingClients.clear()');
  });

  it('payload enfileirado é entregue uma única vez em /wait', async () => {
    const payload = { sessionId: 'queued', modifications: [] };
    await request(srv.port, 'POST', '/apply', JSON.stringify(payload), { 'Content-Type': 'application/json' });
    const first = await request(srv.port, 'GET', '/wait');
    assert.deepEqual(JSON.parse(first.body), payload);
    // segundo /wait não deve receber o mesmo payload de novo
    const second = await Promise.race([
      request(srv.port, 'GET', '/wait'),
      new Promise((r) => setTimeout(() => r('pending'), 500)),
    ]);
    assert.equal(second, 'pending');
  });

  it('POST /apply com corpo > 10MB responde 413 em vez de resetar a conexão', async () => {
    const big = '{"a":"' + 'x'.repeat(11 * 1024 * 1024) + '"}';
    const res = await request(srv.port, 'POST', '/apply', big, { 'Content-Type': 'application/json' });
    assert.equal(res.status, 413, `obtido ${JSON.stringify(res.error || res.status)}`);
    assert.equal((await srv.health()).status, 200);
  });

  it('POST /events valida JSON, campo event e target', async () => {
    const h = { 'Content-Type': 'application/json' };
    assert.equal((await request(srv.port, 'POST', '/events', '{bad', h)).status, 400);
    assert.equal((await request(srv.port, 'POST', '/events', '{"data":1}', h)).status, 400);
    assert.equal((await request(srv.port, 'POST', '/events', '{"event":"x","target":"zzz"}', h)).status, 400);
    assert.equal((await request(srv.port, 'POST', '/events', '{"event":"  "}', h)).status, 400);
    const ok = await request(srv.port, 'POST', '/events', '{"event":"x","target":"cli"}', h);
    assert.equal(ok.status, 200);
  });

  it('rota inexistente e tentativas de path traversal devolvem 404 sem vazar arquivos', async () => {
    for (const p of ['/..%2f..%2fpackage.json', '/ajeito-canvas.js/../../package.json', '/%zz', '/..\\..\\package.json']) {
      const res = await request(srv.port, 'GET', p);
      assert.ok(res.status === 404 || res.status === 400, `${p} -> ${res.status || res.error}`);
      assert.ok(!/"name"\s*:\s*"ajeito"/.test(res.body || ''), `${p} vazou package.json`);
    }
    assert.equal((await srv.health()).status, 200);
  });

  it('responde ao preflight OPTIONS com 204', async () => {
    const res = await request(srv.port, 'OPTIONS', '/apply', undefined, { Origin: 'http://localhost:3000' });
    assert.equal(res.status, 204);
  });
});

describe('Servidor — alvo de requisição malformado', () => {
  it('GET // (request-target com barras duplas) não derruba o processo', async () => {
    const srv = await startServer();
    try {
      await rawRequest(srv.port, 'GET // HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n');
      await new Promise((r) => setTimeout(r, 400));
      assert.equal(srv.isAlive(), true, `servidor morreu: ${srv.stderr().split('\n').slice(0, 6).join(' | ')}`);
      assert.equal((await srv.health()).status, 200);
    } finally {
      srv.stop();
    }
  });
});

describe('Servidor — segurança de origem e exposição de rede', () => {
  it('POST /shutdown vindo de uma origem não-local (página web externa) é recusado', async () => {
    const srv = await startServer();
    try {
      const res = await request(srv.port, 'POST', '/shutdown', undefined, { Origin: 'https://evil.example' });
      await new Promise((r) => setTimeout(r, 600));
      assert.ok(res.status >= 400 && res.status < 500, `shutdown aceito de origem externa (status ${res.status})`);
      assert.equal(srv.isAlive(), true, 'qualquer site na internet conseguiu encerrar o servidor local');
    } finally {
      srv.stop();
    }
  });

  it('POST /apply vindo de origem externa é recusado', async () => {
    const srv = await startServer();
    try {
      const res = await request(srv.port, 'POST', '/apply', JSON.stringify({ sessionId: 'evil', modifications: [] }), {
        'Content-Type': 'text/plain',
        Origin: 'https://evil.example',
      });
      assert.ok(res.status >= 400 && res.status < 500, `/apply aceito de origem externa (status ${res.status})`);
    } finally {
      srv.stop();
    }
  });

  it('CORS não devolve Access-Control-Allow-Origin: * para origem externa', async () => {
    const srv = await startServer();
    try {
      const res = await request(srv.port, 'OPTIONS', '/apply', undefined, { Origin: 'https://evil.example' });
      assert.notEqual(res.headers['access-control-allow-origin'], '*');
    } finally {
      srv.stop();
    }
  });

  it('por padrão (sem AJEITO_HOST) escuta apenas em loopback, não na rede local', async (t) => {
    const lan = Object.values(os.networkInterfaces())
      .flat()
      .find((i) => i && i.family === 'IPv4' && !i.internal);
    if (!lan) return t.skip('sem interface de rede externa');
    const srv = await startServer({ host: null });
    try {
      const res = await request(srv.port, 'GET', '/health', undefined, {}, lan.address);
      assert.ok(res.error, `servidor acessível em ${lan.address}:${srv.port} (HOST padrão 0.0.0.0 expõe /apply e /shutdown na LAN)`);
    } finally {
      srv.stop();
    }
  });
});

describe('Servidor — /tailwind-config', () => {
  it('não mistura cores de famílias diferentes que compartilham o mesmo nome de tom (500)', async () => {
    const cwd = makeTmpDir('ajeito-tw-');
    write(
      cwd,
      'tailwind.config.js',
      `module.exports = { theme: { extend: { colors: {
        primary: { 500: '#111111' },
        secondary: { 500: '#222222' },
      } } } };\n`
    );
    const srv = await startServer({ cwd });
    try {
      const res = await request(srv.port, 'GET', '/tailwind-config');
      const data = JSON.parse(res.body);
      const serialized = JSON.stringify(data.customColors);
      assert.ok(serialized.includes('#111111') && serialized.includes('#222222'), `cores sobrescritas: ${serialized}`);
    } finally {
      srv.stop();
    }
  });

  it('ignora cores citadas em comentários do tailwind.config', async () => {
    const cwd = makeTmpDir('ajeito-tw-');
    write(
      cwd,
      'tailwind.config.js',
      `// antigo: old: '#abcdef',\nmodule.exports = { theme: { extend: { colors: { brand: '#123456' } } } };\n`
    );
    const srv = await startServer({ cwd });
    try {
      const data = JSON.parse((await request(srv.port, 'GET', '/tailwind-config')).body);
      assert.equal(data.customColors.brand, '#123456');
      assert.equal(data.customColors.old, undefined, 'cor comentada foi lida como token');
    } finally {
      srv.stop();
    }
  });

  it('sem tailwind.config devolve apenas a paleta oficial (22 famílias)', async () => {
    const srv = await startServer();
    try {
      const data = JSON.parse((await request(srv.port, 'GET', '/tokens')).body);
      assert.equal(data.ok, true);
      assert.equal(data.source, 'official-default');
      assert.equal(data.totalOfficialFamilies, 22);
      assert.equal(data.colors.custom, undefined);
    } finally {
      srv.stop();
    }
  });
});

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

describe('CLI — inject / clean / comandos', () => {
  let port;
  before(async () => {
    port = await freePort(); // porta sem servidor: `clean` pede shutdown em vão
  });

  const run = (cwd, ...args) =>
    spawnSync(process.execPath, [CLI_SCRIPT, ...args], {
      cwd,
      encoding: 'utf8',
      timeout: 20000,
      env: { ...process.env, AJEITO_PORT: String(port) },
    });

  it('inject em arquivo CRLF não mistura finais de linha (\\n solto)', () => {
    const dir = makeTmpDir('ajeito-cli-');
    write(dir, 'index.html', '<html>\r\n<body>\r\n<p>x</p>\r\n</body>\r\n</html>\r\n');
    const r = run(dir, 'inject');
    assert.equal(r.status, 0, r.stderr);
    const out = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    assert.ok(out.includes('data-ajeito'));
    assert.equal(/(?<!\r)\n/.test(out), false, `LF solto em arquivo CRLF: ${JSON.stringify(out)}`);
  });

  it('inject com alvo explícito inexistente falha em vez de injetar em outro arquivo', () => {
    const dir = makeTmpDir('ajeito-cli-');
    const original = '<html><body></body></html>';
    write(dir, 'index.html', original);
    const r = run(dir, 'inject', 'nao-existe.html');
    assert.notEqual(r.status, 0, 'alvo inexistente deveria ser erro');
    assert.equal(fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), original, 'arquivo diferente do pedido foi modificado');
  });

  it('inject é idempotente e clean restaura o arquivo byte a byte (BOM + CRLF)', () => {
    const dir = makeTmpDir('ajeito-cli-');
    const original = '﻿<html>\r\n<body>\r\n<p>olá</p>\r\n</body>\r\n</html>\r\n';
    const file = write(dir, 'index.html', original);
    assert.equal(run(dir, 'inject').status, 0);
    const once = fs.readFileSync(file, 'utf8');
    assert.equal(run(dir, 'inject').status, 0);
    assert.equal(fs.readFileSync(file, 'utf8'), once, 'segunda injeção duplicou a tag');
    assert.equal(once.charCodeAt(0), 0xfeff, 'BOM perdido');
    assert.equal(run(dir, 'clean').status, 0);
    assert.equal(fs.readFileSync(file, 'utf8'), original);
  });

  it('inject em HTML com <li> sem fechamento (HTML5 válido) funciona', () => {
    const dir = makeTmpDir('ajeito-cli-');
    write(dir, 'index.html', '<html><body><ul><li>a<li>b</ul></body></html>');
    const r = run(dir, 'inject');
    assert.equal(r.status, 0, `injeção bloqueada pelo validador AST:\n${r.stderr.slice(0, 300)}`);
  });

  it('inject em HTML com script inline contendo "a<b" funciona', () => {
    const dir = makeTmpDir('ajeito-cli-');
    write(dir, 'index.html', '<html><body><script>if (a<b) {}</script></body></html>');
    const r = run(dir, 'inject');
    assert.equal(r.status, 0, `injeção bloqueada pelo validador AST:\n${r.stderr.slice(0, 300)}`);
  });

  it('inject injeta antes do </body> real, não de um "</body>" dentro de comentário', () => {
    const dir = makeTmpDir('ajeito-cli-');
    const html = '<html><head><!-- legado: </body> --></head><body><p>x</p></body></html>';
    const file = write(dir, 'index.html', html);
    const r = run(dir, 'inject');
    assert.equal(r.status, 0, r.stderr.slice(0, 300));
    const out = fs.readFileSync(file, 'utf8');
    assert.ok(out.indexOf('data-ajeito') > out.indexOf('<body>'), 'tag injetada dentro de comentário/<head> (nunca executa)');
  });

  it('comando desconhecido sai com código diferente de zero', () => {
    const dir = makeTmpDir('ajeito-cli-');
    const r = run(dir, 'comando-que-nao-existe');
    assert.notEqual(r.status, 0, 'typo em subcomando retornou sucesso (imprime ajuda com exit 0)');
  });

  it('emit valida argumentos antes de tocar no servidor', () => {
    const dir = makeTmpDir('ajeito-cli-');
    assert.equal(run(dir, 'emit').status, 1);
    assert.equal(run(dir, 'emit', 'x', '--target', 'zzz').status, 1);
    assert.equal(run(dir, 'emit', 'x', '--data', '{bad').status, 1);
  });

  it('check-ast --content com arquivos posicionais também valida os arquivos', () => {
    const dir = makeTmpDir('ajeito-cli-');
    write(dir, 'quebrado.tsx', 'export const A = () => <div>;\n');
    const r = run(dir, 'check-ast', '--content', 'const a = 1;', '--file', 'x.ts', 'quebrado.tsx');
    assert.notEqual(r.status, 0, 'arquivo inválido foi ignorado silenciosamente quando --content estava presente');
  });

  it('check-ast em arquivo inexistente falha com código 1', () => {
    const dir = makeTmpDir('ajeito-cli-');
    assert.equal(run(dir, 'check-ast', 'nao-existe.tsx').status, 1);
  });

  it('safe-write bloqueia sintaxe inválida e preserva o arquivo', () => {
    const dir = makeTmpDir('ajeito-cli-');
    const file = write(dir, 'a.tsx', 'export const A = () => <div/>;\n');
    const r = run(dir, 'safe-write', 'a.tsx', 'export const A = () => <div>;');
    assert.equal(r.status, 1);
    assert.equal(fs.readFileSync(file, 'utf8'), 'export const A = () => <div/>;\n');
  });

  it('safe-write aceita conteúdo que começa com "-" passado como posicional', () => {
    const dir = makeTmpDir('ajeito-cli-');
    const r = run(dir, 'safe-write', 'notas.ts', '-1;\n-2;');
    assert.equal(r.status, 0, r.stderr.slice(0, 200));
    assert.equal(fs.readFileSync(path.join(dir, 'notas.ts'), 'utf8'), '-1;\n-2;');
  });
});
