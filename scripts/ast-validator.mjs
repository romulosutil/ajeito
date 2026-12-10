#!/usr/bin/env node
/**
 * Ajeito — Motor de Validação de Sintaxe AST e Gravação Segura em Disco
 * Zero-Dependências | Suporte a JSX, TSX, TypeScript, JavaScript, CSS, HTML e Vue SFC.
 *
 * Garante que alterações de código geradas pela IA no Fast-Path e Handoff
 * NUNCA sejam gravadas no disco se contiverem erros de sintaxe, tags JSX desbalanceadas,
 * delimitadores órfãos ou declarações CSS corrompidas.
 *
 * Este arquivo é apenas a entrada pública (re-exporta a API). A implementação vive em
 * `scripts/ast-validator/`, dividida por responsabilidade:
 *
 *   constants.mjs  tags HTML e extensões suportadas
 *   report.mjs     formatCodeFrame / formatErrorReport
 *   jsx-scan.mjs   helpers puros de varredura do validador JSX
 *   jsx.mjs        validateJsxAst (JSX, TSX, TS, Svelte, Astro)
 *   css.mjs        validateCssAst
 *   html.mjs       validateHtmlAst
 *   vue.mjs        validateVueAst
 *   js-check.mjs   validateJsWithNodeCheck (V8 `node --check`)
 *   json.mjs       validação de JSON estrito
 *   router.mjs     validateSyntax (roteador por extensão)
 *   files.mjs      validateFile / safeWriteFile
 */

export { HTML_VOID_TAGS, HTML_TAG_NAMES, SUPPORTED_EXTENSIONS } from './ast-validator/constants.mjs';
export { formatCodeFrame, formatErrorReport } from './ast-validator/report.mjs';
export { validateJsxAst } from './ast-validator/jsx.mjs';
export { validateCssAst } from './ast-validator/css.mjs';
export { validateHtmlAst } from './ast-validator/html.mjs';
export { validateVueAst } from './ast-validator/vue.mjs';
export { validateJsWithNodeCheck, validateJsWithNodeCheckAsync } from './ast-validator/js-check.mjs';
export { validateSyntax, validateSyntaxAsync } from './ast-validator/router.mjs';
export { validateFile, validateFileAsync, validateFilesAsync, safeWriteFile } from './ast-validator/files.mjs';
