/**
 * Ajeito — Floating HUD: scrubber
 * Arraste infinito no prefixo do field (Pointer Lock API) com aceleração por teclas modificadoras.
 */

import { isEditableTarget } from '../../core/edit-target';
import { bindDragStart, listenForDrag } from '../../core/drag-input';
import { getScrubberMinValue } from './hud-helpers';
import type { HudBindContext } from './hud-helpers';
import type { FloatingHUD } from '../floating-hud';

/** Fields numéricos com scrubber (Pointer Lock, Shift/Ctrl/Alt) e digitação direta. */
export function bindScrubberFields(this: FloatingHUD, b: HudBindContext): void {
  const { ctx, isLive, edit } = b;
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
          const current = parseFloat(window.getComputedStyle(ctx.primary)[cssProp as keyof CSSStyleDeclaration] as string);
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
    bindDragStart(label, (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.activeScrub?.cancel();

      const initialVal = parseFloat(input.value) || 0;
      const undoDepth = this.store.getUndoCount();
      let virtualVal = initialVal;
      let lastApplied = initialVal;
      let lastClientX = e.clientX;
      let isDragging = true;
      let hadPointerLock = false;
      const usePointerLock = e.pointerId === undefined;

      // No mouse, mantém o arraste infinito. Toque/caneta usam o deslocamento na tela.
      if (usePointerLock) {
        try {
          const lockPromise = label.requestPointerLock?.() as Promise<void> | undefined;
          if (lockPromise && typeof lockPromise.catch === 'function') {
            lockPromise.catch(() => {});
          }
        } catch {
          // O arraste comum continua quando o navegador recusa o Pointer Lock.
        }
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
        if (usePointerLock && typeof moveEvt.movementX === 'number' &&
          !Number.isNaN(moveEvt.movementX) && moveEvt.movementX !== 0) {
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

        stopTrackingDrag();
        document.removeEventListener('pointerlockchange', onLockChange);
        window.removeEventListener('keydown', onKeyDown, true);

        const rootNode = label.getRootNode() as Document | ShadowRoot;
        const isLocked = usePointerLock && (document.pointerLockElement === label ||
          (rootNode && rootNode.pointerLockElement === label) ||
          Boolean(document.pointerLockElement));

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
      const scrubHandle = { cancel: () => {
        cleanupDrag(false);
        this.store.rollbackToUndoDepth(undoDepth);
        this.onUpdateOverlay();
        if (isLive()) this.renderContent();
      } };
      this.activeScrub = scrubHandle;

      const onLockChange = () => {
        const rootNode = label.getRootNode() as Document | ShadowRoot;
        const currentLock = (rootNode && rootNode.pointerLockElement) || document.pointerLockElement;
        if (currentLock) hadPointerLock = true;
        else if (hadPointerLock && isDragging) scrubHandle.cancel();
      };

      const onKeyDown = (keyEvt: KeyboardEvent) => {
        if (keyEvt.key === 'Escape' && !keyEvt.isComposing) {
          keyEvt.preventDefault();
          scrubHandle.cancel();
        }
      };

      const stopTrackingDrag = listenForDrag(e.pointerId, onMove, (upEvent) => {
        if (upEvent) cleanupDrag();
        else scrubHandle.cancel();
      });
      if (usePointerLock) document.addEventListener('pointerlockchange', onLockChange);
      window.addEventListener('keydown', onKeyDown, true);
    });
  };

  bindScrubberField('#ajeito-scrubber-padding', '#ajeito-input-padding', 'padding', 4);
  bindScrubberField('#ajeito-scrubber-padding-top', '#ajeito-input-padding-top', 'paddingTop', 4);
  bindScrubberField('#ajeito-scrubber-padding-right', '#ajeito-input-padding-right', 'paddingRight', 4);
  bindScrubberField('#ajeito-scrubber-padding-bottom', '#ajeito-input-padding-bottom', 'paddingBottom', 4);
  bindScrubberField('#ajeito-scrubber-padding-left', '#ajeito-input-padding-left', 'paddingLeft', 4);
  bindScrubberField('#ajeito-scrubber-radius', '#ajeito-input-radius', 'borderRadius', 2);
  bindScrubberField('#ajeito-scrubber-radius-tl', '#ajeito-input-radius-tl', 'borderTopLeftRadius', 2);
  bindScrubberField('#ajeito-scrubber-radius-tr', '#ajeito-input-radius-tr', 'borderTopRightRadius', 2);
  bindScrubberField('#ajeito-scrubber-radius-br', '#ajeito-input-radius-br', 'borderBottomRightRadius', 2);
  bindScrubberField('#ajeito-scrubber-radius-bl', '#ajeito-input-radius-bl', 'borderBottomLeftRadius', 2);
  bindScrubberField('#ajeito-scrubber-gap', '#ajeito-input-gap', 'gap', 4);
  bindScrubberField('#ajeito-scrubber-font-size', '#ajeito-input-font-size', 'fontSize', 2);
  bindScrubberField('#ajeito-scrubber-border-width', '#ajeito-input-border-width', 'borderWidth', 1);
}
