/**
 * Ajeito — Contrato de Dados Central (SDD Schema)
 * Define a comunicação entre o Canvas Interativo no navegador (Main World)
 * e a Agent Skill no Claude Code / Cursor via localhost:4747.
 */

export type CanvasActionType =
  | 'resized'
  | 'style-changed'
  | 'text-edited'
  | 'drag-nudged'           // Pós-MVP
  | 'reordered'             // Pós-MVP
  | 'corner-radius-dragged' // Pós-MVP
  | 'padding-dragged'       // Pós-MVP
  | 'wcag-autofix';         // Auto-correção de contraste WCAG (botão do HUD)

/**
 * Define ONDE a alteração de um componente deve ser aplicada pelo Agente:
 * - 'instance-only': Edita apenas a chamada na tela/página atual (Call-Site override via className/props).
 * - 'component-definition': Edita o arquivo base do componente (ex: src/components/ui/button.tsx) afetando todo o app.
 * - 'design-system-and-docs': Edita o componente base, atualiza tokens globais (globals.css / tailwind.config) E documenta no DESIGN.md.
 */
export type TargetScopeMode =
  | 'instance-only'
  | 'component-definition'
  | 'design-system-and-docs';

/**
 * Define como o Agente deve tratar medidas quebradas (ex: 13px, 23px) e cores fora dos tokens:
 * - 'snap-to-system': Arredonda arrastes próximos para a escala do Design System (ex: Grid de 4pt/8pt, tokens de cor e variantes de Átomos).
 * - 'exact-pixel': Força o uso exato do valor arbitrário escolhido pelo usuário (ex: p-[13px], bg-[#1a2b3c]), mesmo fora do múltiplo de 8.
 */
export type DesignFidelityMode = 'snap-to-system' | 'exact-pixel';

/**
 * Classificação em Design Atômico inferida pelo caminho do arquivo e complexidade do componente:
 * - 'atom': Componentes base indivisíveis (/ui/, /atoms/, Button, Input, Badge, Icon, Avatar).
 * - 'molecule': Grupos simples de átomos (/molecules/, SearchBar, FormField, StatCard, NavItem).
 * - 'organism': Seções complexas (/organisms/, Header, PricingTable, Sidebar, HeroSection).
 * - 'page': Templates ou rotas (/app/, /pages/, /views/).
 */
export type AtomicDesignRole = 'atom' | 'molecule' | 'organism' | 'page';

/**
 * Define se a edição em um item repetido (.map) vale para toda a lista ou apenas para o índice clicado.
 */
export type ListScopeMode = 'all-items' | 'single-item';

/**
 * Categorias de comportamentos interativos detectados em um componente:
 * - 'clickable': Elementos clicáveis (onClick, button, a[href], role="button", cursor pointer).
 * - 'hoverable': Possui estilos ou listeners de hover (classes hover:*, onMouseEnter/Leave).
 * - 'focusable': Recebe foco de teclado ou entrada (focus:*, focus-visible:*, tabIndex >= 0, inputs).
 * - 'toggleable': Alterna estado marcado/desmarcado (data-state=checked, switch, checkbox, aria-pressed).
 * - 'collapsible': Expande/recolhe conteúdo (data-state=open/closed, aria-expanded, dropdown, accordion, dialog, popover).
 * - 'stateful': Possui gerenciamento de estado interno via hooks React (useState, useReducer) ou Vue setupState.
 * - 'form-control': Elemento de controle de formulário nativo ou customizado (input, textarea, select, form).
 * - 'animated': Possui transições CSS ou animações vinculadas a mudanças de estado.
 */
export type ComponentBehaviorType =
  | 'clickable'
  | 'hoverable'
  | 'focusable'
  | 'toggleable'
  | 'collapsible'
  | 'stateful'
  | 'form-control'
  | 'animated';

/**
 * Estado alvo ativo para edição visual no HUD:
 * - 'default': Edita o estilo base padrão do elemento.
 * - 'hover': Edita especificamente a variante de hover (classes hover:*).
 * - 'focus': Edita especificamente a variante de foco (classes focus:* ou focus-visible:*).
 * - 'active': Edita a variante pressionada/ativa (classes active:*).
 * - 'open': Edita a variante condicional de estado aberto (classes data-[state=open]:* ou aria-expanded:*).
 */
export type InteractiveStateTarget =
  | 'default'
  | 'hover'
  | 'focus'
  | 'active'
  | 'open'
  | 'disabled';

export interface RscDetectionResult {
  isRSC: boolean;
  renderEnv: 'server' | 'client';
  confidence: 'high' | 'medium' | 'low';
  reason: string;
}

/**
 * Informações completas sobre comportamentos e estados detectados em um componente.
 * Utilizado pelo Canvas para renderizar badges e seletores de estado no HUD, e pelo
 * Agente (Claude/Gemini/Cursor) para harmonizar regras CSS sem quebrar interatividade.
 */
export interface ComponentBehaviorInfo {
  hasBehaviors: boolean;
  isInteractive: boolean;
  types: ComponentBehaviorType[];
  eventHandlers: string[];
  detectedStates: string[];
  stateAttributes: Record<string, string>;
  behavioralClasses: string[];
  hasStateHooks: boolean;
  activeStateTarget: InteractiveStateTarget;
  cssImpactNotes: string[];
  isRSC?: boolean;
  renderEnv?: 'server' | 'client';
  rscReason?: string;
  componentProps?: PropBag;
}

export interface ComponentStackFrame {
  componentName: string;            // ex: "Button" (0: atom) -> "PricingCard" (1: molecule) -> "PricingPage" (2: page)
  fileName: string | null;          // ex: "src/components/ui/button.tsx"
  lineNumber: number | null;
  columnNumber?: number | null;
  isDesignSystemPrimitive: boolean; // true se o caminho contiver "/ui/", "/atoms/", "/molecules/", "/design-system/"
  atomicRole: AtomicDesignRole;     // Inferido pelo caminho da pasta ou estrutura do componente
  props?: PropBag;      // Props extraídas e higienizadas de memoizedProps
  memoizedProps?: PropBag; // Alias ergonômico direto para memoizedProps higienizadas
  isServerComponent?: boolean;     // true se detectado como React Server Component (RSC)
  renderEnv?: 'server' | 'client';  // Ambiente de execução do componente ('server' para RSC, 'client' para RCC)
  rscReason?: string;               // Diagnóstico da heurística de detecção RSC
}

export interface ReactComponentHierarchyItem {
  componentName: string;            // ex: "Button", "PricingCard", "PricingSection"
  fileName: string | null;          // ex: "src/components/ui/button.tsx"
  lineNumber: number | null;
  columnNumber?: number | null;
  atomicRole: AtomicDesignRole;     // 'atom' | 'molecule' | 'organism' | 'page'
  isDesignSystemPrimitive: boolean;
  domElement: HTMLElement;          // Nó raiz do DOM renderizado por este componente
  depthIndex: number;               // Profundidade na árvore de componentes (0 = mais interno)
}

export interface ListContextInfo {
  isLikelyListItem: boolean;        // true se houver irmãos adjacentes com mesma tag e classes similares
  siblingCount: number;             // ex: 3 cards num grid
  itemIndex: number;                // ex: 1 (segundo card, base 0)
  listScope: ListScopeMode;         // Escolhido pelo usuário no HUD (padrão: 'all-items' para estilo, 'single-item' para texto)
  isMapIteration?: boolean;         // true se inferido como iteração de .map() / v-for
  itemKey?: string | null;          // key do React Fiber / Vue v-for se detectada
}

export interface StyleValueDiff {
  before: string;
  after: string;
  tailwindIntent?: string;          // Heurística do Ajeito (ex: "rounded-2xl", "gap-6", "bg-slate-900", "p-[13px]")
  tokenName?: string;               // Token oficial do Design System/Tailwind (ex: "slate-900", "blue-500", "white")
  exactValueRequested?: boolean;    // true se o usuário digitou manualmente um valor fora do grid 8pt ou segurou Shift no arraste
  stateTarget?: InteractiveStateTarget; // ex: 'default', 'hover', 'focus', 'active', 'open', 'disabled'
  inheritedFromBase?: boolean;      // true se o valor é herdado da base na cascata CSS
  isPreloaded?: boolean;            // true se o valor foi pré-carregado a partir das classes existentes no HTML/JSX
  // Opcional (1.19+): presente só quando a edição foi feita com a página em tema escuro. Com a variante
  // `dark:` do Tailwind em uso no projeto, a `tailwindIntent` de cor já vem prefixada com `dark:`.
  colorScheme?: ColorSchemeName;
}

/** Tema de cor ativo da página no momento da edição. */
export type ColorSchemeName = 'light' | 'dark';

export type ComponentPropValue = string | boolean | null;

export interface ComponentPropDiff {
  prop: string;
  type: 'choice' | 'text' | 'visibility' | 'boolean';
  before: ComponentPropValue;
  after: ComponentPropValue;
  attribute?: string;
  slot?: string;
}

/**
 * Fronteira do elemento selecionado (opcional, 1.19+): `<iframe>` (caixa opaca, conteúdo não editável)
 * ou elemento dentro de Shadow DOM aberto (selectorPath relativo à shadow root).
 */
export interface SelectionBoundaryContext {
  kind: 'iframe' | 'shadow-dom';
  contentEditable: boolean;          // false para iframe: só a caixa do <iframe> é editável
  sameOrigin?: boolean;              // iframe: documento interno acessível (mesmo assim não é editado)
  iframeSrc?: string;
  shadowHostSelectors?: string[];    // seletores dos hosts, do mais externo ao mais interno
  warning: string;                   // aviso em pt-BR exibido no HUD e repassado ao agente
}

export interface AccessibilityContrastCheck {
  foregroundHex: string;
  backgroundHex: string;
  contrastRatio: number;            // ex: 3.12 (calculado via luminância relativa WCAG 2.1)
  wcagLevel: 'AAA' | 'AA' | 'AA-Large' | 'FAIL';
  isLargeText?: boolean;
  backgroundType?: 'solid' | 'gradient' | 'image';
  sampledBackgrounds?: string[];    // Amostras de cores extraídas de gradiente, imagem ou fundo sólido
  minContrastRatio?: number;        // Pior caso de contraste (crítico para WCAG 2.1 em gradientes/imagens)
  maxContrastRatio?: number;        // Melhor caso de contraste amostrado
  worstBackgroundHex?: string;      // Cor de fundo do ponto mais desafiador da amostragem
  autoFixHex?: string;              // Sugestão matemática de auto-correção para atingir >= 4.5:1
  canAutoFix?: boolean;             // true se contraste atual < 4.5:1 e há correção disponível
}

export interface ResponsiveGuardInfo {
  applied: boolean;
  guardType: 'max-width' | 'min-height' | 'none';
  breakpointSafe: boolean;
  warningNote?: string;
}

export interface GridSpanDiff {
  type: 'column' | 'row';
  span: number;
  totalTracks: number;
  tailwindIntent?: string;
}

export interface AnchorCompensationDiff {
  deltaX: number;
  deltaY: number;
  axes: ('west' | 'north')[];
  method: 'margin' | 'position';
}

export interface GeometryDimensionDiff {
  before: string;
  after: string;
  matchesParentWidth?: boolean;
  exactValueRequested?: boolean;
  tailwindIntent?: string;
  anchorCompensated?: boolean;
  responsiveGuard?: ResponsiveGuardInfo;
}

export type NudgeLayoutTranslation = 'auto-margin' | 'gap' | 'margin';

export interface NudgeOffsetDiff {
  deltaX: number;
  deltaY: number;
  suggestedCss: string;             // ex: "ml-auto", "gap-6", "mt-4 ml-2"
  exactValueRequested?: boolean;
  layoutTranslation?: NudgeLayoutTranslation;
  suggestedParentCss?: string;      // ex: "gap-6" ou "gap-x-4" quando traduzido para gap no container pai
  autoMarginDirection?: 'left' | 'right' | 'top' | 'bottom';
  gapValuePx?: number;
}

export interface ReorderLayoutAction {
  type: 'reorder-in-parent';
  previousIndex: number;
  newIndex: number;
  parentSelector: string;
  isMapList?: boolean;              // true se faz parte de uma coleção mapeada via .map() / v-for
  itemKey?: string | null;          // prop key do React Fiber (ex: item.id ou "card-1")
  siblingKeys?: (string | null)[];  // chaves de todos os irmãos na lista ordenada
  suggestedAction?: string;         // Instrução clara para o Agente (reordenar array vs mover nó JSX)
}

/** Referências do DOM inicial ou seletores de nós criados em uma operação anterior do lote. */
export interface StructureAction {
  id: string;
  sequence: number;
  type: 'insert' | 'duplicate' | 'remove' | 'wrap' | 'move';
  anchor: string;
  targets: string[];
  parent?: string;
  before?: string;
  created?: string;
  tag?: 'div' | 'p' | 'span' | 'button';
  text?: string;
}

export type PreservedChildType = 'icon' | 'badge' | 'interpolation' | 'element';

export interface PreservedChildNodeInfo {
  type: PreservedChildType;
  tagName: string;
  className?: string;
  outerHtmlSnippet: string;
  fiberComponentName?: string;
  index?: number;
}

export interface RichTextFormatTag {
  tag: 'strong' | 'b' | 'em' | 'i' | 'u' | 'code' | 's';
  text: string;
  tailwindClass?: string;
}

export interface TextContentDiff {
  changed: boolean;
  original: string;
  current: string;
  originalHtml?: string;
  currentHtml?: string;
  hasPreservedChildren?: boolean;
  preservedChildren?: PreservedChildNodeInfo[];
  hasInterpolations?: boolean;
  interpolationHints?: string[];
  richTextTags?: RichTextFormatTag[];
  suggestedReplacement?: string;
}

export interface ComputedLayoutContext {
  parentDisplay: string;            // ex: "flex", "grid", "block"
  parentFlexDirection?: string;     // ex: "row", "column"
  parentAlignItems?: string;
  parentJustifyContent?: string;
  parentGap?: string;
  activeBreakpointWidth: number;    // ex: 1440 (protege classes responsivas sm:/md:/lg:)
}

export interface ElementModificationRecord {
  id: string;                       // ex: "ajeito-1"
  tagName: string;                  // ex: "button", "div", "h2"
  selectorPath: string;             // ex: "main > section.pricing > div:nth-child(2) > button"
  // Pilha ordenada do elemento clicado (0: Átomo) -> (1: Molécula/Organismo) -> (2: Página)
  componentStack: ComponentStackFrame[];
  // Escopo escolhido pelo usuário no HUD Flutuante (padrão: 'instance-only')
  targetScope: TargetScopeMode;
  listContext: ListContextInfo;
  behaviorContext: ComponentBehaviorInfo;
  originalClasses: string;
  computedContext: ComputedLayoutContext;
  canvasActions: CanvasActionType[];
  geometryDiff?: {
    width?: GeometryDimensionDiff;
    height?: GeometryDimensionDiff;
    nudgeOffset?: NudgeOffsetDiff;
    anchorCompensation?: AnchorCompensationDiff;
    gridSpan?: GridSpanDiff;
    aspectRatioLocked?: boolean;
  };
  layoutAction?: ReorderLayoutAction;
  structureActions?: StructureAction[];
  componentPropsDiff?: ComponentPropDiff[];
  styleDiff: Record<string, StyleValueDiff>;
  // Estrutura hierárquica da cascata CSS: propriedades subordinadas a cada comportamento/estado
  cascadeDiffs?: Partial<Record<InteractiveStateTarget, Record<string, StyleValueDiff>>>;
  accessibilityCheck?: AccessibilityContrastCheck;
  textDiff?: TextContentDiff;
  boundaryContext?: SelectionBoundaryContext; // Opcional: iframe / Shadow DOM (ver SelectionBoundaryContext)
  // Opcional (1.22+): quantas instâncias iguais deste elemento existem na página atual (inclui o próprio).
  // 'component' = mesmo componente (nome + arquivo) via React Fiber; 'classes' = mesma tag + mesmas classes.
  // "Esta tela" altera TODAS essas instâncias; "Componente" altera o componente no produto inteiro.
  pageInstances?: {
    count: number;
    matchStrategy: PageInstanceMatchStrategy;
  };
}

/** Como as instâncias iguais da página foram reconhecidas (ver `ElementModificationRecord.pageInstances`). */
export type PageInstanceMatchStrategy = 'component' | 'classes';

export interface AjeitoPayload {
  sessionId: string;
  attemptId?: string;
  timestamp: string;
  url: string;
  viewport: {
    width: number;
    height: number;
  };
  designFidelity: DesignFidelityMode; // Escolhido na TopBar ('snap-to-system' por padrão, ou 'exact-pixel')
  userNotes?: string;                 // Observação opcional digitada pelo usuário na barra do Ajeito
  colorScheme?: ColorSchemeName;      // Opcional (1.19+): tema ativo da página ao montar o payload
  modifications: ElementModificationRecord[];
}

/**
 * Eventos trafegados no Canal SSE Bidirecional entre Navegador, Servidor e Agente
 */
export type SSEEventName =
  | 'handshake'
  | 'ping'
  | 'apply'
  | 'apply-ack'
  | 'agent-status'
  | 'apply-status'
  | 'agent-listening'
  | 'toast'
  | 'reload'
  | 'highlight'
  | 'selection-change';

export interface SSEMessagePayload<T = unknown> {
  event: SSEEventName | string;
  data: T;
  clientId?: string;
  senderRole?: 'browser' | 'cli' | 'agent' | 'server';
  target?: 'all' | 'browser' | 'cli' | 'agent';
  timestamp?: number;
}

export interface AgentStatusEvent {
  message: string;
  progress?: number;
  phase?: 'analyzing' | 'editing' | 'verifying' | 'done' | 'error';
}

/** Fase do ciclo de aplicação de um payload (`POST /apply` -> agente -> código). */
export type ApplyStatusPhase = 'queued' | 'delivered' | 'working' | 'done' | 'failed';

/**
 * Evento SSE `apply-status` (1.22+): progresso da aplicação do último payload, emitido pelo servidor
 * (`queued`/`delivered` ao receber o `/apply`) e pelo agente (`working`/`done`/`failed`).
 */
export interface ApplyStatusEvent {
  phase: ApplyStatusPhase;
  message?: string;
  sessionId?: string | null;
  attemptId?: string;
  expiresAt?: number;
  automatic?: boolean;
  at: number;
}

export interface ToastNotificationEvent {
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error';
  durationMs?: number;
  /** `'applied'`: mensagem adicional do `ajeito verify`. */
  kind?: string;
  attemptId?: string;
}

/**
 * Detalhes de um erro de sintaxe AST identificado antes da gravação em disco.
 */
export interface AstValidationError {
  rule: string;
  message: string;
  line: number;
  column: number;
  snippet?: string;
}

/**
 * Resultado da auditoria de sintaxe AST executada no Fast-Path / Handoff.
 */
export interface AstValidationResult {
  valid: boolean;
  language: string;
  errors: AstValidationError[];
}

/**
 * Resultado da operação de gravação segura com proteção contra quebra de AST.
 */
export interface SafeWriteResult {
  success: boolean;
  blocked: boolean;
  filePath: string;
  bytesWritten?: number;
  backupCreated?: boolean;
  backupPath?: string | null;
  error?: AstValidationError;
  allErrors?: AstValidationError[];
  formattedReport?: string;
  validation?: AstValidationResult;
}

/** Geometria do registro (width/height/nudge/anchor/grid) e a chave de dimensão espelhada de `styleDiff`. */
export type GeometryDiffMap = NonNullable<ElementModificationRecord['geometryDiff']>;
export type GeometryDimensionKey = 'width' | 'height';

/** Opções de `recordStyleChange` (e de tudo que o encaminha: HUD, drag, undo/redo). */
export interface StyleChangeOptions {
  actionType?: CanvasActionType;
  exactValueRequested?: boolean;
  tailwindIntent?: string;
  tokenName?: string;
  stateTarget?: InteractiveStateTarget;
  anchorCompensated?: boolean;
  responsiveGuard?: ResponsiveGuardInfo;
}

/** Detalhes opcionais de `recordTextChange` (HTML antes/depois, filhos preservados, interpolações). */
export interface TextEditDetails {
  originalHtml?: string;
  currentHtml?: string;
  preservedChildren?: PreservedChildNodeInfo[];
  hasInterpolations?: boolean;
  interpolationHints?: string[];
  richTextTags?: RichTextFormatTag[];
  suggestedReplacement?: string;
}

/**
 * `CSSStyleDeclaration` (inline ou computada) lida/escrita por nome dinâmico de propriedade
 * (camelCase, vindo de `styleDiff`): o DOM tipa só as chaves conhecidas, daí o índice de string.
 */
export type CssPropertyBag = Record<string, string>;

/**
 * Internals de framework (React Fiber, `type`, `_debugOwner`, `_debugInfo`, props; instância Vue):
 * API NÃO pública, o formato muda por versão e por bundler (Next/Vite), então não há tipo estável.
 * Ficam como `any` nomeado e sempre defensivo (checam `typeof`/`Array.isArray` antes de usar).
 */
export type FrameworkInternal = any;

/** Objeto de props genérico (props React/Vue extraídas e higienizadas): chaves e valores arbitrários. */
export type PropBag = Record<string, unknown>;
