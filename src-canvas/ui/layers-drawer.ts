/**
 * Ajeito — Gaveta de Árvore de Camadas (Layers Drawer estilo Figma UI3 / Linear Dark)
 * Exibe a hierarquia visual completa do DOM e Componentes React/Vue/HTML:
 * 1. Árvore de nós interativa com indentação proporcional, recolhimento/expansão (carets) e ícones semânticos.
 * 2. Seleção Direta e Multi-seleção (Shift+Click) integrada ao SelectionEngine.
 * 3. Destaque sincronizado bidirecional: clicar no canvas rola a camada em vista; passar o mouse na camada destaca no canvas.
 * 4. Ações rápidas por camada: ocultar/exibir (Eye Toggle) e travar/destravar seleção (Lock Toggle).
 * 5. Barra de busca/filtro instantâneo de camadas por tag, ID, classe ou nome de componente.
 */

import { extractComponentStack } from '../core/fiber-inspector';
import { SelectionEngine } from '../core/selection-engine';
import { SessionStore } from '../core/session-store';
import { AjeitoIcons } from './icons';
import { escapeHtmlLabel } from './html-escape';
import type { LiveAnnounceOptions } from './live-announcer';

export interface LayersDrawerCallbacks {
  onHoverElement?: (el: HTMLElement | null) => void;
  onToast?: (msg: string, variant?: 'info' | 'success' | 'warning' | 'warn' | 'error') => void;
  onAnnounce?: (msg: string, options?: LiveAnnounceOptions) => void;
  onStateChange?: (isOpen: boolean) => void;
  onEditSelection?: () => void;
}

const LAYER_ROLE_LABELS: Record<string, string> = {
  atom: 'Átomo',
  molecule: 'Molécula',
  organism: 'Organismo',
  page: 'Página',
};

const IGNORED_LAYER_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'META',
  'LINK',
  'HEAD',
  'BR',
  'ASTRO-DEV-TOOLBAR',
]);

export class LayersDrawer {
  private uiLayer: HTMLElement;
  private selectionEngine: SelectionEngine;
  private store: SessionStore;
  private callbacks: LayersDrawerCallbacks;

  private drawerEl: HTMLElement;
  private treeContainerEl: HTMLElement;
  private countEl: HTMLElement;
  private footerStatusEl: HTMLElement;
  private searchInput: HTMLInputElement;
  private emptyStateEl: HTMLElement;

  private isOpen = false;
  private focusLayer: HTMLElement | null = null;
  private searchQuery = '';
  private lastRevealedPrimary: HTMLElement | null = null;
  private lastAnnouncedSelectionCount = 0;
  private lastAnnouncedEmptyQuery = '';
  private collapsedNodes = new WeakSet<HTMLElement>();
  private hiddenElements = new WeakMap<HTMLElement, string>();
  private lockedElements = new WeakSet<HTMLElement>();

  // Mapeamento bidirecional elemento DOM -> nó da árvore na gaveta
  private elementToItemMap = new Map<HTMLElement, HTMLElement>();

  constructor(
    uiLayer: HTMLElement,
    selectionEngine: SelectionEngine,
    store: SessionStore,
    callbacks: LayersDrawerCallbacks = {}
  ) {
    this.uiLayer = uiLayer;
    this.selectionEngine = selectionEngine;
    this.store = store;
    this.callbacks = callbacks;

    this.drawerEl = document.createElement('div');
    this.drawerEl.className = 'ajeito-layers-drawer';
    this.drawerEl.inert = true;
    this.drawerEl.setAttribute('data-ajeito-ignore', 'true');

    // Constrói HTML estrutural da Gaveta
    this.drawerEl.setAttribute('role', 'complementary');
    this.drawerEl.setAttribute('aria-label', 'Camadas');
    this.drawerEl.innerHTML = `
      <div class="ajeito-layers-header">
        <div class="ajeito-layers-title">
          <span>Camadas</span>
          <span class="ajeito-layers-count" id="ajeito-layers-count">0</span>
        </div>
        <div class="ajeito-layers-actions">
          <button type="button" class="ajeito-icon-btn ajeito-layers-icon-btn" id="ajeito-layers-btn-refresh" aria-label="Recarregar camadas" title="Recarregar camadas">
            ${AjeitoIcons.refreshCw(14)}
          </button>
          <button type="button" class="ajeito-icon-btn ajeito-layers-icon-btn" id="ajeito-layers-btn-close" aria-label="Fechar camadas" title="Fechar (Alt+L)">
            ${AjeitoIcons.x(14)}
          </button>
        </div>
      </div>

      <div class="ajeito-layers-search-bar">
        <label class="ajeito-layers-search-field">
          <span class="ajeito-layers-search-icon" aria-hidden="true">${AjeitoIcons.search(12)}</span>
          <input
            type="text"
            class="ajeito-layers-search-input"
            id="ajeito-layers-search"
            placeholder="Buscar camada"
            aria-label="Buscar camada"
            autocomplete="off"
            spellcheck="false"
          />
        </label>
      </div>

      <div class="ajeito-layers-tree" id="ajeito-layers-tree" role="tree" aria-label="Árvore de camadas"></div>
      <div class="ajeito-layers-empty" id="ajeito-layers-empty" hidden>Nenhuma camada encontrada.</div>

      <div class="ajeito-layers-footer">
        <span id="ajeito-layers-footer-status" title="Shift+Clique seleciona várias camadas">Nenhum selecionado</span>
        <button type="button" class="ajeito-btn" id="ajeito-layers-edit" hidden>Editar seleção</button>
      </div>
    `;

    this.uiLayer.appendChild(this.drawerEl);

    this.treeContainerEl = this.drawerEl.querySelector('#ajeito-layers-tree') as HTMLElement;
    this.treeContainerEl.setAttribute('aria-multiselectable', 'true');
    this.countEl = this.drawerEl.querySelector('#ajeito-layers-count') as HTMLElement;
    this.footerStatusEl = this.drawerEl.querySelector('#ajeito-layers-footer-status') as HTMLElement;
    this.searchInput = this.drawerEl.querySelector('#ajeito-layers-search') as HTMLInputElement;
    this.emptyStateEl = this.drawerEl.querySelector('#ajeito-layers-empty') as HTMLElement;

    this.bindHeaderEvents();
  }

  public isDrawerOpen(): boolean {
    return this.isOpen;
  }

  public hasFocus(): boolean {
    return this.drawerEl.contains((this.drawerEl.getRootNode() as ShadowRoot).activeElement);
  }

  public open(): void {
    if (this.isOpen) return;
    this.isOpen = true;
    this.drawerEl.inert = false;
    this.drawerEl.classList.add('ajeito-layers-drawer--open');
    this.refreshTree();
    this.callbacks.onStateChange?.(true);
    this.searchInput.focus({ preventScroll: true });
  }

  public close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.drawerEl.inert = true;
    this.drawerEl.classList.remove('ajeito-layers-drawer--open');
    this.callbacks.onStateChange?.(false);
  }

  public toggle(force?: boolean): boolean {
    const next = typeof force === 'boolean' ? force : !this.isOpen;
    if (next) {
      this.open();
    } else {
      this.close();
    }
    return this.isOpen;
  }

  /**
   * Recarrega e renderiza a árvore de nós a partir de document.body
   */
  public refreshTree(): void {
    const active = (this.drawerEl.getRootNode() as ShadowRoot).activeElement as HTMLElement | null;
    const restoreTreeFocus = this.treeContainerEl.contains(active);
    const action = active?.dataset.action;
    this.elementToItemMap.clear();
    this.treeContainerEl.innerHTML = '';

    if (!document.body) return;

    let totalCount = 0;
    const query = this.searchQuery.trim().toLowerCase();

    const buildNode = (el: HTMLElement, depth: number): HTMLElement | null => {
      if (this.shouldIgnoreElement(el)) return null;

      totalCount++;
      const validChildren = Array.from(el.children).filter(
        (c): c is HTMLElement => c instanceof HTMLElement && !this.shouldIgnoreElement(c)
      );

      // Metadados semânticos e React Fiber
      const stack = extractComponentStack(el, 1);
      const componentName = stack[0]?.componentName || null;
      const atomicRole = stack[0]?.atomicRole || 'atom';
      const tagName = el.tagName.toLowerCase();
      const idStr = el.id ? `#${el.id}` : '';
      const classStr = Array.from(el.classList).slice(0, 2).map((c) => `.${c}`).join('');

      const directText = Array.from(el.childNodes).filter((node) => node.nodeType === 3).map((node) => node.nodeValue).join(' ');
      const accessibleName = (el.getAttribute('aria-labelledby') || '')
        .split(/\s+/).map((id) => document.getElementById(id)?.textContent || '').join(' ').trim()
        || el.getAttribute('aria-label') || el.getAttribute('alt')
        || Array.from((el as HTMLInputElement).labels ?? [], (label) => label.textContent).join(' ');
      const matchesSearch =
        !query ||
        tagName.includes(query) ||
        (componentName && componentName.toLowerCase().includes(query)) ||
        idStr.toLowerCase().includes(query) ||
        classStr.toLowerCase().includes(query) ||
        directText.toLowerCase().includes(query) ||
        accessibleName.toLowerCase().includes(query);

      // Container da Linha
      const itemRow = document.createElement('div');
      itemRow.className = 'ajeito-layer-item';
      itemRow.style.paddingLeft = `${Math.min(depth * 12 + 4, 136)}px`;
      itemRow.setAttribute('role', 'treeitem');
      itemRow.setAttribute('aria-label', [componentName || tagName, idStr, (accessibleName || directText).trim().slice(0, 80)].filter(Boolean).join(' '));
      itemRow.setAttribute('aria-level', String(depth + 1));
      itemRow.tabIndex = -1;
      itemRow.dataset.tag = tagName;

      // Durante a busca o colapso é ignorado (a filtragem manda): senão descendentes de nós recolhidos nunca casam
      const isCollapsed = !query && this.collapsedNodes.has(el);
      const isSelected = this.selectionEngine.isElementSelected(el);
      const isPrimary = this.selectionEngine.getSelectedElement() === el;

      if (isSelected) itemRow.classList.add('ajeito-layer-item--selected');
      if (isPrimary) itemRow.classList.add('ajeito-layer-item--primary');

      // Caret de Expandir/Recolher
      const hasChildren = validChildren.length > 0;
      if (hasChildren && !query) itemRow.setAttribute('aria-expanded', String(!isCollapsed));
      const caretHtml = hasChildren
        ? `<span class="ajeito-layer-caret" data-action="toggle-collapse" role="button" aria-label="${isCollapsed ? 'Expandir' : 'Recolher'}" title="${isCollapsed ? 'Expandir' : 'Recolher'}">${
            isCollapsed ? AjeitoIcons.chevronRight(10) : AjeitoIcons.chevronDown(10)
          }</span>`
        : `<span class="ajeito-layer-caret ajeito-layer-caret--empty"></span>`;

      // Ícone Semântico
      let iconSvg = AjeitoIcons.box(12);
      if (componentName) {
        iconSvg = AjeitoIcons.component(12);
      } else if (['div', 'section', 'main', 'header', 'footer', 'nav', 'article', 'aside'].includes(tagName)) {
        iconSvg = AjeitoIcons.grid(12);
      } else if (['h1', 'h2', 'h3', 'h4', 'p', 'span', 'strong', 'em'].includes(tagName)) {
        iconSvg = AjeitoIcons.code(12);
      } else if (tagName === 'button' || tagName === 'a' || el.getAttribute('role') === 'button') {
        iconSvg = AjeitoIcons.cursorClick(12);
      }

      // Papel atômico como inicial discreta (A/M/O/P) se for componente identificado
      const roleBadge = componentName
        ? `<span class="ajeito-layer-role" title="${LAYER_ROLE_LABELS[atomicRole] || 'Componente'}">${atomicRole[0].toUpperCase()}</span>`
        : '';

      const isHidden = this.hiddenElements.has(el);
      const isLocked = this.lockedElements.has(el);

      const eyeIcon = isHidden ? AjeitoIcons.eyeOff(12) : AjeitoIcons.eye(12);
      const lockIcon = isLocked ? AjeitoIcons.lock(12) : AjeitoIcons.unlock(12);
      const eyeLabel = isHidden ? 'Mostrar na prévia' : 'Ocultar na prévia';
      const lockLabel = isLocked ? 'Desbloquear seleção' : 'Bloquear seleção';
      if (isHidden) itemRow.classList.add('ajeito-layer-item--hidden');
      if (isLocked) itemRow.classList.add('ajeito-layer-item--locked');
      itemRow.setAttribute('aria-selected', String(isSelected));

      itemRow.innerHTML = `
        ${caretHtml}
        <span class="ajeito-layer-icon">${iconSvg}</span>
        <div class="ajeito-layer-label" title="${escapeHtmlLabel(`${tagName}${idStr}${classStr}`)}">
          <span class="ajeito-layer-name">${escapeHtmlLabel(componentName || tagName)}</span>
          ${roleBadge}
          <span class="ajeito-layer-classes">${escapeHtmlLabel(`${idStr}${classStr}`)}</span>
        </div>
        <div class="ajeito-layer-tools">
          <button type="button" tabindex="-1" class="ajeito-layer-btn ${isHidden ? 'ajeito-layer-btn--active' : ''}" data-action="toggle-visibility" aria-label="${eyeLabel}" title="${eyeLabel}" aria-pressed="${isHidden}">
            ${eyeIcon}
          </button>
          <button type="button" tabindex="-1" class="ajeito-layer-btn ${isLocked ? 'ajeito-layer-btn--active' : ''}" data-action="toggle-lock" aria-label="${lockLabel}" title="${lockLabel}" aria-pressed="${isLocked}">
            ${lockIcon}
          </button>
        </div>
      `;

      itemRow.addEventListener('focusin', () => this.setFocusLayer(el));
      itemRow.addEventListener('keydown', (event) => this.handleTreeKey(event, el));
      // Eventos de clique, seleção e hover no item da árvore
      itemRow.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        const actionBtn = target.closest('[data-action]') as HTMLElement | null;
        if (actionBtn) {
          const action = actionBtn.dataset.action;
          if (action === 'toggle-collapse') {
            e.stopPropagation();
            if (this.collapsedNodes.has(el)) {
              this.collapsedNodes.delete(el);
            } else {
              this.collapsedNodes.add(el);
            }
            this.refreshTree();
            return;
          }
          if (action === 'toggle-visibility') {
            e.stopPropagation();
            this.toggleElementVisibility(el);
            this.refreshTree();
            return;
          }
          if (action === 'toggle-lock') {
            e.stopPropagation();
            this.toggleElementLock(el);
            this.refreshTree();
            return;
          }
        }

        e.stopPropagation();
        this.setFocusLayer(el, true);
        this.selectLayer(el, e.shiftKey);
      });

      itemRow.addEventListener('mouseenter', () => {
        itemRow.classList.add('ajeito-layer-item--hovered');
        this.callbacks.onHoverElement?.(el);
      });

      itemRow.addEventListener('mouseleave', () => {
        itemRow.classList.remove('ajeito-layer-item--hovered');
        this.callbacks.onHoverElement?.(null);
      });

      if (matchesSearch) this.elementToItemMap.set(el, itemRow);

      const wrapper = document.createElement('div');
      wrapper.className = 'ajeito-layer-node-wrapper';
      wrapper.appendChild(itemRow);

      // Renderiza filhos se não estiver recolhido
      let childMatchedAny = false;
      if (hasChildren && !isCollapsed) {
        const childrenGroup = document.createElement('div');
        childrenGroup.className = 'ajeito-layer-children';
        childrenGroup.setAttribute('role', 'group');
        if (!query) {
          childrenGroup.id = `ajeito-layer-group-${totalCount}`;
          itemRow.setAttribute('aria-owns', childrenGroup.id);
        }
        for (const child of validChildren) {
          const childRow = buildNode(child, depth + 1);
          if (childRow) {
            childrenGroup.appendChild(childRow);
            childMatchedAny = true;
          }
        }
        wrapper.appendChild(childrenGroup);
      }

      if (query && !matchesSearch && !childMatchedAny) {
        return null;
      }
      if (query && !matchesSearch) itemRow.remove();

      return wrapper;
    };

    // Renderiza a partir de document.body
    for (const child of Array.from(document.body.children)) {
      if (child instanceof HTMLElement && !this.shouldIgnoreElement(child)) {
        const nodeEl = buildNode(child, 0);
        if (nodeEl) {
          this.treeContainerEl.appendChild(nodeEl);
        }
      }
    }

    this.countEl.textContent = `${totalCount}`;
    this.countEl.title = `${totalCount} ${totalCount === 1 ? 'camada' : 'camadas'}`;
    const isEmpty = this.treeContainerEl.childElementCount === 0;
    this.emptyStateEl.hidden = !isEmpty;
    this.treeContainerEl.hidden = isEmpty;
    if (isEmpty && query) {
      if (this.lastAnnouncedEmptyQuery !== query) {
        this.lastAnnouncedEmptyQuery = query;
        this.callbacks.onAnnounce?.('Nenhuma camada encontrada.', {
          politeness: 'polite',
          debounceMs: 300,
          key: 'layers-search',
        });
      }
    } else {
      this.lastAnnouncedEmptyQuery = '';
    }
    this.syncSelection(this.selectionEngine.getSelectedElements(), this.selectionEngine.getSelectedElement());
    const old = this.focusLayer;
    const fallback = this.selectionEngine.getSelectedElement();
    const first = this.visibleLayers()[0];
    this.focusLayer = null;
    const target = old && this.elementToItemMap.has(old) ? old : fallback && this.elementToItemMap.has(fallback) ? fallback : first;
    this.setFocusLayer(target);
    if (restoreTreeFocus) {
      const row = target && this.elementToItemMap.get(target);
      (action && row?.querySelector<HTMLElement>(`button[data-action="${action}"]`) || row || this.searchInput).focus();
    }
  }

  private visibleLayers(): HTMLElement[] {
    return Array.from(this.elementToItemMap.keys());
  }

  private setFocusLayer(el?: HTMLElement, focus = false): void {
    const row = el && this.elementToItemMap.get(el);
    if (!el || !row) return;
    if (this.focusLayer !== el) {
      const previous = this.focusLayer && this.elementToItemMap.get(this.focusLayer);
      if (previous) {
        previous.tabIndex = -1;
        for (const button of previous.querySelectorAll('button')) button.tabIndex = -1;
      }
      this.focusLayer = el;
      row.tabIndex = 0;
      for (const button of row.querySelectorAll('button')) button.tabIndex = 0;
    }
    if (focus) row.focus();
  }

  private selectLayer(el: HTMLElement, multiple: boolean): void {
    if (this.lockedElements.has(el)) {
      this.callbacks.onToast?.('Camada bloqueada. Desbloqueie para selecionar.', 'warning');
      return;
    }
    this.selectionEngine.selectElementProgrammatically(el, multiple || this.selectionEngine.isMultiSelectMode());
  }

  private handleTreeKey(e: KeyboardEvent, el: HTMLElement): void {
    if (e.target !== this.elementToItemMap.get(el) || e.isComposing) return;
    const list = this.visibleLayers();
    const i = list.indexOf(el);
    let next: HTMLElement | undefined;
    switch (e.key) {
      case 'ArrowUp': next = list[i - 1]; break;
      case 'ArrowDown': next = list[i + 1]; break;
      case 'Home': next = list[0]; break;
      case 'End': next = list[list.length - 1]; break;
      case 'ArrowRight':
        if (this.collapsedNodes.has(el) && !this.searchQuery) {
          this.collapsedNodes.delete(el);
          this.refreshTree();
        } else if (list[i + 1] && el.contains(list[i + 1])) next = list[i + 1];
        break;
      case 'ArrowLeft':
        if (!this.searchQuery && this.elementToItemMap.get(el)?.getAttribute('aria-expanded') === 'true') {
          this.collapsedNodes.add(el);
          this.refreshTree();
        } else {
          let parent = el.parentElement;
          while (parent && !this.elementToItemMap.has(parent)) parent = parent.parentElement;
          next = parent ?? undefined;
        }
        break;
      case 'Enter':
      case ' ':
        this.selectLayer(el, e.shiftKey);
        break;
      default: return;
    }
    e.preventDefault();
    if (next) this.setFocusLayer(next, true);
  }

  /**
   * Sincroniza classes visuais de seleção nos itens da árvore e faz scroll até o item ativo.
   */
  public syncSelection(selectedElements: HTMLElement[], primary: HTMLElement | null): void {
    const edit = this.drawerEl.querySelector<HTMLButtonElement>('#ajeito-layers-edit');
    if (edit) edit.hidden = !primary;
    for (const [el, itemRow] of this.elementToItemMap.entries()) {
      const isSelected = selectedElements.includes(el);
      const isPrimary = el === primary;
      itemRow.classList.toggle('ajeito-layer-item--selected', isSelected);
      itemRow.classList.toggle('ajeito-layer-item--primary', isPrimary);
      itemRow.setAttribute('aria-selected', String(isSelected));
    }

    if (!primary) this.lastRevealedPrimary = null;

    if (primary && this.isOpen) {
      // Expande ancestrais recolhidos só quando a seleção MUDA; refresh/toggle manual não pode
      // reabrir o galho que o usuário acabou de recolher.
      if (primary !== this.lastRevealedPrimary) {
        this.lastRevealedPrimary = primary;
        let curr = primary.parentElement;
        let needsRefresh = false;
        while (curr && curr !== document.body) {
          if (this.collapsedNodes.has(curr)) {
            this.collapsedNodes.delete(curr);
            needsRefresh = true;
          }
          curr = curr.parentElement;
        }
        if (needsRefresh) {
          this.refreshTree();
        }
      }

      const activeItem = this.elementToItemMap.get(primary);
      if (activeItem) {
        activeItem.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }

    // Atualiza status no rodapé da gaveta
    const count = selectedElements.length;
    const statusText = count === 0
      ? 'Nenhum selecionado'
      : count === 1
        ? '1 selecionado'
        : `${count} selecionados`;
    this.footerStatusEl.textContent = statusText;
    if (count !== this.lastAnnouncedSelectionCount) {
      this.lastAnnouncedSelectionCount = count;
      this.callbacks.onAnnounce?.(statusText, {
        politeness: 'polite',
        key: 'layers-selection',
      });
    }
  }

  private toggleElementVisibility(el: HTMLElement): void {
    if (this.hiddenElements.has(el)) {
      const prevDisplay = this.hiddenElements.get(el) || '';
      el.style.display = prevDisplay;
      this.hiddenElements.delete(el);
    } else {
      this.hiddenElements.set(el, el.style.display);
      el.style.display = 'none';
    }
  }

  private toggleElementLock(el: HTMLElement): void {
    if (this.lockedElements.has(el)) {
      this.lockedElements.delete(el);
      el.removeAttribute('data-ajeito-ignore');
    } else {
      this.lockedElements.add(el);
      el.setAttribute('data-ajeito-ignore', 'true');
    }
  }

  private shouldIgnoreElement(el: HTMLElement): boolean {
    if (el.id === 'ajeito-root' || el.hasAttribute('data-ajeito-ignore-internal')) return true;
    if (IGNORED_LAYER_TAGS.has(el.tagName)) return true;
    if (el.tagName.startsWith('ASTRO-') || el.hasAttribute('data-astro-dev-toolbar')) return true;
    return false;
  }

  private bindHeaderEvents(): void {
    this.drawerEl.querySelector('#ajeito-layers-edit')?.addEventListener('click', () => {
      this.close();
      this.callbacks.onEditSelection?.();
    });
    this.drawerEl.querySelector('#ajeito-layers-btn-refresh')?.addEventListener('click', () => {
      this.refreshTree();
    });

    this.drawerEl.querySelector('#ajeito-layers-btn-close')?.addEventListener('click', () => {
      this.close();
    });

    this.searchInput.addEventListener('input', () => {
      this.searchQuery = this.searchInput.value;
      this.refreshTree();
    });
    this.searchInput.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' || e.isComposing) return;
      e.preventDefault();
      this.setFocusLayer(this.visibleLayers()[0], true);
    });
  }
}
