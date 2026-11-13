/**
 * Ajeito AST Validator — validador de Vue SFC (delegando template/style aos validadores específicos).
 */

import { formatCodeFrame } from './report.mjs';
import { validateHtmlAst } from './html.mjs';
import { validateCssAst } from './css.mjs';

/**
 * Validador para Vue SFC (.vue).
 * Valida integridade dos blocos de primeiro nível (<template>, <script>, <style>)
 * e delega o conteúdo de cada bloco aos validadores específicos.
 *
 * @param {string} code
 * @param {string} [filePath='App.vue']
 * @returns {object}
 */
export function validateVueAst(code, filePath = 'App.vue') {
  const errors = [];

  // 1. Verifica balanceamento do bloco raiz <template>
  const hasTemplateOpen = /<template[\s>]/i.test(code);
  const hasTemplateClose = /<\/template>/i.test(code);
  if (hasTemplateOpen !== hasTemplateClose) {
    errors.push({
      rule: 'ast/vue-template-unclosed',
      message: 'Bloco <template> do componente Vue está desbalanceado (aberto sem fechamento ou vice-versa).',
      line: 1,
      column: 1,
      snippet: formatCodeFrame(code, 1, 1),
    });
  } else if (hasTemplateOpen) {
    const templateMatch = code.match(/<template[^>]*>([\s\S]*?)<\/template>/i);
    if (templateMatch && templateMatch[1]) {
      const templateRes = validateHtmlAst(templateMatch[1], filePath);
      if (!templateRes.valid) {
        errors.push(...templateRes.errors);
      }
    }
  }

  // 2. Verifica balanceamento de <script>
  const hasScriptOpen = /<script[\s>]/i.test(code);
  const hasScriptClose = /<\/script>/i.test(code);
  if (hasScriptOpen !== hasScriptClose) {
    errors.push({
      rule: 'ast/vue-script-unclosed',
      message: 'Bloco <script> do componente Vue está desbalanceado.',
      line: 1,
      column: 1,
      snippet: formatCodeFrame(code, 1, 1),
    });
  }

  // 3. Verifica balanceamento de <style>
  const hasStyleOpen = /<style[\s>]/i.test(code);
  const hasStyleClose = /<\/style>/i.test(code);
  if (hasStyleOpen !== hasStyleClose) {
    errors.push({
      rule: 'ast/vue-style-unclosed',
      message: 'Bloco <style> do componente Vue está desbalanceado.',
      line: 1,
      column: 1,
      snippet: formatCodeFrame(code, 1, 1),
    });
  } else if (hasStyleOpen) {
    const styleMatches = code.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi);
    for (const sm of styleMatches) {
      if (sm[1]) {
        const cssRes = validateCssAst(sm[1], filePath);
        if (!cssRes.valid) {
          errors.push(...cssRes.errors);
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    language: 'vue',
    errors,
  };
}
