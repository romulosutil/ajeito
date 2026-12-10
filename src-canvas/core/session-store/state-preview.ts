/**
 * Ajeito — Session Store (estado/cascata): aba de estado ativa (default/hover/focus/active/open/disabled),
 * preview ao vivo no inline style + folha de simulação, estilo efetivo (base -> estado) e leitura do
 * computed do elemento SEM estado.
 */

import type { CssPropertyBag, ElementModificationRecord, InteractiveStateTarget } from '../../types/schema';
import {
  buildPreviewCss,
  isSafeAjeitoId,
} from '../tailwind-colors';
import { SessionStoreRecords } from './records';

/** Chromium serializa os aliases flex-start/end como flow-start/end. O HUD grava a grafia legada. */
export function normalizeFlexAlignmentValue(prop: string, value: string): string {
  if (prop !== 'justifyContent' && prop !== 'alignItems' && prop !== 'alignContent') return value;
  if (value === 'flow-start') return 'flex-start';
  if (value === 'flow-end') return 'flex-end';
  return value;
}

export class SessionStoreStatePreview extends SessionStoreRecords {
  public invalidateComputedStyles(): void {
    this.baseComputedCache = new WeakMap();
  }

  /**
   * Atualiza o estado interativo alvo da edição no HUD ('default', 'hover', 'focus', 'active', 'open').
   * Aplica preview em tempo real no elemento conforme a cascata CSS.
   */
  public setElementStateTarget(el: HTMLElement, target: InteractiveStateTarget): void {
    const record = this.ensureRecord(el);
    record.behaviorContext.activeStateTarget = target;
    this.applyStatePreview(el, target);
    this.emitChange();
  }

  /**
   * Aplica a cascata CSS no inline style do elemento para simulação ao vivo do estado ativo
   * e sincroniza as regras de :hover / :focus / :active na folha de estilo de preview
   * para não destruir o comportamento interativo nativo do componente.
   */
  public applyStatePreview(el: HTMLElement, target: InteractiveStateTarget): void {
    const record = this.records.get(el);
    if (!record) return;

    // Atribui ID determinístico para escopo da folha dinâmica
    const currentId = typeof el.getAttribute === 'function' ? el.getAttribute('data-ajeito-id') : null;
    if (typeof el.setAttribute === 'function' && !isSafeAjeitoId(currentId)) {
      el.setAttribute('data-ajeito-id', record.id);
    }

    if (target !== 'default') {
      if (typeof el.setAttribute === 'function') {
        el.setAttribute('data-ajeito-state-target', target);
      }
      if (typeof el.removeAttribute === 'function') {
        el.removeAttribute('data-ajeito-editing-base');
      }
    } else {
      if (typeof el.removeAttribute === 'function') {
        el.removeAttribute('data-ajeito-state-target');
      }
      if (typeof el.setAttribute === 'function') {
        el.setAttribute('data-ajeito-editing-base', 'true');
      }
    }

    // Propriedades registradas em qualquer nível da cascata
    const propsToApply = new Set<string>();
    if (record.cascadeDiffs) {
      for (const st of ['default', 'hover', 'focus', 'active', 'open', 'disabled'] as InteractiveStateTarget[]) {
        const branch = record.cascadeDiffs[st];
        if (branch) {
          for (const k of Object.keys(branch)) {
            propsToApply.add(k);
          }
        }
      }
    }

    // 1. Aplica o nível base (default). Sem diff no base, a propriedade volta ao valor INLINE
    // AUTORAL (ex.: style="color:red" do próprio HTML), nunca a '' (isso apagava o style autoral).
    for (const prop of propsToApply) {
      const baseDiff = record.cascadeDiffs?.default?.[prop];
      if (baseDiff) {
        SessionStoreStatePreview.writeInlinePreview(el, prop, baseDiff);
      } else {
        (el.style as unknown as CssPropertyBag)[prop] = this.getAuthorialInline(el, prop);
      }
    }
    // O background-image:none que o preview de um estado escreve não pode vazar ao voltar ao base
    if (propsToApply.has('backgroundColor') && !propsToApply.has('backgroundImage')) {
      el.style.backgroundImage = this.getAuthorialInline(el, 'backgroundImage');
    }

    // 2. Se o estado selecionado for uma pseudo-classe (hover, focus, active, open, disabled), aplica seus overrides subordinados
    if (target !== 'default' && record.cascadeDiffs?.[target]) {
      for (const [prop, diff] of Object.entries(record.cascadeDiffs[target])) {
        SessionStoreStatePreview.writeInlinePreview(el, prop, diff);
      }
      if (record.cascadeDiffs[target]['backgroundColor'] && !record.cascadeDiffs[target]['backgroundImage']) {
        el.style.backgroundImage = 'none';
      }
    }

    // 3. Sincroniza a folha de estilo de simulação dinâmica para preservar :hover e :focus reais
    this.syncDynamicPreviewStylesheet(el, record, target);
  }

  /**
   * Valor inline AUTORAL (style="..." original do HTML/JSX, anterior a qualquer preview do Ajeito)
   * de uma propriedade. '' quando o elemento não tinha essa propriedade inline.
   */
  protected getAuthorialInline(el: HTMLElement, prop: string): string {
    if (typeof document === 'undefined') return '';
    const original = this.originalStyleAttrs.get(el);
    if (!original) return '';
    let probe = this.authorialInlineProbes.get(el);
    if (!probe) {
      probe = document.createElement('div');
      probe.setAttribute('style', original);
      this.authorialInlineProbes.set(el, probe);
    }
    return String((probe.style as unknown as CssPropertyBag)[prop] || '');
  }

  /**
   * Solta o preview de estado de um elemento que deixou de ser editado (outro elemento selecionado
   * ou desseleção): reaplica só o nível default, remove os atributos de edição, zera o estado
   * ativo e devolve à folha de preview TODAS as regras de estado (hover/focus reais voltam a
   * funcionar). Sem isso o inline do Hover ficava preso no elemento anterior.
   */
  public releaseStatePreview(el: HTMLElement): void {
    if (!el) return;
    const record = this.records.get(el);
    if (record) {
      if (record.behaviorContext) record.behaviorContext.activeStateTarget = 'default';
      this.applyStatePreview(el, 'default');
    }
    if (typeof el.removeAttribute === 'function') {
      el.removeAttribute('data-ajeito-state-target');
      el.removeAttribute('data-ajeito-editing-base');
    }
    if (record) this.syncDynamicPreviewStylesheet(el, record, 'default');
  }

  /**
   * Escreve o valor do diff no inline do preview. Override do usuário marcado importante (`!bg-red-500`
   * herdado da classe da página) é escrito com prioridade `important`; sem isso a classe `!` da página
   * venceria o inline e a edição não apareceria na tela. Entradas pré-carregadas (valor que a página
   * já tem) e elementos sem `style.setProperty` seguem a atribuição simples.
   */
  protected static writeInlinePreview(
    el: HTMLElement,
    prop: string,
    diff: { after: string; tailwindIntent?: string; isPreloaded?: boolean }
  ): void {
    const value = SessionStoreStatePreview.toInlinePreviewValue(prop, diff);
    if (
      value &&
      !diff.isPreloaded &&
      SessionStoreStatePreview.isImportantTailwindIntent(diff.tailwindIntent) &&
      typeof el.style.setProperty === 'function'
    ) {
      el.style.setProperty(prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`), value, 'important');
      return;
    }
    (el.style as unknown as CssPropertyBag)[prop] = value;
  }

  /**
   * Converte tokens internos da cascata em CSS válido para o style inline do preview.
   * `transitionProperty` guarda tokens do Tailwind ("colors", "shadow"); escrevê-los crus gerava
   * `transition-property: colors` (inválido) e `transition` virava `all` (mais amplo que o Tailwind v3).
   */
  public static toInlinePreviewValue(prop: string, diff: { after: string; tailwindIntent?: string }): string {
    const value = diff?.after ?? '';
    if (prop !== 'transitionProperty') return value;
    const intent = (diff.tailwindIntent || '').replace(/^[a-z-]+:/, '');
    const TW_DEFAULT =
      'color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, filter, backdrop-filter';
    const TW_COLORS = 'color, background-color, border-color, text-decoration-color, fill, stroke';
    if (intent === 'transition') return TW_DEFAULT;
    const v = value.trim().toLowerCase();
    if (v === 'colors') return TW_COLORS;
    if (v === 'shadow') return 'box-shadow';
    return value;
  }

  /**
   * Monta o shorthand `transition` com duração/easing em CADA propriedade da lista.
   * `transition: color, background-color 200ms ease` só anima a última (as demais ficam 0s).
   */
  public static buildTransitionShorthand(propList: string, duration: string, easing: string): string {
    const props = String(propList || 'all')
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    if (props.length === 0 || props.includes('none')) return 'none';
    return props.map((p) => `${p} ${duration} ${easing}`).join(', ');
  }

  protected syncDynamicPreviewStylesheet(
    el: HTMLElement,
    record: ElementModificationRecord,
    activeTarget: InteractiveStateTarget = record.behaviorContext?.activeStateTarget || 'default'
  ): void {
    if (typeof document === 'undefined') return;
    let sheet = document.getElementById('ajeito-preview-sheet') as HTMLStyleElement | null;
    if (!sheet) {
      sheet = document.createElement('style');
      sheet.id = 'ajeito-preview-sheet';
      document.head?.appendChild(sheet);
    }

    const attrId = typeof el.getAttribute === 'function' ? el.getAttribute('data-ajeito-id') : null;
    const id = isSafeAjeitoId(attrId) ? attrId : record.id;
    // Em edição (atributos de estado presentes) só as regras da aba ativa; solto, todas.
    const isEditing =
      typeof el.getAttribute === 'function' &&
      Boolean(el.getAttribute('data-ajeito-state-target') || el.getAttribute('data-ajeito-editing-base'));
    const css = buildPreviewCss(record, id, activeTarget, isEditing, SessionStoreStatePreview.toInlinePreviewValue);

    const previewMap = (this._previewCssMap = this._previewCssMap || new Map<string, string>());
    previewMap.set(id, css);

    let fullCss = '';
    for (const r of previewMap.values()) {
      fullCss += r + '\n';
    }
    sheet.textContent = fullCss;
  }

  /**
   * Remove uma sobrescrita específica de um estado subordinado, fazendo a propriedade
   * voltar a herdar o valor da base na cascata CSS.
   */
  public removeStateStyleOverride(
    el: HTMLElement,
    cssProperty: string,
    target: InteractiveStateTarget
  ): void {
    const record = this.records.get(el);
    if (!record || !record.cascadeDiffs?.[target]) return;

    delete record.cascadeDiffs[target][cssProperty];
    delete record.styleDiff[`${target}:${cssProperty}`];

    this.resetInlineIfUnused(el, record, cssProperty);
    this.applyStatePreview(el, record.behaviorContext.activeStateTarget);
    this.emitChange();
  }

  /**
   * applyStatePreview só itera propriedades que ainda existem na cascata; quando a última
   * ocorrência de `prop` some (override removido ou valor revertido ao original), o inline que o
   * preview escreveu ficava preso. Devolve a propriedade ao valor inline AUTORAL.
   */
  public resetInlineIfUnused(el: HTMLElement, record: ElementModificationRecord, prop: string): void {
    for (const branch of Object.values(record.cascadeDiffs || {})) {
      if (branch && branch[prop]) return;
    }
    (el.style as unknown as CssPropertyBag)[prop] = this.getAuthorialInline(el, prop);
    if (prop === 'backgroundColor') {
      let hasImage = false;
      for (const branch of Object.values(record.cascadeDiffs || {})) {
        if (branch && branch['backgroundImage']) hasImage = true;
      }
      if (!hasImage) el.style.backgroundImage = this.getAuthorialInline(el, 'backgroundImage');
    }
  }

  /**
   * Obtém o estilo efetivo considerando a cascata CSS (Base -> Estado Ativo)
   * e indica se o valor exibido é herdado da base ou sobrescrito no estado.
   */
  public getEffectiveStyle(
    el: HTMLElement,
    cssProperty: string,
    target?: InteractiveStateTarget
  ): { value: string; isInherited: boolean; tailwindIntent?: string; isPreloaded?: boolean } {
    const record = this.records.get(el);
    // HMR pode ter trocado as classes do elemento: o pré-carregamento é refeito antes de ler
    if (record) this.syncPreloadedClasses(el, record);
    const activeTarget = target || record?.behaviorContext?.activeStateTarget || 'default';

    // 1. Se estiver em estado pseudo-classe e houver override específico para esse estado
    if (activeTarget !== 'default' && record?.cascadeDiffs?.[activeTarget]?.[cssProperty]) {
      const diff = record.cascadeDiffs[activeTarget][cssProperty];
      // `!` na classe do base (bg-red-500!) vence a classe do estado SEM `!` (hover:bg-blue-500):
      // no CSS real o importante ganha de qualquer variante, então o valor efetivo é o do base.
      const baseDiff = record.cascadeDiffs.default?.[cssProperty];
      if (
        diff.isPreloaded &&
        baseDiff &&
        SessionStoreStatePreview.isImportantTailwindIntent(baseDiff.tailwindIntent) &&
        !SessionStoreStatePreview.isImportantTailwindIntent(diff.tailwindIntent)
      ) {
        return {
          value: baseDiff.after,
          isInherited: true,
          tailwindIntent: baseDiff.tailwindIntent,
          isPreloaded: Boolean(baseDiff.isPreloaded),
        };
      }
      return {
        value: diff.after,
        isInherited: false,
        tailwindIntent: diff.tailwindIntent,
        isPreloaded: Boolean(diff.isPreloaded),
      };
    }

    // 2. Herança da Base (default)
    if (record?.cascadeDiffs?.default?.[cssProperty]) {
      const diff = record.cascadeDiffs.default[cssProperty];
      return {
        value: diff.after,
        isInherited: activeTarget !== 'default',
        tailwindIntent: diff.tailwindIntent,
        isPreloaded: Boolean(diff.isPreloaded),
      };
    }

    // 3. Sem diff em nenhum nível: valor do base SEM estado. O computed do próprio elemento
    // refletiria :hover/:focus/:disabled REAIS (cursor sobre o botão) e o preview do Ajeito.
    const val = this.readBaseComputed(el, cssProperty) || (el.style as unknown as CssPropertyBag)[cssProperty] || '';
    return {
      value: val,
      isInherited: activeTarget !== 'default',
    };
  }

  /**
   * Computed style de uma propriedade no elemento SEM nenhum estado (hover/focus/active/disabled)
   * e sem o preview do Ajeito: lê um clone raso (sem data-ajeito-*, sem disabled, com o style
   * inline autoral), invisível (visibility:hidden; position:fixed; pointer-events:none;
   * transition:none), inserido logo após o elemento e removido em seguida. Cacheado por
   * elemento/propriedade (invalida ao mudar class, style original ou largura da janela).
   * Elementos customizados (tag com hífen) não são clonados (o construtor teria efeitos
   * colaterais): nesse caso cai no getComputedStyle do próprio elemento, sem cache.
   * Público para poder ser stubado nos testes.
   */
  public readBaseComputed(el: HTMLElement, cssProperty: string): string {
    const cls = typeof el.className === 'string' ? el.className : '';
    const original = this.originalStyleAttrs.get(el) ?? '';
    const width = typeof window !== 'undefined' ? window.innerWidth : 0;
    const key = cls + '|' + original + '|' + width;
    let entry = this.baseComputedCache.get(el);
    if (!entry || entry.key !== key) {
      entry = { key, values: {} };
      this.baseComputedCache.set(el, entry);
    }
    if (Object.prototype.hasOwnProperty.call(entry.values, cssProperty)) {
      return entry.values[cssProperty];
    }
    const fromClone = this.readComputedOnCleanClone(el, cssProperty);
    if (fromClone !== null) {
      entry.values[cssProperty] = fromClone;
      return fromClone;
    }
    return typeof window !== 'undefined' && typeof window.getComputedStyle === 'function'
      ? String((window.getComputedStyle(el) as unknown as CssPropertyBag)[cssProperty] || '')
      : '';
  }

  protected readComputedOnCleanClone(el: HTMLElement, cssProperty: string): string | null {
    if (
      typeof document === 'undefined' ||
      typeof window === 'undefined' ||
      typeof window.getComputedStyle !== 'function' ||
      typeof el.cloneNode !== 'function' ||
      !el.parentNode ||
      el.isConnected === false ||
      String(el.tagName || '').includes('-')
    ) {
      return null;
    }
    let clone: HTMLElement | null = null;
    try {
      clone = el.cloneNode(false) as HTMLElement;
      for (const attr of [
        'data-ajeito-id',
        'data-ajeito-state-target',
        'data-ajeito-editing-base',
        'disabled',
        'aria-disabled',
        'data-disabled',
      ]) {
        clone.removeAttribute(attr);
      }
      const authorial = this.originalStyleAttrs.has(el)
        ? this.originalStyleAttrs.get(el) || ''
        : (typeof el.getAttribute === 'function' && el.getAttribute('style')) || '';
      const separator = authorial.trim() && !authorial.trim().endsWith(';') ? ';' : '';
      clone.setAttribute(
        'style',
        authorial +
          separator +
          'visibility:hidden !important;position:fixed !important;pointer-events:none !important;transition:none !important;animation:none !important;'
      );
      el.parentNode.insertBefore(clone, el.nextSibling);
      return String((window.getComputedStyle(clone) as unknown as CssPropertyBag)[cssProperty] || '');
    } catch {
      return null;
    } finally {
      if (clone) {
        if (typeof clone.remove === 'function') clone.remove();
        else clone.parentNode?.removeChild(clone);
      }
    }
  }
}
