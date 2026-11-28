# ✅ Checklist de Handoff e Verificação Pré-Commit

> **Protocolo de Validação Rápida da Skill Ajeito**  
> **Nível de Aplicação:** Obrigatório antes de cada finalização de resposta e commit.  
> **Tempo de Execução Mental Esperado:** Menos de 5 segundos (mais os comandos da seção 1.1, que no caminho rápido são só `status` e `verify`).  
> **Objetivo:** Blindar o código contra regressões responsivas, classes conflitantes, quebra de acessibilidade e corrupção de nós JSX.

---

## 1.1 Itens Executáveis (não são só mentais)

Além dos 5 pontos abaixo, o ciclo roda poucos comandos reais (`CLI` = caminho resolvido no `SKILL.md`). Caminho rápido: `status` → ler a janela do arquivo → `Edit` → reler as linhas editadas → `verify`.

| # | Item | Comando / ação | Critério de pronto |
| :--- | :--- | :--- | :--- |
| E1 | Checkpoint | Automático no `wait` (stderr: `AJEITO_CHECKPOINT created … dirty=<N>`, `dirty-files [...]`, `skipped` ou `failed`); `checkpoint --force` à mão só se o payload veio colado no chat ou de `.ajeito-last-payload.json` | Com `dirty > 0` ou `failed`, aviso repassado em 1 linha |
| E2 | Plano no overlay | `node "$CLI" status "<componente · escopo (N) · mudança · arquivo:linha>"` como primeira ação | Usuário vê o plano enquanto a tela está bloqueada |
| E3 | Invariante de escopo | Conferir o alvo, a regra persistida e um vizinho fora do alcance conforme [`editing-guardrails.md` §2](editing-guardrails.md) | Valor efetivo confirmado na rota/lista, na ramificação do componente ou nos consumidores do token semântico. Em Design system, confira também a documentação |
| E4 | Sintaxe AST, ambiente e destravar a tela | `node "$CLI" verify --files <arquivos editados>` | exit 0, `/health` ok, tag presente, toast `applied` enviado e tela destravada. No lote parcial, rode `verify --no-toast` com os arquivos e finalize conforme E5 |
| E5 | Ciclo sem edição, erro ou resultado parcial | `status --done "Sem mudança: …"` ou `status --fail "<motivo ou resultado parcial>"` | Tela destravada e motivo explicado. Com pendência, lote recuperável |
| E6 | Campos opcionais tratados | Conferir `colorScheme` / `boundaryContext` do payload | `dark:` gravado na variante escura; iframes não editados por dentro (ver `stacks-boundaries-and-themes.md`) |
| E7 | Tag fora do commit | Lembrar `node "$CLI" clean` antes de commitar | Tag removida (o `clean` confirma); `.ajeito-checkpoint.json` permanece e não deve ser commitado |

**Sob demanda (só se o usuário pedir ou o `verify` falhar):** `node "$CLI" review` (`--diff`), `check-ast` avulso para diagnóstico, `git diff`, recarregar a página com Chrome/Playwright/DevTools MCP e comparar com o canvas. Fora disso, não rode: cada chamada extra atrasa o usuário, que está com a tela bloqueada.

`verify` retorna **exit 1** se algum arquivo de `--files` falhar na validação AST: corrija e rode de novo antes de relatar. `--json` devolve `{ok,status,server,tag,toast,ast,checklist[]}` para automação. Depois do fechamento, volte a `wait`.

---

## 1. O Checklist Mental dos 5 Pontos

Antes de declarar que as edições do Ajeito foram aplicadas no código-fonte, o agente deve executar mentalmente estes 5 testes sobre os diffs gerados:

```
[1. ZERO REGRESSÃO RESPONSIVA]
 ↳ Há algum `w-[...px]` > 340px seco? 
   Se SIM: Converta para `w-full max-w-[...px]` ou `md:w-[...px]`.

[2. DEDUPLICAÇÃO E EIXO NO TAILWIND]
 ↳ Há classes concorrentes no mesmo breakpoint (ex: `p-4` + `px-6` ou `bg-white` + `bg-slate-900`)?
   Se SIM: Decomponha shorthands e remova a classe antagonista obsoleta.

[3. HARMONIZAÇÃO DE ESTADOS INTERATIVOS]
 ↳ O fundo/borda mudou e deixou o `hover:` ou `focus:` órfão com a cor antiga?
   Se SIM: Harmonize a variante `hover:*` ou `focus:*` proporcionalmente.

[4. INTEGRIDADE DO JSX / AST & VALIDAÇÃO PRÉ-GRAVAÇÃO]
 ↳ A sintaxe AST está 100% íntegra (tags JSX balanceadas, delimitadores {}, (), [] fechados, sem quebra no CSS)?
 ↳ Algum ícone `<Icon />`, `key={...}`, `onClick` ou condicional foi apagado na edição de texto?
   Se NÃO estiver válido: Corrija a sintaxe na memória; NUNCA grave código corrompido no disco!

[5. FORMATO DE RESPOSTA CONCISO]
 ↳ O relatório para o desenvolvedor tem até ~8 linhas, com escopo (e nº de instâncias) e alertas WCAG?
   Se SIM: Pronto para entregar!
```

---

## 2. Detalhamento dos 5 Pontos de Verificação

### Ponto 1: Zero Regressão Responsiva
* **Critério de Falha:** Qualquer declaração de largura fixa em pixels (`w-[360px]`, `w-[500px]`, `w-[640px]`, etc.) aplicada sem restrição responsiva.
* **Por que falha:** Dispositivos móveis como o iPhone SE possuem viewport de `375px` ou `320px`. Um elemento fixo em `500px` cria scroll horizontal no documento e destrói a usabilidade.
* **Ação Corretiva:**
  - Substitua por `w-full max-w-[500px] mx-auto` para componentes centralizados (modais, cards de checkout).
  - Ou prefixe com o breakpoint da tela inspecionada: `w-full md:w-[500px]`.

### Ponto 2: Zero Conflito de Eixo e Especificidade no Tailwind
* **Critério de Falha:** Duas ou mais classes concorrendo pela mesma propriedade CSS no mesmo elemento sem desambiguação:
  - Espaçamento: `p-4` e `px-6` (ambos alteram padding horizontal).
  - Cores: `bg-white` e `bg-slate-900`.
  - Flex Direction: `flex-row` e `flex-col`.
  - Display: `hidden` e `flex`.
* **Ação Corretiva:**
  - Remova a classe antiga.
  - Decomponha shorthands (`p-4` + `px-6` $\rightarrow$ `py-4 px-6`).
  - Releia o atributo gravado. Confirme que a classe nova e as classes vizinhas continuam separadas por espaços, inclusive variantes de estado e breakpoint.

### Ponto 3: Harmonização de Estados Interativos (`hover:`, `focus:`, `dark:`)
* **Critério de Falha:** O estilo base foi alterado, mas o pseudo-estado continuou com a cor anterior ou gerou contraste ilegível:
  - Fundo mudou de `bg-slate-900` para `bg-blue-600`, mas a classe existente era `hover:bg-slate-800`.
  - Ao passar o mouse, o botão azul de repente vira preto/cinza-escuro.
* **Ação Corretiva:**
  - Atualize o hover proporcionalmente: troque `hover:bg-slate-800` por `hover:bg-blue-700` ou `hover:bg-blue-500`.
  - Garanta que aneis de foco (`focus:ring-blue-500`) acompanhem a paleta da nova cor de destaque.

### Ponto 4: Integridade do JSX / AST & Validação Pré-Gravação em Disco
* **Critério de Falha:**
  - Sintaxe de JSX/TSX inválida gerada pela IA (tags desbalanceadas como `<Card><Button></Card></Button>`, tag não fechada no final, delimitadores órfãos `{`, `(`, `[` em expressões ou callbacks, strings ou template literals não fechados).
  - Folha de estilos CSS corrompida (chaves `{}` ou parênteses `()` desbalanceados, declarações vazias como `margin: ;`).
  - Remoção acidental de nós filhos ou propriedades semânticas durante a edição (`<Icon />` apagado, `key={item.id}` perdido, callback `onClick` truncado).
* **Por que falha:** Gravar código com sintaxe quebrada corrompe o arquivo no disco, derruba o servidor de desenvolvimento (Vite, Next.js, Remix), quebra o Hot Module Replacement (HMR) e exige intervenção manual do usuário para reverter o arquivo.
* **Ação Corretiva:**
  - Faça a validação mental antes de gravar; o `verify --files` do fechamento roda o AST nos arquivos editados. Para regravar um arquivo inteiro com bloqueio se inválido:
    ```bash
    node scripts/ajeito-cli.mjs safe-write <arquivo> "<novo-conteúdo>"
    ```
  - Se a validação AST reportar qualquer erro, a gravação em disco é BLOQUEADA. Corrija imediatamente a sintaxe ou restaure a estrutura original do AST antes de persistir o arquivo.

### Ponto 5: Resposta Concisa e Padronizada (até ~8 linhas)
O desenvolvedor está em ritmo de fluxo com a janela do navegador aberta. Ele não quer ler uma dissertação acadêmica da IA; ele precisa de confirmação imediata do que foi gravado e avisos críticos.

---

## 3. Template Oficial de Resposta ao Desenvolvedor

A resposta final da skill ao aplicar um payload deve seguir estritamente o modelo abaixo:

```markdown
✨ **Ajeito aplicado com sucesso!**

- **`src/app/pricing/page.tsx:48`** (`📍 Esta tela (3)`): `Button` `bg-slate-900` $\rightarrow$ `bg-blue-600 hover:bg-blue-700` nos 3 cards do `.map()`
- **`src/components/ui/badge.tsx:16`** (`🧩 Componente`): `badgeVariants` `px-2 py-0.5` $\rightarrow$ `px-3 py-1`; override `px-2` removido do call-site
- 🛡️ `verify`: AST ok, tela destravada.
- ⚠️ Valor arbitrário `p-[13px]` mantido por solicitação de pixel exato.
```

---

## 4. Tabela de Decisão Pré-Commit: Falha Detectada $\rightarrow$ Ação Imediata

| Falha Detectada no Checklist | Ação Corretiva Imediata | Resultado no Código |
| :--- | :--- | :--- |
| **Largura `w-[480px]` em card de login** | Converter para largura fluida com teto máximo. | `w-full max-w-[480px]` |
| **String com `p-6 pt-10`** | Decompor para padding vertical/horizontal explícito. | `pt-10 px-6 pb-6` |
| **String com `bg-slate-100 bg-emerald-500`** | Apagar a classe de fundo anterior (`bg-slate-100`). | `bg-emerald-500` |
| **Botão escureceu para `bg-zinc-950` mas tinha `text-slate-900`** | Ajustar cor do texto para manter contraste WCAG AA. | `bg-zinc-950 text-white` |
| **Tag JSX fechada incorretamente (`</Card>` em vez de `</Button>`)** | Corrigir aninhamento de tags JSX antes de salvar no disco. | `<Button>...</Button></Card>` |
| **Delimitador `(` ou `{` não fechado em callback `onClick`** | Fechar parênteses e chaves da função antes da gravação. | `onClick={() => handleSave()}` |
| **Declaração CSS com valor vazio (`color: ;`)** | Preencher token válido ou remover propriedade incompleta. | `color: var(--pen);` |
| **Elemento perdeu `key={item.id}` durante reordenação** | Recolocar `key={item.id}` na tag raiz do elemento movido. | `<Card key={item.id} ...>` |
| **Tag `<script data-ajeito="true">` permaneceu no arquivo após clean** | Executar rotina de limpeza de strings residuais. | Arquivo raiz 100% limpo. |
| **`verify` saiu com exit 1 (AST)** | Corrigir o arquivo apontado e rodar `verify --files` de novo. | exit 0 |
| **Edição feita no tema escuro gravada na classe base** | Mover para a variante `dark:` (ou para a variável no bloco `.dark`). | `dark:bg-slate-900` |
| **`review` (sob demanda) mostra arquivo que não é do payload** | Conferir se já estava sujo (`misto`/`novo`) antes de relatar. | Relatório só com o que foi do Ajeito |
| **Design system: só o `DESIGN.md` foi editado ("o CSS já atendia")** | Rastrear o valor efetivo da fonte do tema ao nó, ajustar a definição ou o consumo conforme a decisão e resolver o override que a encobre. | Elemento editado com o valor do canvas e doc sincronizada |
| **Ciclo encerrado sem `verify` nem `status --done/--fail`** | Rodar o comando de fechamento correspondente. | Tela do usuário destravada |
