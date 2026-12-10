import { readShadowHostSource } from './helpers/shadow-host-source.mjs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readFloatingHudSource } from './helpers/floating-hud-source.mjs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const shadowHostTs = readShadowHostSource();
const floatingHudTs = readFloatingHudSource();
const iconsTs = fs.readFileSync('src-canvas/ui/icons.ts', 'utf8');

describe('Floating HUD Layout & Styling (Regressão Bug HUD Horizontal Overflow)', () => {
  it('garante que .ajeito-hud força coluna vertical estrita via flex-direction: column !important', () => {
    // No Shadow DOM stylesheet do bundle e do TypeScript source
    assert.match(bundleContent, /\.ajeito-hud\s*\{[^}]*flex-direction:\s*column\s*!important/);
    assert.match(shadowHostTs, /\.ajeito-hud\s*\{[^}]*flex-direction:\s*column\s*!important/);
  });

  it('garante dimensões delimitadas e scroll vertical para .ajeito-hud', () => {
    // Largura 320px, max-width 320px, scroll vertical e overflow horizontal escondido
    assert.match(bundleContent, /\.ajeito-hud\s*\{[^}]*width:\s*320px/);
    assert.match(bundleContent, /\.ajeito-hud\s*\{[^}]*max-width:\s*320px/);
    assert.match(bundleContent, /\.ajeito-hud\s*\{[^}]*max-height:\s*calc\(100vh - 40px\)/);
    assert.match(bundleContent, /\.ajeito-hud\s*\{[^}]*overflow-y:\s*auto/);
    assert.match(bundleContent, /\.ajeito-hud\s*\{[^}]*overflow-x:\s*hidden/);

    assert.match(shadowHostTs, /\.ajeito-hud\s*\{[^}]*width:\s*320px/);
    assert.match(shadowHostTs, /\.ajeito-hud\s*\{[^}]*max-width:\s*320px/);
    assert.match(shadowHostTs, /\.ajeito-hud\s*\{[^}]*max-height:\s*calc\(100vh - 40px\)/);
    assert.match(shadowHostTs, /\.ajeito-hud\s*\{[^}]*overflow-y:\s*auto/);
    assert.match(shadowHostTs, /\.ajeito-hud\s*\{[^}]*overflow-x:\s*hidden/);
  });

  it('garante que FloatingHUD define inline flexDirection = "column" ao exibir', () => {
    // floating-hud.ts
    assert.match(floatingHudTs, /this\.hudEl\.style\.flexDirection\s*=\s*'column'/);
    // ajeito-canvas.js
    assert.match(bundleContent, /this\.hudEl\.style\.flexDirection\s*=\s*'column'/);
  });

  it('garante que .ajeito-section possui largura total e flex-shrink: 0', () => {
    assert.match(bundleContent, /\.ajeito-section\s*\{[^}]*width:\s*100%/);
    assert.match(bundleContent, /\.ajeito-section\s*\{[^}]*flex-shrink:\s*0/);
    assert.match(shadowHostTs, /\.ajeito-section\s*\{[^}]*width:\s*100%/);
    assert.match(shadowHostTs, /\.ajeito-section\s*\{[^}]*flex-shrink:\s*0/);
  });

  it('limita a largura do HUD à área disponível e mede a caixa renderizada', () => {
    for (const source of [floatingHudTs, bundleContent]) {
      assert.match(source, /Math\.min\(320, vw - 16\)/);
      assert.match(source, /const hud = this\.hudEl\.getBoundingClientRect\(\)/);
    }
  });

  it('permite arrastar continuamente no seletor de cor sem recriar o DOM (Regressão Color Drag)', () => {
    // Verifica que bgInput escuta 'input' e 'change' sem chamar renderContent()
    assert.match(floatingHudTs, /bgInput\?\.addEventListener\('input',\s*handleBgColorChange\)/);
    assert.match(floatingHudTs, /bgInput\?\.addEventListener\('change',\s*handleBgColorChange\)/);
    assert.match(floatingHudTs, /fgInput\?\.addEventListener\('input',\s*handleFgColorChange\)/);
    assert.match(floatingHudTs, /fgInput\?\.addEventListener\('change',\s*handleFgColorChange\)/);

    // No bundle compilado
    assert.match(bundleContent, /bgInput\??\.addEventListener\('input',\s*handleBgColorChange\)/);
    assert.match(bundleContent, /bgInput\??\.addEventListener\('change',\s*handleBgColorChange\)/);
    assert.match(bundleContent, /fgInput\??\.addEventListener\('input',\s*handleFgColorChange\)/);
    assert.match(bundleContent, /fgInput\??\.addEventListener\('change',\s*handleFgColorChange\)/);

    // Garante que updateWCAGBadge atualiza a pílula de contraste no lugar sem reconstruir o innerHTML
    assert.match(floatingHudTs, /const updateWCAGBadge\s*=/);
    assert.match(bundleContent, /const updateWCAGBadge\s*=/);
  });

  it('estiliza os seletores nativos de cor com webkit swatches arredondados', () => {
    assert.match(shadowHostTs, /\.ajeito-color-input::-webkit-color-swatch-wrapper/);
    assert.match(shadowHostTs, /\.ajeito-color-input::-webkit-color-swatch/);
    assert.match(bundleContent, /\.ajeito-color-input::-webkit-color-swatch-wrapper/);
    assert.match(bundleContent, /\.ajeito-color-input::-webkit-color-swatch/);
  });
});

describe('Floating HUD Accordions (Figma UI3 Collapsible Sections)', () => {
  it('1. Garante a existência dos ícones vetoriais chevronDown(12) e chevronRight(12) em icons.ts e no bundle', () => {
    assert.match(iconsTs, /chevronDown\(size\s*=\s*12\)/);
    assert.match(iconsTs, /chevronRight\(size\s*=\s*12\)/);
    assert.match(bundleContent, /chevronDown/);
    assert.match(bundleContent, /chevronRight/);
  });

  it('2. Agrupa as 6 seções em accordions identificados (colors, typography, borders, spacing, motion, disabled)', () => {
    assert.match(floatingHudTs, /renderAccordionSection\(\s*['"]colors['"]/);
    assert.match(floatingHudTs, /renderAccordionSection\(\s*['"]typography['"]/);
    assert.match(floatingHudTs, /renderAccordionSection\(\s*['"]borders['"]/);
    assert.match(floatingHudTs, /renderAccordionSection\(\s*['"]spacing['"]/);
    assert.match(floatingHudTs, /renderAccordionSection\(\s*['"]disabled['"]/);
    assert.match(floatingHudTs, /renderAccordionSection\(\s*['"]motion['"]/);

    assert.match(bundleContent, /renderAccordionSection\(\s*['"]colors['"]/);
    assert.match(bundleContent, /renderAccordionSection\(\s*['"]typography['"]/);
    assert.match(bundleContent, /renderAccordionSection\(\s*['"]borders['"]/);
    assert.match(bundleContent, /renderAccordionSection\(\s*['"]spacing['"]/);
    assert.match(bundleContent, /renderAccordionSection\(\s*['"]disabled['"]/);
    assert.match(bundleContent, /renderAccordionSection\(\s*['"]motion['"]/);
    assert.match(bundleContent, /data-accordion-id=/);
  });

  it('3. Cada accordion renderiza .ajeito-accordion-header com chevron rotacionável, título e badge', () => {
    assert.match(floatingHudTs, /class="[^"]*ajeito-accordion-header/);
    assert.match(floatingHudTs, /class="ajeito-accordion-title"/);
    assert.match(floatingHudTs, /class="ajeito-accordion-chevron"/);
    assert.match(floatingHudTs, /class="ajeito-accordion-status"/);
    assert.match(floatingHudTs, /class="ajeito-accordion-body"/);

    assert.match(bundleContent, /ajeito-accordion-header/);
    assert.match(bundleContent, /ajeito-accordion-title/);
    assert.match(bundleContent, /ajeito-accordion-chevron/);
    assert.match(bundleContent, /ajeito-accordion-status/);
    assert.match(bundleContent, /ajeito-accordion-body/);
  });

  it('4. FloatingHUD mantém o estado openSections (Set<string>) para persistência durante a sessão', () => {
    assert.match(floatingHudTs, /openSections:\s*Set<string>\s*=\s*new\s*Set<string>/);
    assert.match(floatingHudTs, /this\.openSections\.has\(/);
    assert.match(floatingHudTs, /this\.openSections\.add\(/);
    assert.match(floatingHudTs, /this\.openSections\.delete\(/);

    assert.match(bundleContent, /openSections/);
  });

  it('5. Acessibilidade e Teclado: triggers nativos <button type="button" class="ajeito-accordion-trigger"> com aria-expanded e aria-controls', () => {
    assert.match(floatingHudTs, /<button type="button" class="ajeito-accordion-trigger"/);
    assert.match(floatingHudTs, /aria-expanded=/);
    assert.match(floatingHudTs, /aria-controls="ajeito-accordion-body-\$\{sectionId\}"/);
    assert.match(floatingHudTs, /data-accordion-header="\$\{sectionId\}"/);

    assert.match(bundleContent, /<button type="button" class="ajeito-accordion-trigger"/);
    assert.match(bundleContent, /aria-expanded/);
    assert.match(bundleContent, /aria-controls="ajeito-accordion-body-/);
  });

  it('6. Estilização no Shadow DOM com Figma UI3: hover sutil, divisórias sutis de 1px e rotação suave do chevron', () => {
    // Trigger nativo com pointer, padding 6px 8px e hover sutil rgba(255, 255, 255, 0.04)
    assert.match(shadowHostTs, /\.ajeito-accordion-trigger\s*\{[^}]*cursor:\s*pointer/);
    assert.match(shadowHostTs, /\.ajeito-accordion-trigger\s*\{[^}]*padding:\s*6px 8px/);
    assert.match(shadowHostTs, /\.ajeito-accordion-trigger:hover\s*\{[^}]*background:\s*rgba\(255,\s*255,\s*255,\s*0\.04\)/);

    // Divisórias sutis de 1px border-top
    assert.match(shadowHostTs, /\.ajeito-accordion-item\s*\{[^}]*border-top:\s*1px solid rgba\(255,\s*255,\s*255,\s*0\.06\)/);

    // Chevron rotacionável 0deg -> 90deg
    assert.match(shadowHostTs, /\.ajeito-accordion-chevron\s*\{[^}]*transform:\s*rotate\(0deg\)/);
    assert.match(shadowHostTs, /\.ajeito-accordion-item--open \.ajeito-accordion-chevron\s*\{[^}]*transform:\s*rotate\(90deg\)/);

    // Também presente no bundle compilado
    assert.match(bundleContent, /\.ajeito-accordion-header\s*\{/);
    assert.match(bundleContent, /\.ajeito-accordion-trigger\s*\{/);
    assert.match(bundleContent, /\.ajeito-accordion-item\s*\{/);
    assert.match(bundleContent, /\.ajeito-accordion-chevron\s*\{/);
    assert.match(bundleContent, /\.ajeito-accordion-item--open \.ajeito-accordion-chevron\s*\{/);
  });
});

describe('Exibição Contextual Inteligente & Memória do Usuário (Smart Contextual HUD)', () => {
  // Extrai a função inferOptimalOpenSections e helpers diretamente do bundle
  const inferOptimalCode = (() => {
    const start = bundleContent.indexOf('const TEXT_PURE_TAGS');
    const end = bundleContent.indexOf('return sections;\n  }');
    if (start === -1 || end === -1) {
      throw new Error('Não foi possível encontrar inferOptimalOpenSections e dependências no bundle');
    }
    return bundleContent.slice(start, end + 20);
  })();
  const inferOptimalOpenSections = new Function(`${inferOptimalCode}; return inferOptimalOpenSections;`)();

  it('1. Contratos no TypeScript e no Bundle: inferOptimalOpenSections e userExpandedSections declarados', () => {
    // Declarações no TypeScript
    assert.match(floatingHudTs, /inferOptimalOpenSections/);
    assert.match(floatingHudTs, /public userExpandedSections:\s*Map<HTMLElement\s*\|\s*string,\s*Set<string>>/);
    assert.match(floatingHudTs, /public applyContextualSections\(/);
    assert.match(floatingHudTs, /this\.applyContextualSections\(primary,\s*rec\)/);
    assert.match(floatingHudTs, /this\.recordUserSectionOverride\(el,\s*sectionId,\s*willBeOpen\)/);

    // Presença no bundle compilado
    assert.match(bundleContent, /function inferOptimalOpenSections/);
    assert.match(bundleContent, /userExpandedSections/);
    assert.match(bundleContent, /applyContextualSections/);
  });

  it('2. Elementos de Texto Puro (H1-H6, P, SPAN, LABEL, B, STRONG, EM) abrem Tipografia e Cores por padrão', () => {
    const textTags = ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'P', 'SPAN', 'LABEL', 'B', 'STRONG', 'EM'];

    for (const tag of textTags) {
      const el = {
        tagName: tag,
        textContent: 'Texto de Exemplo',
        children: [],
        childNodes: [{ nodeType: 3, textContent: 'Texto de Exemplo' }],
        getAttribute: () => null,
      };

      const sections = inferOptimalOpenSections(el, 'atom');

      // Abre por padrão
      assert.equal(sections.has('colors'), true, `Tag <${tag}> deve abrir 'colors' por padrão`);
      assert.equal(sections.has('typography'), true, `Tag <${tag}> deve abrir 'typography' por padrão`);

      // Mantém fechado por padrão
      assert.equal(sections.has('spacing'), false, `Tag <${tag}> deve manter 'spacing' fechado por padrão`);
      assert.equal(sections.has('borders'), false, `Tag <${tag}> deve manter 'borders' fechado por padrão`);
      assert.equal(sections.has('motion'), false, `Tag <${tag}> deve manter 'motion' fechado por padrão`);
      assert.equal(sections.has('disabled'), false, `Tag <${tag}> deve manter 'disabled' fechado por padrão`);
    }
  });

  it('3. Containers de Layout (DIV, SECTION, ARTICLE, MAIN, ASIDE, NAV, UL, FORM, CARD) abrem Espaçamento e Bordas por padrão', () => {
    const containerTags = ['DIV', 'SECTION', 'ARTICLE', 'MAIN', 'ASIDE', 'NAV', 'UL', 'FORM', 'CARD'];

    for (const tag of containerTags) {
      const el = {
        tagName: tag,
        children: [],
        childNodes: [],
        getAttribute: () => null,
      };

      const sections = inferOptimalOpenSections(el, 'molecule');

      // Abre por padrão
      assert.equal(sections.has('spacing'), true, `Tag <${tag}> deve abrir 'spacing' por padrão`);
      assert.equal(sections.has('borders'), true, `Tag <${tag}> deve abrir 'borders' por padrão`);
      assert.equal(sections.has('colors'), true, `Tag <${tag}> deve abrir 'colors' por padrão`);

      // Mantém fechado por padrão
      assert.equal(sections.has('typography'), false, `Tag <${tag}> deve manter 'typography' fechado por padrão`);
      assert.equal(sections.has('disabled'), false, `Tag <${tag}> deve manter 'disabled' fechado por padrão`);
      assert.equal(sections.has('motion'), false, `Tag <${tag}> deve manter 'motion' fechado por padrão`);
    }
  });

  it('4. Elementos de Link (<a>): texto puro abre Tipografia, enquanto link com filhos de bloco abre Espaçamento/Bordas', () => {
    // <a> sem filhos de bloco (Texto Puro)
    const linkText = {
      tagName: 'A',
      textContent: 'Clique aqui',
      children: [],
      childNodes: [{ nodeType: 3, textContent: 'Clique aqui' }],
      getAttribute: () => null,
    };
    const sectionsText = inferOptimalOpenSections(linkText, 'atom');
    assert.equal(sectionsText.has('typography'), true);
    assert.equal(sectionsText.has('colors'), true);
    assert.equal(sectionsText.has('spacing'), false);
    assert.equal(sectionsText.has('borders'), false);

    // <a> contendo elementos de bloco como <div> ou <section> (Container)
    const linkBlock = {
      tagName: 'A',
      textContent: '',
      children: [{ tagName: 'DIV' }],
      childNodes: [],
      getAttribute: () => null,
    };
    const sectionsBlock = inferOptimalOpenSections(linkBlock, 'molecule');
    assert.equal(sectionsBlock.has('spacing'), true);
    assert.equal(sectionsBlock.has('borders'), true);
    assert.equal(sectionsBlock.has('colors'), true);
    assert.equal(sectionsBlock.has('typography'), false);
  });

  it('5. Controles Interativos (BUTTON, INPUT, TEXTAREA, SELECT, role="button"): abrem Cores, Bordas e Espaçamento (+ Tipografia se houver texto direto)', () => {
    // Botão com texto direto: abre colors, borders, spacing E typography
    const btnWithText = {
      tagName: 'BUTTON',
      textContent: 'Salvar Alterações',
      children: [],
      childNodes: [{ nodeType: 3, textContent: 'Salvar Alterações' }],
      getAttribute: () => null,
    };
    const sectionsBtnText = inferOptimalOpenSections(btnWithText, 'atom');
    assert.equal(sectionsBtnText.has('colors'), true);
    assert.equal(sectionsBtnText.has('borders'), true);
    assert.equal(sectionsBtnText.has('spacing'), true);
    assert.equal(sectionsBtnText.has('typography'), true);

    // Botão com role="button" e texto
    const divRoleBtn = {
      tagName: 'DIV',
      textContent: 'Ação Personalizada',
      children: [],
      childNodes: [{ nodeType: 3, textContent: 'Ação Personalizada' }],
      getAttribute: (k) => (k === 'role' ? 'button' : null),
    };
    const sectionsRoleBtn = inferOptimalOpenSections(divRoleBtn, 'atom');
    assert.equal(sectionsRoleBtn.has('colors'), true);
    assert.equal(sectionsRoleBtn.has('borders'), true);
    assert.equal(sectionsRoleBtn.has('spacing'), true);
    assert.equal(sectionsRoleBtn.has('typography'), true);

    // Botão puramente de ícone (sem texto direto): abre colors, borders, spacing mas mantém typography fechado
    const btnIconOnly = {
      tagName: 'BUTTON',
      textContent: '',
      children: [{ tagName: 'SVG' }],
      childNodes: [],
      getAttribute: () => null,
    };
    const sectionsBtnIcon = inferOptimalOpenSections(btnIconOnly, 'atom');
    assert.equal(sectionsBtnIcon.has('colors'), true);
    assert.equal(sectionsBtnIcon.has('borders'), true);
    assert.equal(sectionsBtnIcon.has('spacing'), true);
    assert.equal(sectionsBtnIcon.has('typography'), false);

    // Inputs e Selects
    for (const ctrlTag of ['INPUT', 'TEXTAREA', 'SELECT']) {
      const ctrl = {
        tagName: ctrlTag,
        children: [],
        childNodes: [],
        getAttribute: () => null,
      };
      const sectionsCtrl = inferOptimalOpenSections(ctrl, 'atom');
      assert.equal(sectionsCtrl.has('colors'), true);
      assert.equal(sectionsCtrl.has('borders'), true);
      assert.equal(sectionsCtrl.has('spacing'), true);
    }
  });

  it('6. Elementos com Estados Específicos: se activeStateTarget === "disabled" ou atributo disabled, abre a seção disabled', () => {
    // Via argumento activeStateTarget === 'disabled'
    const normalBtn = {
      tagName: 'BUTTON',
      textContent: 'Desativado',
      children: [],
      childNodes: [{ nodeType: 3, textContent: 'Desativado' }],
      getAttribute: () => null,
    };
    const sectionsDisabledTarget = inferOptimalOpenSections(normalBtn, 'atom', 'disabled');
    assert.equal(sectionsDisabledTarget.has('disabled'), true);

    // Via atributo HTML disabled / disabled property
    const disabledAttrBtn = {
      tagName: 'BUTTON',
      textContent: 'Desativado',
      children: [],
      childNodes: [{ nodeType: 3, textContent: 'Desativado' }],
      hasAttribute: (a) => a === 'disabled',
      getAttribute: () => null,
      disabled: true,
    };
    const sectionsDisabledAttr = inferOptimalOpenSections(disabledAttrBtn, 'atom');
    assert.equal(sectionsDisabledAttr.has('disabled'), true);
  });

  it('7. Respeito à Memória do Usuário (User Override): userExpandedSections preserva customizações e cliques repetidos não forçam fechamento', () => {
    const userExpandedSections = new Map();
    const mockH1 = {
      tagName: 'H1',
      textContent: 'Título Principal',
      children: [],
      childNodes: [{ nodeType: 3, textContent: 'Título Principal' }],
      getAttribute: () => null,
    };

    // 1ª Seleção: abre apenas colors e typography
    const defaultSections = new Set(inferOptimalOpenSections(mockH1, 'atom'));
    assert.equal(defaultSections.has('typography'), true);
    assert.equal(defaultSections.has('spacing'), false);

    // Usuário expande manualmente a seção 'spacing'
    defaultSections.add('spacing');
    userExpandedSections.set(mockH1, new Set(defaultSections));
    userExpandedSections.set('h1', new Set(defaultSections));

    // Simulação do applyContextualSections no 2º clique (clique repetido no mesmo elemento)
    const typeKey = mockH1.tagName.toLowerCase();
    const elementOverride = userExpandedSections.get(mockH1);
    const typeOverride = userExpandedSections.get(typeKey);

    let resolvedSections;
    if (elementOverride) {
      resolvedSections = new Set(elementOverride);
    } else if (typeOverride) {
      resolvedSections = new Set(typeOverride);
    } else {
      resolvedSections = new Set(inferOptimalOpenSections(mockH1, 'atom'));
    }

    // Garante que a preferência do usuário foi preservada (spacing continua aberto!)
    assert.equal(resolvedSections.has('spacing'), true);
    assert.equal(resolvedSections.has('typography'), true);
    assert.equal(resolvedSections.has('colors'), true);

    // Usuário agora fecha manualmente 'typography'
    resolvedSections.delete('typography');
    userExpandedSections.set(mockH1, new Set(resolvedSections));
    userExpandedSections.set('h1', new Set(resolvedSections));

    // Novo clique no elemento: typography NÃO deve forçar reabertura
    const reopened = userExpandedSections.get(mockH1);
    assert.equal(reopened.has('typography'), false);
    assert.equal(reopened.has('spacing'), true);
  });
});

describe('Floating HUD Anti-Collision, Sticky Header & Scrollbar', () => {
  it('limita a posição automática ou arrastada ao espaço útil, incluindo zoom', () => {
    for (const source of [floatingHudTs, bundleContent]) {
      assert.match(source, /window\.visualViewport/);
      assert.match(source, /const maxX = minX \+ vw - hud\.width - 16/);
      assert.match(source, /const maxY = bottom - hud\.height/);
      assert.match(source, /Math\.max\(minY, Math\.min\(maxY, y\)\)/);
      assert.match(source, /this\.userDraggedPosition\?\.x/);
    }
  });

  it('garante cabeçalho sticky (.ajeito-hud-sticky-header) e corpo com scroll isolado (.ajeito-hud-body)', () => {
    assert.match(floatingHudTs, /<div class="ajeito-hud-sticky-header">/);
    assert.match(floatingHudTs, /<div class="ajeito-hud-body" role="tabpanel"/);
    assert.match(bundleContent, /ajeito-hud-sticky-header/);
    assert.match(bundleContent, /ajeito-hud-body/);

    for (const src of [shadowHostTs, bundleContent]) {
      assert.match(src, /\.ajeito-hud-sticky-header\s*\{[^}]*position:\s*sticky/);
      assert.match(src, /\.ajeito-hud-sticky-header\s*\{[^}]*top:\s*0/);
      assert.match(src, /\.ajeito-hud-sticky-header\s*\{[^}]*z-index:\s*10/);
      assert.match(src, /\.ajeito-hud-sticky-header\s*\{[^}]*background:\s*var\(--ajeito-bg-surface\)/);

      assert.match(src, /\.ajeito-hud-body\s*\{[^}]*max-height:\s*calc\(100vh - 84px\)/);
      assert.match(src, /\.ajeito-hud-body\s*\{[^}]*overflow-y:\s*auto/);
      assert.match(src, /\.ajeito-hud-body\s*\{[^}]*overscroll-behavior:\s*contain/);
    }
  });

  it('aplica estilização minimalista de scrollbar (4px, track transparente, thumb 0.16 / 0.3 hover) no Shadow DOM', () => {
    for (const src of [shadowHostTs, bundleContent]) {
      assert.match(src, /\.ajeito-hud-body::-webkit-scrollbar\s*\{[^}]*width:\s*4px/);
      assert.match(src, /\.ajeito-hud-body::-webkit-scrollbar-track\s*\{[^}]*background:\s*transparent/);
      assert.match(
        src,
        /\.ajeito-hud-body::-webkit-scrollbar-thumb\s*\{[^}]*background:\s*rgba\(255,\s*255,\s*255,\s*0\.16\)[^}]*border-radius:\s*9999px/
      );
      assert.match(
        src,
        /\.ajeito-hud-body::-webkit-scrollbar-thumb:hover\s*\{[^}]*background:\s*rgba\(255,\s*255,\s*255,\s*0\.3\)/
      );
    }
  });
});
