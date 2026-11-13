/**
 * Ajeito — Floating HUD (Inspector Visual estilo Figma UI3 / Linear Dark)
 * Exibe os controles contextuais ao lado do elemento selecionado:
 * 1. Header fixo: papel · nome · arquivo, abas `Design | Código` e trilha única (React ou DOM) + pai/filho
 * 2. Contexto: `Aplicar em` (Esta tela / Componente / Design system), `Lista` e `Estado` da cascata
 *    (pontos nos estados já existentes, chip de breakpoint, "Adicionar anel" no Foco vazio)
 * 3. Seções Layout · Cor · Texto · Borda · Aparência · Transição com fields 24px em grade de 2 colunas,
 *    scrubber no prefixo (Pointer Lock + Shift/Alt/Ctrl) e menu de presets por field
 * 4. Cor: swatch + hex mono, conta-gotas, paleta Tailwind e contraste WCAG 2.1 ao vivo
 * 5. Edição de texto inline ao dar duplo clique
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
import {
  applyStyleToTargets,
  captureEditTargets,
  isEditableTarget,
  isValidHexColor,
  selectionChanged,
} from '../core/edit-target';
import type { EditTargetSnapshot } from '../core/edit-target';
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

/** Variantes de toast aceitas pelo HUD (espelha `AjeitoToastVariant` do shadow host). */
type HudToastVariant = 'info' | 'success' | 'warning' | 'error';

/** Rótulos curtos (sentence case) dos papéis do Design Atômico. */
const ROLE_LABELS: Record<string, string> = {
  atom: 'Átomo',
  molecule: 'Molécula',
  organism: 'Organismo',
  page: 'Página',
};

/** Rótulos de escopo (glossário da UI). */
const SCOPE_LABELS: Record<string, string> = {
  'instance-only': 'Esta tela',
  'component-definition': 'Componente',
  'design-system-and-docs': 'Design system',
};

const FONT_WEIGHT_LABELS: Record<string, string> = {
  '100': 'Fino',
  '200': 'Extraleve',
  '300': 'Leve',
  '400': 'Regular',
  '500': 'Médio',
  '600': 'Semibold',
  '700': 'Negrito',
  '800': 'Extranegrito',
  '900': 'Black',
};

const CURSOR_LABELS: Record<string, string> = {
  default: 'Padrão',
  auto: 'Automático',
  pointer: 'Mão',
  'not-allowed': 'Bloqueado',
  text: 'Texto',
};

const TRANSITION_PROP_LABELS: Record<string, string> = {
  none: 'Nenhuma',
  colors: 'Cores',
  all: 'Tudo',
  opacity: 'Opacidade',
  transform: 'Transformação',
};

const TRANSITION_EASE_LABELS: Record<string, string> = {
  linear: 'Linear',
  'ease-in': 'Entrada',
  'ease-out': 'Saída',
  'ease-in-out': 'Entrada e saída',
  ease: 'Suave',
};

/** Tooltip único do prefixo arrastável (scrubber) dos fields numéricos. */
const SCRUBBER_HINT = 'Arraste para ajustar · Shift ×10 · Alt precisão';

/** Normaliza `transition-property` computado para uma das chaves de preset. */
function normalizeTransitionProp(value: string): string {
  const v = String(value || '').trim().toLowerCase();
  if (!v || v === 'none') return 'none';
  if (v === 'all') return 'all';
  if (v === 'opacity') return 'opacity';
  if (v === 'transform') return 'transform';
  if (v.includes('background-color') && v.includes('color')) return 'colors';
  if (v === 'colors') return 'colors';
  return v;
}

/** Converte uma duração CSS (`0.2s`, `200ms`) em milissegundos inteiros. */
function durationToMs(value: string): number | null {
  const v = String(value || '').split(',')[0].trim().toLowerCase();
  const num = parseFloat(v);
  if (Number.isNaN(num)) return null;
  return Math.round(v.endsWith('ms') ? num : num * 1000);
}

/** Texto curto do badge de contraste: "AA 4.8" / "Falha 3.1". */
function formatContrastBadgeText(contrast: { wcagLevel: string; contrastRatio: number }): string {
  const level =
    contrast.wcagLevel === 'FAIL' ? 'Falha' : contrast.wcagLevel === 'AA-Large' ? 'AA' : contrast.wcagLevel;
  const ratio = Number(contrast.contrastRatio);
  // Trunca (não arredonda): 4.47 reprovado não pode aparecer como "Falha 4.5"
  return `${level} ${Number.isFinite(ratio) ? (Math.floor(ratio * 10) / 10).toFixed(1) : '—'}`;
}

/** Resume uma nota de impacto (fiber-inspector) numa linha curta; a nota completa vai para o tooltip. */
function summarizeImpactNote(note: string): string {
  const text = String(note || '');
  if (/:hover/.test(text)) return 'Tem estilo :hover — revise o contraste.';
  if (/foco|focus/i.test(text)) return 'Tem anel de foco — mantenha-o visível.';
  if (/disabled|desabilitad/i.test(text)) return 'Tem estado desativado — mantenha a opacidade.';
  if (/transi/i.test(text)) return 'Tem transição — a mudança será animada.';
  if (/aberto|expandido/i.test(text)) return 'Tem estado aberto — revise as duas variantes.';
  const first = text.split(/[.(]/)[0].trim();
  if (!first) return 'Revise o impacto nos estados.';
  return first.length > 60 ? `${first.slice(0, 57)}…` : `${first}.`;
}

/**
 * Item do menu de presets. `attrs` carrega os mesmos `data-prop`/`data-transition-*`
 * que os antigos chips usavam, para reaproveitar a mesma lógica de aplicação.
 */
function renderMenuItem(attrs: string, label: string, isCurrent: boolean, hint = ''): string {
  return `<button type="button" class="ajeito-menu-item${isCurrent ? ' ajeito-menu-item--current' : ''}" role="menuitemradio" aria-checked="${isCurrent ? 'true' : 'false'}" tabindex="-1" ${attrs}><span class="ajeito-menu-item-check" aria-hidden="true">${AjeitoIcons.check(12)}</span><span class="ajeito-menu-item-label">${label}</span>${hint ? `<span class="ajeito-menu-item-hint">${hint}</span>` : ''}</button>`;
}

export class FloatingHUD {
  private uiLayer: HTMLElement;
  private store: SessionStore;
  private shield: EventShield;
  private onUpdateOverlay: () => void;
  private onSelectElement?: (el: HTMLElement) => void;
  private onJumpParent?: () => void;
  private onJumpChild?: () => void;
  private onToast?: (msg: string, variant?: HudToastVariant) => void;

  private hudEl: HTMLElement;

  // Menu de presets dos fields (um único elemento no ui-layer: nunca fica órfão em re-render)
  private menuEl: HTMLElement | null = null;
  private fieldMenus: Map<string, string> = new Map<string, string>();
  private openMenu: {
    key: string;
    trigger: HTMLElement;
    suppressedShield: boolean;
    /** Alvo capturado quando o menu abriu: o preset escolhido grava nele, nunca na seleção do momento do clique. */
    editCtx: EditTargetSnapshot | null;
  } | null = null;
  private boundMenuOutsidePointer: (e: Event) => void;
  private boundMenuViewportChange: () => void;
  private activeElement: HTMLElement | null = null;
  private allSelectedElements: HTMLElement[] = [];
  /**
   * Geração do HUD: incrementa quando a seleção muda (showForElement). Controles criados numa geração
   * anterior são "órfãos": seus eventos tardios (change do seletor de cor, promessa do EyeDropper...)
   * terminam de gravar no alvo que CAPTURARAM, mas não mexem no painel nem na seleção atual.
   */
  private renderEpoch = 0;
  /** Alvo capturado pelo último render (usado ao reabrir o menu de presets depois de um re-render). */
  private renderEditCtx: EditTargetSnapshot | null = null;
  /** Scrub (arraste com pointer lock) em andamento; showForElement o encerra se a seleção mudar. */
  private activeScrub: { cancel: () => void } | null = null;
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
    statusHtml: string,
    bodyHtml: string
  ): string {
    const isOpen = this.openSections.has(sectionId);
    return `
      <div class="ajeito-accordion-item ${isOpen ? 'ajeito-accordion-item--open' : ''}" data-accordion-id="${sectionId}">
        <div class="ajeito-accordion-header" role="button" tabindex="0" aria-expanded="${isOpen ? 'true' : 'false'}" aria-controls="ajeito-accordion-body-${sectionId}" data-accordion-header="${sectionId}">
          <div class="ajeito-accordion-title">
            <span class="ajeito-accordion-chevron" aria-hidden="true">${AjeitoIcons.chevronRight(12)}</span>
            <span class="ajeito-accordion-heading">${title}</span>
          </div>
          <div class="ajeito-accordion-status">
            ${statusHtml}
          </div>
        </div>
        <div class="ajeito-accordion-body" id="ajeito-accordion-body-${sectionId}"${isOpen ? '' : ' hidden'}>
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
    onToast?: (msg: string, variant?: HudToastVariant) => void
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

    this.boundMenuOutsidePointer = (e: Event) => this.handleMenuOutsidePointer(e);
    this.boundMenuViewportChange = () => this.closeFieldMenu();
    this.createFieldMenu();
  }

  // ---------------------------------------------------------------------------
  // Menu de presets dos fields (position: fixed no ui-layer, teclado ↑↓/Enter/Esc)
  // ---------------------------------------------------------------------------

  private createFieldMenu(): void {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return;
    const menu = document.createElement('div');
    menu.className = 'ajeito-menu ajeito-hud-menu';
    menu.setAttribute('role', 'menu');
    menu.hidden = true;
    this.uiLayer.appendChild(menu);
    this.menuEl = menu;

    // Rolar o corpo do HUD reposiciona o menu junto do field
    this.hudEl.addEventListener('scroll', () => this.positionFieldMenu(), true);

    menu.addEventListener('click', (e) => {
      const item = (e.target as HTMLElement | null)?.closest('.ajeito-menu-item') as HTMLElement | null;
      if (!item) return;
      e.preventDefault();
      const trigger = this.openMenu?.trigger || null;
      // O alvo é o capturado ao ABRIR o menu. Sem menu aberto (clique tardio num item que sobrou de
      // outra seleção) não há alvo: ignora em vez de adivinhar pela seleção atual.
      const editCtx = this.openMenu?.editCtx || null;
      this.closeFieldMenu();
      if (!editCtx) return;
      this.applyPresetFromItem(item, editCtx);
      // Devolve o foco ao field equivalente após o re-render
      const key = trigger?.dataset.fieldMenu;
      if (key) {
        (this.hudEl.querySelector(`[data-field-menu="${key}"]`) as HTMLElement | null)?.focus?.();
      }
    });

    menu.addEventListener('keydown', (e: KeyboardEvent) => {
      const items = Array.from(menu.querySelectorAll<HTMLElement>('.ajeito-menu-item'));
      if (items.length === 0) return;
      const root = menu.getRootNode() as Document | ShadowRoot;
      const active = (root && (root as any).activeElement) as HTMLElement | null;
      const idx = active ? items.indexOf(active) : -1;
      const focusAt = (i: number) => {
        const next = items[(i + items.length) % items.length];
        items.forEach((it) => it.classList.remove('ajeito-menu-item--focused'));
        next.classList.add('ajeito-menu-item--focused');
        next.focus({ preventScroll: true });
      };

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        focusAt(idx + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        focusAt(idx <= 0 ? items.length - 1 : idx - 1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        focusAt(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        focusAt(items.length - 1);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        const trigger = this.openMenu?.trigger;
        this.closeFieldMenu();
        trigger?.focus?.();
      } else if (e.key === 'Tab') {
        this.closeFieldMenu();
      }
    });
  }

  private toggleFieldMenu(key: string, trigger: HTMLElement, editCtx: EditTargetSnapshot): void {
    if (this.openMenu && this.openMenu.key === key) {
      this.closeFieldMenu();
      return;
    }
    this.openFieldMenu(key, trigger, true, editCtx);
  }

  private openFieldMenu(
    key: string,
    trigger: HTMLElement,
    focusItem = true,
    editCtx: EditTargetSnapshot | null = this.renderEditCtx
  ): void {
    const menu = this.menuEl;
    const html = this.fieldMenus.get(key);
    if (!menu || !html) return;

    if (this.openMenu && this.openMenu.trigger !== trigger) {
      this.openMenu.trigger.setAttribute('aria-expanded', 'false');
    }

    // Enquanto o menu está aberto, o Esc pertence a ele (o EventShield não limpa a seleção)
    let suppressedShield = this.openMenu?.suppressedShield || false;
    if (!suppressedShield && !this.activeInlineEdit) {
      this.shield.setInlineEditingText(true);
      suppressedShield = true;
    }

    if (menu.innerHTML !== html) menu.innerHTML = html;
    menu.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    this.openMenu = { key, trigger, suppressedShield, editCtx };
    this.positionFieldMenu();

    if (typeof window !== 'undefined') {
      window.addEventListener('pointerdown', this.boundMenuOutsidePointer, true);
      window.addEventListener('resize', this.boundMenuViewportChange);
    }

    if (focusItem) {
      const target =
        (menu.querySelector('.ajeito-menu-item--current') as HTMLElement | null) ||
        (menu.querySelector('.ajeito-menu-item') as HTMLElement | null);
      if (target) {
        target.classList.add('ajeito-menu-item--focused');
        target.focus?.({ preventScroll: true });
      }
    }
  }

  private positionFieldMenu(): void {
    const menu = this.menuEl;
    if (!menu || !this.openMenu || menu.hidden) return;
    const trigger = this.openMenu.trigger;
    const anchor = (trigger.closest('.ajeito-field') as HTMLElement | null) || trigger;
    if (typeof anchor.getBoundingClientRect !== 'function') return;
    const rect = anchor.getBoundingClientRect();
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 768;

    menu.style.minWidth = `${Math.round(Math.max(120, rect.width))}px`;
    const menuW = menu.offsetWidth || Math.max(120, rect.width);
    const menuH = menu.offsetHeight || 160;

    let left = rect.left;
    left = Math.max(8, Math.min(vw - menuW - 8, left));
    let top = rect.bottom + 4;
    if (top + menuH > vh - 8) {
      top = Math.max(8, rect.top - menuH - 4);
    }
    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
  }

  private handleMenuOutsidePointer(e: Event): void {
    if (!this.openMenu || !this.menuEl) return;
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    if (path.includes(this.menuEl)) return;
    // Clique no próprio gatilho: o handler de click alterna (fecha)
    if (path.includes(this.openMenu.trigger)) return;
    this.closeFieldMenu();
  }

  private closeFieldMenu(): void {
    const state = this.openMenu;
    this.openMenu = null;
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointerdown', this.boundMenuOutsidePointer, true);
      window.removeEventListener('resize', this.boundMenuViewportChange);
    }
    if (this.menuEl) {
      this.menuEl.hidden = true;
      this.menuEl.innerHTML = '';
    }
    if (state) {
      state.trigger.setAttribute('aria-expanded', 'false');
      if (state.suppressedShield && !this.activeInlineEdit) {
        this.shield.setInlineEditingText(false);
      }
    }
  }

  /** Aplica o preset escolhido num item de menu (mesmos data-attrs dos antigos chips). */
  private applyPresetFromItem(item: HTMLElement, ctx: EditTargetSnapshot): void {
    const data = item.dataset;
    if (data.prop) {
      const prop = data.prop;
      const val = data.val || '';
      this.applyEdit(ctx, prop, val, {
        exactValueRequested: false,
      });
      if (prop === 'borderWidth' && val !== '0px') {
        this.applyEdit(ctx, 'borderStyle', 'solid');
      }
    } else if (data.transitionProp !== undefined) {
      this.applyEdit(ctx, 'transitionProperty', data.transitionProp || 'none');
    } else if (data.transitionDuration !== undefined) {
      this.applyEdit(ctx, 'transitionDuration', data.transitionDuration || '200ms');
    } else if (data.transitionEase !== undefined) {
      this.applyEdit(ctx, 'transitionTimingFunction', data.transitionEase || 'ease-in-out');
    } else {
      return;
    }
    // Só redesenha o painel se ele ainda descreve o alvo do preset (senão pertence a outra seleção)
    if (ctx.epoch === this.renderEpoch) this.renderContent();
    this.onUpdateOverlay();
  }

  /** Field numérico 24px estilo Figma: [prefixo/scrubber][input mono][unidade][menu de presets]. */
  private renderNumberField(opts: {
    fieldId: string;
    inputId: string;
    label: string;
    icon: string;
    value: string | number;
    unit: string;
    menuKey?: string;
    scrubbable?: boolean;
  }): string {
    const prefix = opts.scrubbable !== false
      ? `<span class="ajeito-field-prefix ajeito-scrubber-label" title="${SCRUBBER_HINT}">${opts.icon}</span>`
      : `<span class="ajeito-field-prefix ajeito-field-prefix--static" aria-hidden="true">${opts.icon}</span>`;
    const menuBtn = opts.menuKey
      ? `<button type="button" class="ajeito-field-menu-btn" data-field-menu="${opts.menuKey}" aria-haspopup="menu" aria-expanded="false" aria-label="Valores de ${opts.label.toLowerCase()}" title="Valores predefinidos">${AjeitoIcons.chevronDown(12)}</button>`
      : '';
    return `
      <div class="ajeito-prop">
        <label class="ajeito-prop-caption" for="${opts.inputId}">${opts.label}</label>
        <div class="ajeito-field ajeito-scrubber-field" id="${opts.fieldId}">
          ${prefix}
          <input type="number" class="ajeito-field-input" id="${opts.inputId}" value="${opts.value}" inputmode="decimal" />
          <span class="ajeito-field-suffix">${opts.unit}</span>
          ${menuBtn}
        </div>
      </div>`;
  }

  /** Field-dropdown: o field inteiro abre o menu de opções. */
  private renderSelectField(label: string, valueLabel: string, menuKey: string): string {
    return `
      <div class="ajeito-prop">
        <span class="ajeito-prop-caption">${label}</span>
        <button type="button" class="ajeito-field ajeito-field--select" data-field-menu="${menuKey}" aria-haspopup="menu" aria-expanded="false" aria-label="${label}: ${escapeHtml(valueLabel)}">
          <span class="ajeito-field-value">${escapeHtml(valueLabel)}</span>
          <span class="ajeito-field-chevron" aria-hidden="true">${AjeitoIcons.chevronDown(12)}</span>
        </button>
      </div>`;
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
    const previousPrimary = this.activeElement;
    const previouslyEdited = new Set<HTMLElement>(this.allSelectedElements);
    if (previousPrimary) previouslyEdited.add(previousPrimary);
    this.activeElement = el;
    const previousSelection = this.allSelectedElements;
    this.allSelectedElements = allSelected && allSelected.length > 0 ? [...allSelected] : (el ? [el] : []);
    // Seleção trocada (outro primário, outro conjunto ou desseleção): invalida os controles do painel
    // anterior. Eventos tardios deles ainda gravam no alvo que capturaram (idempotente), mas o menu
    // de presets aberto fecha e um scrub em andamento termina sem aplicar mais nada.
    if (selectionChanged(previousPrimary, previousSelection, el, this.allSelectedElements)) {
      this.renderEpoch += 1;
      this.activeScrub?.cancel();
      this.closeFieldMenu();
    }
    // Quem deixou de ser editado (outro elemento ou desseleção) volta ao nível default: o inline do
    // preview de Hover/Foco não pode ficar preso e o estado ativo não pode ficar dessincronizado.
    for (const prev of previouslyEdited) {
      if (prev === el) continue;
      if (prev === previousPrimary || !this.allSelectedElements.includes(prev)) {
        this.store.releaseStatePreview(prev);
      }
    }
    if (!el && this.allSelectedElements.length === 0) {
      this.hudEl.style.display = 'none';
      this.closeFieldMenu();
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

  /**
   * Snapshot do alvo de edição do painel que está sendo desenhado. É o ÚNICO lugar que lê a seleção
   * viva para fins de escrita e só é chamado no render (bindHUDListeners): todo handler de controle
   * grava no snapshot, nunca no que estiver selecionado quando o evento disparar.
   */
  private captureEditContext(el: HTMLElement, record: ElementModificationRecord): EditTargetSnapshot {
    return captureEditTargets(
      el,
      this.allSelectedElements,
      this.renderEpoch,
      record.behaviorContext?.activeStateTarget || 'default'
    );
  }

  /**
   * Aba de estado em que a edição deve cair: a que o painel exibia ao renderizar o controle (trocar de
   * aba sempre re-renderiza, então equivale à aba atual do painel vigente). Em controle órfão é a
   * única resposta correta: o elemento já voltou ao Padrão ao perder a seleção, e um `change` tardio
   * da aba Hover não pode cair no default (nem no estado do novo elemento).
   */
  private resolveEditStateTarget(ctx: EditTargetSnapshot): InteractiveStateTarget {
    return (ctx.stateTarget as InteractiveStateTarget) || 'default';
  }

  /** Grava `prop` APENAS nos elementos do snapshot (ignora removidos do DOM), na aba de estado do snapshot. */
  private applyEdit(
    ctx: EditTargetSnapshot,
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
    const stateTarget = options?.stateTarget ?? this.resolveEditStateTarget(ctx);
    applyStyleToTargets(
      ctx.targets,
      prop,
      val,
      { ...options, stateTarget },
      (target, p, v, o) => this.store.recordStyleChange(target, p, v, o)
    );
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
        const label = count === 1 ? '1 ícone preservado' : `${count} ícones preservados`;
        badgesHtml += `<span class="ajeito-inline-badge ajeito-inline-badge--preserved" title="Ícones e filhos JSX ficam protegidos durante a edição">${AjeitoIcons.lock(10)}${label}</span>`;
      }
      if (hasInterp) {
        badgesHtml += `<span class="ajeito-inline-badge ajeito-inline-badge--interp" title="Expressão dinâmica detectada — será mantida no código">${AjeitoIcons.code(10)}Expressão JSX</span>`;
      }

      toolbar.setAttribute('role', 'toolbar');
      toolbar.setAttribute('aria-label', 'Formatação do texto');
      toolbar.innerHTML = `
        ${badgesHtml ? `${badgesHtml}<div class="ajeito-inline-divider" aria-hidden="true"></div>` : ''}
        <div class="ajeito-inline-group">
          <button type="button" class="ajeito-inline-btn" data-cmd="bold" aria-label="Negrito (Ctrl+B)" title="Negrito (Ctrl+B)">${AjeitoIcons.bold(14)}</button>
          <button type="button" class="ajeito-inline-btn" data-cmd="italic" aria-label="Itálico (Ctrl+I)" title="Itálico (Ctrl+I)">${AjeitoIcons.italic(14)}</button>
          <button type="button" class="ajeito-inline-btn" data-cmd="underline" aria-label="Sublinhado (Ctrl+U)" title="Sublinhado (Ctrl+U)">${AjeitoIcons.underline(14)}</button>
          <button type="button" class="ajeito-inline-btn" data-cmd="code" aria-label="Código (Ctrl+E)" title="Código (Ctrl+E)">${AjeitoIcons.code(14)}</button>
        </div>
        <div class="ajeito-inline-divider" aria-hidden="true"></div>
        <button type="button" class="ajeito-inline-action ajeito-inline-action--confirm" data-action="confirm" aria-label="Confirmar (Enter)" title="Confirmar (Enter)">${AjeitoIcons.check(14)}</button>
        <button type="button" class="ajeito-inline-action ajeito-inline-action--cancel" data-action="cancel" aria-label="Cancelar (Esc)" title="Cancelar (Esc)">${AjeitoIcons.x(14)}</button>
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
        const setPressed = (cmd: string, on: boolean) => {
          const btn = toolbar?.querySelector(`[data-cmd="${cmd}"]`);
          btn?.classList.toggle('ajeito-inline-btn--active', on);
          btn?.setAttribute('aria-pressed', on ? 'true' : 'false');
        };
        setPressed('bold', Boolean(isBold));
        setPressed('italic', Boolean(isItalic));
        setPressed('underline', Boolean(isUnderline));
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
    // A toolbar fica no rodapé (bottom 12px + 44px): o HUD termina acima dela
    const toolbarReserve = 64;
    if (top + hudHeight > vh - toolbarReserve) {
      top = Math.max(64, vh - toolbarReserve - hudHeight);
    }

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
    // Fundo próprio translúcido (rgb(r g b / 50%), rgba(), hex8, oklch(... / .5); ex.: bg-slate-700/50).
    const ownBgAlpha = SessionStore.parseCssColorToRgba(bgStyle.value)?.[3] ?? 1;
    const ownBgIsTranslucent = Boolean(ownBgRgb) && ownBgAlpha < 1;
    // O campo Fundo mostra o valor DA ABA (cor própria + alfa); a cor composta sobre os ancestrais
    // (valor da aba sobre o fundo real) só alimenta o cálculo de contraste.
    const compositedOwnBg = ownBgIsTranslucent ? SessionStore.compositeSolidBackground(el, bgStyle.value) : null;
    const bgHex = compositedOwnBg
      ? SessionStore.rgbToHex(...compositedOwnBg)
      : ownBgRgb
        ? SessionStore.rgbToHex(...ownBgRgb)
        : SessionStore.resolveBackgroundSampling(el).primaryHex;
    const bgOwnHex = ownBgRgb ? SessionStore.rgbToHex(...ownBgRgb) : bgHex;
    const bgAlphaPct = ownBgIsTranslucent ? String(Math.round(ownBgAlpha * 1000) / 10) : '';
    const bgSwatchCss =
      ownBgRgb && ownBgIsTranslucent
        ? `rgba(${ownBgRgb[0]}, ${ownBgRgb[1]}, ${ownBgRgb[2]}, ${Math.round(ownBgAlpha * 1000) / 1000})`
        : bgOwnHex;
    const fgHex = SessionStore.rgbToHex(
      ...(SessionStore.parseCssColorToRgb(fgStyle.value) || [15, 23, 42])
    );
    const borderHex = SessionStore.rgbToHex(
      ...(SessionStore.parseCssColorToRgb(borderColorStyle.value, true) || [203, 213, 225])
    );

    // Menu de presets aberto antes do re-render: reabre no field equivalente (ou fecha se sumiu)
    const reopenMenuKey = this.openMenu ? this.openMenu.key : null;
    this.fieldMenus.clear();

    // Reconhecimento de Tokens Oficiais da Paleta Tailwind CSS (tailwind.config)
    const bgToken = SessionStore.findTailwindToken(bgOwnHex);
    const fgToken = SessionStore.findTailwindToken(fgHex);
    const borderToken = SessionStore.findTailwindToken(borderHex);

    const palette = SessionStore.getTailwindPalette();
    const currentFamily = this.selectedPaletteFamily || 'blue';
    const shadesObj = palette[currentFamily] || palette['blue'] || {};
    const activePaletteHex = (
      this.activePaletteTarget === 'bg' ? bgOwnHex : this.activePaletteTarget === 'fg' ? fgHex : borderHex
    ).toLowerCase();

    const paletteFamiliesHtml = Object.keys(palette)
      .map((family) => {
        const familyDotColor = palette[family]['500'] || '#3b82f6';
        const isActive = family === currentFamily;
        return `<button type="button" class="ajeito-palette-family-btn ${isActive ? 'ajeito-palette-family-btn--active' : ''}" data-palette-family="${family}" aria-pressed="${isActive ? 'true' : 'false'}" aria-label="${family}" title="${family}"><span class="ajeito-family-dot" style="--swatch:${familyDotColor};"></span></button>`;
      })
      .join('');

    const renderPaletteShade = (tokenName: string, hex: string) => {
      const isCurrentVal = activePaletteHex === hex.toLowerCase();
      const activeClass = isCurrentVal ? 'ajeito-palette-swatch-btn--active' : '';
      return `<button type="button" class="ajeito-palette-swatch-btn ${activeClass}" data-palette-hex="${hex}" data-palette-token="${tokenName}" style="--swatch:${hex};" aria-label="${tokenName}" title="${tokenName} · ${hex.toUpperCase()}"></button>`;
    };
    const paletteShadesHtml =
      Object.entries(shadesObj)
        .map(([shade, hex]) => renderPaletteShade(`${currentFamily}-${shade}`, String(hex)))
        .join('') +
      renderPaletteShade('white', '#ffffff') +
      renderPaletteShade('black', '#000000');

    const contrast = SessionStore.computeElementContrast(el, fgHex, bgIsInherited ? undefined : bgHex);
    const wcagPass = contrast.wcagLevel !== 'FAIL';
    const wcagClass = wcagPass ? 'ajeito-wcag-badge--pass' : 'ajeito-wcag-badge--fail';
    const canAutoFix = Boolean(contrast.canAutoFix && contrast.autoFixHex);
    const contrastTypeIcon =
      contrast.backgroundType === 'gradient'
        ? AjeitoIcons.palette(10)
        : contrast.backgroundType === 'image'
          ? AjeitoIcons.image(10)
          : '';
    const contrastTooltip =
      contrast.backgroundType && contrast.backgroundType !== 'solid'
        ? `Contraste WCAG 2.1 em ${contrast.backgroundType === 'gradient' ? 'gradiente' : 'imagem'}: mín. ${contrast.minContrastRatio}:1 (${contrast.worstBackgroundHex}), máx. ${contrast.maxContrastRatio}:1 em ${contrast.sampledBackgrounds?.length || 0} pontos`
        : `Contraste WCAG 2.1: ${contrast.contrastRatio}:1 entre texto (${contrast.foregroundHex}) e fundo (${contrast.backgroundHex})${contrast.wcagLevel === 'AA-Large' ? ' · AA só para texto grande' : ''}`;

    const currentPadding = Math.round(parseFloat(paddingStyle.value || '0'));
    const currentRadius = Math.round(parseFloat(radiusStyle.value || '0'));
    const currentGap = Math.round(parseFloat(gapStyle.value || '0')) || 0;
    const currentFontSize = Math.round(parseFloat(sizeStyle.value || '16'));
    const rawFontWeight = weightStyle.value ? weightStyle.value.toString().toLowerCase() : '400';
    const currentFontWeight = rawFontWeight === 'normal' ? '400' : rawFontWeight === 'bold' ? '700' : rawFontWeight;
    const currentBorderWidth = Math.round(parseFloat(borderWidthStyle.value || '0'));
    const currentOpacity = opacityStyle.value || '1';
    const currentOpacityPct = Math.round((parseFloat(String(currentOpacity)) || 0) * 100);
    const currentCursor = cursorStyle.value || 'default';
    const currentTransProp = normalizeTransitionProp(transPropStyle.value || 'none');
    const currentTransDurMs = durationToMs(transDurStyle.value || '200ms');
    const currentTransEase = String(transEaseStyle.value || 'ease-in-out').split(',')[0].trim();

    // Layout: direção/centralização reais lidas do estilo computado
    const computedLayout =
      typeof window !== 'undefined' && typeof window.getComputedStyle === 'function' ? window.getComputedStyle(el) : null;
    const isFlexLayout = Boolean(computedLayout && /flex/.test(computedLayout.display || ''));
    const flexDir = isFlexLayout ? String(computedLayout?.flexDirection || 'row') : '';
    const isRowDir = isFlexLayout && flexDir.startsWith('row');
    const isColumnDir = isFlexLayout && flexDir.startsWith('column');
    const isCentered =
      isFlexLayout && computedLayout?.alignItems === 'center' && computedLayout?.justifyContent === 'center';

    // Breakpoint ativo (escala Tailwind) para a cascata responsiva
    const winW = window.innerWidth;
    const bpName =
      winW >= 1536 ? '2xl' : winW >= 1280 ? 'xl' : winW >= 1024 ? 'lg' : winW >= 768 ? 'md' : winW >= 640 ? 'sm' : 'xs';

    // Status de herança vs sobrescrita no header das seções (só fora do estado Padrão)
    const renderInheritanceBadge = (isOverridden: boolean, revertKey: string) => {
      if (activeTarget === 'default') {
        return '';
      }
      if (isOverridden) {
        return `<span class="ajeito-badge ajeito-badge--accent" title="Alterado em :${activeTarget}">Alterado</span><button type="button" class="ajeito-icon-btn ajeito-revert-btn" data-revert="${revertKey}" aria-label="Voltar ao valor base" title="Voltar ao valor base">${AjeitoIcons.rotateCcw(12)}</button>`;
      }
      return '<span class="ajeito-section-inherited" title="Herdado do estado Padrão">Herdado</span>';
    };

    const colorsStatusHtml =
      renderInheritanceBadge(!bgStyle.isInherited || !fgStyle.isInherited, 'colors') +
      // Seção recolhida: o problema de contraste continua visível no header (some quando aberta)
      `<button type="button" class="ajeito-icon-btn ajeito-autofix-hint" id="ajeito-action-autofix-contrast" aria-label="Corrigir contraste" title="Corrigir contraste para 4.5:1 (${contrast.autoFixHex || ''})"${canAutoFix ? '' : ' hidden'}>${AjeitoIcons.alertTriangle(12)}</button>`;
    const typoStatusHtml = renderInheritanceBadge(!weightStyle.isInherited || !sizeStyle.isInherited, 'typography');
    const borderStatusHtml = renderInheritanceBadge(!borderWidthStyle.isInherited || !borderColorStyle.isInherited || !radiusStyle.isInherited, 'borders');
    const spacingStatusHtml = renderInheritanceBadge(!paddingStyle.isInherited || !gapStyle.isInherited, 'spacing');
    const opacityStatusHtml = renderInheritanceBadge(!opacityStyle.isInherited || !cursorStyle.isInherited, 'opacity');
    const transitionStatusHtml = renderInheritanceBadge(!transPropStyle.isInherited || !transDurStyle.isInherited || !transEaseStyle.isInherited, 'transitions');

    // Trilha hierárquica (Breadcrumbs DOM)
    const crumbSeparator = `<span class="ajeito-crumb-sep" aria-hidden="true">${AjeitoIcons.chevronRight(10)}</span>`;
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
        return `<button type="button" class="${cls}" data-ancestor-idx="${hierarchy.indexOf(ancestor)}" title="Selecionar &lt;${tag}&gt;"${isCurrent ? ' aria-current="true"' : ''}>${escapeHtml(name)}</button>`;
      })
      .join(crumbSeparator);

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
            const roleDot = `<span class="ajeito-role-dot ajeito-role-dot--${item.atomicRole}" aria-hidden="true"></span>`;
            const fileInfo = item.fileName
              ? ` · ${item.fileName.split('/').pop()}${item.lineNumber ? `:${item.lineNumber}` : ''}`
              : '';
            return `<button type="button" class="${cls}" data-react-comp-idx="${reactHierarchy.indexOf(item)}" title="Selecionar &lt;${escapeHtml(item.componentName)}&gt;${escapeHtml(fileInfo)}"${isCurrent ? ' aria-current="true"' : ''}>${roleDot}&lt;${escapeHtml(item.componentName)}&gt;</button>`;
          })
          .join(crumbSeparator)
      : '';

    // Verifica se elemento possui estado de foco
    const hasFocusState =
      record.behaviorContext.detectedStates.includes('focus') ||
      record.behaviorContext.detectedStates.includes('focus-visible') ||
      (record.cascadeDiffs && record.cascadeDiffs.focus && Object.keys(record.cascadeDiffs.focus).length > 0);

    // Estados que o elemento já possui (ponto no segmento correspondente)
    const detectedStates = record.behaviorContext.detectedStates || [];
    const behavioralClasses = record.behaviorContext.behavioralClasses || [];
    const hasStateDiffs = (st: string) => {
      const branch = record.cascadeDiffs ? (record.cascadeDiffs as Record<string, any>)[st] : null;
      return Boolean(branch && Object.keys(branch).length > 0);
    };
    const stateExists: Record<string, boolean> = {
      hover:
        detectedStates.includes('hover') ||
        behavioralClasses.some((c) => c.startsWith('hover:') || c.startsWith('group-hover:')) ||
        hasStateDiffs('hover'),
      focus: Boolean(hasFocusState),
      disabled:
        detectedStates.includes('disabled') ||
        behavioralClasses.some((c) => c.startsWith('disabled:')) ||
        hasStateDiffs('disabled'),
      open:
        detectedStates.some((s) => s === 'data-state=open' || s === 'data-open' || s === 'aria-expanded=true' || s === 'active') ||
        behavioralClasses.some((c) => c.startsWith('active:') || c.startsWith('open:') || c.startsWith('data-[state=open]:')) ||
        hasStateDiffs('open'),
    };
    const stateDot = (st: string) => (stateExists[st] ? '<span class="ajeito-state-dot" aria-hidden="true"></span>' : '');
    const stateTitle = (base: string, st: string) => (stateExists[st] ? `${base} · já definido` : base);
    const statePressed = (st: string) => (activeTarget === st ? 'true' : 'false');

    const impactNotes = record.behaviorContext.cssImpactNotes || [];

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

    const propsCount = primaryFrame.props ? Object.keys(primaryFrame.props).length : 0;
    const frameLine = 'lineNumber' in primaryFrame && primaryFrame.lineNumber ? `:${primaryFrame.lineNumber}` : '';
    const fileTooltip = primaryFrame.fileName ? `${primaryFrame.fileName}${frameLine}` : `<${record.tagName}>`;
    const roleKey = String(primaryFrame.atomicRole || 'atom');
    const roleLabel = ROLE_LABELS[roleKey] || roleKey;

    // ---------------------------------------------------------------------
    // Menus de presets dos fields (mesmos data-attrs dos antigos chips)
    // ---------------------------------------------------------------------
    this.fieldMenus.set(
      'gap',
      [0, 4, 8, 12, 16, 24, 32]
        .map((v) => renderMenuItem(`data-prop="gap" data-val="${v}px"`, `${v}`, currentGap === v, 'px'))
        .join('')
    );
    this.fieldMenus.set(
      'padding',
      [0, 4, 8, 12, 16, 24, 32]
        .map((v) => renderMenuItem(`data-prop="padding" data-val="${v}px"`, `${v}`, currentPadding === v, 'px'))
        .join('')
    );
    this.fieldMenus.set(
      'fontWeight',
      [
        { val: '400', label: 'Regular' },
        { val: '500', label: 'Médio' },
        { val: '600', label: 'Semibold' },
        { val: '700', label: 'Negrito' },
      ]
        .map((w) => renderMenuItem(`data-prop="fontWeight" data-val="${w.val}"`, w.label, currentFontWeight === w.val, w.val))
        .join('')
    );
    this.fieldMenus.set(
      'fontSize',
      [12, 14, 16, 18, 20, 24]
        .map((s) => renderMenuItem(`data-prop="fontSize" data-val="${s}px"`, `${s}`, currentFontSize === s, 'px'))
        .join('')
    );
    this.fieldMenus.set(
      'borderWidth',
      [0, 1, 2, 4]
        .map((bw) => renderMenuItem(`data-prop="borderWidth" data-val="${bw}px"`, `${bw}`, currentBorderWidth === bw, 'px'))
        .join('')
    );
    this.fieldMenus.set(
      'borderRadius',
      [0, 4, 8, 12, 16, 9999]
        .map((v) =>
          renderMenuItem(
            `data-prop="borderRadius" data-val="${v}px"`,
            v === 9999 ? 'Total' : `${v}`,
            v === 9999 ? currentRadius >= 9999 : currentRadius === v,
            v === 9999 ? '9999' : 'px'
          )
        )
        .join('')
    );
    this.fieldMenus.set(
      'opacity',
      [
        { val: '1', label: '100' },
        { val: '0.75', label: '75' },
        { val: '0.6', label: '60' },
        { val: '0.5', label: '50' },
        { val: '0.25', label: '25' },
      ]
        .map((op) => renderMenuItem(`data-prop="opacity" data-val="${op.val}"`, op.label, String(currentOpacity) === op.val, '%'))
        .join('')
    );
    this.fieldMenus.set(
      'cursor',
      [
        { val: 'default', label: 'Padrão' },
        { val: 'pointer', label: 'Mão' },
        { val: 'not-allowed', label: 'Bloqueado' },
      ]
        .map((c) => renderMenuItem(`data-prop="cursor" data-val="${c.val}"`, c.label, currentCursor === c.val, c.val))
        .join('')
    );
    this.fieldMenus.set(
      'transitionProperty',
      [
        { val: 'none', label: 'Nenhuma' },
        { val: 'colors', label: 'Cores' },
        { val: 'all', label: 'Tudo' },
        { val: 'opacity', label: 'Opacidade' },
        { val: 'transform', label: 'Transformação' },
      ]
        .map((p) => renderMenuItem(`data-transition-prop="${p.val}"`, p.label, currentTransProp === p.val))
        .join('')
    );
    this.fieldMenus.set(
      'transitionDuration',
      [
        { val: '150ms', ms: 150 },
        { val: '200ms', ms: 200 },
        { val: '300ms', ms: 300 },
        { val: '500ms', ms: 500 },
      ]
        .map((d) => renderMenuItem(`data-transition-duration="${d.val}"`, `${d.ms}`, currentTransDurMs === d.ms, 'ms'))
        .join('')
    );
    this.fieldMenus.set(
      'transitionEase',
      [
        { val: 'linear', label: 'Linear' },
        { val: 'ease-in', label: 'Entrada' },
        { val: 'ease-out', label: 'Saída' },
        { val: 'ease-in-out', label: 'Entrada e saída' },
      ]
        .map((e) => renderMenuItem(`data-transition-ease="${e.val}"`, e.label, currentTransEase === e.val))
        .join('')
    );

    const fontWeightLabel = FONT_WEIGHT_LABELS[currentFontWeight] || currentFontWeight;
    const cursorLabel = CURSOR_LABELS[currentCursor] || currentCursor;
    const transPropLabel = TRANSITION_PROP_LABELS[currentTransProp] || currentTransProp;
    const transDurLabel = currentTransDurMs === null ? '—' : `${currentTransDurMs} ms`;
    const transEaseLabel = TRANSITION_EASE_LABELS[currentTransEase] || currentTransEase;

    const scopeIcon =
      record.targetScope === 'design-system-and-docs'
        ? AjeitoIcons.bookOpen(10)
        : record.targetScope === 'component-definition'
          ? AjeitoIcons.component(10)
          : AjeitoIcons.mapPin(10);

    this.hudEl.innerHTML = `
      <div class="ajeito-hud-sticky-header">
        <!-- Linha de título (arrastável) -->
        <div class="ajeito-hud-header" id="ajeito-hud-drag">
          <div class="ajeito-hud-title">
            <span class="ajeito-badge ajeito-hud-role ajeito-hud-role--${roleKey}" title="Papel no Design Atômico">${escapeHtml(roleLabel)}</span>
            ${primaryFrame.isServerComponent ? `<span class="ajeito-badge ajeito-badge--accent ajeito-rsc-pill--server" title="${escapeHtml(primaryFrame.rscReason || 'React Server Component')}">RSC</span>` : ''}
            <span class="ajeito-hud-name" title="${escapeHtml(primaryFrame.componentName)}">${escapeHtml(primaryFrame.componentName)}</span>
            <span class="ajeito-hud-file" title="${escapeHtml(fileTooltip)}">${escapeHtml(primaryFrame.fileName ? primaryFrame.fileName.split('/').pop() || '' : `<${record.tagName}>`)}</span>
          </div>
          <button type="button" class="ajeito-icon-btn" id="ajeito-hud-close" aria-label="Fechar (Esc)" title="Fechar (Esc)">${AjeitoIcons.x(14)}</button>
        </div>

        ${
          this.allSelectedElements.length > 1
            ? `<div class="ajeito-hud-multi-banner">${AjeitoIcons.layers(12)}<span>${this.allSelectedElements.length} itens selecionados</span></div>`
            : ''
        }

        <!-- Abas: Design | Código -->
        <div class="ajeito-hud-tabs" role="tablist" aria-label="Painel">
          <button type="button" role="tab" class="ajeito-hud-tab ${this.currentTab === 'design' ? 'ajeito-hud-tab--active' : ''}" aria-selected="${this.currentTab === 'design' ? 'true' : 'false'}" data-hud-tab="design">Design</button>
          <button type="button" role="tab" class="ajeito-hud-tab ${this.currentTab === 'dev' ? 'ajeito-hud-tab--active' : ''}" aria-selected="${this.currentTab === 'dev' ? 'true' : 'false'}" data-hud-tab="dev">Código</button>
        </div>

        <!-- Trilha única (React quando existir; senão DOM) + saltos pai/filho -->
        <div class="ajeito-breadcrumbs-section">
          ${
            hasReactHierarchy
              ? `<nav class="ajeito-breadcrumbs-trail ajeito-breadcrumbs-trail--react" aria-label="Componentes React" title="Componentes React">${reactBreadcrumbsHtml}</nav>`
              : `<nav class="ajeito-breadcrumbs-trail" aria-label="Hierarquia DOM" title="Hierarquia DOM">${breadcrumbsHtml}</nav>`
          }
          <div class="ajeito-breadcrumbs-actions">
            <button type="button" class="ajeito-icon-btn" id="ajeito-jump-parent" aria-label="Selecionar pai (Shift+Enter)" title="Selecionar pai (Shift+Enter)">${AjeitoIcons.arrowUp(14)}</button>
            <button type="button" class="ajeito-icon-btn" id="ajeito-jump-child" aria-label="Selecionar filho (Enter)" title="Selecionar filho (Enter)">${AjeitoIcons.arrowDown(14)}</button>
          </div>
        </div>
      </div>

      <div class="ajeito-hud-body">
      ${
        this.currentTab === 'dev'
          ? `
      <!-- ================= ABA CÓDIGO ================= -->
      <div class="ajeito-devmode-container">
        <div class="ajeito-devmode-tabs" role="group" aria-label="Formato">
          <button type="button" class="ajeito-devmode-tab-btn ${this.devModeFormat === 'tailwind' ? 'ajeito-devmode-tab-btn--active' : ''}" aria-pressed="${this.devModeFormat === 'tailwind' ? 'true' : 'false'}" data-dev-format="tailwind">Tailwind</button>
          <button type="button" class="ajeito-devmode-tab-btn ${this.devModeFormat === 'css-modules' ? 'ajeito-devmode-tab-btn--active' : ''}" aria-pressed="${this.devModeFormat === 'css-modules' ? 'true' : 'false'}" data-dev-format="css-modules">CSS Modules</button>
        </div>

        <!-- Diff do JSX ao vivo -->
        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Diff do JSX <span class="ajeito-live-badge" title="Atualiza a cada alteração"><span class="ajeito-live-dot" aria-hidden="true"></span>ao vivo</span></span>
            <button type="button" class="ajeito-icon-btn ajeito-copy-btn" id="ajeito-copy-jsx" aria-label="Copiar JSX" title="Copiar JSX">${AjeitoIcons.copy(12)}</button>
          </div>
          <div class="ajeito-code-snippet ajeito-diff-container" id="ajeito-jsx-diff-preview">
            ${jsxDiffResult.formattedHtml}
          </div>
        </div>

        ${
          this.devModeFormat === 'tailwind'
            ? `
        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Classes Tailwind</span>
            <button type="button" class="ajeito-icon-btn ajeito-copy-btn" id="ajeito-copy-tw" aria-label="Copiar classes" title="Copiar classes">${AjeitoIcons.copy(12)}</button>
          </div>
          <div class="ajeito-code-snippet${compiledTailwindClasses.length > 0 ? '' : ' ajeito-code-snippet--empty'}" id="ajeito-tw-classes-preview">${compiledTailwindClasses.length > 0 ? escapeHtml(compiledTailwindClasses.join(' ')) : '/* Nenhuma classe alterada */'}</div>
        </div>
        `
            : `
        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Regra CSS Module <code class="ajeito-code-block-sub" title="${escapeHtml(cssModFileName)}">${escapeHtml(cssModFileName)}</code></span>
            <button type="button" class="ajeito-icon-btn ajeito-copy-btn" id="ajeito-copy-cssmodule" aria-label="Copiar CSS" title="Copiar CSS">${AjeitoIcons.copy(12)}</button>
          </div>
          <div class="ajeito-code-snippet ajeito-diff-container" id="ajeito-cssmodule-preview">
            ${cssModHtml}
          </div>
        </div>
        <!-- Compatibilidade com seletores Tailwind existentes -->
        <div id="ajeito-tw-classes-preview" hidden>${escapeHtml(compiledTailwindClasses.join(' '))}</div>
        <button type="button" id="ajeito-copy-tw" hidden tabindex="-1" aria-hidden="true"></button>
        `
        }

        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Arquivo</span>
          </div>
          <div class="ajeito-code-snippet">
            ${
              this.devModeFormat === 'css-modules'
                ? `${escapeHtml(primaryFrame.fileName || 'Component.tsx')} <span class="ajeito-code-arrow" aria-hidden="true">${AjeitoIcons.arrowRight(10)}</span> ${escapeHtml(cssModFileName)}`
                : escapeHtml(primaryFrame.fileName ? `${primaryFrame.fileName}${frameLine}` : 'Layout / HTML estático')
            }
          </div>
        </div>

        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Seletor</span>
          </div>
          <div class="ajeito-code-snippet ajeito-code-snippet--muted">${escapeHtml(record.selectorPath || '')}</div>
        </div>

        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Ambiente & Renderização</span>
          </div>
          <div class="ajeito-code-snippet ajeito-code-env">
            <span class="ajeito-code-env-kind">${primaryFrame.isServerComponent ? `${AjeitoIcons.zap(12)} Server Component (RSC)` : `${AjeitoIcons.mousePointer(12)} Client Component`}</span>
            ${primaryFrame.rscReason ? `<span class="ajeito-code-env-reason">Origem: ${escapeHtml(primaryFrame.rscReason)}</span>` : ''}
          </div>
        </div>

        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Props do Componente <span class="ajeito-code-block-count">${propsCount}</span></span>
            ${propsCount > 0 ? `<button type="button" class="ajeito-icon-btn ajeito-copy-btn" id="ajeito-copy-props" aria-label="Copiar props" title="Copiar props (JSON)">${AjeitoIcons.copy(12)}</button>` : ''}
          </div>
          <div class="ajeito-code-snippet ajeito-code-snippet--scroll${propsCount > 0 ? '' : ' ajeito-code-snippet--empty'}" id="ajeito-props-snippet">${propsCount > 0 ? escapeHtml(JSON.stringify(primaryFrame.props, null, 2)) : '/* Nenhuma prop capturada */'}</div>
        </div>

        ${
          record.layoutAction
            ? `
        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Reordenação <span class="ajeito-code-block-count">${record.layoutAction.isMapList ? '.map()' : 'posição no pai'}</span></span>
          </div>
          <div class="ajeito-code-snippet">${
            record.layoutAction.isMapList
              ? escapeHtml(`// Item #${record.layoutAction.previousIndex + 1} → #${record.layoutAction.newIndex + 1} no array do .map()${record.layoutAction.itemKey ? ` (key: "${record.layoutAction.itemKey}")` : ''}`)
              : escapeHtml(`// Nó JSX: posição #${record.layoutAction.previousIndex + 1} → #${record.layoutAction.newIndex + 1}`)
          }</div>
        </div>
        `
            : ''
        }
      </div>
      `
          : `
      <!-- ================= ABA DESIGN ================= -->

      <!-- A. Contexto: onde aplicar, lista e estado da cascata -->
      <div class="ajeito-section ajeito-section--behaviors ajeito-hud-context">
        <div class="ajeito-context-group">
          <span class="ajeito-context-label">Aplicar em</span>
          <div class="ajeito-segmented ajeito-hud-scope" role="group" aria-label="Aplicar em">
            <button type="button" class="ajeito-seg-btn ${record.targetScope === 'instance-only' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${record.targetScope === 'instance-only' ? 'true' : 'false'}" data-scope="instance-only" title="Só nesta página">Esta tela</button>
            <button type="button" class="ajeito-seg-btn ${record.targetScope === 'component-definition' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${record.targetScope === 'component-definition' ? 'true' : 'false'}" data-scope="component-definition" title="Altera o componente em todo o app">Componente</button>
            <button type="button" class="ajeito-seg-btn ${record.targetScope === 'design-system-and-docs' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${record.targetScope === 'design-system-and-docs' ? 'true' : 'false'}" data-scope="design-system-and-docs" title="Atualiza componente, tokens e DESIGN.md">Design system</button>
          </div>
        </div>

        ${
          record.listContext.isLikelyListItem
            ? `
        <div class="ajeito-context-group">
          <span class="ajeito-context-label">Lista</span>
          <div class="ajeito-segmented ajeito-segmented--2" role="group" aria-label="Lista">
            <button type="button" class="ajeito-seg-btn ${record.listContext.listScope === 'all-items' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${record.listContext.listScope === 'all-items' ? 'true' : 'false'}" data-list-scope="all-items" title="Aplica nos ${record.listContext.siblingCount} itens da lista">Todos (${record.listContext.siblingCount})</button>
            <button type="button" class="ajeito-seg-btn ${record.listContext.listScope === 'single-item' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${record.listContext.listScope === 'single-item' ? 'true' : 'false'}" data-list-scope="single-item" title="Só o item #${record.listContext.itemIndex + 1}">Só este</button>
          </div>
        </div>
        `
            : ''
        }

        <div class="ajeito-context-group" title="Cascata: ${activeTarget === 'default' ? 'Padrão' : `Padrão → :${activeTarget}`}">
          <div class="ajeito-context-label-row">
            <span class="ajeito-context-label">Estado</span>
            <span class="ajeito-badge ajeito-badge--mono ajeito-bp-chip" title="Breakpoint ativo">${bpName} · ${winW}</span>
          </div>
          <div class="ajeito-segmented ajeito-segmented--states ajeito-behavior-chips" role="group" aria-label="Estado">
            <button type="button" class="ajeito-seg-btn ${activeTarget === 'default' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${statePressed('default')}" data-state-target="default" title="Estilo base">Padrão</button>
            <button type="button" class="ajeito-seg-btn ${activeTarget === 'hover' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${statePressed('hover')}" data-state-target="hover" title="${stateTitle('Variante hover:', 'hover')}">Hover${stateDot('hover')}</button>
            <button type="button" class="ajeito-seg-btn ${activeTarget === 'focus' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${statePressed('focus')}" data-state-target="focus" title="${stateTitle('Variante focus: / focus-visible:', 'focus')}">Foco${stateDot('focus')}</button>
            <button type="button" class="ajeito-seg-btn ${activeTarget === 'disabled' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${statePressed('disabled')}" data-state-target="disabled" title="${stateTitle('Variante disabled:', 'disabled')}">Desativado${stateDot('disabled')}</button>
            <button type="button" class="ajeito-seg-btn ${activeTarget === 'open' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${statePressed('open')}" data-state-target="open" title="${stateTitle('Aberto / ativo (data-[state=open], active:)', 'open')}">Aberto${stateDot('open')}</button>
          </div>
        </div>

        ${
          activeTarget === 'focus' && !hasFocusState
            ? `
        <div class="ajeito-empty-row">
          <span>Sem estilo de foco.</span>
          <button type="button" class="ajeito-btn ajeito-btn--ghost" id="ajeito-action-add-focus" title="Adicionar Estado de Foco (anel acessível)">${AjeitoIcons.plus(12)}Adicionar anel</button>
        </div>
        `
            : ''
        }

        ${
          impactNotes.length > 0
            ? `
        <div class="ajeito-behavior-warning" title="${escapeHtml(impactNotes.join('\n'))}">
          <span class="ajeito-behavior-warning-icon" aria-hidden="true">${AjeitoIcons.alertTriangle(12)}</span>
          <span class="ajeito-behavior-warning-text">${escapeHtml(summarizeImpactNote(impactNotes[0]))}</span>
          ${impactNotes.length > 1 ? `<span class="ajeito-behavior-warning-more">+${impactNotes.length - 1}</span>` : ''}
        </div>
        `
            : ''
        }
      </div>

      <!-- B. Propriedades subordinadas à cascata (accordions) -->
      <div class="ajeito-accordion-group">
        <!-- 1. Layout -->
        ${this.renderAccordionSection(
          'spacing',
          'Layout',
          spacingStatusHtml,
          `
          <div class="ajeito-prop">
            <span class="ajeito-prop-caption">Direção</span>
            <div class="ajeito-prop-row">
              <div class="ajeito-segmented ajeito-segmented--icons" role="group" aria-label="Direção">
                <button type="button" class="ajeito-seg-btn ${isRowDir ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${isRowDir ? 'true' : 'false'}" data-flex-dir="row" aria-label="Horizontal" title="Horizontal">${AjeitoIcons.arrowRight(14)}</button>
                <button type="button" class="ajeito-seg-btn ${isColumnDir ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${isColumnDir ? 'true' : 'false'}" data-flex-dir="column" aria-label="Vertical" title="Vertical">${AjeitoIcons.arrowDown(14)}</button>
              </div>
              <button type="button" class="ajeito-icon-btn" data-flex-center="true" aria-pressed="${isCentered ? 'true' : 'false'}" aria-label="Centralizar" title="Centralizar">${AjeitoIcons.alignCenter(14)}</button>
            </div>
          </div>
          <div class="ajeito-prop-grid">
            ${this.renderNumberField({ fieldId: 'ajeito-scrubber-gap', inputId: 'ajeito-input-gap', label: 'Gap', icon: AjeitoIcons.gap(12), value: currentGap, unit: 'px', menuKey: 'gap' })}
            ${this.renderNumberField({ fieldId: 'ajeito-scrubber-padding', inputId: 'ajeito-input-padding', label: 'Padding', icon: AjeitoIcons.padding(12), value: currentPadding, unit: 'px', menuKey: 'padding' })}
          </div>
          `
        )}

        <!-- 2. Cor -->
        ${this.renderAccordionSection(
          'colors',
          'Cor',
          colorsStatusHtml,
          `
          <div class="ajeito-color-row">
            <span class="ajeito-prop-label">Fundo</span>
            <div class="ajeito-color-chip${bgIsInherited ? ' ajeito-color-chip--inherited' : ''}${bgToken ? ' ajeito-color-chip--token' : ''}" id="ajeito-chip-bg" data-bg-inherited="${bgIsInherited ? 'true' : 'false'}" role="button" tabindex="0" aria-label="Cor de fundo ${bgOwnHex.toUpperCase()}${bgAlphaPct ? ` com ${bgAlphaPct}% de opacidade` : ''}${bgIsInherited ? ' (herdada)' : ''}" title="${bgIsInherited ? `Herdado do container · ${bgToken ? `${bgToken.token} ` : ''}${bgOwnHex.toUpperCase()}` : `Fundo · ${bgToken ? `${bgToken.token}${bgAlphaPct ? `/${bgAlphaPct}` : ''} ` : ''}${bgOwnHex.toUpperCase()}${bgAlphaPct ? ` · ${bgAlphaPct}%` : ''}`}">
              <span class="ajeito-swatch-preview" style="--swatch:${bgSwatchCss};"></span>
              <span class="ajeito-swatch-hex">${bgOwnHex.toUpperCase()}</span>
              ${bgToken ? `<span class="ajeito-token-pill">${bgToken.token}${bgAlphaPct ? `/${bgAlphaPct}` : ''}</span>` : bgAlphaPct ? `<span class="ajeito-token-pill">${bgAlphaPct}%</span>` : ''}
              <input type="color" class="ajeito-color-input" id="ajeito-color-bg" value="${bgOwnHex}" list="ajeito-tailwind-palette" tabindex="-1" aria-hidden="true" />
            </div>
            ${
              'EyeDropper' in window
                ? `<button type="button" class="ajeito-icon-btn" id="ajeito-eyedropper" aria-label="Conta-gotas" title="Capturar cor da tela">${AjeitoIcons.pipette(14)}</button>`
                : ''
            }
            <button type="button" class="ajeito-icon-btn" id="ajeito-btn-toggle-palette" aria-pressed="${this.isPaletteOpen ? 'true' : 'false'}" aria-controls="ajeito-palette-panel" aria-label="Paleta Tailwind" title="Paleta Tailwind">${AjeitoIcons.palette(14)}</button>
          </div>
          <div class="ajeito-color-row">
            <span class="ajeito-prop-label">Texto</span>
            <div class="ajeito-color-chip${fgToken ? ' ajeito-color-chip--token' : ''}" id="ajeito-chip-fg" role="button" tabindex="0" aria-label="Cor do texto ${fgHex.toUpperCase()}" title="Texto · ${fgToken ? `${fgToken.token} ` : ''}${fgHex.toUpperCase()}">
              <span class="ajeito-swatch-preview" style="--swatch:${fgHex};"></span>
              <span class="ajeito-swatch-hex">${fgHex.toUpperCase()}</span>
              ${fgToken ? `<span class="ajeito-token-pill">${fgToken.token}</span>` : ''}
              <input type="color" class="ajeito-color-input" id="ajeito-color-fg" value="${fgHex}" list="ajeito-tailwind-palette" tabindex="-1" aria-hidden="true" />
            </div>
            <span class="ajeito-wcag-badge ${wcagClass}" title="${escapeHtml(contrastTooltip)}">${contrastTypeIcon}${formatContrastBadgeText(contrast)}</span>
            <button type="button" class="ajeito-btn ajeito-btn--ghost ajeito-autofix-btn" id="ajeito-btn-autofix-color" title="Corrigir contraste para 4.5:1 (${contrast.autoFixHex || ''})"${canAutoFix ? '' : ' hidden'}>${AjeitoIcons.wand2(12)}Corrigir</button>
          </div>

          <!-- Painel da paleta oficial Tailwind -->
          <div class="ajeito-tailwind-palette-panel" id="ajeito-palette-panel"${this.isPaletteOpen ? '' : ' hidden'}>
            <div class="ajeito-palette-header">
              <div class="ajeito-palette-targets" role="group" aria-label="Aplicar cor em">
                <button type="button" class="ajeito-palette-target-btn ${this.activePaletteTarget === 'bg' ? 'ajeito-palette-target-btn--active' : ''}" aria-pressed="${this.activePaletteTarget === 'bg' ? 'true' : 'false'}" data-palette-target="bg">Fundo</button>
                <button type="button" class="ajeito-palette-target-btn ${this.activePaletteTarget === 'fg' ? 'ajeito-palette-target-btn--active' : ''}" aria-pressed="${this.activePaletteTarget === 'fg' ? 'true' : 'false'}" data-palette-target="fg">Texto</button>
                <button type="button" class="ajeito-palette-target-btn ${this.activePaletteTarget === 'border' ? 'ajeito-palette-target-btn--active' : ''}" aria-pressed="${this.activePaletteTarget === 'border' ? 'true' : 'false'}" data-palette-target="border">Borda</button>
              </div>
              <span class="ajeito-palette-scope-badge ${record.targetScope === 'design-system-and-docs' ? 'ajeito-palette-scope-badge--ds' : record.targetScope === 'instance-only' ? 'ajeito-palette-scope-badge--inst' : ''}" title="Escopo da cor: ${SCOPE_LABELS[record.targetScope] || record.targetScope}">${scopeIcon}${SCOPE_LABELS[record.targetScope] || record.targetScope}</span>
            </div>
            <div class="ajeito-palette-families-bar" role="group" aria-label="Família de cor">
              ${paletteFamiliesHtml}
            </div>
            <div class="ajeito-palette-shades-grid" role="group" aria-label="Tons de ${currentFamily}">
              ${paletteShadesHtml}
            </div>
          </div>
          `
        )}

        <!-- 3. Texto -->
        ${this.renderAccordionSection(
          'typography',
          'Texto',
          typoStatusHtml,
          `
          <div class="ajeito-prop-grid">
            ${this.renderSelectField('Peso', fontWeightLabel, 'fontWeight')}
            ${this.renderNumberField({ fieldId: 'ajeito-scrubber-font-size', inputId: 'ajeito-input-font-size', label: 'Tamanho', icon: AjeitoIcons.aLargeSmall(12), value: currentFontSize, unit: 'px', menuKey: 'fontSize' })}
          </div>
          `
        )}

        <!-- 4. Borda -->
        ${this.renderAccordionSection(
          'borders',
          'Borda',
          borderStatusHtml,
          `
          <div class="ajeito-prop-grid">
            ${this.renderNumberField({ fieldId: 'ajeito-scrubber-border-width', inputId: 'ajeito-input-border-width', label: 'Espessura', icon: AjeitoIcons.square(12), value: currentBorderWidth, unit: 'px', menuKey: 'borderWidth' })}
            <div class="ajeito-prop">
              <span class="ajeito-prop-caption">Cor</span>
              <div class="ajeito-color-chip" id="ajeito-chip-border" role="button" tabindex="0" aria-label="Cor da borda ${borderHex.toUpperCase()}" title="Borda ${borderToken ? `· ${borderToken.token}` : borderHex.toUpperCase()}">
                <span class="ajeito-swatch-preview" style="--swatch:${borderHex};"></span>
                <span class="ajeito-swatch-hex">${borderHex.toUpperCase()}</span>
                <input type="color" class="ajeito-color-input" id="ajeito-color-border" value="${borderHex}" list="ajeito-tailwind-palette" tabindex="-1" aria-hidden="true" />
              </div>
            </div>
            ${this.renderNumberField({ fieldId: 'ajeito-scrubber-radius', inputId: 'ajeito-input-radius', label: 'Raio', icon: AjeitoIcons.radius(12), value: currentRadius, unit: 'px', menuKey: 'borderRadius' })}
          </div>
          `
        )}

        <!-- 5. Aparência -->
        ${this.renderAccordionSection(
          'disabled',
          'Aparência',
          opacityStatusHtml,
          `
          <div class="ajeito-prop-grid">
            ${this.renderNumberField({ fieldId: 'ajeito-field-opacity', inputId: 'ajeito-input-opacity', label: 'Opacidade', icon: AjeitoIcons.droplet(12), value: currentOpacityPct, unit: '%', menuKey: 'opacity', scrubbable: false })}
            ${this.renderSelectField('Cursor', cursorLabel, 'cursor')}
          </div>
          `
        )}

        <!-- 6. Transição -->
        ${this.renderAccordionSection(
          'motion',
          'Transição',
          transitionStatusHtml,
          `
          <div class="ajeito-prop-grid">
            ${this.renderSelectField('Propriedade', transPropLabel, 'transitionProperty')}
            ${this.renderSelectField('Duração', transDurLabel, 'transitionDuration')}
            ${this.renderSelectField('Curva', transEaseLabel, 'transitionEase')}
          </div>
          `
        )}
      </div>
      `
      }
      </div>
      ${SessionStore.generateTailwindColorDatalistHtml('ajeito-tailwind-palette')}
    `;

    this.bindHUDListeners(el);

    // Mantém o menu de presets aberto sobre o field equivalente; fecha se o field sumiu
    if (reopenMenuKey) {
      const nextTrigger = this.hudEl.querySelector(`[data-field-menu="${reopenMenuKey}"]`) as HTMLElement | null;
      if (nextTrigger && this.fieldMenus.has(reopenMenuKey)) {
        this.openFieldMenu(reopenMenuKey, nextTrigger, false);
      } else {
        this.closeFieldMenu();
      }
    }
  }

  private bindHUDListeners(el: HTMLElement): void {
    const record = this.store.ensureRecord(el);

    // ALVO DAS EDIÇÕES: capturado AQUI, no render. Cada handler abaixo grava em `ctx` (snapshot), nunca
    // na seleção do momento do evento: `input`/`change` tardios do seletor de cor, scrub arrastado,
    // promessa do EyeDropper etc. continuam pertencendo ao elemento cujo painel os criou.
    const ctx = this.captureEditContext(el, record);
    this.renderEditCtx = ctx;
    // Painel ainda vigente? Falso = controle órfão: grava no alvo capturado, mas não toca no painel atual.
    const isLive = () => ctx.epoch === this.renderEpoch;
    const edit = (prop: string, val: string, options?: Record<string, any>) =>
      this.applyEdit(ctx, prop, val, options);
    const stateTargetNow = () => this.resolveEditStateTarget(ctx);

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
          if (body) body.hidden = false;
        } else {
          this.openSections.delete(sectionId);
          item?.classList.remove('ajeito-accordion-item--open');
          header.setAttribute('aria-expanded', 'false');
          if (body) body.hidden = true;
          if (this.openMenu && body && body.contains(this.openMenu.trigger)) {
            this.closeFieldMenu();
          }
        }

        this.recordUserSectionOverride(el, sectionId, willBeOpen);
      };

      // Ações no header (reverter, corrigir contraste) não alternam a seção
      const isHeaderAction = (target: EventTarget | null) =>
        Boolean((target as HTMLElement | null)?.closest?.('.ajeito-revert-btn, button'));

      header.addEventListener('click', (e) => {
        if (isHeaderAction(e.target)) {
          return;
        }
        toggle();
      });

      header.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          if (isHeaderAction(e.target)) {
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

    // Copiar (aba Código): ícone vira "Copiado" por 1,5 s e volta ao estado original
    const flashCopied = (btn: HTMLElement | null) => {
      if (!btn) return;
      const idleHtml = btn.innerHTML;
      const idleLabel = btn.getAttribute('aria-label') || '';
      btn.classList.add('ajeito-copy-btn--done');
      btn.innerHTML = `${AjeitoIcons.check(12)}<span>Copiado</span>`;
      btn.setAttribute('aria-label', 'Copiado');
      setTimeout(() => {
        btn.classList.remove('ajeito-copy-btn--done');
        btn.innerHTML = idleHtml;
        btn.setAttribute('aria-label', idleLabel);
      }, 1500);
    };
    const copyToClipboard = async (text: string, btnSelector: string) => {
      const btn = this.hudEl.querySelector(btnSelector) as HTMLElement | null;
      try {
        if (!navigator.clipboard) throw new Error('clipboard indisponível');
        await navigator.clipboard.writeText(text);
        flashCopied(btn);
      } catch {
        this.onToast?.('Não foi possível copiar. Selecione o texto e copie manualmente.', 'error');
      }
    };

    // Copiar Diff JSX ao Vivo no Dev Mode
    this.hudEl.querySelector('#ajeito-copy-jsx')?.addEventListener('click', () => {
      const jsxDiff = generateJsxDiffSnippet(record, primaryFrame, this.devModeFormat, el);
      void copyToClipboard(jsxDiff.rawDiff, '#ajeito-copy-jsx');
    });

    // Copiar Regra CSS Module no Dev Mode
    this.hudEl.querySelector('#ajeito-copy-cssmodule')?.addEventListener('click', () => {
      const cssMod = detectCssModuleClass(record.originalClasses, primaryFrame.componentName, record.tagName);
      const rule = generateCssModuleRule(record, cssMod.className);
      void copyToClipboard(rule.cleanCss, '#ajeito-copy-cssmodule');
    });

    // Copiar classes Tailwind no Dev Mode
    this.hudEl.querySelector('#ajeito-copy-tw')?.addEventListener('click', () => {
      const snippet = this.hudEl.querySelector('#ajeito-tw-classes-preview')?.textContent?.trim() || '';
      void copyToClipboard(snippet, '#ajeito-copy-tw');
    });

    // Copiar Props do Componente no Dev Mode
    this.hudEl.querySelector('#ajeito-copy-props')?.addEventListener('click', () => {
      const snippet = this.hudEl.querySelector('#ajeito-props-snippet')?.textContent?.trim() || '';
      void copyToClipboard(snippet, '#ajeito-copy-props');
    });

    // Menus de presets: gatilhos (botão de chevron do field ou field-dropdown inteiro)
    this.hudEl.querySelectorAll<HTMLElement>('[data-field-menu]').forEach((trigger) => {
      const key = trigger.dataset.fieldMenu || '';
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.toggleFieldMenu(key, trigger, ctx);
      });
      trigger.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.key === 'ArrowDown' && !(this.openMenu && this.openMenu.key === key)) {
          e.preventDefault();
          this.openFieldMenu(key, trigger, true, ctx);
        }
      });
    });

    // Trilha de uma linha: mantém o item atual visível (rolagem horizontal escondida)
    const trail = this.hudEl.querySelector('.ajeito-breadcrumbs-trail') as HTMLElement | null;
    if (trail) {
      trail.scrollLeft = trail.scrollWidth;
    }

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
      edit('borderWidth', '2px', { stateTarget: 'focus' });
      edit('borderColor', '#38bdf8', { stateTarget: 'focus' });
      edit('borderStyle', 'solid', { stateTarget: 'focus' });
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
        const typeIcon =
          contrast.backgroundType === 'gradient'
            ? AjeitoIcons.palette(10)
            : contrast.backgroundType === 'image'
              ? AjeitoIcons.image(10)
              : '';
        badge.className = `ajeito-wcag-badge ${wcagClass}`;
        let tooltip = `Contraste WCAG 2.1: ${contrast.contrastRatio}:1 entre texto (${contrast.foregroundHex}) e fundo (${contrast.backgroundHex})`;
        if (contrast.backgroundType && contrast.backgroundType !== 'solid') {
          tooltip += ` · fundo ${contrast.backgroundType === 'gradient' ? 'gradiente' : 'imagem'}: mín. ${contrast.minContrastRatio}:1 (${contrast.worstBackgroundHex}), máx. ${contrast.maxContrastRatio}:1 em ${contrast.sampledBackgrounds?.length || 0} pontos`;
        }
        badge.title = tooltip;
        badge.innerHTML = `${typeIcon}${formatContrastBadgeText(contrast)}`;
      }

      // Atualiza botões de auto-correção (o do header só aparece com a seção recolhida, via CSS)
      const autofixBtn1 = this.hudEl.querySelector('#ajeito-action-autofix-contrast') as HTMLButtonElement | null;
      const autofixBtn2 = this.hudEl.querySelector('#ajeito-btn-autofix-color') as HTMLButtonElement | null;
      const shouldShow = Boolean(contrast.canAutoFix && contrast.autoFixHex);

      for (const btn of [autofixBtn1, autofixBtn2]) {
        if (!btn) continue;
        btn.hidden = !shouldShow;
        if (contrast.autoFixHex) {
          btn.title = `Corrigir contraste para 4.5:1 (${contrast.autoFixHex})`;
        }
      }
    };

    // Atualiza swatch/hex de um chip de cor no lugar (sem re-render: o input nativo continua aberto)
    const updateColorChip = (chip: Element | null, hex: string) => {
      if (!chip) return;
      const preview = chip.querySelector('.ajeito-swatch-preview') as HTMLElement | null;
      const hexSpan = chip.querySelector('.ajeito-swatch-hex');
      if (preview) preview.style.setProperty('--swatch', hex);
      if (hexSpan) hexSpan.textContent = hex.toUpperCase();
      // Valor escolhido manualmente: deixa de ser token/herdado
      chip.querySelector('.ajeito-token-pill')?.remove();
      chip.querySelector('.ajeito-swatch-label')?.remove();
      chip.classList.remove('ajeito-color-chip--inherited', 'ajeito-color-chip--token');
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
      updateColorChip(this.hudEl.querySelector('#ajeito-chip-fg'), targetHex);

      updateWCAGBadge();
      this.onUpdateOverlay();
      this.onToast?.(`Contraste corrigido · texto ${targetHex.toUpperCase()}`, 'success');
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

    // Chips de cor são role="button": Enter/Espaço abrem o seletor nativo
    this.hudEl.querySelectorAll<HTMLElement>('.ajeito-color-chip[role="button"]').forEach((chip) => {
      chip.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          (chip.querySelector('.ajeito-color-input') as HTMLInputElement | null)?.click();
        }
      });
    });

    const handleBgColorChange = () => {
      if (!bgInput) return;
      // O seletor nativo entrega sempre #rrggbb; qualquer outra coisa (vazio, "transparent", "#GGG") é ruído.
      if (!isValidHexColor(bgInput.value)) return;
      bgPicked = true;
      const activeTarget = stateTargetNow();
      edit('backgroundColor', bgInput.value, { stateTarget: activeTarget });
      edit('backgroundImage', 'none', { stateTarget: activeTarget });
      updateColorChip(bgChip, bgInput.value);
      bgChip?.setAttribute('data-bg-inherited', 'false');
      // Órfão: o badge/botões de contraste que existem agora pertencem a OUTRO elemento
      if (isLive()) updateWCAGBadge();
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
      if (!isValidHexColor(fgInput.value)) return;
      edit('color', fgInput.value, { stateTarget: stateTargetNow() });
      updateColorChip(fgChip, fgInput.value);
      if (isLive()) updateWCAGBadge();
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
      if (!isValidHexColor(borderInput.value)) return;
      const activeTarget = stateTargetNow();
      edit('borderColor', borderInput.value, { stateTarget: activeTarget });
      edit('borderStyle', 'solid', { stateTarget: activeTarget });
      updateColorChip(borderChip, borderInput.value);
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

        const activeTarget = stateTargetNow();
        const statePrefix = activeTarget !== 'default' ? `${activeTarget}:` : '';
        const fullTwClass = `${statePrefix}${twPrefix}-${token}`;

        edit(prop, hex, {
          tailwindIntent: fullTwClass,
          tokenName: token,
          exactValueRequested: false,
          stateTarget: activeTarget,
        });

        if (target === 'bg') {
          // Garante que gradiente/background-image não cubra a cor sólida selecionada
          edit('backgroundImage', 'none', {
            stateTarget: activeTarget,
          });
        }

        if (target === 'border') {
          edit('borderStyle', 'solid', { stateTarget: activeTarget });
        }

        if (target === 'bg' && bgInput) bgInput.value = hex;
        if (target === 'fg' && fgInput) fgInput.value = hex;
        if (target === 'border' && borderInput) borderInput.value = hex;

        // Sem toast: o swatch e o token atualizados no HUD já mostram o resultado
        if (isLive()) this.renderContent();
        this.onUpdateOverlay();
      });
    });

    // EyeDropper nativo do navegador
    this.hudEl.querySelector('#ajeito-eyedropper')?.addEventListener('click', async () => {
      try {
        const dropper = new (window as any).EyeDropper();
        const result = await dropper.open();
        // A promessa resolve DEPOIS de o usuário clicar na tela (e a seleção pode ter mudado): o alvo é o
        // capturado ao renderizar o botão (`ctx`), nunca a seleção lida agora.
        if (result?.sRGBHex && isValidHexColor(result.sRGBHex)) {
          edit('backgroundColor', result.sRGBHex, {
            exactValueRequested: true,
            stateTarget: stateTargetNow(),
          });
          bgPicked = true;
          if (bgInput) bgInput.value = result.sRGBHex;
          updateColorChip(bgChip, result.sRGBHex);
          bgChip?.setAttribute('data-bg-inherited', 'false');
          if (isLive()) updateWCAGBadge();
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

    // Transições e presets (Grid 4pt/8pt -> exactValueRequested: false) vêm dos menus dos fields:
    // ver applyPresetFromItem(), que grava no alvo capturado ao abrir o menu (multi-seleção).

    // Opacidade digitada em % (0–100) -> opacity 0–1
    const opacityInput = this.hudEl.querySelector('#ajeito-input-opacity') as HTMLInputElement | null;
    if (opacityInput) {
      opacityInput.min = '0';
      opacityInput.max = '100';
      const handleOpacityInput = (evt: Event) => {
        const pct = parseFloat(opacityInput.value);
        if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
          if (evt.type === 'change' && isEditableTarget(ctx.primary)) {
            const current = parseFloat(window.getComputedStyle(ctx.primary).opacity);
            opacityInput.value = String(Math.round((Number.isNaN(current) ? 1 : current) * 100));
          }
          return;
        }
        edit('opacity', String(Math.round(pct) / 100), {
          exactValueRequested: true,
        });
        this.onUpdateOverlay();
      };
      opacityInput.addEventListener('input', handleOpacityInput);
      opacityInput.addEventListener('change', handleOpacityInput);
    }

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

      // Espessura de borda sem border-style não aparece: garante 'solid' uma vez por field
      let borderStyleEnsured = false;
      const ensureBorderStyle = (num: number) => {
        if (cssProp !== 'borderWidth' || num <= 0 || borderStyleEnsured) return;
        borderStyleEnsured = true;
        const currentStyle = isEditableTarget(ctx.primary) ? window.getComputedStyle(ctx.primary).borderTopStyle : 'solid';
        if (!currentStyle || currentStyle === 'none' || currentStyle === 'hidden') {
          edit('borderStyle', 'solid');
        }
      };

      // Evento de digitação direta (atualiza instantaneamente em 'input' e em 'change')
      const handleInputOrChange = (evt: Event) => {
        const num = parseFloat(input.value);
        if (!Number.isFinite(num) || num < minValue) {
          // Valor intermediário/inválido: não grava. No blur/Enter ('change'), restaura o valor real
          // do elemento DONO deste campo (capturado), não do que estiver selecionado agora.
          if (evt.type === 'change' && isEditableTarget(ctx.primary)) {
            const current = parseFloat(window.getComputedStyle(ctx.primary)[cssProp as any] as string);
            input.value = String(Number.isNaN(current) ? minValue : Math.max(minValue, current));
          }
          return;
        }
        edit(cssProp, `${num}px`, {
          exactValueRequested: true,
        });
        ensureBorderStyle(num);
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
          // Rede de segurança: se a seleção mudou sem passar pelo cancelamento, encerra sem aplicar nada
          if (!isLive()) {
            cleanupDrag(false);
            return;
          }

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
            edit(cssProp, `${nextVal}px`, {
              exactValueRequested: isExact,
            });
            ensureBorderStyle(nextVal);
            this.onUpdateOverlay();
          }
        };

        const cleanupDrag = (rerender = true) => {
          if (!isDragging) return;
          isDragging = false;
          if (this.activeScrub === scrubHandle) this.activeScrub = null;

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

          // Seleção trocada durante o arraste: quem chamou (showForElement) já redesenha o painel novo
          if (rerender && isLive()) this.renderContent();
        };

        // Handle do scrub em andamento: showForElement o cancela se a seleção mudar no meio do arraste
        const scrubHandle = { cancel: () => cleanupDrag(false) };
        this.activeScrub?.cancel();
        this.activeScrub = scrubHandle;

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
    bindScrubberField('#ajeito-scrubber-border-width', '#ajeito-input-border-width', 'borderWidth', 1);

    // Direção do flex (segmented com estado ativo real, lido do estilo computado no render)
    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-flex-dir]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.getAttribute('aria-pressed') === 'true') return;
        const dir = btn.dataset.flexDir!;
        edit('display', 'flex');
        edit('flexDirection', dir);
        if (isLive()) this.renderContent();
        this.onUpdateOverlay();
      });
    });

    // Centralizar (toggle): liga centraliza nos dois eixos; desliga volta ao alinhamento padrão
    const centerBtn = this.hudEl.querySelector('[data-flex-center]') as HTMLButtonElement | null;
    centerBtn?.addEventListener('click', () => {
      const isOn = centerBtn.getAttribute('aria-pressed') === 'true';
      if (isOn) {
        edit('alignItems', 'normal');
        edit('justifyContent', 'normal');
      } else {
        edit('display', 'flex');
        edit('alignItems', 'center');
        edit('justifyContent', 'center');
      }
      if (isLive()) this.renderContent();
      this.onUpdateOverlay();
    });
  }
}

/** Valor mínimo aceito pelos campos numéricos/scrubbers do HUD (fontSize >= 1px; demais >= 0px). */
function getScrubberMinValue(cssProp: string): number {
  return cssProp === 'fontSize' ? 1 : 0;
}

export { inferOptimalOpenSections, getScrubberMinValue };

