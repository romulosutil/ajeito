/**
 * Ajeito — Floating HUD (Inspector Visual estilo Figma UI3 / Linear Dark)
 * Exibe os controles contextuais ao lado do elemento selecionado:
 * 1. Header fixo: papel · nome · arquivo, abas `Design | Código` e trilha única (React ou DOM) + pai/filho
 * 2. Contexto: `Aplicar em` (Esta tela / Componente / Design system), `Lista` e `Estado` da cascata
 *    (pontos nos estados já existentes, chip de breakpoint, "Adicionar anel" no Foco vazio)
 * 3. Seções Layout · Cor · Texto · Borda · Aparência · Transição com fields 24px em grade de 2 colunas,
 *    scrubber no prefixo (Pointer Lock + Shift/Alt/Ctrl) e menu de presets por field
 * 4. Cor: swatch + hex mono, conta-gotas, paleta Tailwind e contraste WCAG 2.1 ao vivo
 * 5. Edição de texto inline ao dar duplo clique
 *
 * Este arquivo é o ponto de entrada (API pública) e guarda o estado do HUD. A lógica foi dividida em
 * `./floating-hud/*` (menus, controles, edição inline, view-model, templates e listeners): cada módulo exporta
 * funções com `this: FloatingHUD`, chamadas pelos métodos da classe via `.call(this)`.
 */

import type { AtomicDesignRole, ElementModificationRecord, InteractiveStateTarget, ListContextInfo, StyleChangeOptions } from '../types/schema';
import { applyStyleToTargets, captureEditTargets, isEditableTarget, selectionChanged } from '../core/edit-target';
import type { EditTargetSnapshot } from '../core/edit-target';
import { EventShield } from '../core/event-shield';
import { inferOptimalOpenSections } from '../core/fiber-inspector';
import { SessionStore } from '../core/session-store';
import type { HudToastVariant } from './floating-hud/hud-helpers';
import { detectCssModuleClass } from './floating-hud/code-generation';
import { createFieldMenu, toggleFieldMenu, openFieldMenu, positionFieldMenu, handleMenuOutsidePointer, closeFieldMenu, applyPresetFromItem } from './floating-hud/field-menu';
import { renderAccordionSection, renderNumberField, renderSelectField } from './floating-hud/field-controls';
import { findFirstEditableTextNode, toggleInlineCodeFormat, removeInlineToolbar, enableInlineTextEdit } from './floating-hud/inline-edit';
import { renderContent } from './floating-hud/render-content';
import { bindHUDListeners } from './floating-hud/bind-listeners';

export {
  detectCssModuleClass,
  getCssModuleFileName,
  resolveCssModuleFileName,
  generateCssModuleRule,
  mergeTailwindClasses,
  generateJsxDiffSnippet,
} from './floating-hud/code-generation';
export { getScrubberMinValue } from './floating-hud/hud-helpers';
export { inferOptimalOpenSections };

export class FloatingHUD {
  uiLayer: HTMLElement;
  store: SessionStore;
  shield: EventShield;
  onUpdateOverlay: () => void;
  onSelectElement?: (el: HTMLElement) => void;
  onJumpParent?: () => void;
  onJumpChild?: () => void;
  onToast?: (msg: string, variant?: HudToastVariant) => void;

  hudEl: HTMLElement;

  // Menu de presets dos fields (um único elemento no ui-layer: nunca fica órfão em re-render)
  menuEl: HTMLElement | null = null;
  fieldMenus: Map<string, string> = new Map<string, string>();
  openMenu: {
    key: string;
    trigger: HTMLElement;
    suppressedShield: boolean;
    /** Alvo capturado quando o menu abriu: o preset escolhido grava nele, nunca na seleção do momento do clique. */
    editCtx: EditTargetSnapshot | null;
  } | null = null;
  boundMenuOutsidePointer: (e: Event) => void;
  boundMenuViewportChange: () => void;
  activeElement: HTMLElement | null = null;
  allSelectedElements: HTMLElement[] = [];
  /**
   * Geração do HUD: incrementa quando a seleção muda (showForElement). Controles criados numa geração
   * anterior são "órfãos": seus eventos tardios (change do seletor de cor, promessa do EyeDropper...)
   * terminam de gravar no alvo que CAPTURARAM, mas não mexem no painel nem na seleção atual.
   */
  renderEpoch = 0;
  /** Alvo capturado pelo último render (usado ao reabrir o menu de presets depois de um re-render). */
  renderEditCtx: EditTargetSnapshot | null = null;
  /** Scrub (arraste com pointer lock) em andamento; showForElement o encerra se a seleção mudar. */
  activeScrub: { cancel: () => void } | null = null;
  userDraggedPosition: { x: number; y: number } | null = null;
  currentTab: 'design' | 'dev' = 'design';
  devModeFormat: 'tailwind' | 'css-modules' = 'tailwind';
  inlineToolbarEl: HTMLElement | null = null;
  activeInlineEdit: {
    element: HTMLElement;
    finish: () => void;
    cancel: () => void;
  } | null = null;

  // Paleta Oficial Tailwind CSS & Seleção de Tokens
  isPaletteOpen = false;
  selectedPaletteFamily = 'blue';
  activePaletteTarget: 'bg' | 'fg' | 'border' = 'bg';

  // Seções em Accordion Colapsáveis (Persistência durante a sessão)
  public openSections: Set<string> = new Set<string>([
    'colors',
    'typography',
    'borders',
    'spacing',
  ]);

  // Memória de Preferências do Usuário (User Override por elemento ou por tipo)
  public userExpandedSections: Map<HTMLElement | string, Set<string>> = new Map<HTMLElement | string, Set<string>>();

  /**
   * Infere as seções ideais para o elemento com base na semântica DOM e Design Atômico.
   */
  public inferOptimalOpenSections(
    el: HTMLElement,
    role?: AtomicDesignRole,
    activeStateTarget?: InteractiveStateTarget
  ): Set<string> {
    return inferOptimalOpenSections(el, role, activeStateTarget);
  }

  /**
   * Aplica a exibição contextual inteligente respeitando eventuais overrides manuais do usuário.
   */
  public applyContextualSections(
    el: HTMLElement,
    rec?: ElementModificationRecord
  ): void {
    const record = rec || this.store.ensureRecord(el);
    const primaryFrame = record.componentStack?.[0] || {
      componentName: `<${record.tagName || el.tagName || 'div'}>`,
      atomicRole: 'atom' as AtomicDesignRole,
      fileName: null,
    };
    const activeTarget = record.behaviorContext?.activeStateTarget || 'default';
    const optimal = this.inferOptimalOpenSections(el, primaryFrame.atomicRole, activeTarget);

    const typeKey = (el.tagName || '').toLowerCase();
    const elementOverride = this.userExpandedSections.get(el);
    const typeOverride = typeKey ? this.userExpandedSections.get(typeKey) : undefined;

    if (elementOverride) {
      this.openSections = new Set(elementOverride);
    } else if (typeOverride) {
      this.openSections = new Set(typeOverride);
    } else {
      this.openSections = new Set(optimal);
    }

    if (activeTarget === 'disabled') {
      this.openSections.add('disabled');
    }
  }

  /**
   * Registra a preferência manual do usuário ao expandir/colapsar uma seção de accordion.
   */
  public recordUserSectionOverride(
    el: HTMLElement,
    sectionId: string,
    willBeOpen: boolean
  ): void {
    if (willBeOpen) {
      this.openSections.add(sectionId);
    } else {
      this.openSections.delete(sectionId);
    }

    // Grava para a instância específica do elemento
    this.userExpandedSections.set(el, new Set(this.openSections));

    // Grava também para a chave de tipo (tagName)
    const typeKey = (el.tagName || '').toLowerCase();
    if (typeKey) {
      this.userExpandedSections.set(typeKey, new Set(this.openSections));
    }
  }

  constructor(
    uiLayer: HTMLElement,
    store: SessionStore,
    shield: EventShield,
    onUpdateOverlay: () => void,
    onSelectElement?: (el: HTMLElement) => void,
    onJumpParent?: () => void,
    onJumpChild?: () => void,
    onToast?: (msg: string, variant?: HudToastVariant) => void
  ) {
    this.uiLayer = uiLayer;
    this.store = store;
    this.shield = shield;
    this.onUpdateOverlay = onUpdateOverlay;
    this.onSelectElement = onSelectElement;
    this.onJumpParent = onJumpParent;
    this.onJumpChild = onJumpChild;
    this.onToast = onToast;

    this.hudEl = document.createElement('div');
    this.hudEl.className = 'ajeito-hud';
    this.hudEl.style.display = 'none';
    this.hudEl.style.flexDirection = 'column';
    this.uiLayer.appendChild(this.hudEl);

    this.boundMenuOutsidePointer = (e: Event) => this.handleMenuOutsidePointer(e);
    this.boundMenuViewportChange = () => this.closeFieldMenu();
    this.createFieldMenu();
  }

  // ---------------------------------------------------------------------------
  // Delegação: a lógica vive em `./floating-hud/*` (funções com `this` = FloatingHUD)
  // ---------------------------------------------------------------------------

  renderAccordionSection(
    sectionId: string,
    title: string,
    statusHtml: string,
    bodyHtml: string
  ): string {
    return renderAccordionSection.call(this, sectionId, title, statusHtml, bodyHtml);
  }

  /** Menu de presets dos fields (position: fixed no ui-layer, teclado ↑↓/Enter/Esc). */
  private createFieldMenu(): void {
    createFieldMenu.call(this);
  }

  toggleFieldMenu(key: string, trigger: HTMLElement, editCtx: EditTargetSnapshot): void {
    toggleFieldMenu.call(this, key, trigger, editCtx);
  }

  openFieldMenu(
    key: string,
    trigger: HTMLElement,
    focusItem = true,
    editCtx: EditTargetSnapshot | null = this.renderEditCtx
  ): void {
    openFieldMenu.call(this, key, trigger, focusItem, editCtx);
  }

  positionFieldMenu(): void {
    positionFieldMenu.call(this);
  }

  private handleMenuOutsidePointer(e: Event): void {
    handleMenuOutsidePointer.call(this, e);
  }

  closeFieldMenu(): void {
    closeFieldMenu.call(this);
  }

  /** Aplica o preset escolhido num item de menu (mesmos data-attrs dos antigos chips). */
  applyPresetFromItem(item: HTMLElement, ctx: EditTargetSnapshot): void {
    applyPresetFromItem.call(this, item, ctx);
  }

  /** Field numérico 24px estilo Figma: [prefixo/scrubber][input mono][unidade][menu de presets]. */
  renderNumberField(opts: {
    fieldId: string;
    inputId: string;
    label: string;
    icon: string;
    value: string | number;
    unit: string;
    menuKey?: string;
    scrubbable?: boolean;
  }): string {
    return renderNumberField.call(this, opts);
  }

  /** Field-dropdown: o field inteiro abre o menu de opções. */
  renderSelectField(label: string, valueLabel: string, menuKey: string): string {
    return renderSelectField.call(this, label, valueLabel, menuKey);
  }

  findFirstEditableTextNode(node: Node): Node | null {
    return findFirstEditableTextNode.call(this, node);
  }

  toggleInlineCodeFormat(containerEl: HTMLElement): void {
    toggleInlineCodeFormat.call(this, containerEl);
  }

  removeInlineToolbar(): void {
    removeInlineToolbar.call(this);
  }

  /**
   * Ativa edição de texto inline (`contentEditable`) ao dar duplo clique em um elemento de texto/botão,
   * garantindo a preservação cirúrgica de nós filhos JSX (ícones SVG, badges e slots), detecção
   * de interpolações dinâmicas e suporte completo a atalhos e barra flutuante de rich-text.
   */
  public enableInlineTextEdit(el: HTMLElement): void {
    enableInlineTextEdit.call(this, el);
  }

  renderContent(): void {
    renderContent.call(this);
  }

  private bindHUDListeners(el: HTMLElement): void {
    bindHUDListeners.call(this, el);
  }

  public isInlineEditing(): boolean {
    return Boolean(this.activeInlineEdit);
  }

  public getInlineEditingElement(): HTMLElement | null {
    return this.activeInlineEdit ? this.activeInlineEdit.element : null;
  }

  public finishCurrentInlineEdit(): void {
    if (this.activeInlineEdit) {
      const active = this.activeInlineEdit;
      this.activeInlineEdit = null;
      active.finish();
    }
  }

  public cancelCurrentInlineEdit(): void {
    if (this.activeInlineEdit) {
      const active = this.activeInlineEdit;
      this.activeInlineEdit = null;
      active.cancel();
    }
  }

  public showForElement(
    el: HTMLElement | null,
    listContext: ListContextInfo | null = null,
    allSelected?: HTMLElement[]
  ): void {
    if (this.activeInlineEdit && this.activeInlineEdit.element !== el) {
      this.finishCurrentInlineEdit();
    }
    const previousPrimary = this.activeElement;
    const previouslyEdited = new Set<HTMLElement>(this.allSelectedElements);
    if (previousPrimary) previouslyEdited.add(previousPrimary);
    this.activeElement = el;
    const previousSelection = this.allSelectedElements;
    this.allSelectedElements = allSelected && allSelected.length > 0 ? [...allSelected] : (el ? [el] : []);
    // Seleção trocada (outro primário, outro conjunto ou desseleção): invalida os controles do painel
    // anterior. Eventos tardios deles ainda gravam no alvo que capturaram (idempotente), mas o menu
    // de presets aberto fecha e um scrub em andamento termina sem aplicar mais nada.
    if (selectionChanged(previousPrimary, previousSelection, el, this.allSelectedElements)) {
      this.renderEpoch += 1;
      this.activeScrub?.cancel();
      this.closeFieldMenu();
    }
    // Quem deixou de ser editado (outro elemento ou desseleção) volta ao nível default: o inline do
    // preview de Hover/Foco não pode ficar preso e o estado ativo não pode ficar dessincronizado.
    for (const prev of previouslyEdited) {
      if (prev === el) continue;
      if (prev === previousPrimary || !this.allSelectedElements.includes(prev)) {
        this.store.releaseStatePreview(prev);
      }
    }
    if (!el && this.allSelectedElements.length === 0) {
      this.hudEl.style.display = 'none';
      this.closeFieldMenu();
      this.removeInlineToolbar();
      if (typeof document !== 'undefined') {
        document.querySelectorAll?.('[data-ajeito-editing-base]').forEach((node) => {
          node.removeAttribute('data-ajeito-editing-base');
        });
      }
      return;
    }

    const primary = el || this.allSelectedElements[0];
    const rec = this.store.ensureRecord(primary, listContext);
    if (detectCssModuleClass(rec.originalClasses).isExistingModule) {
      this.devModeFormat = 'css-modules';
    }
    this.applyContextualSections(primary, rec);
    this.hudEl.style.display = 'flex';
    this.hudEl.style.flexDirection = 'column';
    this.renderContent();
    this.positionNearElement(primary);
  }

  /**
   * Snapshot do alvo de edição do painel que está sendo desenhado. É o ÚNICO lugar que lê a seleção
   * viva para fins de escrita e só é chamado no render (bindHUDListeners): todo handler de controle
   * grava no snapshot, nunca no que estiver selecionado quando o evento disparar.
   */
  captureEditContext(el: HTMLElement, record: ElementModificationRecord): EditTargetSnapshot {
    return captureEditTargets(
      el,
      this.allSelectedElements,
      this.renderEpoch,
      record.behaviorContext?.activeStateTarget || 'default'
    );
  }

  /**
   * Aba de estado em que a edição deve cair: a que o painel exibia ao renderizar o controle (trocar de
   * aba sempre re-renderiza, então equivale à aba atual do painel vigente). Em controle órfão é a
   * única resposta correta: o elemento já voltou ao Padrão ao perder a seleção, e um `change` tardio
   * da aba Hover não pode cair no default (nem no estado do novo elemento).
   */
  resolveEditStateTarget(ctx: EditTargetSnapshot): InteractiveStateTarget {
    return (ctx.stateTarget as InteractiveStateTarget) || 'default';
  }

  /** Grava `prop` APENAS nos elementos do snapshot (ignora removidos do DOM), na aba de estado do snapshot. */
  applyEdit(
    ctx: EditTargetSnapshot,
    prop: string,
    val: string,
    options?: StyleChangeOptions
  ): void {
    const stateTarget = options?.stateTarget ?? this.resolveEditStateTarget(ctx);
    applyStyleToTargets(
      ctx.targets,
      prop,
      val,
      { ...options, stateTarget },
      (target, p, v, o) => this.store.recordStyleChange(target, p, v, o)
    );
  }

  /**
   * Remove a sobrescrita de `prop` APENAS nos elementos do snapshot, devolvendo cada um ao valor original
   * dele ("Padrão do elemento"). Na aba Padrão regrava o `before` do diff do usuário (o store trata como
   * "voltou ao original": remove o diff e o inline, com undo); em estados, remove o override do estado.
   * Alvos sem sobrescrita ficam como estão (cada alvo tem o próprio original: sem valor único para todos).
   */
  resetEditToOriginal(ctx: EditTargetSnapshot, prop: string): void {
    const stateTarget = this.resolveEditStateTarget(ctx);
    for (const target of ctx.targets) {
      if (!isEditableTarget(target)) continue;
      if (stateTarget !== 'default') {
        this.store.removeStateStyleOverride(target, prop, stateTarget);
        continue;
      }
      const record = this.store.getRecordForElement(target);
      const diff = record?.cascadeDiffs?.default?.[prop] || record?.styleDiff?.[prop];
      if (!diff || diff.isPreloaded || typeof diff.before !== 'string') continue;
      this.store.recordStyleChange(target, prop, diff.before, { stateTarget: 'default' });
    }
  }

  public refresh(): void {
    if (!this.activeElement) return;
    this.renderContent();
  }

  private positionNearElement(el: HTMLElement): void {
    if (this.userDraggedPosition) {
      this.hudEl.style.left = `${this.userDraggedPosition.x}px`;
      this.hudEl.style.top = `${this.userDraggedPosition.y}px`;
      return;
    }

    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const hudWidth = 320;
    const hudMargin = 12;
    const safetyMargin = 16;

    const hudRect = this.hudEl.getBoundingClientRect();
    const hudHeight = hudRect.height || this.hudEl.offsetHeight || 380;

    // Eixo Horizontal (X):
    // 1. Prioridade 1: posicionar à direita do elemento
    let left = rect.right + hudMargin;
    if (left + hudWidth > vw - safetyMargin || left < safetyMargin) {
      // 2. Se transbordar a borda direita (ou estiver fora à esquerda), tentar à esquerda
      left = rect.left - hudWidth - hudMargin;
      if (left < safetyMargin || left + hudWidth > vw - safetyMargin) {
        // 3. Se ambos colidirem (ex: elemento 100% da largura), alinhar à borda interna direita com margem de 16px
        left = Math.max(safetyMargin, vw - hudWidth - safetyMargin);
      }
    }

    // Eixo Vertical (Y): alinhar topo do HUD com topo do elemento e aplicar clamp rigoroso
    let top = rect.top;
    top = Math.max(64, Math.min(top, vh - hudHeight - 16));
    // A toolbar fica no rodapé (bottom 12px + 44px): o HUD termina acima dela
    const toolbarReserve = 64;
    if (top + hudHeight > vh - toolbarReserve) {
      top = Math.max(64, vh - toolbarReserve - hudHeight);
    }

    this.hudEl.style.left = `${Math.round(left)}px`;
    this.hudEl.style.top = `${Math.round(top)}px`;
  }
}
