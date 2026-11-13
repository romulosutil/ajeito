#!/usr/bin/env node
/**
 * Ajeito — Leitor isolado do tailwind.config (Tailwind v3).
 *
 * Roda num PROCESSO FILHO do `ajeito-server.mjs` (`GET /tailwind-theme`): o config do projeto-alvo é
 * código de usuário (pode travar, chamar `process.exit`, imprimir lixo), então nunca é importado no
 * processo do servidor. O servidor impõe timeout e mata este processo se preciso.
 *
 * Uso: node tailwind-theme-reader.mjs <caminho-absoluto-do-config>
 * Saída (stdout): uma linha `@@AJEITO_THEME@@{"colors":{"brand-500":"#123456", ...}}`. O marcador
 * permite ignorar qualquer `console.log` do config. Só stdout é lido; o caminho do config nunca é
 * impresso na saída.
 */

import { pathToFileURL } from 'node:url';

const MARKER = '@@AJEITO_THEME@@';
const MAX_DEPTH = 6;
const MAX_COLORS = 3000;

/** Achata `{ brand: { 500: '#111', DEFAULT: '#222' } }` -> `{ 'brand-500': '#111', brand: '#222' }`. */
function flattenColors(input, prefix = '', out = {}, depth = 0) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || depth > MAX_DEPTH) return out;
  for (const key of Object.keys(input)) {
    if (key === '__proto__') continue;
    if (Object.keys(out).length >= MAX_COLORS) break;
    let value;
    try {
      value = input[key];
    } catch {
      continue; // getter que lança
    }
    const name = key === 'DEFAULT' ? prefix : prefix ? `${prefix}-${key}` : key;
    if (typeof value === 'string') {
      if (name) out[name] = value;
    } else if (value && typeof value === 'object') {
      flattenColors(value, name, out, depth + 1);
    }
    // funções (`({ opacityValue }) => ...`) e demais tipos não são cores estáticas: ignoradas
  }
  return out;
}

/** `theme.colors` pode ser objeto ou função (v3: `colors: ({ colors }) => ({...})`). */
function evaluateColors(value) {
  if (typeof value !== 'function') return value;
  try {
    const stub = { colors: {}, theme: () => ({}), opacityValue: 1 };
    return value(stub);
  } catch {
    return null;
  }
}

/** Cores do tema: `theme.colors` (substitui o padrão) e `theme.extend.colors` (sobrepõe). */
function extractThemeColors(config) {
  const cfg = config && typeof config === 'object' ? config : {};
  const theme = cfg.theme && typeof cfg.theme === 'object' ? cfg.theme : {};
  const out = {};
  flattenColors(evaluateColors(theme.colors), '', out);
  const extend = theme.extend && typeof theme.extend === 'object' ? theme.extend : {};
  flattenColors(evaluateColors(extend.colors), '', out);
  return out;
}

async function main() {
  const file = process.argv[2];
  if (!file) process.exit(2);
  let colors = {};
  try {
    const mod = await import(pathToFileURL(file).href);
    let config = mod && 'default' in mod ? mod.default : mod;
    // CJS transpilado por bundlers: { default: { default: config } }
    if (config && typeof config === 'object' && config.default && typeof config.default === 'object' && !config.theme) {
      config = config.default;
    }
    if (typeof config === 'function') config = config();
    colors = extractThemeColors(config);
  } catch {
    process.exit(3);
  }
  process.stdout.write(`\n${MARKER}${JSON.stringify({ colors })}\n`, () => process.exit(0));
}

main();
