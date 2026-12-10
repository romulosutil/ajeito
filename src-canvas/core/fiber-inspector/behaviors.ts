/**
 * Ajeito — Fiber Inspector: comportamentos, eventos e estados interativos de um componente (DOM + ARIA + Fiber + classes utilitárias).
 */

import type { ComponentBehaviorInfo, ComponentBehaviorType, FrameworkInternal } from '../../types/schema';
import { findReactFiberOnElement } from './fiber-nodes';
import { extractComponentProps, KNOWN_EVENT_HANDLERS } from './props';
import { detectRSC } from './rsc';
import { normalizeSourceFilePath, parseReact19DebugStack } from './source-paths';

const NATIVE_INTERACTIVE_TAGS = new Set([
  'button',
  'a',
  'input',
  'select',
  'textarea',
  'details',
  'summary',
  'dialog',
  'form',
]);

const INTERACTIVE_ARIA_ROLES = new Set([
  'button',
  'link',
  'tab',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'checkbox',
  'radio',
  'switch',
  'combobox',
  'option',
  'dialog',
  'alertdialog',
  'slider',
  'spinbutton',
  'searchbox',
  'treeitem',
]);

/**
 * Reconhece e classifica comportamentos, eventos e estados interativos de um componente
 * através da combinação de semântica DOM, atributos de estado (Radix / ARIA),
 * React Fiber (props, handlers, useState) e classes utilitárias ativas de CSS.
 */
export function detectComponentBehaviors(
  el: HTMLElement,
  startFiber?: FrameworkInternal
): ComponentBehaviorInfo {
  const tagName = el.tagName ? el.tagName.toLowerCase() : '';
  const role = el.getAttribute ? el.getAttribute('role')?.toLowerCase() || null : null;

  const eventHandlers: string[] = [];
  const stateAttributes: Record<string, string> = {};
  const detectedStates: string[] = [];
  const typesSet = new Set<ComponentBehaviorType>();
  let hasStateHooks = false;

  // 1. Detecção via Semântica Nativa do DOM e Atributos ARIA
  const isNativeInteractive = NATIVE_INTERACTIVE_TAGS.has(tagName);
  const isAriaRoleInteractive = role ? INTERACTIVE_ARIA_ROLES.has(role) : false;

  if (isNativeInteractive || isAriaRoleInteractive) {
    if (tagName === 'button' || tagName === 'a' || role === 'button' || role === 'link') {
      typesSet.add('clickable');
      typesSet.add('focusable');
    }
    if (['input', 'textarea', 'select', 'form'].includes(tagName)) {
      typesSet.add('form-control');
      typesSet.add('focusable');
    }
    if (tagName === 'dialog' || role === 'dialog' || role === 'alertdialog') {
      typesSet.add('collapsible');
      typesSet.add('focusable');
    }
    if (tagName === 'details' || tagName === 'summary') {
      typesSet.add('clickable');
      typesSet.add('collapsible');
    }
  }

  // 2. Leitura de Atributos de Estado (Radix UI, Headless UI, ARIA)
  const stateAttrNames = [
    'data-state',
    'data-open',
    'data-disabled',
    'data-highlighted',
    'data-orientation',
    'data-active',
    'data-expanded',
    'aria-expanded',
    'aria-selected',
    'aria-checked',
    'aria-pressed',
    'aria-haspopup',
    'aria-current',
    'aria-disabled',
  ];

  for (const attr of stateAttrNames) {
    if (typeof el.getAttribute === 'function') {
      const val = el.getAttribute(attr);
      if (val !== null && val !== '') {
        stateAttributes[attr] = val;
      }
    }
  }

  // Identificação de Estados Específicos
  if (stateAttributes['data-state']) {
    detectedStates.push(`data-state=${stateAttributes['data-state']}`);
    const ds = stateAttributes['data-state'].toLowerCase();
    if (ds === 'open' || ds === 'closed') typesSet.add('collapsible');
    if (ds === 'checked' || ds === 'unchecked' || ds === 'on' || ds === 'off') typesSet.add('toggleable');
  }

  if (stateAttributes['data-open'] !== undefined && stateAttributes['data-open'] !== 'false') {
    detectedStates.push('data-open');
    typesSet.add('collapsible');
  }

  if (stateAttributes['aria-expanded'] !== undefined) {
    detectedStates.push(`aria-expanded=${stateAttributes['aria-expanded']}`);
    typesSet.add('collapsible');
  }

  if (stateAttributes['aria-selected'] !== undefined) {
    detectedStates.push(`aria-selected=${stateAttributes['aria-selected']}`);
    typesSet.add('toggleable');
  }

  if (stateAttributes['aria-checked'] !== undefined || stateAttributes['aria-pressed'] !== undefined) {
    const val = stateAttributes['aria-checked'] || stateAttributes['aria-pressed'];
    detectedStates.push(`checked=${val}`);
    typesSet.add('toggleable');
  }

  if (
    stateAttributes['aria-disabled'] === 'true' ||
    stateAttributes['data-disabled'] !== undefined ||
    (typeof el.hasAttribute === 'function' && el.hasAttribute('disabled'))
  ) {
    detectedStates.push('disabled');
  }

  // 3. Inspeção do React Fiber (Props, Event Handlers, State Hooks e RSC)
  const fiber = startFiber || findReactFiberOnElement(el);
  let fiberFileName: string | null = null;
  if (fiber) {
    const debugSource = fiber._debugSource || fiber._debugOwner?._debugSource;
    if (debugSource && debugSource.fileName) {
      fiberFileName = normalizeSourceFilePath(debugSource.fileName);
    } else if (fiber._debugStack && typeof fiber._debugStack.stack === 'string') {
      fiberFileName = parseReact19DebugStack(fiber._debugStack.stack).fileName;
    }
  }

  const rscInfo = detectRSC(fiber, fiberFileName, el);
  const componentProps = fiber ? extractComponentProps(fiber) : {};

  if (fiber) {
    let curr = fiber;
    let depth = 0;
    while (curr && depth < 3) {
      const props = curr.memoizedProps || curr.pendingProps;
      if (props && typeof props === 'object') {
        for (const handlerName of KNOWN_EVENT_HANDLERS) {
          if (typeof props[handlerName] === 'function' && !eventHandlers.includes(handlerName)) {
            eventHandlers.push(handlerName);
          }
        }

        if (props.disabled !== undefined && !detectedStates.includes('disabled')) {
          if (props.disabled) detectedStates.push('disabled');
        }

        if (props.open !== undefined || props.isOpen !== undefined || props.defaultOpen !== undefined) {
          typesSet.add('collapsible');
        }
      }

      // Detecta presença de hooks de estado (useState / useReducer)
      if (typeof curr.type === 'function' && curr.memoizedState !== null) {
        hasStateHooks = true;
        typesSet.add('stateful');
      }

      curr = curr.return;
      depth++;
    }
  }

  if (eventHandlers.some((h) => h === 'onClick' || h === 'onPointerDown')) {
    typesSet.add('clickable');
  }
  if (eventHandlers.some((h) => h === 'onMouseEnter' || h === 'onMouseLeave')) {
    typesSet.add('hoverable');
  }
  if (eventHandlers.some((h) => h === 'onFocus' || h === 'onBlur')) {
    typesSet.add('focusable');
  }

  // 4. Detecção de Classes Utilitárias Comportamentais (hover, focus, transition, etc.)
  const rawClassString = typeof el.className === 'string' ? el.className : '';
  const classTokens = rawClassString.split(/\s+/).filter(Boolean);
  const behavioralClasses = classTokens.filter((cls) =>
    /^(hover|focus|focus-visible|focus-within|active|disabled|data-\[|group-hover|peer-hover|group-data|aria-expanded|aria-selected):/.test(
      cls
    ) || /^(cursor-pointer|cursor-not-allowed|transition|duration-|ease-|animate-)/.test(cls)
  );

  const hasHoverClasses = behavioralClasses.some((c) => c.startsWith('hover:') || c.startsWith('group-hover:'));
  const hasFocusClasses = behavioralClasses.some((c) => c.startsWith('focus:') || c.startsWith('focus-visible:') || c.startsWith('focus-within:'));
  const hasActiveClasses = behavioralClasses.some((c) => c.startsWith('active:'));
  const hasDisabledClasses = behavioralClasses.some((c) => c.startsWith('disabled:'));
  const hasTransitionClasses = behavioralClasses.some((c) => /^(transition|duration-|ease-|animate-)/.test(c));

  if (hasHoverClasses) {
    typesSet.add('hoverable');
    if (!detectedStates.includes('hover')) detectedStates.push('hover');
  }
  if (hasFocusClasses) {
    typesSet.add('focusable');
    if (!detectedStates.includes('focus-visible')) detectedStates.push('focus-visible');
  }
  if (hasActiveClasses) {
    if (!detectedStates.includes('active')) detectedStates.push('active');
  }
  if (hasDisabledClasses) {
    if (!detectedStates.includes('disabled')) detectedStates.push('disabled');
  }
  if (hasTransitionClasses) {
    typesSet.add('animated');
  }

  // 5. Cursor e TabIndex no DOM
  const computedCursor =
    typeof el.style?.cursor === 'string' && el.style.cursor
      ? el.style.cursor
      : typeof window !== 'undefined' && typeof window.getComputedStyle === 'function'
        ? window.getComputedStyle(el)?.cursor
        : '';

  if (computedCursor === 'pointer' || behavioralClasses.includes('cursor-pointer')) {
    typesSet.add('clickable');
  }

  if (el.tabIndex !== undefined && el.tabIndex >= 0) {
    typesSet.add('focusable');
  }

  const types = Array.from(typesSet);
  const hasBehaviors =
    types.length > 0 ||
    eventHandlers.length > 0 ||
    detectedStates.length > 0 ||
    behavioralClasses.length > 0;

  const isInteractive =
    types.includes('clickable') ||
    types.includes('focusable') ||
    types.includes('toggleable') ||
    types.includes('collapsible') ||
    types.includes('form-control');

  // 6. Geração de Avisos Contextuais de Impacto no CSS (cssImpactNotes)
  const cssImpactNotes: string[] = [];

  const hoverCls = behavioralClasses.filter((c) => c.startsWith('hover:'));
  if (hoverCls.length > 0) {
    cssImpactNotes.push(
      `Possui regras de :hover (${hoverCls.slice(0, 3).join(', ')}). Ao alterar a cor de fundo ou texto base, certifique-se de harmonizar o hover para não gerar contraste incoerente.`
    );
  }

  const focusCls = behavioralClasses.filter((c) => c.startsWith('focus'));
  if (focusCls.length > 0) {
    cssImpactNotes.push(
      `Possui regras de foco (${focusCls.slice(0, 3).join(', ')}). Mantenha ou ajuste o anel de foco (ring) para conformidade de acessibilidade.`
    );
  }

  const disabledCls = behavioralClasses.filter((c) => c.startsWith('disabled:'));
  if (disabledCls.length > 0 || detectedStates.includes('disabled')) {
    cssImpactNotes.push(
      `Possui regras ou estado :disabled (${disabledCls.slice(0, 3).join(', ') || 'estado desabilitado detectado'}). Ao alterar estilos na base, certifique-se de que o estado desabilitado mantenha opacidade reduzida ou cursor apropriado.`
    );
  }

  const transitionCls = behavioralClasses.filter((c) => /^(transition|duration-|ease-)/.test(c));
  if (transitionCls.length > 0) {
    cssImpactNotes.push(
      `Possui controle de transições (${transitionCls.slice(0, 3).join(', ')}). Animações de estado coordenadas na cascata.`
    );
  }

  if (stateAttributes['data-state'] === 'open' || stateAttributes['aria-expanded'] === 'true' || (stateAttributes['data-open'] !== undefined && stateAttributes['data-open'] !== 'false')) {
    const stateLabel = stateAttributes['data-open'] ? 'data-open' : (stateAttributes['data-state'] ? 'data-state=open' : 'aria-expanded=true');
    cssImpactNotes.push(
      `Elemento atualmente no estado aberto/expandido (${stateLabel}). Modificações visuais podem refletir o estado condicional aberto em vez do container recolhido inicial.`
    );
  }

  if (stateAttributes['data-state'] === 'checked' || stateAttributes['aria-checked'] === 'true') {
    const stateLabel = stateAttributes['data-state'] ? 'data-state=checked' : 'aria-checked=true';
    cssImpactNotes.push(
      `Elemento atualmente marcado/selecionado (${stateLabel}). Mudanças de estilo podem afetar a variante ativa.`
    );
  }

  if (isInteractive && hoverCls.length === 0 && !hasTransitionClasses) {
    cssImpactNotes.push(
      `Componente interativo sem variante explícita de hover ou transição. Recomenda-se fornecer feedback tátil ou visual.`
    );
  }

  if (rscInfo.isRSC) {
    cssImpactNotes.push(
      `Componente identificado como React Server Component (RSC). Não possui hooks de estado (useState) nem aceita manipuladores de evento (onClick). Para aplicar alterações visuais, utilize props/classes estáticas no servidor ou extraia um componente filho com 'use client' caso interatividade seja necessária.`
    );
  }

  return {
    hasBehaviors,
    isInteractive,
    types,
    eventHandlers,
    detectedStates,
    stateAttributes,
    behavioralClasses,
    hasStateHooks,
    activeStateTarget: 'default',
    cssImpactNotes,
    isRSC: rscInfo.isRSC,
    renderEnv: rscInfo.renderEnv,
    rscReason: rscInfo.reason,
    componentProps,
  };
}

/**
 * Predicado leve para o ícone de comportamento no hover: verifica sinais interativos
 * sem extrair props completas, detectar RSC, montar notas de impacto CSS ou chamar getComputedStyle.
 */
export function hasQuickComponentBehaviors(el: HTMLElement): boolean {
  const tagName = el.tagName ? el.tagName.toLowerCase() : '';
  if (NATIVE_INTERACTIVE_TAGS.has(tagName)) return true;

  const hasGetAttr = typeof el.getAttribute === 'function';
  const role = hasGetAttr ? el.getAttribute('role')?.toLowerCase() || null : null;
  if (role && INTERACTIVE_ARIA_ROLES.has(role)) return true;

  if (typeof el.style?.cursor === 'string' && el.style.cursor === 'pointer') return true;
  if (typeof el.tabIndex === 'number' && el.tabIndex >= 0) return true;

  const rawClassString = typeof el.className === 'string' ? el.className : '';
  if (rawClassString) {
    const tokens = rawClassString.split(/\s+/);
    for (const cls of tokens) {
      if (
        cls &&
        (/^(hover|focus|focus-visible|focus-within|active|disabled|data-\[|group-hover|peer-hover|group-data|aria-expanded|aria-selected):/.test(
          cls
        ) ||
          /^(cursor-pointer|cursor-not-allowed|transition|duration-|ease-|animate-)/.test(cls))
      ) {
        return true;
      }
    }
  }

  if (typeof el.hasAttribute === 'function' && el.hasAttribute('disabled')) return true;
  if (hasGetAttr) {
    const quickStateAttrs = [
      'data-state',
      'data-open',
      'data-disabled',
      'aria-expanded',
      'aria-selected',
      'aria-checked',
      'aria-pressed',
      'aria-disabled',
    ];
    for (const attr of quickStateAttrs) {
      const val = el.getAttribute(attr);
      if (val !== null && val !== '') {
        if (attr === 'data-open' && val === 'false') continue;
        if (attr === 'aria-disabled' && val !== 'true') continue;
        return true;
      }
    }
  }

  const fiber = findReactFiberOnElement(el);
  if (fiber) {
    let curr: FrameworkInternal | null | undefined = fiber;
    let depth = 0;
    while (curr && depth < 3) {
      const props = curr.memoizedProps || curr.pendingProps;
      if (props && typeof props === 'object') {
        for (const handlerName of KNOWN_EVENT_HANDLERS) {
          if (typeof props[handlerName] === 'function') return true;
        }
        if (props.disabled) return true;
        if (props.open !== undefined || props.isOpen !== undefined || props.defaultOpen !== undefined) {
          return true;
        }
      }
      if (typeof curr.type === 'function' && curr.memoizedState !== null) {
        return true;
      }
      curr = curr.return;
      depth++;
    }
  }

  return false;
}
