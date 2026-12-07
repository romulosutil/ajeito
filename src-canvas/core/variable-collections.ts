const VARIABLE_NAME = /^--[\w-]+$/;
const COLLECTION_KEY = 'ajeito:variable-collections';
const COMMON_COLLECTIONS = new Map([
  ['color', 'Cores'], ['space', 'Espaçamento'], ['spacing', 'Espaçamento'],
  ['size', 'Dimensões'], ['radius', 'Raios'], ['font', 'Tipografia'], ['text', 'Tipografia'],
  ['shadow', 'Sombras'], ['duration', 'Animação'],
]);

export function readProjectVariables(elements: readonly HTMLElement[], property: string): { name: string; value: string }[] {
  if (!elements.length) return [];
  const styles = elements.map((el) => getComputedStyle(el));
  return Array.from(styles[0]).filter((name) => VARIABLE_NAME.test(name) && !/^--(?:ajeito|tw)-/.test(name))
    .map((name) => ({ name, value: styles[0].getPropertyValue(name).trim() }))
    .filter(({ name, value }) => value && CSS.supports(property, value) && styles.slice(1).every((style) => {
      const candidate = style.getPropertyValue(name).trim();
      return candidate && CSS.supports(property, candidate);
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export class VariableCollections {
  private custom = new Map<string, string>();

  constructor() {
    try {
      const entries: unknown = JSON.parse(localStorage.getItem(COLLECTION_KEY) || '[]');
      if (Array.isArray(entries)) for (const entry of entries) {
        if (Array.isArray(entry) && typeof entry[0] === 'string' && VARIABLE_NAME.test(entry[0]) &&
            typeof entry[1] === 'string' && entry[1].length <= 48 && entry[1].trim()) {
          this.custom.set(entry[0], entry[1].trim());
        }
      }
    } catch { /* Coleções padrão continuam disponíveis */ }
  }

  public collectionFor(name: string): string {
    const explicit = this.custom.get(name);
    if (explicit) return explicit;
    const family = /^--([\w]+)-/.exec(name)?.[1];
    return family ? COMMON_COLLECTIONS.get(family) || family : 'Geral';
  }

  public move(name: string, collection: string): void {
    if (!VARIABLE_NAME.test(name)) return;
    const label = collection.trim().slice(0, 48);
    if (label) this.custom.set(name, label);
    else this.custom.delete(name);
    try { localStorage.setItem(COLLECTION_KEY, JSON.stringify([...this.custom])); } catch { /* Mantém a organização em memória */ }
  }
}
