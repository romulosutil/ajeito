/**
 * Ajeito — Floating HUD: família tipográfica (lógica PURA, sem DOM nem imports).
 * Presets Tailwind (Sans/Serif/Mono), rótulos pt-BR e validação do valor personalizado.
 * Importado pelos testes via `stripTypes`: sem enums e sem parameter properties.
 */

/** Stacks oficiais do Tailwind (`font-sans`, `font-serif`, `font-mono`) com o rótulo exibido no HUD. */
export interface FontFamilyPreset {
  key: string;
  label: string;
  value: string;
  intent: string;
}

export const FONT_FAMILY_PRESETS: FontFamilyPreset[] = [
  {
    key: 'sans',
    label: 'Sans',
    value: 'ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"',
    intent: 'font-sans',
  },
  {
    key: 'serif',
    label: 'Serif',
    value: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
    intent: 'font-serif',
  },
  {
    key: 'mono',
    label: 'Mono',
    value: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
    intent: 'font-mono',
  },
];

/** Rótulo do item "sem sobrescrita": o elemento mantém a família que o app dele define. */
export const FONT_FAMILY_DEFAULT_LABEL = 'Padrão do elemento';

/** Normaliza uma lista de famílias para comparação (sem aspas, minúscula, sem espaços em volta das vírgulas). */
function normalizeFontFamilyList(value: string): string {
  return String(value || '')
    .toLowerCase()
    .replace(/["']/g, '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .join(',');
}

/** Chave do preset Tailwind (`sans` | `serif` | `mono`) cujo stack é igual ao valor, ou `null`. */
export function classifyFontFamily(value: string): string | null {
  const normalized = normalizeFontFamilyList(value);
  if (!normalized) return null;
  const hit = FONT_FAMILY_PRESETS.find((p) => normalizeFontFamilyList(p.value) === normalized);
  return hit ? hit.key : null;
}

/** Primeira família da lista, sem aspas (`"Inter", sans-serif` -> `Inter`). */
export function firstFontFamilyName(value: string): string {
  const first = splitFontFamilyList(String(value || ''))[0] || '';
  return first.replace(/^["']|["']$/g, '').trim();
}

/** Texto exibido no field Família: preset (Sans/Serif/Mono), 1ª família do valor próprio ou o padrão. */
export function fontFamilyLabel(value: string, hasOverride: boolean): string {
  if (!hasOverride) return FONT_FAMILY_DEFAULT_LABEL;
  const key = classifyFontFamily(value);
  const preset = FONT_FAMILY_PRESETS.find((p) => p.key === key);
  if (preset) return preset.label;
  return firstFontFamilyName(value) || FONT_FAMILY_DEFAULT_LABEL;
}

/** Divide uma lista de famílias por vírgulas FORA de aspas e parênteses. */
export function splitFontFamilyList(value: string): string[] {
  const parts: string[] = [];
  let current = '';
  let quote = '';
  let depth = 0;
  for (const ch of value) {
    if (quote) {
      current += ch;
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
    } else if (ch === '(') {
      depth += 1;
      current += ch;
    } else if (ch === ')') {
      depth -= 1;
      current += ch;
    } else if (ch === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  parts.push(current.trim());
  return parts;
}

export interface FontFamilyValidation {
  ok: boolean;
  /** Valor normalizado (`a, b, c`), só quando `ok`. */
  value?: string;
  /** `empty` = campo vazio (nada a gravar, sem erro); `invalid` = rejeitado (mostra a mensagem). */
  reason?: 'empty' | 'invalid';
  message?: string;
}

const FONT_FAMILY_MAX_LENGTH = 200;
/** Identificador CSS (nome de família sem aspas): não começa com dígito; aceita Unicode e hífens. */
const FONT_IDENT = '-?[A-Za-z_\\u00A0-\\uFFFF][\\w\\u00A0-\\uFFFF-]*';
const UNQUOTED_FAMILY_RE = new RegExp('^' + FONT_IDENT + '(?:\\s+' + FONT_IDENT + ')*$');
const QUOTED_FAMILY_RE = /^(?:"[^"\\\n]+"|'[^'\\\n]+')$/;
const VAR_FAMILY_RE = /^var\(\s*--[\w-]+\s*(?:,\s*[^()]+)?\)$/;

/**
 * Valida o valor digitado no campo de família personalizada. Aceita só uma lista de famílias CSS
 * (nomes, nomes entre aspas, genéricas e `var(--x)`); recusa tudo o que pudesse escapar da declaração
 * (`;`, `{}`, `<>`, `url()`, `!important`, quebras de linha) ou virar CSS inválido.
 */
export function validateFontFamilyInput(raw: unknown): FontFamilyValidation {
  const text = typeof raw === 'string' ? raw.trim() : '';
  if (!text) return { ok: false, reason: 'empty' };
  const invalid = (message: string): FontFamilyValidation => ({ ok: false, reason: 'invalid', message });
  if (text.length > FONT_FAMILY_MAX_LENGTH) return invalid(`Use até ${FONT_FAMILY_MAX_LENGTH} caracteres.`);
  if (/[;{}<>\\@\u0000-\u001f]/.test(text) || /!\s*important|url\s*\(|expression\s*\(/i.test(text)) {
    return invalid('Use só nomes de fonte separados por vírgula.');
  }
  const families = splitFontFamilyList(text);
  for (const family of families) {
    if (!family) return invalid('Há uma vírgula sobrando ou um nome vazio.');
    if (!(UNQUOTED_FAMILY_RE.test(family) || QUOTED_FAMILY_RE.test(family) || VAR_FAMILY_RE.test(family))) {
      return invalid('Nome inválido. Ex.: Inter, "Open Sans", sans-serif');
    }
  }
  const value = families.join(', ');
  // Rede de segurança no navegador real: o próprio CSS decide se a declaração vale.
  if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && !CSS.supports('font-family', value)) {
    return invalid('O navegador não aceitou esse valor.');
  }
  return { ok: true, value };
}
