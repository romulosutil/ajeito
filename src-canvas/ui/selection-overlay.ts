/**
 * Ajeito — Selection Overlay & 8 Alças de Resize (Com Snap 4pt/8pt e Shift Livre)
 * Renderiza a caixa de hover, a caixa de seleção ativa estilo Figma com a pílula
 * de classificação atômica (`[Átomo] Button`), ícones SVG inline (`AjeitoIcons`),
 * cor dinâmica (Azul vs Violeta de Componente Base) e 8 alças interativas para redimensionar.
 */

import { detectComponentBehaviors, extractComponentStack } from '../core/fiber-inspector';
import { SessionStore } from '../core/session-store';
import { AjeitoIcons } from './icons';

type ResizeDirection = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export class SelectionOverlay {
  private overlayLayer: HTMLElement;
  private store: SessionStore;
  private onAfterResize?: (el: HTMLElement) => void;
  private onSelectAncestor?: (el: HTMLElement) => void;

  private hoverBox: HTMLElement;
  private hoverBadge: HTMLElement;

  private selectBox: HTMLElement;
  private selectBadge: HTMLElement;
  private dimPill: HTMLElement;

  private currentHovered: HTMLElement | null = null;
  private currentSelected: HTMLElement | null = null;
  private rafId: number | null = null;

  // Estado de arraste de redimensionamento
  private isResizing = false;
  private resizeDir: ResizeDirection | null = null;
  private startX = 0;
  private startY = 0;
  private startWidth = 0;
  private startHeight = 0;

  constructor(
    overlayLayer: HTMLElement,
    store: SessionStore,
    onAfterResize?: (el: HTMLElement) => void,
    onSelectAncestor?: (el: HTMLElement) => void
  ) {
    this.overlayLayer = overlayLayer;
    this.store = store;
    this.onAfterResize = onAfterResize;
    this.onSelectAncestor = onSelectAncestor;

    // 1. Constrói Hover Box
    this.hoverBox = document.createElement('div');
    this.hoverBox.className = 'ajeito-hover-box';
    this.hoverBadge = document.createElement('div');
    this.hoverBadge.className = 'ajeito-hover-badge';
    this.hoverBox.appendChild(this.hoverBadge);
    this.overlayLayer.appendChild(this.hoverBox);

    // 2. Constrói Selection Box + 8 Handles
    this.selectBox = document.createElement('div');
    this.selectBox.className = 'ajeito-select-box';

    this.selectBadge = document.createElement('div');
    this.selectBadge.className = 'ajeito-select-badge';
    this.selectBox.appendChild(this.selectBadge);

    this.dimPill = document.createElement('div');
    this.dimPill.className = 'ajeito-dim-pill';
    this.selectBox.appendChild(this.dimPill);

    const directions: ResizeDirection[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
    for (const dir of directions) {
      const handle = document.createElement('div');
      handle.className = `ajeito-handle ajeito-handle--${dir}`;
      handle.dataset.dir = dir;
      handle.addEventListener('mousedown', (e) => this.startResizeDrag(e, dir));
      this.selectBox.appendChild(handle);
    }

    this.overlayLayer.appendChild(this.selectBox);

    // Sincroniza posição em scroll/resize da janela
    const syncBound = () => this.scheduleSync();
    window.addEventListener('scroll', syncBound, true);
    window.addEventListener('resize', syncBound, true);
  }

  public setHoveredElement(el: HTMLElement | null): void {
    if (this.isResizing) return;
    this.currentHovered = el && el !== this.currentSelected ? el : null;
    this.scheduleSync();
  }

  public setSelectedElement(el: HTMLElement | null): void {
    this.currentSelected = el;
    if (this.currentHovered === el) {
      this.currentHovered = null;
    }
    this.scheduleSync();
  }

  public scheduleSync(): void {
    if (this.rafId !== null) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      this.renderBoxes();
    });
  }

  private renderBoxes(): void {
    // Atualiza Hover Box
    if (this.currentHovered && document.body.contains(this.currentHovered)) {
      const rect = this.currentHovered.getBoundingClientRect();
      this.hoverBox.style.display = 'block';
      this.hoverBox.style.top = `${rect.top}px`;
      this.hoverBox.style.left = `${rect.left}px`;
      this.hoverBox.style.width = `${rect.width}px`;
      this.hoverBox.style.height = `${rect.height}px`;

      const stack = extractComponentStack(this.currentHovered, 1);
      const topFrame = stack[0];
      const hoverBehavior = detectComponentBehaviors(this.currentHovered);
      const hoverBehaviorIcon = hoverBehavior.hasBehaviors ? ` ${AjeitoIcons.zap(11)}` : '';
      const label = topFrame
        ? `${topFrame.componentName} <${this.currentHovered.tagName.toLowerCase()}>${hoverBehaviorIcon}`
        : `<${this.currentHovered.tagName.toLowerCase()}>${hoverBehaviorIcon}`;
      this.hoverBadge.innerHTML = label;
    } else {
      this.hoverBox.style.display = 'none';
    }

    // Atualiza Selection Box
    if (this.currentSelected && document.body.contains(this.currentSelected)) {
      const rect = this.currentSelected.getBoundingClientRect();
      this.selectBox.style.display = 'block';
      this.selectBox.style.top = `${rect.top}px`;
      this.selectBox.style.left = `${rect.left}px`;
      this.selectBox.style.width = `${rect.width}px`;
      this.selectBox.style.height = `${rect.height}px`;

      const stack = extractComponentStack(this.currentSelected, 2);
      const primary = stack[0] || {
        componentName: `<${this.currentSelected.tagName.toLowerCase()}>`,
        atomicRole: 'atom',
        fileName: null,
      };

      const roleLabels: Record<string, string> = {
        atom: 'Átomo',
        molecule: 'Molécula',
        organism: 'Organismo',
        page: 'Página',
      };
      const roleText = roleLabels[primary.atomicRole] || 'Elemento';

      const rec = this.store.getRecordForElement(this.currentSelected);
      const isComponentScope =
        rec?.targetScope === 'component-definition' || rec?.targetScope === 'design-system-and-docs';

      // Cor Dinâmica estilo Figma: Violeta para Componente Mestre/DS e Azul para Instância
      this.selectBox.classList.toggle('ajeito-select-box--component', isComponentScope);
      this.selectBox.classList.toggle('ajeito-select-box--instance', !isComponentScope);

      const scopeIcon =
        rec?.targetScope === 'component-definition'
          ? `${AjeitoIcons.component(12)} Global`
          : rec?.targetScope === 'design-system-and-docs'
            ? `${AjeitoIcons.bookOpen(12)} DS+Docs`
            : `${AjeitoIcons.mapPin(12)} Tela`;

      const behaviorInfo = rec?.behaviorContext;
      const behaviorPill = behaviorInfo?.hasBehaviors
        ? `<span class="ajeito-behavior-pill" title="Comportamentos detectados: ${behaviorInfo.types.join(', ')}${
            behaviorInfo.detectedStates.length > 0 ? ` (${behaviorInfo.detectedStates.join(', ')})` : ''
          }">${AjeitoIcons.zap(10)} ${
            behaviorInfo.activeStateTarget !== 'default'
              ? behaviorInfo.activeStateTarget.toUpperCase()
              : behaviorInfo.types.includes('clickable')
                ? 'Interativo'
                : 'Comportamento'
          }</span>`
        : '';

      // Botão rápido para subir para o Pai direto na Badge
      const parentEl = this.currentSelected.parentElement;
      const parentBtnHtml =
        parentEl && parentEl !== document.body && parentEl !== document.documentElement
          ? `<button class="ajeito-crumb-pill" id="ajeito-badge-parent" title="Subir para container Pai (${parentEl.tagName.toLowerCase()})">${AjeitoIcons.cornerLeftUp(11)} ${parentEl.tagName.toLowerCase()}</button>`
          : '';

      this.selectBadge.innerHTML = `
        <span class="ajeito-role-pill ajeito-role-pill--${primary.atomicRole}">${roleText}</span>
        <span style="font-weight:700;">${primary.componentName}</span>
        ${behaviorPill}
        <span style="opacity:0.75;font-weight:500;display:inline-flex;align-items:center;gap:3px;">${scopeIcon}</span>
        ${parentBtnHtml}
      `;

      // Listener para o botão de subir nível
      if (parentBtnHtml) {
        this.selectBadge.querySelector('#ajeito-badge-parent')?.addEventListener('click', (e) => {
          e.stopPropagation();
          e.preventDefault();
          if (parentEl && this.onSelectAncestor) {
            this.onSelectAncestor(parentEl);
          }
        });
      }

      // Ajusta badge se o elemento estiver colado no topo da viewport
      this.selectBadge.style.top = rect.top < 32 ? '4px' : '-26px';

      this.dimPill.textContent = `${Math.round(rect.width)} × ${Math.round(rect.height)} px`;
    } else {
      this.selectBox.style.display = 'none';
    }
  }

  private startResizeDrag(e: MouseEvent, dir: ResizeDirection): void {
    if (!this.currentSelected) return;
    e.preventDefault();
    e.stopPropagation();

    this.isResizing = true;
    this.resizeDir = dir;
    this.startX = e.clientX;
    this.startY = e.clientY;

    const rect = this.currentSelected.getBoundingClientRect();
    this.startWidth = rect.width;
    this.startHeight = rect.height;

    const onMove = (moveEvt: MouseEvent) => this.handleResizeMove(moveEvt);
    const onUp = () => {
      this.isResizing = false;
      this.resizeDir = null;
      window.removeEventListener('mousemove', onMove, true);
      window.removeEventListener('mouseup', onUp, true);
      if (this.currentSelected && this.onAfterResize) {
        this.onAfterResize(this.currentSelected);
      }
    };

    window.addEventListener('mousemove', onMove, true);
    window.addEventListener('mouseup', onUp, true);
  }

  private handleResizeMove(e: MouseEvent): void {
    if (!this.isResizing || !this.currentSelected || !this.resizeDir) return;

    const dx = e.clientX - this.startX;
    const dy = e.clientY - this.startY;

    // Se o usuário segurar Shift ou estiver em modo 'exact-pixel', faz incremento de 1px livre.
    // Caso contrário ('snap-to-system'), faz Snap magnético em múltiplos de 4px!
    const isExactMode = e.shiftKey || this.store.getDesignFidelity() === 'exact-pixel';
    const snapValue = (raw: number): number => {
      const clamped = Math.max(8, Math.round(raw));
      if (isExactMode) return clamped;
      return Math.max(8, Math.round(clamped / 4) * 4);
    };

    const affectsWidth = ['e', 'ne', 'se', 'w', 'nw', 'sw'].includes(this.resizeDir);
    const affectsHeight = ['s', 'se', 'sw', 'n', 'ne', 'nw'].includes(this.resizeDir);

    if (affectsWidth) {
      const signX = this.resizeDir.includes('w') ? -1 : 1;
      const newW = snapValue(this.startWidth + dx * signX);
      this.store.recordStyleChange(this.currentSelected, 'width', `${newW}px`, {
        actionType: 'resized',
        exactValueRequested: isExactMode,
      });
    }

    if (affectsHeight) {
      const signY = this.resizeDir.includes('n') ? -1 : 1;
      const newH = snapValue(this.startHeight + dy * signY);
      this.store.recordStyleChange(this.currentSelected, 'height', `${newH}px`, {
        actionType: 'resized',
        exactValueRequested: isExactMode,
      });
    }

    this.scheduleSync();
  }
}
