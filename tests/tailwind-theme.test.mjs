/**
 * Cores customizadas do projeto-alvo no canvas (executa o código REAL de `tailwind-colors.ts` e
 * `tailwind-theme.ts`, mais o SessionStore, em DOM falso):
 *  - registro/resolução de tokens (`bg-brand-500`, `text-primary`, alfa `/50`, chip de token);
 *  - Tailwind v4: leitura de `--color-*` das folhas same-origin + computed do <html>;
 *  - Tailwind v3: consumo de `GET /tailwind-theme` (fetch com falha silenciosa);
 *  - integração com o pré-carregamento de classes (tema que chega depois recalcula o snapshot).
 * O endpoint do servidor é testado em tests/tailwind-theme-endpoint.test.mjs.
 */
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { FakeEl, setupThemeStore } from './helpers/theme-store-harness.mjs';

let env;
let colors;
let theme;
let store;
let SessionStore;

function setup(opts) {
  env = setupThemeStore(opts);
  ({ colors, theme, store, SessionStore } = env);
}

describe('registro de cores custom (tailwind-colors)', () => {
  beforeEach(() => setup());

  it('aceita mapa plano e aninhado (DEFAULT vira a própria família) e resolve o token', () => {
    assert.equal(colors.setCustomTailwindColors('config', { 'brand-500': '#112233', brand: { 100: '#eeeeee', DEFAULT: '#223344', dark: { 900: '#000011' } } }), true);
    assert.equal(colors.resolveTailwindColor('brand-500'), '#112233');
    assert.equal(colors.resolveTailwindColor('brand'), '#223344');
    assert.equal(colors.resolveTailwindColor('brand-100'), '#eeeeee');
    assert.equal(colors.resolveTailwindColor('brand-dark-900'), '#000011');
    assert.equal(colors.resolveTailwindColor('brand-999'), null, 'token inexistente continua null');
  });

  it('sufixo de opacidade funciona com cor custom (hex e valores não-hex)', () => {
    colors.setCustomTailwindColors('config', { 'brand-500': '#102030', glass: 'rgb(10 20 30 / 0.5)' });
    assert.equal(colors.resolveTailwindColor('brand-500/50'), 'rgba(16, 32, 48, 0.5)');
    assert.equal(colors.resolveTailwindColor('brand-500/[.2]'), 'rgba(16, 32, 48, 0.2)');
    assert.equal(colors.resolveTailwindColor('glass'), 'rgb(10 20 30 / 0.5)', 'translúcida sem sufixo: valor literal');
    assert.match(colors.resolveTailwindColor('glass/50'), /^color-mix\(in srgb, rgb\(10 20 30 \/ 0\.5\) 50%, transparent\)$/);
  });

  it('cores não-hex opacas (oklch, hsl, rgb, nome CSS) são normalizadas para hex (permite casar o token)', () => {
    colors.setCustomTailwindColors('css', {
      a: 'oklch(0.7 0.15 250)',
      b: 'hsl(210 50% 40%)',
      c: 'rgb(1, 2, 3)',
      d: 'rebeccapurple',
    });
    for (const n of ['a', 'b', 'c', 'd']) assert.match(colors.resolveTailwindColor(n), /^#[0-9a-f]{6}$/, n);
    assert.equal(colors.resolveTailwindColor('c'), '#010203');
    assert.equal(colors.resolveTailwindColor('d'), '#663399');
    assert.equal(colors.findCustomTailwindToken('#010203'), 'c');
  });

  it('valores e nomes inválidos são descartados (var(), <alpha-value>, lixo, __proto__, white/black/transparent)', () => {
    const input = {
      ok: '#abc',
      viaVar: 'hsl(var(--primary))',
      alpha: 'rgb(var(--c) / <alpha-value>)',
      junk: 'not-a-color',
      empty: '',
      num: 42,
      fn: () => '#fff',
      arr: ['#fff', '#000'],
      'bad name': '#123456',
      [Array(71).join('x')]: '#123456',
      white: '#fefefe',
      black: '#010101',
      transparent: '#020202',
      currentColor: '#030303',
    };
    // JSON.parse cria "__proto__" como propriedade PRÓPRIA (num literal viraria o protótipo)
    Object.assign(input, JSON.parse('{"__proto__":"#123456"}'));
    colors.setCustomTailwindColors('config', input);
    assert.deepEqual(Object.keys(colors.getCustomTailwindColors()), ['ok']);
    assert.equal(colors.resolveTailwindColor('white'), '#ffffff');
    assert.equal(colors.resolveTailwindColor('black'), '#000000');
    assert.equal(colors.resolveTailwindColor('transparent'), 'transparent');
    assert.equal(({}).polluted, undefined);
  });

  it('o tema do projeto sobrepõe a paleta oficial; sem tema, a oficial segue valendo', () => {
    assert.equal(colors.resolveTailwindColor('blue-500'), '#3b82f6');
    colors.setCustomTailwindColors('css', { 'blue-500': '#0000ff' });
    assert.equal(colors.resolveTailwindColor('blue-500'), '#0000ff');
    assert.equal(colors.resolveTailwindColor('blue-600'), '#2563eb');
    colors.clearCustomTailwindColors();
    assert.equal(colors.resolveTailwindColor('blue-500'), '#3b82f6');
  });

  it('fontes independentes: "css" vence "config" no mesmo nome; limpar uma fonte não apaga a outra', () => {
    colors.setCustomTailwindColors('config', { brand: '#111111', only: '#222222' });
    colors.setCustomTailwindColors('css', { brand: '#333333' });
    assert.equal(colors.resolveTailwindColor('brand'), '#333333');
    assert.equal(colors.resolveTailwindColor('only'), '#222222');
    colors.setCustomTailwindColors('css', {});
    assert.equal(colors.resolveTailwindColor('brand'), '#111111');
  });

  it('versão só sobe quando o registro muda (base do invalidador de snapshot)', () => {
    const v0 = colors.getTailwindCustomVersion();
    assert.equal(colors.setCustomTailwindColors('css', { a: '#111111' }), true);
    const v1 = colors.getTailwindCustomVersion();
    assert.ok(v1 > v0);
    assert.equal(colors.setCustomTailwindColors('css', { a: '#111111' }), false);
    assert.equal(colors.getTailwindCustomVersion(), v1);
    assert.equal(colors.setCustomTailwindColors('css', { a: '#222222' }), true);
    assert.ok(colors.getTailwindCustomVersion() > v1);
    colors.clearCustomTailwindColors();
    assert.equal(colors.getCustomTailwindColors().a, undefined);
  });

  it('paleta agrupada: brand-500 -> família brand / tom 500; nomes sem hífen ficam fora da grade', () => {
    colors.setCustomTailwindColors('config', { 'brand-500': '#112233', 'brand-light': '#aabbcc', 'brand-dark-900': '#000011', primary: '#445566' });
    assert.deepEqual(colors.getCustomTailwindPalette(), {
      brand: { 500: '#112233', light: '#aabbcc' },
      'brand-dark': { 900: '#000011' },
    });
    const palette = SessionStore.getTailwindPalette();
    assert.equal(palette.brand['500'], '#112233');
    assert.equal(palette.blue['500'], '#3b82f6', 'famílias oficiais intactas');
    assert.ok(Object.keys(palette).indexOf('brand') > Object.keys(palette).indexOf('rose'), 'custom depois das oficiais');
    assert.equal(SessionStore.getCustomTailwindColors().primary, '#445566', 'nome sem hífen continua acessível');
  });

  it('getCustomTailwindFlatColors: só as opacas sem família/tom (primary, brand DEFAULT), para o grupo Projeto do HUD', () => {
    colors.setCustomTailwindColors('config', {
      primary: '#445566', brand: { DEFAULT: '#aa0000', 500: '#bb0000' }, 'brand-light': '#aabbcc', glass: 'rgb(10 20 30 / 0.5)',
    });
    assert.deepEqual(SessionStore.getCustomTailwindFlatColors(), { brand: '#aa0000', primary: '#445566' });
    colors.clearCustomTailwindColors();
    assert.deepEqual(SessionStore.getCustomTailwindFlatColors(), {});
  });

  it('sem tema, getTailwindPalette devolve só as 22 famílias oficiais', () => {
    assert.equal(Object.keys(SessionStore.getTailwindPalette()).length, 22);
  });

  it('datalist do seletor de cor inclui os tokens custom', () => {
    colors.setCustomTailwindColors('config', { 'brand-500': '#112233', glass: 'rgb(10 20 30 / 0.5)' });
    const html = SessionStore.generateTailwindColorDatalistHtml('ajeito-tailwind-palette');
    assert.match(html, /<option value="#112233">brand-500<\/option>/);
    assert.doesNotMatch(html, /glass/, 'translúcida não tem hex para o <input type=color>');
    assert.match(html, /<option value="#3b82f6">blue-500<\/option>/);
  });

  it('findTailwindToken: token custom tem prioridade e traz família/tom', () => {
    colors.setCustomTailwindColors('config', { 'brand-500': '#123456', 'ocean-blue': '#3b82f6' });
    assert.deepEqual(SessionStore.findTailwindToken('#123456'), { family: 'brand', shade: '500', token: 'brand-500', hex: '#123456' });
    assert.equal(SessionStore.findTailwindToken('#3B82F6').token, 'ocean-blue', 'cor igual à oficial: vale o nome do projeto');
    assert.equal(SessionStore.findTailwindToken('#ef4444').token, 'red-500');
    assert.equal(SessionStore.findTailwindToken('#ffffff').token, 'white');
  });
});

describe('casamento reverso hex -> token sensível à propriedade', () => {
  beforeEach(() => setup());

  it('selection-text e ink com o mesmo hex: "color" devolve ink (nunca o token de seleção)', () => {
    colors.setCustomTailwindColors('config', { selection: { text: '#0c042d' }, ink: '#0C042D' });
    assert.equal(colors.findCustomTailwindToken('#0c042d', 'color'), 'ink');
    assert.equal(SessionStore.findTailwindToken('#0C042D', 'color').token, 'ink');
    assert.equal(colors.findCustomTailwindToken('#0c042d'), 'ink', 'sem contexto: também pula o especial');
  });

  it('só sobra token especial: custom devolve null e cai para a paleta oficial / hex', () => {
    colors.setCustomTailwindColors('css', { 'selection-text': '#0c042d', caretColor: '#3b82f6', 'scrollbar.thumb': '#123456', placeholder_muted: '#654321' });
    for (const prop of [undefined, 'color', 'backgroundColor', 'borderColor']) {
      assert.equal(colors.findCustomTailwindToken('#0c042d', prop), null, String(prop));
      assert.equal(SessionStore.findTailwindToken('#0c042d', prop), null, 'sem token oficial: fica o hex');
      assert.equal(colors.findCustomTailwindToken('#123456', prop), null, 'scrollbar.thumb');
      assert.equal(colors.findCustomTailwindToken('#654321', prop), null, 'placeholder_muted');
    }
    assert.equal(colors.findCustomTailwindToken('#3b82f6', 'color'), null, 'caretColor (camelCase)');
    assert.equal(SessionStore.findTailwindToken('#3b82f6', 'color').token, 'blue-500', 'cai na paleta oficial');
    // a resolução direta do nome continua funcionando (só o casamento automático muda)
    assert.equal(colors.resolveTailwindColor('selection-text'), '#0c042d');
  });

  it('page e text com o mesmo hex: fundo devolve page, texto devolve text', () => {
    colors.setCustomTailwindColors('config', { page: '#f5f0e8', text: '#f5f0e8' });
    assert.equal(colors.findCustomTailwindToken('#f5f0e8', 'backgroundColor'), 'page');
    assert.equal(colors.findCustomTailwindToken('#f5f0e8', 'color'), 'text');
    assert.equal(SessionStore.findTailwindToken('#f5f0e8', 'backgroundColor').token, 'page');
    assert.equal(SessionStore.findTailwindToken('#f5f0e8', 'color').token, 'text');
  });

  it('o último segmento define o papel (card x card-foreground, base-100 x base-content) e borda prefere border/line', () => {
    colors.setCustomTailwindColors('css', {
      'card-foreground': '#222222', card: '#222222', 'base-content': '#333333', 'base-100': '#333333',
      primary: '#444444', 'surface-border': '#444444',
    });
    assert.equal(colors.findCustomTailwindToken('#222222', 'backgroundColor'), 'card');
    assert.equal(colors.findCustomTailwindToken('#222222', 'color'), 'card-foreground');
    assert.equal(colors.findCustomTailwindToken('#333333', 'backgroundColor'), 'base-100');
    assert.equal(colors.findCustomTailwindToken('#333333', 'color'), 'base-content');
    assert.equal(colors.findCustomTailwindToken('#444444', 'borderColor'), 'surface-border');
    assert.equal(colors.findCustomTailwindToken('#444444', 'backgroundColor'), 'primary', 'surface-border termina em papel de borda');
  });

  it('sem contexto (ou propriedade desconhecida) preserva o primeiro elegível; empate mantém a ordem de inserção', () => {
    colors.setCustomTailwindColors('config', { 'selection-text': '#101010', brand: '#101010', ink: '#101010', primary: '#202020', accent: '#202020' });
    assert.equal(colors.findCustomTailwindToken('#101010'), 'brand');
    assert.equal(colors.findCustomTailwindToken('#101010', 'constructor'), 'brand');
    assert.equal(SessionStore.findTailwindToken('#101010').token, 'brand');
    assert.equal(colors.findCustomTailwindToken('#202020', 'color'), 'primary', 'empate: ordem de inserção');
    assert.equal(colors.findCustomTailwindToken('#202020', 'borderColor'), 'primary');
  });

  it('recordStyleChange: a intenção usa o token da propriedade (text-ink, bg-page), nunca text-selection-text', () => {
    colors.setCustomTailwindColors('config', { selection: { text: '#0c042d' }, page: '#0c042d', ink: '#0c042d' });
    const el = new FakeEl({ className: '' });
    store.recordStyleChange(el, 'color', '#0c042d', {});
    store.recordStyleChange(el, 'backgroundColor', '#0c042d', {});
    const diff = store.buildPayload().modifications[0].styleDiff;
    assert.equal(diff.color.tailwindIntent, 'text-ink');
    assert.equal(diff.backgroundColor.tailwindIntent, 'bg-page');
  });

  it('escolha explícita do usuário (tokenName) continua valendo, mesmo para token especial', () => {
    colors.setCustomTailwindColors('config', { 'selection-text': '#0c042d', ink: '#0c042d' });
    const el = new FakeEl({ className: '' });
    store.recordStyleChange(el, 'color', '#0c042d', { tokenName: 'selection-text' });
    const diff = store.buildPayload().modifications[0].styleDiff;
    assert.equal(diff.color.tailwindIntent, 'text-selection-text');
  });
});

describe('integração com o store: pré-carga, token, intent', () => {
  beforeEach(() => setup());

  it('bg-brand-500 / text-primary / hover:bg-brand-100 viram valor no preload (Tailwind v3 via config)', () => {
    colors.setCustomTailwindColors('config', { 'brand-500': '#112233', 'brand-100': '#eeeeee', primary: '#445566' });
    const rec = store.ensureRecord(new FakeEl({ className: 'bg-brand-500 text-primary hover:bg-brand-100 border-brand-500/50' }));
    assert.equal(rec.cascadeDiffs.default.backgroundColor.after, '#112233');
    assert.equal(rec.cascadeDiffs.default.backgroundColor.tailwindIntent, 'bg-brand-500');
    assert.equal(rec.cascadeDiffs.default.color.after, '#445566');
    assert.equal(rec.cascadeDiffs.hover.backgroundColor.after, '#eeeeee');
    assert.equal(rec.cascadeDiffs.default.borderColor.after, 'rgba(17, 34, 51, 0.5)');
  });

  it('o chip mostra o token: hex lido -> findTailwindToken -> brand-500', () => {
    colors.setCustomTailwindColors('css', { 'brand-500': 'oklch(0.7 0.15 250)' });
    const el = new FakeEl({ className: 'bg-brand-500' });
    store.ensureRecord(el);
    const value = store.getEffectiveStyle(el, 'backgroundColor', 'default').value;
    // o HUD converte o valor lido (e o computed do navegador, também oklch) para hex e procura o token
    const hex = SessionStore.rgbToHex(...SessionStore.parseCssColorToRgb(value));
    assert.equal(SessionStore.findTailwindToken(hex).token, 'brand-500');
    const computed = SessionStore.rgbToHex(...SessionStore.parseCssColorToRgb('oklch(0.7 0.15 250)'));
    assert.equal(computed, hex);
  });

  it('escolher a cor de um token custom gera tailwindIntent bg-brand-500 (não bg-[#hex]) e tokenName', () => {
    colors.setCustomTailwindColors('config', { 'brand-500': '#123456' });
    const el = new FakeEl({ className: '' });
    store.recordStyleChange(el, 'backgroundColor', '#123456', {});
    store.recordStyleChange(el, 'color', '#123456', {});
    const diff = store.buildPayload().modifications[0].styleDiff;
    assert.equal(diff.backgroundColor.tailwindIntent, 'bg-brand-500');
    assert.equal(diff.backgroundColor.tokenName, 'brand-500');
    assert.equal(diff.color.tailwindIntent, 'text-brand-500');
    store.recordStyleChange(el, 'backgroundColor', '#654321', {});
    assert.equal(store.buildPayload().modifications[0].styleDiff.backgroundColor.tailwindIntent, 'bg-[#654321]');
  });

  it('tema que chega DEPOIS do elemento: snapshot invalidado e recalculado, sem pisar o override', () => {
    const el = new FakeEl({ className: 'bg-brand-500 text-brand-500' });
    const rec = store.ensureRecord(el);
    assert.equal(rec.cascadeDiffs.default.backgroundColor, undefined, 'sem tema, o token ainda é desconhecido');
    store.recordStyleChange(el, 'color', '#00ff00', {}); // override do usuário

    assert.equal(colors.setCustomTailwindColors('config', { 'brand-500': '#112233' }), true);
    assert.equal(store.getEffectiveStyle(el, 'backgroundColor', 'default').value, '#112233');
    assert.equal(store.getEffectiveStyle(el, 'color', 'default').value, '#00ff00', 'override preservado');
    assert.equal(rec.cascadeDiffs.default.color.isPreloaded, false);
  });

  it('tema que muda de valor (HMR do CSS) atualiza o preload', () => {
    colors.setCustomTailwindColors('css', { brand: '#111111' });
    const el = new FakeEl({ className: 'bg-brand' });
    store.ensureRecord(el);
    assert.equal(store.getEffectiveStyle(el, 'backgroundColor', 'default').value, '#111111');
    colors.setCustomTailwindColors('css', { brand: '#999999' });
    assert.equal(store.getEffectiveStyle(el, 'backgroundColor', 'default').value, '#999999');
  });
});

/** Regra CSS falsa (CSSStyleRule) com declarações. */
function styleRule(selectorText, decls) {
  const names = Object.keys(decls);
  const style = { length: names.length, getPropertyValue: (n) => decls[n] ?? '' };
  names.forEach((n, i) => (style[i] = n));
  return { selectorText, style };
}
const groupRule = (...cssRules) => ({ cssRules });
const sheet = (...rules) => ({ cssRules: rules });

function fakeDocument({ sheets = [], computed = {}, computedList = [] } = {}) {
  const root = { tagName: 'HTML' };
  return {
    doc: { documentElement: root, styleSheets: sheets },
    win: {
      getComputedStyle: (el) => {
        assert.equal(el, root, 'lê o computed do <html>');
        const props = { ...computed };
        return {
          length: computedList.length,
          ...Object.fromEntries(computedList.map((n, i) => [i, n])),
          getPropertyValue: (n) => props[n] ?? '',
        };
      },
    },
  };
}

describe('Tailwind v4: --color-* lidas do CSS no navegador (tailwind-theme)', () => {
  beforeEach(() => setup());

  it('lê @layer theme > :root, :host (nomes das folhas, valores do computed do <html>)', () => {
    const { doc, win } = fakeDocument({
      sheets: [
        sheet(
          groupRule(
            styleRule(':root, :host', {
              '--color-brand-500': 'oklch(0.7 0.15 250)',
              '--color-primary': 'var(--color-brand-base)',
              '--font-sans': 'Inter',
              '--spacing': '0.25rem',
            })
          )
        ),
      ],
      computed: { '--color-brand-500': 'oklch(0.7 0.15 250)', '--color-primary': ' #123456 ' },
    });
    assert.deepEqual(theme.readTailwindV4ThemeColors(doc, win), { 'brand-500': 'oklch(0.7 0.15 250)', primary: '#123456' });
  });

  it('entra em @media/@supports/@layer aninhados e aceita :root, html e :host; ignora outros seletores', () => {
    const { doc, win } = fakeDocument({
      sheets: [
        sheet(
          groupRule(groupRule(styleRule('html', { '--color-a': '#111111' }))),
          styleRule(':root', { '--color-b': '#222222' }),
          styleRule(':host', { '--color-c': '#333333' }),
          styleRule('.card', { '--color-ignored': '#444444' }),
          styleRule('body', { '--color-body': '#555555' }),
          styleRule(':root', { '--not-a-color': '#666666' })
        ),
      ],
    });
    assert.deepEqual(theme.readTailwindV4ThemeColors(doc, win), { a: '#111111', b: '#222222', c: '#333333' });
  });

  it('folha cross-origin (cssRules lança SecurityError) é pulada sem derrubar a leitura', () => {
    const blocked = {
      get cssRules() {
        throw new Error('SecurityError');
      },
    };
    const { doc, win } = fakeDocument({ sheets: [blocked, sheet(styleRule(':root', { '--color-ok': '#010101' }))] });
    assert.deepEqual(theme.readTailwindV4ThemeColors(doc, win), { ok: '#010101' });
  });

  it('navegadores que listam custom properties no computed (Firefox) revelam também as de fora das folhas', () => {
    const { doc, win } = fakeDocument({
      computedList: ['display', '--color-hidden', '--font-x'],
      computed: { '--color-hidden': '#0a0b0c' },
    });
    assert.deepEqual(theme.readTailwindV4ThemeColors(doc, win), { hidden: '#0a0b0c' });
  });

  it('documento sem folhas / sem getComputedStyle não quebra', () => {
    assert.deepEqual(theme.readTailwindV4ThemeColors({ documentElement: {}, styleSheets: [] }, {}), {});
    assert.deepEqual(theme.readTailwindV4ThemeColors(null, null), {});
    assert.deepEqual(theme.readTailwindV4ThemeColors({ documentElement: {} }, null), {});
  });

  it('loadTailwindV4ThemeColors registra a fonte "css": bg-brand-500 resolve, e só devolve true quando mudou', () => {
    const { doc, win } = fakeDocument({
      sheets: [sheet(styleRule(':root, :host', { '--color-brand-500': '#0b5fff', '--color-glass': 'var(--x)' }))],
      computed: { '--color-brand-500': '#0b5fff', '--color-glass': 'rgb(var(--c) / 0.5)' },
    });
    assert.equal(theme.loadTailwindV4ThemeColors(doc, win), true);
    assert.equal(colors.resolveTailwindColor('brand-500'), '#0b5fff');
    assert.equal(colors.resolveTailwindColor('glass'), null, 'valor irresolúvel (var()) é descartado');
    assert.equal(theme.loadTailwindV4ThemeColors(doc, win), false, 'mesma leitura: nada mudou');
  });

  it('ponta a ponta: elemento com bg-brand-500 mostra o valor do @theme e o token no chip', () => {
    const { doc, win } = fakeDocument({
      sheets: [sheet(groupRule(styleRule(':root, :host', { '--color-brand-500': 'oklch(0.55 0.2 260)' })))],
      computed: { '--color-brand-500': 'oklch(0.55 0.2 260)' },
    });
    const el = new FakeEl({ className: 'bg-brand-500 hover:bg-brand-500/80' });
    store.ensureRecord(el);
    assert.equal(store.getEffectiveStyle(el, 'backgroundColor', 'default').value, '', 'antes do tema: valor desconhecido');
    theme.loadTailwindV4ThemeColors(doc, win);
    const base = store.getEffectiveStyle(el, 'backgroundColor', 'default').value;
    assert.match(base, /^#[0-9a-f]{6}$/);
    assert.match(store.getEffectiveStyle(el, 'backgroundColor', 'hover').value, /^rgba\(\d+, \d+, \d+, 0\.8\)$/);
    assert.equal(SessionStore.findTailwindToken(base).token, 'brand-500');
  });
});

describe('Tailwind v3: GET /tailwind-theme consumido pelo canvas (fetch com falha silenciosa)', () => {
  beforeEach(() => setup());
  const okResponse = (colorsObj) => ({ ok: true, json: async () => ({ ok: true, source: 'tailwind.config.js', colors: colorsObj }) });

  it('registra as cores da resposta e devolve true; repetir a mesma resposta devolve false', async () => {
    const calls = [];
    const fetchImpl = async (url, init) => {
      calls.push({ url, hasSignal: Boolean(init && init.signal) });
      return okResponse({ 'brand-500': '#112233', primary: '#445566' });
    };
    assert.equal(await theme.loadServerTailwindTheme('http://localhost:4747', fetchImpl), true);
    assert.deepEqual(calls, [{ url: 'http://localhost:4747/tailwind-theme', hasSignal: true }]);
    assert.equal(colors.resolveTailwindColor('brand-500'), '#112233');
    assert.equal(colors.resolveTailwindColor('primary'), '#445566');
    assert.equal(await theme.loadServerTailwindTheme('http://localhost:4747', fetchImpl), false);
  });

  it('falhas são silenciosas (rede, HTTP 403/500, JSON inválido, corpo sem colors) e não registram nada', async () => {
    const cases = [
      async () => {
        throw new TypeError('Failed to fetch');
      },
      async () => ({ ok: false, status: 403, json: async () => ({}) }),
      async () => ({ ok: true, json: async () => { throw new SyntaxError('Unexpected token'); } }),
      async () => ({ ok: true, json: async () => null }),
      async () => ({ ok: true, json: async () => ({ ok: true }) }),
      async () => ({ ok: true, json: async () => ({ colors: 'x' }) }),
      async () => undefined,
    ];
    for (const fetchImpl of cases) {
      assert.equal(await theme.loadServerTailwindTheme('http://localhost:4747', fetchImpl), false);
    }
    assert.deepEqual(colors.getCustomTailwindColors(), {});
    assert.equal(await theme.loadServerTailwindTheme('', async () => okResponse({ a: '#fff' })), false, 'sem URL não busca');
  });

  it('status unsupported-node com minNodeVersion e colors vazios é silencioso e mantém o store limpo', async () => {
    const fetchImpl = async () => ({
      ok: true,
      json: async () => ({
        ok: true,
        source: 'tailwind.config.ts',
        status: 'unsupported-node',
        minNodeVersion: '22.6.0',
        colors: {},
      }),
    });
    assert.equal(await theme.loadServerTailwindTheme('http://localhost:4747', fetchImpl), false);
    assert.deepEqual(colors.getCustomTailwindColors(), {});
  });

  it('timeout: fetch que nunca responde é abortado e não bloqueia', async () => {
    let aborted = false;
    const fetchImpl = (_url, init) =>
      new Promise((_resolve, reject) => {
        init.signal.addEventListener('abort', () => {
          aborted = true;
          reject(new Error('aborted'));
        });
      });
    const started = Date.now();
    assert.equal(await theme.loadServerTailwindTheme('http://localhost:4747', fetchImpl, 30), false);
    assert.equal(aborted, true);
    assert.ok(Date.now() - started < 2000);
  });

  it('config + css coexistem; ao chegar o tema, o elemento selecionado se atualiza na próxima leitura', async () => {
    const el = new FakeEl({ className: 'bg-brand-500 text-accent' });
    store.ensureRecord(el);
    assert.equal(store.getEffectiveStyle(el, 'backgroundColor', 'default').value, '');
    colors.setCustomTailwindColors('css', { accent: '#abcdef' });
    await theme.loadServerTailwindTheme('http://localhost:4747', async () => okResponse({ 'brand-500': '#112233' }));
    assert.equal(store.getEffectiveStyle(el, 'backgroundColor', 'default').value, '#112233');
    assert.equal(store.getEffectiveStyle(el, 'color', 'default').value, '#abcdef');
  });
});
