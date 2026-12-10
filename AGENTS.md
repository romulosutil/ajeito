# AGENTS.md — Ajeito

Agent Skill (Node ≥ 18, zero dependências de runtime; para desenvolver/rodar `npm test` use Node ≥ 22, e a leitura de `tailwind.config.ts` exige ≥ 22.6) que injeta um canvas visual estilo Figma em apps `localhost`. Idioma do projeto: **português (pt-BR)**.

## Repositório público

- Rômulo Sutil (`romulosutil`) é o único mantenedor e contribuidor do repositório oficial. A política está em [CONTRIBUTING.md](CONTRIBUTING.md).
- Use dados sintéticos em testes, demos e artefatos da CI. Antes de publicar, revise o diff e o conteúdo do pacote com `npm run test:package`.
- Execute a CI em branches do repositório oficial. Mantenha Actions externas fixadas por SHA completo, com token de leitura e sem persistir credenciais no checkout.

## Compatibilidade de Node.js
| Uso | Node mínimo | Observações |
|---|---|---|
| Runtime (CLI + servidor) | `>= 18` | Coberto pelo smoke test `tests/smoke-runtime.test.mjs` (Node 18 e 20 no CI). Configs `.js`/`.cjs`/`.mjs` funcionam em `>= 18`. |
| Leitura de `tailwind.config.ts` | `>= 22.6` | Usa type-stripping (`--experimental-strip-types` em `22.6`–`23.5`, nativo em `>= 23.6`). Em Node `< 22.6`, `GET /tailwind-theme` retorna `status: 'unsupported-node'` e `minNodeVersion: '22.6.0'`. |
| Desenvolvimento (`npm test`) | `>= 22` | Exigido pela suíte completa, `npm run coverage` e `npm run typecheck`. |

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
npm run coverage                    # roda a suíte com cobertura nativa (node:test) e limiares mínimos
npm run test:e2e                    # Playwright em Chrome real (portas 4798/4799)
npm run evals                       # evals offline do Fluxo B (evals/fluxo-b/)
npm run sync                        # propaga versão + copia SKILL.md/reference/ para .claude/skills/ajeito/
npm run sync:check                  # só verifica
```
Após mudar `src-canvas/`, rode `build`, `typecheck`, `npm test` e, se tocou em interação (drag, seleção, HUD, edição), `npm run test:e2e`.

Ao mudar regras do Fluxo B em `SKILL.md`/`reference/`, rode `npm run evals` (com agente real: `node evals/run-evals.mjs --agent-cmd "<cmd>"`, veja `evals/README.md`). Os evals têm uma cópia das chaves do schema em `evals/run-evals.mjs` (`KNOWN_KEYS`): atualize-a junto com `src-canvas/types/schema.ts`; `tests/evals-known-keys.test.mjs` falha se as duas divergirem.

## Convenções
- Sem novas dependências de runtime.
- Mudanças em `SKILL.md`/`reference/` na raiz: rode `npm run sync` (copia para `.claude/skills/ajeito/`); `tests/version-sync.test.mjs` falha se divergir.
- Ao lançar mudanças, siga **Versionamento (mantenedores)** abaixo.
- Nenhum arquivo de `src-canvas/` deve passar de ~900 linhas: divida por responsabilidade (padrão em `core/session-store/`, `ui/floating-hud/`, `ui/shadow-host/`). Módulo só de tipos é ignorado pelo bundler na ordenação: coloque tipos num módulo com código.
- **Orçamentos de tamanho (`tests/size-budget.test.mjs`):** impõe o teto de 900 linhas por `.ts` em `src-canvas/` e o orçamento de `1083 KB` para `scripts/ajeito-canvas.js`, atualizado em 2026-12-07 com cerca de 12% de folga sobre os 967 KB medidos. Para aumentar o orçamento, confirme o ganho funcional e a ausência de código morto ou duplicado. Recompile com `node scripts/ajeito-cli.mjs build`, recalcule o teto com cerca de 12% de folga, atualize as constantes com a data e o motivo no teste e registre a mudança no `CHANGELOG.md`.
- Specs Playwright ficam em `e2e/` (fora de `tests/`, para o `npm test` não pegá-los).
- Nunca commitar `.env*`, logs, PDFs ou `prototype/`.

## Versionamento (mantenedores)
A cada melhoria, refatoração, correção ou recurso no Ajeito, defina a versão sozinho (SemVer 2.0.0):
- **MAJOR** (`1.1.0` → `2.0.0`): quebra de compatibilidade; mudança estrutural no contrato do payload JSON (`/apply`, `/wait`); mudança/remoção incompatível de comando da CLI.
- **MINOR** (`1.0.0` → `1.1.0`): recurso novo retrocompatível; comando ou flag nova na CLI (ex.: `install`, `update --force`); nova interação no canvas (alças, estados `hover:`/`focus:`, abas no HUD); suporte a framework, biblioteca (Radix, Lucide) ou agente novo.
- **PATCH** (`1.1.0` → `1.1.1`): correção de bug/regressão; refinamento visual ou de layout CSS; performance e mais testes; documentação.

Rotina de registro, a cada ciclo finalizado:
1. Atualize `"version"` no `package.json`.
2. Adicione entrada no topo do `CHANGELOG.md` com a data e seções `✨ Adicionado`, `🔄 Modificado`, `🐛 Corrigido`.
3. Rode `npm run sync`: grava a versão no cabeçalho do `SKILL.md` e no badge do `README.md` (não edite à mão).
4. Commits em Conventional Commits (`feat:`, `fix:`, `chore(release):`).

## Higiene de artefatos locais

- Grave logs, caches, builds, exportações intermediárias e arquivos de teste no local temporário documentado pelo projeto ou em uma pasta fora do repositório. Quando precisar usar uma pasta do repositório, confirme que ela está ignorada pelo Git.
- Ao concluir a tarefa, retire os temporários que ela gerou. Reaproveite dependências instaladas nos projetos ativos e limpe os ambientes que saírem de uso. Preserve fontes, dados locais necessários, entregas finais e os arquivos necessários para reproduzi-las.
- Mova artefatos únicos ou históricos para o armazenamento autorizado do projeto e confira a integridade e a abertura da cópia antes de liberar o espaço local. Para projetos versionados, confira `git status --short` e inclua no commit apenas os arquivos da tarefa.
