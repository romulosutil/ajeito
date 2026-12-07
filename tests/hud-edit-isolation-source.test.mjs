/**
 * Isolamento de alvo das edições do Floating HUD — camada (a): invariantes por análise de fonte.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readFloatingHudSource, readFloatingHudBindSource } from './helpers/floating-hud-source.mjs';

const HUD_SRC = readFloatingHudSource();

/** Índice do `}` que fecha o `{` em `openIdx`, ignorando strings, templates (com `${}`) e comentários. */
function matchBrace(src, openIdx) {
  let depth = 0;
  for (let i = openIdx; i < src.length; i++) {
    const c = src[i];
    const n = src[i + 1];
    if (c === '/' && n === '/') {
      i = src.indexOf('\n', i);
      if (i < 0) return -1;
    } else if (c === '/' && n === '*') {
      i = src.indexOf('*/', i) + 1;
    } else if (c === "'" || c === '"') {
      for (i++; i < src.length && src[i] !== c; i++) if (src[i] === '\\') i++;
    } else if (c === '`') {
      i = skipTemplate(src, i);
    } else if (c === '{') {
      depth++;
    } else if (c === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function skipTemplate(src, start) {
  for (let i = start + 1; i < src.length; i++) {
    if (src[i] === '\\') i++;
    else if (src[i] === '`') return i;
    else if (src[i] === '$' && src[i + 1] === '{') i = matchBrace(src, i + 1);
  }
  return src.length;
}

/** Corpo `{...}` de um método de classe pelo cabeçalho (regex que termina ANTES do `{`). */
function methodBody(src, headerRe) {
  const m = headerRe.exec(src);
  assert.ok(m, `método não encontrado: ${headerRe}`);
  const open = src.indexOf('{', m.index + m[0].length - 1);
  const close = matchBrace(src, open);
  assert.ok(close > open, `chaves desbalanceadas em ${headerRe}`);
  return { text: src.slice(open, close + 1), start: open, end: close };
}

/**
 * Todos os métodos de 1º nível da classe (indentação de 2 espaços) e as funções de 1º nível dos módulos
 * `floating-hud/*` (`export function nome(this: FloatingHUD, ...)`) com faixa [start, end].
 */
function classMethods(src) {
  const re = /^(?: {2}(?:public |private |protected |static )*|(?:export )?function )(?:async )?([A-Za-z_]\w*)\s*(?:<[^>\n]*>)?\([^\n]*$/gm;
  const out = [];
  let m;
  while ((m = re.exec(src))) {
    const lineEnd = src.indexOf('\n', m.index);
    // assinatura pode ocupar várias linhas: o `{` do corpo é o primeiro `{` seguido de quebra no nível 2
    const open = src.slice(m.index).search(/\)\s*(?::\s*[^{;]+)?\s*\{\s*\n/);
    if (open < 0) continue;
    const bodyOpen = src.indexOf('{', m.index + open);
    const close = matchBrace(src, bodyOpen);
    if (close < 0 || lineEnd < 0) continue;
    out.push({ name: m[1], start: m.index, end: close });
    re.lastIndex = close;
  }
  return out;
}

function enclosingMethod(methods, idx) {
  return methods.find((mm) => idx >= mm.start && idx <= mm.end)?.name ?? '(fora de método)';
}

/** Leituras de seleção VIVA permitidas, com justificativa. Qualquer outra posição é regressão. */
const ALLOWED_LIVE_SELECTION_READS = {
  showForElement: 'único escritor: troca a seleção e invalida os controles (renderEpoch)',
  captureEditContext: 'ÚNICO ponto que snapshota o alvo, chamado no render (bindHUDListeners) — nunca no disparo',
  renderContent: 'render lê o elemento para DESENHAR o painel; não grava estilo',
  renderHudHeader: 'template do cabeçalho lê a multi-seleção só para DESENHAR o banner "N itens"; não grava estilo',
  renderLayoutSection: 'render lê o tamanho atual das caixas para mostrar as dimensões',
  renderLayoutActions: 'render habilita os controles de layout conforme a seleção',
  renderTypographySection: 'render verifica a disponibilidade da edição de texto no elemento mostrado',
  reposition: 'mede a seleção para posicionar o painel, sem escrever estilos nela',
  refresh: 'guarda "há elemento?" antes de re-renderizar; não grava estilo',
};

function liveSelectionReads(src) {
  const methods = classMethods(src);
  const reads = [];
  const re = /this\.(activeElement|allSelectedElements)\b/g;
  let m;
  while ((m = re.exec(src))) reads.push({ field: m[1], method: enclosingMethod(methods, m.index), idx: m.index });
  return reads;
}

describe('(a) invariante de fonte: nenhuma escrita de estilo resolve o alvo no disparo do evento', () => {
  it('this.activeElement / this.allSelectedElements só aparecem nos métodos da allowlist (render/captura/troca)', () => {
    const reads = liveSelectionReads(HUD_SRC);
    assert.ok(reads.length >= 4, 'a análise deveria achar as leituras legítimas (sanidade)');
    const offenders = reads.filter((r) => !(r.method in ALLOWED_LIVE_SELECTION_READS));
    assert.deepEqual(
      offenders.map((o) => `${o.method}: this.${o.field}`),
      [],
      'leitura da seleção VIVA fora da allowlist: o alvo precisa vir do snapshot capturado no render'
    );
  });

  it('bindHUDListeners (inclui bindScrubberField, EyeDropper, paleta, cores, opacidade, flex) não lê a seleção viva', () => {
    // Os listeners vivem nos módulos floating-hud/bind-*.ts (bind-listeners captura o alvo e delega).
    const body = readFloatingHudBindSource();
    for (const marker of ['bindScrubberField', '#ajeito-eyedropper', 'data-palette-hex', 'handleBgColorChange', 'handleOpacityInput', 'data-flex-center']) {
      assert.ok(body.includes(marker), `sanidade: o escopo analisado deveria conter ${marker}`);
    }
    assert.doesNotMatch(body, /this\.activeElement/);
    assert.doesNotMatch(body, /this\.allSelectedElements/);
  });

  it('applyPresetFromItem e o handler de clique do menu usam o alvo capturado ao ABRIR o menu', () => {
    const preset = methodBody(HUD_SRC, /export function applyPresetFromItem\([^)]*\): void \{/).text;
    assert.doesNotMatch(preset, /this\.(activeElement|allSelectedElements)/);
    const menu = methodBody(HUD_SRC, /export function createFieldMenu\(this: FloatingHUD\): void \{/).text;
    assert.doesNotMatch(menu, /this\.(activeElement|allSelectedElements)/);
  });

  it('nenhuma chamada de gravação recebe a seleção viva como alvo', () => {
    assert.doesNotMatch(HUD_SRC, /recordStyleChange\(\s*this\.(activeElement|allSelectedElements)/);
    assert.doesNotMatch(HUD_SRC, /applyStyleToSelection/, 'resolver o alvo no disparo (applyStyleToSelection) foi removido');
    // Toda escrita em lote passa pelo helper puro com o snapshot
    assert.match(HUD_SRC, /applyStyleToTargets\(\s*ctx\.targets/);
  });

  it('o escopo analisado casa com a classe inteira (o scanner de chaves não "perdeu" o fim do método)', () => {
    const methods = classMethods(HUD_SRC);
    const names = methods.map((m) => m.name);
    for (const n of ['showForElement', 'renderContent', 'bindHUDListeners', 'applyPresetFromItem', 'createFieldMenu']) {
      assert.ok(names.includes(n), `método ${n} não detectado pelo scanner`);
    }
    // bindHUDListeners (módulo bind-listeners) delega a todos os binders: o último deles precisa estar no corpo
    const bind = methods.filter((m) => m.name === 'bindHUDListeners').map((m) => HUD_SRC.slice(m.start, m.end));
    assert.ok(
      bind.some((text) => text.includes('bindFlexControls.call(this, b)')),
      'bindHUDListeners deve chamar todos os binders (o scanner não pode ter perdido o fim da função)'
    );
  });

  it('meta: o detector pega a regressão (handler aninhado que lê this.activeElement no disparo)', () => {
    const regressed = HUD_SRC.replace(
      /(const handleBgColorChange = \(\) => \{)/,
      '$1 this.store.recordStyleChange(this.activeElement, "backgroundColor", bgInput.value);'
    );
    assert.notEqual(regressed, HUD_SRC, 'o ponto de injeção da regressão sintética precisa existir');
    const offenders = liveSelectionReads(regressed).filter((r) => !(r.method in ALLOWED_LIVE_SELECTION_READS));
    assert.equal(offenders.length, 1);
    assert.equal(offenders[0].method, 'bindColorControls');
  });

  it('showForElement invalida os controles órfãos: fecha menu, encerra scrub e muda a geração', () => {
    const body = methodBody(HUD_SRC, /public showForElement\(/).text;
    assert.match(body, /renderEpoch/);
    assert.match(body, /closeFieldMenu\(\)/);
    assert.match(body, /activeScrub/);
  });
});

describe('(a) outros pontos de escrita: o alvo do gesto é capturado no INÍCIO, não relido a cada movimento', () => {
  const read = (rel) => fs.readFileSync(rel, 'utf8');

  it('SelectionOverlay: o redimensionamento (handleResizeMove / mouseup) usa o elemento capturado, não currentSelected', () => {
    const src = read('src-canvas/ui/selection-overlay.ts');
    const move = methodBody(src, /private handleResizeMove\([^\n]*\): void \{/).text;
    assert.doesNotMatch(move, /this\.currentSelected/, 'selecionar outro elemento no meio do arraste redimensionaria o novo selecionado');
    assert.match(move, /this\.resizeTarget/);
    const start = methodBody(src, /private startResizeDrag\([^)]*\): void \{/).text;
    assert.match(start, /this\.prepareResize\(this\.currentSelected, dir\)/);
    const prepare = methodBody(src, /private prepareResize\([^\n]*\): void \{/).text;
    assert.match(prepare, /this\.resizeTarget = el/);
    // o onUp também entrega o elemento redimensionado (não o selecionado de agora) para onAfterResize
    assert.match(start, /this\.finishResize\(\)/);
    const finish = methodBody(src, /private finishResize\(\): void \{/).text;
    assert.match(finish, /const resized = this\.resizeTarget/);
    assert.match(finish, /this\.onAfterResize\?\.\(resized\)/);
  });

  it('GizmoHandles e DragEngine: o arraste captura `el` antes dos listeners de mousemove', () => {
    const gizmo = read('src-canvas/ui/gizmo-handles.ts');
    for (const header of [/private startRadiusDrag\([^)]*\): void \{/, /private startPaddingDrag\([^)]*\): void \{/]) {
      const body = methodBody(gizmo, header).text;
      assert.match(body, /const el = this\.selectedElement;/);
      // depois da captura, handlers de movimento/soltar não releem this.selectedElement
      const afterCapture = body.slice(body.indexOf('const el = this.selectedElement;') + 40);
      assert.doesNotMatch(afterCapture, /this\.selectedElement/, `${header} relê a seleção durante o gesto`);
    }
    const drag = read('src-canvas/ui/drag-engine.ts');
    const startDrag = methodBody(drag, /public startDrag\(startX: number, startY: number, mods: DragStartMods = \{\}\): void \{/).text;
    const after = startDrag.slice(startDrag.indexOf('const el = this.selectedElement;') + 40);
    assert.doesNotMatch(after, /this\.selectedElement/, 'startDrag relê a seleção depois de capturar el');
  });
});
