import type { ComponentPropDiff, ComponentPropValue } from '../types/schema';

const COMPONENT_ATTRIBUTE = 'data-ajeito-props';
const SLOT_ATTRIBUTE = 'data-ajeito-slot';
const PROP_NAME = /^[a-zA-Z][\w-]{0,63}$/;
const DATA_ATTRIBUTE = /^data-(?!ajeito-)[a-z][a-z0-9-]{0,63}$/;
const TEXT_TAG = /^(a|b|button|code|div|em|h[1-6]|label|p|small|span|strong)$/;
const VISIBILITY_TAG = /^(a|b|button|code|div|em|h[1-6]|i|img|label|p|small|span|strong|svg|ul|ol|li|section|aside|header|footer|figure)$/;

interface ComponentField {
  prop: string;
  type: ComponentPropDiff['type'];
  label: string;
  element: Element;
  attribute?: string;
  slot?: string;
  options?: [string, string][];
}

function readSlot(owner: HTMLElement, name: string): Element | undefined {
  const candidates = [owner, ...Array.from(owner.querySelectorAll(`[${SLOT_ATTRIBUTE}]`))];
  const slots = candidates.filter((node) => node.getAttribute(SLOT_ATTRIBUTE) === name && node.closest(`[${COMPONENT_ATTRIBUTE}]`) === owner);
  return slots.length === 1 ? slots[0] : undefined;
}

export function findComponentVariantOwner(element: HTMLElement): HTMLElement | null {
  if (element.getRootNode() !== element.ownerDocument || element.closest('#ajeito-root')) return null;
  const owner = element.closest(`[${COMPONENT_ATTRIBUTE}]`);
  return owner instanceof HTMLElement ? owner : null;
}

export function readComponentFields(owner: HTMLElement): ComponentField[] {
  const raw = owner.getAttribute(COMPONENT_ATTRIBUTE);
  if (!raw || raw.length > 16384) return [];
  let config: unknown;
  try { config = JSON.parse(raw); } catch { return []; }
  if (!config || typeof config !== 'object' || Array.isArray(config)) return [];

  const fields: ComponentField[] = [];
  for (const [prop, descriptor] of Object.entries(config).slice(0, 32)) {
    if (!PROP_NAME.test(prop) || !descriptor || typeof descriptor !== 'object') continue;
    const { type, attribute, slot, options } = descriptor;
    const label = typeof descriptor.label === 'string' && descriptor.label.trim() ? descriptor.label.slice(0, 100) : prop;
    if (type === 'choice' && typeof attribute === 'string' && DATA_ATTRIBUTE.test(attribute) &&
        options && typeof options === 'object' && !Array.isArray(options)) {
      const choices = Object.entries(options).slice(0, 64).filter((entry): entry is [string, string] =>
        entry[0].length > 0 && entry[0].length <= 100 && typeof entry[1] === 'string' && entry[1].length <= 100);
      if (choices.length) fields.push({ prop, label, type, element: owner, attribute, options: choices });
    } else if (type === 'boolean' && typeof attribute === 'string' && (DATA_ATTRIBUTE.test(attribute) ||
        (attribute === 'disabled' && /^(button|input|select|textarea|fieldset|optgroup|option)$/.test(owner.localName)))) {
      fields.push({ prop, label, type, element: owner, attribute });
    } else if ((type === 'text' || type === 'visibility') && typeof slot === 'string' && PROP_NAME.test(slot)) {
      const target = readSlot(owner, slot);
      if (!target) continue;
      if (type === 'text' && (!TEXT_TAG.test(target.localName) || target.childElementCount ||
          target.hasAttribute('contenteditable') || (target instanceof HTMLElement && target.isContentEditable))) continue;
      if (type === 'visibility' && (!VISIBILITY_TAG.test(target.localName) || target.getAttribute('hidden') === 'until-found')) continue;
      fields.push({ prop, label, type, element: target, slot });
    }
  }
  return fields.filter((field) => fields.filter((other) => field.element === other.element &&
    (field.attribute ? field.attribute === other.attribute : field.type === other.type && field.slot === other.slot)).length === 1);
}

export function readComponentValue(field: ComponentField): ComponentPropValue {
  if (field.type === 'choice') return field.element.getAttribute(field.attribute!);
  if (field.type === 'text') return field.element.textContent || '';
  return field.type === 'visibility' ? !field.element.hasAttribute('hidden') : field.element.hasAttribute(field.attribute!);
}

export function componentPresenceAttribute(field: ComponentField): string | undefined {
  if (field.type === 'visibility') return 'hidden';
  if (field.type === 'boolean') return field.attribute;
}

export function writeComponentValue(field: ComponentField, value: ComponentPropValue, restore = false, presenceValue = ''): boolean {
  if (field.type === 'choice') {
    if (value !== null && (typeof value !== 'string' || (!restore && !field.options?.some(([option]) => option === value)))) return false;
    if (value === null) field.element.removeAttribute(field.attribute!);
    else field.element.setAttribute(field.attribute!, value);
  } else if (field.type === 'text') {
    if (typeof value !== 'string' || (!restore && value.length > 500)) return false;
    const [text, ...remaining] = Array.from(field.element.childNodes).filter((node) => node.nodeType === 3);
    if (text) {
      text.nodeValue = value;
      for (const node of remaining) node.nodeValue = '';
    } else if (value) {
      field.element.appendChild(field.element.ownerDocument.createTextNode(value));
    }
  } else {
    if (typeof value !== 'boolean') return false;
    const attribute = componentPresenceAttribute(field)!;
    const present = field.type === 'visibility' ? !value : value;
    if (!present) field.element.removeAttribute(attribute);
    else if (!field.element.hasAttribute(attribute)) field.element.setAttribute(attribute, presenceValue);
  }
  return true;
}
