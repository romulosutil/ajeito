/**
 * Ajeito — Alças Acessíveis de Canvas (WCAG 2.2 SC 2.1.1, 2.5.7, 4.1.2)
 * Estende `drag-input.ts` para equipar alças de redimensionamento, raio, padding e
 * movimentação com foco por teclado (`tabindex="0"`), semântica ARIA (`role="slider"` /
 * `<button>`), atalhos de setas (`Shift` precisão, `Alt` desacoplamento/simetria) e
 * anúncios com debounce para leitores de tela.
 */

import { bindDragStart, type DragStartEvent } from './drag-input';

export const ACCESSIBLE_HANDLE_ATTR = 'data-ajeito-accessible-handle';

export interface AccessibleSliderConfig {
  label: string;
  min: number;
  max: number;
  value: number;
  valueText?: string;
  orientation?: 'horizontal' | 'vertical';
  onDragStart?: (event: DragStartEvent) => void;
  /** Chamado nas setas: `delta` é +1 (ArrowUp/ArrowRight) ou -1 (ArrowDown/ArrowLeft). */
  onStep?: (delta: -1 | 1, event: KeyboardEvent) => void;
  /** Alternativa 2D para alças de canto/borda: `dx` e `dy` em {-1, 0, 1}. */
  onArrow?: (dx: -1 | 0 | 1, dy: -1 | 0 | 1, event: KeyboardEvent) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
}

export interface AccessibleButtonHandleConfig {
  label: string;
  onDragStart?: (event: DragStartEvent) => void;
  onActivate?: (event: Event) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
}

/** Verifica se o evento de teclado originou em uma alça acessível do canvas. */
export function isAccessibleHandleTarget(e: Event): boolean {
  if (typeof e.composedPath === 'function') {
    for (const node of e.composedPath()) {
      if (node instanceof HTMLElement && node.hasAttribute(ACCESSIBLE_HANDLE_ATTR)) {
        return true;
      }
    }
  }
  const target = e.target as HTMLElement | null;
  return Boolean(target && typeof target.closest === 'function' && target.closest(`[${ACCESSIBLE_HANDLE_ATTR}]`));
}

/** Atualiza atributos ARIA de valor de um slider sem recriar o nó DOM (preserva o foco). */
export function updateAccessibleSliderValue(
  element: HTMLElement,
  value: number,
  valueText: string,
  max?: number,
  min?: number,
): void {
  const rounded = Math.round(value);
  element.setAttribute('aria-valuenow', String(rounded));
  element.setAttribute('aria-valuetext', valueText);
  if (typeof max === 'number' && Number.isFinite(max)) {
    element.setAttribute('aria-valuemax', String(Math.round(max)));
  }
  if (typeof min === 'number' && Number.isFinite(min)) {
    element.setAttribute('aria-valuemin', String(Math.round(min)));
  }
}

/**
 * Configura uma alça de canvas como `role="slider"` focável por teclado e operável
 * por ponteiro (reutilizando `bindDragStart`) e teclas de seta.
 */
export function bindAccessibleSliderHandle(
  element: HTMLElement,
  config: AccessibleSliderConfig,
): void {
  element.setAttribute('tabindex', '0');
  element.setAttribute('role', 'slider');
  element.setAttribute('aria-label', config.label);
  element.setAttribute('aria-valuemin', String(Math.round(config.min)));
  element.setAttribute('aria-valuemax', String(Math.round(config.max)));
  element.setAttribute('aria-valuenow', String(Math.round(config.value)));
  element.setAttribute('aria-valuetext', config.valueText ?? `${Math.round(config.value)}px`);
  if (config.orientation) {
    element.setAttribute('aria-orientation', config.orientation);
  }
  element.setAttribute(ACCESSIBLE_HANDLE_ATTR, 'slider');

  if (config.onDragStart) {
    bindDragStart(element, config.onDragStart);
  }

  element.addEventListener('keydown', (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey) return;
    let dx: -1 | 0 | 1 = 0;
    let dy: -1 | 0 | 1 = 0;
    let delta: -1 | 1 | 0 = 0;

    if (event.key === 'ArrowRight') { dx = 1; delta = 1; }
    else if (event.key === 'ArrowLeft') { dx = -1; delta = -1; }
    else if (event.key === 'ArrowUp') { dy = -1; delta = 1; }
    else if (event.key === 'ArrowDown') { dy = 1; delta = -1; }

    if (delta !== 0) {
      event.preventDefault();
      event.stopPropagation();
      if (config.onArrow) {
        config.onArrow(dx, dy, event);
      } else if (config.onStep) {
        config.onStep(delta, event);
      }
      return;
    }

    config.onKeyDown?.(event);
  });
}

/**
 * Configura uma alça de botão nativo (`<button type="button">`) com suporte a arraste
 * por ponteiro sem perder a ativação por clique único ou teclado (Enter/Space).
 */
export function bindAccessibleButtonHandle(
  element: HTMLButtonElement,
  config: AccessibleButtonHandleConfig,
): void {
  element.type = 'button';
  element.setAttribute('aria-label', config.label);
  element.setAttribute(ACCESSIBLE_HANDLE_ATTR, 'button');

  if (config.onDragStart) {
    bindDragStart(element, config.onDragStart);
  }
  if (config.onActivate) {
    element.addEventListener('click', (event) => {
      config.onActivate?.(event);
    });
  }
  if (config.onKeyDown) {
    element.addEventListener('keydown', (event) => {
      config.onKeyDown?.(event);
    });
  }
}

/**
 * Cria um anunciador com debounce para a live region (`ShadowHost.showToast`),
 * evitando fila de leitura quando o usuário segura uma seta repetidamente.
 */
export function createDebouncedAnnouncer(
  announce?: (message: string) => void,
  delayMs = 220,
): (message: string) => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return (message: string) => {
    if (!announce) return;
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      announce(message);
    }, delayMs);
  };
}

/** Calcula os índices (from, to) para reordenar `el` entre irmãos no pai, ou null se fora dos limites. */
export function findSiblingReorderIndices(
  el: HTMLElement | null,
  delta: -1 | 1,
): { parent: HTMLElement; from: number; to: number } | null {
  const parent = el?.parentElement;
  if (!el || !parent || parent === document.body || parent === document.documentElement) return null;
  const siblings = Array.from(parent.children).filter((c): c is HTMLElement => c instanceof HTMLElement);
  const from = siblings.indexOf(el);
  const to = from + delta;
  return from >= 0 && to >= 0 && to < siblings.length ? { parent, from, to } : null;
}
