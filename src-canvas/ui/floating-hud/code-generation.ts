/**
 * Ajeito — Floating HUD: geração de código
 * Dev Mode: classe de CSS Module, regra `.module.css`, merge de classes Tailwind e diff de JSX.
 */

import type { ComponentStackFrame, ElementModificationRecord } from '../../types/schema';
import { escapeHtml } from './hud-helpers';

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
  fontFamily: 'font-family',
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
  // geometryDiff espelha width/height/minHeight de cascadeDiffs.default: só emite aqui o que o
  // bloco base ainda não trouxe (senão a propriedade sairia duplicada).
  const baseProps = new Set(baseEntries.map(([prop]) => prop));
  const geomW = baseProps.has('width') ? undefined : record.geometryDiff?.width;
  const geomH = baseProps.has('height') || baseProps.has('minHeight') ? undefined : record.geometryDiff?.height;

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
      diffLines.push(`+  width: ${tidyCssValue(geomW.after)};`);
      cleanLines.push(`  width: ${tidyCssValue(geomW.after)};`);
    }
    if (geomH) {
      diffLines.push(`+  height: ${tidyCssValue(geomH.after)};`);
      cleanLines.push(`  height: ${tidyCssValue(geomH.after)};`);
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
