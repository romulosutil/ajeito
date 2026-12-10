import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execSync } from 'node:child_process';
import {
  validateJsxAst,
  validateCssAst,
  validateHtmlAst,
  validateVueAst,
  validateJsWithNodeCheck,
  validateJsWithNodeCheckAsync,
  validateSyntax,
  validateSyntaxAsync,
  validateFile,
  validateFileAsync,
  validateFilesAsync,
  safeWriteFile,
  formatCodeFrame,
  formatErrorReport,
} from '../scripts/ast-validator.mjs';

describe('Ajeito — Validação de Sintaxe AST e Gravação Segura (Fast-Path / Handoff)', () => {
  describe('1. Validador de Sintaxe JSX e TSX (React, Preact, Solid, Next.js)', () => {
    it('aprova componente TSX completo com hooks, props, classes Tailwind e fragmentos', () => {
      const code = `
import React, { useState } from 'react';
import { cn } from '@/lib/utils';

export interface CardProps {
  title: string;
  count?: number;
  highlighted?: boolean;
}

export function PricingCard({ title, count = 0, highlighted = false }: CardProps) {
  const [active, setActive] = useState<boolean>(false);
  const items = ['Pro', 'Enterprise'];

  return (
    <>
      <div className={cn("p-6 rounded-2xl border", highlighted && "border-blue-500")}>
        <h3 className="text-xl font-bold">{title} ({count})</h3>
        {/* Comentário JSX */}
        <ul className="mt-4 space-y-2">
          {items.map((it, idx) => (
            <li key={idx} className="text-sm text-slate-700">
              <span className="font-semibold">{it}</span>
            </li>
          ))}
        </ul>
        <button
          onClick={() => setActive(!active)}
          className={active ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-900"}
        >
          {active ? 'Ativo' : 'Selecionar'}
        </button>
        <input type="text" placeholder="Cupom" className="mt-2 border rounded" />
      </div>
    </>
  );
}
      `.trim();

      const res = validateJsxAst(code, 'PricingCard.tsx');
      assert.equal(res.valid, true);
      assert.equal(res.errors.length, 0);
    });

    it('identifica erro de tag incompatível (mismatched closing tag) com linha e coluna exatas', () => {
      const code = `
export function BrokenModal() {
  return (
    <div className="modal">
      <header>Título</header>
      <main>Conteúdo</main>
    </section>
  );
}
      `.trim();

      const res = validateJsxAst(code, 'BrokenModal.tsx');
      assert.equal(res.valid, false);
      assert.ok(res.errors.length > 0);
      const err = res.errors.find((e) => e.rule === 'ast/jsx-tag-mismatch');
      assert.ok(err, 'Deveria identificar regra ast/jsx-tag-mismatch');
      assert.ok(err.message.includes("esperado '</div>'"));
      assert.ok(err.message.includes("</section>"));
      assert.equal(err.line, 6);
    });

    it('identifica tag não fechada no final do arquivo (unclosed tag at EOF)', () => {
      const code = `
export function Unclosed() {
  return (
    <div className="container">
      <p>Texto
  );
}
      `.trim();

      const res = validateJsxAst(code, 'Unclosed.tsx');
      assert.equal(res.valid, false);
      const err = res.errors.find((e) => e.rule === 'ast/jsx-tag-unclosed');
      assert.ok(err);
      assert.ok(err.message.includes('<p>'));
    });

    it('identifica tag de fechamento inesperada sem abertura correspondente', () => {
      const code = `
export function StrayClose() {
  return (
    <div>
      <span>Texto</span>
    </div>
    </span>
  );
}
      `.trim();

      const res = validateJsxAst(code, 'StrayClose.tsx');
      assert.equal(res.valid, false);
      const err = res.errors.find((e) => e.rule === 'ast/jsx-tag-unexpected');
      assert.ok(err);
      assert.ok(err.message.includes('</span>'));
    });

    it('identifica delimitadores desbalanceados em expressões de atributos JSX', () => {
      const code = `
export function BadCallback() {
  return (
    <button onClick={() => console.log('clicado'}>
      Enviar
    </button>
  );
}
      `.trim();

      const res = validateJsxAst(code, 'BadCallback.tsx');
      assert.equal(res.valid, false);
      const err = res.errors.find((e) => e.rule === 'ast/delimiter-mismatch');
      assert.ok(err);
      assert.ok(err.message.includes('esperado fechamento'));
    });

    it('identifica string não fechada em atributo JSX', () => {
      const code = `
export function BadString() {
  return <button className="btn-primary>Clique</button>;
}
      `.trim();

      const res = validateJsxAst(code, 'BadString.tsx');
      assert.equal(res.valid, false);
      const err = res.errors.find((e) => e.rule === 'ast/jsx-attr-string-unclosed');
      assert.ok(err);
    });

    it('diferencia tipos genéricos TypeScript (interface, WeakSet, useState) de tags JSX', () => {
      const code = `
export interface Payload<T = any> {
  data: T;
}
const seen = new WeakSet<object>();
const numbers = new Array<number>(10);
const [open, setOpen] = useState<boolean>(false);
      `.trim();

      const res = validateJsxAst(code, 'Generics.ts');
      assert.equal(res.valid, true);
      assert.equal(res.errors.length, 0);
    });

    it('trata corretamente expressões regulares literais com barras e delimitadores internos', () => {
      const code = `
export function clean(str: string) {
  return str
    .replace(/^webpack:\\/\\/\\/(\\([^)]+\\)\\/)?/, '')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
      `.trim();

      const res = validateJsxAst(code, 'Regex.ts');
      assert.equal(res.valid, true);
      assert.equal(res.errors.length, 0);
    });
  });

  describe('2. Validador de Sintaxe CSS Puro e Design Tokens', () => {
    it('aprova CSS válido com tokens, regras, media queries e calc/var', () => {
      const css = `
:root {
  --pen: #2563eb;
  --radius-lg: 16px;
  --spacing-4: 1rem;
}

.card {
  background: var(--pen);
  border-radius: var(--radius-lg);
  padding: calc(var(--spacing-4) * 2);
  display: flex;
}

@media (max-width: 768px) {
  .card {
    flex-direction: column;
  }
}
      `.trim();

      const res = validateCssAst(css, 'tokens.css');
      assert.equal(res.valid, true);
      assert.equal(res.errors.length, 0);
    });

    it('identifica chave de fechamento ausente no CSS', () => {
      const css = `
.card {
  background: #fff;
  padding: 16px;

.button {
  color: blue;
}
      `.trim();

      const res = validateCssAst(css, 'broken.css');
      assert.equal(res.valid, false);
      const err = res.errors.find((e) => e.rule === 'ast/css-brace-unclosed');
      assert.ok(err);
      assert.equal(err.line, 1);
    });

    it('identifica parêntese não fechado em função var() ou calc()', () => {
      const css = `
.card {
  background: var(--primary;
  padding: 16px;
}
      `.trim();

      const res = validateCssAst(css, 'broken-var.css');
      assert.equal(res.valid, false);
      const err = res.errors.find((e) => e.rule === 'ast/css-paren-unclosed');
      assert.ok(err);
    });

    it('identifica declaração CSS com valor vazio antes do ponto-e-vírgula', () => {
      const css = `
.card {
  margin: ;
  color: #333;
}
      `.trim();

      const res = validateCssAst(css, 'empty-val.css');
      assert.equal(res.valid, false);
      const err = res.errors.find((e) => e.rule === 'ast/css-empty-value');
      assert.ok(err);
    });
  });

  describe('3. Validador de Sintaxe HTML5', () => {
    it('aprova documento HTML5 com doctype, comentários e tags void nativas', () => {
      const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <!-- Metatags e Estilos -->
  <meta charset="UTF-8">
  <link rel="stylesheet" href="styles.css">
  <title>App</title>
</head>
<body>
  <div id="root">
    <h1>Bem-vindo</h1>
    <input type="text" placeholder="Nome">
    <img src="avatar.png" alt="Avatar">
    <hr>
  </div>
</body>
</html>
      `.trim();

      const res = validateHtmlAst(html, 'index.html');
      assert.equal(res.valid, true);
      assert.equal(res.errors.length, 0);
    });

    it('identifica tags HTML aninhadas incorretamente', () => {
      const html = `
<div class="box">
  <p>Texto
</div>
</p>
      `.trim();

      const res = validateHtmlAst(html, 'bad-nesting.html');
      assert.equal(res.valid, false);
      const err = res.errors.find((e) => e.rule === 'ast/html-tag-mismatch');
      assert.ok(err);
      assert.ok(err.message.includes('esperado </p>'));
    });
  });

  describe('4. Validador de Componentes Vue SFC (.vue)', () => {
    it('aprova componente Vue completo com <template>, <script setup> e <style scoped>', () => {
      const vue = `
<template>
  <div class="pricing-card">
    <h2>{{ title }}</h2>
    <button @click="handleClick">Assinar</button>
  </div>
</template>

<script setup>
import { ref } from 'vue';
const title = ref('Plano Pro');
function handleClick() {
  console.log('Clicado');
}
</script>

<style scoped>
.pricing-card {
  padding: 16px;
  border-radius: 8px;
}
</style>
      `.trim();

      const res = validateVueAst(vue, 'Card.vue');
      assert.equal(res.valid, true);
      assert.equal(res.errors.length, 0);
    });

    it('detecta bloco <template> não fechado no Vue', () => {
      const vue = `
<template>
  <div>Sem fechamento
<script>
export default {};
</script>
      `.trim();

      const res = validateVueAst(vue, 'Broken.vue');
      assert.equal(res.valid, false);
      const err = res.errors.find((e) => e.rule === 'ast/vue-template-unclosed');
      assert.ok(err);
    });
  });

  describe('5. Roteador Universal e Gravação Segura em Disco (safeWriteFile)', () => {
    let tmpDir;

    before(() => {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-ast-test-'));
    });

    after(() => {
      if (fs.existsSync(tmpDir)) {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });

    it('BLOQUEIA a gravação no disco quando a sintaxe do arquivo for inválida', () => {
      const targetFile = path.join(tmpDir, 'BlockedComponent.tsx');
      const badContent = `
export function Blocked() {
  return (
    <div>
      <p>Erro grave
    </section>
  );
}
      `.trim();

      const writeResult = safeWriteFile(targetFile, badContent);

      assert.equal(writeResult.success, false);
      assert.equal(writeResult.blocked, true);
      assert.ok(writeResult.error);
      assert.ok(writeResult.formattedReport.includes('Gravação em disco BLOQUEADA'));
      assert.equal(fs.existsSync(targetFile), false, 'Arquivo corrompido NUNCA deve ser criado no disco');
    });

    it('PERMITE a gravação no disco quando a sintaxe AST for 100% válida', () => {
      const targetFile = path.join(tmpDir, 'SafeComponent.tsx');
      const validContent = `
export function SafeComponent() {
  return (
    <div className="p-4 bg-blue-600 text-white rounded-lg">
      <h2 className="font-bold">Validação AST Aprovada</h2>
    </div>
  );
}
      `.trim();

      const writeResult = safeWriteFile(targetFile, validContent);

      assert.equal(writeResult.success, true);
      assert.equal(writeResult.blocked, false);
      assert.ok(writeResult.bytesWritten > 0);
      assert.equal(fs.existsSync(targetFile), true, 'Arquivo válido deve existir no disco');
      assert.equal(fs.readFileSync(targetFile, 'utf8'), validContent);
    });

    it('gera backup (.bak) antes de sobrescrever arquivo existente quando solicitado', () => {
      const targetFile = path.join(tmpDir, 'OriginalComponent.tsx');
      const originalContent = 'export function Org() { return <div>Org</div>; }';
      fs.writeFileSync(targetFile, originalContent, 'utf8');

      const updatedContent = 'export function Org() { return <div className="p-8">Updated</div>; }';
      const writeResult = safeWriteFile(targetFile, updatedContent, { createBackup: true });

      assert.equal(writeResult.success, true);
      assert.equal(writeResult.backupCreated, true);
      assert.ok(fs.existsSync(`${targetFile}.bak`));
      assert.equal(fs.readFileSync(`${targetFile}.bak`, 'utf8'), originalContent);
      assert.equal(fs.readFileSync(targetFile, 'utf8'), updatedContent);
    });

    it('valida arquivo existente no disco através de validateFile', () => {
      const filePath = path.join(tmpDir, 'DiskTest.css');
      fs.writeFileSync(filePath, '.test { color: #fff; }', 'utf8');

      const res = validateFile(filePath);
      assert.equal(res.valid, true);
      assert.equal(res.language, 'css');
    });
  });

  describe('6. CLI Orchestration — Subcomandos check-ast e safe-write', () => {
    let tmpDir;

    before(() => {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-cli-ast-'));
    });

    after(() => {
      if (fs.existsSync(tmpDir)) {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });

    it('executa npx ajeito check-ast com código válido via --content e retorna código 0', () => {
      const out = execSync(
        `node scripts/ajeito-cli.mjs check-ast --file Sample.tsx --content "<div className='ok'><Button>Ok</Button></div>"`,
        { encoding: 'utf8' }
      );
      assert.ok(out.includes('✅ [Ajeito AST] Conteúdo sintaticamente válido'));
    });

    it('executa npx ajeito check-ast com código corrompido e bloqueia com código 1', () => {
      assert.throws(
        () => {
          execSync(
            `node scripts/ajeito-cli.mjs check-ast --file Bad.tsx --content "<div className='bad'><Button>Erro</div></Button>"`,
            { encoding: 'utf8', stdio: 'pipe' }
          );
        },
        (err) => {
          assert.equal(err.status, 1);
          assert.ok(err.stderr.includes('Gravação em disco BLOQUEADA') || err.stdout.includes('Gravação em disco BLOQUEADA'));
          return true;
        }
      );
    });

    it('executa npx ajeito safe-write com código válido e grava no disco', () => {
      const outPath = path.join(tmpDir, 'CliSafeWrite.tsx');
      const validCode = 'export function CliSafe() { return <h1>Test CLI</h1>; }';

      const out = execSync(
        `node scripts/ajeito-cli.mjs safe-write "${outPath}" "${validCode}"`,
        { encoding: 'utf8' }
      );

      assert.ok(out.includes('Arquivo gravado com sucesso após validação AST'));
      assert.ok(fs.existsSync(outPath));
      assert.equal(fs.readFileSync(outPath, 'utf8'), validCode);
    });

    it('executa npx ajeito safe-write com código inválido e impede gravação no disco', () => {
      const outPath = path.join(tmpDir, 'CliBlocked.tsx');
      const badCode = 'export function CliBad() { return <h1>Unclosed; }';

      assert.throws(
        () => {
          execSync(
            `node scripts/ajeito-cli.mjs safe-write "${outPath}" "${badCode}"`,
            { encoding: 'utf8', stdio: 'pipe' }
          );
        },
        (err) => {
          assert.equal(err.status, 1);
          assert.equal(fs.existsSync(outPath), false, 'Arquivo com erro de sintaxe não pode ser gravado');
          return true;
        }
      );
    });
  });

  describe('7. Validação Assíncrona de JavaScript (V8 CommonJS fast-path, ESM concorrente e cache)', () => {
    let tmpDir;

    before(() => {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-ast-async-'));
    });

    after(() => {
      if (fs.existsSync(tmpDir)) {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });

    it('valida .cjs com return no topo, with (sloppy mode) e shebang via vm.Script em memória', async () => {
      const cjsReturn = 'if (!process.argv[2]) return;\nmodule.exports = { ok: true };\n';
      const cjsWith = 'with (Math) { var r = PI * 2; }\nmodule.exports = r;\n';
      const cjsShebang = '#!/usr/bin/env node\nconst x = 1;\nmodule.exports = x;\n';

      for (const code of [cjsReturn, cjsWith, cjsShebang]) {
        const resAsync = await validateSyntaxAsync(code, path.join(tmpDir, 'mod.cjs'));
        const resSync = validateSyntax(code, path.join(tmpDir, 'mod.cjs'));
        assert.equal(resAsync.valid, true, JSON.stringify(resAsync.errors));
        assert.equal(resAsync.language, 'javascript');
        assert.equal(resSync.valid, true, JSON.stringify(resSync.errors));
      }

      // .cjs rejeita sintaxe ESM (import)
      const badCjs = await validateJsWithNodeCheckAsync("import fs from 'node:fs';\n", path.join(tmpDir, 'bad.cjs'));
      assert.equal(badCjs.valid, false);
      assert.equal(badCjs.errors[0].rule, 'ast/v8-syntax-error');
      assert.equal(badCjs.errors[0].line, 1);
      assert.equal(badCjs.errors[0].column, 1);
    });

    it('reporta linha e coluna exatas em erros CommonJS (subtraindo Module.wrapper[0] na linha 1)', async () => {
      const line1Err = 'const x = ;';
      const res1 = await validateSyntaxAsync(line1Err, path.join(tmpDir, 'err1.cjs'));
      assert.equal(res1.valid, false);
      assert.equal(res1.errors[0].rule, 'ast/v8-syntax-error');
      assert.equal(res1.errors[0].line, 1);
      assert.equal(res1.errors[0].column, 11);
      assert.ok(res1.errors[0].message.startsWith('SyntaxError:'));
      assert.ok(res1.errors[0].snippet.includes('const x = ;'));

      const line2Err = 'const ok = 1;\nconst y = ;';
      const res2 = await validateSyntaxAsync(line2Err, path.join(tmpDir, 'err2.cjs'));
      assert.equal(res2.valid, false);
      assert.equal(res2.errors[0].rule, 'ast/v8-syntax-error');
      assert.equal(res2.errors[0].line, 2);
      assert.equal(res2.errors[0].column, 11);
    });

    it('valida .mjs com import/export e top-level await de forma assíncrona', async () => {
      const esmCode = "import path from 'node:path';\nexport const val = await Promise.resolve(path.sep);\n";
      const res = await validateSyntaxAsync(esmCode, path.join(tmpDir, 'mod.mjs'));
      assert.equal(res.valid, true, JSON.stringify(res.errors));
      assert.equal(res.language, 'javascript');

      const badEsm = "export const a = 1;\nconst b = ;\n";
      const badRes = await validateSyntaxAsync(badEsm, path.join(tmpDir, 'bad.mjs'));
      assert.equal(badRes.valid, false);
      assert.equal(badRes.errors[0].rule, 'ast/v8-syntax-error');
      assert.equal(badRes.errors[0].line, 2);
      assert.ok(badRes.errors[0].message.startsWith('SyntaxError:'));
    });

    it('respeita package.json explícito (module vs commonjs) e invalida cache ao editar package.json', async () => {
      const pkgDir = path.join(tmpDir, 'pkg-cache-test');
      fs.mkdirSync(pkgDir, { recursive: true });
      const pkgFile = path.join(pkgDir, 'package.json');
      const jsFile = path.join(pkgDir, 'entry.js');

      const cjsOnlyCode = 'if (!process.argv[2]) return;\nmodule.exports = 42;\n';
      const esmOnlyCode = "export const answer = await Promise.resolve(42);\n";

      // 1. package.json com "type": "commonjs"
      fs.writeFileSync(pkgFile, JSON.stringify({ name: 'test-cjs', type: 'commonjs' }), 'utf8');
      fs.writeFileSync(jsFile, cjsOnlyCode, 'utf8');
      assert.equal((await validateFileAsync(jsFile)).valid, true);
      fs.writeFileSync(jsFile, esmOnlyCode, 'utf8');
      assert.equal((await validateFileAsync(jsFile)).valid, false);

      // 2. Edita package.json para "type": "module" -> deve invalidar cache imediatamente
      fs.writeFileSync(pkgFile, JSON.stringify({ name: 'test-esm', type: 'module' }, null, 2), 'utf8');
      assert.equal((await validateFileAsync(jsFile)).valid, true);
      fs.writeFileSync(jsFile, cjsOnlyCode, 'utf8');
      assert.equal((await validateFileAsync(jsFile)).valid, false);

      // 3. Remove "type" (modo ambíguo) -> aceita tanto CommonJS quanto ESM
      fs.writeFileSync(pkgFile, JSON.stringify({ name: 'test-ambiguous' }), 'utf8');
      assert.equal((await validateFileAsync(jsFile)).valid, true);
      fs.writeFileSync(jsFile, esmOnlyCode, 'utf8');
      assert.equal((await validateFileAsync(jsFile)).valid, true);
    });

    it('valida arquivos .js ambíguos (CommonJS e ESM) e reporta erros reais', async () => {
      const ambDir = path.join(tmpDir, 'ambiguous-dir');
      fs.mkdirSync(ambDir, { recursive: true });
      fs.writeFileSync(path.join(ambDir, 'package.json'), JSON.stringify({ name: 'amb' }), 'utf8');

      const cjsFile = path.join(ambDir, 'cjs.js');
      const esmFile = path.join(ambDir, 'esm.js');
      const badFile = path.join(ambDir, 'bad.js');

      fs.writeFileSync(cjsFile, 'const a = require("node:path");\nmodule.exports = a.sep;\n', 'utf8');
      fs.writeFileSync(esmFile, 'import path from "node:path";\nexport default path.sep;\n', 'utf8');
      fs.writeFileSync(badFile, 'const a = 1;\nconst b = ;\n', 'utf8');

      const results = await validateFilesAsync([cjsFile, esmFile, badFile, path.join(ambDir, 'missing.js')]);
      assert.equal(results.length, 4);
      assert.equal(results[0].valid, true);
      assert.equal(results[1].valid, true);
      assert.equal(results[2].valid, false);
      assert.equal(results[2].errors[0].rule, 'ast/v8-syntax-error');
      assert.equal(results[2].errors[0].line, 2);
      assert.equal(results[3].valid, false);
      assert.equal(results[3].errors[0].rule, 'fs/file-not-found');
    });

    it('mantém atraso de setTimeout(1ms) abaixo de 50ms ao validar 20 arquivos JS com validateFilesAsync', async () => {
      const batchDir = path.join(tmpDir, 'event-loop-batch');
      fs.mkdirSync(batchDir, { recursive: true });
      fs.writeFileSync(path.join(batchDir, 'package.json'), JSON.stringify({ name: 'batch' }), 'utf8');

      const files = [];
      for (let i = 0; i < 10; i++) {
        const cjs = path.join(batchDir, `cjs-${i}.js`);
        fs.writeFileSync(cjs, `const n = ${i};\nmodule.exports = () => n * 2;\n`, 'utf8');
        files.push(cjs);

        const mjs = path.join(batchDir, `esm-${i}.mjs`);
        fs.writeFileSync(mjs, `export const n = ${i};\nexport const val = await Promise.resolve(n);\n`, 'utf8');
        files.push(mjs);
      }

      let maxDelayMs = 0;
      let running = true;
      const scheduleTick = () => {
        const scheduledAt = performance.now();
        setTimeout(() => {
          const delay = performance.now() - scheduledAt - 1;
          if (delay > maxDelayMs) maxDelayMs = delay;
          if (running) scheduleTick();
        }, 1);
      };
      scheduleTick();

      const results = await validateFilesAsync(files);
      running = false;

      assert.equal(results.length, 20);
      assert.ok(results.every((r) => r.valid), 'Todos os 20 arquivos devem passar');
      assert.ok(
        maxDelayMs < 50,
        `Event loop bloqueou por ${maxDelayMs.toFixed(2)}ms (limite esperado < 50ms)`
      );
    });

    it('CLI check-ast preserva ordem determinística de saída para múltiplos arquivos', () => {
      const cliDir = path.join(tmpDir, 'cli-order');
      fs.mkdirSync(cliDir, { recursive: true });
      const f1 = path.join(cliDir, 'first.cjs');
      const f2 = path.join(cliDir, 'second.mjs');
      fs.writeFileSync(f1, 'module.exports = 1;\n', 'utf8');
      fs.writeFileSync(f2, 'export const x = 2;\n', 'utf8');

      const out = execSync(`node scripts/ajeito-cli.mjs check-ast "${f1}" "${f2}"`, { encoding: 'utf8' });
      const idx1 = out.indexOf(f1);
      const idx2 = out.indexOf(f2);
      assert.ok(idx1 !== -1 && idx2 !== -1 && idx1 < idx2, 'Saída deve preservar ordem dos arquivos');
    });
  });
});
