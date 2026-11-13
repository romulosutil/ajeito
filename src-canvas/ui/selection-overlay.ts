/**
 * Ajeito — Selection Overlay & 8 Alças de Resize (Com Snap 4pt/8pt e Shift Livre)
 * Renderiza a caixa de hover, a caixa de seleção ativa estilo Figma com a pílula
 * de classificação atômica (`[Átomo] Button`), ícones SVG inline (`AjeitoIcons`),
 * cor dinâmica (Azul vs Violeta de Componente Base) e 8 alças interativas para redimensionar.
 */

import { detectComponentBehaviors, extractComponentStack } from '../core/fiber-inspector';
import { SessionStore } from '../core/session-store';
import { AjeitoIcons } from './icons';
import { escapeHtmlLabel } from './html-escape';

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
  private multiBadge: HTMLElement;
  private secondarySelectBoxes: HTMLElement[] = [];

  private currentHovered: HTMLElement | null = null;
  private currentSelected: HTMLElement | null = null;
  private currentSelectedList: HTMLElement[] = [];
  private rafId: number | null = null;

  // Estado de arraste de redimensionamento
  private isResizing = false;
  private resizeDir: ResizeDirection | null = null;
  private startX = 0;
  private startY = 0;
  private startWidth = 0;
  private startHeight = 0;

  // Trava de proporção (Aspect Ratio Lock)
  private isAspectRatioLocked = false;
  private initialAspectRatio = 1;

  // Estado inicial para compensação de âncora nos eixos O/N
  private startMarginLeft = 0;
  private startMarginTop = 0;
  private startLeft = 0;
  private startTop = 0;
  private isPositionedAbsolute = false;
  private hasExplicitLeft = false;
  private hasExplicitTop = false;

  // Contexto de container CSS Grid
  private isGridParent = false;
  private gridColCount = 1;
  private gridColTrackWidth = 0;
  private gridColGap = 0;
  private gridRowCount = 1;
  private gridRowTrackHeight = 0;
  private gridRowGap = 0;

  // Metadados visuais de feedback durante o arraste
  private activeAnchorCompX = 0;
  private activeAnchorCompY = 0;
  private activeColSpan = 1;
  private activeRowSpan = 1;
  private activeResponsiveWarning: string | null = null;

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

    // 3. Constrói Badge de Resumo de Multi-seleção
    this.multiBadge = document.createElement('div');
    this.multiBadge.className = 'ajeito-multi-badge';
    this.multiBadge.style.display = 'none';
    this.overlayLayer.appendChild(this.multiBadge);

    // Sincroniza posição em scroll/resize da janela
    const syncBound = () => this.scheduleSync();
    window.addEventListener('scroll', syncBound, true);
    window.addEventListener('resize', syncBound, true);
  }

  public setHoveredElement(el: HTMLElement | null): void {
    if (this.isResizing) return;
    this.currentHovered = el && el !== this.currentSelected && !this.currentSelectedList.includes(el) ? el : null;
    this.scheduleSync();
  }

  public setSelectedElement(el: HTMLElement | null, allSelected?: HTMLElement[]): void {
    this.currentSelected = el;
    this.currentSelectedList = allSelected && allSelected.length > 0 ? [...allSelected] : (el ? [el] : []);
    if (this.currentHovered && this.currentSelectedList.includes(this.currentHovered)) {
      this.currentHovered = null;
    }
    this.scheduleSync();
  }

  public setSelectedElements(allSelected: HTMLElement[], primary: HTMLElement | null = null): void {
    this.currentSelectedList = [...allSelected];
    this.currentSelected = primary || allSelected[allSelected.length - 1] || null;
    if (this.currentHovered && this.currentSelectedList.includes(this.currentHovered)) {
      this.currentHovered = null;
    }
    this.scheduleSync();
  }

  public toggleAspectRatioLock(): boolean {
    this.isAspectRatioLocked = !this.isAspectRatioLocked;
    if (this.currentSelected) {
      this.store.recordAspectRatioLocked(this.currentSelected, this.isAspectRatioLocked);
    }
    this.scheduleSync();
    return this.isAspectRatioLocked;
  }

  public setAspectRatioLocked(locked: boolean): void {
    this.isAspectRatioLocked = locked;
    if (this.currentSelected) {
      this.store.recordAspectRatioLocked(this.currentSelected, locked);
    }
    this.scheduleSync();
  }

  public isAspectLocked(): boolean {
    return this.isAspectRatioLocked;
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
        ? `${escapeHtmlLabel(topFrame.componentName)} &lt;${this.currentHovered.tagName.toLowerCase()}&gt;${hoverBehaviorIcon}`
        : `&lt;${this.currentHovered.tagName.toLowerCase()}&gt;${hoverBehaviorIcon}`;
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

      const rscPill = primary.isServerComponent
        ? `<span class="ajeito-rsc-pill ajeito-rsc-pill--server" title="${String(primary.rscReason || 'React Server Component (RSC)').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)}">RSC</span>`
        : '';

      this.selectBadge.innerHTML = `
        <span class="ajeito-role-pill ajeito-role-pill--${primary.atomicRole}">${roleText}</span>
        ${rscPill}
        <span style="font-weight:700;">${escapeHtmlLabel(primary.componentName)}</span>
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

      const widthPx = Math.round(rect.width);
      const heightPx = Math.round(rect.height);

      let gridBadge = '';
      if (this.isGridParent && this.gridColCount > 1) {
        const spanText = this.activeColSpan >= this.gridColCount ? 'full' : `${this.activeColSpan}`;
        gridBadge = `<span class="ajeito-dim-badge" title="CSS Grid: ${this.gridColCount} colunas">${AjeitoIcons.grid(10)} col-${spanText}/${this.gridColCount}</span>`;
      }

      let guardBadge = '';
      if (this.activeResponsiveWarning) {
        guardBadge = `<span class="ajeito-dim-badge" style="color:#fde047;" title="Guard Responsivo: largura > 340px adaptada">${this.activeResponsiveWarning}</span>`;
      } else if (primary.atomicRole !== 'atom' && (this.isResizing || rec?.geometryDiff?.height?.responsiveGuard)) {
        guardBadge = `<span class="ajeito-dim-badge" title="Guard de Altura: min-height seguro">min-h</span>`;
      }

      let anchorBadge = '';
      if (this.isResizing && (this.activeAnchorCompX !== 0 || this.activeAnchorCompY !== 0)) {
        const axes =
          this.activeAnchorCompX !== 0 && this.activeAnchorCompY !== 0
            ? 'ON'
            : this.activeAnchorCompX !== 0
              ? 'O'
              : 'N';
        anchorBadge = `<span class="ajeito-dim-badge" style="color:#93c5fd;" title="Compensação de âncora ativa">⚓ ${axes}</span>`;
      }

      let nudgeBadge = '';
      const nudge = rec?.geometryDiff?.nudgeOffset;
      if (nudge) {
        if (nudge.layoutTranslation === 'auto-margin') {
          nudgeBadge = `<span class="ajeito-dim-badge" style="color:#c084fc;" title="Nudge traduzido para Auto-Margin: ${nudge.suggestedCss}">${nudge.suggestedCss}</span>`;
        } else if (nudge.layoutTranslation === 'gap') {
          nudgeBadge = `<span class="ajeito-dim-badge" style="color:#38bdf8;" title="Nudge traduzido para Gap no container pai: ${nudge.suggestedCss}">${nudge.suggestedCss}</span>`;
        } else if (nudge.suggestedCss) {
          nudgeBadge = `<span class="ajeito-dim-badge" title="Nudge de margem: ${nudge.suggestedCss}">${nudge.suggestedCss}</span>`;
        }
      }

      const lockIcon = this.isAspectRatioLocked ? AjeitoIcons.lock(10) : AjeitoIcons.unlock(10);
      const lockTitle = this.isAspectRatioLocked
        ? 'Trava de proporção ativa (Clique para destravar)'
        : 'Travar proporção de redimensionamento';
      const lockBtnClass = `ajeito-ratio-lock-btn ${
        this.isAspectRatioLocked ? 'ajeito-ratio-lock-btn--active' : ''
      }`;
      const lockButtonHtml = `<button class="${lockBtnClass}" id="ajeito-btn-ratio-lock" title="${lockTitle}">${lockIcon}</button>`;

      this.dimPill.innerHTML = `<span>${widthPx} × ${heightPx} px</span> ${lockButtonHtml} ${gridBadge} ${guardBadge} ${anchorBadge} ${nudgeBadge}`;

      this.dimPill.querySelector('#ajeito-btn-ratio-lock')?.addEventListener('click', (ev) => {
        ev.stopPropagation();
        ev.preventDefault();
        this.toggleAspectRatioLock();
      });
    } else {
      this.selectBox.style.display = 'none';
    }

    // 3. Renderiza Caixas Secundárias e Badge de Multi-seleção
    const isMulti = this.currentSelectedList.length > 1;
    if (isMulti) {
      const validSecondary = this.currentSelectedList.filter(
        (el) => el !== this.currentSelected && document.body.contains(el)
      );

      // Garante que existam caixas secundárias suficientes
      while (this.secondarySelectBoxes.length < validSecondary.length) {
        const box = document.createElement('div');
        box.className = 'ajeito-select-box ajeito-select-box--secondary';
        const badge = document.createElement('div');
        badge.className = 'ajeito-select-badge';
        box.appendChild(badge);
        this.overlayLayer.appendChild(box);
        this.secondarySelectBoxes.push(box);
      }

      // Posiciona as caixas secundárias
      validSecondary.forEach((secEl, idx) => {
        const secBox = this.secondarySelectBoxes[idx];
        const secRect = secEl.getBoundingClientRect();
        secBox.style.display = 'block';
        secBox.style.top = `${secRect.top}px`;
        secBox.style.left = `${secRect.left}px`;
        secBox.style.width = `${secRect.width}px`;
        secBox.style.height = `${secRect.height}px`;

        const badge = secBox.querySelector('.ajeito-select-badge') as HTMLElement | null;
        if (badge) {
          badge.textContent = `<${secEl.tagName.toLowerCase()}>`;
        }
      });

      // Esconde caixas secundárias excedentes
      for (let i = validSecondary.length; i < this.secondarySelectBoxes.length; i++) {
        this.secondarySelectBoxes[i].style.display = 'none';
      }

      // Atualiza Badge Geral de Multi-seleção
      const allValid = this.currentSelectedList.filter((el) => document.body.contains(el));
      if (allValid.length > 1) {
        let minTop = Infinity;
        let minLeft = Infinity;
        for (const el of allValid) {
          const r = el.getBoundingClientRect();
          if (r.top < minTop) minTop = r.top;
          if (r.left < minLeft) minLeft = r.left;
        }

        this.multiBadge.style.display = 'inline-flex';
        this.multiBadge.style.top = `${Math.max(8, minTop - 28)}px`;
        this.multiBadge.style.left = `${Math.max(8, minLeft)}px`;
        this.multiBadge.innerHTML = `${AjeitoIcons.layers(12)} Multi-seleção: ${allValid.length} elementos`;
      } else {
        this.multiBadge.style.display = 'none';
      }
    } else {
      for (const box of this.secondarySelectBoxes) {
        box.style.display = 'none';
      }
      this.multiBadge.style.display = 'none';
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

    const el = this.currentSelected;
    const rect = el.getBoundingClientRect();
    this.startWidth = rect.width;
    this.startHeight = rect.height;
    this.initialAspectRatio =
      rect.width > 0 && rect.height > 0 ? rect.width / rect.height : 1;

    // 1. Inspeciona CSS Computed para compensação de âncora nos eixos O/N
    const computed = window.getComputedStyle(el);
    this.startMarginLeft = parseFloat(computed.marginLeft || '0') || 0;
    this.startMarginTop = parseFloat(computed.marginTop || '0') || 0;
    this.startLeft = parseFloat(computed.left || '0') || 0;
    this.startTop = parseFloat(computed.top || '0') || 0;
    this.isPositionedAbsolute =
      computed.position === 'absolute' || computed.position === 'fixed';
    this.hasExplicitLeft = computed.left !== 'auto';
    this.hasExplicitTop = computed.top !== 'auto';
    this.activeAnchorCompX = 0;
    this.activeAnchorCompY = 0;
    this.activeResponsiveWarning = null;

    // 2. Inspeciona se o container pai é CSS Grid para suporte a col-span / row-span
    const parent = el.parentElement;
    const parentComputed = parent ? window.getComputedStyle(parent) : null;
    this.isGridParent = parentComputed ? parentComputed.display.includes('grid') : false;

    if (this.isGridParent && parentComputed && parent) {
      const templateCols = parentComputed.gridTemplateColumns;
      const colTracks = templateCols ? templateCols.split(/\s+/).filter(Boolean) : [];
      this.gridColCount = Math.max(1, colTracks.length);
      this.gridColGap =
        parseFloat(parentComputed.columnGap || parentComputed.gap || '0') || 0;

      const parentWidth = parent.getBoundingClientRect().width;
      const parsedColTrack = colTracks[0] ? parseFloat(colTracks[0]) : 0;
      this.gridColTrackWidth =
        parsedColTrack > 0
          ? parsedColTrack
          : (parentWidth - this.gridColGap * (this.gridColCount - 1)) / this.gridColCount;

      const templateRows = parentComputed.gridTemplateRows;
      const rowTracks = templateRows ? templateRows.split(/\s+/).filter(Boolean) : [];
      this.gridRowCount = Math.max(1, rowTracks.length);
      this.gridRowGap =
        parseFloat(parentComputed.rowGap || parentComputed.gap || '0') || 0;
      const parsedRowTrack = rowTracks[0] ? parseFloat(rowTracks[0]) : 0;
      this.gridRowTrackHeight = parsedRowTrack > 0 ? parsedRowTrack : 40;
    } else {
      this.gridColCount = 1;
      this.gridRowCount = 1;
    }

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

    const el = this.currentSelected;
    const dx = e.clientX - this.startX;
    const dy = e.clientY - this.startY;

    // Modos de fidelidade e proporção
    const isShiftHeld = e.shiftKey;
    const isAltHeld = e.altKey;
    const isExactFidelity = this.store.getDesignFidelity() === 'exact-pixel';
    const isExactMode = isAltHeld || isExactFidelity;

    // Trava de proporção: ativada pelo botão toggle do HUD/dimPill OU pela tecla Shift
    const isProportional = this.isAspectRatioLocked || isShiftHeld;

    const snapValue = (raw: number): number => {
      const clamped = Math.max(16, Math.round(raw));
      if (isExactMode) return clamped;
      return Math.max(16, Math.round(clamped / 4) * 4);
    };

    const affectsWidth = ['e', 'ne', 'se', 'w', 'nw', 'sw'].includes(this.resizeDir);
    const affectsHeight = ['s', 'se', 'sw', 'n', 'ne', 'nw'].includes(this.resizeDir);
    const isCorner = ['nw', 'ne', 'se', 'sw'].includes(this.resizeDir);

    const signX = this.resizeDir.includes('w') ? -1 : 1;
    const signY = this.resizeDir.includes('n') ? -1 : 1;

    let targetW = this.startWidth;
    let targetH = this.startHeight;

    // 1. CÁLCULO BASE DAS DIMENSÕES (COM TRAVA DE PROPORÇÃO)
    if (isProportional) {
      this.store.recordAspectRatioLocked(el, true);
      if (isCorner) {
        const rawDeltaX = dx * signX;
        const rawDeltaY = dy * signY;
        if (Math.abs(rawDeltaX) >= Math.abs(rawDeltaY * this.initialAspectRatio)) {
          targetW = snapValue(this.startWidth + rawDeltaX);
          targetH = snapValue(targetW / this.initialAspectRatio);
        } else {
          targetH = snapValue(this.startHeight + rawDeltaY);
          targetW = snapValue(targetH * this.initialAspectRatio);
        }
      } else if (affectsWidth) {
        targetW = snapValue(this.startWidth + dx * signX);
        targetH = snapValue(targetW / this.initialAspectRatio);
      } else if (affectsHeight) {
        targetH = snapValue(this.startHeight + dy * signY);
        targetW = snapValue(targetH * this.initialAspectRatio);
      }
    } else {
      if (affectsWidth) {
        targetW = snapValue(this.startWidth + dx * signX);
      }
      if (affectsHeight) {
        targetH = snapValue(this.startHeight + dy * signY);
      }
    }

    // 2. GUARDS RESPONSIVOS (Anti-Overflow, Viewport Clamping & Papel Atômico)
    const maxSafeViewportW = Math.max(200, window.innerWidth - 16);
    targetW = Math.min(targetW, maxSafeViewportW);
    targetH = Math.max(16, targetH);

    const stack = extractComponentStack(el, 1);
    const primaryRole = stack[0]?.atomicRole || 'atom';

    this.activeResponsiveWarning = null;
    if (targetW > 340 && primaryRole !== 'atom') {
      this.activeResponsiveWarning = 'max-w guard';
    }

    // 3. SUPORTE A CSS GRID (col-span-* e row-span-*)
    if (this.isGridParent && this.gridColCount > 1 && !isExactMode && affectsWidth) {
      const effectiveTrack = Math.max(20, this.gridColTrackWidth + this.gridColGap);
      const spanCols = Math.min(
        this.gridColCount,
        Math.max(1, Math.round((targetW + this.gridColGap / 2) / effectiveTrack))
      );
      this.activeColSpan = spanCols;

      this.store.recordGridSpan(el, 'column', spanCols, this.gridColCount, {
        exactValueRequested: false,
      });

      // Limpa inline width fixo para não concorrer com as colunas do Grid
      el.style.width = '';

      // Se houver redimensionamento vertical associado em grid
      if (affectsHeight || isProportional) {
        if (this.gridRowCount > 1) {
          const effectiveRowTrack = Math.max(20, this.gridRowTrackHeight + this.gridRowGap);
          const spanRows = Math.min(
            this.gridRowCount,
            Math.max(1, Math.round((targetH + this.gridRowGap / 2) / effectiveRowTrack))
          );
          this.activeRowSpan = spanRows;
          this.store.recordGridSpan(el, 'row', spanRows, this.gridRowCount, {
            exactValueRequested: false,
          });
          el.style.height = '';
        } else {
          // Altura convencional com minHeight guard em moléculas/organismos
          const heightProp = primaryRole === 'atom' ? 'height' : 'minHeight';
          this.store.recordStyleChange(el, heightProp, `${targetH}px`, {
            actionType: 'resized',
            exactValueRequested: isExactMode,
          });
        }
      }
    } else {
      // Redimensionamento convencional (Flexbox, Block, ou Grid com fidelidade exata)
      if (affectsWidth || isProportional) {
        this.store.recordStyleChange(el, 'width', `${targetW}px`, {
          actionType: 'resized',
          exactValueRequested: isExactMode,
        });
      }

      if (affectsHeight || isProportional) {
        // Regra de Ouro: Moléculas, Organismos e Páginas usam minHeight para prevenir corte de conteúdo
        const heightProp = primaryRole === 'atom' ? 'height' : 'minHeight';
        this.store.recordStyleChange(el, heightProp, `${targetH}px`, {
          actionType: 'resized',
          exactValueRequested: isExactMode,
        });
      }
    }

    // 4. COMPENSAÇÃO DE ÂNCORA NOS EIXOS O/N (Oeste / Norte)
    // Garante que ao puxar alças Oeste (w, nw, sw) ou Norte (n, nw, ne),
    // o lado oposto permaneça matematicamente fixo na tela.
    const compensatedAxes: ('west' | 'north')[] = [];
    let deltaXCompensation = 0;
    let deltaYCompensation = 0;

    // Eixo Oeste (W): o lado Leste (East) deve permanecer ancorado
    if (this.resizeDir.includes('w')) {
      const deltaW = targetW - this.startWidth;
      deltaXCompensation = -deltaW;
      compensatedAxes.push('west');

      if (this.isPositionedAbsolute && this.hasExplicitLeft) {
        const nextLeft = Math.round(this.startLeft - deltaW);
        this.store.recordStyleChange(el, 'left', `${nextLeft}px`, {
          actionType: 'resized',
          exactValueRequested: isExactMode,
          anchorCompensated: true,
        });
      } else {
        const nextMarginLeft = Math.round(this.startMarginLeft - deltaW);
        this.store.recordStyleChange(el, 'marginLeft', `${nextMarginLeft}px`, {
          actionType: 'resized',
          exactValueRequested: isExactMode,
          anchorCompensated: true,
        });
      }
    }

    // Eixo Norte (N): o lado Sul (South) deve permanecer ancorado
    if (this.resizeDir.includes('n')) {
      const deltaH = targetH - this.startHeight;
      deltaYCompensation = -deltaH;
      compensatedAxes.push('north');

      if (this.isPositionedAbsolute && this.hasExplicitTop) {
        const nextTop = Math.round(this.startTop - deltaH);
        this.store.recordStyleChange(el, 'top', `${nextTop}px`, {
          actionType: 'resized',
          exactValueRequested: isExactMode,
          anchorCompensated: true,
        });
      } else {
        const nextMarginTop = Math.round(this.startMarginTop - deltaH);
        this.store.recordStyleChange(el, 'marginTop', `${nextMarginTop}px`, {
          actionType: 'resized',
          exactValueRequested: isExactMode,
          anchorCompensated: true,
        });
      }
    }

    if (compensatedAxes.length > 0) {
      const method =
        this.isPositionedAbsolute && (this.hasExplicitLeft || this.hasExplicitTop)
          ? 'position'
          : 'margin';
      this.store.recordAnchorCompensation(
        el,
        deltaXCompensation,
        deltaYCompensation,
        compensatedAxes,
        method
      );
      this.activeAnchorCompX = deltaXCompensation;
      this.activeAnchorCompY = deltaYCompensation;
    }

    this.scheduleSync();
  }
}
