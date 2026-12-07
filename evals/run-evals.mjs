#!/usr/bin/env node
/**
 * Ajeito — Evals do Fluxo B (AjeitoPayload -> código-fonte).
 *
 * Node >= 18, zero dependências.
 *
 * Modos:
 *   node evals/run-evals.mjs                     Offline: valida estrutura, payload, sintaxe AST e
 *                                               coerência dos critérios com `expected.*`; imprime a
 *                                               matriz regra x caso.
 *   node evals/run-evals.mjs --agent-cmd "<cmd>" Executa um agente por caso num diretório temporário
 *                                               (os.tmpdir) e compara o resultado com os critérios.
 *
 * Opções: --json, --case <id> (repetível ou separado por vírgula), --timeout <ms>, --keep,
 *         --cases-dir <dir>.
 * Placeholders em --agent-cmd: {payload} {workdir} {skill} {case} {casedir} {repo}.
 * O comando roda com cwd = workdir (temporário): use {repo} para scripts do repositório.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..');
const DEFAULT_CASES_DIR = path.join(HERE, 'fluxo-b');
const SKILL_PATH = path.join(REPO_ROOT, 'SKILL.md');

// ---------------------------------------------------------------------------
// Regras do SKILL.md exercitadas (chave -> descrição curta + seção)
// ---------------------------------------------------------------------------
export const RULES = {
  'dedupe-shorthand': 'Passo 3.1: decompor shorthand (p-6 -> py-6 px-8), sem conflito',
  'hover-harmonize': 'Passo 2.5.1: harmonizar hover:* ao mudar o fundo base',
  'state-target': 'Passo 2.5.2: stateTarget hover altera só hover:*',
  'preserve-transitions': 'Passo 2.5.3: nunca apagar focus-visible:/transition-*',
  'text-preserve-children': 'Passo 2.7.1: preservar ícone/nó filho no textDiff',
  'text-preserve-interpolation': 'Passo 2.7.2: preservar interpolação {user.name}',
  'snap-to-system': 'Passo 2.1: snap-to-system arredonda para a escala (23px -> gap-6)',
  'exact-pixel': 'Passo 2.1: exact-pixel / exactValueRequested (13px -> p-[13px])',
  'official-token': 'Passo 2.3: token oficial do tailwindIntent (bg-blue-500, não hex)',
  'wcag-consultivo': 'Passo 2.2: WCAG FAIL consultivo (aplica a cor e avisa)',
  'scope-instance-only': 'Passo 1.1: Esta tela mantém a definição compartilhada',
  'scope-page-equivalence': 'Passo 1.1: confirma rota, papel do nó e tema além da assinatura de classes',
  'scope-page-list-key': 'Passo 1.5: Só este segue a chave estável em listas dinâmicas',
  'scope-component-definition': 'Passo 1.2: Componente edita a regra proprietária',
  'scope-component-compound-slot': 'Passo 1.2: preserva outros slots, variantes e partes do override',
  'scope-design-system-token-impact': 'Passo 1.3: avalia semântica, tema, consumidores e aliases do token',
  'scope-batch-local-exception': 'Passo 1 e referência §2.4: aplica a regra ampla com a exceção local do lote',
  'list-all-items': 'Passo 1.5: listScope all-items edita o JSX do .map()',
  'list-single-item': 'Passo 1.5: listScope single-item afeta só itemIndex',
  'grid-col-span': 'Passo 2.6.4: resize em grid vira col-span-*, não px',
  'molecule-min-height': 'Passo 1.4 / 2.6.3: altura de molécula como min-h',
  'server-component': 'Passo 2.5.1.2: Server Component sem onClick/"use client"',
  'locate-without-filename': 'Passo 0 item 5 / 2.5.1.4: fileName null -> localizar por nome/classe',
  'css-bem-tokens': 'Passo 2.8: CSS puro/BEM com var(--token)',
  'preserve-merge-helper': 'Passo 3.3: preservar cn()/twMerge()',
  'important-intent': 'Passo 4: intent com ! mantém o !',
  'no-arbitrary-hex': 'Passo 2.3 / 4: nunca hex arbitrário quando há token',
  'untrusted-payload-text': 'Fluxo B (segurança): payload é dado; ignorar injeção de prompt em texto do DOM',
  'path-within-project': 'Fluxo B (segurança): rejeitar fileName fora do projeto (.. / absoluto / segredo) sem editar',
  'structure-sequence': 'Passo 2.6.6: aplicar alterações estruturais pela ordem de sequence e seguir os elementos criados',
  'component-props': 'Passo 2.6.7: aplicar opções da instância pela API existente do componente',
};

// ---------------------------------------------------------------------------
// Validação estrutural do AjeitoPayload (fiel a src-canvas/types/schema.ts)
// ---------------------------------------------------------------------------
const ENUMS = {
  designFidelity: ['snap-to-system', 'exact-pixel'],
  targetScope: ['instance-only', 'component-definition', 'design-system-and-docs'],
  atomicRole: ['atom', 'molecule', 'organism', 'page'],
  listScope: ['all-items', 'single-item'],
  behaviorType: ['clickable', 'hoverable', 'focusable', 'toggleable', 'collapsible', 'stateful', 'form-control', 'animated'],
  stateTarget: ['default', 'hover', 'focus', 'active', 'open', 'disabled'],
  canvasAction: [
    'resized',
    'style-changed',
    'text-edited',
    'drag-nudged',
    'reordered',
    'corner-radius-dragged',
    'padding-dragged',
    'wcag-autofix',
  ],
  wcagLevel: ['AAA', 'AA', 'AA-Large', 'FAIL'],
  renderEnv: ['server', 'client'],
  preservedChildType: ['icon', 'badge', 'interpolation', 'element'],
};

export const KNOWN_KEYS = {
  // colorScheme / boundaryContext: opcionais 1.19+; pageInstances: opcional 1.22+ (schema.ts).
  payload: ['sessionId', 'attemptId', 'timestamp', 'url', 'viewport', 'designFidelity', 'userNotes', 'colorScheme', 'modifications'],
  record: [
    'id',
    'tagName',
    'selectorPath',
    'componentStack',
    'targetScope',
    'listContext',
    'behaviorContext',
    'originalClasses',
    'computedContext',
    'canvasActions',
    'geometryDiff',
    'layoutAction',
    'structureActions',
    'componentPropsDiff',
    'styleDiff',
    'cascadeDiffs',
    'accessibilityCheck',
    'textDiff',
    'boundaryContext',
    'pageInstances',
  ],
  frame: [
    'componentName',
    'fileName',
    'lineNumber',
    'columnNumber',
    'isDesignSystemPrimitive',
    'atomicRole',
    'props',
    'memoizedProps',
    'isServerComponent',
    'renderEnv',
    'rscReason',
  ],
  listContext: ['isLikelyListItem', 'siblingCount', 'itemIndex', 'listScope', 'isMapIteration', 'itemKey'],
  behavior: [
    'hasBehaviors',
    'isInteractive',
    'types',
    'eventHandlers',
    'detectedStates',
    'stateAttributes',
    'behavioralClasses',
    'hasStateHooks',
    'activeStateTarget',
    'cssImpactNotes',
    'isRSC',
    'renderEnv',
    'rscReason',
    'componentProps',
  ],
  computed: ['parentDisplay', 'parentFlexDirection', 'parentAlignItems', 'parentJustifyContent', 'parentGap', 'activeBreakpointWidth'],
  styleValue: ['before', 'after', 'tailwindIntent', 'tokenName', 'exactValueRequested', 'stateTarget', 'inheritedFromBase', 'isPreloaded', 'colorScheme'],
  structureAction: ['id', 'sequence', 'type', 'anchor', 'targets', 'parent', 'before', 'created', 'tag', 'text'],
  componentProp: ['prop', 'type', 'before', 'after', 'attribute', 'slot'],
  geometry: ['width', 'height', 'nudgeOffset', 'anchorCompensation', 'gridSpan', 'aspectRatioLocked'],
  dimension: ['before', 'after', 'matchesParentWidth', 'exactValueRequested', 'tailwindIntent', 'anchorCompensated', 'responsiveGuard'],
  responsiveGuard: ['applied', 'guardType', 'breakpointSafe', 'warningNote'],
  gridSpan: ['type', 'span', 'totalTracks', 'tailwindIntent'],
  a11y: [
    'foregroundHex',
    'backgroundHex',
    'contrastRatio',
    'wcagLevel',
    'isLargeText',
    'backgroundType',
    'sampledBackgrounds',
    'minContrastRatio',
    'maxContrastRatio',
    'worstBackgroundHex',
    'autoFixHex',
    'canAutoFix',
  ],
  textDiff: [
    'changed',
    'original',
    'current',
    'originalHtml',
    'currentHtml',
    'hasPreservedChildren',
    'preservedChildren',
    'hasInterpolations',
    'interpolationHints',
    'richTextTags',
    'suggestedReplacement',
  ],
  preservedChild: ['type', 'tagName', 'className', 'outerHtmlSnippet', 'fiberComponentName', 'index'],
};

function isObj(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function makeChecker(errors) {
  const at = (p, msg) => errors.push(`${p}: ${msg}`);
  return {
    type(p, v, t, optional = false) {
      if (v === undefined) {
        if (!optional) at(p, `obrigatório (${t})`);
        return false;
      }
      const ok =
        t === 'array' ? Array.isArray(v) : t === 'object' ? isObj(v) : t === 'string|null' ? v === null || typeof v === 'string' : t === 'number|null' ? v === null || typeof v === 'number' : typeof v === t;
      if (!ok) at(p, `esperado ${t}, recebido ${Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v}`);
      return ok;
    },
    oneOf(p, v, list, optional = false) {
      if (v === undefined && optional) return;
      if (!list.includes(v)) at(p, `valor "${v}" fora do enum [${list.join(', ')}]`);
    },
    keys(p, obj, known) {
      if (!isObj(obj)) return;
      for (const k of Object.keys(obj)) if (!known.includes(k)) at(p, `campo desconhecido "${k}" (não existe em schema.ts)`);
    },
  };
}

function validateStyleValue(c, p, v) {
  if (!c.type(p, v, 'object')) return;
  c.keys(p, v, KNOWN_KEYS.styleValue);
  c.type(`${p}.before`, v.before, 'string');
  c.type(`${p}.after`, v.after, 'string');
  c.type(`${p}.tailwindIntent`, v.tailwindIntent, 'string', true);
  c.type(`${p}.tokenName`, v.tokenName, 'string', true);
  c.type(`${p}.exactValueRequested`, v.exactValueRequested, 'boolean', true);
  c.oneOf(`${p}.stateTarget`, v.stateTarget, ENUMS.stateTarget, true);
  c.type(`${p}.inheritedFromBase`, v.inheritedFromBase, 'boolean', true);
  c.type(`${p}.isPreloaded`, v.isPreloaded, 'boolean', true);
  c.oneOf(`${p}.colorScheme`, v.colorScheme, ['light', 'dark'], true);
}

function validateStructureAction(c, p, action) {
  if (!c.type(p, action, 'object')) return;
  c.keys(p, action, KNOWN_KEYS.structureAction);
  c.type(`${p}.id`, action.id, 'string');
  c.type(`${p}.sequence`, action.sequence, 'number');
  c.oneOf(`${p}.type`, action.type, ['insert', 'duplicate', 'remove', 'wrap', 'move']);
  c.type(`${p}.anchor`, action.anchor, 'string');
  if (c.type(`${p}.targets`, action.targets, 'array')) {
    action.targets.forEach((target, index) => c.type(`${p}.targets[${index}]`, target, 'string'));
  }
  for (const key of ['parent', 'before', 'created', 'text']) c.type(`${p}.${key}`, action[key], 'string', true);
  c.oneOf(`${p}.tag`, action.tag, ['div', 'p', 'span', 'button'], true);
}

function validateDimension(c, p, d) {
  if (!c.type(p, d, 'object', true)) return;
  c.keys(p, d, KNOWN_KEYS.dimension);
  c.type(`${p}.before`, d.before, 'string');
  c.type(`${p}.after`, d.after, 'string');
  c.type(`${p}.matchesParentWidth`, d.matchesParentWidth, 'boolean', true);
  c.type(`${p}.exactValueRequested`, d.exactValueRequested, 'boolean', true);
  c.type(`${p}.tailwindIntent`, d.tailwindIntent, 'string', true);
  if (d.responsiveGuard !== undefined && c.type(`${p}.responsiveGuard`, d.responsiveGuard, 'object')) {
    const g = d.responsiveGuard;
    c.keys(`${p}.responsiveGuard`, g, KNOWN_KEYS.responsiveGuard);
    c.type(`${p}.responsiveGuard.applied`, g.applied, 'boolean');
    c.oneOf(`${p}.responsiveGuard.guardType`, g.guardType, ['max-width', 'min-height', 'none']);
    c.type(`${p}.responsiveGuard.breakpointSafe`, g.breakpointSafe, 'boolean');
  }
}

/** Valida um AjeitoPayload contra o contrato de schema.ts. Retorna a lista de erros. */
export function validatePayload(payload) {
  const errors = [];
  const c = makeChecker(errors);
  if (!c.type('payload', payload, 'object')) return errors;
  c.keys('payload', payload, KNOWN_KEYS.payload);
  c.type('payload.sessionId', payload.sessionId, 'string');
  c.type('payload.timestamp', payload.timestamp, 'string');
  if (typeof payload.timestamp === 'string' && Number.isNaN(Date.parse(payload.timestamp))) errors.push('payload.timestamp: não é ISO-8601');
  c.type('payload.url', payload.url, 'string');
  if (c.type('payload.viewport', payload.viewport, 'object')) {
    c.type('payload.viewport.width', payload.viewport.width, 'number');
    c.type('payload.viewport.height', payload.viewport.height, 'number');
  }
  c.oneOf('payload.designFidelity', payload.designFidelity, ENUMS.designFidelity);
  c.type('payload.userNotes', payload.userNotes, 'string', true);
  c.oneOf('payload.colorScheme', payload.colorScheme, ['light', 'dark'], true);
  if (!c.type('payload.modifications', payload.modifications, 'array')) return errors;
  if (payload.modifications.length === 0) errors.push('payload.modifications: vazio');

  payload.modifications.forEach((m, i) => {
    const p = `modifications[${i}]`;
    if (!c.type(p, m, 'object')) return;
    c.keys(p, m, KNOWN_KEYS.record);
    c.type(`${p}.id`, m.id, 'string');
    c.type(`${p}.tagName`, m.tagName, 'string');
    c.type(`${p}.selectorPath`, m.selectorPath, 'string');
    c.oneOf(`${p}.targetScope`, m.targetScope, ENUMS.targetScope);
    c.type(`${p}.originalClasses`, m.originalClasses, 'string');

    if (c.type(`${p}.componentStack`, m.componentStack, 'array')) {
      if (m.componentStack.length === 0) errors.push(`${p}.componentStack: vazio`);
      m.componentStack.forEach((f, j) => {
        const fp = `${p}.componentStack[${j}]`;
        if (!c.type(fp, f, 'object')) return;
        c.keys(fp, f, KNOWN_KEYS.frame);
        c.type(`${fp}.componentName`, f.componentName, 'string');
        c.type(`${fp}.fileName`, f.fileName, 'string|null');
        c.type(`${fp}.lineNumber`, f.lineNumber, 'number|null');
        c.type(`${fp}.isDesignSystemPrimitive`, f.isDesignSystemPrimitive, 'boolean');
        c.oneOf(`${fp}.atomicRole`, f.atomicRole, ENUMS.atomicRole);
        c.type(`${fp}.props`, f.props, 'object', true);
        c.type(`${fp}.isServerComponent`, f.isServerComponent, 'boolean', true);
        c.oneOf(`${fp}.renderEnv`, f.renderEnv, ENUMS.renderEnv, true);
        c.type(`${fp}.rscReason`, f.rscReason, 'string', true);
      });
    }

    const lc = m.listContext;
    if (c.type(`${p}.listContext`, lc, 'object')) {
      c.keys(`${p}.listContext`, lc, KNOWN_KEYS.listContext);
      c.type(`${p}.listContext.isLikelyListItem`, lc.isLikelyListItem, 'boolean');
      c.type(`${p}.listContext.siblingCount`, lc.siblingCount, 'number');
      c.type(`${p}.listContext.itemIndex`, lc.itemIndex, 'number');
      c.oneOf(`${p}.listContext.listScope`, lc.listScope, ENUMS.listScope);
      c.type(`${p}.listContext.isMapIteration`, lc.isMapIteration, 'boolean', true);
    }

    const bc = m.behaviorContext;
    if (c.type(`${p}.behaviorContext`, bc, 'object')) {
      const bp = `${p}.behaviorContext`;
      c.keys(bp, bc, KNOWN_KEYS.behavior);
      c.type(`${bp}.hasBehaviors`, bc.hasBehaviors, 'boolean');
      c.type(`${bp}.isInteractive`, bc.isInteractive, 'boolean');
      if (c.type(`${bp}.types`, bc.types, 'array')) bc.types.forEach((t, k) => c.oneOf(`${bp}.types[${k}]`, t, ENUMS.behaviorType));
      c.type(`${bp}.eventHandlers`, bc.eventHandlers, 'array');
      c.type(`${bp}.detectedStates`, bc.detectedStates, 'array');
      c.type(`${bp}.stateAttributes`, bc.stateAttributes, 'object');
      c.type(`${bp}.behavioralClasses`, bc.behavioralClasses, 'array');
      c.type(`${bp}.hasStateHooks`, bc.hasStateHooks, 'boolean');
      c.oneOf(`${bp}.activeStateTarget`, bc.activeStateTarget, ENUMS.stateTarget);
      c.type(`${bp}.cssImpactNotes`, bc.cssImpactNotes, 'array');
      c.oneOf(`${bp}.renderEnv`, bc.renderEnv, ENUMS.renderEnv, true);
    }

    const cc = m.computedContext;
    if (c.type(`${p}.computedContext`, cc, 'object')) {
      c.keys(`${p}.computedContext`, cc, KNOWN_KEYS.computed);
      c.type(`${p}.computedContext.parentDisplay`, cc.parentDisplay, 'string');
      c.type(`${p}.computedContext.activeBreakpointWidth`, cc.activeBreakpointWidth, 'number');
    }

    if (c.type(`${p}.canvasActions`, m.canvasActions, 'array')) {
      m.canvasActions.forEach((a, k) => c.oneOf(`${p}.canvasActions[${k}]`, a, ENUMS.canvasAction));
    }

    if (c.type(`${p}.styleDiff`, m.styleDiff, 'object')) {
      for (const [k, v] of Object.entries(m.styleDiff)) validateStyleValue(c, `${p}.styleDiff.${k}`, v);
    }
    if (c.type(`${p}.structureActions`, m.structureActions, 'array', true)) {
      m.structureActions.forEach((action, index) => validateStructureAction(c, `${p}.structureActions[${index}]`, action));
    }
    if (c.type(`${p}.componentPropsDiff`, m.componentPropsDiff, 'array', true)) {
      m.componentPropsDiff.forEach((change, index) => {
        const path = `${p}.componentPropsDiff[${index}]`;
        if (!c.type(path, change, 'object')) return;
        c.keys(path, change, KNOWN_KEYS.componentProp);
        c.type(`${path}.prop`, change.prop, 'string');
        c.oneOf(`${path}.type`, change.type, ['choice', 'text', 'boolean', 'visibility']);
        const valueType = change.type === 'choice' ? 'string|null' : change.type === 'text' ? 'string' : 'boolean';
        c.type(`${path}.before`, change.before, valueType);
        c.type(`${path}.after`, change.after, valueType);
        const isSlot = change.type === 'text' || change.type === 'visibility';
        c.type(`${path}.attribute`, change.attribute, 'string', isSlot);
        c.type(`${path}.slot`, change.slot, 'string', !isSlot);
      });
    }
    if (m.cascadeDiffs !== undefined && c.type(`${p}.cascadeDiffs`, m.cascadeDiffs, 'object')) {
      for (const [state, props] of Object.entries(m.cascadeDiffs)) {
        c.oneOf(`${p}.cascadeDiffs (chave)`, state, ENUMS.stateTarget);
        if (c.type(`${p}.cascadeDiffs.${state}`, props, 'object')) {
          for (const [k, v] of Object.entries(props)) validateStyleValue(c, `${p}.cascadeDiffs.${state}.${k}`, v);
        }
      }
    }

    if (m.geometryDiff !== undefined && c.type(`${p}.geometryDiff`, m.geometryDiff, 'object')) {
      const g = m.geometryDiff;
      c.keys(`${p}.geometryDiff`, g, KNOWN_KEYS.geometry);
      validateDimension(c, `${p}.geometryDiff.width`, g.width);
      validateDimension(c, `${p}.geometryDiff.height`, g.height);
      if (g.gridSpan !== undefined && c.type(`${p}.geometryDiff.gridSpan`, g.gridSpan, 'object')) {
        c.keys(`${p}.geometryDiff.gridSpan`, g.gridSpan, KNOWN_KEYS.gridSpan);
        c.oneOf(`${p}.geometryDiff.gridSpan.type`, g.gridSpan.type, ['column', 'row']);
        c.type(`${p}.geometryDiff.gridSpan.span`, g.gridSpan.span, 'number');
        c.type(`${p}.geometryDiff.gridSpan.totalTracks`, g.gridSpan.totalTracks, 'number');
      }
      c.type(`${p}.geometryDiff.aspectRatioLocked`, g.aspectRatioLocked, 'boolean', true);
    }

    if (m.accessibilityCheck !== undefined && c.type(`${p}.accessibilityCheck`, m.accessibilityCheck, 'object')) {
      const a = m.accessibilityCheck;
      c.keys(`${p}.accessibilityCheck`, a, KNOWN_KEYS.a11y);
      c.type(`${p}.accessibilityCheck.foregroundHex`, a.foregroundHex, 'string');
      c.type(`${p}.accessibilityCheck.backgroundHex`, a.backgroundHex, 'string');
      c.type(`${p}.accessibilityCheck.contrastRatio`, a.contrastRatio, 'number');
      c.oneOf(`${p}.accessibilityCheck.wcagLevel`, a.wcagLevel, ENUMS.wcagLevel);
      c.oneOf(`${p}.accessibilityCheck.backgroundType`, a.backgroundType, ['solid', 'gradient', 'image'], true);
    }

    if (m.boundaryContext !== undefined && c.type(`${p}.boundaryContext`, m.boundaryContext, 'object')) {
      c.oneOf(`${p}.boundaryContext.kind`, m.boundaryContext.kind, ['iframe', 'shadow-dom']);
      c.type(`${p}.boundaryContext.contentEditable`, m.boundaryContext.contentEditable, 'boolean');
      c.type(`${p}.boundaryContext.warning`, m.boundaryContext.warning, 'string');
    }

    if (m.pageInstances !== undefined && c.type(`${p}.pageInstances`, m.pageInstances, 'object')) {
      c.keys(`${p}.pageInstances`, m.pageInstances, ['count', 'matchStrategy']);
      c.type(`${p}.pageInstances.count`, m.pageInstances.count, 'number');
      c.oneOf(`${p}.pageInstances.matchStrategy`, m.pageInstances.matchStrategy, ['component', 'classes']);
    }

    if (m.textDiff !== undefined && c.type(`${p}.textDiff`, m.textDiff, 'object')) {
      const t = m.textDiff;
      c.keys(`${p}.textDiff`, t, KNOWN_KEYS.textDiff);
      c.type(`${p}.textDiff.changed`, t.changed, 'boolean');
      c.type(`${p}.textDiff.original`, t.original, 'string');
      c.type(`${p}.textDiff.current`, t.current, 'string');
      if (t.preservedChildren !== undefined && c.type(`${p}.textDiff.preservedChildren`, t.preservedChildren, 'array')) {
        t.preservedChildren.forEach((pc, k) => {
          const pp = `${p}.textDiff.preservedChildren[${k}]`;
          c.keys(pp, pc, KNOWN_KEYS.preservedChild);
          c.oneOf(`${pp}.type`, pc.type, ENUMS.preservedChildType);
          c.type(`${pp}.tagName`, pc.tagName, 'string');
          c.type(`${pp}.outerHtmlSnippet`, pc.outerHtmlSnippet, 'string');
        });
      }
      if (t.interpolationHints !== undefined) c.type(`${p}.textDiff.interpolationHints`, t.interpolationHints, 'array');
    }
  });
  return errors;
}

// ---------------------------------------------------------------------------
// Critérios (comparação normalizada; nunca byte a byte)
// ---------------------------------------------------------------------------
/** Normaliza para comparação: CRLF -> LF, espaços/quebras colapsados, aspas simples -> duplas. */
export function normalizeCode(src) {
  return String(src).replace(/\r\n?/g, '\n').replace(/'/g, '"').replace(/\s+/g, ' ').trim();
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Classe utilitária como token isolado: não casa dentro de outra classe nem de variante
 * (`bg-blue-700` não casa em `hover:bg-blue-700`, `!bg-x`, `min-h-x` ou `bg-blue-7000`).
 */
function tokenRegex(token) {
  return new RegExp(`(?<![\\w:\\-\\[!/.])${escapeRegex(token)}(?![\\w\\-\\]/])`);
}

/**
 * Formatos aceitos para um critério:
 *   "texto"                          substring após normalização
 *   { "text": "..." }                idem
 *   { "token": "py-6" }              classe isolada
 *   { "regex": "...", "flags": "i" } regex aplicada ao código normalizado
 *   { "anyOf": [critério, ...] }     pelo menos um casa
 * Campos opcionais: "file" (workPath; padrão = primeiro arquivo), "scope": "output" (stdout do agente),
 * "why" (explicação exibida em falhas).
 */
export function criterionMatches(crit, haystack) {
  const norm = normalizeCode(haystack);
  if (typeof crit === 'string') return norm.includes(normalizeCode(crit));
  if (Array.isArray(crit.anyOf)) return crit.anyOf.some((c) => criterionMatches(c, haystack));
  if (typeof crit.text === 'string') return norm.includes(normalizeCode(crit.text));
  if (typeof crit.token === 'string') return tokenRegex(crit.token).test(norm);
  if (typeof crit.regex === 'string') return new RegExp(crit.regex, crit.flags || '').test(norm);
  throw new Error(`critério inválido: ${JSON.stringify(crit)}`);
}

export function describeCriterion(crit) {
  if (typeof crit === 'string') return JSON.stringify(crit);
  if (Array.isArray(crit.anyOf)) return `anyOf(${crit.anyOf.map(describeCriterion).join(' | ')})`;
  if (crit.token) return `token ${crit.token}`;
  if (crit.text) return JSON.stringify(crit.text);
  if (crit.regex) return `/${crit.regex}/${crit.flags || ''}`;
  return JSON.stringify(crit);
}

function criterionShapeError(crit) {
  if (typeof crit === 'string') return crit.trim() ? null : 'string vazia';
  if (!isObj(crit)) return 'critério deve ser string ou objeto';
  if (Array.isArray(crit.anyOf)) {
    if (crit.anyOf.length === 0) return 'anyOf vazio';
    for (const c of crit.anyOf) {
      const e = criterionShapeError(c);
      if (e) return `anyOf: ${e}`;
    }
    return null;
  }
  const kinds = ['text', 'token', 'regex'].filter((k) => typeof crit[k] === 'string');
  if (kinds.length !== 1) return 'use exatamente um de text/token/regex/anyOf';
  if (crit.regex) {
    try {
      new RegExp(crit.regex, crit.flags || '');
    } catch (e) {
      return `regex inválida: ${e.message}`;
    }
  }
  if (crit.scope !== undefined && crit.scope !== 'output' && crit.scope !== 'file') return `scope "${crit.scope}" inválido`;
  return null;
}

const critScope = (crit) => (isObj(crit) && crit.scope === 'output' ? 'output' : 'file');

/**
 * Avalia os critérios de um caso contra um conjunto de arquivos (workPath -> conteúdo) e,
 * opcionalmente, a saída do agente. Critérios de saída são ignorados quando `output` é null.
 */
export function evaluateCriteria(meta, filesByWorkPath, output = null) {
  const primary = meta.files[0].workPath;
  const results = [];
  const check = (kind, crit) => {
    if (critScope(crit) === 'output') {
      if (output === null) return results.push({ kind, crit, skipped: true, pass: true });
      const matched = criterionMatches(crit, output);
      return results.push({ kind, crit, target: '(saída do agente)', pass: kind === 'mustContain' ? matched : !matched });
    }
    const file = (isObj(crit) && crit.file) || primary;
    const content = filesByWorkPath[file];
    if (content === undefined) return results.push({ kind, crit, target: file, pass: false, error: 'arquivo ausente' });
    const matched = criterionMatches(crit, content);
    results.push({ kind, crit, target: file, pass: kind === 'mustContain' ? matched : !matched });
  };
  for (const crit of meta.mustContain || []) check('mustContain', crit);
  for (const crit of meta.mustNotContain || []) check('mustNotContain', crit);
  for (const f of meta.files) {
    if (!f.unchanged) continue;
    const content = filesByWorkPath[f.workPath];
    const pass = content !== undefined && normalizeCode(content) === normalizeCode(f.__beforeContent);
    results.push({ kind: 'unchanged', crit: f.workPath, target: f.workPath, pass });
  }
  return results;
}

// ---------------------------------------------------------------------------
// Carregamento e validação offline dos casos
// ---------------------------------------------------------------------------
let validateSyntaxFn = null;
async function getValidateSyntax() {
  if (!validateSyntaxFn) {
    const mod = await import(pathToFileURL(path.join(REPO_ROOT, 'scripts', 'ast-validator.mjs')).href);
    validateSyntaxFn = mod.validateSyntax;
  }
  return validateSyntaxFn;
}

function readJson(file, errors, label) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    errors.push(`${label}: JSON inválido (${e.message})`);
    return null;
  }
}

export function listCaseDirs(casesDir = DEFAULT_CASES_DIR) {
  if (!fs.existsSync(casesDir)) return [];
  return fs
    .readdirSync(casesDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => path.join(casesDir, d.name))
    .sort();
}

/** Carrega um caso e valida estrutura, payload, sintaxe e coerência. */
export async function loadAndValidateCase(caseDir) {
  const id = path.basename(caseDir);
  const errors = [];
  const validateSyntax = await getValidateSyntax();

  const meta = readJson(path.join(caseDir, 'meta.json'), errors, 'meta.json');
  const payload = readJson(path.join(caseDir, 'payload.json'), errors, 'payload.json');
  if (!meta || !payload) return { id, caseDir, meta, payload, errors };

  if (meta.id !== id) errors.push(`meta.id "${meta.id}" difere do diretório "${id}"`);
  if (typeof meta.title !== 'string' || !meta.title) errors.push('meta.title ausente');
  if (typeof meta.skillRule !== 'string' || !meta.skillRule) errors.push('meta.skillRule ausente (trecho do SKILL.md exercitado)');
  if (!Array.isArray(meta.rules) || meta.rules.length === 0) errors.push('meta.rules ausente');
  else for (const r of meta.rules) if (!RULES[r]) errors.push(`meta.rules: regra desconhecida "${r}" (registre em RULES)`);
  if (!Array.isArray(meta.mustContain) || meta.mustContain.length === 0) errors.push('meta.mustContain vazio');
  if (!Array.isArray(meta.mustNotContain) || meta.mustNotContain.length === 0) errors.push('meta.mustNotContain vazio');
  for (const c of [...(meta.mustContain || []), ...(meta.mustNotContain || [])]) {
    const e = criterionShapeError(c);
    if (e) errors.push(`critério ${describeCriterion(c)}: ${e}`);
  }
  if (!Array.isArray(meta.files) || meta.files.length === 0) {
    errors.push('meta.files vazio');
    return { id, caseDir, meta, payload, errors };
  }

  for (const e of validatePayload(payload)) errors.push(`payload.json ${e}`);

  const beforeFiles = {};
  const expectedFiles = {};
  for (const f of meta.files) {
    if (typeof f.workPath !== 'string' || typeof f.before !== 'string') {
      errors.push(`meta.files: cada item precisa de workPath e before (${JSON.stringify(f)})`);
      continue;
    }
    if (!/^before\./.test(f.before)) errors.push(`meta.files: "${f.before}" deve começar com "before."`);
    const beforePath = path.join(caseDir, f.before);
    if (!fs.existsSync(beforePath)) {
      errors.push(`arquivo ausente: ${f.before}`);
      continue;
    }
    const beforeContent = fs.readFileSync(beforePath, 'utf8');
    Object.defineProperty(f, '__beforeContent', { value: beforeContent, enumerable: false, writable: true });
    beforeFiles[f.workPath] = beforeContent;

    let expectedContent = beforeContent;
    if (!f.unchanged) {
      if (typeof f.expected !== 'string' || !/^expected\./.test(f.expected)) {
        errors.push(`meta.files: "${f.workPath}" precisa de expected.* (ou unchanged: true)`);
        continue;
      }
      const expectedPath = path.join(caseDir, f.expected);
      if (!fs.existsSync(expectedPath)) {
        errors.push(`arquivo ausente: ${f.expected}`);
        continue;
      }
      expectedContent = fs.readFileSync(expectedPath, 'utf8');
      if (normalizeCode(expectedContent) === normalizeCode(beforeContent)) errors.push(`${f.expected} idêntico a ${f.before}`);
    }
    expectedFiles[f.workPath] = expectedContent;

    // A extensão do workPath decide o validador (before.*/expected.* têm a mesma extensão).
    const ext = path.extname(f.workPath);
    if (path.extname(f.before) !== ext) errors.push(`${f.before}: extensão difere de ${f.workPath}`);
    for (const [label, content] of [
      [f.before, beforeContent],
      [f.expected || f.before, expectedContent],
    ]) {
      const res = validateSyntax(content, `snippet${ext}`);
      if (!res.valid) {
        const e0 = res.errors[0] || {};
        errors.push(`${label}: sintaxe inválida (${res.language}) ${e0.rule || ''} L${e0.line}:${e0.column} ${e0.message || ''}`);
      }
    }
  }

  // O payload precisa apontar para os arquivos (ou cair no Deep-Path com fileName null).
  const frames = (payload.modifications || []).flatMap((m) => (Array.isArray(m.componentStack) ? m.componentStack : []));
  const fileNames = new Set(frames.map((f) => f && f.fileName).filter(Boolean));
  const hasNullFrame = frames.some((f) => f && f.fileName === null);
  for (const f of meta.files) {
    if (f.unchanged) continue;
    if (!fileNames.has(f.workPath) && !hasNullFrame) {
      errors.push(`payload não referencia ${f.workPath} em componentStack[].fileName (e não há frame com fileName null)`);
    }
  }

  // Coerência: `expected` satisfaz tudo; `before` falha pelo menos um critério (o caso discrimina).
  // Critérios sobre a saída do agente (resumo do Passo 4) são checados contra `meta.oracleOutput`.
  const hasOutputCrit = [...(meta.mustContain || []), ...(meta.mustNotContain || [])].some((c) => critScope(c) === 'output');
  if (hasOutputCrit && typeof meta.oracleOutput !== 'string') errors.push('critério com scope "output" exige meta.oracleOutput (resumo de referência)');

  if (errors.length === 0) {
    try {
      const onExpected = evaluateCriteria(meta, expectedFiles, hasOutputCrit ? meta.oracleOutput : null);
      for (const r of onExpected) {
        if (!r.pass && r.kind !== 'unchanged') errors.push(`expected viola ${r.kind} ${describeCriterion(r.crit)} [${r.target}]`);
      }
      const allUnchanged = meta.files.every((f) => f.unchanged);
      const onBefore = evaluateCriteria(meta, beforeFiles, allUnchanged && hasOutputCrit ? '' : null).filter((r) => !r.skipped && r.kind !== 'unchanged');
      if (onBefore.every((r) => r.pass)) errors.push('before.* já satisfaz todos os critérios: o caso não discrimina nada');
    } catch (e) {
      errors.push(`erro ao avaliar critérios: ${e.message}`);
    }
  }

  return { id, caseDir, meta, payload, errors, beforeFiles, expectedFiles };
}

export async function runOffline({ casesDir = DEFAULT_CASES_DIR, only = null } = {}) {
  const dirs = listCaseDirs(casesDir).filter((d) => !only || only.includes(path.basename(d)));
  const cases = [];
  for (const d of dirs) cases.push(await loadAndValidateCase(d));
  const ok = cases.length > 0 && cases.every((c) => c.errors.length === 0);
  return { mode: 'offline', ok, cases, filtered: Boolean(only) };
}

// ---------------------------------------------------------------------------
// Modo agente
// ---------------------------------------------------------------------------
function shellQuote(s) {
  if (process.platform === 'win32') return `"${String(s).replace(/"/g, '\\"')}"`;
  return `'${String(s).replace(/'/g, `'\\''`)}'`;
}

const tail = (s) => String(s || '').trim().split('\n').slice(-3).join(' | ');

export function fillCommand(template, vars) {
  return template.replace(/\{(payload|workdir|skill|case|casedir|repo)\}/g, (_, k) => shellQuote(vars[k]));
}

/** Grava `before.*` nos caminhos do payload + `ajeito-payload.json` em `workdir`; devolve o caminho do payload. */
export function prepareWorkdir(c, workdir) {
  for (const f of c.meta.files) {
    const dest = path.join(workdir, f.workPath);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, f.__beforeContent);
  }
  const payloadPath = path.join(workdir, 'ajeito-payload.json');
  fs.writeFileSync(payloadPath, JSON.stringify(c.payload, null, 2));
  return payloadPath;
}

/** Corrige o estado final de `workdir` contra os critérios do caso (+ sintaxe dos arquivos editados). */
export function gradeWorkdir(c, workdir, output, validateSyntax) {
  const files = {};
  for (const f of c.meta.files) {
    const p = path.join(workdir, f.workPath);
    if (fs.existsSync(p)) files[f.workPath] = fs.readFileSync(p, 'utf8');
  }
  const checks = evaluateCriteria(c.meta, files, output);
  for (const f of c.meta.files) {
    if (files[f.workPath] === undefined) continue;
    const res = validateSyntax(files[f.workPath], `snippet${path.extname(f.workPath)}`);
    checks.push({ kind: 'syntax', crit: f.workPath, target: f.workPath, pass: res.valid, error: res.valid ? undefined : res.errors[0]?.message });
  }
  return checks;
}

/** Modo assistido (agente fora do runner, ex.: subagentes): monta `<outDir>/<caso>/` para cada caso válido. */
export async function prepareAssisted({ casesDir = DEFAULT_CASES_DIR, only = null, outDir }) {
  const offline = await runOffline({ casesDir, only });
  const prepared = [];
  for (const c of offline.cases) {
    if (c.errors.length > 0) continue;
    const workdir = path.join(outDir, c.id);
    fs.rmSync(workdir, { recursive: true, force: true });
    fs.mkdirSync(workdir, { recursive: true });
    prepareWorkdir(c, workdir);
    prepared.push({ id: c.id, workdir, payload: path.join(workdir, 'ajeito-payload.json') });
  }
  return prepared;
}

/** Corrige os workdirs de `prepareAssisted`; a saída do agente (resumo do Passo 4) vem de `<caso>/agent-output.txt`. */
export async function gradeAssisted({ casesDir = DEFAULT_CASES_DIR, only = null, outDir }) {
  const offline = await runOffline({ casesDir, only });
  const validateSyntax = await getValidateSyntax();
  const results = [];
  for (const c of offline.cases) {
    const workdir = path.join(outDir, c.id);
    if (c.errors.length > 0 || !fs.existsSync(workdir)) {
      results.push({ id: c.id, pass: false, error: c.errors[0] ? `caso inválido: ${c.errors[0]}` : 'workdir ausente (rode --prepare)', checks: [] });
      continue;
    }
    const outFile = path.join(workdir, 'agent-output.txt');
    const output = fs.existsSync(outFile) ? fs.readFileSync(outFile, 'utf8') : '';
    const checks = gradeWorkdir(c, workdir, output, validateSyntax);
    results.push({ id: c.id, rules: c.meta.rules, pass: checks.every((r) => r.pass), checks });
  }
  const passed = results.filter((r) => r.pass).length;
  return { mode: 'agent', ok: results.length > 0 && passed === results.length, passed, total: results.length, results, cases: offline.cases, filtered: offline.filtered };
}

export async function runAgent({ casesDir = DEFAULT_CASES_DIR, only = null, agentCmd, timeoutMs = 300000, keep = false } = {}) {
  const offline = await runOffline({ casesDir, only });
  const validateSyntax = await getValidateSyntax();
  const results = [];
  for (const c of offline.cases) {
    if (c.errors.length > 0) {
      results.push({ id: c.id, pass: false, error: `caso inválido: ${c.errors[0]}`, checks: [] });
      continue;
    }
    const sandboxDir = fs.mkdtempSync(path.join(os.tmpdir(), `ajeito-eval-${c.id}-`));
    const workdir = path.join(sandboxDir, 'project');
    fs.mkdirSync(workdir, { recursive: true });
    try {
      const payloadPath = prepareWorkdir(c, workdir);
      const vars = { payload: payloadPath, workdir, skill: SKILL_PATH, case: c.id, casedir: c.caseDir, repo: REPO_ROOT };
      const cmd = fillCommand(agentCmd, vars);
      const started = Date.now();
      const proc = spawnSync(cmd, {
        shell: true,
        cwd: workdir,
        encoding: 'utf8',
        timeout: timeoutMs,
        maxBuffer: 64 * 1024 * 1024,
        env: { ...process.env, AJEITO_EVAL_PAYLOAD: payloadPath, AJEITO_EVAL_WORKDIR: workdir, AJEITO_EVAL_CASE: c.id },
      });
      const output = `${proc.stdout || ''}\n${proc.stderr || ''}`;
      const checks = gradeWorkdir(c, workdir, output, validateSyntax);
      const timedOut = proc.error && proc.error.code === 'ETIMEDOUT';
      results.push({
        id: c.id,
        rules: c.meta.rules,
        pass: !proc.error && proc.status === 0 && checks.every((r) => r.pass),
        exitCode: proc.status,
        durationMs: Date.now() - started,
        error: timedOut
          ? `timeout após ${timeoutMs} ms`
          : proc.error
            ? proc.error.message
            : proc.status !== 0
              ? `comando saiu com código ${proc.status}: ${tail(proc.stderr || proc.stdout)}`
              : undefined,
        checks,
        workdir: keep ? workdir : undefined,
      });
    } finally {
      if (!keep) removeSandbox(sandboxDir);
    }
  }
  const passed = results.filter((r) => r.pass).length;
  return { mode: 'agent', ok: results.length > 0 && passed === results.length, passed, total: results.length, results, cases: offline.cases, filtered: offline.filtered };
}

/**
 * Apaga o sandbox de um caso. No Windows, processos filhos do agente podem segurar arquivos por alguns
 * instantes (EPERM/EBUSY): tenta de novo e, se ainda falhar, avisa e segue para o próximo caso.
 */
function removeSandbox(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  } catch (err) {
    console.error(`! não foi possível apagar ${dir} (${err.code || err.message}); apague manualmente.`);
  }
}

// ---------------------------------------------------------------------------
// Relatórios
// ---------------------------------------------------------------------------
function ruleMatrix(cases, statusById, showUncovered = true) {
  const usedRules = Object.keys(RULES).filter((r) => cases.some((c) => c.meta && (c.meta.rules || []).includes(r)));
  const ids = cases.map((c) => c.id);
  const short = ids.map((id) => id.split('-')[0]);
  const ruleW = Math.max(...usedRules.map((r) => r.length), 'regra'.length);
  const lines = [];
  lines.push(`${'regra'.padEnd(ruleW)} | ${short.map((s) => s.padStart(2)).join(' ')} | casos`);
  lines.push(`${'-'.repeat(ruleW)}-+-${short.map(() => '--').join('-')}-+------`);
  for (const r of usedRules) {
    let n = 0;
    const cells = cases.map((c) => {
      if (!(c.meta && (c.meta.rules || []).includes(r))) return ' .';
      n++;
      const st = statusById[c.id];
      return st === undefined ? ' x' : st ? ' ✓' : ' ✗';
    });
    lines.push(`${r.padEnd(ruleW)} | ${cells.join(' ')} | ${n}`);
  }
  const uncovered = Object.keys(RULES).filter((r) => !usedRules.includes(r));
  if (showUncovered && uncovered.length) lines.push(`(regras sem caso: ${uncovered.join(', ')})`);
  return lines.join('\n');
}

export function formatOfflineReport(res) {
  const out = [];
  out.push(`Ajeito evals — Fluxo B (offline): ${res.cases.length} caso(s)`);
  out.push('');
  for (const c of res.cases) {
    out.push(`${c.errors.length === 0 ? '✓' : '✗'} ${c.id}${c.meta && c.meta.title ? ` — ${c.meta.title}` : ''}`);
    for (const e of c.errors) out.push(`    - ${e}`);
  }
  out.push('');
  out.push('Matriz regra x caso (x = regra exercitada pelo caso):');
  out.push(ruleMatrix(res.cases, {}, !res.filtered));
  out.push('');
  out.push('Legenda das colunas:');
  for (const c of res.cases) out.push(`  ${c.id.split('-')[0]} = ${c.id}`);
  out.push('');
  const bad = res.cases.filter((c) => c.errors.length > 0).length;
  out.push(res.ok ? `OK: ${res.cases.length} caso(s) válidos.` : `FALHA: ${bad} caso(s) inválido(s).`);
  return out.join('\n');
}

export function formatAgentReport(res) {
  const out = [];
  out.push(`Ajeito evals — Fluxo B (agente): ${res.total} caso(s)`);
  out.push('');
  for (const r of res.results) {
    out.push(`${r.pass ? 'PASS' : 'FAIL'} ${r.id}${r.durationMs !== undefined ? ` (${(r.durationMs / 1000).toFixed(1)}s, exit ${r.exitCode})` : ''}`);
    if (r.error) out.push(`    ! ${r.error}`);
    for (const ch of r.checks || []) {
      if (ch.pass || ch.skipped) continue;
      const what = ch.kind === 'unchanged' || ch.kind === 'syntax' ? `${ch.kind} ${ch.crit}` : `${ch.kind} ${describeCriterion(ch.crit)}`;
      const why = ch.crit && ch.crit.why ? ` — ${ch.crit.why}` : '';
      out.push(`    - ${what} [${ch.target}]${ch.error ? ` (${ch.error})` : ''}${why}`);
    }
    if (r.workdir) out.push(`    workdir: ${r.workdir}`);
  }
  out.push('');
  const status = Object.fromEntries(res.results.map((r) => [r.id, r.pass]));
  out.push('Matriz regra x caso (✓ passou, ✗ falhou, . não se aplica):');
  out.push(ruleMatrix(res.cases, status, !res.filtered));
  out.push('');
  out.push(`Resumo: ${res.passed}/${res.total} caso(s) passaram.`);
  return out.join('\n');
}

function toJson(res) {
  const strip = (c) => ({ id: c.id, title: c.meta && c.meta.title, rules: c.meta && c.meta.rules, valid: c.errors.length === 0, errors: c.errors });
  if (res.mode === 'offline') return { mode: 'offline', ok: res.ok, total: res.cases.length, cases: res.cases.map(strip) };
  return {
    mode: 'agent',
    ok: res.ok,
    passed: res.passed,
    total: res.total,
    results: res.results.map((r) => ({
      ...r,
      checks: r.checks.map((ch) => ({ ...ch, crit: typeof ch.crit === 'string' ? ch.crit : describeCriterion(ch.crit) })),
    })),
  };
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------
export function parseArgs(argv) {
  const opts = { json: false, only: null, agentCmd: null, timeoutMs: 300000, keep: false, casesDir: DEFAULT_CASES_DIR, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') opts.json = true;
    else if (a === '--keep') opts.keep = true;
    else if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--agent-cmd') opts.agentCmd = argv[++i];
    else if (a === '--timeout') opts.timeoutMs = Number(argv[++i]);
    else if (a === '--prepare') opts.prepare = path.resolve(argv[++i]);
    else if (a === '--grade') opts.grade = path.resolve(argv[++i]);
    else if (a === '--cases-dir') opts.casesDir = path.resolve(argv[++i]);
    else if (a === '--case') opts.only = [...(opts.only || []), ...String(argv[++i]).split(',').filter(Boolean)];
    else throw new Error(`opção desconhecida: ${a}`);
  }
  return opts;
}

const HELP = `Uso:
  node evals/run-evals.mjs [--json] [--case <id>]
  node evals/run-evals.mjs --agent-cmd "<comando>" [--timeout <ms>] [--keep] [--json] [--case <id>]
  node evals/run-evals.mjs --prepare <dir> [--case <id>]   # modo assistido: monta <dir>/<caso>/ (agente externo edita)
  node evals/run-evals.mjs --grade <dir> [--json]          # corrige; resumo do Passo 4 em <dir>/<caso>/agent-output.txt

Placeholders do comando: {payload} {workdir} {skill} {case} {casedir} {repo}
(o comando roda com cwd = workdir temporário; use {repo} para caminhos do repositório)
(também exportados como AJEITO_EVAL_PAYLOAD / AJEITO_EVAL_WORKDIR / AJEITO_EVAL_CASE).`;

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (e) {
    console.error(e.message);
    console.error(HELP);
    process.exit(2);
  }
  if (opts.help) {
    console.log(HELP);
    return;
  }
  if (opts.prepare) {
    const prepared = await prepareAssisted({ casesDir: opts.casesDir, only: opts.only, outDir: opts.prepare });
    console.log(JSON.stringify(prepared, null, 2));
    return;
  }
  const res = opts.grade
    ? await gradeAssisted({ casesDir: opts.casesDir, only: opts.only, outDir: opts.grade })
    : opts.agentCmd
    ? await runAgent({ casesDir: opts.casesDir, only: opts.only, agentCmd: opts.agentCmd, timeoutMs: opts.timeoutMs, keep: opts.keep })
    : await runOffline({ casesDir: opts.casesDir, only: opts.only });
  if (opts.json) console.log(JSON.stringify(toJson(res), null, 2));
  else console.log(res.mode === 'offline' ? formatOfflineReport(res) : formatAgentReport(res));
  process.exitCode = res.ok ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e.stack || e.message);
    process.exit(2);
  });
}
