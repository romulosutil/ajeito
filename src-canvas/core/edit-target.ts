/**
 * Ajeito — Alvo de edição do Floating HUD (lógica PURA, sem DOM nem imports).
 *
 * Problema que resolve: os controles do HUD (seletor de cor nativo, scrubbers, menus, EyeDropper...)
 * emitem eventos TARDIOS (`input` contínuo, `change` ao fechar/confirmar, promessa resolvida depois de
 * um `await`). Se o alvo da escrita for resolvido NO DISPARO a partir da seleção atual, trocar a
 * seleção no meio da edição faz o valor "infectar" o novo elemento. Aqui o alvo é um SNAPSHOT
 * capturado quando o controle nasce (render/abertura), e a escrita vai só para ele.
 *
 * Semântica de evento tardio: o controle pertence ao(s) elemento(s) capturado(s); no máximo termina de
 * gravar o valor neles (idempotente com os `input` anteriores: o store ignora valor repetido) e NUNCA
 * toca no elemento que passou a ser o selecionado. Elementos removidos do DOM são ignorados.
 *
 * Importado pelos testes via `stripTypes`: sem enums e sem parameter properties.
 */

export interface EditTargetSnapshot {
  /** Elemento primário (o que o HUD descreve) no momento da captura. */
  primary: HTMLElement | null;
  /** Seleção completa capturada (inclui o primário), sem duplicados. */
  targets: HTMLElement[];
  /** Geração do HUD (`renderEpoch`) em que o snapshot nasceu. */
  epoch: number;
  /** Aba de estado (default/hover/...) ativa no primário quando o controle foi renderizado. */
  stateTarget: string;
}

export type StyleRecorder<O = unknown> = (el: HTMLElement, prop: string, value: string, options?: O) => void;

/** Elemento utilizável como alvo: existe e não foi removido do DOM (`isConnected === false`). */
export function isEditableTarget(el: HTMLElement | null | undefined): el is HTMLElement {
  if (!el || typeof el !== 'object') return false;
  return el.isConnected !== false;
}

/** Captura o alvo de edição: cópia defensiva da seleção, sem null/duplicados; o primário sempre entra. */
export function captureEditTargets(
  primary: HTMLElement | null,
  selection: HTMLElement[] | null | undefined,
  epoch: number,
  stateTarget: string
): EditTargetSnapshot {
  const targets: HTMLElement[] = [];
  const source = selection && selection.length > 0 ? selection : primary ? [primary] : [];
  for (const el of source) {
    if (el && targets.indexOf(el) === -1) targets.push(el);
  }
  if (primary && targets.indexOf(primary) === -1) targets.unshift(primary);
  return { primary: primary || null, targets, epoch, stateTarget: stateTarget || 'default' };
}

/** `true` quando o HUD passou a descrever outra seleção (outro primário ou outro conjunto). */
export function selectionChanged(
  prevPrimary: HTMLElement | null,
  prevSelection: HTMLElement[],
  nextPrimary: HTMLElement | null,
  nextSelection: HTMLElement[]
): boolean {
  if (prevPrimary !== nextPrimary) return true;
  // Compara como CONJUNTOS (nos dois sentidos): o tamanho sozinho é enganado por duplicados
  // (ex.: [a,b,c] vs [a,a,c] têm o mesmo tamanho, mas b saiu da seleção).
  for (const el of nextSelection) {
    if (prevSelection.indexOf(el) === -1) return true;
  }
  for (const el of prevSelection) {
    if (nextSelection.indexOf(el) === -1) return true;
  }
  return false;
}

/**
 * Grava `prop: value` APENAS nos elementos do snapshot (nunca na seleção atual do HUD). Ignora
 * null/removidos do DOM sem lançar. Devolve quantos elementos receberam a escrita.
 */
export function applyStyleToTargets<O>(
  targets: HTMLElement[],
  prop: string,
  value: string,
  options: O,
  record: StyleRecorder<O>
): number {
  let written = 0;
  for (const el of targets || []) {
    if (!isEditableTarget(el)) continue;
    record(el, prop, value, options);
    written += 1;
  }
  return written;
}

/** Cor `#rgb`, `#rgba`, `#rrggbb` ou `#rrggbbaa` (o `<input type="color">` nativo sempre entrega `#rrggbb`). */
export function isValidHexColor(value: unknown): boolean {
  return typeof value === 'string' && /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(value);
}
