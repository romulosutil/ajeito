import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPureModule } from './helpers/ts-modules.mjs';
import { fiberBundleDeps } from './helpers/fiber-bundle-deps.mjs';
import path from 'node:path';
import os from 'node:os';
import { execSync as rawExecSync } from 'node:child_process';
import net from 'node:net';

const CLI_PATH = path.resolve('scripts/ajeito-cli.mjs');
const PROTOTYPE_DIR = path.resolve('prototype');
const INDEX_HTML = path.join(PROTOTYPE_DIR, 'index.html');
const DS_HTML = path.join(PROTOTYPE_DIR, 'design-system.html');
const prototypeRequired = { skip: !fs.existsSync(PROTOTYPE_DIR) && 'protótipo local ausente neste checkout' };
const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');

// Regressão (QA 1.16.4): `ajeito-cli clean` faz POST /shutdown na porta configurada.
// Sem isolar a porta, cada `npm test` derrubava o Ajeito Server do usuário em :4747.
const ISOLATED_PORT = await new Promise((resolve, reject) => {
  const srv = net.createServer();
  srv.once('error', reject);
  srv.listen(0, '127.0.0.1', () => {
    const { port } = srv.address();
    srv.close(() => resolve(port));
  });
});
const CLI_ENV = { ...process.env, AJEITO_PORT: String(ISOLATED_PORT) };
const execSync = (cmd, opts = {}) => rawExecSync(cmd, { ...opts, env: { ...CLI_ENV, ...(opts.env || {}) } });

describe('QA Suite — Prototype (TaxShield) & Ajeito Skill Interoperability', () => {

  describe('1. Integridade de Recursos do Protótipo (HTML, CSS, JS, Fontes)', prototypeRequired, () => {
    it('verifica que todos os links CSS em prototype/index.html existem no disco', () => {
      const html = fs.readFileSync(INDEX_HTML, 'utf8');
      const cssMatches = Array.from(html.matchAll(/<link\s+[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["']/gi));
      assert.ok(cssMatches.length >= 5, 'Deve referenciar pelo menos 5 folhas de estilo');
      
      for (const match of cssMatches) {
        const href = match[1];
        const fullPath = path.resolve(PROTOTYPE_DIR, href);
        assert.ok(fs.existsSync(fullPath), `Arquivo CSS referenciado não encontrado: ${href}`);
        const stat = fs.statSync(fullPath);
        assert.ok(stat.size > 0, `Arquivo CSS está vazio: ${href}`);
      }
    });

    it('verifica que todos os scripts JS em prototype/index.html existem no disco', () => {
      const html = fs.readFileSync(INDEX_HTML, 'utf8');
      const jsMatches = Array.from(html.matchAll(/<script\s+[^>]*src=["']([^"']+)["']/gi));
      assert.ok(jsMatches.length >= 5, 'Deve referenciar pelo menos 5 scripts');

      for (const match of jsMatches) {
        const src = match[1];
        if (src.startsWith('http')) continue; // ignora tags externas injetadas
        const fullPath = path.resolve(PROTOTYPE_DIR, src);
        assert.ok(fs.existsSync(fullPath), `Arquivo JS referenciado não encontrado: ${src}`);
        const stat = fs.statSync(fullPath);
        assert.ok(stat.size > 0, `Arquivo JS está vazio: ${src}`);
      }
    });

    it('verifica que todas as fontes pré-carregadas existem na pasta fonts/', () => {
      const html = fs.readFileSync(INDEX_HTML, 'utf8');
      const linkTags = Array.from(html.matchAll(/<link\s+([^>]+)>/gi));
      const fontHrefs = linkTags
        .filter((m) => m[1].includes('as="font"') || m[1].includes("as='font'"))
        .map((m) => {
          const hrefMatch = m[1].match(/href=["']([^"']+)["']/i);
          return hrefMatch ? hrefMatch[1] : null;
        })
        .filter(Boolean);
      assert.ok(fontHrefs.length >= 2, 'Deve ter pelo menos 2 fontes pré-carregadas');

      for (const href of fontHrefs) {
        const fullPath = path.resolve(PROTOTYPE_DIR, href);
        assert.ok(fs.existsSync(fullPath), `Fonte referenciada não encontrada: ${href}`);
      }
    });

    it('valida que prototype/design-system.html referencia tokens e components sem erro', () => {
      const html = fs.readFileSync(DS_HTML, 'utf8');
      assert.ok(html.includes('css/tokens.css'), 'Design system deve incluir css/tokens.css');
      assert.ok(html.includes('css/components.css'), 'Design system deve incluir css/components.css');
      assert.ok(fs.existsSync(path.join(PROTOTYPE_DIR, 'css', 'tokens.css')));
      assert.ok(fs.existsSync(path.join(PROTOTYPE_DIR, 'css', 'components.css')));
    });
  });

  describe('2. Validação Semântica de Dados e Regras Fiscais do Protótipo', prototypeRequired, () => {
    it('valida integridade do catálogo de casos em data.js', () => {
      const dataContent = fs.readFileSync(path.join(PROTOTYPE_DIR, 'js', 'data.js'), 'utf8');
      
      // Avalia o script em contexto isolado com mock do window.TS
      const mockWindow = { TS: { data: {} } };
      const runFn = new Function('window', dataContent);
      runFn(mockWindow);

      const data = mockWindow.TS.data;
      assert.ok(data.COMPANY, 'Deve definir COMPANY');
      assert.ok(data.RATES_2026, 'Deve definir RATES_2026');
      assert.equal(data.RATES_2026.pIBSUF, 0.1);
      assert.equal(data.RATES_2026.pCBS, 0.9);
      assert.ok(Array.isArray(data.CASES), 'CASES deve ser um array');
      assert.ok(data.CASES.length >= 3, 'Deve conter múltiplos casos de teste');

      for (const c of data.CASES) {
        assert.ok(c.id, 'Caso deve possuir id');
        assert.ok(c.title, `Caso ${c.id} deve possuir title`);
        assert.ok(Array.isArray(c.lanes), `Caso ${c.id} deve possuir lanes`);
        assert.ok(['parada', 'autorizada', 'suspensa', 'cadastro'].includes(c.bucket), `Caso ${c.id} tem bucket inválido`);
      }
    });
  });

  describe('3. Orquestração CLI Ajeito no Subdiretório do Protótipo (inject / clean)', () => {
    const tempRoot = path.resolve(os.tmpdir());
    let workdir;
    let indexFile;
    const run = (args) => execSync(`node "${CLI_PATH}" ${args}`, { encoding: 'utf8', cwd: workdir });

    before(() => {
      workdir = fs.mkdtempSync(path.join(tempRoot, 'ajeito-prototype-qa-'));
      const prototypeDir = path.join(workdir, 'prototype');
      fs.mkdirSync(prototypeDir);
      indexFile = path.join(prototypeDir, 'index.html');
      fs.copyFileSync('demo.html', indexFile);
    });

    after(() => {
      if (!workdir) return;
      assert.equal(path.dirname(path.resolve(workdir)), tempRoot);
      fs.rmSync(workdir, { recursive: true, force: true, maxRetries: 3 });
    });

    it('injeta com sucesso passando o caminho prototype/index.html diretamente', () => {
      const output = run('inject prototype/index.html');
      assert.ok(output.includes('Canvas do Ajeito injetado com sucesso'));

      const html = fs.readFileSync(indexFile, 'utf8');
      assert.ok(html.includes('data-ajeito="true"'));
      assert.ok(html.includes('/ajeito-canvas.js'));
    });

    it('mantém idempotência se tentar injetar novamente no prototype/index.html', () => {
      const output = run('inject prototype/index.html');
      assert.ok(output.includes('já está presente'));
    });

    it('remove completamente a tag via clean sem deixar vestígios no arquivo', () => {
      const output = run('clean');
      assert.ok(output.includes('Tag do Ajeito removida de: prototype') || output.includes('removida'));

      const html = fs.readFileSync(indexFile, 'utf8');
      assert.ok(!html.includes('data-ajeito'));
      assert.ok(!html.includes('ajeito-canvas.js'));
    });

    it('injeta automaticamente no subdiretório prototype/index.html quando executado da raiz sem argumentos', () => {
      const output = run('inject');
      assert.ok(output.includes('prototype') && output.includes('injetado com sucesso'));

      const html = fs.readFileSync(indexFile, 'utf8');
      assert.ok(html.includes('data-ajeito="true"'));

      // Limpa ao final do teste
      run('clean');
      const cleanHtml = fs.readFileSync(indexFile, 'utf8');
      assert.ok(!cleanHtml.includes('data-ajeito'));
    });
  });

  describe('4. Interoperabilidade da Skill com Elementos Puros de UI do Protótipo', () => {
    const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');

    // Extrai detectComponentBehaviors do bundle
    const detectBehaviorsMatch = bundleContent.match(/function detectComponentBehaviors\(el, startFiber\) \{[\s\S]*?\n  \}/);
    const NATIVE_TAGS_MATCH = bundleContent.match(/const NATIVE_INTERACTIVE_TAGS = new Set\(\[[\s\S]*?\]\);/);
    const ARIA_ROLES_MATCH = bundleContent.match(/const INTERACTIVE_ARIA_ROLES = new Set\(\[[\s\S]*?\]\);/);
    const EVENT_HANDLERS_MATCH = bundleContent.match(/const KNOWN_EVENT_HANDLERS = \[[\s\S]*?\];/);

    const detectComponentBehaviors = new Function(
      `${NATIVE_TAGS_MATCH[0]};
       ${ARIA_ROLES_MATCH[0]};
       ${fiberBundleDeps(bundleContent)};
       function findReactFiberOnElement() { return null; }
       ${detectBehaviorsMatch[0]};
       return detectComponentBehaviors;`
    )();

    it('detecta corretamente chips e botões com atributos de dados do TaxShield como interativos', () => {
      // Simula <button class="base-chip" type="button" data-base data-seen="false">
      const baseChipEl = {
        tagName: 'BUTTON',
        className: 'base-chip',
        getAttribute: (attr) => (attr === 'data-seen' ? 'false' : null),
        hasAttribute: (attr) => attr === 'data-base' || attr === 'data-seen',
      };

      const result = detectComponentBehaviors(baseChipEl);
      assert.equal(result.hasBehaviors, true);
      assert.equal(result.isInteractive, true);
      assert.ok(result.types.includes('clickable'));
    });

    it('detecta gaveta com atributo data-open="true" como estado aberto', () => {
      // Simula <aside class="drawer" data-open="true" role="dialog">
      const drawerEl = {
        tagName: 'ASIDE',
        className: 'drawer',
        getAttribute: (attr) => (attr === 'data-open' ? 'true' : attr === 'role' ? 'dialog' : null),
        hasAttribute: (attr) => attr === 'data-open' || attr === 'role',
      };

      const result = detectComponentBehaviors(drawerEl);
      assert.equal(result.hasBehaviors, true);
      assert.ok(result.detectedStates.includes('data-open'));
      assert.ok(result.cssImpactNotes.some((n) => n.includes('data-open')));
    });

    it('detecta abas e filtros com aria-current="location" ou aria-selected="true"', () => {
      // Simula item de navegação do trilho <a class="rail-btn" aria-current="page">
      const railTab = {
        tagName: 'A',
        className: 'rail-btn',
        getAttribute: (attr) => (attr === 'aria-current' ? 'page' : attr === 'href' ? '#rejeicoes' : null),
        hasAttribute: (attr) => attr === 'aria-current' || attr === 'href',
      };

      const result = detectComponentBehaviors(railTab);
      assert.equal(result.hasBehaviors, true);
      assert.equal(result.isInteractive, true);
      assert.ok(result.types.includes('clickable'));
    });

    it('detecta dialog nativo ou role="dialog" como elemento colapsível e focável', () => {
      const dialogEl = {
        tagName: 'DIALOG',
        className: 'modal-dialog',
        getAttribute: (attr) => (attr === 'role' ? 'dialog' : null),
        hasAttribute: (attr) => attr === 'open',
      };
      const result = detectComponentBehaviors(dialogEl);
      assert.equal(result.hasBehaviors, true);
      assert.ok(result.types.includes('collapsible'));
      assert.ok(result.types.includes('focusable'));
    });
  });

  describe('5. Auditoria de Acessibilidade WCAG nos Tokens do Protótipo', () => {
    function relLum(r, g, b) {
      const [rs, gs, bs] = [r, g, b].map((c) => {
        c = c / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
    }

    function hexToRgb(hex) {
      hex = hex.replace('#', '');
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
      ];
    }

    function calcContrast(hex1, hex2) {
      const l1 = relLum(...hexToRgb(hex1));
      const l2 = relLum(...hexToRgb(hex2));
      return Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100;
    }

    it('garante que a tinta principal (--ink-950) sobre o fundo (--sheet) atinge WCAG AAA (> 7.0:1)', () => {
      const ratio = calcContrast('#0b2a22', '#fafcfa');
      assert.ok(ratio >= 7.0, `Esperado AAA (>= 7.0), obtido ${ratio}`);
    });

    it('garante que a caneta azul (--pen) sobre o fundo atinge WCAG AA (> 4.5:1)', () => {
      const ratio = calcContrast('#2340c8', '#fafcfa');
      assert.ok(ratio >= 4.5, `Esperado AA (>= 4.5), obtido ${ratio}`);
    });

    it('garante que o vermelho de rejeição (--deny) sobre o fundo atinge WCAG AA (> 4.5:1)', () => {
      const ratio = calcContrast('#b3261e', '#fafcfa');
      assert.ok(ratio >= 4.5, `Esperado AA (>= 4.5), obtido ${ratio}`);
    });

    it('identifica que --warn-mark (#e9a23b) requer atenção consultiva de contraste (< 4.5:1)', () => {
      const ratio = calcContrast('#e9a23b', '#fafcfa');
      // Identificado no teste de QA: 2.1:1 falha para texto normal, devendo ser usado apenas como marca gráfica
      assert.ok(ratio < 4.5, 'warn-mark deve ser detectado como abaixo de 4.5:1 para orientar o agente');
    });

    it('auto-corrige --warn-mark (#e9a23b) para atingir WCAG AA (>= 4.5:1) mantendo a identidade visual', async () => {
      const calcAutoFixMatch = bundleContent.match(/static calculateAutoFixColor\([^)]*\) \{[\s\S]*?\n    \}/);
      const rgbToHexMatch = bundleContent.match(/static rgbToHex\(r, g, b\) \{[\s\S]*?\n    \}/);
      const relativeLuminanceMatch = bundleContent.match(/static relativeLuminance\(r, g, b\) \{[\s\S]*?\n    \}/);
      const rgbToHslMatch = bundleContent.match(/static rgbToHsl\(r, g, b\) \{[\s\S]*?\n    \}/);
      const hslToRgbMatch = bundleContent.match(/static hslToRgb\(h, s, l\) \{[\s\S]*?\n    \}/);

      // parseCssColorToRgb vive no módulo puro tailwind-colors.ts (o método estático só delega)
      const { parseCssColorToRgb } = await loadPureModule('src-canvas/core/tailwind-colors.ts');
      const rgbToHex = new Function(`${rgbToHexMatch[0].replace('static rgbToHex', 'function rgbToHex')}; return rgbToHex;`)();
      const relativeLuminance = new Function(`${relativeLuminanceMatch[0].replace('static relativeLuminance', 'function relativeLuminance')}; return relativeLuminance;`)();
      const rgbToHsl = new Function(`${rgbToHslMatch[0].replace('static rgbToHsl', 'function rgbToHsl')}; return rgbToHsl;`)();
      const hslToRgb = new Function(`${hslToRgbMatch[0].replace('static hslToRgb', 'function hslToRgb')}; return hslToRgb;`)();

      const calculateAutoFixColor = new Function(
        'SessionStoreContrast',
        `${calcAutoFixMatch[0].replace(/static calculateAutoFixColor\([^)]*\)/, 'function calculateAutoFixColor(fgHex, backgroundHexes, targetRatio = 4.5, isLargeText = false)')}; return calculateAutoFixColor;`
      )({ parseCssColorToRgb, rgbToHex, relativeLuminance, rgbToHsl, hslToRgb });

      const autoFix = calculateAutoFixColor('#e9a23b', '#fafcfa', 4.5);
      assert.ok(autoFix.achievedRatio >= 4.5, `Esperado >= 4.5:1, obtido ${autoFix.achievedRatio}`);
      const fixedRatio = calcContrast(autoFix.autoFixHex, '#fafcfa');
      assert.ok(fixedRatio >= 4.5, `Cor corrigida ${autoFix.autoFixHex} atinge ${fixedRatio}:1`);
    });
  });

  describe('6. Resolução Semântica e Interoperabilidade com HTML/CSS Puro do Protótipo', () => {
    it('garante que elementos sem id recebam fallback semântico composto por tag e classe principal', () => {
      function resolveFallback(el) {
        const tag = el.tagName ? el.tagName.toLowerCase() : 'element';
        const firstClass = typeof el.className === 'string' && el.className.trim()
          ? el.className.trim().split(/\s+/).find((c) => !c.startsWith('ajeito-') && /^[a-zA-Z0-9_-]+$/.test(c))
          : null;
        return el.id ? `#${el.id}` : firstClass ? `${tag}.${firstClass}` : tag === 'button' ? 'Button' : tag;
      }

      assert.equal(resolveFallback({ tagName: 'BUTTON', className: 'btn btn--primary' }), 'button.btn');
      assert.equal(resolveFallback({ tagName: 'ASIDE', className: 'drawer' }), 'aside.drawer');
      assert.equal(resolveFallback({ tagName: 'A', className: 'rail-btn' }), 'a.rail-btn');
      assert.equal(resolveFallback({ id: 'app', tagName: 'DIV' }), '#app');
      assert.equal(resolveFallback({ tagName: 'DIV', className: '' }), 'div');
    });

    it('valida que o protótipo possui tokens de cores e espaçamento CSS utilizáveis pelo Ajeito', prototypeRequired, () => {
      const tokensContent = fs.readFileSync(path.join(PROTOTYPE_DIR, 'css', 'tokens.css'), 'utf8');
      assert.ok(tokensContent.includes('--pen: #2340c8'), 'Token --pen deve existir');
      assert.ok(tokensContent.includes('--sheet: #fafcfa'), 'Token --sheet deve existir');
      assert.ok(tokensContent.includes('--s-4: 16px'), 'Token de espaçamento --s-4 deve existir');
      assert.ok(tokensContent.includes('--r-2: 4px'), 'Token de raio --r-2 deve existir');
    });
  });
});
