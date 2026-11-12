# AGENTS.md — Ajeito

Agent Skill (Node ≥ 18, zero dependências de runtime) que injeta um canvas visual estilo Figma em apps `localhost`. Idioma do projeto: **português (pt-BR)**.

## Antes de explorar o repo
Leia **[claudeignore.md](claudeignore.md)**: lista o que NÃO ler (bundle gerado, `prototype/`, cópia em `.claude/skills/ajeito/`, PDFs, docs de planejamento grandes). Não varra o repo; use `Grep` e depois `Read` com `offset`/`limit`.

## Mapa
- `SKILL.md` + `reference/*.md`: comportamento da skill e guardrails (fonte da verdade; `.claude/skills/ajeito/` é cópia).
- `src-canvas/**/*.ts`: código do canvas (roda no navegador). **Edite aqui, nunca em `scripts/ajeito-canvas.js`** (bundle gerado).
- `scripts/*.mjs`: CLI, servidor, bundler e validador AST.
- `tests/*.test.mjs`: testes (`node:test`).

## Comandos
```bash
node scripts/ajeito-cli.mjs build   # recompila src-canvas -> scripts/ajeito-canvas.js
npm run build                       # valida integridade dos arquivos/bundle
npm test                            # roda a suíte
```
Após mudar `src-canvas/`, rode `build` e depois `npm test`.

## Convenções
- Sem novas dependências de runtime.
- Mudanças em `SKILL.md`/`reference/` na raiz devem ser refletidas em `.claude/skills/ajeito/`.
- Atualize o topo do `CHANGELOG.md` e a versão em `package.json` ao lançar mudanças.
- Nunca commitar `.env*`, logs, PDFs ou `prototype/`.
