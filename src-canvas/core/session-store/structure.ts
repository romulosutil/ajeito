import type { StructureAction } from '../../types/schema';

type Tag = NonNullable<StructureAction['tag']>;
type PrepareDuplicate = (source: HTMLElement, copy: HTMLElement) => void;
type DuplicatePair = { source: HTMLElement; copy: HTMLElement };
export type StructureEdit =
  | { type: 'insert'; parent: HTMLElement; tag: Tag; text: string }
  | { type: 'duplicate' | 'remove' | 'wrap'; targets: HTMLElement[] }
  | { type: 'move'; targets: HTMLElement[]; parent: HTMLElement; before?: HTMLElement | null };

const containerTags = new Set(['ARTICLE', 'ASIDE', 'BLOCKQUOTE', 'BODY', 'DD', 'DETAILS', 'DIV', 'FIGCAPTION',
  'FIGURE', 'FOOTER', 'FORM', 'HEADER', 'LI', 'MAIN', 'NAV', 'SECTION', 'TD', 'TH']);
const noStructure = 'iframe,object,embed,video,audio,canvas,script,style,link,template,slot,#ajeito-root,[data-ajeito-ignore]';
const contextDependentTags = new Set(['CAPTION', 'COL', 'COLGROUP', 'DD', 'DT', 'LEGEND', 'LI', 'OPTGROUP', 'OPTION',
  'RP', 'RT', 'SUMMARY', 'TBODY', 'TD', 'TFOOT', 'TH', 'THEAD', 'TR']);

export function canEditStructure(el: HTMLElement): boolean {
  return el.isConnected && el.getRootNode?.() === document && el !== document.body &&
    el !== document.documentElement && !el.closest(noStructure) && !el.isContentEditable;
}

export function isStructureContainer(el: HTMLElement): boolean {
  return (el === document.body || canEditStructure(el)) && containerTags.has(el.tagName);
}

function containsInteractive(el: HTMLElement): boolean {
  const selector = 'a[href],button,details,embed,iframe,input,select,textarea,summary,label,form,[tabindex]';
  return el.matches(selector) || Boolean(el.querySelector(selector));
}

function canDuplicate(source: HTMLElement): boolean {
  const unsupported = (el: Element) => el.localName.includes('-') || el.hasAttribute('is') || Boolean(el.shadowRoot);
  return !unsupported(source) && !source.querySelector(noStructure) &&
    !Array.from(source.querySelectorAll('*')).some(unsupported);
}

function isValidPlacement(destination: HTMLElement, nodes: HTMLElement[], type: StructureAction['type'], tag?: Tag): boolean {
  if (destination.closest('a,button,label') && (tag === 'button' || nodes.some(containsInteractive))) return false;
  if (destination.closest('form') && nodes.some((node) => node.matches('form') || node.querySelector('form'))) return false;
  if (type === 'wrap') return nodes.every((node) => !contextDependentTags.has(node.tagName));
  // Uma operação entre containers só produz filhos cujo HTML é válido no novo pai.
  return nodes.every((node) => node.parentElement === destination || !contextDependentTags.has(node.tagName));
}

function getSiblingTargets(parent: HTMLElement, targets: HTMLElement[]): HTMLElement[] {
  const selected = new Set<Element>(targets);
  return Array.from(parent.children).filter((node): node is HTMLElement => selected.has(node));
}

function canWrapTargets(nodes: HTMLElement[], parent: HTMLElement): boolean {
  if (nodes.some((node, index) => node.parentElement !== parent ||
    (index > 0 && nodes[index - 1].nextElementSibling !== node))) return false;
  const end = nodes[nodes.length - 1];
  for (let node: ChildNode | null = nodes[0]; node && node !== end; node = node.nextSibling) {
    if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) return false;
  }
  return true;
}

function cloneForStructure(source: HTMLElement, id: string, prepareDuplicate?: PrepareDuplicate): { copy: HTMLElement; pairs: DuplicatePair[] } {
  const copy = source.cloneNode(true) as HTMLElement;
  const nodes = [copy, ...copy.querySelectorAll('*')];
  const originals = [source, ...source.querySelectorAll('*')];
  const pairs: DuplicatePair[] = [];
  const ids = new Map<string, string>();
  for (const [index, el] of nodes.entries()) {
    const original = originals[index];
    if (el instanceof HTMLElement && original instanceof HTMLElement) {
      pairs.push({ source: original, copy: el });
      prepareDuplicate?.(original, el);
    }
    const oldId = el.getAttribute('id');
    if (!oldId) continue;
    const nextId = `${id}-${index + 1}`;
    if (!ids.has(oldId)) ids.set(oldId, nextId);
    el.setAttribute('id', nextId);
  }

  const references = new Set(['aria-activedescendant', 'aria-controls', 'aria-describedby', 'aria-details', 'aria-errormessage',
    'aria-flowto', 'aria-labelledby', 'aria-owns', 'for', 'form', 'headers', 'list', 'popovertarget']);
  for (const el of nodes) {
    for (const attr of Array.from(el.attributes)) {
      const runtimeAttribute = attr.name.startsWith('data-ajeito-') && attr.name !== 'data-ajeito-props' &&
        attr.name !== 'data-ajeito-slot';
      if (attr.name.startsWith('on') || runtimeAttribute) {
        el.removeAttribute(attr.name);
      } else if (references.has(attr.name)) {
        attr.value = attr.value.replace(/\S+/g, (token) => ids.get(token) || token);
      } else if (attr.name === 'href' || attr.name === 'xlink:href') {
        const target = attr.value.startsWith('#') && ids.get(attr.value.slice(1));
        if (target) attr.value = `#${target}`;
      } else if (attr.value.includes('url(')) {
        attr.value = attr.value.replace(/url\((["']?)#([^\s"')]+)\1\)/g, (match, quote, token) => {
          const target = ids.get(token);
          return target ? `url(${quote}#${target}${quote})` : match;
        });
      }
    }
  }
  return { copy, pairs };
}

type Placement = { element: HTMLElement; parent: HTMLElement | null; before: ChildNode | null };
export interface StructureChange {
  data: StructureAction;
  anchor: HTMLElement;
  selection: HTMLElement;
  parents: HTMLElement[];
  copies?: DuplicatePair[];
  undo: () => void;
  redo: () => void;
}

/** Guarda identidades antes de uma mutação mudar seletores posicionais. */
export class StructureDraft {
  public readonly active: StructureChange[] = [];
  private readonly submitted = new Map<string, StructureChange>();
  private readonly refs = new Map<string, HTMLElement>();
  private selectors = new WeakMap<HTMLElement, string>();
  private initialChildren = new WeakMap<HTMLElement, ChildNode[]>();
  private sequence = 0;

  public clear(): void {
    this.active.length = 0;
    this.submitted.clear();
    this.refs.clear();
    this.selectors = new WeakMap();
    this.initialChildren = new WeakMap();
    this.sequence = 0;
  }

  public selector(el: HTMLElement): string | undefined { return this.selectors.get(el); }

  public originalPreviewOrder(parent: HTMLElement): ChildNode[] | undefined {
    return this.active.some((entry) => entry.parents.includes(parent)) ? this.initialChildren.get(parent) : undefined;
  }

  public rememberReferences(selectors: (string | undefined)[]): void {
    for (const selector of selectors) {
      if (typeof selector !== 'string' || !selector || selector.startsWith('[data-ajeito-structure=')) continue;
      const el = this.resolve(selector);
      if (el) this.refs.set(selector, el);
    }
  }

  public resolve(selector: string): HTMLElement | null {
    const known = this.refs.get(selector);
    if (known) return known;
    try {
      const el = document.querySelector(selector);
      return el instanceof HTMLElement ? el : null;
    } catch { return null; }
  }

  private bindTree(root: HTMLElement, selectorFor: (el: HTMLElement) => string): void {
    for (const el of [root, ...root.querySelectorAll<HTMLElement>('*')]) {
      if (!(el instanceof HTMLElement) || el.closest('#ajeito-root,[data-ajeito-ignore]') || this.selectors.has(el)) continue;
      const selector = selectorFor(el);
      if (!selector) continue;
      this.selectors.set(el, selector);
      this.refs.set(selector, el);
    }
  }

  private bindSource(root: HTMLElement, selectorFor: (el: HTMLElement) => string): void {
    this.bindTree(root, (el) => this.selectors.get(el) || selectorFor(el));
  }

  private bindCreated(el: HTMLElement, ref: string): void {
    this.selectors.set(el, ref);
    this.refs.set(ref, el);
    this.bindTree(el, (node) => {
      const segments: string[] = [];
      for (let child = node; child !== el && child.parentElement; child = child.parentElement) {
        segments.unshift(`:nth-child(${Array.from(child.parentElement.children).indexOf(child) + 1})`);
      }
      return [ref, ...segments].join(' > ');
    });
  }

  public rebindCreatedTree(el: HTMLElement): void {
    const ref = this.selectors.get(el);
    if (ref?.startsWith('[data-ajeito-structure=')) this.bindCreated(el, ref);
  }

  public create(edit: StructureEdit, selectorFor: (el: HTMLElement) => string, prepareDuplicate?: PrepareDuplicate): StructureChange | null {
    let targets = 'targets' in edit ? [...new Set(edit.targets)] : [];
    const source = targets[0]?.parentElement;
    const destination = 'parent' in edit ? edit.parent : source;
    if (edit.type === 'insert' ? !destination : !source || !targets.every((el) => el.parentElement === source)) return null;
    if (targets.some((el) => !canEditStructure(el))) return null;
    if (edit.type !== 'remove' && (!destination || !isStructureContainer(destination))) return null;
    if (edit.type === 'duplicate' && (targets.length !== 1 || !canDuplicate(targets[0]))) return null;
    if (edit.type === 'wrap' && source) {
      targets = getSiblingTargets(source, targets);
      if (!canWrapTargets(targets, source)) return null;
    }
    if (edit.type === 'move' && (targets.length !== 1 || edit.parent === source && edit.before === undefined ||
      targets.some((el) => el.contains(edit.parent)) || (edit.before && edit.before.parentElement !== edit.parent))) return null;
    if (edit.type === 'move' && (edit.before === targets[0] ||
      (edit.parent === source && edit.before === targets[0].nextElementSibling))) return null;
    if (edit.type !== 'remove' && destination &&
      !isValidPlacement(destination, targets, edit.type, edit.type === 'insert' ? edit.tag : undefined)) return null;

    if (source) this.bindSource(source, selectorFor);
    if (destination && destination !== source) this.bindSource(destination, selectorFor);
    const anchor = edit.type === 'insert' ? destination : targets[0];
    if (!anchor) return null;
    const ref = (el: HTMLElement) => this.selectors.get(el) || selectorFor(el);
    const next = edit.type === 'duplicate' ? targets[0].nextElementSibling : edit.type === 'wrap' ? targets[0]
      : edit.type === 'move' ? edit.before : null;
    const sequence = ++this.sequence;
    const id = `structure-${Date.now().toString(36)}-${sequence}-${Math.random().toString(36).slice(2, 7)}`;
    const creates = ['insert', 'duplicate', 'wrap'].includes(edit.type);
    const data: StructureAction = {
      id, sequence, type: edit.type, anchor: ref(anchor), targets: targets.map(ref),
      parent: destination && edit.type !== 'remove' ? ref(destination) : undefined,
      before: next instanceof HTMLElement ? ref(next) : undefined,
      created: creates ? `[data-ajeito-structure="${id}"]` : undefined,
      tag: edit.type === 'insert' ? edit.tag : edit.type === 'wrap' ? 'div' : undefined,
      text: edit.type === 'insert' ? edit.text : undefined,
    };
    return this.prepare(data, prepareDuplicate);
  }

  public prepare(data: StructureAction, prepareDuplicate?: PrepareDuplicate): StructureChange | null {
    if (!data || !Array.isArray(data.targets) || !['insert', 'duplicate', 'remove', 'wrap', 'move'].includes(data.type)) return null;
    const anchor = this.resolve(data.anchor);
    const targets = data.targets.map((ref) => this.resolve(ref));
    if (!anchor?.isConnected || targets.some((el) => !el || !canEditStructure(el))) return null;
    const nodes = targets as HTMLElement[];
    const parent = data.parent && this.resolve(data.parent);
    const before = data.before ? this.resolve(data.before) : null;
    if (data.type !== 'remove' && (!parent || !isStructureContainer(parent) || nodes.some((el) => el.contains(parent)))) return null;
    if (parent && !isValidPlacement(parent, nodes, data.type, data.tag)) return null;
    if (data.before && before?.parentElement !== parent) return null;
    if (!nodes.length && data.type !== 'insert') return null;
    if (data.type === 'insert' && (nodes.length || parent !== anchor)) return null;
    if (data.type === 'duplicate' && (nodes.length !== 1 || nodes[0].parentElement !== parent || !canDuplicate(nodes[0]))) return null;
    if (data.type === 'wrap' && (!parent || data.tag !== 'div' || before !== nodes[0] || !canWrapTargets(nodes, parent))) return null;
    if (data.type === 'move' && (nodes.length !== 1 || before === nodes[0])) return null;
    const removedFrom = data.type === 'remove' ? nodes[0].parentElement : null;
    if (data.type === 'remove' && (!removedFrom || nodes.some((node) => node.parentElement !== removedFrom))) return null;
    // Durante o replay, registra todos os irmãos antes de mudar os índices do DOM.
    const remember = (el: HTMLElement) => {
      const path = (node: HTMLElement): string => {
        const known = this.selectors.get(node);
        if (known) return known;
        const p = node.parentElement;
        return p ? `${path(p)} > :nth-child(${Array.from(p.children).indexOf(node) + 1})` : ':root';
      };
      this.bindTree(el, path);
    };
    remember(anchor);
    for (const node of nodes) {
      if (node.parentElement && node.parentElement !== parent && node.parentElement !== anchor) remember(node.parentElement);
    }
    if (parent && parent !== anchor) remember(parent);
    const parents = [...new Set([...nodes.flatMap((el) => el.parentElement ? [el.parentElement] : []), ...(parent ? [parent] : [])])];
    for (const ref of [data.anchor, data.parent, data.before, ...data.targets]) {
      if (ref) {
        const el = this.resolve(ref);
        if (el) this.refs.set(ref, el);
      }
    }
    this.sequence = Math.max(this.sequence, data.sequence || 0);
    let created: HTMLElement | undefined;
    let copies: DuplicatePair[] | undefined;
    if (data.created && data.created === `[data-ajeito-structure="${data.id}"]` && /^[\w-]+$/.test(data.id)) {
      if (data.type === 'duplicate') {
        const duplicate = cloneForStructure(nodes[0], data.id, prepareDuplicate);
        created = duplicate.copy;
        copies = duplicate.pairs;
      }
      else if (data.tag && ['div', 'p', 'span', 'button'].includes(data.tag)) {
        created = document.createElement(data.tag);
        if (created instanceof HTMLButtonElement) created.type = 'button';
        if (data.type === 'insert') created.textContent = data.text || '';
      }
      if (created) {
        created.dataset.ajeitoStructure = data.id;
        this.bindCreated(created, data.created);
      }
    }
    if (['insert', 'duplicate', 'wrap'].includes(data.type) && !created) return null;
    const orderedNodes = removedFrom ? getSiblingTargets(removedFrom, nodes) : nodes;
    const placements: Placement[] = orderedNodes.map((element) => ({ element, parent: element.parentElement, before: element.nextSibling }));
    const redo = () => {
      for (const container of parents) {
        if (!this.active.some((change) => change.parents.includes(container))) {
          this.initialChildren.set(container, Array.from(container.childNodes));
        }
      }
      if (created && parent) parent.insertBefore(created, before?.parentElement === parent ? before : null);
      if (data.type === 'wrap' && created) created.append(...nodes);
      if (data.type === 'move' && parent) parent.insertBefore(nodes[0], before?.parentElement === parent ? before : null);
      if (data.type === 'remove') for (const node of nodes) node.remove();
    };
    const undo = () => {
      if (['wrap', 'move', 'remove'].includes(data.type)) {
        for (const placement of placements.slice().reverse()) {
          placement.parent?.insertBefore(placement.element,
            placement.before?.parentNode === placement.parent ? placement.before : null);
        }
      }
      created?.remove();
    };
    return { data, anchor, selection: created || nodes[0], parents, copies, undo, redo };
  }

  public forget(ids: Set<string>): void {
    for (const entry of this.active.splice(0)) {
      if (ids.has(entry.data.id)) this.submitted.set(entry.data.id, entry);
      else this.active.push(entry);
    }
  }

  public recover(data: StructureAction, prepareDuplicate?: PrepareDuplicate): StructureChange | null {
    const entry = this.submitted.get(data.id);
    this.submitted.delete(data.id);
    if (entry) {
      const reachable = (element: HTMLElement, visited = new Set<HTMLElement>()): boolean => {
        if (element.isConnected) return true;
        if (visited.has(element)) return false;
        visited.add(element);
        // Um ancestral removido depois da edição ainda faz parte da mesma prévia.
        for (const change of [...this.active, ...this.submitted.values()]) {
          if (change.data.type !== 'remove' || !change.data.targets.some((target) => this.resolve(target)?.contains(element))) continue;
          if (change.parents.some((parent) => reachable(parent, visited))) return true;
        }
        return false;
      };
      return [entry.anchor, entry.selection, ...entry.parents].some((element) => reachable(element)) ? entry : null;
    }
    const restored = this.prepare(data, prepareDuplicate);
    restored?.redo();
    return restored;
  }
}
