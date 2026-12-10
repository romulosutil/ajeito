import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import {
  buildDependencyGraph,
  compactStrippedCode,
  compactJs,
  minifyCss,
  stripTypes,
  transformModuleCode,
  collapseDeclarationSignatures,
  bundle,
  needsRebuild,
  computeSourceHash,
} from '../scripts/ajeito-bundler.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ENTRY = path.join(ROOT, 'src-canvas', 'index.ts');

const tmpDirs = [];
function makeTmpDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-bundler-'));
  tmpDirs.push(dir);
  return dir;
}

after(() => {
  for (const dir of tmpDirs) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {}
  }
});

describe('Ajeito Bundler — grafo de dependências', () => {
  it('ordena schema.ts primeiro, index.ts por último e sem duplicatas', () => {
    const order = buildDependencyGraph(ENTRY);
    assert.ok(order.length > 3, 'grafo deve conter vários módulos');
    assert.ok(order[0].endsWith('schema.ts'), `primeiro módulo deveria ser schema.ts, veio ${order[0]}`);
    assert.equal(path.resolve(order[order.length - 1]), path.resolve(ENTRY));
    assert.equal(new Set(order).size, order.length, 'não pode haver módulos duplicados');
  });

  it('respeita a ordem topológica (dependências antes de dependentes) em um grafo sintético', () => {
    const dir = makeTmpDir();
    fs.mkdirSync(path.join(dir, 'types'));
    fs.writeFileSync(path.join(dir, 'types', 'schema.ts'), 'export interface A { x: number }\n');
    fs.writeFileSync(path.join(dir, 'b.ts'), "import type { A } from './types/schema';\nexport const b = 1;\n");
    fs.writeFileSync(path.join(dir, 'c.ts'), "import { b } from './b';\nexport const c = b + 1;\n");
    fs.writeFileSync(
      path.join(dir, 'index.ts'),
      "import { c } from './c';\nimport { b } from './b';\nexport const total = b + c;\n"
    );

    const order = buildDependencyGraph(path.join(dir, 'index.ts')).map((f) => path.basename(f));
    assert.deepEqual(order, ['schema.ts', 'b.ts', 'c.ts', 'index.ts']);
  });
});

describe('Ajeito Bundler — remoção de tipos', () => {
  it('stripTypes remove anotações sem deixar buracos de espaços', () => {
    const src = 'function soma(a: number, b: number): number {\n  const r: number = a + b;\n  return r;\n}\n';
    const out = stripTypes(src);
    assert.ok(out.includes('function soma(a, b) {'), out);
    assert.ok(out.includes('const r = a + b;'), out);
    assert.doesNotMatch(out, /:\s*number/);
    assert.doesNotMatch(out, /\w {2,}[,)=]/, 'não deve sobrar sequência de espaços onde havia tipo');
    // continua sendo JS válido
    new vm.Script(out);
  });

  it('compactStrippedCode colapsa os espaços deixados pelo stripping posicional', () => {
    const original = 'let nome: string = "x";\nfn(a: Foo, b: Bar): void {}';
    const stripped = 'let nome         = "x";\nfn(a     , b     )       {}';
    assert.equal(original.length, stripped.length);
    const out = compactStrippedCode(original, stripped);
    assert.equal(out, 'let nome = "x";\nfn(a, b) {}');
  });

  it('compactStrippedCode devolve o stripped intacto se os tamanhos divergirem', () => {
    assert.equal(compactStrippedCode('abc', 'ab'), 'ab');
  });

  it('remove modificadores de acesso de classes', () => {
    const src = 'class A {\n  private nome: string = "x";\n  public get(): string { return this.nome; }\n}\n';
    const out = stripTypes(src);
    assert.doesNotMatch(out, /\bprivate\b|\bpublic\b|: string/);
    new vm.Script(out);
  });
});

describe('Ajeito Bundler — transformModuleCode', () => {
  it('remove import/export e colapsa assinaturas multilinha', () => {
    const src = [
      "import { Foo } from './foo';",
      "import type { Bar } from './bar';",
      "import './side-effect';",
      'export function f(',
      '  a: string,',
      '  b: number',
      '): void {',
      '  return;',
      '}',
      'export const X = 1;',
      'export class K {}',
      'export { f as g };',
      '',
    ].join('\n');

    const out = transformModuleCode(src, '/tmp/mod.ts');
    assert.doesNotMatch(out, /^\s*import\s/m);
    assert.doesNotMatch(out, /^\s*export\s/m);
    assert.ok(out.includes('function f(a, b) {'), out);
    assert.ok(out.includes('const X = 1;'));
    assert.ok(out.includes('class K {}'));
    new vm.Script(out);
  });

  it('collapseDeclarationSignatures não altera palavras-chave de controle', () => {
    const code = 'if (\n  a\n) {\n}\nfunction g(\n  x,\n  y,\n) {\n}';
    const out = collapseDeclarationSignatures(code);
    assert.ok(out.startsWith('if (\n  a\n) {'), out);
    assert.ok(out.includes('function g(x, y) {'), out);
  });
});

describe('Ajeito Bundler — bundle()', () => {
  it('produz o mesmo bundle com fontes em LF e CRLF', async () => {
    const entry = path.join(makeTmpDir(), 'main.ts');
    const source = 'export const width = 32;\n\nexport const height = 24;\n';
    fs.writeFileSync(entry, source);
    const lf = await bundle({ entry, write: false });
    fs.writeFileSync(entry, source.replaceAll('\n', '\r\n'));
    const crlf = await bundle({ entry, write: false });
    assert.equal(crlf.code, lf.code);
  });
  it('gera IIFE sintaticamente válido sem escrever em disco e usa cache na segunda chamada', async () => {
    const outPath = path.join(makeTmpDir(), 'nao-deve-existir.js');
    const first = await bundle({ write: false, output: outPath });
    assert.equal(first.cached, false);
    assert.ok(first.modulesCount > 3);
    assert.ok(first.size > 1000);
    assert.match(first.code, /^\/\*\*[\s\S]*?\*\/\s*\(function \(\) \{/);
    assert.ok(first.code.trimEnd().endsWith('})();'));
    assert.ok(first.code.includes('AjeitoCanvasApp'));
    assert.doesNotMatch(first.code, /^\s*import\s.+from\s/m);
    assert.doesNotMatch(first.code, /^\s*export\s+(class|function|const)\s/m);
    new vm.Script(first.code, { filename: 'bundle-test.js' });
    assert.equal(fs.existsSync(outPath), false, 'write:false não deve criar arquivo');

    const second = await bundle({ write: false, output: outPath });
    assert.equal(second.cached, true);
    assert.equal(second.code, first.code);
  });

  it('computeSourceHash é estável e retorna null para diretório inexistente', () => {
    const src = path.join(ROOT, 'src-canvas');
    assert.equal(computeSourceHash(src), computeSourceHash(src));
    assert.equal(computeSourceHash(path.join(makeTmpDir(), 'nada')), null);
  });

  it('gera bundle compactado sem banners MÓDULO, abaixo de 700 KB e com CSS do shadow-host minificado', async () => {
    const res = await bundle({ write: false });
    const size = Buffer.byteLength(res.code, 'utf8');
    assert.ok(size < 700 * 1024, `esperava bundle < 700 KB, obteve ${(size / 1024).toFixed(2)} KB`);
    assert.doesNotMatch(res.code, /MÓDULO:/);
    assert.match(res.code, /const BASE_STYLES = `\n:host\{/);
    assert.match(res.code, /calc\(100vw - 16px\)/);
  });
});

describe('Ajeito Bundler — compactação JS e minificação CSS', () => {
  it('compactJs remove comentários, linhas em branco e indentação preservando strings, templates e regex', () => {
    const src = [
      '  // comentário de linha',
      '  /* bloco',
      '     multilinha */',
      '  const url = "http://localhost:4747/*não-é-comentário*/";',
      '  const re = /foo\\/\\/bar\\/*baz*/g;',
      '  const tpl = `',
      '    linha 1',
      '',
      '    linha 2 ${/* inline */ 1 + 2}',
      '  `;',
      '  function f() {',
      '    return/*sep*/url;',
      '  }',
    ].join('\n');

    const out = compactJs(src);
    assert.doesNotMatch(out, /comentário de linha/);
    assert.doesNotMatch(out, /multilinha/);
    assert.ok(out.includes('"http://localhost:4747/*não-é-comentário*/"'));
    assert.ok(out.includes('/foo\\/\\/bar\\/*baz*/g'));
    assert.ok(out.includes('`\n    linha 1\n\n    linha 2 ${ 1 + 2}\n  `'));
    assert.ok(out.includes('return url;'));
    new vm.Script(out);
  });

  it('minifyCss remove comentários e whitespace preservando strings, calc(), custom properties e \\n inicial', () => {
    const css = `
      /* comentário de seção */
      :host {
        --ajeito-accent: #3b82f6;
        content: "a  :  b /* mantido */";
      }
      .ajeito-box > .item,
      .ajeito-box :hover {
        max-width: calc(100vw - 16px);
        margin: var(--ajeito-space-1) calc(-1 * var(--ajeito-space-1));
      }
    `;
    const out = minifyCss(css);
    assert.ok(out.startsWith('\n'), 'deve preservar o \\n inicial esperado por part.slice(1)');
    assert.doesNotMatch(out, /comentário de seção/);
    assert.ok(out.includes('content:"a  :  b /* mantido */";'));
    assert.ok(out.includes('max-width:calc(100vw - 16px);'));
    assert.ok(out.includes('calc(-1 * var(--ajeito-space-1))'));
    assert.ok(out.includes('.ajeito-box>.item,.ajeito-box :hover{'));
  });
});

describe('Ajeito Bundler — needsRebuild()', () => {
  it('true quando o bundle não existe', () => {
    const dir = makeTmpDir();
    const src = path.join(dir, 'src');
    fs.mkdirSync(src);
    fs.writeFileSync(path.join(src, 'a.ts'), 'export const a = 1;');
    assert.equal(needsRebuild(src, path.join(dir, 'out.js')), true);
  });

  it('false quando não há fontes mas o bundle existe (instalação sem src-canvas)', () => {
    const dir = makeTmpDir();
    const out = path.join(dir, 'out.js');
    fs.writeFileSync(out, '(function(){})();');
    assert.equal(needsRebuild(path.join(dir, 'sem-src'), out), false);
  });

  it('compara mtime: fonte mais nova => true, bundle mais novo => false', () => {
    const dir = makeTmpDir();
    const src = path.join(dir, 'src', 'core');
    fs.mkdirSync(src, { recursive: true });
    const srcFile = path.join(src, 'a.ts');
    const out = path.join(dir, 'out.js');
    fs.writeFileSync(srcFile, 'export const a = 1;');
    fs.writeFileSync(out, '(function(){})();');

    const old = new Date(Date.now() - 60_000);
    const recent = new Date();

    fs.utimesSync(srcFile, old, old);
    fs.utimesSync(out, recent, recent);
    assert.equal(needsRebuild(path.join(dir, 'src'), out), false);

    fs.utimesSync(out, old, old);
    fs.utimesSync(srcFile, recent, recent);
    assert.equal(needsRebuild(path.join(dir, 'src'), out), true);
  });

  it('ignora arquivos que não são .ts/.js/.css', () => {
    const dir = makeTmpDir();
    const src = path.join(dir, 'src');
    fs.mkdirSync(src);
    const out = path.join(dir, 'out.js');
    fs.writeFileSync(out, '(function(){})();');
    const old = new Date(Date.now() - 60_000);
    fs.utimesSync(out, old, old);
    fs.writeFileSync(path.join(src, 'README.md'), '# notas');
    assert.equal(needsRebuild(src, out), false);
  });
});
