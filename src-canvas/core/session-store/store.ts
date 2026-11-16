/**
 * Ajeito — Session Store (Estado Before/After, TargetScope, DesignFidelity, WCAG 2.1 e Undo)
 * Classe final `SessionStore`: guarda todas as mutações feitas pelo usuário na sessão atual, calcula o
 * contraste WCAG em tempo real e constrói o `AjeitoPayload` pronto para enviar ao Claude Code.
 * A implementação é uma cadeia de herança por responsabilidade (contrast -> tailwind-statics -> base ->
 * records -> state-preview -> style-records -> text-layout-records -> undo-redo -> persistence -> store).
 */

import type {
  AjeitoPayload,
  ElementModificationRecord,
} from '../../types/schema';
import { SessionStorePersistence } from './persistence';

/** Conta as instâncias iguais de um elemento na página (injetado pelo bootstrap; ver core/page-instances). */
export type PageInstanceCounter = (
  el: HTMLElement,
  rec: ElementModificationRecord
) => ElementModificationRecord['pageInstances'] | null;

export class SessionStore extends SessionStorePersistence {
  private pageInstanceCounter: PageInstanceCounter | null = null;

  /** Liga a contagem de instâncias iguais (`pageInstances`) recalculada a cada `buildPayload`. */
  public setPageInstanceCounter(counter: PageInstanceCounter | null): void {
    this.pageInstanceCounter = counter;
  }

  /**
   * Exporta o payload completo da sessão para enviar via `POST /apply` ao servidor do Ajeito.
   */
  public buildPayload(): AjeitoPayload {
    const activeModifications: ElementModificationRecord[] = [];
    for (const [el, rec] of this.records.entries()) {
      if (!SessionStore.hasModifications(rec)) continue;
      // Elemento que saiu do DOM (HMR/remount): a prévia sumiu junto e o seletor pode apontar
      // para outro nó; não vai para o agente.
      if (el.isConnected === false) continue;
      // O instantâneo da última edição pode estar velho (outra edição mudou o fundo de um
      // ancestral, HMR trocou classes): recalcula agora, sobre o DOM atual, no estado default.
      rec.accessibilityCheck = this.computeContrastInDefaultState(el, rec);
      // Quantas instâncias iguais a página tem agora ("Esta tela" altera todas); falha não bloqueia o envio.
      if (this.pageInstanceCounter) {
        try {
          const info = this.pageInstanceCounter(el, rec);
          if (info) rec.pageInstances = info;
        } catch {
          // contagem é informativa
        }
      }
      activeModifications.push(rec);
    }

    return {
      sessionId: this.sessionId,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight,
      },
      designFidelity: this.designFidelity,
      userNotes: this.userNotes.trim() || undefined,
      // Opcional: só aparece quando a página está em tema escuro (payload do tema claro inalterado).
      ...(SessionStore.detectPageColorScheme().scheme === 'dark' ? { colorScheme: 'dark' as const } : {}),
      modifications: activeModifications.map((rec) => SessionStore.slimRecordForPayload(rec)),
    };
  }

  /**
   * Contraste do elemento no nível default da cascata. Se o HUD está mostrando outra aba
   * (Hover/Foco...), o inline do preview tem os valores desse estado: troca para default só
   * durante a leitura e devolve exatamente o mesmo estado de preview em seguida.
   */
  private computeContrastInDefaultState(
    el: HTMLElement,
    rec: ElementModificationRecord
  ): ElementModificationRecord['accessibilityCheck'] {
    const active = rec.behaviorContext?.activeStateTarget || 'default';
    const previewing =
      active !== 'default' &&
      typeof el.getAttribute === 'function' &&
      el.getAttribute('data-ajeito-state-target') === active;
    if (!previewing) return this.computeContrast(el);
    try {
      this.applyStatePreview(el, 'default');
      return this.computeContrast(el);
    } finally {
      this.applyStatePreview(el, active);
    }
  }

  /**
   * Quantas modificações do payload têm contraste abaixo do WCAG AA que vale alertar (ver
   * `isContrastAlertRelevant`): container sem texto direto e sem diff de cor/fundo/opacidade não
   * conta. O `accessibilityCheck` continua no payload; só o alerta da barra é filtrado.
   */
  public countContrastAlerts(payload: AjeitoPayload): number {
    const byId = new Map<string, HTMLElement>();
    for (const [el, rec] of this.records.entries()) byId.set(rec.id, el);
    let n = 0;
    for (const mod of payload.modifications) {
      const el = byId.get(mod.id);
      if (SessionStore.isContrastAlertRelevant(mod, SessionStore.hasDirectTextNode(el))) n++;
    }
    return n;
  }

  /**
   * Remove redundância do registro antes do envio ao agente: `memoizedProps` é apenas um alias
   * ergonômico de `props` nos frames do `componentStack`. `behaviorContext.componentProps` é mantido
   * porque descreve as props do elemento selecionado (nó host), distintas das do componente.
   */
  private static slimRecordForPayload(rec: ElementModificationRecord): ElementModificationRecord {
    const componentStack = rec.componentStack.map((frame) => {
      const { memoizedProps: _alias, ...rest } = frame;
      return rest;
    });
    return { ...rec, componentStack };
  }
}
