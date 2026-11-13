/**
 * Ajeito — Floating HUD (Inspector Visual estilo Figma UI3 / Linear Dark)
 * Exibe os controles contextuais ao lado do elemento selecionado:
 * 1. Abas de Modo: `Design` vs `Dev Mode`
 * 2. Trilha de Navegação Hierárquica (Breadcrumbs DOM: `ul > li > div.card > a`)
 * 3. Seletor de Escopo de Aplicação (`Só na Tela`, `Comp. Base`, `DS + Docs`)
 * 4. Seletor de Escopo de Lista (`Todos os itens` vs `Só este item`)
 * 5. CASCATA CSS: Estados e Comportamentos (`Padrão`, `Hover`, `Foco`, `Aberto`)
 *    + Ação explícita `+ Adicionar Foco (Borda / Ring)` para novos comportamentos
 * 6. Swatches de Cor Profissionais com Hex em fonte monoespaçada + EyeDropper + WCAG 2.1 ao vivo
 * 7. Scrubber Inputs Estilo Figma com Pointer Lock API (arraste infinito e aceleração com teclas modificadoras Shift/Alt/Ctrl)
 * 8. Edição de texto inline ao dar duplo clique
 */

import type {
  AtomicDesignRole,
  ComponentStackFrame,
  ElementModificationRecord,
  InteractiveStateTarget,
  ListContextInfo,
  ListScopeMode,
  PreservedChildNodeInfo,
  RichTextFormatTag,
  TargetScopeMode,
} from '../types/schema';
import { EventShield } from '../core/event-shield';
import {
  detectInterpolations,
  detectPreservedChildren,
  extractRichTextTags,
  inferOptimalOpenSections,
} from '../core/fiber-inspector';
import { SelectionEngine } from '../core/selection-engine';
import { SessionStore } from '../core/session-store';
import { AjeitoIcons } from './icons';

function escapeHtml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function detectCssModuleClass(
  rawClasses: string,
  componentName?: string,
  tagName?: string
): { className: string; isExistingModule: boolean } {
  if (rawClasses) {
    const list = rawClasses.trim().split(/\s+/);
    for (const cls of list) {
      // 1. Next.js / Webpack / CRA: Component_local__hash (ex: Button_button__1a2b3)
      const m1 = cls.match(/^[A-Za-z0-9-]+_([a-zA-Z][a-zA-Z0-9_-]*)__[a-zA-Z0-9_-]+$/);
      if (m1) return { className: m1[1], isExistingModule: true };

      // 2. Vite / Rollup: _local_hash_index ou _local_hash (ex: _button_1x8e2_1)
      const m2 = cls.match(/^_([a-zA-Z][a-zA-Z0-9_-]*)_[a-zA-Z0-9]{4,}(?:_\d+)?$/);
      if (m2) return { className: m2[1], isExistingModule: true };

      // 3. Scoped genérico: local_hash (ex: button_8f32a) evitando utilitários do Tailwind
      const m3 = cls.match(/^([a-zA-Z][a-zA-Z0-9-]*)_[a-f0-9]{4,}$/i);
      if (m3 && !/^(bg|text|border|p|m|gap|rounded|w|h|flex|grid)_/.test(cls)) {
        return { className: m3[1], isExistingModule: true };
      }
    }
  }

  // Fallback semântico a partir do nome do componente ou da tag
  if (componentName && componentName !== 'Unknown' && !/^(div|span|button|section|article)$/i.test(componentName)) {
    const c = componentName.charAt(0).toLowerCase() + componentName.slice(1);
    return { className: c, isExistingModule: false };
  }

  if (tagName) {
    const t = tagName.toLowerCase();
    const tagMap: Record<string, string> = {
      button: 'button',
      a: 'link',
      h1: 'title',
      h2: 'heading',
      h3: 'subheading',
      input: 'input',
      textarea: 'textarea',
      ul: 'list',
      li: 'item',
      nav: 'nav',
      header: 'header',
      footer: 'footer',
      div: 'container',
      span: 'label',
      img: 'image',
      section: 'section',
      article: 'article',
      p: 'text',
      form: 'form',
      table: 'table',
    };
    return { className: tagMap[t] || t, isExistingModule: false };
  }

  return { className: 'root', isExistingModule: false };
}

export function getCssModuleFileName(fileName?: string | null, componentName?: string): string {
  if (fileName) {
    const base = fileName.split(/[\\/]/).pop() || '';
    if (base) {
      return base.replace(/\.(tsx?|jsx?|vue|svelte|html)$/, '.module.css');
    }
  }
  const name = componentName && componentName !== 'Unknown' ? componentName : 'Component';
  return `${name}.module.css`;
}

/**
 * Resolve o arquivo `.module.css` real do elemento, em ordem de confiabilidade:
 *  1. Vite (dev): a folha injetada `<style data-vite-dev-id="/src/Foo.module.css">` que contém a classe com hash;
 *  2. Webpack / Next / CRA: o prefixo da classe (`Foo_button__hash` -> `Foo.module.css`);
 *  3. Heurística por `fileName`/`componentName` (`getCssModuleFileName`).
 * O `fileName` do Fiber costuma ser o local onde o JSX foi escrito (call-site), não a definição do componente.
 */
export function resolveCssModuleFileName(
  rawClasses: string,
  fileName?: string | null,
  componentName?: string,
  doc?: Document | null
): string {
  const tokens = (rawClasses || '').trim().split(/\s+/).filter(Boolean);
  const targetDoc = doc ?? (typeof document !== 'undefined' ? document : null);

  if (targetDoc && tokens.length > 0) {
    try {
      const sheets = targetDoc.querySelectorAll('style[data-vite-dev-id]');
      for (const sheet of Array.from(sheets)) {
        const devId = sheet.getAttribute('data-vite-dev-id') || '';
        if (!/\.module\.(css|scss|sass|less)(\?|$)/.test(devId)) continue;
        const css = sheet.textContent || '';
        if (tokens.some((t) => css.includes(`.${t}`))) {
          const base = devId.split('?')[0].split(/[\\/]/).pop();
          if (base) return base;
        }
      }
    } catch {
      /* ignora e segue para heurísticas */
    }
  }

  for (const token of tokens) {
    const m = token.match(/^([A-Za-z0-9-]+)_[a-zA-Z][a-zA-Z0-9_-]*__[a-zA-Z0-9_-]+$/);
    if (m) return `${m[1]}.module.css`;
  }

  return getCssModuleFileName(fileName, componentName);
}

const CSS_PROP_MAP: Record<string, string> = {
  backgroundColor: 'background-color',
  borderRadius: 'border-radius',
  borderTopLeftRadius: 'border-top-left-radius',
  borderTopRightRadius: 'border-top-right-radius',
  borderBottomLeftRadius: 'border-bottom-left-radius',
  borderBottomRightRadius: 'border-bottom-right-radius',
  borderWidth: 'border-width',
  borderColor: 'border-color',
  borderStyle: 'border-style',
  fontSize: 'font-size',
  fontWeight: 'font-weight',
  lineHeight: 'line-height',
  letterSpacing: 'letter-spacing',
  textAlign: 'text-align',
  paddingTop: 'padding-top',
  paddingRight: 'padding-right',
  paddingBottom: 'padding-bottom',
  paddingLeft: 'padding-left',
  marginTop: 'margin-top',
  marginRight: 'margin-right',
  marginBottom: 'margin-bottom',
  marginLeft: 'margin-left',
  flexDirection: 'flex-direction',
  alignItems: 'align-items',
  justifyContent: 'justify-content',
  boxShadow: 'box-shadow',
  transitionProperty: 'transition-property',
  transitionDuration: 'transition-duration',
  transitionTimingFunction: 'transition-timing-function',
};

/** Arredonda valores medidos do navegador (ex.: 13.3333px -> 13.33px) para ficarem legíveis no diff. */
function tidyCssValue(value: string): string {
  return value.replace(/(\d+\.\d{3,})(px|rem|em|%)?/g, (_m, num: string, unit?: string) => {
    return `${parseFloat(parseFloat(num).toFixed(2))}${unit || ''}`;
  });
}

function toKebabCase(prop: string): string {
  if (CSS_PROP_MAP[prop]) return CSS_PROP_MAP[prop];
  return prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

export function generateCssModuleRule(
  record: ElementModificationRecord,
  className: string
): { rules: string; diffLines: string[]; cleanCss: string; hasStyles: boolean } {
  const diffLines: string[] = [];
  const cleanLines: string[] = [];
  let hasStyles = false;

  // 1. Bloco Principal (.className)
  const baseDiffs = record.cascadeDiffs?.default || {};
  const baseEntries = Object.entries(baseDiffs).filter(([_, d]) => !d.isPreloaded);

  const nudge = record.geometryDiff?.nudgeOffset;
  const geomW = record.geometryDiff?.width;
  const geomH = record.geometryDiff?.height;

  const hasBaseContent = baseEntries.length > 0 || Boolean(nudge) || Boolean(geomW) || Boolean(geomH);

  diffLines.push(`.${className} {`);
  cleanLines.push(`.${className} {`);

  if (hasBaseContent) {
    hasStyles = true;
    for (const [prop, diff] of baseEntries) {
      const kebab = toKebabCase(prop);
      if (diff.before && diff.before !== diff.after) {
        diffLines.push(`-  ${kebab}: ${tidyCssValue(diff.before)};`);
      }
      diffLines.push(`+  ${kebab}: ${tidyCssValue(diff.after)};`);
      cleanLines.push(`  ${kebab}: ${tidyCssValue(diff.after)};`);
    }

    if (nudge && (nudge.deltaX !== 0 || nudge.deltaY !== 0)) {
      diffLines.push(`+  transform: translate(${nudge.deltaX}px, ${nudge.deltaY}px);`);
      cleanLines.push(`  transform: translate(${nudge.deltaX}px, ${nudge.deltaY}px);`);
    }

    if (geomW) {
      diffLines.push(`+  width: ${geomW.value}px;`);
      cleanLines.push(`  width: ${geomW.value}px;`);
    }
    if (geomH) {
      diffLines.push(`+  height: ${geomH.value}px;`);
      cleanLines.push(`  height: ${geomH.value}px;`);
    }
  } else {
    diffLines.push(`   /* Nenhuma propriedade base alterada */`);
    cleanLines.push(`   /* Nenhuma propriedade base alterada */`);
  }

  diffLines.push(`}`);
  cleanLines.push(`}`);

  // 2. Estados Interativos (:hover, :focus, :active, etc.)
  const stateSelectors: Record<string, string> = {
    hover: `.${className}:hover`,
    focus: `.${className}:focus`,
    active: `.${className}:active`,
    open: `.${className}[data-state="open"]`,
    disabled: `.${className}:disabled`,
  };

  if (record.cascadeDiffs) {
    for (const [state, sel] of Object.entries(stateSelectors)) {
      const branch = record.cascadeDiffs[state as keyof typeof record.cascadeDiffs];
      if (!branch) continue;
      const validEntries = Object.entries(branch).filter(([_, d]) => !d.isPreloaded);
      if (validEntries.length > 0) {
        hasStyles = true;
        diffLines.push('');
        cleanLines.push('');
        diffLines.push(`${sel} {`);
        cleanLines.push(`${sel} {`);
        for (const [prop, diff] of validEntries) {
          const kebab = toKebabCase(prop);
          if (diff.before && diff.before !== diff.after) {
            diffLines.push(`-  ${kebab}: ${tidyCssValue(diff.before)};`);
          }
          diffLines.push(`+  ${kebab}: ${tidyCssValue(diff.after)};`);
          cleanLines.push(`  ${kebab}: ${tidyCssValue(diff.after)};`);
        }
        diffLines.push(`}`);
        cleanLines.push(`}`);
      }
    }
  }

  return {
    rules: diffLines.join('\n'),
    diffLines,
    cleanCss: cleanLines.join('\n'),
    hasStyles,
  };
}

export function mergeTailwindClasses(originalClasses: string, newClasses: string[]): string {
  if (!originalClasses || !originalClasses.trim()) {
    return (newClasses || []).join(' ');
  }
  if (!newClasses || newClasses.length === 0) {
    return originalClasses.trim();
  }

  const origTokens = originalClasses.trim().split(/\s+/);

  const getUtilityPrefix = (cls: string): string => {
    const parts = cls.split(':');
    const base = parts.pop() || '';
    const modifier = parts.join(':');

    let category = '';
    if (base.startsWith('bg-')) category = 'bg';
    else if (base.startsWith('text-')) category = base.match(/^text-(xs|sm|base|lg|xl|\d+xl|\[\d+px\])$/) ? 'text-size' : 'text-color';
    else if (base.startsWith('p-') || base.startsWith('px-') || base.startsWith('py-') || base.startsWith('pt-') || base.startsWith('pb-') || base.startsWith('pl-') || base.startsWith('pr-')) {
      category = base.split('-')[0];
    } else if (base.startsWith('m-') || base.startsWith('mx-') || base.startsWith('my-') || base.startsWith('mt-') || base.startsWith('mb-') || base.startsWith('ml-') || base.startsWith('mr-')) {
      category = base.split('-')[0];
    } else if (base.startsWith('rounded')) {
      category = base.startsWith('rounded-t-') || base.startsWith('rounded-b-') || base.startsWith('rounded-l-') || base.startsWith('rounded-r-') ? base.slice(0, 9) : 'rounded';
    } else if (base.startsWith('border-') || base === 'border') {
      if (base === 'border' || base.match(/^border-(0|2|4|8|\[\d+px\])$/)) category = 'border-width';
      else if (['border-solid', 'border-dashed', 'border-dotted', 'border-none'].includes(base)) category = 'border-style';
      else category = 'border-color';
    } else if (base.startsWith('font-')) category = 'font';
    else if (base.startsWith('gap-')) category = 'gap';
    else if (base.startsWith('w-')) category = 'w';
    else if (base.startsWith('h-')) category = 'h';
    else if (base.startsWith('opacity-')) category = 'opacity';
    else if (base.startsWith('translate-x-')) category = 'translate-x';
    else if (base.startsWith('translate-y-')) category = 'translate-y';
    else category = base;

    return modifier ? `${modifier}:${category}` : category;
  };

  const finalClasses: string[] = [];
  const handledNew = new Set<string>();

  for (const token of origTokens) {
    const tokenCat = getUtilityPrefix(token);
    const repIdx = newClasses.findIndex((nc) => getUtilityPrefix(nc) === tokenCat);
    if (repIdx !== -1) {
      const rep = newClasses[repIdx];
      if (!handledNew.has(rep)) {
        finalClasses.push(rep);
        handledNew.add(rep);
      }
    } else {
      finalClasses.push(token);
    }
  }

  for (const nc of newClasses) {
    if (!handledNew.has(nc)) {
      finalClasses.push(nc);
      handledNew.add(nc);
    }
  }

  return finalClasses.join(' ');
}

export function generateJsxDiffSnippet(
  record: ElementModificationRecord,
  primaryFrame: ComponentStackFrame,
  format: 'tailwind' | 'css-modules',
  el: HTMLElement
): { rawDiff: string; formattedHtml: string; hasChanges: boolean } {
  const isCustom =
    primaryFrame.componentName &&
    primaryFrame.componentName !== 'Unknown' &&
    primaryFrame.componentName !== record.tagName.toUpperCase() &&
    /^[A-Z]/.test(primaryFrame.componentName);
  const jsxTag = isCustom ? primaryFrame.componentName : record.tagName;
  const isSelfClosing = /^(input|img|br|hr|meta|link)$/i.test(record.tagName);

  const origClasses = (record.originalClasses || '').trim();

  // Compila classes novas do Tailwind
  const compiledTailwind: string[] = [];
  if (record.cascadeDiffs) {
    for (const branch of Object.values(record.cascadeDiffs)) {
      if (!branch) continue;
      for (const diff of Object.values(branch)) {
        if (diff?.tailwindIntent && !diff.isPreloaded) {
          compiledTailwind.push(diff.tailwindIntent);
        }
      }
    }
  }
  if (record.geometryDiff?.nudgeOffset?.suggestedCss) {
    const nudgeCls = record.geometryDiff.nudgeOffset.suggestedCss;
    if (!compiledTailwind.includes(nudgeCls)) {
      compiledTailwind.push(nudgeCls);
    }
  }

  const cssMod = detectCssModuleClass(record.originalClasses, primaryFrame.componentName, record.tagName);
  const cssRule = generateCssModuleRule(record, cssMod.className);

  let beforeTag = '';
  let afterTag = '';
  let tagChanged = false;

  if (format === 'tailwind') {
    const afterClasses = mergeTailwindClasses(origClasses, compiledTailwind);
    beforeTag = origClasses ? `<${jsxTag} className="${origClasses}">` : `<${jsxTag}>`;
    afterTag = afterClasses ? `<${jsxTag} className="${afterClasses}">` : `<${jsxTag}>`;
    tagChanged = compiledTailwind.length > 0 && beforeTag !== afterTag;
  } else {
    // CSS Modules
    beforeTag = cssMod.isExistingModule
      ? `<${jsxTag} className={styles.${cssMod.className}}>`
      : (origClasses ? `<${jsxTag} className="${origClasses}">` : `<${jsxTag}>`);
    afterTag = `<${jsxTag} className={styles.${cssMod.className}}>`;
    tagChanged = beforeTag !== afterTag;
  }

  const textChanged = Boolean(
    record.textDiff &&
    record.textDiff.original !== record.textDiff.current &&
    record.textDiff.original.trim() !== record.textDiff.current.trim()
  );

  const layoutAction = record.layoutAction;

  const hasChanges =
    (format === 'tailwind' ? tagChanged : (tagChanged || cssRule.hasStyles)) ||
    textChanged ||
    Boolean(layoutAction);

  const diffLines: string[] = [];

  if (!hasChanges) {
    diffLines.push(`// Nenhum diff ainda. Ajuste estilos, dimensões ou texto no canvas.`);
    if (isSelfClosing) {
      diffLines.push(`  ${afterTag.replace(/>$/, ' />')}`);
    } else {
      diffLines.push(`  ${afterTag}`);
      const text = el.children.length > 0 ? '{children}' : (el.textContent?.trim() || '{children}');
      diffLines.push(`    ${text}`);
      diffLines.push(`  </${jsxTag}>`);
    }
  } else {
    // Em CSS Modules a tag costuma ficar estável: avisa que o diff real vive no .module.css
    if (format === 'css-modules' && !tagChanged && !textChanged && !layoutAction && cssRule.hasStyles) {
      diffLines.push(`// className inalterado — mudanças em ${resolveCssModuleFileName(record.originalClasses, primaryFrame.fileName, primaryFrame.componentName)}`);
    }
    // Renderiza com marcadores de diff (- / +)
    if (isSelfClosing) {
      if (tagChanged) {
        diffLines.push(`- ${beforeTag.replace(/>$/, ' />')}`);
        diffLines.push(`+ ${afterTag.replace(/>$/, ' />')}`);
      } else {
        diffLines.push(`  ${afterTag.replace(/>$/, ' />')}`);
      }
    } else {
      // Tag de Abertura
      if (tagChanged) {
        diffLines.push(`- ${beforeTag}`);
        diffLines.push(`+ ${afterTag}`);
      } else {
        diffLines.push(`  ${afterTag}`);
      }

      // Reordenação de nós / .map()
      if (layoutAction) {
        if (layoutAction.isMapList) {
          diffLines.push(`-   {/* Item anterior: #${layoutAction.previousIndex + 1} */}`);
          diffLines.push(`+   {/* Item reordenado: #${layoutAction.newIndex + 1} no array .map()${layoutAction.itemKey ? ` (key: "${layoutAction.itemKey}")` : ''} */}`);
        } else {
          diffLines.push(`-   {/* Posição anterior: nó #${layoutAction.previousIndex + 1} */}`);
          diffLines.push(`+   {/* Nova posição: nó #${layoutAction.newIndex + 1} */}`);
        }
      }

      // Conteúdo / Texto
      if (textChanged) {
        diffLines.push(`-   ${record.textDiff!.original}`);
        diffLines.push(`+   ${record.textDiff!.current}`);
      } else {
        const text = el.children.length > 0 ? '{children}' : (el.textContent?.trim() || '{children}');
        diffLines.push(`    ${text}`);
      }

      // Tag de Fechamento
      diffLines.push(`  </${jsxTag}>`);
    }
  }

  const rawDiff = diffLines.join('\n');
  const formattedHtml = diffLines
    .map((line) => {
      if (line.startsWith('- ')) {
        return `<div class="ajeito-diff-line ajeito-diff-line--del">${escapeHtml(line)}</div>`;
      }
      if (line.startsWith('+ ')) {
        return `<div class="ajeito-diff-line ajeito-diff-line--add">${escapeHtml(line)}</div>`;
      }
      if (line.startsWith('//') || line.startsWith('/*')) {
        return `<div class="ajeito-diff-line ajeito-diff-line--hint">${escapeHtml(line)}</div>`;
      }
      return `<div class="ajeito-diff-line ajeito-diff-line--ctx">${escapeHtml(line)}</div>`;
    })
    .join('');

  return { rawDiff, formattedHtml, hasChanges };
}

export class FloatingHUD {
  private uiLayer: HTMLElement;
  private store: SessionStore;
  private shield: EventShield;
  private onUpdateOverlay: () => void;
  private onSelectElement?: (el: HTMLElement) => void;
  private onJumpParent?: () => void;
  private onJumpChild?: () => void;
  private onToast?: (msg: string, variant?: 'info' | 'success' | 'warning') => void;

  private hudEl: HTMLElement;
  private activeElement: HTMLElement | null = null;
  private allSelectedElements: HTMLElement[] = [];
  private userDraggedPosition: { x: number; y: number } | null = null;
  private currentTab: 'design' | 'dev' = 'design';
  private devModeFormat: 'tailwind' | 'css-modules' = 'tailwind';
  private inlineToolbarEl: HTMLElement | null = null;
  private activeInlineEdit: {
    element: HTMLElement;
    finish: () => void;
    cancel: () => void;
  } | null = null;

  // Paleta Oficial Tailwind CSS & Seleção de Tokens
  private isPaletteOpen = false;
  private selectedPaletteFamily = 'blue';
  private activePaletteTarget: 'bg' | 'fg' | 'border' = 'bg';

  // Seções em Accordion Colapsáveis (Persistência durante a sessão)
  public openSections: Set<string> = new Set<string>([
    'colors',
    'typography',
    'borders',
    'spacing',
  ]);

  // Memória de Preferências do Usuário (User Override por elemento ou por tipo)
  public userExpandedSections: Map<HTMLElement | string, Set<string>> = new Map<HTMLElement | string, Set<string>>();

  /**
   * Infere as seções ideais para o elemento com base na semântica DOM e Design Atômico.
   */
  public inferOptimalOpenSections(
    el: HTMLElement,
    role?: AtomicDesignRole,
    activeStateTarget?: InteractiveStateTarget
  ): Set<string> {
    return inferOptimalOpenSections(el, role, activeStateTarget);
  }

  /**
   * Aplica a exibição contextual inteligente respeitando eventuais overrides manuais do usuário.
   */
  public applyContextualSections(
    el: HTMLElement,
    rec?: ElementModificationRecord
  ): void {
    const record = rec || this.store.ensureRecord(el);
    const primaryFrame = record.componentStack?.[0] || {
      componentName: `<${record.tagName || el.tagName || 'div'}>`,
      atomicRole: 'atom' as AtomicDesignRole,
      fileName: null,
    };
    const activeTarget = record.behaviorContext?.activeStateTarget || 'default';
    const optimal = this.inferOptimalOpenSections(el, primaryFrame.atomicRole, activeTarget);

    const typeKey = (el.tagName || '').toLowerCase();
    const elementOverride = this.userExpandedSections.get(el);
    const typeOverride = typeKey ? this.userExpandedSections.get(typeKey) : undefined;

    if (elementOverride) {
      this.openSections = new Set(elementOverride);
    } else if (typeOverride) {
      this.openSections = new Set(typeOverride);
    } else {
      this.openSections = new Set(optimal);
    }

    if (activeTarget === 'disabled') {
      this.openSections.add('disabled');
    }
  }

  /**
   * Registra a preferência manual do usuário ao expandir/colapsar uma seção de accordion.
   */
  public recordUserSectionOverride(
    el: HTMLElement,
    sectionId: string,
    willBeOpen: boolean
  ): void {
    if (willBeOpen) {
      this.openSections.add(sectionId);
    } else {
      this.openSections.delete(sectionId);
    }

    // Grava para a instância específica do elemento
    this.userExpandedSections.set(el, new Set(this.openSections));

    // Grava também para a chave de tipo (tagName)
    const typeKey = (el.tagName || '').toLowerCase();
    if (typeKey) {
      this.userExpandedSections.set(typeKey, new Set(this.openSections));
    }
  }

  private renderAccordionSection(
    sectionId: string,
    title: string,
    iconSvg: string,
    statusHtml: string,
    bodyHtml: string
  ): string {
    const isOpen = this.openSections.has(sectionId);
    return `
      <div class="ajeito-accordion-item ${isOpen ? 'ajeito-accordion-item--open' : ''}" data-accordion-id="${sectionId}">
        <div class="ajeito-accordion-header" role="button" tabindex="0" aria-expanded="${isOpen ? 'true' : 'false'}" data-accordion-header="${sectionId}" title="${escapeHtml(title)} (Clique ou Enter/Espaço para alternar)">
          <div class="ajeito-accordion-title">
            <span class="ajeito-accordion-chevron">${AjeitoIcons.chevronRight(12)}</span>
            <span class="ajeito-accordion-icon">${iconSvg}</span>
            <span class="ajeito-accordion-heading">${title}</span>
          </div>
          <div class="ajeito-accordion-status">
            ${statusHtml}
          </div>
        </div>
        <div class="ajeito-accordion-body" style="display:${isOpen ? 'flex' : 'none'};">
          ${bodyHtml}
        </div>
      </div>
    `;
  }

  constructor(
    uiLayer: HTMLElement,
    store: SessionStore,
    shield: EventShield,
    onUpdateOverlay: () => void,
    onSelectElement?: (el: HTMLElement) => void,
    onJumpParent?: () => void,
    onJumpChild?: () => void,
    onToast?: (msg: string, variant?: 'info' | 'success' | 'warning') => void
  ) {
    this.uiLayer = uiLayer;
    this.store = store;
    this.shield = shield;
    this.onUpdateOverlay = onUpdateOverlay;
    this.onSelectElement = onSelectElement;
    this.onJumpParent = onJumpParent;
    this.onJumpChild = onJumpChild;
    this.onToast = onToast;

    this.hudEl = document.createElement('div');
    this.hudEl.className = 'ajeito-hud';
    this.hudEl.style.display = 'none';
    this.hudEl.style.flexDirection = 'column';
    this.uiLayer.appendChild(this.hudEl);
  }

  public isInlineEditing(): boolean {
    return Boolean(this.activeInlineEdit);
  }

  public getInlineEditingElement(): HTMLElement | null {
    return this.activeInlineEdit ? this.activeInlineEdit.element : null;
  }

  public finishCurrentInlineEdit(): void {
    if (this.activeInlineEdit) {
      const active = this.activeInlineEdit;
      this.activeInlineEdit = null;
      active.finish();
    }
  }

  public cancelCurrentInlineEdit(): void {
    if (this.activeInlineEdit) {
      const active = this.activeInlineEdit;
      this.activeInlineEdit = null;
      active.cancel();
    }
  }

  public showForElement(
    el: HTMLElement | null,
    listContext: ListContextInfo | null = null,
    allSelected?: HTMLElement[]
  ): void {
    if (this.activeInlineEdit && this.activeInlineEdit.element !== el) {
      this.finishCurrentInlineEdit();
    }
    if (this.activeElement && this.activeElement !== el) {
      if (typeof this.activeElement.removeAttribute === 'function') {
        this.activeElement.removeAttribute('data-ajeito-editing-base');
        this.activeElement.removeAttribute('data-ajeito-state-target');
      }
    }
    this.activeElement = el;
    this.allSelectedElements = allSelected && allSelected.length > 0 ? [...allSelected] : (el ? [el] : []);
    if (!el && this.allSelectedElements.length === 0) {
      this.hudEl.style.display = 'none';
      this.removeInlineToolbar();
      if (typeof document !== 'undefined') {
        document.querySelectorAll?.('[data-ajeito-editing-base]').forEach((node) => {
          node.removeAttribute('data-ajeito-editing-base');
        });
      }
      return;
    }

    const primary = el || this.allSelectedElements[0];
    const rec = this.store.ensureRecord(primary, listContext);
    if (detectCssModuleClass(rec.originalClasses).isExistingModule) {
      this.devModeFormat = 'css-modules';
    }
    this.applyContextualSections(primary, rec);
    this.hudEl.style.display = 'flex';
    this.hudEl.style.flexDirection = 'column';
    this.renderContent();
    this.positionNearElement(primary);
  }

  private applyStyleToSelection(
    prop: string,
    val: string,
    options?: {
      actionType?: any;
      exactValueRequested?: boolean;
      tailwindIntent?: string;
      tokenName?: string;
      stateTarget?: any;
    }
  ): void {
    const targets =
      this.allSelectedElements.length > 0 ? this.allSelectedElements : (this.activeElement ? [this.activeElement] : []);
    for (const target of targets) {
      this.store.recordStyleChange(target, prop, val, options);
    }
  }

  public refresh(): void {
    if (!this.activeElement) return;
    this.renderContent();
  }

  /**
   * Localiza o primeiro nó de texto editável direto dentro do elemento ou de seus filhos,
   * ignorando elementos marcados como protegidos (ilhas void de ícones/badges).
   */
  private findFirstEditableTextNode(node: Node): Node | null {
    if (node.nodeType === 3 /* Node.TEXT_NODE */) {
      if ((node.textContent || '').trim().length > 0) {
        return node;
      }
    }
    for (let i = 0; i < node.childNodes.length; i++) {
      const child = node.childNodes[i];
      if (child.nodeType === 1 /* Node.ELEMENT_NODE */) {
        const childEl = child as HTMLElement;
        if (
          childEl.getAttribute('contenteditable') === 'false' ||
          childEl.getAttribute('data-ajeito-preserved') === 'true'
        ) {
          continue; // Pula ícones e nós filhos protegidos
        }
      }
      const found = this.findFirstEditableTextNode(child);
      if (found) return found;
    }
    return null;
  }

  private toggleInlineCodeFormat(containerEl: HTMLElement): void {
    if (typeof window === 'undefined') return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);

    let parent = sel.anchorNode?.parentElement;
    let codeEl: HTMLElement | null = null;
    while (parent && containerEl.contains(parent)) {
      if (parent.tagName === 'CODE') {
        codeEl = parent;
        break;
      }
      parent = parent.parentElement;
    }

    if (codeEl) {
      const parentNode = codeEl.parentNode;
      if (parentNode) {
        while (codeEl.firstChild) {
          parentNode.insertBefore(codeEl.firstChild, codeEl);
        }
        parentNode.removeChild(codeEl);
      }
    } else if (!range.collapsed) {
      const content = range.extractContents();
      const codeNode = document.createElement('code');
      codeNode.appendChild(content);
      range.insertNode(codeNode);
      range.selectNodeContents(codeNode);
    }
  }

  private removeInlineToolbar(): void {
    if (this.inlineToolbarEl) {
      this.inlineToolbarEl.remove();
      this.inlineToolbarEl = null;
    }
  }

  /**
   * Ativa edição de texto inline (`contentEditable`) ao dar duplo clique em um elemento de texto/botão,
   * garantindo a preservação cirúrgica de nós filhos JSX (ícones SVG, badges e slots), detecção
   * de interpolações dinâmicas e suporte completo a atalhos e barra flutuante de rich-text.
   */
  public enableInlineTextEdit(el: HTMLElement): void {
    if (this.activeInlineEdit) {
      this.finishCurrentInlineEdit();
    }

    const originalHtml = el.innerHTML;
    const originalText = el.textContent || '';

    this.removeInlineToolbar();

    // 1. ANÁLISE DE FILHOS ESTRUTURAIS E INTERPOLAÇÕES
    const preservedChildren = detectPreservedChildren(el);
    const interpInfo = detectInterpolations(el);
    const hasPreserved = preservedChildren.length > 0;
    const hasInterp = interpInfo.hasInterpolations;

    const protectedElements: Array<{
      el: HTMLElement;
      prevContentEditable: string | null;
      prevUserSelect: string;
      prevPointerEvents: string;
    }> = [];

    // 2. ISOLAMENTO E PROTEÇÃO DE NÓS FILHOS (Ícones, Badges, Slots)
    Array.from(el.childNodes).forEach((node) => {
      if (node.nodeType === 1 /* Node.ELEMENT_NODE */) {
        const childEl = node as HTMLElement;
        const tag = childEl.tagName.toLowerCase();
        const isRichTextFormatTag = ['strong', 'b', 'em', 'i', 'u', 'code', 's', 'del', 'br'].includes(tag);
        if (!isRichTextFormatTag) {
          protectedElements.push({
            el: childEl,
            prevContentEditable: childEl.getAttribute('contenteditable'),
            prevUserSelect: childEl.style.userSelect,
            prevPointerEvents: childEl.style.pointerEvents,
          });
          childEl.setAttribute('contenteditable', 'false');
          childEl.setAttribute('data-ajeito-preserved', 'true');
          childEl.style.userSelect = 'none';
          childEl.style.pointerEvents = 'none';
        }
      }
    });

    this.shield.setInlineEditingText(true);
    el.contentEditable = 'true';
    if (typeof el.focus === 'function') el.focus();

    // 3. SELEÇÃO CIRÚRGICA: Seleciona apenas o nó de texto, NUNCA o elemento inteiro
    if (typeof window !== 'undefined' && typeof window.getSelection === 'function' && typeof document.createRange === 'function') {
      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        const targetTextNode = this.findFirstEditableTextNode(el);
        if (targetTextNode) {
          range.selectNodeContents(targetTextNode);
        } else {
          range.selectNodeContents(el);
        }
        selection.removeAllRanges();
        selection.addRange(range);
      }
    }

    // 4. BARRA DE FERRAMENTAS FLUTUANTE DE RICH-TEXT & PRESERVAÇÃO
    let toolbar: HTMLElement | null = null;
    let positionToolbar = () => {};
    let updateButtonStates = () => {};

    if (typeof document !== 'undefined' && typeof document.createElement === 'function' && this.uiLayer) {
      toolbar = document.createElement('div');
      toolbar.className = 'ajeito-inline-toolbar';

      let badgesHtml = '';
      if (hasPreserved) {
        const count = preservedChildren.length;
        const label = count === 1 ? '1 Ícone preservado' : `${count} Ícones preservados`;
        badgesHtml += `<span class="ajeito-inline-badge ajeito-inline-badge--preserved" title="Nós filhos JSX e ícones protegidos contra deleção acidental">🛡️ ${label}</span>`;
      }
      if (hasInterp) {
        badgesHtml += `<span class="ajeito-inline-badge ajeito-inline-badge--interp" title="Expressão dinâmica detectada — será mantida no código">⚡ Interpolação JSX</span>`;
      }

      toolbar.innerHTML = `
        ${badgesHtml}
        <div class="ajeito-inline-group">
          <button type="button" class="ajeito-inline-btn" data-cmd="bold" title="Negrito (Ctrl+B)"><b>B</b></button>
          <button type="button" class="ajeito-inline-btn" data-cmd="italic" title="Itálico (Ctrl+I)"><i>I</i></button>
          <button type="button" class="ajeito-inline-btn" data-cmd="underline" title="Sublinhado (Ctrl+U)"><u>U</u></button>
          <button type="button" class="ajeito-inline-btn" data-cmd="code" title="Código Inline (&lt;/&gt;)">&lt;/&gt;</button>
        </div>
        <div class="ajeito-inline-divider"></div>
        <button type="button" class="ajeito-inline-action ajeito-inline-action--confirm" data-action="confirm" title="Confirmar edição (Enter)">✓</button>
        <button type="button" class="ajeito-inline-action ajeito-inline-action--cancel" data-action="cancel" title="Cancelar edição e restaurar original (Esc)">✕</button>
      `;

      this.uiLayer.appendChild(toolbar);
      this.inlineToolbarEl = toolbar;

      positionToolbar = () => {
        if (!toolbar || typeof el.getBoundingClientRect !== 'function') return;
        const rect = el.getBoundingClientRect();
        const tbWidth = toolbar.offsetWidth || 230;
        const winWidth = typeof window !== 'undefined' ? window.innerWidth : 1024;
        let left = rect.left + rect.width / 2 - tbWidth / 2;
        left = Math.max(12, Math.min(winWidth - tbWidth - 12, left));
        let top = rect.top - 42;
        if (top < 10) {
          top = rect.bottom + 8;
        }
        toolbar.style.left = `${Math.round(left)}px`;
        toolbar.style.top = `${Math.round(top)}px`;
      };
      positionToolbar();

      updateButtonStates = () => {
        if (!toolbar || typeof document.queryCommandState !== 'function') return;
        const isBold = document.queryCommandState('bold');
        const isItalic = document.queryCommandState('italic');
        const isUnderline = document.queryCommandState('underline');
        toolbar.querySelector('[data-cmd="bold"]')?.classList.toggle('ajeito-inline-btn--active', Boolean(isBold));
        toolbar.querySelector('[data-cmd="italic"]')?.classList.toggle('ajeito-inline-btn--active', Boolean(isItalic));
        toolbar.querySelector('[data-cmd="underline"]')?.classList.toggle('ajeito-inline-btn--active', Boolean(isUnderline));
      };

      toolbar.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const target = (e.target as HTMLElement)?.closest('button') as HTMLElement | null;
        if (!target) return;

        const cmd = target.dataset.cmd;
        const action = target.dataset.action;

        if (cmd === 'bold' || cmd === 'italic' || cmd === 'underline') {
          if (typeof document.execCommand === 'function') {
            document.execCommand(cmd, false);
            updateButtonStates();
          }
        } else if (cmd === 'code') {
          this.toggleInlineCodeFormat(el);
        } else if (action === 'confirm') {
          finishEdit();
        } else if (action === 'cancel') {
          cancelEdit();
        }
      });
    }

    const cleanupProtectedElements = () => {
      protectedElements.forEach(({ el: child, prevContentEditable, prevUserSelect, prevPointerEvents }) => {
        if (prevContentEditable !== null) {
          child.setAttribute('contenteditable', prevContentEditable);
        } else {
          child.removeAttribute('contenteditable');
        }
        child.removeAttribute('data-ajeito-preserved');
        child.style.userSelect = prevUserSelect;
        child.style.pointerEvents = prevPointerEvents;
      });
    };

    let isDone = false;

    const onWindowPointerDown = (e: MouseEvent | PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (el.contains(target) || (toolbar && toolbar.contains(target))) {
        return;
      }
      finishEdit();
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('pointerdown', onWindowPointerDown, true);
    }

    const cancelEdit = () => {
      if (isDone) return;
      isDone = true;
      if (typeof window !== 'undefined') {
        window.removeEventListener('pointerdown', onWindowPointerDown, true);
      }
      this.activeInlineEdit = null;
      el.removeEventListener('blur', onBlur);
      el.removeEventListener('keydown', onKey);
      if (typeof document !== 'undefined') {
        document.removeEventListener('selectionchange', updateButtonStates);
      }

      el.innerHTML = originalHtml;
      cleanupProtectedElements();
      el.contentEditable = 'false';
      this.shield.setInlineEditingText(false);
      this.removeInlineToolbar();
      this.onUpdateOverlay();
    };

    const finishEdit = () => {
      if (isDone) return;
      isDone = true;
      if (typeof window !== 'undefined') {
        window.removeEventListener('pointerdown', onWindowPointerDown, true);
      }
      this.activeInlineEdit = null;
      el.removeEventListener('blur', onBlur);
      el.removeEventListener('keydown', onKey);
      if (typeof document !== 'undefined') {
        document.removeEventListener('selectionchange', updateButtonStates);
      }

      cleanupProtectedElements();
      el.contentEditable = 'false';
      this.shield.setInlineEditingText(false);
      this.removeInlineToolbar();

      const updatedText = el.textContent || '';
      const updatedHtml = el.innerHTML;
      const richTextTags = extractRichTextTags(el);

      if (originalText !== updatedText || originalHtml !== updatedHtml) {
        this.store.recordTextChange(el, originalText, updatedText, {
          originalHtml,
          currentHtml: updatedHtml,
          preservedChildren,
          hasInterpolations: hasInterp,
          interpolationHints: interpInfo.interpolationHints,
          richTextTags,
        });
      }

      this.onUpdateOverlay();
    };

    const onBlur = (e: FocusEvent) => {
      if (toolbar && e.relatedTarget && toolbar.contains(e.relatedTarget as Node)) {
        return;
      }
      finishEdit();
    };

    const onKey = (e: KeyboardEvent) => {
      const isMac = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform);
      const mod = isMac ? e.metaKey : e.ctrlKey;

      if (mod && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        if (typeof document.execCommand === 'function') {
          document.execCommand('bold', false);
          updateButtonStates();
        }
      } else if (mod && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        if (typeof document.execCommand === 'function') {
          document.execCommand('italic', false);
          updateButtonStates();
        }
      } else if (mod && e.key.toLowerCase() === 'u') {
        e.preventDefault();
        if (typeof document.execCommand === 'function') {
          document.execCommand('underline', false);
          updateButtonStates();
        }
      } else if (mod && (e.key === '`' || e.key.toLowerCase() === 'e')) {
        e.preventDefault();
        this.toggleInlineCodeFormat(el);
      } else if (e.key === 'Enter') {
        if (!e.shiftKey) {
          e.preventDefault();
          finishEdit();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        cancelEdit();
      }
    };

    el.addEventListener('blur', onBlur);
    el.addEventListener('keydown', onKey);
    if (typeof document !== 'undefined') {
      document.addEventListener('selectionchange', updateButtonStates);
    }

    this.activeInlineEdit = {
      element: el,
      finish: finishEdit,
      cancel: cancelEdit,
    };
  }

  private positionNearElement(el: HTMLElement): void {
    if (this.userDraggedPosition) {
      this.hudEl.style.left = `${this.userDraggedPosition.x}px`;
      this.hudEl.style.top = `${this.userDraggedPosition.y}px`;
      return;
    }

    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const hudWidth = 320;
    const hudMargin = 12;
    const safetyMargin = 16;

    const hudRect = this.hudEl.getBoundingClientRect();
    const hudHeight = hudRect.height || this.hudEl.offsetHeight || 380;

    // Eixo Horizontal (X):
    // 1. Prioridade 1: posicionar à direita do elemento
    let left = rect.right + hudMargin;
    if (left + hudWidth > vw - safetyMargin || left < safetyMargin) {
      // 2. Se transbordar a borda direita (ou estiver fora à esquerda), tentar à esquerda
      left = rect.left - hudWidth - hudMargin;
      if (left < safetyMargin || left + hudWidth > vw - safetyMargin) {
        // 3. Se ambos colidirem (ex: elemento 100% da largura), alinhar à borda interna direita com margem de 16px
        left = Math.max(safetyMargin, vw - hudWidth - safetyMargin);
      }
    }

    // Eixo Vertical (Y): alinhar topo do HUD com topo do elemento e aplicar clamp rigoroso
    let top = rect.top;
    top = Math.max(64, Math.min(top, vh - hudHeight - 16));

    this.hudEl.style.left = `${Math.round(left)}px`;
    this.hudEl.style.top = `${Math.round(top)}px`;
  }

  private renderContent(): void {
    const el = this.activeElement;
    if (!el) return;

    const record = this.store.ensureRecord(el);
    const primaryFrame = record.componentStack[0] || {
      componentName: `<${record.tagName}>`,
      atomicRole: 'atom',
      fileName: null,
    };
    const activeTarget = record.behaviorContext.activeStateTarget || 'default';

    // Borda temática por escopo no HUD
    this.hudEl.dataset.scope = record.targetScope;

    // Lê estilos efetivos com base na cascata CSS (Base -> Pseudo-classes/Estados)
    const bgStyle = this.store.getEffectiveStyle(el, 'backgroundColor', activeTarget);
    const fgStyle = this.store.getEffectiveStyle(el, 'color', activeTarget);
    const weightStyle = this.store.getEffectiveStyle(el, 'fontWeight', activeTarget);
    const sizeStyle = this.store.getEffectiveStyle(el, 'fontSize', activeTarget);
    const borderWidthStyle = this.store.getEffectiveStyle(el, 'borderWidth', activeTarget);
    const borderColorStyle = this.store.getEffectiveStyle(el, 'borderColor', activeTarget);
    const radiusStyle = this.store.getEffectiveStyle(el, 'borderRadius', activeTarget);
    const paddingStyle = this.store.getEffectiveStyle(el, 'paddingTop', activeTarget);
    const gapStyle = this.store.getEffectiveStyle(el, 'gap', activeTarget);
    const opacityStyle = this.store.getEffectiveStyle(el, 'opacity', activeTarget);
    const cursorStyle = this.store.getEffectiveStyle(el, 'cursor', activeTarget);
    const transPropStyle = this.store.getEffectiveStyle(el, 'transitionProperty', activeTarget);
    const transDurStyle = this.store.getEffectiveStyle(el, 'transitionDuration', activeTarget);
    const transEaseStyle = this.store.getEffectiveStyle(el, 'transitionTimingFunction', activeTarget);

    // Fundo próprio transparente (ex.: <h2> dentro de card escuro): o contraste e o swatch
    // devem usar o fundo efetivo herdado dos ancestrais, nunca um #FFFFFF fictício.
    const ownBgRgb = SessionStore.parseCssColorToRgb(bgStyle.value, true);
    const bgIsInherited = !ownBgRgb;
    // Fundo próprio translúcido (ex.: bg-slate-800/60): exibe/avalia a cor composta sobre os ancestrais.
    const ownBgIsTranslucent = Boolean(ownBgRgb) && /rgba?\([^)]*[,/]\s*0?\.\d+\s*\)/.test(String(bgStyle.value));
    const compositedOwnBg = ownBgIsTranslucent ? SessionStore.compositeSolidBackground(el) : null;
    const bgHex = compositedOwnBg
      ? SessionStore.rgbToHex(...compositedOwnBg)
      : ownBgRgb
        ? SessionStore.rgbToHex(...ownBgRgb)
        : SessionStore.resolveBackgroundSampling(el).primaryHex;
    const fgHex = SessionStore.rgbToHex(
      ...(SessionStore.parseCssColorToRgb(fgStyle.value) || [15, 23, 42])
    );
    const borderHex = SessionStore.rgbToHex(
      ...(SessionStore.parseCssColorToRgb(borderColorStyle.value, true) || [203, 213, 225])
    );

    // Reconhecimento de Tokens Oficiais da Paleta Tailwind CSS (tailwind.config)
    const bgToken = SessionStore.findTailwindToken(bgHex);
    const fgToken = SessionStore.findTailwindToken(fgHex);
    const borderToken = SessionStore.findTailwindToken(borderHex);

    const palette = SessionStore.getTailwindPalette();
    const currentFamily = this.selectedPaletteFamily || 'blue';
    const shadesObj = palette[currentFamily] || palette['blue'] || {};

    const paletteFamiliesHtml = Object.keys(palette)
      .map((family) => {
        const familyDotColor = palette[family]['500'] || '#3b82f6';
        const isActive = family === currentFamily;
        return `<button class="ajeito-palette-family-btn ${isActive ? 'ajeito-palette-family-btn--active' : ''}" data-palette-family="${family}" title="Família ${family}">
          <span class="ajeito-family-dot" style="background:${familyDotColor};"></span>${family}
        </button>`;
      })
      .join('');

    const paletteShadesHtml = Object.entries(shadesObj)
      .map(([shade, hex]) => {
        const shadeNum = parseInt(shade, 10);
        const textColor = !Number.isNaN(shadeNum) && shadeNum >= 500 ? '#ffffff' : '#0f172a';
        const isCurrentVal =
          (this.activePaletteTarget === 'bg' && bgHex.toLowerCase() === hex.toLowerCase()) ||
          (this.activePaletteTarget === 'fg' && fgHex.toLowerCase() === hex.toLowerCase()) ||
          (this.activePaletteTarget === 'border' && borderHex.toLowerCase() === hex.toLowerCase());
        const tokenName = `${currentFamily}-${shade}`;
        const activeClass = isCurrentVal ? 'ajeito-palette-swatch-btn--active' : '';

        return `<button class="ajeito-palette-swatch-btn ${activeClass}" data-palette-hex="${hex}" data-palette-token="${tokenName}" style="background:${hex};color:${textColor};" title="${tokenName} (${hex.toUpperCase()})">
          ${shade}
        </button>`;
      })
      .join('') +
      `<button class="ajeito-palette-swatch-btn ${(this.activePaletteTarget === 'bg' && bgHex.toLowerCase() === '#ffffff') || (this.activePaletteTarget === 'fg' && fgHex.toLowerCase() === '#ffffff') || (this.activePaletteTarget === 'border' && borderHex.toLowerCase() === '#ffffff') ? 'ajeito-palette-swatch-btn--active' : ''}" data-palette-hex="#ffffff" data-palette-token="white" style="background:#ffffff;color:#000000;" title="white (#FFFFFF)">Wht</button>` +
      `<button class="ajeito-palette-swatch-btn ${(this.activePaletteTarget === 'bg' && bgHex.toLowerCase() === '#000000') || (this.activePaletteTarget === 'fg' && fgHex.toLowerCase() === '#000000') || (this.activePaletteTarget === 'border' && borderHex.toLowerCase() === '#000000') ? 'ajeito-palette-swatch-btn--active' : ''}" data-palette-hex="#000000" data-palette-token="black" style="background:#000000;color:#ffffff;" title="black (#000000)">Blk</button>`;

    const contrast = SessionStore.computeElementContrast(el, fgHex, bgIsInherited ? undefined : bgHex);
    const wcagPass = contrast.wcagLevel !== 'FAIL';
    const wcagClass = wcagPass ? 'ajeito-wcag-badge--pass' : 'ajeito-wcag-badge--fail';
    const wcagIcon = wcagPass ? AjeitoIcons.checkCircle2(11) : AjeitoIcons.alertTriangle(11);
    const contrastTooltip =
      contrast.backgroundType && contrast.backgroundType !== 'solid'
        ? `Contraste WCAG 2.1 em ${contrast.backgroundType}: min ${contrast.minContrastRatio}:1 (${contrast.worstBackgroundHex}), máx ${contrast.maxContrastRatio}:1 em ${contrast.sampledBackgrounds?.length || 0} pontos amostrados`
        : `Contraste WCAG 2.1 entre texto (${contrast.foregroundHex}) e fundo (${contrast.backgroundHex}) no estado ${activeTarget}`;

    const currentPadding = Math.round(parseFloat(paddingStyle.value || '0'));
    const currentRadius = Math.round(parseFloat(radiusStyle.value || '0'));
    const currentGap = Math.round(parseFloat(gapStyle.value || '0')) || 0;
    const currentFontSize = Math.round(parseFloat(sizeStyle.value || '16'));
    const currentFontWeight = weightStyle.value ? weightStyle.value.toString().toLowerCase() : '400';
    const currentBorderWidth = Math.round(parseFloat(borderWidthStyle.value || '0'));
    const currentOpacity = opacityStyle.value || '1';
    const currentCursor = cursorStyle.value || 'default';
    const currentTransProp = transPropStyle.value || 'none';
    const currentTransDur = transDurStyle.value || '200ms';
    const currentTransEase = transEaseStyle.value || 'ease-in-out';

    // Detecção de Breakpoint para responsividade na cascata
    const winW = window.innerWidth;
    const bpName =
      winW < 640
        ? 'Mobile (xs)'
        : winW < 768
          ? 'sm (<768px)'
          : winW < 1024
            ? 'md (Tablet)'
            : winW < 1280
              ? 'lg (Desktop)'
              : 'xl (Wide)';

    // Helpers de status de herança vs sobrescrita para a cascata
    const renderInheritanceBadge = (isOverridden: boolean, revertKey: string) => {
      if (activeTarget === 'default') {
        return '<span class="ajeito-inheritance-tag ajeito-inheritance-tag--inherited">Base</span>';
      }
      if (isOverridden) {
        return `<span class="ajeito-inheritance-tag ajeito-inheritance-tag--overridden">Sobrescrito em :${activeTarget}</span> <button class="ajeito-revert-btn" data-revert="${revertKey}" title="Voltar a herdar o valor da base">↩ Herdar</button>`;
      }
      return `<span class="ajeito-inheritance-tag ajeito-inheritance-tag--inherited" title="Herdado do estado padrão (Base)">Herdado da Base</span>`;
    };

    const colorsStatusHtml = renderInheritanceBadge(!bgStyle.isInherited || !fgStyle.isInherited, 'colors');
    const typoStatusHtml = renderInheritanceBadge(!weightStyle.isInherited || !sizeStyle.isInherited, 'typography');
    const borderStatusHtml = renderInheritanceBadge(!borderWidthStyle.isInherited || !borderColorStyle.isInherited || !radiusStyle.isInherited, 'borders');
    const spacingStatusHtml = renderInheritanceBadge(!paddingStyle.isInherited || !gapStyle.isInherited, 'spacing');
    const opacityStatusHtml = renderInheritanceBadge(!opacityStyle.isInherited || !cursorStyle.isInherited, 'opacity');
    const transitionStatusHtml = renderInheritanceBadge(!transPropStyle.isInherited || !transDurStyle.isInherited || !transEaseStyle.isInherited, 'transitions');

    // Trilha hierárquica (Breadcrumbs DOM)
    const hierarchy = SelectionEngine.getElementHierarchy(el, 5);
    const breadcrumbsHtml = hierarchy
      .slice()
      .reverse()
      .map((ancestor) => {
        const isCurrent = ancestor === el;
        const tag = ancestor.tagName.toLowerCase();
        const firstCls = ancestor.classList[0] ? `.${ancestor.classList[0]}` : '';
        const name = `${tag}${firstCls}`;
        const cls = isCurrent ? 'ajeito-crumb-pill ajeito-crumb-pill--current' : 'ajeito-crumb-pill';
        return `<button class="${cls}" data-ancestor-idx="${hierarchy.indexOf(ancestor)}" title="Selecionar &lt;${tag}&gt;">${escapeHtml(name)}</button>`;
      })
      .join('<span style="color:#64748b;font-size:10px;">›</span>');

    // Trilha de Componentes React (Salto entre componentes React)
    const reactHierarchy = SelectionEngine.getReactComponentHierarchy(el, 5);
    const hasReactHierarchy = reactHierarchy.length > 0;
    const reactBreadcrumbsHtml = hasReactHierarchy
      ? reactHierarchy
          .slice()
          .reverse()
          .map((item) => {
            const isCurrent = item.domElement === el;
            const cls = isCurrent
              ? 'ajeito-crumb-pill ajeito-crumb-pill--react ajeito-crumb-pill--current'
              : 'ajeito-crumb-pill ajeito-crumb-pill--react';
            const roleDot = `<span class="ajeito-role-dot ajeito-role-dot--${item.atomicRole}"></span>`;
            const fileInfo = item.fileName
              ? ` (${item.fileName.split('/').pop()}${item.lineNumber ? `:${item.lineNumber}` : ''})`
              : '';
            return `<button class="${cls}" data-react-comp-idx="${reactHierarchy.indexOf(item)}" title="Saltar para componente React &lt;${escapeHtml(item.componentName)}&gt;${escapeHtml(fileInfo)}">${roleDot}&lt;${escapeHtml(item.componentName)}&gt;</button>`;
          })
          .join('<span style="color:#64748b;font-size:10px;">›</span>')
      : '';

    // Verifica se elemento possui estado de foco
    const hasFocusState =
      record.behaviorContext.detectedStates.includes('focus') ||
      record.behaviorContext.detectedStates.includes('focus-visible') ||
      (record.cascadeDiffs && record.cascadeDiffs.focus && Object.keys(record.cascadeDiffs.focus).length > 0);

    // Lista de classes do Tailwind compiladas para o Dev Mode
    const compiledTailwindClasses: string[] = [];
    if (record.cascadeDiffs) {
      for (const [st, branch] of Object.entries(record.cascadeDiffs)) {
        if (!branch) continue;
        for (const diff of Object.values(branch)) {
          if (diff?.tailwindIntent && !diff.isPreloaded) {
            compiledTailwindClasses.push(diff.tailwindIntent);
          }
        }
      }
    }
    if (record.geometryDiff?.nudgeOffset?.suggestedCss) {
      const nudgeCls = record.geometryDiff.nudgeOffset.suggestedCss;
      if (!compiledTailwindClasses.includes(nudgeCls)) {
        compiledTailwindClasses.push(nudgeCls);
      }
    }

    // Preparação dos dados para o Dev Mode (JSX Diff & CSS Modules)
    const cssModInfo = detectCssModuleClass(record.originalClasses, primaryFrame.componentName, record.tagName);
    const cssModFileName = resolveCssModuleFileName(record.originalClasses, primaryFrame.fileName, primaryFrame.componentName);
    const cssRuleResult = generateCssModuleRule(record, cssModInfo.className);
    const jsxDiffResult = generateJsxDiffSnippet(record, primaryFrame, this.devModeFormat, el);

    const cssModHtml = cssRuleResult.diffLines
      .map((line) => {
        if (line.startsWith('- ')) {
          return `<div class="ajeito-diff-line ajeito-diff-line--del">${escapeHtml(line)}</div>`;
        }
        if (line.startsWith('+ ')) {
          return `<div class="ajeito-diff-line ajeito-diff-line--add">${escapeHtml(line)}</div>`;
        }
        if (line.trimStart().startsWith('/*')) {
          return `<div class="ajeito-diff-line ajeito-diff-line--hint">${escapeHtml(line)}</div>`;
        }
        return `<div class="ajeito-diff-line ajeito-diff-line--ctx">${escapeHtml(line)}</div>`;
      })
      .join('');

    this.hudEl.innerHTML = `
      <div class="ajeito-hud-sticky-header">
        <!-- Cabeçalho Arrastável com Ícones SVG -->
        <div class="ajeito-hud-header" id="ajeito-hud-drag">
          <div class="ajeito-hud-title">
            <span class="ajeito-role-pill ajeito-role-pill--${primaryFrame.atomicRole}">${primaryFrame.atomicRole}</span>
            ${primaryFrame.isServerComponent ? `<span class="ajeito-rsc-pill ajeito-rsc-pill--server" title="${escapeHtml(primaryFrame.rscReason || 'React Server Component')}">RSC</span>` : ''}
            <span style="font-weight:700;">${escapeHtml(primaryFrame.componentName)}</span>
            <span style="color:#64748b;font-weight:400;font-size:11px;">${escapeHtml(primaryFrame.fileName ? primaryFrame.fileName.split('/').pop() || '' : `<${record.tagName}>`)}</span>
          </div>
          <button class="ajeito-chip-btn" id="ajeito-hud-close" title="Fechar (Esc)">${AjeitoIcons.x(13)}</button>
        </div>

        ${
          this.allSelectedElements.length > 1
            ? `<div class="ajeito-hud-multi-banner">${AjeitoIcons.layers(12)} Multi-seleção ativa: <strong>${this.allSelectedElements.length} itens</strong></div>`
            : ''
        }

        <!-- Abas de Modo: Design vs Dev Mode -->
        <div class="ajeito-hud-tabs">
          <button class="ajeito-hud-tab ${this.currentTab === 'design' ? 'ajeito-hud-tab--active' : ''}" data-hud-tab="design">
            ${AjeitoIcons.sliders(12)} Design
          </button>
          <button class="ajeito-hud-tab ${this.currentTab === 'dev' ? 'ajeito-hud-tab--active' : ''}" data-hud-tab="dev">
            ${AjeitoIcons.code(12)} Dev Mode
          </button>
        </div>

        <!-- Trilha de Navegação Hierárquica (Breadcrumbs & Salto React) -->
        <div class="ajeito-breadcrumbs-section">
          ${
            hasReactHierarchy
              ? `
          <div class="ajeito-breadcrumbs-trail ajeito-breadcrumbs-trail--react">
            <span class="ajeito-breadcrumbs-label" title="Salto entre componentes React">${AjeitoIcons.component(11)} React:</span>
            ${reactBreadcrumbsHtml}
          </div>`
              : ''
          }
          <div class="ajeito-breadcrumbs-trail">
            <span class="ajeito-breadcrumbs-label" title="Hierarquia DOM nativa">${AjeitoIcons.code(10)} DOM:</span>
            ${breadcrumbsHtml}
          </div>
          <div class="ajeito-breadcrumbs-toolbar">
            <span class="ajeito-breadcrumbs-hint">Navegação Hierárquica:</span>
            <div class="ajeito-breadcrumbs-actions">
              <button class="ajeito-jump-btn" id="ajeito-jump-parent" title="Subir para Container / Componente Pai (Shift+Enter)">
                ${AjeitoIcons.arrowUp(10)} <span>Subir</span> <kbd class="ajeito-mini-kbd">⇧↵</kbd>
              </button>
              <button class="ajeito-jump-btn" id="ajeito-jump-child" title="Descer para Filho / Componente Filho (Enter)">
                ${AjeitoIcons.arrowDown(10)} <span>Descer</span> <kbd class="ajeito-mini-kbd">↵</kbd>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="ajeito-hud-body">
      ${
        this.currentTab === 'dev'
          ? `
      <!-- ================= DEV MODE ================= -->
      <div class="ajeito-devmode-container">
        <!-- 1. Seletor de Formato: Tailwind CSS vs CSS Modules -->
        <div class="ajeito-devmode-tabs">
          <button class="ajeito-devmode-tab-btn ${this.devModeFormat === 'tailwind' ? 'ajeito-devmode-tab-btn--active' : ''}" data-dev-format="tailwind">
            ${AjeitoIcons.code(12)} Tailwind CSS
          </button>
          <button class="ajeito-devmode-tab-btn ${this.devModeFormat === 'css-modules' ? 'ajeito-devmode-tab-btn--active' : ''}" data-dev-format="css-modules">
            ${AjeitoIcons.layers(12)} CSS Modules
          </button>
        </div>

        <!-- 2. Snippet com Diff de Código JSX ao Vivo -->
        <div class="ajeito-section-label">
          <span style="display:flex;align-items:center;gap:5px;">
            Diff JSX ao Vivo
            <span class="ajeito-live-badge">LIVE</span>
            <span class="ajeito-diff-badge ${jsxDiffResult.hasChanges ? 'ajeito-diff-badge--modified' : ''}">
              ${jsxDiffResult.hasChanges ? 'Modificado' : 'Base'}
            </span>
          </span>
          <button class="ajeito-chip-btn" id="ajeito-copy-jsx" title="Copiar Snippet JSX com Diff">${AjeitoIcons.copy(11)} Copiar JSX</button>
        </div>
        <div class="ajeito-code-snippet ajeito-diff-container" id="ajeito-jsx-diff-preview">
          ${jsxDiffResult.formattedHtml}
        </div>

        <!-- 3. Snippet de Estilos (Tailwind ou CSS Module) -->
        ${
          this.devModeFormat === 'tailwind'
            ? `
        <div class="ajeito-section-label" style="margin-top:6px;">
          <span>Classes Tailwind Geradas</span>
          <button class="ajeito-chip-btn" id="ajeito-copy-tw" title="Copiar classes">${AjeitoIcons.copy(11)} Copiar</button>
        </div>
        <div class="ajeito-code-snippet" id="ajeito-tw-classes-preview">
          ${compiledTailwindClasses.length > 0 ? escapeHtml(compiledTailwindClasses.join(' ')) : '/* Nenhuma classe utilitária alterada ainda */'}
        </div>
        `
            : `
        <div class="ajeito-section-label" style="margin-top:6px;">
          <span style="display:flex;flex-direction:column;gap:2px;min-width:0;">
            <span>Regra CSS Module</span>
            <code style="text-transform:none;letter-spacing:0;color:#a78bfa;font-size:9px;word-break:break-all;" title="${escapeHtml(cssModFileName)}">${escapeHtml(cssModFileName)}</code>
          </span>
          <button class="ajeito-chip-btn" id="ajeito-copy-cssmodule" title="Copiar regras CSS">${AjeitoIcons.copy(11)} Copiar CSS</button>
        </div>
        <div class="ajeito-code-snippet ajeito-diff-container" id="ajeito-cssmodule-preview">
          ${cssModHtml}
        </div>
        <!-- Compatibilidade com seletores Tailwind existentes -->
        <div id="ajeito-tw-classes-preview" style="display:none;">${compiledTailwindClasses.join(' ')}</div>
        <button id="ajeito-copy-tw" style="display:none;"></button>
        `
        }

        <!-- 4. Arquivo de Origem -->
        <div class="ajeito-section-label" style="margin-top:6px;">
          <span>Arquivo de Origem</span>
        </div>
        <div class="ajeito-code-snippet" style="color:#a78bfa;">
          ${
            this.devModeFormat === 'css-modules'
              ? `${escapeHtml(primaryFrame.fileName || 'Component.tsx')} ➔ ${escapeHtml(cssModFileName)}`
              : (primaryFrame.fileName || 'Layout / HTML Estático')
          }
        </div>

        <!-- 5. Seletor Determinístico -->
        <div class="ajeito-section-label" style="margin-top:6px;">
          <span>Seletor Determinístico</span>
        </div>
        <div class="ajeito-code-snippet" style="color:#94a3b8;font-size:9px;">
          ${escapeHtml(record.selectorPath || '')}
        </div>

        <!-- 6. Ambiente & Renderização -->
        <div class="ajeito-section-label" style="margin-top:6px;">
          <span>Ambiente & Renderização</span>
        </div>
        <div class="ajeito-code-snippet" style="color:${primaryFrame.isServerComponent ? '#38bdf8' : '#c084fc'};">
          <span style="display:inline-flex;align-items:center;gap:4px;">${primaryFrame.isServerComponent ? `${AjeitoIcons.zap(11)} Server Component (RSC)` : `${AjeitoIcons.mousePointer(11)} Client Component (RCC)`}</span>
          ${primaryFrame.rscReason ? `<span style="display:block;font-size:10px;color:#94a3b8;margin-top:2px;">Origem: ${escapeHtml(primaryFrame.rscReason)}</span>` : ''}
        </div>

        <!-- 7. Props do Componente -->
        <div class="ajeito-section-label" style="margin-top:6px;">
          <span>Props do Componente (${primaryFrame.props ? Object.keys(primaryFrame.props).length : 0})</span>
          ${primaryFrame.props && Object.keys(primaryFrame.props).length > 0 ? `<button class="ajeito-chip-btn" id="ajeito-copy-props" title="Copiar props em JSON">${AjeitoIcons.copy(11)} Copiar Props</button>` : ''}
        </div>
        <div class="ajeito-code-snippet" id="ajeito-props-snippet" style="color:#e2e8f0;font-size:10px;max-height:140px;overflow-y:auto;white-space:pre-wrap;">${primaryFrame.props && Object.keys(primaryFrame.props).length > 0 ? escapeHtml(JSON.stringify(primaryFrame.props, null, 2)) : '/* Nenhuma prop explícita capturada no Fiber */'}</div>

        <!-- 8. Reordenação (se houver) -->
        ${
          record.layoutAction
            ? `
        <div class="ajeito-section-label" style="margin-top:6px;">
          <span>Reordenação (${record.layoutAction.isMapList ? '.map() de Coleção' : 'Posição no Pai'})</span>
        </div>
        <div class="ajeito-code-snippet" style="color:#38bdf8;font-size:10px;">
          ${
            record.layoutAction.isMapList
              ? `// Item #${record.layoutAction.previousIndex + 1} ➔ #${record.layoutAction.newIndex + 1} no array de dados do .map()${record.layoutAction.itemKey ? ` (key: "${record.layoutAction.itemKey}")` : ''}`
              : `// Nó JSX: posição #${record.layoutAction.previousIndex + 1} ➔ #${record.layoutAction.newIndex + 1}`
          }
        </div>
        `
            : ''
        }
      </div>
      `
          : `
      <!-- ================= DESIGN MODE ================= -->

      <!-- 1. Seletor de Escopo de Aplicação (Tela vs Componente Base vs DESIGN.md) -->
      <div class="ajeito-section">
        <div class="ajeito-section-label">
          <span>Onde aplicar a mudança?</span>
        </div>
        <div class="ajeito-segmented">
          <button class="ajeito-seg-btn ${record.targetScope === 'instance-only' ? 'ajeito-seg-btn--active' : ''}" data-scope="instance-only" title="Aplica override apenas nesta tela/página">
            ${AjeitoIcons.mapPin(11)} Só na Tela
          </button>
          <button class="ajeito-seg-btn ${record.targetScope === 'component-definition' ? 'ajeito-seg-btn--active' : ''}" data-scope="component-definition" title="Edita o arquivo base do Átomo/Molécula para todo o app">
            ${AjeitoIcons.component(11)} Comp. Base
          </button>
          <button class="ajeito-seg-btn ${record.targetScope === 'design-system-and-docs' ? 'ajeito-seg-btn--active' : ''}" data-scope="design-system-and-docs" title="Atualiza Componente, Tokens CSS e documenta no DESIGN.md">
            ${AjeitoIcons.bookOpen(11)} DS + Docs
          </button>
        </div>
      </div>

      <!-- 2. Seletor de Lista (.map) se detectado -->
      ${
        record.listContext.isLikelyListItem
          ? `
      <div class="ajeito-section">
        <div class="ajeito-section-label">
          <span>Item de Lista (${record.listContext.siblingCount} irmãos)</span>
        </div>
        <div class="ajeito-segmented" style="grid-template-columns: 1fr 1fr;">
          <button class="ajeito-seg-btn ${record.listContext.listScope === 'all-items' ? 'ajeito-seg-btn--active' : ''}" data-list-scope="all-items">
            ${AjeitoIcons.layers(11)} Todos (${record.listContext.siblingCount})
          </button>
          <button class="ajeito-seg-btn ${record.listContext.listScope === 'single-item' ? 'ajeito-seg-btn--active' : ''}" data-list-scope="single-item">
            1️⃣ Só item #${record.listContext.itemIndex + 1}
          </button>
        </div>
      </div>
      `
          : ''
      }

      <!-- 3. CASCATA CSS: Comportamentos & Estados -->
      <div class="ajeito-section ajeito-section--behaviors">
        <div class="ajeito-section-label">
          <div class="ajeito-cascade-breadcrumb">
            <span>Cascata: ${activeTarget === 'default' ? 'Base (Padrão)' : `Base ➔ :${activeTarget}`}</span>
          </div>
          <span class="ajeito-behavior-status-badge">
            ${
              record.behaviorContext.detectedStates.length > 0
                ? record.behaviorContext.detectedStates[0]
                : record.behaviorContext.isInteractive
                  ? 'Interativo'
                  : 'CSS Cascade'
            }
          </span>
        </div>

        ${
          record.behaviorContext.types.length > 0 ||
          record.behaviorContext.eventHandlers.length > 0 ||
          record.behaviorContext.isRSC
            ? `
        <div class="ajeito-behavior-chips">
          ${
            record.behaviorContext.isRSC
              ? `<span class="ajeito-behavior-chip ajeito-behavior-chip--rsc" title="${escapeHtml(record.behaviorContext.rscReason || 'React Server Component')}">${AjeitoIcons.zap(10)} RSC</span>`
              : ''
          }
          ${record.behaviorContext.types
            .map((t) => {
              const iconsMap: Record<string, string> = {
                clickable: `${AjeitoIcons.mousePointer(10)} Click`,
                hoverable: `${AjeitoIcons.sparkles(10)} Hover`,
                focusable: `${AjeitoIcons.focus(10)} Foco`,
                toggleable: `${AjeitoIcons.rotateCcw(10)} Toggle`,
                collapsible: `${AjeitoIcons.layers(10)} Expansível`,
                stateful: `${AjeitoIcons.activity(10)} State`,
                'form-control': `${AjeitoIcons.sliders(10)} Form`,
                animated: `${AjeitoIcons.zap(10)} Motion`,
              };
              return `<span class="ajeito-behavior-chip ajeito-behavior-chip--${t}">${iconsMap[t] || t}</span>`;
            })
            .join('')}
          ${record.behaviorContext.eventHandlers
            .slice(0, 3)
            .map((h) => `<span class="ajeito-behavior-chip ajeito-behavior-chip--handler">${h}</span>`)
            .join('')}
        </div>
        `
            : ''
        }

        <!-- Seletor de Nível da Cascata (Modificar Estado Alvo) -->
        <div class="ajeito-state-selector-label">
          <span>Modificar Estado:</span>
          ${
            activeTarget !== 'default'
              ? `<span style="color:#60a5fa;font-weight:700;">:${activeTarget.toUpperCase()}</span>`
              : '<span style="color:#94a3b8;">BASE</span>'
          }
        </div>
        <div class="ajeito-segmented ajeito-segmented--states">
          <button class="ajeito-seg-btn ${activeTarget === 'default' ? 'ajeito-seg-btn--active' : ''}" data-state-target="default" title="Edita classes base/padrão">
            Padrão
          </button>
          <button class="ajeito-seg-btn ${activeTarget === 'hover' ? 'ajeito-seg-btn--active' : ''}" data-state-target="hover" title="Edita variante hover:*">
            Hover
          </button>
          <button class="ajeito-seg-btn ${activeTarget === 'focus' ? 'ajeito-seg-btn--active' : ''}" data-state-target="focus" title="Edita variante focus:* / focus-visible:*">
            Foco
          </button>
          <button class="ajeito-seg-btn ${activeTarget === 'disabled' ? 'ajeito-seg-btn--active' : ''}" data-state-target="disabled" title="Edita variante disabled:* (desabilitado)">
            Disabled
          </button>
          <button class="ajeito-seg-btn ${activeTarget === 'open' ? 'ajeito-seg-btn--active' : ''}" data-state-target="open" title="Edita variante de estado ativo/aberto (data-[state=open] / active:*)">
            Aberto
          </button>
        </div>

        <!-- Se o componente não possui foco configurado, oferece adicionar comportamento -->
        ${
          !hasFocusState
            ? `
        <button class="ajeito-btn-add-focus" id="ajeito-action-add-focus" title="Adiciona estado de foco acessível (:focus / :focus-visible) com anel/borda">
          ${AjeitoIcons.plus(12)} Adicionar Estado de Foco (Borda / Ring)
        </button>
        `
            : ''
        }

        <!-- Barra de Contexto: Responsividade & Usabilidade subordinadas ao estado -->
        <div class="ajeito-cascade-context-bar">
          <span title="Breakpoint de tela ativo na cascata">${bpName} (${winW}px)</span>
          <span class="ajeito-wcag-badge ${wcagClass}" title="${contrastTooltip}">
            ${contrast.wcagLevel} ${contrast.contrastRatio}:1 ${wcagIcon}
          </span>
          ${
            contrast.backgroundType && contrast.backgroundType !== 'solid'
              ? `
          <span class="ajeito-wcag-type-tag" title="Fundo com ${contrast.backgroundType === 'gradient' ? 'Gradiente' : 'Imagem'}: amostragem de ${contrast.sampledBackgrounds?.length || 0} pontos">
            ${contrast.backgroundType === 'gradient' ? AjeitoIcons.palette(10) : AjeitoIcons.image(10)} ${contrast.backgroundType === 'gradient' ? 'Gradiente' : 'Imagem'}
          </span>
          `
              : ''
          }
          ${
            contrast.canAutoFix && contrast.autoFixHex
              ? `
          <button class="ajeito-btn-autofix" id="ajeito-action-autofix-contrast" title="Auto-corrigir texto para 4.5:1 WCAG AA (${contrast.autoFixHex})">
            ${AjeitoIcons.wand2(11)} Auto 4.5:1
          </button>
          `
              : ''
          }
        </div>

        ${
          record.behaviorContext.cssImpactNotes.length > 0
            ? `
        <div class="ajeito-behavior-warning" title="${record.behaviorContext.cssImpactNotes.join('\n')}">
          💡 <strong>Impacto CSS:</strong> ${record.behaviorContext.cssImpactNotes[0]}
        </div>
        `
            : ''
        }

        <!-- PROPRIEDADES SUBORDINADAS À CASCATA (ACCORDIONS FIGMA UI3) -->
        <div class="ajeito-accordion-group">
          <!-- 1. CORES & PALETA TAILWIND -->
          ${this.renderAccordionSection(
            'colors',
            `Cores (${activeTarget === 'default' ? 'Base' : `:${activeTarget}`})`,
            AjeitoIcons.palette(12),
            colorsStatusHtml,
            `
            <div class="ajeito-row">
              <div class="ajeito-color-chip" id="ajeito-chip-bg" data-bg-inherited="${bgIsInherited ? 'true' : 'false'}" title="${bgIsInherited ? `Fundo transparente — herdado do container (${bgHex})` : `Cor de Fundo (${bgToken ? `Token: ${bgToken.token}` : bgHex})`}">
                <div class="ajeito-swatch-preview" style="background:${bgHex};"></div>
                <span class="ajeito-swatch-hex">${bgHex.toUpperCase()}${bgToken ? `<span class="ajeito-token-pill">${bgToken.token}</span>` : ''}</span>
                <span class="ajeito-swatch-label">${bgIsInherited ? 'Fundo (herdado)' : 'Fundo'}</span>
                <input type="color" class="ajeito-color-input" id="ajeito-color-bg" value="${bgHex}" list="ajeito-tailwind-palette" />
              </div>
              <div class="ajeito-color-chip" id="ajeito-chip-fg" title="Cor do Texto (${fgToken ? `Token: ${fgToken.token}` : fgHex})">
                <div class="ajeito-swatch-preview" style="background:${fgHex};"></div>
                <span class="ajeito-swatch-hex">${fgHex.toUpperCase()}${fgToken ? `<span class="ajeito-token-pill">${fgToken.token}</span>` : ''}</span>
                <span class="ajeito-swatch-label">Texto</span>
                <input type="color" class="ajeito-color-input" id="ajeito-color-fg" value="${fgHex}" list="ajeito-tailwind-palette" />
              </div>
              ${
                'EyeDropper' in window
                  ? `<button class="ajeito-chip-btn" id="ajeito-eyedropper" title="Capturar cor da tela (EyeDropper)">${AjeitoIcons.pipette(13)}</button>`
                  : ''
              }
              ${
                contrast.canAutoFix && contrast.autoFixHex
                  ? `<button class="ajeito-chip-btn ajeito-chip-btn--autofix" id="ajeito-btn-autofix-color" title="Auto-corrigir texto para 4.5:1 (${contrast.autoFixHex})">${AjeitoIcons.wand2(12)} Auto 4.5:1</button>`
                  : ''
              }
              <button class="ajeito-chip-btn ${this.isPaletteOpen ? 'ajeito-chip-btn--active' : ''}" id="ajeito-btn-toggle-palette" title="Paleta Oficial Tailwind CSS (tailwind.config) & Tokens">
                ${AjeitoIcons.palette(12)} Paleta
              </button>
            </div>

            <!-- Painel Expansível da Paleta Oficial Tailwind CSS -->
            <div class="ajeito-tailwind-palette-panel" id="ajeito-palette-panel" style="display:${this.isPaletteOpen ? 'flex' : 'none'};">
              <div class="ajeito-palette-header">
                <div class="ajeito-palette-targets">
                  <button class="ajeito-palette-target-btn ${this.activePaletteTarget === 'bg' ? 'ajeito-palette-target-btn--active' : ''}" data-palette-target="bg" title="Aplicar cor ao Fundo">
                    Fundo
                  </button>
                  <button class="ajeito-palette-target-btn ${this.activePaletteTarget === 'fg' ? 'ajeito-palette-target-btn--active' : ''}" data-palette-target="fg" title="Aplicar cor ao Texto">
                    Texto
                  </button>
                  <button class="ajeito-palette-target-btn ${this.activePaletteTarget === 'border' ? 'ajeito-palette-target-btn--active' : ''}" data-palette-target="border" title="Aplicar cor à Borda">
                    Borda
                  </button>
                </div>
                <span class="ajeito-palette-scope-badge ${record.targetScope === 'design-system-and-docs' ? 'ajeito-palette-scope-badge--ds' : record.targetScope === 'instance-only' ? 'ajeito-palette-scope-badge--inst' : ''}" title="Escopo: ${record.targetScope}">
                  ${record.targetScope === 'design-system-and-docs' ? '🎨 Tokens DS' : record.targetScope === 'component-definition' ? '🧩 Comp. Base' : '📍 Só na Tela'}
                </span>
              </div>

              <div class="ajeito-palette-families-bar">
                ${paletteFamiliesHtml}
              </div>

              <div class="ajeito-palette-shades-grid">
                ${paletteShadesHtml}
              </div>
            </div>
            `
          )}

          <!-- 2. TIPOGRAFIA: PESO & TAMANHO -->
          ${this.renderAccordionSection(
            'typography',
            'Tipografia',
            AjeitoIcons.type(12),
            typoStatusHtml,
            `
            <div class="ajeito-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
              <!-- Peso da Fonte -->
              <div class="ajeito-row" style="justify-content:space-between;">
                <span style="font-size:10px;color:#94a3b8;width:34px;">Peso:</span>
                <div class="ajeito-preset-chips">
                  ${[
                    { val: '400', label: 'Regular' },
                    { val: '500', label: 'Médio' },
                    { val: '600', label: 'Semi' },
                    { val: '700', label: 'Bold' },
                  ]
                    .map(
                      (w) =>
                        `<button class="ajeito-chip-btn ${currentFontWeight === w.val ? 'ajeito-chip-btn--active' : ''}" data-prop="fontWeight" data-val="${w.val}" title="Font Weight ${w.label}">${w.label}</button>`
                    )
                    .join('')}
                </div>
              </div>
              <!-- Tamanho da Fonte com Scrubber -->
              <div class="ajeito-row" style="justify-content:space-between;">
                <span style="font-size:10px;color:#94a3b8;width:34px;">Tam:</span>
                <div class="ajeito-preset-chips">
                  ${[12, 14, 16, 18, 20, 24]
                    .map(
                      (s) =>
                        `<button class="ajeito-chip-btn ${currentFontSize === s ? 'ajeito-chip-btn--active' : ''}" data-prop="fontSize" data-val="${s}px" title="${s}px">${s}</button>`
                    )
                    .join('')}
                </div>
                <div class="ajeito-scrubber-field" id="ajeito-scrubber-font-size">
                  <span class="ajeito-scrubber-label" title="Arraste horizontal infinito (Shift: 10x turbo, Alt: precisão)">S</span>
                  <input type="number" class="ajeito-num-input" id="ajeito-input-font-size" value="${currentFontSize}" title="Tamanho da fonte em px" />
                  <span class="ajeito-scrubber-unit">px</span>
                </div>
              </div>
            </div>
            `
          )}

          <!-- 3. BORDAS & RAIO DE ARREDONDAMENTO -->
          ${this.renderAccordionSection(
            'borders',
            'Bordas & Raio',
            AjeitoIcons.box(12),
            borderStatusHtml,
            `
            <div class="ajeito-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
              <!-- Espessura da Borda e Cor -->
              <div class="ajeito-row" style="justify-content:space-between;">
                <span style="font-size:10px;color:#94a3b8;width:34px;">Borda:</span>
                <div class="ajeito-preset-chips">
                  ${[0, 1, 2, 4]
                    .map(
                      (bw) =>
                        `<button class="ajeito-chip-btn ${currentBorderWidth === bw ? 'ajeito-chip-btn--active' : ''}" data-prop="borderWidth" data-val="${bw}px" title="Borda ${bw}px">${bw === 0 ? '0' : bw + 'px'}</button>`
                    )
                    .join('')}
                </div>
                <div class="ajeito-color-chip" id="ajeito-chip-border" style="flex:0 0 auto;padding:2px 6px;" title="Cor da Borda (${borderToken ? `Token: ${borderToken.token}` : borderHex})">
                  <div class="ajeito-swatch-preview" style="background:${borderHex};width:14px;height:14px;"></div>
                  <input type="color" class="ajeito-color-input" id="ajeito-color-border" value="${borderHex}" list="ajeito-tailwind-palette" />
                </div>
              </div>
              <!-- Raio (Border Radius) com Scrubber -->
              <div class="ajeito-row" style="justify-content:space-between;">
                <span style="font-size:10px;color:#94a3b8;width:34px;">Raio:</span>
                <div class="ajeito-preset-chips">
                  ${[0, 4, 8, 12, 16, 9999]
                    .map(
                      (v) =>
                        `<button class="ajeito-chip-btn ${currentRadius === (v === 9999 ? 9999 : v) ? 'ajeito-chip-btn--active' : ''}" data-prop="borderRadius" data-val="${v}px">${v === 9999 ? 'Full' : v}</button>`
                    )
                    .join('')}
                </div>
                <div class="ajeito-scrubber-field" id="ajeito-scrubber-radius">
                  <span class="ajeito-scrubber-label" title="Arraste horizontal infinito (Shift: 10x turbo, Alt: precisão)">R</span>
                  <input type="number" class="ajeito-num-input" id="ajeito-input-radius" value="${currentRadius}" title="Raio em px" />
                  <span class="ajeito-scrubber-unit">px</span>
                </div>
              </div>
            </div>
            `
          )}

          <!-- 4. ESPAÇAMENTO & LAYOUT (Padding, Gap, Flexbox) -->
          ${this.renderAccordionSection(
            'spacing',
            'Espaçamento & Layout',
            AjeitoIcons.grid(12),
            spacingStatusHtml,
            `
            <div class="ajeito-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
              <!-- Padding com Scrubber -->
              <div class="ajeito-row" style="justify-content:space-between;">
                <span style="font-size:10px;color:#94a3b8;width:34px;">Pad:</span>
                <div class="ajeito-preset-chips">
                  ${[0, 8, 12, 16, 24, 32]
                    .map(
                      (v) =>
                        `<button class="ajeito-chip-btn ${currentPadding === v ? 'ajeito-chip-btn--active' : ''}" data-prop="padding" data-val="${v}px">${v}</button>`
                    )
                    .join('')}
                </div>
                <div class="ajeito-scrubber-field" id="ajeito-scrubber-padding">
                  <span class="ajeito-scrubber-label" title="Arraste horizontal infinito (Shift: 10x turbo, Alt: precisão)">P</span>
                  <input type="number" class="ajeito-num-input" id="ajeito-input-padding" value="${currentPadding}" title="Padding em px" />
                  <span class="ajeito-scrubber-unit">px</span>
                </div>
              </div>
              <!-- Flex & Gap com Scrubber -->
              <div class="ajeito-row" style="justify-content:space-between;">
                <div class="ajeito-preset-chips">
                  <button class="ajeito-chip-btn" data-flex-dir="row" title="Flex Row">${AjeitoIcons.arrowRight(11)} Row</button>
                  <button class="ajeito-chip-btn" data-flex-dir="column" title="Flex Column">${AjeitoIcons.arrowDown(11)} Col</button>
                  <button class="ajeito-chip-btn" data-flex-center="true" title="Centralizar itens">${AjeitoIcons.alignCenter(11)} Center</button>
                </div>
                <div class="ajeito-scrubber-field" id="ajeito-scrubber-gap">
                  <span class="ajeito-scrubber-label" title="Arraste horizontal infinito (Shift: 10x turbo, Alt: precisão)">G</span>
                  <input type="number" class="ajeito-num-input" id="ajeito-input-gap" value="${currentGap}" placeholder="Gap" title="Espaçamento entre filhos (gap em px)" />
                  <span class="ajeito-scrubber-unit">px</span>
                </div>
              </div>
            </div>
            `
          )}

          <!-- 5. ESTADO DISABLED (Opacidade & Cursor) -->
          ${this.renderAccordionSection(
            'disabled',
            `Estado Disabled (Opacidade & Cursor)`,
            AjeitoIcons.eyeOff(12),
            opacityStatusHtml,
            `
            <div class="ajeito-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
              <div class="ajeito-row" style="justify-content:space-between;">
                <span style="font-size:10px;color:#94a3b8;width:34px;">Opac:</span>
                <div class="ajeito-preset-chips">
                  ${[
                    { val: '1', label: '100%' },
                    { val: '0.75', label: '75%' },
                    { val: '0.6', label: '60%' },
                    { val: '0.5', label: '50%' },
                    { val: '0.25', label: '25%' },
                  ]
                    .map(
                      (op) =>
                        `<button class="ajeito-chip-btn ${currentOpacity === op.val ? 'ajeito-chip-btn--active' : ''}" data-prop="opacity" data-val="${op.val}" title="Opacidade ${op.label}">${op.label}</button>`
                    )
                    .join('')}
                </div>
              </div>
              <div class="ajeito-row" style="justify-content:space-between;">
                <span style="font-size:10px;color:#94a3b8;width:34px;">Cursor:</span>
                <div class="ajeito-preset-chips">
                  ${[
                    { val: 'default', label: 'Default' },
                    { val: 'pointer', label: 'Pointer' },
                    { val: 'not-allowed', label: 'Disabled' },
                  ]
                    .map(
                      (c) =>
                        `<button class="ajeito-chip-btn ${currentCursor === c.val ? 'ajeito-chip-btn--active' : ''}" data-prop="cursor" data-val="${c.val}" title="Cursor ${c.label}">${c.label}</button>`
                    )
                    .join('')}
                </div>
              </div>
            </div>
            `
          )}

          <!-- 6. TRANSIÇÕES & MOVIMENTO (Cascata CSS) -->
          ${this.renderAccordionSection(
            'motion',
            'Transições & Movimento',
            AjeitoIcons.zap(12),
            transitionStatusHtml,
            `
            <div class="ajeito-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
              <div class="ajeito-row" style="justify-content:space-between;">
                <span style="font-size:10px;color:#94a3b8;width:34px;">Alvo:</span>
                <div class="ajeito-preset-chips">
                  ${[
                    { val: 'none', label: 'None' },
                    { val: 'colors', label: 'Cores' },
                    { val: 'all', label: 'Tudo' },
                    { val: 'opacity', label: 'Opac' },
                    { val: 'transform', label: 'Transf' },
                  ]
                    .map(
                      (p) =>
                        `<button class="ajeito-chip-btn ${currentTransProp === p.val ? 'ajeito-chip-btn--active' : ''}" data-transition-prop="${p.val}" title="Transição em ${p.label}">${p.label}</button>`
                    )
                    .join('')}
                </div>
              </div>
              <div class="ajeito-row" style="justify-content:space-between;">
                <span style="font-size:10px;color:#94a3b8;width:34px;">Tempo:</span>
                <div class="ajeito-preset-chips">
                  ${[
                    { val: '150ms', label: '150ms' },
                    { val: '200ms', label: '200ms' },
                    { val: '300ms', label: '300ms' },
                    { val: '500ms', label: '500ms' },
                  ]
                    .map(
                      (d) =>
                        `<button class="ajeito-chip-btn ${currentTransDur === d.val ? 'ajeito-chip-btn--active' : ''}" data-transition-duration="${d.val}" title="Duração ${d.label}">${d.label}</button>`
                    )
                    .join('')}
                </div>
              </div>
              <div class="ajeito-row" style="justify-content:space-between;">
                <span style="font-size:10px;color:#94a3b8;width:34px;">Ease:</span>
                <div class="ajeito-preset-chips">
                  ${[
                    { val: 'linear', label: 'Linear' },
                    { val: 'ease-in', label: 'In' },
                    { val: 'ease-out', label: 'Out' },
                    { val: 'ease-in-out', label: 'In-Out' },
                  ]
                    .map(
                      (e) =>
                        `<button class="ajeito-chip-btn ${currentTransEase === e.val ? 'ajeito-chip-btn--active' : ''}" data-transition-ease="${e.val}" title="Curva ${e.label}">${e.label}</button>`
                    )
                    .join('')}
                </div>
              </div>
            </div>
            `
          )}
        </div>
      </div>
      `
      }
      </div>
      ${SessionStore.generateTailwindColorDatalistHtml('ajeito-tailwind-palette')}
    `;

    this.bindHUDListeners(el);
  }

  private bindHUDListeners(el: HTMLElement): void {
    const record = this.store.ensureRecord(el);

    // Fechar HUD
    this.hudEl.querySelector('#ajeito-hud-close')?.addEventListener('click', () => {
      this.showForElement(null);
    });

    // Alternar Accordions (Clique e Acessibilidade por Teclado: Enter / Espaço)
    this.hudEl.querySelectorAll<HTMLElement>('.ajeito-accordion-header').forEach((header) => {
      const sectionId = header.dataset.accordionHeader;
      if (!sectionId) return;

      const toggle = () => {
        const item = this.hudEl.querySelector(`.ajeito-accordion-item[data-accordion-id="${sectionId}"]`) as HTMLElement | null;
        const body = item?.querySelector('.ajeito-accordion-body') as HTMLElement | null;
        const willBeOpen = !this.openSections.has(sectionId);

        if (willBeOpen) {
          this.openSections.add(sectionId);
          item?.classList.add('ajeito-accordion-item--open');
          header.setAttribute('aria-expanded', 'true');
          if (body) body.style.display = 'flex';
        } else {
          this.openSections.delete(sectionId);
          item?.classList.remove('ajeito-accordion-item--open');
          header.setAttribute('aria-expanded', 'false');
          if (body) body.style.display = 'none';
        }

        this.recordUserSectionOverride(el, sectionId, willBeOpen);
      };

      header.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('.ajeito-revert-btn')) {
          return;
        }
        toggle();
      });

      header.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          if ((e.target as HTMLElement).closest('.ajeito-revert-btn')) {
            return;
          }
          e.preventDefault();
          toggle();
        }
      });
    });

    // Alternar Abas (Design vs Dev Mode)
    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-hud-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.currentTab = (btn.dataset.hudTab as 'design' | 'dev') || 'design';
        this.renderContent();
      });
    });

    // Alternar Formato no Dev Mode (Tailwind vs CSS Modules)
    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-dev-format]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.devModeFormat = (btn.dataset.devFormat as 'tailwind' | 'css-modules') || 'tailwind';
        this.renderContent();
      });
    });

    const primaryFrame = record.componentStack[0] || {
      componentName: 'Unknown',
      atomicRole: 'atom',
      fileName: null,
    };

    // Copiar Diff JSX ao Vivo no Dev Mode
    this.hudEl.querySelector('#ajeito-copy-jsx')?.addEventListener('click', async () => {
      const jsxDiff = generateJsxDiffSnippet(record, primaryFrame, this.devModeFormat, el);
      const btn = this.hudEl.querySelector('#ajeito-copy-jsx') as HTMLButtonElement | null;
      try {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(jsxDiff.rawDiff);
          if (btn) btn.innerHTML = `${AjeitoIcons.check(11)} Copiado!`;
          setTimeout(() => {
            if (btn) btn.innerHTML = `${AjeitoIcons.copy(11)} Copiar JSX`;
          }, 1500);
        }
      } catch {}
    });

    // Copiar Regra CSS Module no Dev Mode
    this.hudEl.querySelector('#ajeito-copy-cssmodule')?.addEventListener('click', async () => {
      const cssMod = detectCssModuleClass(record.originalClasses, primaryFrame.componentName, record.tagName);
      const rule = generateCssModuleRule(record, cssMod.className);
      const btn = this.hudEl.querySelector('#ajeito-copy-cssmodule') as HTMLButtonElement | null;
      try {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(rule.cleanCss);
          if (btn) btn.innerHTML = `${AjeitoIcons.check(11)} Copiado!`;
          setTimeout(() => {
            if (btn) btn.innerHTML = `${AjeitoIcons.copy(11)} Copiar CSS`;
          }, 1500);
        }
      } catch {}
    });

    // Copiar classes Tailwind no Dev Mode
    this.hudEl.querySelector('#ajeito-copy-tw')?.addEventListener('click', async () => {
      const snippet = this.hudEl.querySelector('#ajeito-tw-classes-preview')?.textContent?.trim() || '';
      const btn = this.hudEl.querySelector('#ajeito-copy-tw') as HTMLButtonElement | null;
      try {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(snippet);
          if (btn) btn.innerHTML = `${AjeitoIcons.check(11)} Copiado!`;
          setTimeout(() => {
            if (btn) btn.innerHTML = `${AjeitoIcons.copy(11)} Copiar`;
          }, 1500);
        }
      } catch {}
    });

    // Copiar Props do Componente no Dev Mode
    this.hudEl.querySelector('#ajeito-copy-props')?.addEventListener('click', async () => {
      const snippet = this.hudEl.querySelector('#ajeito-props-snippet')?.textContent?.trim() || '';
      try {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(snippet);
          const btn = this.hudEl.querySelector('#ajeito-copy-props');
          if (btn) btn.innerHTML = `${AjeitoIcons.check(11)} Copiado!`;
        }
      } catch {}
    });

    // Cliques nos Breadcrumbs DOM
    const hierarchy = SelectionEngine.getElementHierarchy(el, 5);
    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-ancestor-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.ancestorIdx || '0', 10);
        const targetAncestor = hierarchy[idx];
        if (targetAncestor && this.onSelectElement) {
          this.onSelectElement(targetAncestor);
        }
      });
    });

    // Cliques nos Breadcrumbs de Componentes React (Salto entre componentes React)
    const reactHierarchy = SelectionEngine.getReactComponentHierarchy(el, 5);
    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-react-comp-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.reactCompIdx || '0', 10);
        const targetComp = reactHierarchy[idx];
        if (targetComp && targetComp.domElement && this.onSelectElement) {
          this.onSelectElement(targetComp.domElement);
        }
      });
    });

    // Botões de Ação Rápida de Salto na Barra de Breadcrumbs (Shift+Enter / Enter)
    this.hudEl.querySelector('#ajeito-jump-parent')?.addEventListener('click', () => {
      this.onJumpParent?.();
    });

    this.hudEl.querySelector('#ajeito-jump-child')?.addEventListener('click', () => {
      this.onJumpChild?.();
    });

    // Ação: Adicionar Estado de Foco (Borda / Ring)
    this.hudEl.querySelector('#ajeito-action-add-focus')?.addEventListener('click', () => {
      this.store.setElementStateTarget(el, 'focus');
      this.applyStyleToSelection('borderWidth', '2px', { stateTarget: 'focus' });
      this.applyStyleToSelection('borderColor', '#38bdf8', { stateTarget: 'focus' });
      this.applyStyleToSelection('borderStyle', 'solid', { stateTarget: 'focus' });
      this.renderContent();
      this.onUpdateOverlay();
    });

    // Arrastar HUD pela barra de título
    const dragHeader = this.hudEl.querySelector('#ajeito-hud-drag') as HTMLElement | null;
    dragHeader?.addEventListener('mousedown', (e) => {
      if ((e.target as HTMLElement).closest('#ajeito-hud-close')) return;
      e.preventDefault();
      const rect = this.hudEl.getBoundingClientRect();
      const offsetX = e.clientX - rect.left;
      const offsetY = e.clientY - rect.top;

      const onMove = (moveEvt: MouseEvent) => {
        const x = Math.max(8, Math.min(window.innerWidth - rect.width - 8, moveEvt.clientX - offsetX));
        const y = Math.max(8, Math.min(window.innerHeight - rect.height - 8, moveEvt.clientY - offsetY));
        this.userDraggedPosition = { x, y };
        this.hudEl.style.left = `${x}px`;
        this.hudEl.style.top = `${y}px`;
      };
      const onUp = () => {
        window.removeEventListener('mousemove', onMove, true);
        window.removeEventListener('mouseup', onUp, true);
      };
      window.addEventListener('mousemove', onMove, true);
      window.addEventListener('mouseup', onUp, true);
    });

    // Botões de Escopo (TargetScopeMode)
    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const scope = btn.dataset.scope as TargetScopeMode;
        this.store.setElementTargetScope(el, scope);
        this.renderContent();
        this.onUpdateOverlay();
      });
    });

    // Botões de Escopo de Lista (ListScopeMode)
    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-list-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const listScope = btn.dataset.listScope as ListScopeMode;
        this.store.setElementListScope(el, listScope);
        this.renderContent();
      });
    });

    // Botões de Estado Alvo (InteractiveStateTarget: default, hover, focus, active, open)
    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-state-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.stateTarget as InteractiveStateTarget;
        this.store.setElementStateTarget(el, target);
        if (target === 'disabled') {
          this.openSections.add('disabled');
        }
        this.renderContent();
        this.onUpdateOverlay();
      });
    });

    // Função de atualização em tempo real do badge de acessibilidade WCAG
    // Enquanto o fundo for herdado (transparente) e o usuário não escolher um novo,
    // o contraste é resolvido pelos ancestrais (inclui gradientes/imagens).
    let bgPicked = false;
    const getContrastBg = () =>
      bgPicked || bgInput?.closest('[data-bg-inherited="false"]') ? bgInput?.value : undefined;
    const updateWCAGBadge = () => {
      const bgVal = getContrastBg();
      const fgVal = fgInput?.value;
      const contrast = SessionStore.computeElementContrast(el, fgVal, bgVal);
      const badge = this.hudEl.querySelector('.ajeito-wcag-badge') as HTMLElement | null;
      if (badge) {
        const wcagPass = contrast.wcagLevel !== 'FAIL';
        const wcagClass = wcagPass ? 'ajeito-wcag-badge--pass' : 'ajeito-wcag-badge--fail';
        const wcagIcon = wcagPass ? AjeitoIcons.checkCircle2(11) : AjeitoIcons.alertTriangle(11);
        badge.className = `ajeito-wcag-badge ${wcagClass}`;
        let tooltip = `Contraste WCAG 2.1 entre texto (${contrast.foregroundHex}) e fundo (${contrast.backgroundHex})`;
        if (contrast.backgroundType && contrast.backgroundType !== 'solid') {
          tooltip += ` [Fundo ${contrast.backgroundType}: min ${contrast.minContrastRatio}:1 (${contrast.worstBackgroundHex}), máx ${contrast.maxContrastRatio}:1 em ${contrast.sampledBackgrounds?.length || 0} pontos amostrados]`;
        }
        badge.title = tooltip;
        badge.innerHTML = `${contrast.wcagLevel} ${contrast.contrastRatio}:1 ${wcagIcon}`;
      }

      // Atualiza botões de auto-correção
      const autofixBtn1 = this.hudEl.querySelector('#ajeito-action-autofix-contrast') as HTMLButtonElement | null;
      const autofixBtn2 = this.hudEl.querySelector('#ajeito-btn-autofix-color') as HTMLButtonElement | null;
      const shouldShow = Boolean(contrast.canAutoFix && contrast.autoFixHex);

      if (autofixBtn1) {
        autofixBtn1.style.display = shouldShow ? 'inline-flex' : 'none';
        if (contrast.autoFixHex) {
          autofixBtn1.title = `Auto-corrigir texto para 4.5:1 WCAG AA (${contrast.autoFixHex})`;
        }
      }
      if (autofixBtn2) {
        autofixBtn2.style.display = shouldShow ? 'inline-flex' : 'none';
        if (contrast.autoFixHex) {
          autofixBtn2.title = `Auto-corrigir texto para 4.5:1 (${contrast.autoFixHex})`;
        }
      }
    };

    // Handler do Botão de Auto-correção para 4.5:1 (WCAG AA)
    const handleAutoFix = () => {
      const currentContrast = SessionStore.computeElementContrast(el, fgInput?.value, getContrastBg());
      if (!currentContrast.autoFixHex) return;
      const targetHex = currentContrast.autoFixHex;

      this.store.recordStyleChange(el, 'color', targetHex, {
        actionType: 'wcag-autofix',
        exactValueRequested: true,
      });

      if (fgInput) fgInput.value = targetHex;
      const fgChip = this.hudEl.querySelector('#ajeito-chip-fg');
      const preview = fgChip?.querySelector('.ajeito-swatch-preview') as HTMLElement | null;
      const hexSpan = fgChip?.querySelector('.ajeito-swatch-hex');
      if (preview) preview.style.background = targetHex;
      if (hexSpan) hexSpan.textContent = targetHex.toUpperCase();

      updateWCAGBadge();
      this.onUpdateOverlay();
      this.onToast?.(`Contraste auto-corrigido para 4.5:1 (${targetHex.toUpperCase()}) com sucesso!`, 'success');
    };

    this.hudEl.querySelector('#ajeito-action-autofix-contrast')?.addEventListener('click', handleAutoFix);
    this.hudEl.querySelector('#ajeito-btn-autofix-color')?.addEventListener('click', handleAutoFix);

    // Pickers de Cor com Swatches
    const bgInput = this.hudEl.querySelector('#ajeito-color-bg') as HTMLInputElement | null;
    const bgChip = this.hudEl.querySelector('#ajeito-chip-bg');
    bgChip?.addEventListener('click', (e) => {
      this.activePaletteTarget = 'bg';
      if (e.target !== bgInput) bgInput?.click();
    });

    const handleBgColorChange = () => {
      if (!bgInput) return;
      bgPicked = true;
      const record = this.activeElement ? (this.store.getRecordForElement(this.activeElement) || this.store.ensureRecord(this.activeElement)) : null;
      const activeTarget = record?.behaviorContext?.activeStateTarget || 'default';
      this.applyStyleToSelection('backgroundColor', bgInput.value, { stateTarget: activeTarget });
      this.applyStyleToSelection('backgroundImage', 'none', { stateTarget: activeTarget });
      const preview = bgChip?.querySelector('.ajeito-swatch-preview') as HTMLElement | null;
      const hexSpan = bgChip?.querySelector('.ajeito-swatch-hex');
      if (preview) preview.style.background = bgInput.value;
      if (hexSpan) hexSpan.textContent = bgInput.value.toUpperCase();
      updateWCAGBadge();
      this.onUpdateOverlay();
    };
    bgInput?.addEventListener('input', handleBgColorChange);
    bgInput?.addEventListener('change', handleBgColorChange);

    const fgInput = this.hudEl.querySelector('#ajeito-color-fg') as HTMLInputElement | null;
    const fgChip = this.hudEl.querySelector('#ajeito-chip-fg');
    fgChip?.addEventListener('click', (e) => {
      this.activePaletteTarget = 'fg';
      if (e.target !== fgInput) fgInput?.click();
    });

    const handleFgColorChange = () => {
      if (!fgInput) return;
      const record = this.activeElement ? (this.store.getRecordForElement(this.activeElement) || this.store.ensureRecord(this.activeElement)) : null;
      const activeTarget = record?.behaviorContext?.activeStateTarget || 'default';
      this.applyStyleToSelection('color', fgInput.value, { stateTarget: activeTarget });
      const preview = fgChip?.querySelector('.ajeito-swatch-preview') as HTMLElement | null;
      const hexSpan = fgChip?.querySelector('.ajeito-swatch-hex');
      if (preview) preview.style.background = fgInput.value;
      if (hexSpan) hexSpan.textContent = fgInput.value.toUpperCase();
      updateWCAGBadge();
      this.onUpdateOverlay();
    };
    fgInput?.addEventListener('input', handleFgColorChange);
    fgInput?.addEventListener('change', handleFgColorChange);

    // Cor da Borda (borderColor)
    const borderInput = this.hudEl.querySelector('#ajeito-color-border') as HTMLInputElement | null;
    const borderChip = this.hudEl.querySelector('#ajeito-chip-border');
    borderChip?.addEventListener('click', (e) => {
      this.activePaletteTarget = 'border';
      if (e.target !== borderInput) borderInput?.click();
    });

    const handleBorderColorChange = () => {
      if (!borderInput) return;
      const record = this.activeElement ? (this.store.getRecordForElement(this.activeElement) || this.store.ensureRecord(this.activeElement)) : null;
      const activeTarget = record?.behaviorContext?.activeStateTarget || 'default';
      this.applyStyleToSelection('borderColor', borderInput.value, { stateTarget: activeTarget });
      this.applyStyleToSelection('borderStyle', 'solid', { stateTarget: activeTarget });
      const preview = borderChip?.querySelector('.ajeito-swatch-preview') as HTMLElement | null;
      if (preview) preview.style.background = borderInput.value;
      this.onUpdateOverlay();
    };
    borderInput?.addEventListener('input', handleBorderColorChange);
    borderInput?.addEventListener('change', handleBorderColorChange);

    // Toggle e Seleção da Paleta Oficial Tailwind CSS (tailwind.config)
    this.hudEl.querySelector('#ajeito-btn-toggle-palette')?.addEventListener('click', () => {
      this.isPaletteOpen = !this.isPaletteOpen;
      this.renderContent();
    });

    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-palette-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activePaletteTarget = (btn.dataset.paletteTarget as 'bg' | 'fg' | 'border') || 'bg';
        this.renderContent();
      });
    });

    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-palette-family]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedPaletteFamily = btn.dataset.paletteFamily || 'blue';
        this.renderContent();
      });
    });

    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-palette-hex]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hex = btn.dataset.paletteHex!;
        const token = btn.dataset.paletteToken!;
        const target = this.activePaletteTarget;
        const prop = target === 'bg' ? 'backgroundColor' : target === 'fg' ? 'color' : 'borderColor';
        const twPrefix = target === 'bg' ? 'bg' : target === 'fg' ? 'text' : 'border';

        const record = this.activeElement ? (this.store.getRecordForElement(this.activeElement) || this.store.ensureRecord(this.activeElement)) : null;
        const activeTarget = record?.behaviorContext?.activeStateTarget || 'default';
        const statePrefix = activeTarget !== 'default' ? `${activeTarget}:` : '';
        const fullTwClass = `${statePrefix}${twPrefix}-${token}`;

        this.applyStyleToSelection(prop, hex, {
          tailwindIntent: fullTwClass,
          tokenName: token,
          exactValueRequested: false,
          stateTarget: activeTarget,
        });

        if (target === 'bg') {
          // Garante que gradiente/background-image não cubra a cor sólida selecionada
          this.applyStyleToSelection('backgroundImage', 'none', {
            stateTarget: activeTarget,
          });
        }

        if (target === 'border') {
          this.applyStyleToSelection('borderStyle', 'solid', { stateTarget: activeTarget });
        }

        if (target === 'bg' && bgInput) bgInput.value = hex;
        if (target === 'fg' && fgInput) fgInput.value = hex;
        if (target === 'border' && borderInput) borderInput.value = hex;

        this.renderContent();
        this.onUpdateOverlay();
        this.onToast?.(`Token Tailwind aplicado: ${fullTwClass} (${hex.toUpperCase()})`, 'success');
      });
    });

    // EyeDropper nativo do navegador
    this.hudEl.querySelector('#ajeito-eyedropper')?.addEventListener('click', async () => {
      try {
        const dropper = new (window as any).EyeDropper();
        const result = await dropper.open();
        if (result?.sRGBHex) {
          const record = this.activeElement ? (this.store.getRecordForElement(this.activeElement) || this.store.ensureRecord(this.activeElement)) : null;
          const activeTarget = record?.behaviorContext?.activeStateTarget || 'default';
          this.applyStyleToSelection('backgroundColor', result.sRGBHex, {
            exactValueRequested: true,
            stateTarget: activeTarget,
          });
          bgPicked = true;
          if (bgInput) bgInput.value = result.sRGBHex;
          const preview = bgChip?.querySelector('.ajeito-swatch-preview') as HTMLElement | null;
          const hexSpan = bgChip?.querySelector('.ajeito-swatch-hex');
          if (preview) preview.style.background = result.sRGBHex;
          if (hexSpan) hexSpan.textContent = result.sRGBHex.toUpperCase();
          updateWCAGBadge();
          this.onUpdateOverlay();
        }
      } catch {
        // Cancelado pelo usuário
      }
    });

    // Botões de Reversão de Cascata (Voltar a herdar da base)
    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-revert]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const section = btn.dataset.revert;
        const target = record.behaviorContext.activeStateTarget;
        if (target === 'default') return;

        if (section === 'colors') {
          this.store.removeStateStyleOverride(el, 'backgroundColor', target);
          this.store.removeStateStyleOverride(el, 'color', target);
        } else if (section === 'typography') {
          this.store.removeStateStyleOverride(el, 'fontWeight', target);
          this.store.removeStateStyleOverride(el, 'fontSize', target);
        } else if (section === 'borders') {
          this.store.removeStateStyleOverride(el, 'borderWidth', target);
          this.store.removeStateStyleOverride(el, 'borderColor', target);
          this.store.removeStateStyleOverride(el, 'borderRadius', target);
        } else if (section === 'spacing') {
          this.store.removeStateStyleOverride(el, 'padding', target);
          this.store.removeStateStyleOverride(el, 'paddingTop', target);
          this.store.removeStateStyleOverride(el, 'gap', target);
        } else if (section === 'opacity') {
          this.store.removeStateStyleOverride(el, 'opacity', target);
          this.store.removeStateStyleOverride(el, 'cursor', target);
        } else if (section === 'transitions') {
          this.store.removeStateStyleOverride(el, 'transitionProperty', target);
          this.store.removeStateStyleOverride(el, 'transitionDuration', target);
          this.store.removeStateStyleOverride(el, 'transitionTimingFunction', target);
        }

        this.renderContent();
        this.onUpdateOverlay();
      });
    });

    // Botões de Transição (Propriedade, Duração, Ease)
    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-transition-prop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.store.recordStyleChange(el, 'transitionProperty', btn.dataset.transitionProp || 'none');
        this.renderContent();
        this.onUpdateOverlay();
      });
    });

    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-transition-duration]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.store.recordStyleChange(el, 'transitionDuration', btn.dataset.transitionDuration || '200ms');
        this.renderContent();
        this.onUpdateOverlay();
      });
    });

    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-transition-ease]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.store.recordStyleChange(el, 'transitionTimingFunction', btn.dataset.transitionEase || 'ease-in-out');
        this.renderContent();
        this.onUpdateOverlay();
      });
    });

    // Botões de Preset (Grid 4pt/8pt -> exactValueRequested: false)
    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-prop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prop = btn.dataset.prop!;
        const val = btn.dataset.val!;
        this.applyStyleToSelection(prop, val, {
          exactValueRequested: false,
        });
        if (prop === 'borderWidth' && val !== '0px') {
          this.applyStyleToSelection('borderStyle', 'solid');
        }
        this.renderContent();
        this.onUpdateOverlay();
      });
    });

    // Helper: Scrubber Inputs Estilo Figma com Pointer Lock API (arraste infinito) e Aceleração por Teclas Modificadoras
    const bindScrubberField = (
      containerSelector: string,
      inputSelector: string,
      cssProp: string,
      gridStep: number
    ) => {
      const container = this.hudEl.querySelector(containerSelector) as HTMLElement | null;
      const input = this.hudEl.querySelector(inputSelector) as HTMLInputElement | null;
      const label = container?.querySelector('.ajeito-scrubber-label') as HTMLElement | null;
      if (!input || !label) return;

      // Piso por propriedade: CSS rejeita padding/radius/gap negativos e fontSize <= 0 esconde o texto.
      // Sem essa guarda, "-5" era descartado pelo navegador mas gravado como "-5px" no payload.
      const minValue = getScrubberMinValue(cssProp);
      input.min = String(minValue);

      // Evento de digitação direta (atualiza instantaneamente em 'input' e em 'change')
      const handleInputOrChange = (evt: Event) => {
        const num = parseFloat(input.value);
        if (Number.isNaN(num) || num < minValue) {
          // Valor intermediário/inválido: não grava. No blur/Enter ('change'), restaura o valor real.
          if (evt.type === 'change' && this.activeElement) {
            const current = parseFloat(window.getComputedStyle(this.activeElement)[cssProp as any] as string);
            input.value = String(Number.isNaN(current) ? minValue : Math.max(minValue, current));
          }
          return;
        }
        this.applyStyleToSelection(cssProp, `${num}px`, {
          exactValueRequested: true,
        });
        this.onUpdateOverlay();
      };
      input.addEventListener('input', handleInputOrChange);
      input.addEventListener('change', handleInputOrChange);

      // Micro-interação de Arraste Infinito com Pointer Lock API e Teclas Modificadoras
      label.addEventListener('mousedown', (e: MouseEvent) => {
        // Apenas botão principal (esquerdo)
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();

        const initialVal = parseFloat(input.value) || 0;
        let virtualVal = initialVal;
        let lastApplied = initialVal;
        let lastClientX = e.clientX;
        let isDragging = true;

        // Solicita Pointer Lock API para arraste infinito além dos limites da tela
        try {
          const lockPromise = label.requestPointerLock?.() as any;
          if (lockPromise && typeof lockPromise.catch === 'function') {
            lockPromise.catch(() => {
              // Silencioso se negado pelo navegador (ex: permissões de iframe ou restrição de foco)
            });
          }
        } catch {
          // Fallback gracioso caso Pointer Lock não seja suportado no ambiente
        }

        // Estilos visuais e cursor de arraste ativo
        label.classList.add('is-dragging', 'ajeito-scrubber-label--dragging');
        container?.classList.add('is-dragging', 'ajeito-scrubber-field--dragging');
        const prevBodyCursor = document.body.style.cursor;
        document.body.style.cursor = 'ew-resize';

        const updateModifierVisuals = (evt: MouseEvent) => {
          if (evt.shiftKey) {
            label.classList.add('ajeito-scrubber-label--accelerated');
            label.classList.remove('ajeito-scrubber-label--precision');
          } else if (evt.altKey) {
            label.classList.add('ajeito-scrubber-label--precision');
            label.classList.remove('ajeito-scrubber-label--accelerated');
          } else {
            label.classList.remove('ajeito-scrubber-label--accelerated', 'ajeito-scrubber-label--precision');
          }
        };

        const onMove = (moveEvt: MouseEvent) => {
          if (!isDragging) return;

          // Arraste Infinito: prioriza movementX nativo do Pointer Lock API; fallback para clientX delta
          let dx = 0;
          if (typeof moveEvt.movementX === 'number' && !Number.isNaN(moveEvt.movementX) && moveEvt.movementX !== 0) {
            dx = moveEvt.movementX;
          } else {
            dx = moveEvt.clientX - lastClientX;
          }
          lastClientX = moveEvt.clientX;

          if (dx === 0) return;

          updateModifierVisuals(moveEvt);

          // Cálculo de Aceleração com Teclas Modificadoras:
          // - Shift + (Ctrl|Meta): Super Turbo 100x
          // - Shift: Turbo 10x (Aceleração Rápida padrão Figma)
          // - Ctrl | Meta: Aceleração Secundária 5x
          // - Alt: Modo Precisão Fina 0.25x (ajuste pixel-a-pixel exato sem snap)
          // - Normal: 1x (respeita gridStep se snap-to-system ou 1px se exact-pixel)
          const isShift = moveEvt.shiftKey;
          const isCtrlMeta = moveEvt.ctrlKey || moveEvt.metaKey;
          const isAlt = moveEvt.altKey;
          const isFidelityExact = this.store.getDesignFidelity() === 'exact-pixel';

          let speedMultiplier = 1;
          let isExact = isFidelityExact;

          if (isShift && isCtrlMeta) {
            speedMultiplier = 100;
            isExact = true;
          } else if (isShift) {
            speedMultiplier = 10;
          } else if (isCtrlMeta) {
            speedMultiplier = 5;
          } else if (isAlt) {
            speedMultiplier = 0.25;
            isExact = true;
          }

          const baseStep = isExact ? 1 : gridStep;
          const deltaValue = (dx / 3) * speedMultiplier * baseStep;
          virtualVal += deltaValue;

          // Clampa no piso zero (padding, radius, gap e fontSize não admitem valores negativos em CSS)
          if (virtualVal < minValue) {
            virtualVal = minValue;
          }

          let nextVal = 0;
          if (isExact) {
            nextVal = Math.max(minValue, Math.round(virtualVal));
          } else {
            nextVal = Math.max(minValue, Math.round(virtualVal / gridStep) * gridStep);
          }

          if (nextVal !== lastApplied) {
            lastApplied = nextVal;
            input.value = String(nextVal);
            this.applyStyleToSelection(cssProp, `${nextVal}px`, {
              exactValueRequested: isExact,
            });
            this.onUpdateOverlay();
          }
        };

        const cleanupDrag = () => {
          if (!isDragging) return;
          isDragging = false;

          window.removeEventListener('mousemove', onMove, true);
          window.removeEventListener('mouseup', onUp, true);
          document.removeEventListener('pointerlockchange', onLockChange);
          document.removeEventListener('pointerlockerror', onLockChange);
          window.removeEventListener('keydown', onKeyDown, true);

          const rootNode = label.getRootNode() as any;
          const isLocked = document.pointerLockElement === label ||
            (rootNode && rootNode.pointerLockElement === label) ||
            Boolean(document.pointerLockElement);

          if (isLocked) {
            try {
              document.exitPointerLock?.();
            } catch {
              // Silencioso se já liberado
            }
          }

          label.classList.remove(
            'is-dragging',
            'ajeito-scrubber-label--dragging',
            'ajeito-scrubber-label--accelerated',
            'ajeito-scrubber-label--precision'
          );
          container?.classList.remove('is-dragging', 'ajeito-scrubber-field--dragging');
          document.body.style.cursor = prevBodyCursor;

          this.renderContent();
        };

        const onUp = () => {
          cleanupDrag();
        };

        const onLockChange = () => {
          const rootNode = label.getRootNode() as any;
          const currentLock = (rootNode && rootNode.pointerLockElement) || document.pointerLockElement;
          if (!currentLock && isDragging) {
            cleanupDrag();
          }
        };

        const onKeyDown = (keyEvt: KeyboardEvent) => {
          if (keyEvt.key === 'Escape') {
            cleanupDrag();
          }
        };

        window.addEventListener('mousemove', onMove, true);
        window.addEventListener('mouseup', onUp, true);
        document.addEventListener('pointerlockchange', onLockChange);
        document.addEventListener('pointerlockerror', onLockChange);
        window.addEventListener('keydown', onKeyDown, true);
      });
    };

    bindScrubberField('#ajeito-scrubber-padding', '#ajeito-input-padding', 'padding', 4);
    bindScrubberField('#ajeito-scrubber-radius', '#ajeito-input-radius', 'borderRadius', 2);
    bindScrubberField('#ajeito-scrubber-gap', '#ajeito-input-gap', 'gap', 4);
    bindScrubberField('#ajeito-scrubber-font-size', '#ajeito-input-font-size', 'fontSize', 2);

    // Botões rápidos de Flexbox
    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-flex-dir]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dir = btn.dataset.flexDir!;
        this.applyStyleToSelection('display', 'flex');
        this.applyStyleToSelection('flexDirection', dir);
        this.onUpdateOverlay();
      });
    });

    this.hudEl.querySelector('[data-flex-center]')?.addEventListener('click', () => {
      this.applyStyleToSelection('display', 'flex');
      this.applyStyleToSelection('alignItems', 'center');
      this.applyStyleToSelection('justifyContent', 'center');
      this.onUpdateOverlay();
    });
  }
}

/** Valor mínimo aceito pelos campos numéricos/scrubbers do HUD (fontSize >= 1px; demais >= 0px). */
function getScrubberMinValue(cssProp: string): number {
  return cssProp === 'fontSize' ? 1 : 0;
}

export { inferOptimalOpenSections, getScrubberMinValue };

