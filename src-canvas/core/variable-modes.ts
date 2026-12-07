const THEME_ATTRIBUTES = ['data-theme', 'data-mode', 'data-color-scheme', 'data-bs-theme'];
const SELECTOR_MODE = /^(?:(html|body|:root))?(?:\.(light|dark)|\[(data-theme|data-mode|data-color-scheme|data-bs-theme)\s*=\s*(?:"([\w-]+)"|'([\w-]+)'|([\w-]+))\])$/i;
const MEDIA_SCHEME = /\(\s*prefers-color-scheme\s*:\s*(light|dark)\s*\)/gi;

interface ModeInventory {
  values: Set<string>;
  classes: Set<HTMLElement>;
  attributes: Map<HTMLElement, Map<string, Set<string>>>;
  media: Set<MediaList>;
}

function discoverModes(doc: Document): ModeInventory {
  const { documentElement: root, body } = doc;
  const inventory: ModeInventory = { values: new Set(), classes: new Set(), attributes: new Map(), media: new Set() };
  const addSchemes = () => { inventory.values.add('light'); inventory.values.add('dark'); };
  const addAttribute = (element: HTMLElement, attribute: string, value: string) => {
    const attributes = inventory.attributes.get(element) || new Map<string, Set<string>>();
    const values = attributes.get(attribute) || new Set<string>();
    values.add(value);
    attributes.set(attribute, values);
    inventory.attributes.set(element, attributes);
    if (value === 'light' || value === 'dark') addSchemes();
    else if (value !== 'system' && value !== 'auto') inventory.values.add(value);
  };
  const addMedia = (media: MediaList) => {
    if (!media.mediaText.match(MEDIA_SCHEME)) return;
    inventory.media.add(media);
    addSchemes();
  };
  const seen = new Set<CSSStyleSheet>();
  const visitSheet = (sheet: CSSStyleSheet) => {
    if (seen.has(sheet) || sheet.disabled || (sheet.ownerNode as Element | null)?.id === 'ajeito-preview-sheet') return;
    seen.add(sheet);
    try { visitRules(sheet.cssRules); } catch { /* CSS de outra origem */ }
    addMedia(sheet.media);
  };
  const visitRules = (rules: CSSRuleList) => {
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSMediaRule || rule instanceof CSSImportRule) addMedia(rule.media);
      if (rule instanceof CSSImportRule && rule.styleSheet) visitSheet(rule.styleSheet);
      if (rule instanceof CSSStyleRule) {
        for (const selector of rule.selectorText.split(',')) {
          const match = SELECTOR_MODE.exec(selector.trim());
          if (!match) continue;
          const [, prefix, className, attribute, doubleQuoted, singleQuoted, unquoted] = match;
          if (className) {
            inventory.classes.add(prefix === 'body' || (!prefix && !root.classList.contains(className) && body?.classList.contains(className)) ? body : root);
            addSchemes();
          } else {
            const element = prefix === 'body' || (!prefix && !root.hasAttribute(attribute) && body?.hasAttribute(attribute)) ? body : root;
            addAttribute(element, attribute, doubleQuoted ?? singleQuoted ?? unquoted);
          }
        }
      }
      if ('cssRules' in rule) visitRules((rule as CSSGroupingRule).cssRules);
    }
  };
  for (const element of [root, body].filter(Boolean)) {
    if (element.matches('.dark, .light')) { inventory.classes.add(element); addSchemes(); }
    for (const attribute of THEME_ATTRIBUTES) {
      const value = element.getAttribute(attribute);
      if (value === 'light' || value === 'dark') addAttribute(element, attribute, value);
    }
  }
  for (const sheet of [...Array.from(doc.styleSheets), ...(doc.adoptedStyleSheets || [])]) visitSheet(sheet);
  return inventory;
}

/** Prévia dos seletores e das media queries do próprio CSS. O próximo modo parte do estado da aplicação. */
export class VariableModePreview {
  public active = '';
  private inventory?: ModeInventory;
  private restorable: (() => void)[] = [];

  constructor(private readonly doc: Document) {}

  public modes(): string[] {
    if (!this.active || !this.inventory) this.inventory = discoverModes(this.doc);
    return [...this.inventory.values].sort((a, b) => a.localeCompare(b));
  }

  public setMode(mode: string): void {
    for (const restore of this.restorable.splice(0).reverse()) restore();
    this.active = '';
    if (!mode) return;
    const inventory = this.inventory = discoverModes(this.doc);
    if (!inventory.values.has(mode)) return;
    this.active = mode;

    const scheme = mode === 'light' || mode === 'dark' ? mode : null;
    if (scheme) {
      for (const element of inventory.classes) {
        for (const name of ['light', 'dark']) {
          this.override(() => element.classList.contains(name), (value) => { element.classList.toggle(name, value); }, name === scheme);
        }
      }
      for (const query of inventory.media) {
        const preview = query.mediaText.replace(MEDIA_SCHEME, (_whole, name: string) =>
          name.toLowerCase() === scheme ? '(min-width: 0px)' : '(width < 0px)');
        this.override(() => query.mediaText, (value) => { query.mediaText = value; }, preview);
      }
      const style = this.doc.documentElement.style;
      this.override(() => style.colorScheme, (value) => { style.colorScheme = value; }, scheme);
    }

    for (const [element, attributes] of inventory.attributes) {
      for (const [attribute, known] of attributes) {
        if (!known.has(mode) && !(scheme && (known.has('light') || known.has('dark')))) continue;
        this.override(() => element.getAttribute(attribute), (value) => {
          if (value === null) element.removeAttribute(attribute);
          else element.setAttribute(attribute, value);
        }, mode);
      }
    }
  }

  private override<T>(read: () => T, write: (value: T) => void, value: T): void {
    try {
      const previous = read();
      if (previous === value) return;
      write(value);
      const applied = read();
      if (applied !== previous) this.restorable.push(() => {
        try { if (read() === applied) write(previous); } catch { /* Folha recriada pelo aplicativo */ }
      });
    } catch { /* Folha somente leitura */ }
  }
}
