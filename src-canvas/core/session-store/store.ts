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

export class SessionStore extends SessionStorePersistence {
  /**
   * Exporta o payload completo da sessão para enviar via `POST /apply` ao servidor do Ajeito.
   */
  public buildPayload(): AjeitoPayload {
    const activeModifications = Array.from(this.records.values()).filter((rec) =>
      SessionStore.hasModifications(rec)
    );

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
