# AGENTS.md — Ajeito

Agent Skill (Node ≥ 18, zero dependências de runtime; para desenvolver/rodar `npm test` use Node ≥ 22, e a leitura de `tailwind.config.ts` exige ≥ 22.6) que injeta um canvas visual estilo Figma em apps `localhost`. Idioma do projeto: **português (pt-BR)**.

## Antes de explorar o repo
Leia **[claudeignore.md](claudeignore.md)**: lista o que NÃO ler (bundle gerado, `prototype/`, cópia em `.claude/skills/ajeito/`, PDFs, docs de planejamento grandes). Não varra o repo; use `Grep` e depois `Read` com `offset`/`limit`.

## Mapa
- `SKILL.md` + `reference/*.md`: comportamento da skill e guardrails (fonte da verdade; `.claude/skills/ajeito/` é cópia).
- `src-canvas/**/*.ts`: código do canvas (roda no navegador). **Edite aqui, nunca em `scripts/ajeito-canvas.js`** (bundle gerado).
- `scripts/*.mjs`: CLI, servidor, bundler e validador AST. CLI, bundler e validador são entradas finas; a lógica fica em `scripts/cli/`, `scripts/bundler/` e `scripts/ast-validator/`.
- `tests/*.test.mjs`: testes (`node:test`).

## Comandos
```bash
node scripts/ajeito-cli.mjs build   # recompila src-canvas -> scripts/ajeito-canvas.js
npm run build                       # valida integridade dos arquivos/bundle
npm run typecheck                   # tsc --noEmit em src-canvas/ (tipos)
npm test                            # roda a suíte (DOM falso; inclui tests/typecheck.test.mjs)
npm run test:e2e                    # Playwright em Chrome real (portas 4798/4799)
npm run evals                       # evals offline do Fluxo B (evals/fluxo-b/, 19 casos)
npm run sync                        # propaga versão + copia SKILL.md/reference/ para .claude/skills/ajeito/
npm run sync:check                  # só verifica
```
Após mudar `src-canvas/`, rode `build`, `typecheck`, `npm test` e, se tocou em interação (drag, seleção, HUD, edição), `npm run test:e2e`.

Ao mudar regras do Fluxo B em `SKILL.md`/`reference/`, rode `npm run evals` (com agente real: `node evals/run-evals.mjs --agent-cmd "<cmd>"`, veja `evals/README.md`). Os evals têm uma cópia das chaves do schema em `evals/run-evals.mjs` (`KNOWN_KEYS`): atualize-a junto com `src-canvas/types/schema.ts`.

## Convenções
- Sem novas dependências de runtime.
- Mudanças em `SKILL.md`/`reference/` na raiz: rode `npm run sync` (copia para `.claude/skills/ajeito/`); `tests/version-sync.test.mjs` falha se divergir.
- Atualize o topo do `CHANGELOG.md` e a versão em `package.json` ao lançar mudanças, depois `npm run sync` (grava a versão no `SKILL.md` e no badge do README).
- Nenhum arquivo de `src-canvas/` deve passar de ~900 linhas: divida por responsabilidade (padrão em `core/session-store/`, `ui/floating-hud/`, `ui/shadow-host/`). Módulo só de tipos é ignorado pelo bundler na ordenação: coloque tipos num módulo com código.
- Specs Playwright ficam em `e2e/` (fora de `tests/`, para o `npm test` não pegá-los).
- Nunca commitar `.env*`, logs, PDFs ou `prototype/`.
