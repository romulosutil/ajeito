# claudeignore — O que agentes de IA NÃO devem ler neste repositório

> Leia este arquivo **antes** de explorar o repo (Claude Code, Antigravity/Gemini CLI, Cursor, Windsurf, Codex etc.).
> Objetivo: economizar contexto e tempo. Se uma tarefa realmente exigir um item da lista, leia **apenas o trecho necessário** (`Grep` + `Read` com `offset`/`limit`), nunca o arquivo inteiro.

---

## 1. Mapa rápido (o que importa de verdade)

| Quero… | Vá em… |
|---|---|
| Entender o comportamento/fluxos da skill | `SKILL.md` (fonte da verdade) |
| Regras de edição de código, cascata CSS, hierarquia | `reference/*.md` |
| Lógica do canvas (browser) | `src-canvas/**/*.ts` |
| Servidor, CLI, bundler, validador AST | `scripts/*.mjs` |
| Testes | `tests/*.test.mjs` (leia só o teste do módulo em questão) |
| Versão / histórico | `package.json` e topo do `CHANGELOG.md` |

Pipeline: `src-canvas/*.ts` → bundle `scripts/ajeito-canvas.js` → injetado no app do usuário por `scripts/ajeito-cli.mjs` / `ajeito-server.mjs`.

---

## 2. NÃO LER (ignorar por padrão)

### 2.1 Artefatos gerados / bundles
| Caminho | Por quê |
|---|---|
| `scripts/ajeito-canvas.js` | Bundle minificado/gerado (~500 KB). **Edite `src-canvas/**/*.ts`**, nunca o bundle. Só abra para conferir o resultado final do build, via `Grep`. |
| `dist/`, `build/`, `coverage/`, `*.map`, `*.tsbuildinfo` | Saída de build. |

### 2.2 Dependências e binários
| Caminho | Por quê |
|---|---|
| `node_modules/` | Dependências (o projeto tem zero deps de runtime). |
| `package-lock.json`, `pnpm-lock.yaml`, `yarn.lock` | Lockfiles: ruído. |
| `*.woff`, `*.woff2`, `*.ttf`, `*.png`, `*.jpg`, `*.svg` (assets), `*.pdf` | Binários/imagens, sem valor textual. |
| `pedido-46-CRM.pdf` | PDF avulso, **não pertence ao projeto** (não rastrear nem ler). |

### 2.3 Protótipo visual (já no `.gitignore`)
| Caminho | Por quê |
|---|---|
| `prototype/` (incl. `_v1/`, `css/`, `js/`, `fonts/`, `design-system.html`) | Mock de UI estático de um app fictício (CRM/caixa/cadastro). ~400 KB de HTML/CSS/JS sem relação com a lógica da skill. Só é usado por `tests/prototype-qa.test.mjs`; abra apenas se estiver depurando esse teste. |

### 2.4 Cópias duplicadas da skill
| Caminho | Por quê |
|---|---|
| `.claude/skills/ajeito/**` | Espelho de `SKILL.md` + `reference/*.md` da raiz (instalação local para o Claude Code). **Leia a versão da raiz.** Ao alterar docs, edite a raiz e depois sincronize a cópia; não analise as duas. |

### 2.5 Documentos de planejamento/histórico (grandes, baixo valor para tarefas de código)
| Caminho | Quando ler |
|---|---|
| `docs/especifica_o_sdd_e_demandas_ajeito_100_agent_skill.md` (~23 KB) | Só para consultar requisito/demanda específica de produto (SDD). Use `Grep` pelo ID/termo. |
| `docs/master_prompt_para_gerar_documenta_o_t_cnica_e_guardrails.md` (~9 KB) | Prompt de geração de docs; leia só se for regenerar `reference/`. |
| `docs/prompt_detalhado_design_system_ajeito_ui_pro_figma_ui3_linear_dark.md` (~10 KB) | Só para decisões de design system/visual do HUD (tokens, tema dark). |
| `docs/plano-robustez.md` (~15 KB) | Plano de robustez em 6 etapas, com um prompt autossuficiente por etapa. Leia só a seção da etapa em execução. |
| `CHANGELOG.md` (~30 KB) | Leia **apenas o topo** (última versão) com `Read limit=60`. Nunca o arquivo inteiro. |
| `README.md` (~25 KB) | Documentação para humanos (instalação, FAQ). Para comportamento, `SKILL.md` é mais fiel. |

### 2.6 Estado local e lixo de ambiente
`.git/`, `.ajeito-*`, `*.log`, `.DS_Store`, `Thumbs.db`, `.idea/`, `.vscode/`, `.env*` (nunca ler nem commitar segredos).

---

## 3. Regras de ouro para agentes

1. **Não varra o repo** (`Glob **/*` / `grep -r .`). Parta do mapa da seção 1.
2. **Busque antes de ler:** `Grep` pelo símbolo → `Read` com `offset`/`limit`.
3. **Fonte, não bundle:** código do canvas = `src-canvas/`. Após editar, rode `node scripts/ajeito-cli.mjs build` (recompila o bundle), `npm run build` (valida integridade) e `npm test`.
4. **Uma fonte por doc:** `SKILL.md` e `reference/` na raiz são canônicos; `.claude/skills/ajeito/` é cópia.
5. **Testes grandes** (`tests/*.test.mjs`, até ~22 KB cada): abra só o que corresponde ao módulo alterado.
6. **Arquivos de ruído nunca entram em commit/contexto:** PDFs, fontes, `prototype/`, logs.

---

## 4. Como aplicar tecnicamente (este `.md` é guia; as ferramentas não o leem sozinhas)

Claude Code **não** lê `.claudeignore`; o bloqueio real é via `permissions.deny` em `.claude/settings.json`. Sugestão para copiar:

```json
{
  "permissions": {
    "deny": [
      "Read(./node_modules/**)",
      "Read(./dist/**)",
      "Read(./prototype/**)",
      "Read(./scripts/ajeito-canvas.js)",
      "Read(./.claude/skills/ajeito/**)",
      "Read(./**/*.pdf)",
      "Read(./**/*.woff2)",
      "Read(./**/package-lock.json)",
      "Read(./.env*)"
    ]
  }
}
```

> ⚠️ Se aplicar o deny em `scripts/ajeito-canvas.js` e `.claude/skills/ajeito/**`, o agente também não conseguirá ler o bundle para depurar o build — remova essas duas linhas quando precisar.

Equivalentes para outras ferramentas (mesma lista de padrões, sintaxe de `.gitignore`):

```gitignore
# .cursorignore / .aiderignore / .geminiignore / .codeiumignore
node_modules/
dist/
prototype/
scripts/ajeito-canvas.js
.claude/skills/ajeito/
*.pdf
*.woff2
package-lock.json
.env*
```

Neste repo, o `.claude/settings.json` já aplica a versão **segura** do deny (sem o bundle e sem `.claude/skills/ajeito/**`, para não impedir depuração). `AGENTS.md` e `CLAUDE.md` apontam para este guia para os agentes sem suporte a ignore-file.

---

## 5. Manutenção

Atualize este arquivo quando: surgir novo artefato gerado, uma pasta de mock/protótipo, um doc grande de planejamento, ou quando a estrutura de `src-canvas/` / `scripts/` mudar.
