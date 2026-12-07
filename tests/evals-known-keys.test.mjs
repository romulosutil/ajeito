// Garante que KNOWN_KEYS (evals/run-evals.mjs) não diverge de src-canvas/types/schema.ts.
// O schema é a fonte da verdade: se um campo for criado/removido lá, este teste falha
// listando as chaves que faltam/sobram em KNOWN_KEYS.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KNOWN_KEYS } from '../evals/run-evals.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCHEMA_PATH = path.join(ROOT, 'src-canvas', 'types', 'schema.ts');

// Remove comentários de linha e de bloco (o schema não tem "//" dentro de string literal).
export function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
}

/** Dado o índice de um `{`, devolve o texto interno até o `}` correspondente. */
export function extractBraceBody(src, openIdx) {
  if (src[openIdx] !== '{') throw new Error(`esperava "{" na posição ${openIdx}`);
  let depth = 0;
  for (let i = openIdx; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') {
      depth--;
      if (depth === 0) return src.slice(openIdx + 1, i);
    }
  }
  throw new Error('chave "{" sem fechamento');
}

/**
 * Quebra o corpo de uma interface/objeto em "membros" de nível topo (separados por `;`
 * ou `,` fora de {} [] () <>) e devolve [{ key, rest }].
 */
export function parseMembers(body) {
  const members = [];
  let depth = 0;
  let cur = '';
  const flush = () => {
    const m = /^\s*(?:readonly\s+)?(['"]?)([A-Za-z_$][\w$]*)\1\s*\??\s*:([\s\S]*)$/.exec(cur);
    if (m) members.push({ key: m[2], rest: m[3] });
    cur = '';
  };
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if ('{[(<'.includes(ch)) depth++;
    else if ('}])>'.includes(ch)) {
      // `=>` não é fechamento de genérico
      if (!(ch === '>' && body[i - 1] === '=')) depth--;
    }
    if ((ch === ';' || ch === ',') && depth === 0) flush();
    else cur += ch;
  }
  flush();
  return members;
}

/** Chaves de nível topo de `interface <name> { ... }` no texto (já sem comentários). */
export function interfaceKeys(src, name) {
  const re = new RegExp(`export\\s+interface\\s+${name}\\b[^{]*\\{`);
  const m = re.exec(src);
  if (!m) throw new Error(`interface ${name} não encontrada em schema.ts`);
  const body = extractBraceBody(src, m.index + m[0].length - 1);
  return parseMembers(body).map((x) => x.key);
}

/** Chaves do objeto literal inline de `<key>?: { ... }` dentro de uma interface. */
export function inlineObjectKeys(src, interfaceName, memberKey) {
  const re = new RegExp(`export\\s+interface\\s+${interfaceName}\\b[^{]*\\{`);
  const m = re.exec(src);
  if (!m) throw new Error(`interface ${interfaceName} não encontrada em schema.ts`);
  const body = extractBraceBody(src, m.index + m[0].length - 1);
  const member = parseMembers(body).find((x) => x.key === memberKey);
  if (!member) throw new Error(`${interfaceName}.${memberKey} não encontrado`);
  const open = member.rest.indexOf('{');
  if (open < 0) throw new Error(`${interfaceName}.${memberKey} não é um objeto literal`);
  return parseMembers(extractBraceBody(member.rest, open)).map((x) => x.key);
}

/** Compara dois conjuntos de chaves; devolve { missing, extra } (ordenados). */
export function diffKeys(schemaKeys, knownKeys) {
  const schema = new Set(schemaKeys);
  const known = new Set(knownKeys);
  return {
    // existem no schema mas faltam em KNOWN_KEYS (evals rejeitariam payload válido)
    missing: [...schema].filter((k) => !known.has(k)).sort(),
    // existem em KNOWN_KEYS mas não no schema (evals aceitariam campo inexistente)
    extra: [...known].filter((k) => !schema.has(k)).sort(),
  };
}

/** Mensagem de erro legível para um grupo divergente (string vazia se não há drift). */
export function formatDrift(group, source, { missing, extra }) {
  if (!missing.length && !extra.length) return '';
  const parts = [`KNOWN_KEYS.${group} diverge de schema.ts (${source}):`];
  if (missing.length) parts.push(`  faltando em KNOWN_KEYS (existe no schema): ${missing.join(', ')}`);
  if (extra.length) parts.push(`  sobrando em KNOWN_KEYS (não existe no schema): ${extra.join(', ')}`);
  return parts.join('\n');
}

// Grupo de KNOWN_KEYS -> origem no schema.ts (interface ou objeto inline).
const GROUPS = {
  payload: { iface: 'AjeitoPayload' },
  record: { iface: 'ElementModificationRecord' },
  frame: { iface: 'ComponentStackFrame' },
  listContext: { iface: 'ListContextInfo' },
  behavior: { iface: 'ComponentBehaviorInfo' },
  computed: { iface: 'ComputedLayoutContext' },
  styleValue: { iface: 'StyleValueDiff' },
  structureAction: { iface: 'StructureAction' },
  componentProp: { iface: 'ComponentPropDiff' },
  geometry: { inline: ['ElementModificationRecord', 'geometryDiff'] },
  dimension: { iface: 'GeometryDimensionDiff' },
  responsiveGuard: { iface: 'ResponsiveGuardInfo' },
  gridSpan: { iface: 'GridSpanDiff' },
  a11y: { iface: 'AccessibilityContrastCheck' },
  textDiff: { iface: 'TextContentDiff' },
  preservedChild: { iface: 'PreservedChildNodeInfo' },
};

const schemaSrc = stripComments(fs.readFileSync(SCHEMA_PATH, 'utf8'));

function schemaKeysFor(group) {
  const g = GROUPS[group];
  return g.iface ? interfaceKeys(schemaSrc, g.iface) : inlineObjectKeys(schemaSrc, ...g.inline);
}

describe('evals KNOWN_KEYS x src-canvas/types/schema.ts', () => {
  it('KNOWN_KEYS não tem grupos não mapeados (e vice-versa)', () => {
    assert.deepEqual(Object.keys(KNOWN_KEYS).sort(), Object.keys(GROUPS).sort(), 'grupo novo em KNOWN_KEYS precisa de mapeamento em GROUPS neste teste');
  });

  for (const group of Object.keys(GROUPS)) {
    it(`grupo "${group}" bate com o schema`, () => {
      const g = GROUPS[group];
      const source = g.iface ? `interface ${g.iface}` : `${g.inline[0]}.${g.inline[1]}`;
      const schemaKeys = schemaKeysFor(group);
      assert.ok(schemaKeys.length > 0, `parser não extraiu chaves de ${source}`);
      const drift = diffKeys(schemaKeys, KNOWN_KEYS[group]);
      assert.equal(formatDrift(group, source, drift), '');
    });
  }

  it('sanidade do parser: chaves conhecidas aparecem onde esperado', () => {
    assert.ok(interfaceKeys(schemaSrc, 'AjeitoPayload').includes('modifications'));
    assert.ok(interfaceKeys(schemaSrc, 'ElementModificationRecord').includes('cascadeDiffs'));
    assert.deepEqual(inlineObjectKeys(schemaSrc, 'ElementModificationRecord', 'geometryDiff').includes('gridSpan'), true);
  });

  it('negativo: o comparador detecta chave faltando e chave sobrando', () => {
    const schemaKeys = interfaceKeys(schemaSrc, 'AjeitoPayload');
    const mutated = KNOWN_KEYS.payload.filter((k) => k !== 'colorScheme').concat('campoFantasma');
    const drift = diffKeys(schemaKeys, mutated);
    assert.deepEqual(drift.missing, ['colorScheme']);
    assert.deepEqual(drift.extra, ['campoFantasma']);
    const msg = formatDrift('payload', 'interface AjeitoPayload', drift);
    assert.match(msg, /faltando em KNOWN_KEYS.*colorScheme/);
    assert.match(msg, /sobrando em KNOWN_KEYS.*campoFantasma/);
  });

  it('negativo: parser enxerga campo novo adicionado a um schema artificial', () => {
    const fake = stripComments(`
      export interface Demo {
        a: string; // comentário com "aspas" e ; ponto-e-vírgula
        b?: { x: number; y?: string[] };
        /* bloco: z: number; */
        c: Record<string, { k: number }>;
        novoCampo?: boolean;
      }
    `);
    assert.deepEqual(interfaceKeys(fake, 'Demo'), ['a', 'b', 'c', 'novoCampo']);
    assert.deepEqual(inlineObjectKeys(fake, 'Demo', 'b'), ['x', 'y']);
    const drift = diffKeys(interfaceKeys(fake, 'Demo'), ['a', 'b', 'c']);
    assert.deepEqual(drift, { missing: ['novoCampo'], extra: [] });
  });

  it('positivo: conjuntos iguais em ordem diferente não geram drift', () => {
    assert.equal(formatDrift('x', 's', diffKeys(['a', 'b'], ['b', 'a'])), '');
  });
});
