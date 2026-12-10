/**
 * Ajeito — Fiber Inspector & Classificador de Design Atômico (Main World) — ponto de entrada.
 * Como o script do Ajeito roda diretamente no Main World da página (100% Skill),
 * temos acesso nativo a `__reactFiber$`, `__vueParentComponent`, Svelte meta
 * e atributos de compiladores sem precisar de ponte de extensão.
 *
 * A implementação vive em `./fiber-inspector/*` (uma responsabilidade por módulo). Este arquivo só
 * reexporta a API pública, para que os imports existentes continuem válidos.
 */

export { normalizeSourceFilePath } from './fiber-inspector/source-paths';
export { isPrimitivePathOrName, classifyAtomicRole } from './fiber-inspector/atomic-design';
export { findReactFiberOnElement, isDOMElement, findDOMNodeForFiber } from './fiber-inspector/fiber-nodes';
export { KNOWN_EVENT_HANDLERS, sanitizeComponentProps, extractComponentProps } from './fiber-inspector/props';
export { collectServerOwners, detectRSC } from './fiber-inspector/rsc';
export { extractComponentStack } from './fiber-inspector/component-stack';
export {
  getReactComponentHierarchy,
  findParentReactComponent,
  findChildReactComponent,
  buildDeterministicSelector,
} from './fiber-inspector/hierarchy';
export { detectComponentBehaviors, hasQuickComponentBehaviors } from './fiber-inspector/behaviors';
export { detectPreservedChildren, detectInterpolations, extractRichTextTags } from './fiber-inspector/text-structure';
export { inferOptimalOpenSections } from './fiber-inspector/hud-sections';
