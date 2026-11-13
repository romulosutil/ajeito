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

export interface LayersDrawerCallbacks {
  onHoverElement?: (el: HTMLElement | null) => void;
  onToast?: (msg: string, variant?: 'info' | 'success' | 'warning') => void;
  onStateChange?: (isOpen: boolean) => void;
}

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

  private isOpen = false;
  private searchQuery = '';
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
    this.drawerEl.setAttribute('data-ajeito-ignore', 'true');

    // Constrói HTML estrutural da Gaveta
    this.drawerEl.innerHTML = `
      <div class="ajeito-layers-header">
        <div class="ajeito-layers-title">
          ${AjeitoIcons.layers(14)}
          <span>Camadas</span>
          <span class="ajeito-layers-count" id="ajeito-layers-count">0</span>
        </div>
        <div class="ajeito-layers-actions">
          <button class="ajeito-layers-icon-btn" id="ajeito-layers-btn-refresh" title="Recarregar árvore de camadas">
            ${AjeitoIcons.rotateCcw(12)}
          </button>
          <button class="ajeito-layers-icon-btn" id="ajeito-layers-btn-close" title="Fechar gaveta (Alt+L)">
            ${AjeitoIcons.x(13)}
          </button>
        </div>
      </div>

      <div class="ajeito-layers-search-bar">
        <input
          type="text"
          class="ajeito-layers-search-input"
          id="ajeito-layers-search"
          placeholder="Filtrar camadas (tag, id, classe)..."
        />
      </div>

      <div class="ajeito-layers-tree" id="ajeito-layers-tree"></div>

      <div class="ajeito-layers-footer">
        <span id="ajeito-layers-footer-status">Nenhum selecionado</span>
        <span style="opacity:0.6;">Shift+Clique multi-seleciona</span>
      </div>
    `;

    this.uiLayer.appendChild(this.drawerEl);

    this.treeContainerEl = this.drawerEl.querySelector('#ajeito-layers-tree') as HTMLElement;
    this.countEl = this.drawerEl.querySelector('#ajeito-layers-count') as HTMLElement;
    this.footerStatusEl = this.drawerEl.querySelector('#ajeito-layers-footer-status') as HTMLElement;
    this.searchInput = this.drawerEl.querySelector('#ajeito-layers-search') as HTMLInputElement;

    this.bindHeaderEvents();
  }

  public isDrawerOpen(): boolean {
    return this.isOpen;
  }

  public open(): void {
    if (this.isOpen) return;
    this.isOpen = true;
    this.drawerEl.classList.add('ajeito-layers-drawer--open');
    this.refreshTree();
    this.callbacks.onStateChange?.(true);
  }

  public close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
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

      const matchesSearch =
        !query ||
        tagName.includes(query) ||
        (componentName && componentName.toLowerCase().includes(query)) ||
        idStr.toLowerCase().includes(query) ||
        classStr.toLowerCase().includes(query);

      // Container da Linha
      const itemRow = document.createElement('div');
      itemRow.className = 'ajeito-layer-item';
      itemRow.style.paddingLeft = `${Math.min(depth * 14 + 8, 140)}px`;
      itemRow.dataset.tag = tagName;

      const isCollapsed = this.collapsedNodes.has(el);
      const isSelected = this.selectionEngine.isElementSelected(el);
      const isPrimary = this.selectionEngine.getSelectedElement() === el;

      if (isSelected) itemRow.classList.add('ajeito-layer-item--selected');
      if (isPrimary) itemRow.classList.add('ajeito-layer-item--primary');

      // Caret de Expandir/Recolher
      const hasChildren = validChildren.length > 0;
      const caretHtml = hasChildren
        ? `<span class="ajeito-layer-caret" data-action="toggle-collapse">${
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

      // Role Pill se for componente identificado
      const roleBadge = componentName
        ? `<span class="ajeito-role-pill ajeito-role-pill--${atomicRole}" style="font-size:8px;padding:0 3px;">${atomicRole[0].toUpperCase()}</span>`
        : '';

      const isHidden = this.hiddenElements.has(el);
      const isLocked = this.lockedElements.has(el);

      const eyeIcon = isHidden ? AjeitoIcons.eyeOff(12) : AjeitoIcons.eye(12);
      const lockIcon = isLocked ? AjeitoIcons.lock(12) : AjeitoIcons.unlock(12);

      itemRow.innerHTML = `
        ${caretHtml}
        <span class="ajeito-layer-icon">${iconSvg}</span>
        <div class="ajeito-layer-label" title="${escapeHtmlLabel(`${tagName}${idStr}${classStr}`)}">
          <span class="ajeito-layer-name">${escapeHtmlLabel(componentName || tagName)}</span>
          ${roleBadge}
          <span class="ajeito-layer-classes">${escapeHtmlLabel(`${idStr}${classStr}`)}</span>
        </div>
        <div class="ajeito-layer-tools">
          <button class="ajeito-layer-btn ${isHidden ? 'ajeito-layer-btn--active' : ''}" data-action="toggle-visibility" title="Ocultar/Exibir">
            ${eyeIcon}
          </button>
          <button class="ajeito-layer-btn ${isLocked ? 'ajeito-layer-btn--active' : ''}" data-action="toggle-lock" title="Travar seleção">
            ${lockIcon}
          </button>
        </div>
      `;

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
        if (this.lockedElements.has(el)) {
          this.callbacks.onToast?.(`Elemento <${tagName}> está travado.`, 'warning');
          return;
        }

        // Multi-seleção com Shift+Click ou Seleção Única
        const isShift = e.shiftKey;
        this.selectionEngine.selectElementProgrammatically(el, isShift);
      });

      itemRow.addEventListener('mouseenter', () => {
        itemRow.classList.add('ajeito-layer-item--hovered');
        this.callbacks.onHoverElement?.(el);
      });

      itemRow.addEventListener('mouseleave', () => {
        itemRow.classList.remove('ajeito-layer-item--hovered');
        this.callbacks.onHoverElement?.(null);
      });

      this.elementToItemMap.set(el, itemRow);

      const wrapper = document.createElement('div');
      wrapper.className = 'ajeito-layer-node-wrapper';
      wrapper.appendChild(itemRow);

      // Renderiza filhos se não estiver recolhido
      let childMatchedAny = false;
      if (hasChildren && !isCollapsed) {
        const childrenGroup = document.createElement('div');
        childrenGroup.className = 'ajeito-layer-children';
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

    this.countEl.textContent = `${totalCount} nós`;
    this.syncSelection(this.selectionEngine.getSelectedElements(), this.selectionEngine.getSelectedElement());
  }

  /**
   * Sincroniza classes visuais de seleção nos itens da árvore e faz scroll até o item ativo.
   */
  public syncSelection(selectedElements: HTMLElement[], primary: HTMLElement | null): void {
    for (const [el, itemRow] of this.elementToItemMap.entries()) {
      const isSelected = selectedElements.includes(el);
      const isPrimary = el === primary;
      itemRow.classList.toggle('ajeito-layer-item--selected', isSelected);
      itemRow.classList.toggle('ajeito-layer-item--primary', isPrimary);
    }

    if (primary && this.isOpen) {
      // Expande ancestrais se estiverem recolhidos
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

      const activeItem = this.elementToItemMap.get(primary);
      if (activeItem) {
        activeItem.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }

    // Atualiza status no rodapé da gaveta
    if (selectedElements.length === 0) {
      this.footerStatusEl.textContent = 'Nenhum selecionado';
    } else if (selectedElements.length === 1) {
      const tag = selectedElements[0].tagName.toLowerCase();
      this.footerStatusEl.textContent = `1 elemento (<${tag}>)`;
    } else {
      this.footerStatusEl.textContent = `Multi-seleção (${selectedElements.length} elementos)`;
    }
  }

  private toggleElementVisibility(el: HTMLElement): void {
    if (this.hiddenElements.has(el)) {
      const prevDisplay = this.hiddenElements.get(el) || '';
      el.style.display = prevDisplay;
      this.hiddenElements.delete(el);
      this.callbacks.onToast?.(`Elemento <${el.tagName.toLowerCase()}> exibido.`, 'info');
    } else {
      this.hiddenElements.set(el, el.style.display);
      el.style.display = 'none';
      this.callbacks.onToast?.(`Elemento <${el.tagName.toLowerCase()}> ocultado.`, 'info');
    }
  }

  private toggleElementLock(el: HTMLElement): void {
    if (this.lockedElements.has(el)) {
      this.lockedElements.delete(el);
      el.removeAttribute('data-ajeito-ignore');
      this.callbacks.onToast?.(`Elemento <${el.tagName.toLowerCase()}> destravado.`, 'info');
    } else {
      this.lockedElements.add(el);
      el.setAttribute('data-ajeito-ignore', 'true');
      this.callbacks.onToast?.(`Elemento <${el.tagName.toLowerCase()}> travado para edição.`, 'warning');
    }
  }

  private shouldIgnoreElement(el: HTMLElement): boolean {
    if (el.id === 'ajeito-root' || el.hasAttribute('data-ajeito-ignore-internal')) return true;
    if (IGNORED_LAYER_TAGS.has(el.tagName)) return true;
    if (el.tagName.startsWith('ASTRO-') || el.hasAttribute('data-astro-dev-toolbar')) return true;
    return false;
  }

  private bindHeaderEvents(): void {
    this.drawerEl.querySelector('#ajeito-layers-btn-refresh')?.addEventListener('click', () => {
      this.refreshTree();
      this.callbacks.onToast?.('Árvore de camadas atualizada.', 'info');
    });

    this.drawerEl.querySelector('#ajeito-layers-btn-close')?.addEventListener('click', () => {
      this.close();
    });

    this.searchInput.addEventListener('input', () => {
      this.searchQuery = this.searchInput.value;
      this.refreshTree();
    });
  }
}
