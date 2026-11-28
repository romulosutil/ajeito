/**
 * Regressões do QA — FloatingHUD, EventShield, TopBar, XSS escape, SSE e isolamento de porta.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  bundle,
  src,
  floatingHudTs,
  eventShieldTs,
  selectionOverlayTs,
  layersDrawerTs,
  htmlEscapeTs,
  topbarTs,
  indexTs,
  selectionEngineTs,
  readShadowHostSource,
  match,
  noMatch,
  extractBlock,
  functionFromBundle,
  spy,
} from './helpers/qa-regressions-harness.mjs';

describe('QA 2 — Campos numéricos/scrubbers respeitam valor mínimo', () => {
  const getScrubberMinValue = functionFromBundle('getScrubberMinValue');

  it('getScrubberMinValue: fontSize → 1, demais → 0', () => {
    assert.equal(getScrubberMinValue('fontSize'), 1);
    for (const p of ['paddingTop', 'paddingLeft', 'gap', 'borderRadius', 'marginTop', 'width']) {
      assert.equal(getScrubberMinValue(p), 0, p);
    }
  });

  it('é exportada pelo floating-hud.ts', () => {
    match(floatingHudTs, /function getScrubberMinValue\(cssProp: string\): number/);
    match(floatingHudTs, /export \{[^}]*\bgetScrubberMinValue\b[^}]*\}/);
  });

  it('handleInputOrChange ignora NaN/abaixo do mínimo e restaura o computado no change (fonte e bundle)', () => {
    for (const text of [floatingHudTs, bundle]) {
      match(text, /const minValue = getScrubberMinValue\(cssProp\);\s*input\.min = String\(minValue\);/);
      match(
        text,
        // Atualizado: o campo restaura o computed do elemento DONO (ctx.primary, capturado no render),
        // não de this.activeElement lido no disparo (ver tests/hud-edit-isolation.test.mjs).
        /if \(!Number\.isFinite\(num\) \|\| num < minValue\) \{[\s\S]{0,400}?if \(evt\.type === 'change' && isEditableTarget\(ctx\.primary\)\) \{[\s\S]{0,200}?input\.value = String\(Number\.isNaN\(current\) \? minValue : Math\.max\(minValue, current\)\);[\s\S]{0,40}?\}\s*return;/
      );
      match(text, /input\.addEventListener\('input', handleInputOrChange\)/);
      match(text, /input\.addEventListener\('change', handleInputOrChange\)/);
    }
  });

  it('arraste do scrubber clampa em minValue (fonte e bundle)', () => {
    for (const text of [floatingHudTs, bundle]) {
      match(text, /if \(virtualVal < minValue\) \{\s*virtualVal = minValue;/);
      match(text, /nextVal = Math\.max\(minValue, Math\.round\(virtualVal\)\)/);
      match(text, /nextVal = Math\.max\(minValue, Math\.round\(virtualVal \/ gridStep\) \* gridStep\)/);
    }
  });
});

describe('QA 7 — Esc durante a edição inline não aciona onEscapePressed do shield', () => {
  const classBlock = extractBlock(bundle, /^  class EventShield \{/, '  ');
  class FakeHTMLElement {}
  const EventShield = new Function('HTMLElement', `return ${classBlock};`)(FakeHTMLElement);

  const keyEvent = (key, path = []) => ({
    key,
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    target: { closest: () => null },
    composedPath: () => path,
    preventDefault: spy(),
    stopPropagation: spy(),
  });

  function makeShield() {
    const onEscapePressed = spy();
    const shield = new EventShield({ onEscapePressed });
    shield.active = true;
    return { shield, onEscapePressed };
  }

  it('editando texto inline: Esc pertence ao editor (onEscapePressed não é chamado)', () => {
    const { shield, onEscapePressed } = makeShield();
    shield.setInlineEditingText(true);
    shield.handleKeydown(keyEvent('Escape'));
    assert.equal(onEscapePressed.calls.length, 0);
  });

  it('editando texto inline com foco dentro do #ajeito-root: ainda não chama', () => {
    const { shield, onEscapePressed } = makeShield();
    const root = Object.assign(new FakeHTMLElement(), { id: 'ajeito-root' });
    shield.setInlineEditingText(true);
    shield.handleKeydown(keyEvent('Escape', [root]));
    assert.equal(onEscapePressed.calls.length, 0);
  });

  it('fora da edição inline: Esc continua limpando a seleção (na página e dentro da UI)', () => {
    const { shield, onEscapePressed } = makeShield();
    shield.handleKeydown(keyEvent('Escape'));
    const root = Object.assign(new FakeHTMLElement(), { id: 'ajeito-root' });
    shield.handleKeydown(keyEvent('Escape', [root]));
    assert.equal(onEscapePressed.calls.length, 2);
  });

  it('guarda presente no fonte e no bundle', () => {
    const re = /if \(e\.key === 'Escape' && !this\.isInlineEditingText && this\.callbacks\.onEscapePressed\)/;
    match(eventShieldTs, re);
    match(bundle, re);
  });
});

describe('QA 8 — Testes nunca falam com o Ajeito Server da porta padrão', () => {
  const SELF = path.basename(new URL(import.meta.url).pathname);
  const testFiles = fs
    .readdirSync('tests')
    .filter((f) => f.endsWith('.test.mjs') && f !== SELF)
    .map((f) => ({ f, text: src(path.join('tests', f)) }));

  // Subcomandos do CLI que tocam a porta do servidor (start sobe; wait/emit consultam; clean/stop fazem POST /shutdown).
  const SERVER_CMD = /(?:ajeito-cli(?:\.mjs)?|\$\{CLI_PATH\}"?)\s+(clean|stop|start|wait|emit)\b/g;

  const usesPortWrapper = (text) =>
    /import\s*\{\s*execSync as rawExecSync\s*\}\s*from 'node:child_process'/.test(text) &&
    /const CLI_ENV = \{\s*\.\.\.process\.env,\s*AJEITO_PORT: String\(/.test(text) &&
    /const execSync = \([^)]*\) => rawExecSync\([^;]*CLI_ENV/.test(text);

  it('o CLI lê a porta de AJEITO_PORT (pré-condição do isolamento)', () => {
    match(src('scripts/cli/config.mjs'), /const PORT = Number\(process\.env\.AJEITO_PORT \|\| 4747\)/);
    match(src('scripts/cli/clean.mjs'), /http:\/\/127\.0\.0\.1:\$\{PORT\}\/shutdown/);
  });

  it('toda chamada do CLI a subcomando de servidor passa AJEITO_PORT (ou usa o wrapper isolado)', () => {
    let found = 0;
    for (const { f, text } of testFiles) {
      for (const m of text.matchAll(SERVER_CMD)) {
        found++;
        const callWindow = text.slice(m.index, m.index + 300);
        const ok = /AJEITO_PORT/.test(callWindow) || usesPortWrapper(text);
        assert.ok(ok, `${f}: "${m[0]}" roda sem AJEITO_PORT isolado (derrubaria o servidor do usuário em :4747)`);
        noMatch(
          text.slice(Math.max(0, m.index - 80), m.index),
          /rawExecSync\(\s*`?$/,
          `${f}: "${m[0]}" chama rawExecSync direto, ignorando o wrapper`
        );
      }
    }
    assert.ok(found > 0, 'esperava ao menos uma chamada (ex.: prototype-qa `clean`)');
  });

  it('prototype-qa.test.mjs usa porta livre aleatória e o wrapper', () => {
    const t = testFiles.find((x) => x.f === 'prototype-qa.test.mjs').text;
    assert.ok(usesPortWrapper(t));
    match(t, /srv\.listen\(0, '127\.0\.0\.1'/);
    noMatch(t, /import\s*\{[^}]*\bexecSync\b(?! as)[^}]*\}\s*from 'node:child_process'/);
  });

  it('todo spawn do ajeito-server em testes define AJEITO_PORT', () => {
    let found = 0;
    for (const { f, text } of testFiles) {
      for (const m of text.matchAll(/spawn\(\s*process\.execPath,\s*\[([^\]]*)\]/g)) {
        if (!/server/i.test(m[1])) continue;
        found++;
        match(text.slice(m.index, m.index + 400), /AJEITO_PORT/, `${f}: spawn do servidor sem AJEITO_PORT`);
      }
    }
    assert.ok(found > 0);
  });
});

describe('QA 9 — Rótulos vindos da página são escapados antes de innerHTML', () => {
  const escapeHtmlLabel = functionFromBundle('escapeHtmlLabel');
  const PAYLOAD = 'x"><img src=x onerror=alert(1)>';

  it('escapeHtmlLabel neutraliza o payload do QA', () => {
    const out = escapeHtmlLabel(PAYLOAD);
    assert.equal(out, 'x&quot;&gt;&lt;img src=x onerror=alert(1)&gt;');
    noMatch(out, /[<>"]/);
  });

  it('escapa & primeiro, aspas simples, e tolera null/undefined/números', () => {
    assert.equal(escapeHtmlLabel('&lt;'), '&amp;lt;');
    assert.equal(escapeHtmlLabel("it's"), 'it&#39;s');
    assert.equal(escapeHtmlLabel(null), '');
    assert.equal(escapeHtmlLabel(undefined), '');
    assert.equal(escapeHtmlLabel(42), '42');
  });

  it('html-escape.ts exporta escapeHtmlLabel e o bundle inclui o módulo', () => {
    match(htmlEscapeTs, /export function escapeHtmlLabel\(value: unknown\): string/);
    match(bundle, /MÓDULO: src-canvas\/ui\/html-escape\.ts/);
  });

  it('selection-overlay escapa o nome nos badges de hover e de seleção (fonte e bundle)', () => {
    match(selectionOverlayTs, /import \{ escapeHtmlLabel \} from '\.\/html-escape'/);
    for (const text of [selectionOverlayTs, bundle]) {
      match(text, /\$\{escapeHtmlLabel\(topFrame\.componentName\)\} &lt;\$\{this\.currentHovered\.tagName\.toLowerCase\(\)\}&gt;/);
      match(text, /<span class="ajeito-select-badge-name">\$\{escapeHtmlLabel\(primary\.componentName\)\}<\/span>/);
    }
    noMatch(selectionOverlayTs, /\$\{(?:topFrame|primary)\.componentName\}/);
  });

  it('layers-drawer escapa title, nome e classes (fonte e bundle)', () => {
    match(layersDrawerTs, /import \{ escapeHtmlLabel \} from '\.\/html-escape'/);
    for (const text of [layersDrawerTs, bundle]) {
      match(text, /title="\$\{escapeHtmlLabel\(`\$\{tagName\}\$\{idStr\}\$\{classStr\}`\)\}"/);
      match(text, /<span class="ajeito-layer-name">\$\{escapeHtmlLabel\(componentName \|\| tagName\)\}<\/span>/);
      match(text, /<span class="ajeito-layer-classes">\$\{escapeHtmlLabel\(`\$\{idStr\}\$\{classStr\}`\)\}<\/span>/);
    }
    noMatch(layersDrawerTs, />\$\{componentName \|\| tagName\}</);
    noMatch(layersDrawerTs, />\$\{idStr\}\$\{classStr\}</);
  });

  it('floating-hud escapa breadcrumbs DOM/React e o seletor do Dev Mode (fonte e bundle)', () => {
    for (const text of [floatingHudTs, bundle]) {
      match(text, /data-ancestor-idx="\$\{hierarchy\.indexOf\(ancestor\)\}"[^`]*>\$\{escapeHtml\(name\)\}<\/button>/);
      match(text, /data-react-comp-idx="[^`]*&lt;\$\{escapeHtml\(item\.componentName\)\}&gt;<\/button>/);
      match(text, /\$\{escapeHtml\(record\.selectorPath \|\| ''\)\}/);
    }
  });
});

describe('QA 11 — TopBar relê o modo de edição do store a cada render', () => {
  const assertOrder = (body) => {
    const iMode = body.indexOf('this.editModeEnabled = this.store.isEditMode();');
    const iCount = body.indexOf('getModificationCount()');
    assert.ok(iMode >= 0, 'render() deve reler store.isEditMode()');
    assert.ok(iCount >= 0, 'render() deve chamar getModificationCount()');
    assert.ok(iMode < iCount, 'a releitura do modo deve vir antes de getModificationCount()');
  };

  it('fonte: render() começa sincronizando editModeEnabled', () => {
    const body = extractBlock(topbarTs, /^  public render\(\): void \{/, '  ');
    assertOrder(body);
    match(body, /^public render\(\): void \{\s*(?:\/\/[^\n]*\n\s*)*this\.editModeEnabled = this\.store\.isEditMode\(\);/);
  });

  it('bundle: render() da TopBarBridge faz o mesmo', () => {
    const classStart = bundle.indexOf('class TopBarBridge {');
    assert.ok(classStart > 0);
    const header = bundle.slice(classStart).match(/^([ \t]+)render\(\) \{/m);
    assert.ok(header);
    const body = extractBlock(bundle, /^[ \t]+render\(\) \{/, header[1], classStart);
    assertOrder(body);
  });
});

describe('QA 12 — Handler SSE highlight usa métodos existentes do SelectionEngine', () => {
  it('não há chamadas a selectionEngine.selectElement( (fonte e bundle)', () => {
    noMatch(indexTs, /selectionEngine\.selectElement\(/);
    noMatch(bundle, /selectionEngine\.selectElement\(/);
  });

  it('todo this.selectionEngine.X( do index.ts existe como método público de instância (fonte)', () => {
    const called = new Set([...indexTs.matchAll(/this\.selectionEngine\.([A-Za-z_$][\w$]*)\(/g)].map((m) => m[1]));
    const declared = new Set(
      [...selectionEngineTs.matchAll(/^\s*public\s+(?!static\b)(?:async\s+)?([A-Za-z_$][\w$]*)\s*\(/gm)].map((m) => m[1])
    );
    assert.ok(called.size > 0);
    assert.ok(called.has('selectElementProgrammatically'));
    const missing = [...called].filter((n) => !declared.has(n));
    assert.deepEqual(missing, [], `métodos inexistentes no SelectionEngine: ${missing.join(', ')}`);
  });

  it('todo this.selectionEngine.X( do bundle existe na classe SelectionEngine do bundle', () => {
    const cls = extractBlock(bundle, /^  class SelectionEngine \{/, '  ');
    const declared = new Set([...cls.matchAll(/^    (?:async\s+)?([A-Za-z_$][\w$]*)\([^)]*\)\s*\{/gm)].map((m) => m[1]));
    const called = new Set([...bundle.matchAll(/this\.selectionEngine\.([A-Za-z_$][\w$]*)\(/g)].map((m) => m[1]));
    const missing = [...called].filter((n) => !declared.has(n));
    assert.deepEqual(missing, [], `métodos inexistentes no SelectionEngine (bundle): ${missing.join(', ')}`);
  });

  it('querySelector do seletor recebido fica dentro de try/catch com toast (fonte e bundle)', () => {
    for (const text of [indexTs, bundle]) {
      const start = text.indexOf("sseClient.on('highlight'");
      assert.ok(start >= 0, 'handler highlight não encontrado');
      const handler = text.slice(start, start + 900);
      const iTry = handler.indexOf('try {');
      const iQs = handler.indexOf('document.querySelector(data.selector)');
      assert.ok(iTry >= 0 && iQs > iTry, 'document.querySelector(data.selector) deve estar dentro de try');
      match(handler, /\} catch \{\s*this\.shadowHost\.showToast\(`Seletor inválido[^`]*`, 'warning'\);\s*return;/);
      match(handler, /this\.selectionEngine\.selectElementProgrammatically\(target\)/);
    }
  });
});

describe('QA 17 — TopBar cabe na viewport em telas estreitas', () => {
  const shadowHostTs = readShadowHostSource();

  it('.ajeito-topbar limita largura e rola horizontalmente (fonte e bundle)', () => {
    for (const text of [shadowHostTs, bundle]) {
      const rule = text.match(/\.ajeito-topbar \{([\s\S]*?)\n\s*\}/);
      assert.ok(rule, '.ajeito-topbar não encontrado');
      const css = rule[1];
      match(css, /max-width:\s*calc\(100vw - 16px\);/);
      match(css, /box-sizing:\s*border-box;/);
      match(css, /overflow-x:\s*auto;/);
      match(css, /scrollbar-width:\s*none;/);
      match(text, /\.ajeito-topbar > \* \{\s*flex-shrink:\s*0;\s*\}/);
      match(text, /\.ajeito-topbar::-webkit-scrollbar \{\s*display:\s*none;\s*\}/);
    }
  });

  it('demo.html esconde itens secundários abaixo de sm', () => {
    const demo = src('demo.html');
    match(demo, /class="hidden sm:inline-flex[^"]*"[^>]*>\s*Figma no Localhost/);
    match(demo, /class="hidden sm:inline[ "][^>]*>Documentação</);
    match(demo, /class="hidden sm:inline[ "][^>]*>Tokens</);
  });
});
