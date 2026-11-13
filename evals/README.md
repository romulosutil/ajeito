# Evals do Fluxo B

Avaliam o **Fluxo B do `SKILL.md`**: o agente recebe um `AjeitoPayload` e precisa produzir o código-fonte certo. Cada caso em `fluxo-b/<caso>/` tem:

| Arquivo | Conteúdo |
|---|---|
| `payload.json` | `AjeitoPayload` fiel a `src-canvas/types/schema.ts` (campos desconhecidos são erro) |
| `before.*` | Código antes da edição (um ou mais arquivos) |
| `expected.*` | Uma solução de referência (não é exigida igualdade byte a byte) |
| `meta.json` | Regra do SKILL.md exercitada (`skillRule`, `rules`), `files` e os critérios `mustContain` / `mustNotContain` |

## Rodar

```bash
node evals/run-evals.mjs            # offline: valida os casos e imprime a matriz regra x caso
node evals/run-evals.mjs --json     # mesma coisa em JSON
node evals/run-evals.mjs --case 07-exact-pixel-padding
```

O modo offline confere: estrutura do caso, payload contra o schema, sintaxe de `before.*`/`expected.*` com o validador AST do projeto (`scripts/ast-validator`), se `expected` satisfaz todos os critérios e se `before` falha em pelo menos um (senão o caso não testa nada).

### Com um modelo

```bash
node evals/run-evals.mjs --timeout 600000 --agent-cmd "claude -p \"Leia {skill} e execute o Fluxo B para o payload em {payload}. O projeto está no diretório atual. Ao final, imprima o resumo do Passo 4.\" --add-dir {repo} --permission-mode acceptEdits"
```

Para cada caso, o runner copia `before.*` para um diretório temporário (`os.tmpdir()`, nunca o repo) no caminho que o payload aponta (`workPath`), grava `ajeito-payload.json` e roda o comando **com esse diretório como cwd**. Depois compara os arquivos e a saída do comando com os critérios.

Placeholders: `{payload}`, `{workdir}`, `{skill}` (SKILL.md da raiz), `{case}`, `{casedir}`, `{repo}`. Também vão como variáveis de ambiente: `AJEITO_EVAL_PAYLOAD`, `AJEITO_EVAL_WORKDIR`, `AJEITO_EVAL_CASE`. Opções: `--keep` (não apaga o workdir, para inspeção) e `--timeout <ms>` (padrão 300000).

### Modo assistido (agente fora do runner)

Quando o agente não é um comando de shell (subagentes do Claude Code, outro app, `claude -p` sem autenticação no ambiente aninhado), monte os workdirs, deixe o agente editá-los e depois corrija:

```bash
node evals/run-evals.mjs --prepare <dir> [--case <id>]   # cria <dir>/<caso>/ com before.* e ajeito-payload.json
# o agente lê {repo}/SKILL.md, aplica o Fluxo B em <dir>/<caso>/ e grava o resumo do Passo 4 em <dir>/<caso>/agent-output.txt
node evals/run-evals.mjs --grade <dir> [--case <id>] [--json]
```

Dê ao agente só `SKILL.md`/`reference/` e o workdir: ele não deve ler `evals/` (gabarito).

**Baseline (1.19.1, `SKILL.md` de ~250 linhas, subagentes do Claude Code, sem CLI/servidor):** Haiku 18/19 na primeira rodada; o único erro (caso 11, `cva`) revelou uma contradição entre `SKILL.md` e `reference/component-architecture-and-hierarchy.md`, corrigida (regra: trocar a classe onde ela já vive); Haiku 19/19 após a correção (caso 11 reexecutado) e Sonnet 7/7 numa amostra dos casos mais delicados (05, 09, 10, 11, 14, 16, 17). Um agente por caso, uma execução cada: é uma medida pontual, não uma taxa estável.

Para aferir o próprio runner, use o oráculo (copia `expected.*`), que deve passar 100%:

```bash
node evals/run-evals.mjs --agent-cmd "node {repo}/evals/oracle-agent.mjs {casedir} {workdir}"
```

## Critérios

A comparação é normalizada: espaços e quebras de linha colapsados, CRLF→LF, aspas simples→duplas.

- `"texto"` ou `{ "text": "..." }`: substring.
- `{ "token": "py-6" }`: classe isolada. `bg-blue-700` não casa em `hover:bg-blue-700`, `!bg-blue-700` nem `min-h-…`.
- `{ "regex": "...", "flags": "i" }`: regex sobre o código normalizado.
- `{ "anyOf": [ ... ] }`: aceita soluções alternativas válidas (ex.: `index === 1` ou condição pela key).
- Campos opcionais: `file` (o `workPath` do arquivo; padrão é o primeiro de `files`), `scope: "output"` (vale para a saída do agente, como o aviso WCAG; exige `oracleOutput` no meta), `why` (aparece quando falha).
- Em `files`, `unchanged: true` exige que o arquivo continue igual (ex.: o primitivo `button.tsx` num caso `instance-only`).

## Adicionar um caso

1. Crie `fluxo-b/NN-nome/` com `payload.json`, `before.<ext>`, `expected.<ext>` e `meta.json` (copie um caso parecido como base).
2. `componentStack[].fileName`/`lineNumber` devem apontar para o `workPath` e a linha certa. Use `fileName: null` só quando o caso testa o Deep-Path.
3. Use em `rules` uma chave de `RULES` (`run-evals.mjs`). Se a regra for nova, registre-a lá.
4. Prefira `token`/`regex` a substrings longas e cubra o erro típico em `mustNotContain` (shorthand duplicado, hover órfão, hex no lugar de token…).
5. Rode `node evals/run-evals.mjs` e `node --test tests/evals-fixtures.test.mjs`.

## Ler a matriz

As linhas são as regras e as colunas são os casos (pelo prefixo numérico; a legenda vem embaixo). No modo offline, `x` marca que o caso exercita a regra. No modo agente, `✓` quer dizer que o caso passou e `✗` que falhou. Uma regra com `✗` em vários casos aponta para um trecho do SKILL.md que o modelo não está seguindo. Uma falha isolada costuma ser um problema do próprio caso ou um critério estrito demais: confira as linhas `- mustContain …` impressas acima da matriz.
