/**
 * Ajeito — Fiber Inspector: estrutura de texto editável (filhos JSX preservados, interpolações e tags rich-text).
 */

import type { FrameworkInternal, PreservedChildNodeInfo, PreservedChildType, RichTextFormatTag } from '../../types/schema';
import { findReactFiberOnElement, getFiberComponentName, isFrameworkInternalComponent } from './fiber-nodes';

/**
 * Detecta nós filhos JSX estruturais que devem ser preservados durante edições de texto
 * (ícones SVG, componentes Lucide/Heroicons/FontAwesome, badges e slots).
 */
export function detectPreservedChildren(el: HTMLElement, startFiber?: FrameworkInternal): PreservedChildNodeInfo[] {
  const preserved: PreservedChildNodeInfo[] = [];
  if (!el || !el.childNodes) return preserved;

  const fiber = startFiber || findReactFiberOnElement(el);
  const childNodes = Array.from(el.childNodes);

  childNodes.forEach((node, idx) => {
    if (node.nodeType === 1 /* Node.ELEMENT_NODE */) {
      const childEl = node as HTMLElement;
      const tag = childEl.tagName.toLowerCase();
      const cls = typeof childEl.className === 'string' ? childEl.className : '';

      // Tags de formatação pura de rich-text (b, strong, i, em, u, code, s) não são widgets isolados
      const isFormatOnly = ['strong', 'b', 'em', 'u', 'code', 's', 'del', 'br'].includes(tag);
      const isSvg = tag === 'svg' || (typeof SVGElement !== 'undefined' && childEl instanceof SVGElement);
      const isIconClass = /\b(icon|lucide|fa-|tabler|heroicon|feather|material-icons)\b/i.test(cls);
      const isIconAttr = childEl.getAttribute?.('role') === 'img' || childEl.getAttribute?.('aria-hidden') === 'true';
      const isIcon = isSvg || (tag === 'i' && !cls.includes('italic')) || isIconClass || isIconAttr;
      const isBadge = /\b(badge|chip|tag|pill|label|status)\b/i.test(cls);

      let fiberComponentName: string | undefined;
      let childType: PreservedChildType = 'element';

      const childFiber = findReactFiberOnElement(childEl);
      if (childFiber) {
        const compName = getFiberComponentName(childFiber);
        if (compName && !isFrameworkInternalComponent(compName)) {
          fiberComponentName = compName;
          if (/icon|svg/i.test(compName)) {
            childType = 'icon';
          } else if (/badge|chip|pill|tag/i.test(compName)) {
            childType = 'badge';
          }
        }
      }

      if (isIcon) {
        childType = 'icon';
      } else if (isBadge) {
        childType = 'badge';
      } else if (isFormatOnly) {
        return;
      }

      const rawOuter = childEl.outerHTML || `<${tag}></${tag}>`;
      const snippet = rawOuter.length > 90 ? rawOuter.slice(0, 87) + '...' : rawOuter;

      preserved.push({
        type: childType,
        tagName: tag,
        className: cls || undefined,
        outerHtmlSnippet: snippet,
        fiberComponentName,
        index: idx,
      });
    }
  });

  // Fallback para inspecionar props.children do Fiber caso nós JSX não estejam diretamente expostos
  if (fiber && preserved.length === 0) {
    const props = fiber.memoizedProps || fiber.pendingProps;
    if (props && Array.isArray(props.children)) {
      props.children.forEach((c: FrameworkInternal, i: number) => {
        if (c && typeof c === 'object' && (c.$$typeof || c.type)) {
          const compName = typeof c.type === 'string' ? c.type : (c.type?.name || c.type?.displayName || 'JSXElement');
          if (!isFrameworkInternalComponent(compName)) {
            preserved.push({
              type: /icon/i.test(compName) ? 'icon' : 'element',
              tagName: typeof c.type === 'string' ? c.type : 'component',
              outerHtmlSnippet: `<${compName} />`,
              fiberComponentName: compName,
              index: i,
            });
          }
        }
      });
    }
  }

  return preserved;
}

/**
 * Detecta expressões dinâmicas e interpolações JSX ({user.name}, {count}, etc.)
 * a partir das props do React Fiber ou análise heurística de padrões textuais.
 */
export function detectInterpolations(
  el: HTMLElement,
  startFiber?: FrameworkInternal
): { hasInterpolations: boolean; interpolationHints: string[] } {
  const hints: string[] = [];
  let hasInterpolations = false;

  const fiber = startFiber || findReactFiberOnElement(el);
  if (fiber) {
    let curr = fiber;
    let depth = 0;
    while (curr && depth < 2) {
      const props = curr.memoizedProps || curr.pendingProps;
      if (props && typeof props === 'object') {
        const children = props.children;
        if (Array.isArray(children)) {
          for (const child of children) {
            if (typeof child === 'number') {
              hasInterpolations = true;
              hints.push(`Valor numérico interpolado detectado no JSX ({${child}}). Preserve a variável ou estado intacto no código!`);
            } else if (child && typeof child === 'object' && !child.$$typeof && !child.type) {
              hasInterpolations = true;
              hints.push(`Expressão ou objeto dinâmico detectado no JSX. Evite hardcodear valores estáticos!`);
            }
          }
        }
        if (props.user || props.count || props.item || props.data) {
          hasInterpolations = true;
          hints.push(`Componente recebe props dinâmicas de dados. Mantenha as interpolações JSX no código fonte.`);
        }
      }
      curr = curr.return;
      depth++;
    }
  }

  const rawText = el?.textContent || '';
  const curlyMatches = rawText.match(/\{[^}]+\}/g);
  if (curlyMatches) {
    hasInterpolations = true;
    for (const match of curlyMatches) {
      hints.push(`Padrão de interpolação textual JSX detectado: "${match}". Preserve a sintaxe dinâmica no arquivo fonte.`);
    }
  }

  return {
    hasInterpolations,
    interpolationHints: Array.from(new Set(hints)),
  };
}

/**
 * Extrai tags de formatação básica rich-text presentes no elemento (`strong`, `b`, `em`, `i`, `u`, `code`, `s`)
 * e mapeia suas classes utilitárias Tailwind correspondentes.
 */
export function extractRichTextTags(el: HTMLElement): RichTextFormatTag[] {
  const tags: RichTextFormatTag[] = [];
  if (!el || !el.querySelectorAll) return tags;

  const formatEls = el.querySelectorAll('strong, b, em, i, u, code, s, del');
  formatEls.forEach((item) => {
    const rawTag = item.tagName.toLowerCase();
    let normTag: 'strong' | 'b' | 'em' | 'i' | 'u' | 'code' | 's' = 'b';
    let tailwindClass = '';

    if (rawTag === 'strong' || rawTag === 'b') {
      normTag = rawTag;
      tailwindClass = 'font-bold';
    } else if (rawTag === 'em' || rawTag === 'i') {
      normTag = rawTag;
      tailwindClass = 'italic';
    } else if (rawTag === 'u') {
      normTag = 'u';
      tailwindClass = 'underline';
    } else if (rawTag === 'code') {
      normTag = 'code';
      tailwindClass = 'font-mono bg-slate-100';
    } else if (rawTag === 's' || rawTag === 'del') {
      normTag = 's';
      tailwindClass = 'line-through';
    }

    tags.push({
      tag: normTag,
      text: item.textContent || '',
      tailwindClass,
    });
  });

  return tags;
}
