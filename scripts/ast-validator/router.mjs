/**
 * Ajeito AST Validator — roteador universal que escolhe o validador pela extensão do arquivo.
 */

import path from 'node:path';
import { validateJsxAst } from './jsx.mjs';
import { validateCssAst } from './css.mjs';
import { validateHtmlAst } from './html.mjs';
import { validateVueAst } from './vue.mjs';
import { validateJsWithNodeCheck, validateJsWithNodeCheckAsync } from './js-check.mjs';
import { validateJsonSyntax } from './json.mjs';

function resolveFilePath(optionsOrPath) {
  return typeof optionsOrPath === 'string'
    ? optionsOrPath
    : (optionsOrPath && optionsOrPath.filePath) || 'snippet.tsx';
}

function buildInvalidContentResult(code) {
  return {
    valid: false,
    language: 'unknown',
    errors: [
      {
        rule: 'input/invalid-content',
        message: `Conteúdo inválido para validação: esperado string, recebido ${code === null ? 'null' : typeof code}.`,
        line: 1,
        column: 1,
      },
    ],
  };
}

/**
 * Roteador Universal de Validação de Sintaxe.
 * Detecta automaticamente o tipo de arquivo pela extensão ou opção informada.
 *
 * @param {string} code - Código-fonte completo
 * @param {string|object} [optionsOrPath='snippet.tsx']
 * @returns {object}
 */
export function validateSyntax(code, optionsOrPath = 'snippet.tsx') {
  const filePath = resolveFilePath(optionsOrPath);
  const ext = path.extname(filePath).toLowerCase();

  if (typeof code !== 'string') {
    return buildInvalidContentResult(code);
  }

  switch (ext) {
    case '.tsx':
    case '.jsx':
      return validateJsxAst(code, filePath);

    case '.ts':
    case '.mts':
    case '.cts':
      return validateJsxAst(code, filePath);

    case '.json':
      return validateJsonSyntax(code, filePath);

    case '.js':
    case '.mjs':
    case '.cjs':
      return validateJsWithNodeCheck(code, filePath);

    case '.css':
      return validateCssAst(code, filePath);

    case '.html':
    case '.htm':
      return validateHtmlAst(code, filePath);

    case '.vue':
      return validateVueAst(code, filePath);

    case '.svelte':
    case '.astro':
      // Componentes Svelte e Astro possuem estrutura similar a JSX/HTML
      return validateJsxAst(code, filePath);

    default:
      // Extensão desconhecida (.md, .txt, .yaml, .env, sem extensão...): não é código que
      // possamos validar; aceita sem checagem de sintaxe em vez de tratar como JSX.
      return { valid: true, language: 'text', errors: [] };
  }
}

/**
 * Roteador Universal Assíncrono de Validação de Sintaxe.
 * Usa validação assíncrona não-bloqueante para JavaScript (.js, .mjs, .cjs).
 *
 * @param {string} code - Código-fonte completo
 * @param {string|object} [optionsOrPath='snippet.tsx']
 * @returns {Promise<object>}
 */
export async function validateSyntaxAsync(code, optionsOrPath = 'snippet.tsx') {
  const filePath = resolveFilePath(optionsOrPath);
  const ext = path.extname(filePath).toLowerCase();

  if (typeof code !== 'string') {
    return buildInvalidContentResult(code);
  }

  switch (ext) {
    case '.js':
    case '.mjs':
    case '.cjs':
      return validateJsWithNodeCheckAsync(code, filePath);

    default:
      return validateSyntax(code, optionsOrPath);
  }
}
