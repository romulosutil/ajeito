# 🧠 Master Prompt — Gerador de Guardrails Técnicos de CSS, Layout e Arquitetura para a Skill "Ajeito"

> **Instrução de uso:** Copie todo o bloco abaixo e cole no seu agente (Claude Code, Cursor, Windsurf). Ele irá analisar a pasta `.claude/skills/ajeito/` e gerar automaticamente os documentos técnicos de referência (`.md`) no mesmo nível de profundidade do `editing-guardrails.md`, além de conectá-los ao `SKILL.md`.

---

## 📋 Copie o Prompt Abaixo

```markdown
Você é um Staff Frontend Architect e Especialista em Engenharia de Design Systems, CSS Cascade, motores de layout (Flexbox/Grid) e AST/JSX.

Sua missão é criar uma suíte de documentos técnicos de referência (Guardrails de Engenharia) dentro da pasta `.claude/skills/ajeito/reference/` para blindar o agente de IA quando ele for aplicar no código-fonte as edições visuais vindas do Canvas do **Ajeito**.

O objetivo central é: **NUNCA permitir que uma edição visual feita no navegador (arrastar, redimensionar, mudar cor, espaçamento ou ordem) quebre o layout responsivo, viole a cascata do CSS, destrua o alinhamento do container pai ou corrompa a arquitetura de componentes do projeto.**

Crie os 3 documentos `.md` abaixo dentro de `.claude/skills/ajeito/reference/` com regras estritas, tabelas de decisão ("Cenário no Canvas -> Erro Comum de LLM -> Solução Arquitetural Correta") e exemplos de código realistas (Antes vs. Depois):

---

### 📄 Documento 1: `reference/css-cascade-and-layout-physics.md` (Física de Layout, Cascata CSS e Anti-Quebra no Redimensionamento/Arraste)

Este documento deve ensinar ao agente a "física" do CSS e do Tailwind para que mudar o tamanho ou a posição de um elemento nunca quebre os elementos vizinhos. Deve conter obrigatoriamente:

1. **Leis da Cascata, Especificidade e Ordem de Classes (`tailwind-merge` / `cn()`):**
   - Como resolver conflitos quando um componente recebe classes via prop `className` mas já possui classes internas na definição base.
   - Por que a ordem das classes no HTML **não** altera a precedência no CSS compilado do Tailwind (ex: adicionar `px-8` no final de uma string que já tem `p-6` causa comportamento imprevisível dependendo da ordem gerada na folha de estilos).
   - Regra de decomposição obrigatória de shorthands (`p-*` -> `py-* px-*`, `m-*` -> `my-* mx-*`, `rounded-*` -> `rounded-t-* rounded-b-*`, `inset-*`, `gap-*` -> `gap-x-* gap-y-*`).
   - Proibição absoluta de `!important` ou prefixo `!` do Tailwind para forçar especificidade.

2. **Engenharia Reversa de Redimensionamento (`resized`) — Como Mudar o Tamanho Sem Quebrar Tudo:**
   - **Diagnóstico Pai vs. Filho:** Quando o usuário puxa a alça de largura (`width`) de um elemento no Canvas, o agente deve checar `computedContext.parentDisplay`:
     - **Em Containers `grid`:** Um item dentro de `grid-cols-3` NÃO deve receber `w-[450px]` fixo (isso estoura a coluna ou cria overflow horizontal). Se o usuário dobrou a largura do card no grid, traduza para `col-span-2` no filho ou ajuste o template do grid no pai!
     - **Em Containers `flex` (`row`):** Diferencie quando usar `w-full` / `flex-1` / `grow` vs. `w-*` com `shrink-0` (para evitar que botões ou ícones sejam esmagados quando um elemento irmão cresce).
     - **Teto de Segurança Responsiva:** Se o usuário esticou um modal, card ou seção para `640px` em uma tela desktop, NUNCA escreva `w-[640px]` seco (que vai gerar scroll horizontal em telas mobile de `375px`). Escreva SEMPRE `w-full max-w-[640px]` ou `w-full md:w-[640px]`.
   - **Altura (`height`) e Proteção contra Corte de Conteúdo (Overflow):**
     - Regra estrita por Papel Atômico (`atomicRole`):
       - **Átomos (`Button`, `Input`, `Badge`, `Avatar`):** Podem usar alturas fixas da escala (`h-8`, `h-9`, `h-10`, `h-11`, `h-12`).
       - **Moléculas, Organismos e Páginas (`Card`, `Hero`, `Section`, `Modal`):** PROIBIDO usar `h-[px]` fixo ao redimensionar verticalmente! Texto dinâmico ou telas menores vão vazar ou cortar. Converta o aumento de altura em `min-h-[...]` ou distribua a diferença em `py-*` (padding vertical) ou `gap-*` interno.

3. **Física de Movimentação e Arraste (`drag-nudged` e `reordered`) — Zero Posição Absoluta:**
   - **Proibição de `position: absolute` / `fixed` / `top` / `left`:** Arrastar um elemento no fluxo normal da página NUNCA deve tirá-lo do Document Flow.
   - **Árvore de Decisão para Deslocamento (`nudgeOffset`):**
     - Se o usuário afastou um elemento de todos os irmãos igualmente -> Prefira ajustar o `gap-*` ou `space-y-*` / `space-x-*` no **container Pai**!
     - Se o usuário empurrou um único item para a ponta oposta de um container Flex (ex: empurrou o botão de ação para a direita ou para o rodapé do card) -> Use `ml-auto` ou `mt-auto` em vez de margens fixas gigantes como `ml-[240px]`!
     - Se foi um afastamento pontual entre dois blocos verticais -> Use `mt-*` ou `mb-*` respeitando a escala.
   - **Reordenação Segura no JSX (`layoutAction: reorder-in-parent`):**
     - Ao mover um bloco JSX de posição, mova junto comentários associados, chaves `key={...}` e condicionais `{ condition && <Component /> }` inteiras, sem deixar fragmentos órfãos.

---

### 📄 Documento 2: `reference/component-architecture-and-hierarchy.md` (Hierarquia React/Vue, Props vs. Classes, Design System e Listas)

Este documento deve ditar como respeitar a arquitetura de componentes do projeto para não criar "código espaguete":

1. **Respeito às Fronteiras de Componentes (Call-Site vs. Definição Base):**
   - Como ler a pilha `componentStack` (`[0: atom, 1: molecule, 2: organism, 3: page]`) em conjunto com `targetScope`.
   - **Armadilha do Wrapper:** Se `targetScope === "instance-only"`, verifique se o componente aceita e repassa `className` para o elemento raiz. Se o componente tiver props semânticas próprias (ex: `<Button size="lg" variant="secondary">` ou `<Stack gap={6}>`), prefira usar a **API de props nativa do componente** antes de injetar classes utilitárias cruas!
   - **Quando `targetScope === "component-definition"`:** Como editar variantes `cva` (*Class Variance Authority*) ou `tailwind-variants` sem afetar variantes irmãs que não foram tocadas.

2. **Herança Tipográfica e de Cores na Árvore DOM:**
   - Onde moram as propriedades herdáveis (`color`, `font-family`, `font-size`, `line-height`, `text-align`) vs. propriedades não-herdáveis (`background`, `border`, `padding`, `margin`, `width`).
   - Evite poluir 5 elementos filhos (`<span>`, `<p>`) com a mesma classe de cor de texto se a cor pode ser definida limpa no container pai (ou vice-versa: não mude a cor no pai se o objetivo era destacar apenas uma palavra ou badge filho).

3. **Preservação de Estruturas Internas do JSX (`children`, Ícones, Slots e `.map()`):**
   - Regras cirúrgicas para editar texto (`textDiff`) quando o elemento possui `<Icon />`, `<Badge />` ou interpolações `{user.name}` misturadas com texto estático.
   - Regras para listas (`.map()`):
     - Se `listScope === "all-items"`: Edite o template dentro do `.map()`.
     - Se `listScope === "single-item"`: Se os dados vêm de um array constante no mesmo arquivo (`const plans = [...]`), atualize a propriedade no item exato do array (ex: `featured: true` ou o texto daquele índice) em vez de fazer gambiarras visuais no JSX!

---

### 📄 Documento 3: `reference/handoff-and-verification-checklist.md` (Protocolo de Handoff e Checklist Pré-Commit do Agente)

Este documento deve ser um checklist mental ultra-rápido (5 pontos) que o agente executa antes de dar a tarefa como concluída:

1. **Verificação de Zero Regressão Responsiva:** Alguma largura fixa (`w-[...px]`) maior que `340px` foi inserida sem `max-w-full` ou prefixo de breakpoint (`md:`)? Se sim, corrija.
2. **Verificação de Conflito de Eixo no Tailwind:** Alguma string `className` ficou com duas classes competindo pela mesma propriedade CSS no mesmo breakpoint (ex: `p-4` e `px-6`, ou `bg-white` e `bg-slate-900`, ou `flex-row` e `flex-col`)? Se sim, deduplique.
3. **Verificação de Estados Interativos (`hover:`, `focus:`, `dark:`):** Se a cor de fundo ou borda principal mudou, o estado `:hover` correspondente ainda faz sentido cromático ou ficou com a cor antiga?
4. **Verificação de Integridade do JSX/TSX:** Algum ícone filho, `key`, `onClick` ou `ref` foi acidentalmente removido durante a edição?
5. **Formato de Resposta Conciso:** Como reportar ao desenvolvedor o que foi feito em menos de 10 linhas, destacando avisos de contraste WCAG (`accessibilityCheck`) ou valores fora do Grid de 8pt quando aplicável.

---

### 🔗 Passo Final Obrigatório
Após criar os 3 arquivos dentro de `.claude/skills/ajeito/reference/`, atualize a seção de referências do arquivo `.claude/skills/ajeito/SKILL.md` para listar os 4 manuais da pasta `reference/` com uma descrição de 1 linha sobre quando consultar cada um.
```