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
import { renderAccordionSection, renderColorChip, renderNumberField, renderSelectField } from './floating-hud/field-controls';
import type { ColorChipOptions } from './floating-hud/field-controls';
import { findFirstEditableTextNode, toggleInlineCodeFormat, removeInlineToolbar, enableInlineTextEdit } from './floating-hud/inline-edit';
import { renderContent } from './floating-hud/render-content';
import { bindHUDListeners } from './floating-hud/bind-listeners';
import { DesignSystemControls } from './floating-hud/design-system-controls';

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
  onClose?: () => void;
  onResizeDimension?: (el: HTMLElement, dimension: 'width' | 'height', value: number) => void;
  onReorderSelected?: (delta: -1 | 1) => boolean;
  onNudgeSelected?: (dx: number, dy: number, isShiftHeld: boolean) => void;
  gridTrackEditor?: import('./grid-editor').GridTrackEditor;
  containerGuides?: import('./container-guides').ContainerGuides;
  onStructureEdit?: (edit: import('./floating-hud/layout-actions').HudStructureEdit) => void;
  readonly designSystem = new DesignSystemControls();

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
  hudDockPreset: 'auto' | 'right' | 'left' | 'bottom' = 'auto';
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
    this.hudEl.addEventListener('toggle', () => this.reposition(), true);

    this.boundMenuOutsidePointer = (e: Event) => this.handleMenuOutsidePointer(e);
    this.boundMenuViewportChange = () => this.closeFieldMenu();
    this.createFieldMenu();
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', () => this.reposition());
      window.visualViewport?.addEventListener('resize', () => this.reposition());
      window.visualViewport?.addEventListener('scroll', () => this.reposition());
    }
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

  renderColorChip(opts: ColorChipOptions): string {
    return renderColorChip.call(this, opts);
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

  public setHudPositionPreset(preset: 'auto' | 'right' | 'left' | 'bottom'): void {
    this.hudDockPreset = preset;
    const viewport = window.visualViewport;
    const vw = viewport?.width || window.innerWidth;
    const vh = viewport?.height || window.innerHeight;
    const minX = (viewport?.offsetLeft || 0) + 8;
    const minY = (viewport?.offsetTop || 0) + 8;
    const bottom = minY + vh - 124;
    const hud = this.hudEl.getBoundingClientRect();
    const hudW = hud.width || Math.min(320, vw - 16);
    const hudH = hud.height || 360;
    const maxX = Math.max(minX, minX + vw - hudW - 16);
    const maxY = Math.max(minY, bottom - hudH);

    if (preset === 'auto') {
      this.userDraggedPosition = null;
    } else if (preset === 'left') {
      this.userDraggedPosition = { x: minX, y: minY + 12 };
    } else if (preset === 'right') {
      this.userDraggedPosition = { x: maxX, y: minY + 12 };
    } else if (preset === 'bottom') {
      this.userDraggedPosition = { x: Math.round((minX + maxX) / 2), y: maxY };
    }
    this.reposition();
    const labels = { auto: 'Automático', right: 'Direita', left: 'Esquerda', bottom: 'Inferior' } as const;
    this.onToast?.(`Posição do painel: ${labels[preset]}`, 'info');
  }

  public nudgeHudPosition(dx: number, dy: number): void {
    const rect = this.hudEl.getBoundingClientRect();
    const base = this.userDraggedPosition || { x: rect.left, y: rect.top };
    this.hudDockPreset = 'auto';
    this.userDraggedPosition = { x: base.x + dx, y: base.y + dy };
    this.reposition();
  }

  public reposition(): void {
    if (!this.activeElement || this.hudEl.style.display === 'none') return;
    const viewport = window.visualViewport;
    const vw = viewport?.width || window.innerWidth;
    const vh = viewport?.height || window.innerHeight;
    const minX = (viewport?.offsetLeft || 0) + 8;
    const minY = (viewport?.offsetTop || 0) + 8;
    const bottom = minY + vh - 124;
    const compact = vw < 680;
    this.hudEl.style.width = `${Math.min(320, vw - 16)}px`;
    this.hudEl.style.maxHeight = `${Math.max(80, bottom - minY)}px`;
    const hud = this.hudEl.getBoundingClientRect();
    const target = this.activeElement.getBoundingClientRect();
    const maxX = minX + vw - hud.width - 16;
    const maxY = bottom - hud.height;
    const naturalX = target.right + 12 <= maxX ? target.right + 12 : target.left - hud.width - 12;
    const x = compact ? maxX : this.userDraggedPosition?.x ?? (naturalX >= minX ? naturalX : maxX);
    const y = compact ? maxY : this.userDraggedPosition?.y ?? target.top;
    const left = Math.max(minX, Math.min(maxX, x));
    const top = Math.max(minY, Math.min(maxY, y));
    this.hudEl.style.left = `${Math.round(left)}px`;
    this.hudEl.style.top = `${Math.round(top)}px`;
  }
}
