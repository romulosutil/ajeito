/**
 * Ajeito — Gesto de ponteiro (press / arraste / clique), lógica PURA sem DOM.
 *
 * Regras (estilo Figma):
 * - Pressionar sobre o elemento selecionado (ou um filho dele) e mover >= 6px => ARRASTAR o
 *   selecionado, sem perder a seleção.
 * - Pressionar e soltar sem mover (< 6px) => CLIQUE: promove a seleção ao container pai.
 * - 2º pointerdown em até 450ms no mesmo alvo => início de duplo clique: seleciona o alvo,
 *   nunca promove (senão a edição inline abriria no container).
 * - Shift / multi-seleção => só seleção, nunca arraste.
 * - contenteditable => ignorado (a seleção de texto pertence ao navegador).
 *
 * Este módulo é importado pelos testes via `module.stripTypeScriptTypes`: sem enums e sem
 * parameter properties; só funções e constantes.
 */

/** Distância mínima (px, hipotenusa) para um press virar arraste. */
export const PRESS_DRAG_THRESHOLD_PX = 6;

/** Janela (ms) entre dois pointerdown no mesmo alvo para contar como duplo clique. */
export const DOUBLE_PRESS_WINDOW_MS = 450;

export interface PressDownInput {
  button: number;
  insideUI: boolean;
  editable: boolean;
  shift: boolean;
  multi: boolean;
  doubleSequence: boolean;
  hasSelected: boolean;
  targetInsideSelected: boolean;
}

/**
 * - 'ignore': não é conosco (botão secundário, UI do Ajeito, contenteditable).
 * - 'select': seleciona o alvo; não há promoção ao pai.
 * - 'press-selected': press sobre o selecionado/filho; promoção ao pai e arraste ficam pendentes
 *   até saber se o usuário moveu o ponteiro.
 */
export type PressDownDecision = 'ignore' | 'select' | 'press-selected';

export function classifyPressDown(input: PressDownInput): PressDownDecision {
  if (input.button !== 0 || input.insideUI || input.editable) return 'ignore';
  if (input.shift || input.multi) return 'select';
  if (input.doubleSequence) return 'select';
  if (input.hasSelected && input.targetInsideSelected) return 'press-selected';
  return 'select';
}

export interface PressPoints {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  threshold?: number;
}

/** Resultado de um press ao soltar: 'drag' (moveu >= limiar) ou 'promote' (clique simples). */
export type PressOutcome = 'drag' | 'promote';

export function resolvePressOutcome(points: PressPoints): PressOutcome {
  const threshold = points.threshold === undefined ? PRESS_DRAG_THRESHOLD_PX : points.threshold;
  const moved = Math.hypot(points.endX - points.startX, points.endY - points.startY);
  // moved > 0: com limiar 0 (ou negativo), um press sem movimento algum continua sendo clique.
  return moved > 0 && moved >= threshold ? 'drag' : 'promote';
}

export interface PreviousPress {
  time: number;
  target: unknown;
}

/** 2º pointerdown rápido (0 <= diff <= 450ms) no mesmo alvo = início de duplo clique. Relógio retrocedendo não conta. */
export function isDoublePress(previous: PreviousPress | null, now: number, target: unknown): boolean {
  if (!previous || previous.target !== target) return false;
  const diff = now - previous.time;
  return diff >= 0 && diff <= DOUBLE_PRESS_WINDOW_MS;
}

export interface DragStartInput {
  button: number;
  hasSelected: boolean;
  insideUI: boolean;
  editable: boolean;
  shift: boolean;
  multi: boolean;
  hasParent?: boolean;
}

/** O arraste só começa com botão primário, fora da UI, sem edição, sem Shift/multi e com pai. */
export function shouldStartDrag(input: DragStartInput): boolean {
  if (input.button !== 0 || input.insideUI || input.editable) return false;
  if (input.shift || input.multi) return false;
  if (!input.hasSelected) return false;
  return input.hasParent !== false;
}
