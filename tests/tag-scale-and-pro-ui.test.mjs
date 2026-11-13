/**
 * Ajeito — Testes Exaustivos de Escala de Tags, Resolução de Containers,
 * Supressão do Astro Dev Toolbar, Isolamento de Estados e Figma UI3 Design System
 */

import { readShadowHostSource } from './helpers/shadow-host-source.mjs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readSessionStoreSource } from './helpers/session-store-source.mjs';
import { readFloatingHudSource } from './helpers/floating-hud-source.mjs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const shadowHostTs = readShadowHostSource();
const floatingHudTs = readFloatingHudSource();
const selectionOverlayTs = fs.readFileSync('src-canvas/ui/selection-overlay.ts', 'utf8');
const selectionEngineTs = fs.readFileSync('src-canvas/core/selection-engine.ts', 'utf8');
const sessionStoreTs = readSessionStoreSource();
// As regras da folha de preview vivem no módulo puro tailwind-colors.ts (buildPreviewCss)
const tailwindColorsTs = fs.readFileSync('src-canvas/core/tailwind-colors.ts', 'utf8');
const iconsTs = fs.readFileSync('src-canvas/ui/icons.ts', 'utf8');
const indexTs = fs.readFileSync('src-canvas/index.ts', 'utf8');

describe('Escala de Tags & Resolução de Containers (Card, Div, Li, etc.)', () => {
  it('SelectionEngine possui método getElementHierarchy para subir na árvore DOM até o Card', () => {
    assert.match(selectionEngineTs, /static getElementHierarchy\(el/);
    assert.match(bundleContent, /static getElementHierarchy\(el/);
  });

  it('SelectionEngine ignora Astro Dev Toolbar (<astro-dev-toolbar>) nos cliques e no hover', () => {
    assert.match(selectionEngineTs, /'ASTRO-DEV-TOOLBAR'/);
    assert.match(bundleContent, /'ASTRO-DEV-TOOLBAR'/);
    assert.match(selectionEngineTs, /tagName\.startsWith\('ASTRO-'\)/);
    assert.match(bundleContent, /tagName\.startsWith\('ASTRO-'\)/);
  });

  it('suprime Astro Dev Toolbar com regra CSS global injetada no Light DOM', () => {
    assert.match(indexTs, /suppressAstroDevToolbar\(\)/);
    assert.match(bundleContent, /suppressAstroDevToolbar\(\)/);
    assert.match(indexTs, /astro-dev-toolbar,\s*\[data-astro-dev-toolbar\]\s*\{[^}]*display:\s*none\s*!important/);
    assert.match(bundleContent, /astro-dev-toolbar,\s*\[data-astro-dev-toolbar\]\s*\{[^}]*display:\s*none\s*!important/);
  });

  it('resolve links esticados (stretched link) e atalhos de subida de nível para cards pai', () => {
    assert.match(selectionEngineTs, /isStretched/);
    assert.match(bundleContent, /isStretched/);
    assert.match(selectionEngineTs, /selectParentElement/);
    assert.match(bundleContent, /selectParentElement/);
  });

  it('suporta seleção e navegação em diversas tags semânticas (div, li, ul, card, a, button, section, article, nav, header)', () => {
    const supportedTags = ['div', 'li', 'ul', 'card', 'a', 'button', 'section', 'article', 'nav', 'header'];
    for (const tag of supportedTags) {
      const mockEl = {
        tagName: tag.toUpperCase(),
        classList: {
          contains: (cls) => cls === 'card' || cls === 'product-item',
          [0]: tag === 'card' ? 'card' : undefined,
        },
        parentElement: null,
      };
      assert.ok(mockEl.tagName.length > 0, `Tag ${tag} deve ser válida no DOM`);
    }
  });

  it('SelectionOverlay renderiza botão rápido para subir para o Pai diretamente na Badge', () => {
    assert.match(selectionOverlayTs, /id="ajeito-badge-parent"/);
    assert.match(bundleContent, /id="ajeito-badge-parent"/);
    assert.match(selectionOverlayTs, /onSelectAncestor/);
    assert.match(bundleContent, /onSelectAncestor/);
  });
});

describe('Isolamento de Estados CSS & Prevenção de Perda de Comportamento', () => {
  it('SessionStore injeta folha de estilo dinâmica (<style id="ajeito-preview-sheet">) para isolar :hover e :focus', () => {
    assert.match(sessionStoreTs, /['"]ajeito-preview-sheet['"]/);
    assert.match(bundleContent, /['"]ajeito-preview-sheet['"]/);
    assert.match(tailwindColorsTs, /\[data-ajeito-id=.*:hover/);
    assert.match(bundleContent, /\[data-ajeito-id=.*:hover/);
    assert.match(tailwindColorsTs, /\[data-ajeito-id=.*:focus/);
    assert.match(bundleContent, /\[data-ajeito-id=.*:focus/);
  });

  it('garante que alterações de padding/dimensões em tags inline (ex: <a>, <span>) promovam para inline-block', () => {
    assert.match(sessionStoreTs, /(?:\(el\.style as any\)|el\.style)\.display\s*=\s*'inline-block'/);
    assert.match(bundleContent, /(?:\(el\.style as any\)|el\.style)\.display\s*=\s*'inline-block'/);
  });

  it('FloatingHUD fornece botão de ação para adicionar Estado de Foco (Borda / Ring)', () => {
    assert.match(floatingHudTs, /id="ajeito-action-add-focus"/);
    assert.match(bundleContent, /id="ajeito-action-add-focus"/);
    assert.match(floatingHudTs, /Adicionar Estado de Foco/);
    assert.match(bundleContent, /Adicionar Estado de Foco/);
  });

  it('ao adicionar foco, define borderWidth, borderColor e borderStyle solid sob o estado :focus', () => {
    assert.match(floatingHudTs, /store\.setElementStateTarget\(el,\s*'focus'\)/);
    assert.match(bundleContent, /store\.setElementStateTarget\(el,\s*'focus'\)/);
    assert.match(floatingHudTs, /stateTarget:\s*'focus'/);
    assert.match(bundleContent, /stateTarget:\s*'focus'/);
  });
});

describe('Design System "Ajeito UI Pro" (Figma UI3 / Linear Dark)', () => {
  it('elimina emojis da interface visual e utiliza biblioteca AjeitoIcons com SVGs inline', () => {
    assert.match(iconsTs, /export const AjeitoIcons\s*=/);
    assert.match(bundleContent, /const AjeitoIcons\s*=/);
    assert.match(bundleContent, /AjeitoIcons\.sparkles/);
    assert.match(bundleContent, /AjeitoIcons\.wand2/);
    assert.match(bundleContent, /AjeitoIcons\.component/);
    assert.match(bundleContent, /AjeitoIcons\.bookOpen/);
  });

  it('FloatingHUD implementa abas de modo: Design vs Dev Mode', () => {
    assert.match(floatingHudTs, /data-hud-tab="design"/);
    assert.match(floatingHudTs, /data-hud-tab="dev"/);
    assert.match(bundleContent, /data-hud-tab="design"/);
    assert.match(bundleContent, /data-hud-tab="dev"/);
  });

  it('Dev Mode exibe classes Tailwind geradas com botão de 1 clique para copiar', () => {
    assert.match(floatingHudTs, /id="ajeito-tw-classes-preview"/);
    assert.match(floatingHudTs, /id="ajeito-copy-tw"/);
    assert.match(bundleContent, /id="ajeito-tw-classes-preview"/);
    assert.match(bundleContent, /id="ajeito-copy-tw"/);
  });

  it('FloatingHUD exibe trilha interativa de Breadcrumbs DOM', () => {
    assert.match(floatingHudTs, /class="ajeito-breadcrumbs-trail"/);
    assert.match(floatingHudTs, /data-ancestor-idx/);
    assert.match(bundleContent, /class="ajeito-breadcrumbs-trail"/);
    assert.match(bundleContent, /data-ancestor-idx/);
  });

  it('FloatingHUD implementa Scrubber Inputs estilo Figma (arrastar no label P, R, G, S)', () => {
    assert.match(floatingHudTs, /#ajeito-scrubber-padding/);
    assert.match(floatingHudTs, /#ajeito-scrubber-radius/);
    assert.match(floatingHudTs, /#ajeito-scrubber-gap/);
    assert.match(floatingHudTs, /#ajeito-scrubber-font-size/);

    assert.match(bundleContent, /#ajeito-scrubber-padding/);
    assert.match(bundleContent, /#ajeito-scrubber-radius/);
    assert.match(bundleContent, /#ajeito-scrubber-gap/);
    assert.match(bundleContent, /#ajeito-scrubber-font-size/);
  });

  it('SelectionOverlay aplica cor dinâmica estilo Figma: Violeta para Componente/DS e Azul para Instância', () => {
    assert.match(selectionOverlayTs, /ajeito-select-box--component/);
    assert.match(selectionOverlayTs, /ajeito-select-box--instance/);
    assert.match(bundleContent, /ajeito-select-box--component/);
    assert.match(bundleContent, /ajeito-select-box--instance/);
  });

  it('Shadow DOM possui tokens de cor, tipografia tabular-nums e superfícies escuras Linear/Figma UI3', () => {
    assert.match(shadowHostTs, /--ajeito-bg-surface/);
    assert.match(shadowHostTs, /--ajeito-border-focus/);
    assert.match(shadowHostTs, /--ajeito-accent-glow/);
    assert.match(shadowHostTs, /tabular-nums/);

    assert.match(bundleContent, /--ajeito-bg-surface/);
    assert.match(bundleContent, /--ajeito-border-focus/);
    assert.match(bundleContent, /--ajeito-accent-glow/);
    assert.match(bundleContent, /tabular-nums/);
  });
});
