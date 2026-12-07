import type { ComponentPropDiff, ComponentPropValue } from '../../types/schema';
import { componentPresenceAttribute, findComponentVariantOwner, readComponentFields, readComponentValue, writeComponentValue } from '../component-variants';
import { SessionStoreTextLayoutRecords } from './text-layout-records';

export class SessionStoreComponentRecords extends SessionStoreTextLayoutRecords {
  // O payload guarda a presença do atributo. O histórico da prévia também preserva o seu texto autoral.
  private readonly componentPresenceValues = new WeakMap<Element, Map<string, string>>();

  protected prepareDuplicateBaseline(source: HTMLElement, copy: HTMLElement): void {
    const inline = this.getDuplicateBaselineStyle(source);
    if (inline !== undefined) {
      if (inline) copy.setAttribute('style', inline);
      else copy.removeAttribute('style');
    }
    for (const change of this.records.get(source)?.componentPropsDiff || []) {
      const original = this.findComponentField(source, change);
      const field = this.findComponentField(copy, change, true);
      if (!original || !field) continue;
      const presence = componentPresenceAttribute(field);
      const previousValue = presence && this.componentPresenceValues.get(original.element)?.get(presence);
      writeComponentValue(field, change.before, true, previousValue || '');
    }
  }

  public recordComponentChange(el: HTMLElement, prop: string, after: ComponentPropValue): boolean {
    if (!el.isConnected || findComponentVariantOwner(el) !== el) return false;
    const field = readComponentFields(el).find((item) => item.prop === prop);
    if (!field) return false;
    const previous = readComponentValue(field);
    if (previous === after) return false;
    const { type, attribute, slot } = field;
    const existing = this.records.get(el)?.componentPropsDiff?.find((item) =>
      item.prop === prop && item.type === type && item.attribute === attribute && item.slot === slot && item.after === previous);
    const change: ComponentPropDiff = { prop, type, before: existing ? existing.before : previous, after, attribute, slot };
    if (!this.applyComponentChange(el, change, after, false)) return false;
    this.pushComponentUndo(el, change, previous);
    return true;
  }

  protected restoreComponentChange(el: HTMLElement, change: ComponentPropDiff, acceptPreview = false): boolean {
    const field = this.findComponentField(el, change);
    if (!field || change.after === change.before) return false;
    const current = readComponentValue(field);
    if (current !== change.before && !(acceptPreview && current === change.after)) return false;
    return this.applyComponentChange(el, change, change.after, false);
  }

  protected pushComponentUndo(el: HTMLElement, change: ComponentPropDiff, previous: ComponentPropValue): void {
    this.undoStack.push({ type: 'component-prop', element: el, componentChange: change, componentPrevious: previous });
    if (!this.isPerformingRedo) this.redoStack = [];
    this.persistToLocalStorage();
    this.emitChange();
  }

  protected resetComponentProps(el: HTMLElement, changes: ComponentPropDiff[]): void {
    for (const change of changes) this.applyComponentChange(el, change, change.before, true, change.after);
  }

  protected applyComponentChange(
    el: HTMLElement, change: ComponentPropDiff, value: ComponentPropValue, restore: boolean, expected?: ComponentPropValue
  ): boolean {
    const field = this.findComponentField(el, change);
    if (!field || (expected !== undefined && readComponentValue(field) !== expected)) return false;
    // Captura o fonte/estado original antes da mutação do DOM.
    const record = this.ensureRecord(el);
    const presence = componentPresenceAttribute(field);
    const previousValue = presence ? field.element.getAttribute(presence) : null;
    const presenceValues = this.componentPresenceValues.get(field.element);
    const restoredValue = presence && (restore || value === change.before) ? presenceValues?.get(presence) : undefined;
    if (!writeComponentValue(field, value, restore, restoredValue)) return false;
    if (presence && previousValue !== null && !field.element.hasAttribute(presence)) {
      const removed = presenceValues || new Map<string, string>();
      removed.set(presence, previousValue);
      if (!presenceValues) this.componentPresenceValues.set(field.element, removed);
    }
    this.invalidateComputedStyles();
    const current = (record.componentPropsDiff || []).filter((item) => item.prop !== change.prop);
    if (value !== change.before) current.push({ ...change, after: value });
    if (current.length) record.componentPropsDiff = current;
    else delete record.componentPropsDiff;
    this.cleanupEmptyRecord(el);
    return true;
  }

  private findComponentField(el: HTMLElement, change: ComponentPropDiff, detached = false) {
    if (!change || (!detached && findComponentVariantOwner(el) !== el)) return;
    return readComponentFields(el).find((item) => item.prop === change.prop && item.type === change.type &&
      item.attribute === change.attribute && item.slot === change.slot);
  }
}
