import { readShadowHostSource } from './helpers/shadow-host-source.mjs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readFloatingHudSource } from './helpers/floating-hud-source.mjs';

const bundle = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const hudTs = readFloatingHudSource();
const hostTs = readShadowHostSource();

// Extrai do bundle o trecho puro (sem DOM) que vai de escapeHtml até antes de FloatingHUD
const start = bundle.indexOf('function escapeHtml(');
const end = bundle.indexOf('class FloatingHUD');
assert.ok(start > 0 && end > start, 'trecho de funções puras do Dev Mode deve existir no bundle');
const api = new Function(
  `${bundle.slice(start, end)}
   return { detectCssModuleClass, getCssModuleFileName, generateCssModuleRule, mergeTailwindClasses, generateJsxDiffSnippet, resolveCssModuleFileName };`
)();

const frame = (componentName = 'PricingCard', fileName = 'src/PricingCard.tsx') => ({
  componentName,
  fileName,
  atomicRole: 'molecule',
});
const el = (children = 0, text = 'Assinar') => ({ children: { length: children }, textContent: text });

const baseRecord = (over = {}) => ({
  tagName: 'button',
  originalClasses: 'px-4 py-2 bg-blue-500',
  selectorPath: 'main > button',
  ...over,
});

describe('Dev Mode — detecção de CSS Modules', () => {
  it('detecta padrões Next/Webpack, Vite e escopo genérico', () => {
    assert.deepEqual(api.detectCssModuleClass('Button_button__1a2b3'), { className: 'button', isExistingModule: true });
    assert.deepEqual(api.detectCssModuleClass('_card_1x8e2_1'), { className: 'card', isExistingModule: true });
    assert.deepEqual(api.detectCssModuleClass('hero_8f32a'), { className: 'hero', isExistingModule: true });
  });

  it('não confunde utilitários Tailwind com módulos e cai no fallback semântico', () => {
    const r = api.detectCssModuleClass('px-4 py-2 bg-blue-500', 'PricingCard', 'div');
    assert.deepEqual(r, { className: 'pricingCard', isExistingModule: false });
    assert.equal(api.detectCssModuleClass('', undefined, 'li').className, 'item');
    assert.equal(api.detectCssModuleClass('').className, 'root');
  });

  it('deriva o nome do arquivo .module.css (inclusive caminhos Windows)', () => {
    assert.equal(api.getCssModuleFileName('src/ui/Card.tsx'), 'Card.module.css');
    assert.equal(api.getCssModuleFileName('src\\ui\\Card.jsx'), 'Card.module.css');
    assert.equal(api.getCssModuleFileName(null, 'Hero'), 'Hero.module.css');
  });
});

describe('Dev Mode — resolução do arquivo .module.css (resolveCssModuleFileName)', () => {
  const fakeDoc = (sheets) => ({
    querySelectorAll: () => sheets.map(([id, css]) => ({ getAttribute: () => id, textContent: css })),
  });

  it('Vite dev: usa a folha <style data-vite-dev-id> que contém a classe (ignora o call-site main.jsx)', () => {
    const doc = fakeDoc([
      ['/src/Other.module.css', '._x_aaaaa_1{color:red}'],
      ['/src/PricingCard.module.css?t=123', '._card_9nrmg_1{padding:16px}'],
    ]);
    assert.equal(api.resolveCssModuleFileName('_card_9nrmg_1', 'src/main.jsx', 'PricingCard', doc), 'PricingCard.module.css');
  });

  it('Webpack/Next: usa o prefixo da classe (Foo_bar__hash -> Foo.module.css)', () => {
    assert.equal(api.resolveCssModuleFileName('Button_button__1a2b3', 'app/page.tsx', 'Home', fakeDoc([])), 'Button.module.css');
  });

  it('sem pistas: cai na heurística por fileName/componentName', () => {
    assert.equal(api.resolveCssModuleFileName('px-4', 'src/Card.tsx', 'Card', fakeDoc([])), 'Card.module.css');
    assert.equal(api.resolveCssModuleFileName('', null, 'Hero', fakeDoc([])), 'Hero.module.css');
  });
});

describe('Dev Mode — regra CSS Module (generateCssModuleRule)', () => {
  it('gera diff -/+ em kebab-case, nudge, dimensões e estados', () => {
    const rec = baseRecord({
      cascadeDiffs: {
        default: {
          backgroundColor: { before: '#3b82f6', after: '#10b981' },
          paddingTop: { before: '8px', after: '12px' },
          color: { before: '#fff', after: '#fff', isPreloaded: true },
        },
        hover: { backgroundColor: { before: '', after: '#059669' } },
      },
      geometryDiff: { nudgeOffset: { deltaX: 4, deltaY: -2 }, width: { before: '100px', after: '200px' } },
    });
    const r = api.generateCssModuleRule(rec, 'button');
    assert.equal(r.hasStyles, true);
    assert.match(r.rules, /^\.button \{/);
    assert.ok(r.diffLines.includes('-  background-color: #3b82f6;'));
    assert.ok(r.diffLines.includes('+  background-color: #10b981;'));
    assert.ok(r.diffLines.includes('+  padding-top: 12px;'));
    assert.ok(r.diffLines.includes('+  transform: translate(4px, -2px);'));
    assert.ok(r.diffLines.includes('+  width: 200px;'));
    assert.ok(r.diffLines.includes('.button:hover {'));
    assert.ok(r.diffLines.includes('+  background-color: #059669;'));
    // props pré-carregadas não entram
    assert.ok(!r.cleanCss.includes('color: #fff'));
    // CSS limpo para copiar não contém marcadores de diff
    assert.ok(!/^[-+]/m.test(r.cleanCss));
    assert.ok(r.cleanCss.includes('  background-color: #10b981;'));
  });

  it('sem alterações, retorna regra vazia com comentário e hasStyles=false', () => {
    const r = api.generateCssModuleRule(baseRecord(), 'button');
    assert.equal(r.hasStyles, false);
    assert.match(r.cleanCss, /Nenhuma propriedade base alterada/);
  });
});

describe('Dev Mode — merge de classes Tailwind', () => {
  it('substitui utilitários da mesma categoria e preserva o resto', () => {
    assert.equal(api.mergeTailwindClasses('px-4 py-2 bg-blue-500', ['bg-emerald-500']), 'px-4 py-2 bg-emerald-500');
    assert.equal(api.mergeTailwindClasses('', ['p-4', 'bg-red-500']), 'p-4 bg-red-500');
    assert.equal(api.mergeTailwindClasses('flex gap-2', ['hover:bg-red-500']), 'flex gap-2 hover:bg-red-500');
  });
});

describe('Dev Mode — Snippet com Diff JSX ao Vivo (generateJsxDiffSnippet)', () => {
  it('sem mudanças: mostra dica e o JSX base, hasChanges=false', () => {
    const r = api.generateJsxDiffSnippet(baseRecord(), frame(), 'tailwind', el());
    assert.equal(r.hasChanges, false);
    assert.match(r.rawDiff, /^\/\/ Nenhum diff ainda/);
    assert.ok(r.rawDiff.includes('<PricingCard className="px-4 py-2 bg-blue-500">'));
    assert.ok(r.formattedHtml.includes('ajeito-diff-line--hint'));
  });

  it('Tailwind: mostra -/+ no className com classes mescladas', () => {
    const rec = baseRecord({
      cascadeDiffs: { default: { backgroundColor: { before: '#3b82f6', after: '#10b981', tailwindIntent: 'bg-emerald-500' } } },
    });
    const r = api.generateJsxDiffSnippet(rec, frame(), 'tailwind', el());
    assert.equal(r.hasChanges, true);
    assert.ok(r.rawDiff.includes('- <PricingCard className="px-4 py-2 bg-blue-500">'));
    assert.ok(r.rawDiff.includes('+ <PricingCard className="px-4 py-2 bg-emerald-500">'));
    assert.ok(r.formattedHtml.includes('ajeito-diff-line--del'));
    assert.ok(r.formattedHtml.includes('ajeito-diff-line--add'));
  });

  it('CSS Modules: troca className por styles.<classe> e conta estilos como mudança', () => {
    const rec = baseRecord({
      cascadeDiffs: { default: { backgroundColor: { before: '#3b82f6', after: '#10b981', tailwindIntent: 'bg-emerald-500' } } },
    });
    const r = api.generateJsxDiffSnippet(rec, frame(), 'css-modules', el());
    assert.equal(r.hasChanges, true);
    assert.ok(r.rawDiff.includes('+ <PricingCard className={styles.pricingCard}>'));
  });

  it('CSS Modules já existente: tag permanece estável (contexto) e o diff vive no CSS', () => {
    const rec = baseRecord({
      originalClasses: 'Button_button__1a2b3',
      cascadeDiffs: { default: { backgroundColor: { before: '#000', after: '#111' } } },
    });
    const r = api.generateJsxDiffSnippet(rec, frame('Button', 'src/Button.tsx'), 'css-modules', el());
    assert.equal(r.hasChanges, true);
    assert.ok(r.rawDiff.includes('  <Button className={styles.button}>'));
    assert.ok(!/^- <Button/m.test(r.rawDiff));
    // avisa que o diff real está no arquivo .module.css
    assert.match(r.rawDiff, /^\/\/ className inalterado — mudanças em Button\.module\.css/);
    assert.ok(r.formattedHtml.includes('ajeito-diff-line--hint'));
  });

  it('arredonda valores medidos do navegador no diff CSS (13.3333px -> 13.33px)', () => {
    const rec = baseRecord({
      cascadeDiffs: { default: { fontSize: { before: '13.3333px', after: '18px' } } },
    });
    const r = api.generateCssModuleRule(rec, 'button');
    assert.ok(r.diffLines.includes('-  font-size: 13.33px;'));
    assert.ok(r.cleanCss.includes('  font-size: 18px;'));
  });

  it('fontFamily vira font-family (valor com aspas e vírgulas) no CSS Module e no diff JSX', () => {
    const stack = `"Inter Var", 'Helvetica Neue', system-ui, sans-serif`;
    const rec = baseRecord({
      cascadeDiffs: {
        default: { fontFamily: { before: 'Georgia, serif', after: stack, tailwindIntent: 'font-[Inter_Var,Helvetica_Neue,system-ui,sans-serif]' } },
        hover: { fontFamily: { before: '', after: '"Fira Code", monospace' } },
      },
    });
    const r = api.generateCssModuleRule(rec, 'button');
    assert.equal(r.hasStyles, true);
    assert.ok(r.diffLines.includes('-  font-family: Georgia, serif;'));
    assert.ok(r.diffLines.includes(`+  font-family: ${stack};`));
    assert.ok(r.cleanCss.includes(`  font-family: ${stack};`));
    assert.ok(r.cleanCss.includes('.button:hover {\n  font-family: "Fira Code", monospace;\n}'));
    assert.ok(!/fontFamily|font-Family/.test(r.cleanCss), 'sem camelCase vazando');

    const jsx = api.generateJsxDiffSnippet(rec, frame('Button', 'src/Button.tsx'), 'css-modules', el());
    assert.equal(jsx.hasChanges, true);
    assert.match(jsx.rawDiff, /^\+ <Button className=\{styles\.button\}>/m);
    // a intenção Tailwind (com vírgulas) chega ao diff do className
    const hudHtml = api.generateJsxDiffSnippet(rec, frame(), 'tailwind', el()).formattedHtml;
    assert.ok(hudHtml.includes('font-[Inter_Var,Helvetica_Neue,system-ui,sans-serif]'));
  });

  it('texto e reordenação de .map() entram no diff', () => {
    const rec = baseRecord({
      textDiff: { original: 'Assinar', current: 'Assinar agora' },
      layoutAction: { isMapList: true, previousIndex: 0, newIndex: 2, itemKey: 'pro' },
    });
    const r = api.generateJsxDiffSnippet(rec, frame(), 'tailwind', el());
    assert.equal(r.hasChanges, true);
    assert.ok(r.rawDiff.includes('-   Assinar'));
    assert.ok(r.rawDiff.includes('+   Assinar agora'));
    assert.match(r.rawDiff, /Item reordenado: #3 no array \.map\(\) \(key: "pro"\)/);
  });

  it('tags self-closing renderizam com " />" e HTML do diff é escapado', () => {
    const rec = baseRecord({
      tagName: 'input',
      originalClasses: 'w-full',
      cascadeDiffs: { default: { width: { before: '100%', after: '50%', tailwindIntent: 'w-1/2' } } },
    });
    const r = api.generateJsxDiffSnippet(rec, frame('Unknown', null), 'tailwind', el());
    assert.ok(r.rawDiff.includes('+ <input className="w-1/2" />'));
    assert.ok(r.formattedHtml.includes('&lt;input'));
    assert.ok(!r.formattedHtml.includes('<input'));
  });
});

describe('Dev Mode — integração no HUD (fonte, bundle e CSS)', () => {
  it('HUD expõe abas Tailwind/CSS Modules, badge LIVE, copiar JSX e copiar CSS', () => {
    for (const src of [hudTs, bundle]) {
      assert.ok(src.includes('data-dev-format="tailwind"'));
      assert.ok(src.includes('data-dev-format="css-modules"'));
      assert.ok(src.includes('ajeito-live-badge'));
      assert.ok(src.includes('id="ajeito-copy-jsx"'));
      assert.ok(src.includes('id="ajeito-copy-cssmodule"'));
      assert.ok(src.includes('id="ajeito-jsx-diff-preview"'));
      assert.ok(src.includes('id="ajeito-cssmodule-preview"'));
    }
  });

  it('seleciona automaticamente CSS Modules quando o elemento já usa módulo', () => {
    assert.match(hudTs, /isExistingModule\)\s*\{\s*this\.devModeFormat = 'css-modules'/);
  });

  it('Shadow DOM estiliza as linhas de diff (add/del/ctx/hint)', () => {
    for (const src of [hostTs, bundle]) {
      for (const cls of ['--add', '--del', '--ctx', '--hint']) {
        assert.ok(src.includes(`.ajeito-diff-line${cls}`), `falta .ajeito-diff-line${cls}`);
      }
      assert.ok(src.includes('.ajeito-diff-badge--modified'));
    }
  });
});

describe('Bundler — textos com " as " não podem ser corrompidos (regressão)', () => {
  it('preserva " as " em strings, templates e comentários e ainda remove casts TS', async () => {
    const { transformModuleCode } = await import('../scripts/ajeito-bundler.mjs');
    const src = [
      '// Higieniza as props do componente',
      'const msg = `Preserve as interpolações dinâmicas`;',
      'const n = (value as any).length;',
    ].join('\n');
    const out = transformModuleCode(src, 'x.ts');
    assert.ok(out.includes('Higieniza as props do componente'));
    assert.ok(out.includes('Preserve as interpolações dinâmicas'));
    assert.ok(!/\bas any\b/.test(out), 'cast TS deve ser removido');
  });

  it('o bundle gerado não contém textos truncados conhecidos', () => {
    assert.ok(bundle.includes('Preserve as interpolações dinâmicas JSX'));
    assert.ok(bundle.includes('Limpar todas as alterações e resetar sessão'));
    assert.ok(!bundle.includes('Preserveções'));
  });
});
