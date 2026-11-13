/**
 * Ajeito — Fiber Inspector: heurística de seções de accordion abertas por padrão no Floating HUD.
 */

import type { AtomicDesignRole, InteractiveStateTarget } from '../../types/schema';

const TEXT_PURE_TAGS = new Set([
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'P',
  'SPAN',
  'LABEL',
  'B',
  'STRONG',
  'EM',
  'I',
  'SMALL',
  'SUB',
  'SUP',
]);

const LAYOUT_CONTAINER_TAGS = new Set([
  'DIV',
  'SECTION',
  'ARTICLE',
  'MAIN',
  'ASIDE',
  'NAV',
  'UL',
  'OL',
  'FORM',
  'CARD',
  'HEADER',
  'FOOTER',
]);

const INTERACTIVE_CONTROL_TAGS = new Set([
  'BUTTON',
  'INPUT',
  'TEXTAREA',
  'SELECT',
]);

const BLOCK_LEVEL_TAGS = new Set([
  'DIV',
  'SECTION',
  'ARTICLE',
  'MAIN',
  'ASIDE',
  'NAV',
  'UL',
  'OL',
  'LI',
  'FORM',
  'HEADER',
  'FOOTER',
  'P',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'BLOCKQUOTE',
  'TABLE',
  'CARD',
]);

/**
 * Verifica se um elemento possui filhos com tags de bloco.
 */
function hasBlockLevelChildren(el: HTMLElement): boolean {
  if (!el) return false;
  if (el.children && el.children.length > 0) {
    for (let i = 0; i < el.children.length; i++) {
      const child = el.children[i];
      const childTag = (child.tagName || '').toUpperCase();
      if (BLOCK_LEVEL_TAGS.has(childTag)) {
        return true;
      }
    }
  }
  if (typeof el.querySelector === 'function') {
    try {
      const blockSelector =
        'div, section, article, main, aside, nav, ul, ol, li, form, header, footer, p, h1, h2, h3, h4, h5, h6, table, card';
      if (el.querySelector(blockSelector)) {
        return true;
      }
    } catch {
      // Ignora erro de seletor se mock ou seletor inválido
    }
  }
  return false;
}

/**
 * Verifica se um elemento interativo (como botão) possui texto direto.
 */
function hasDirectTextContent(el: HTMLElement): boolean {
  if (!el) return false;
  if (el.childNodes && el.childNodes.length > 0) {
    for (let i = 0; i < el.childNodes.length; i++) {
      const node = el.childNodes[i];
      if (node && (node.nodeType === 3 || (node as { nodeType: unknown }).nodeType === 'text')) {
        const text = (node.textContent || node.nodeValue || '').trim();
        if (text.length > 0) {
          return true;
        }
      }
    }
  }
  const textContent = (el.textContent || '').trim();
  if (textContent.length > 0) {
    if (!el.children || el.children.length === 0) {
      return true;
    }
    if (!hasBlockLevelChildren(el)) {
      return true;
    }
  }
  return false;
}

/**
 * Heurística de Classificação de Conteúdo para o Floating HUD (Exibição Contextual Inteligente).
 * Determina quais seções de accordion devem abrir por padrão para reduzir ruído visual:
 * - Texto Puro (H1-H6, P, SPAN, LABEL, B, STRONG, EM, A sem filhos de bloco):
 *     Abre por padrão: ['colors', 'typography']
 *     Mantém fechado por padrão: spacing, borders, motion, disabled
 * - Containers de Layout (DIV, SECTION, ARTICLE, MAIN, ASIDE, NAV, UL, FORM, CARD):
 *     Abre por padrão: ['spacing', 'borders', 'colors']
 *     Mantém fechado por padrão: typography, disabled
 * - Controles Interativos (BUTTON, INPUT, TEXTAREA, SELECT, nós com role button):
 *     Abre por padrão: ['colors', 'borders', 'spacing']
 *     Se o botão tiver texto direto, abre também 'typography'
 * - Elementos com Estados Específicos:
 *     Se activeStateTarget === 'disabled' ou elemento disabled, abre automaticamente a seção 'disabled'
 */
export function inferOptimalOpenSections(
  el: HTMLElement,
  role?: AtomicDesignRole,
  activeStateTarget?: InteractiveStateTarget
): Set<string> {
  const sections = new Set<string>();
  if (!el) {
    sections.add('colors');
    sections.add('typography');
    sections.add('borders');
    sections.add('spacing');
    return sections;
  }

  const rawTag = (el.tagName || '').toUpperCase();
  const ariaRole =
    typeof el.getAttribute === 'function' ? el.getAttribute('role') : (el as HTMLElement & { role?: string | null }).role || null;
  const isButtonRole = ariaRole === 'button';

  // 1. Controles Interativos (BUTTON, INPUT, TEXTAREA, SELECT, nós com role button)
  if (INTERACTIVE_CONTROL_TAGS.has(rawTag) || isButtonRole) {
    sections.add('colors');
    sections.add('borders');
    sections.add('spacing');
    if (rawTag === 'BUTTON' || isButtonRole) {
      if (hasDirectTextContent(el)) {
        sections.add('typography');
      }
    }
  }
  // 2. Texto Puro (H1-H6, P, SPAN, LABEL, B, STRONG, EM, A sem filhos de bloco)
  else if (
    TEXT_PURE_TAGS.has(rawTag) ||
    (rawTag === 'A' && !hasBlockLevelChildren(el))
  ) {
    sections.add('colors');
    sections.add('typography');
  }
  // 3. Containers de Layout (DIV, SECTION, ARTICLE, MAIN, ASIDE, NAV, UL, FORM, CARD, ou A com filhos de bloco)
  else if (
    LAYOUT_CONTAINER_TAGS.has(rawTag) ||
    (rawTag === 'A' && hasBlockLevelChildren(el)) ||
    role === 'organism' ||
    role === 'page'
  ) {
    sections.add('spacing');
    sections.add('borders');
    sections.add('colors');
  }
  // 4. Fallback semântico para outros elementos
  else {
    if (role === 'atom') {
      const hasText = (el.textContent || '').trim().length > 0;
      if (hasText) {
        sections.add('colors');
        sections.add('typography');
      } else {
        sections.add('spacing');
        sections.add('borders');
        sections.add('colors');
      }
    } else {
      sections.add('spacing');
      sections.add('borders');
      sections.add('colors');
    }
  }

  // 5. Elementos com Estados Específicos: se activeStateTarget === 'disabled', abre automaticamente 'disabled'
  const isDisabledAttr =
    (typeof el.hasAttribute === 'function' &&
      (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true')) ||
    (el as HTMLElement & { disabled?: boolean }).disabled === true;

  if (activeStateTarget === 'disabled' || isDisabledAttr) {
    sections.add('disabled');
  }

  return sections;
}
