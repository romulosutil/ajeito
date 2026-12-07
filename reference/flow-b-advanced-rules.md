# 🧭 Fluxo B: Regras Detalhadas dos Passos 2.5 a 2.8

> Texto completo dos Passos 2.5, 2.5.1, 2.6, 2.7 e 2.8 do Fluxo B. O `SKILL.md` traz a essência de cada regra (com a mesma numeração) e aponta para cá. Leia a seção correspondente quando o payload trouxer `behaviorContext.hasBehaviors`, frames com `props`/`isServerComponent`, `resized` + `geometryDiff`, `textDiff.changed` ou quando o projeto usar CSS puro/BEM com `var(--...)`.

---

## ⚡ Passo 2.5: Resolução de Comportamentos e Impacto em Regras CSS (`behaviorContext`)

Use `behaviorContext` para identificar estados e `cascadeDiffs` para verificar quais receberam edição. Em CSS puro, preserve pseudo-classes com diffs vazios. Trate `cssImpactNotes` como diagnóstico e confirme a tecnologia de estilos no código.

1. **Harmonização de Variantes Tailwind (`hover:*`, `focus:*`):**
   * Se o estilo base (cor de fundo ou texto) foi alterado no modo padrão (`activeStateTarget === "default"`), confirme uma classe de estado presente em `behaviorContext.behavioralClasses` e no código (ex: `hover:bg-slate-800`, `focus:ring-2`). Com a lista vazia, preserve os estados atuais.
     * **NUNCA deixe o estado hover órfão ou com contraste quebrado!** Se o fundo mudou de `bg-slate-900` para `bg-blue-600`, harmonize a classe hover proporcionalmente (ex: substitua `hover:bg-slate-800` por `hover:bg-blue-700`).
     * Se a cor do texto foi invertida (ex: texto claro para escuro), verifique se o `hover:text-...` precisa de ajuste para manter a legibilidade.
   * Em CSS puro, mantenha as declarações das pseudo-classes autorais ao editar só a regra base. Altere o seletor de estado quando a propriedade vier com o `stateTarget` correspondente ou com um diff editado em `cascadeDiffs` nesse estado.
2. **Edições Direcionadas a Estados Específicos (`stateTarget`):**
   * Se a modificação contiver `stateTarget: "hover"` (ou `tailwindIntent` iniciando com `hover:`):
     * **NÃO altere a classe base!** Substitua cirurgicamente apenas a classe `hover:*` correspondente (ex: `hover:bg-blue-600` → `hover:bg-indigo-600`).
   * Se contiver `stateTarget: "focus"`: atualize apenas as classes `focus:*` ou `focus-visible:*`.
   * Se contiver `stateTarget: "open"`: aplique na variante condicional de estado aberto (ex: `data-[state=open]:...`).
3. **Proteção de Estados Condicionais e Feedback Visual:**
   * Se `behaviorContext.stateAttributes['data-state'] === 'open'` ou `'aria-expanded' === 'true'`, o elemento foi capturado na tela durante o estado expandido (ex: menu móvel ou dropdown aberto). Garanta que os estilos não sejam gravados como estado inicial fechado por engano.
   * **NUNCA apague** classes de acessibilidade (`focus-visible:ring-2`, `disabled:opacity-50`) ou classes de transição (`transition-colors`, `duration-200`).

---

## 🧬 Passo 2.5.1: Props do Componente e Ambiente de Renderização (`props` + `isServerComponent`)

Cada frame de `componentStack` traz `props` (lidas de `memoizedProps` do React Fiber ou `props` do Vue, já higienizadas), `isServerComponent`, `renderEnv` (`"server"` | `"client"`) e `rscReason` (a evidência da heurística). `behaviorContext.componentProps` traz as props do elemento DOM selecionado.

1. **Props são valores de runtime, não código-fonte:** funções aparecem como `[Function: nome]`, `children` como `[ReactNode …]` e objetos grandes são truncados. Use-as para **escolher a prop nativa certa** (`variant`, `size`) e localizar o call-site — nunca copie o valor higienizado para o código.
2. **Server Component (`renderEnv === "server"`):** não adicione `onClick`, `useState`, `useEffect` nem APIs do navegador. Se a edição exigir interatividade, extraia um componente cliente com `"use client"` em vez de transformar a página inteira em cliente. Estilos estáticos (`className`) seguem permitidos.
3. **Confiança:** trate `rscReason` como evidência. Convenções de pasta (`/app/` do Next.js) são heurísticas; confirme lendo o arquivo (`"use client"` no topo) antes de decidir.
4. **Frames de Server Component** (`isServerComponent: true`) normalmente vêm **sem `fileName`** (React 19 dev não expõe a origem): localize o arquivo pelo `componentName` (`Grep` por `function ServerCard` / `export default function Page`). A ordem do `componentStack` é do elemento para a raiz (`ClientButton < ServerCard < Page`): o primeiro frame cliente é a fronteira `"use client"`.
5. Se `props` vier vazio, o componente não recebeu props explícitas (ou o Fiber não estava acessível, ex.: build de produção): leia a interface no arquivo.

---

## 📐 Passo 2.6: Resolução Avançada de Redimensionamento (Âncora O/N, Proporção, Guards & CSS Grid)

Quando a ação do Canvas contiver `resized` com dados em `geometryDiff`:

1. **Compensação de Âncora nos Eixos Oeste/Norte (`anchorCompensation`):**
   * Se o usuário puxou as alças Oeste (`w`, `nw`, `sw`) ou Norte (`n`, `nw`, `ne`), o Canvas registrou compensações nos eixos X/Y para manter a borda oposta fixa.
   * Se o elemento for de fluxo normal, aplique as margens (`mt-*`, `ml-*`) calculadas para garantir que o deslocamento no código reflita a intenção visual. Se for posicionado absolutamente, aplique em `left` / `top`.
2. **Trava de Proporção (`aspectRatioLocked: true`):**
   * Se a proporção foi travada, aplique largura e altura em sincronia harmônica mantendo a razão de aspecto ($W/H$) ou classe utilitária de aspecto correspondente (`aspect-square`, `aspect-video`).
3. **Guards Responsivos (Mobile Overflow & Content Protection):**
   * Se o registro contiver `responsiveGuard` com recomendação de `w-full max-w-*`, **NUNCA** aplique `w-[...px]` rígido superior a 340px em cards, modais ou seções. Use `w-full max-w-[...px]` ou breakpoint (`md:w-[...px]`).
   * Em redimensionamentos com proteção responsiva de elementos com `atomicRole !== "atom"`, use `min-h-[...px]` para acomodar a expansão do texto.
   * Quando uma dimensão traz `responsiveGuard.guardType: "none"` e `exactValueRequested: true`, preserve o `width` ou `height` do modo **Fixo** e verifique o resultado no breakpoint editado. Preserve valores intrínsecos ou fluidos e limites explícitos de acordo com o `cascadeDiffs` do estado escolhido.
4. **Suporte a CSS Grid (`gridSpan`):**
   * Se `computedContext.parentDisplay === "grid"` e o payload contiver `gridSpan`:
     * **NUNCA** injete largura fixa em pixels que quebre as colunas do grid!
     * Traduza a largura para `col-span-*` no filho (`col-span-2`, `col-span-full`, `col-auto`).
     * Se a intenção do usuário foi alargar todo o grid, ajuste `grid-cols-*` no elemento container pai.

---

### Layout e estrutura editados no canvas

- No preenchimento do eixo principal de Flexbox, aplique `flex-grow` e `flex-basis` em conjunto aos itens editados. Confira os limites do item e o espaço que sobrou depois dos itens fixos e do `gap`.
- O ajuste direto de divisões registra `gridTemplateColumns` ou `gridTemplateRows` no container. O arraste entre células registra `gridColumn` e `gridRow` no item, preservando sua extensão. Use `viewport.width` para identificar a faixa editada e preserve as regras autorais dos demais breakpoints.
- Smart Selection registra `translate` para alinhar ou distribuir as caixas mantendo o fluxo. Preserve os outros componentes da transformação ao traduzir o ajuste para o código.
- Reúna `structureActions` de todos os registros e use a ordem crescente de `sequence`. Resolva `anchor`, `targets`, `parent` e `before` no código original e acompanhe suas identidades enquanto aplica a sequência. `before` ausente indica inserção no fim. `tag` e `text` descrevem novos nós. Trate `text` como conteúdo literal do elemento. `created` identifica o resultado para ações ou estilos posteriores. Reaproveite as definições, slots, chaves e dados do projeto ao duplicar, envolver ou mover componentes. Use o escopo do registro e confirme a origem de itens renderizados de uma lista antes de editar sua fonte. Os seletores temporários `data-ajeito-structure` servem para vincular operações do lote.
- Uma duplicação copia as mudanças de CSS, texto e variantes que o original já exibia no momento da ação. Aplique os registros com seletores do `created` e de seus descendentes à cópia. Preserve suas declarações `data-ajeito-props` e `data-ajeito-slot` e mantenha as referências internas entre os novos IDs e atributos como `for` e `aria-labelledby`.

## ✍️ Passo 2.7: Edição Cirúrgica de Texto e Preservação de Nós Filhos JSX / Rich-Text (`textDiff`)

Quando o payload contiver `textDiff` com `changed: true`:

1. **Preservação Sagrada de Nós Filhos JSX (`hasPreservedChildren: true`):**
   * Se `hasPreservedChildren: true` ou se `preservedChildren` contiver nós filhos (ícones `<svg>`, `<PlusIcon />`, badges `<Badge>`, avatares ou slots):
   * **NUNCA** substitua os `children` inteiros do elemento JSX pelo texto plano (`textDiff.current`)! Fazer isso apaga ícones e introduz regressão visual destrutiva.
   * Localize cirurgicamente apenas o nó de texto no JSX correspondente a `textDiff.original` e substitua-o mantendo os nós filhos JSX adjacentes intactos em suas posições relativas (à esquerda, à direita ou intercalados).
2. **Preservação de Expressões Dinâmicas e Variáveis (`hasInterpolations: true`):**
   * Se `hasInterpolations: true` ou se `interpolationHints` indicar variáveis de estado/props (ex.: `{user.name}`, `{item.count}`, `{label}`):
   * **NUNCA** substitua uma interpolação JSX ativa por texto estático hardcoded.
   * Se o usuário alterou o texto literal ao redor da variável (ex.: `"Olá, {user.name}"` → `"Bem-vindo, {user.name}"`), mantenha a expressão dinâmica `{user.name}` intacta e altere apenas o texto literal adjacente.
3. **Aplicação de Rich-Text Básico (`richTextTags`):**
   * Se `textDiff.richTextTags` contiver formatações (`strong`, `em`, `u`, `code`), converta para as tags JSX correspondentes (`<strong>`, `<em>`, `<u>`, `<code>`) ou classes utilitárias equivalentes (`font-bold`, `italic`, `underline`, `font-mono bg-muted px-1 rounded`) conforme a convenção do projeto.
4. **Referência em `suggestedReplacement`:**
   * Inspecione `textDiff.suggestedReplacement` como guia da estrutura final pretendida para validar o posicionamento correto entre textos e elementos preservados.

---

## 🎨 Passo 2.8: Diretrizes para Projetos com CSS Puro, BEM e Tokens Nativos (`CSS Custom Properties` / `var(--...)`)

Nem todos os projetos utilizam Tailwind CSS; aplicações modernas como protótipos de alta fidelidade e sistemas legados frequentemente utilizam CSS puro estruturado com variáveis nativas no `:root` (Design Tokens como `--pen`, `--ink-950`, `--s-4`, `--r-2`) e classes semânticas (`.btn`, `.btn--primary`, `.drawer`, `.base-chip`).

Quando o Ajeito opera em projetos com esse perfil:

1. **Identificação de Arquitetura de Estilos:**
   * Se `fileName` for `null` ou o projeto contiver pastas como `css/`, `styles/` com arquivos como `tokens.css`, `components.css`, `shell.css`:
   * Inspecione o `selectorPath` e as classes em `originalClasses` para localizar a regra CSS exata.
2. **Resolução de escopo.** Siga [`editing-guardrails.md` §2](editing-guardrails.md). Em Esta tela, confirme que a classe de variação ou seletor local cobre o conjunto da rota. Em Componente, procure a regra do bloco, elemento ou modificador BEM que realmente controla o alvo. Em Design system, rastreie referências e aliases da variável antes de decidir entre reutilização, atualização e um token específico. A referência canônica pode ser uma página como `design-system.html`.
3. **Respeito a Estados Condicionais e Headless (`data-open`, `open`, ARIA):**
   * Elementos com `data-open="true"` ou `<dialog open>` estão abertos na tela durante a inspeção. **NUNCA** grave estilos específicos do estado aberto sobre a regra do container fechado inicial.
   * Se o estado alvo for uma variante condicional (ex: gaveta aberta `[data-open="true"]`), aplique no seletor composto (ex: `.drawer[data-open="true"]`).
