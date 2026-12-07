# 📐 Física de Layout, Cascata CSS e Anti-Quebra no Redimensionamento/Arraste

> **Manual de Engenharia de Layout & Cascata CSS para a Skill Ajeito**  
> **Nível de Aplicação:** Obrigatório para todas as transformações de layout, geometria e classes CSS.  
> **Objetivo:** Garantir que nenhuma alteração visual gerada pelo Canvas quebre elementos vizinhos, colapse o fluxo do documento ou crie regressões responsivas.

---

## 1. Leis da Cascata, Especificidade e Ordem de Classes

### 1.1 A Falácia da Ordem no Atributo HTML
Um dos erros mais comuns de LLMs ao editar Tailwind CSS é supor que a ordem das classes na string HTML determina a precedência das regras CSS:

```html
<!-- ❌ ILUSÃO: O desenvolvedor ou LLM acha que px-8 vai vencer porque está no final -->
<div class="p-6 px-8">Conteúdo</div>
```

**Fato Técnico:** No CSS compilado pelo Tailwind, a especificidade de seletores de classe única (`.p-6` vs `.px-8`) é idêntica (`0,1,0`). A propriedade que prevalece é **aquela que aparece por último na folha de estilos CSS compilada**, e **NÃO** a que está escrita por último na tag HTML. 

Se o Tailwind compilar `.p-6 { padding: 1.5rem; }` após `.px-8 { padding-left: 2rem; padding-right: 2rem; }`, o padding horizontal será `24px` (`p-6`), e o seu `px-8` será completamente ignorado, criando um bug visual silencioso e inconsistente entre builds.

### 1.2 Regra de Decomposição Obrigatória de Shorthands
Quando uma modificação vinda do Ajeito altera apenas um eixo de um grupo que utilizava uma classe shorthand (abreviada), você **DEVE decompor o shorthand** antes de aplicar o novo valor:

| Shorthand Original | Edição Solicitada no Canvas | Decomposição Obrigatória no Código |
| :--- | :--- | :--- |
| `p-6` (`24px` todos os lados) | Usuário aumentou padding horizontal para `32px` | Substituir `p-6` por `py-6 px-8` |
| `p-4` (`16px` todos os lados) | Usuário alterou padding-top para `24px` | Substituir `p-4` por `pt-6 px-4 pb-4` |
| `m-8` (`32px` todas as margens) | Usuário reduziu margem inferior para `16px` | Substituir `m-8` por `mt-8 mx-8 mb-4` |
| `rounded-xl` (`12px` todos os cantos) | Usuário zerou cantos inferiores | Substituir `rounded-xl` por `rounded-t-xl rounded-b-none` |
| `rounded-xl` (`12px` todos os cantos) | Usuário desacoplou canto individual via `Alt` (`nw`) | Substituir `rounded-xl` por `rounded-tl-2xl rounded-tr-xl rounded-b-xl` |
| `inset-0` (`top/right/bottom/left: 0`) | Usuário mudou top para `16px` | Substituir `inset-0` por `top-4 inset-x-0 bottom-0` |
| `gap-6` (`24px` em ambos os eixos) | Usuário alterou espaçamento entre colunas para `32px` | Substituir `gap-6` por `gap-y-6 gap-x-8` |

### 1.3 Resolução de Prop `className` vs. Definição Base
Componentes reutilizáveis no ecossistema moderno quase sempre utilizam funções utilitárias como `cn()` (`clsx` + `tailwind-merge`):

```tsx
// Definição Base em src/components/ui/card.tsx
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-xl border bg-card p-6 shadow-sm", className)}
      {...props}
    />
  );
}
```

* **Comportamento do `tailwind-merge`:** Ele analisa a semântica dos utilitários Tailwind e garante que classes passadas no call-site (`className`) sobrescrevam as classes internas da base sem necessidade de hacks.
* **Se o projeto utiliza `cn()` ou `twMerge`:** No call-site (`targetScope === "instance-only"`), basta passar a classe correspondente: `<Card className="p-8">` sobrescreverá o `p-6` interno de forma limpa.
* **Se o projeto NÃO possui `tailwind-merge` (concatenação simples via template literals):** Passar `<Card className="p-8">` resultará em `class="rounded-xl border bg-card p-6 shadow-sm p-8"`, caindo na falácia da ordem de compilação. Nesse caso:
  1. Avalie se a alteração deve ser feita via props semânticas do componente.
  2. Ou altere na definição base se o escopo for global (`component-definition`).
  3. Ou remova a classe base conflitante se a edição for direta no JSX local.
* **Consequência para `component-definition` / `design-system-and-docs`:** como o `className` do call-site vence a base no `cn()`, um override do mesmo grupo utilitário na tela atual (`<Card className="p-6">`) anula a mudança feita na definição. Remova ou ajuste esse override para o elemento editado ficar com o valor novo.

### 1.4 Proibição Absoluta do Prefixo `!` (`!important`)
É **terminantemente proibido INTRODUZIR** o prefixo de especificidade do Tailwind (`!p-8`, `!w-full`, `!bg-red-500`) ou `!important` no CSS puro. **Exceção única (preservar, não introduzir):** se o `tailwindIntent` já chega com `!` (ex.: `!bg-emerald-500`, `hover:!bg-blue-500`), a classe original do projeto já era importante: mantenha o `!` (ou o sufixo `!` do Tailwind v4, se for o padrão do projeto) e não o remova nem o espalhe para outras classes (Passo 4 do `SKILL.md`).

* **Por que LLMs usam:** É a saída preguiçosa para vencer conflitos de especificidade sem investigar a hierarquia do CSS.
* **Por que é destrutivo:** O `!important` polui a cascata, impede que estados interativos (`hover:`, `focus:`) funcionem corretamente, quebra modificadores de tema escuro (`dark:`) e impede customizações futuras via variantes de componentes (`cva`).
* **Regra:** Se a classe não está surtindo efeito, o problema é especificidade ou conflito de seletores. Resolva decompondo shorthands, removendo a classe antagonista ou reorganizando o `cn()`.

### 1.5 Subordinação de Estados na Cascata CSS, Pré-carregamento e Modificadores

O Ajeito organiza todas as modificações visuais respeitando a árvore de subordinação da cascata do CSS/HTML:
1. **Pré-carregamento de Classes Existentes:** O canvas analisa o `className` original do elemento e pré-carrega as propriedades de estilo vigentes (Base, `hover:`, `focus:`, `active:`, `disabled:`, `open:`, transições) marcadas com `isPreloaded: true`. Ao gerar o código final, essas classes pré-existentes **não** devem ser duplicadas no JSX/HTML caso não tenham sido modificadas pelo usuário.
2. **Subordinação de Estados (`hover:`, `focus:`, `disabled:`, `active:`):** Propriedades editadas sob um estado alvo no HUD recebem o prefixo do estado correspondente.
   - Exemplo em `:disabled`: se o usuário definir opacidade `50%` e cursor `not-allowed`, traduza para `disabled:opacity-50 disabled:cursor-not-allowed`.
   - Pseudo-classes combinadas: em tags interativas nativas (`<button>`, `<input>`), use os pseudo-seletores nativos do Tailwind (`disabled:*`, `focus:*`, `hover:*`).
3. **Controle de Transições e Movimento:**
   - Sempre que hover, foco ou disabled alterarem cores (`backgroundColor`, `color`, `borderColor`) ou transformações, garanta uma transição suave adicionando as classes correspondentes (ex: `transition-colors duration-200 ease-in-out`).
   - Evite `transition-all` indiscriminado em elementos com redimensionamento pesado ou reflow de layout; prefira classes focadas no grupo de propriedades (`transition-colors`, `transition-opacity`, `transition-transform`).

---

## 2. Engenharia Reversa de Redimensionamento (`resized`)

O Canvas registra `resized` para o arraste das alças e para alterações de largura ou altura no HUD. Consulte `computedContext` para identificar o fluxo do pai e o breakpoint editado. Uma dimensão com `responsiveGuard.guardType: "none"` e `exactValueRequested: true` vem do modo **Fixo** escolhido no HUD. Preserve esse `width` ou `height` exato, inclusive em containers, e confirme o resultado no breakpoint da edição.

**Ajustar ao conteúdo** envia `fit-content`. **Preencher espaço** usa `stretch` ou `100%`, conforme o navegador. Preserve o valor da cascata e verifique como o fluxo CSS reparte o espaço entre os irmãos. Os limites são propriedades independentes de largura e altura e continuam valendo ao alternar o modo.

```json
{
  "canvasActions": ["resized"],
  "computedContext": {
    "parentDisplay": "grid",
    "parentFlexDirection": "row",
    "activeBreakpointWidth": 1440
  },
  "geometryDiff": {
    "width": { "before": "320px", "after": "640px", "exactValueRequested": false }
  }
}
```

### 2.1 Diagnóstico Pai vs. Filho: O Container dita a regra

#### Cenário A: O elemento filho está dentro de um container CSS Grid (`parentDisplay === "grid"`)
* **Erro Comum de LLM:** Injetar largura fixa em pixels no filho: `w-[640px]`.
* **Desastre Gerado:** O elemento força o estouro da coluna do grid, destrói o alinhamento das outras linhas do grid e gera overflow horizontal na página.
* **Solução Arquitetural:** Em grids, a largura dos filhos é governada pelas colunas do pai (`grid-template-columns`).
  - Se o usuário arrastou a largura para o dobro do tamanho original em um grid de 3 colunas: traduza para `col-span-2` no elemento filho.
  - Se o usuário arrastou para a largura total do container: use `col-span-full`.
  - Se a intenção era que **todas as colunas ficassem mais largas**: ajuste o template de colunas no container **PAI** (ex: de `grid-cols-3` para `grid-cols-2` ou ajuste `grid-cols-[repeat(auto-fit,minmax(320px,1fr))]`).

#### Cenário B: O elemento filho está dentro de um container Flexbox Row (`parentDisplay === "flex"`)
* **Erro Comum de LLM:** Colocar `w-full` em um item dentro de um container flex em linha sem analisar os irmãos.
* **Desastre Gerado:** O item ocupa todo o espaço e "esmaga" os elementos irmãos (botões de ação, ícones, badges) até eles desaparecerem ou quebrarem em linhas bizarras.
* **Solução Arquitetural:**
  - Se o elemento deve preencher todo o espaço restante dinamicamente: use `flex-1` ou `grow` (com `min-w-0` para prevenir estouro de texto flex child).
  - Garanta que elementos adjacentes que **não** devem encolher possuam `shrink-0` (especialmente avatares, ícones e botões de ação).
  - Se o elemento deve ter uma largura específica da escala (ex: `w-72` ou `w-80`): garanta que os irmãos acomodem a soma das larguras com o `gap-*` do pai.

### 2.2 Teto de Segurança Responsiva (Proteção contra Viewport Mobile)
Se o usuário redimensionou um card, modal ou formulário para `640px` enquanto testava em uma tela desktop (`activeBreakpointWidth >= 1024`):

```tsx
// ❌ CÓDIGO PROIBIDO: Gera overflow horizontal e quebra em dispositivos móveis (< 640px)
<div className="w-[640px] bg-card p-6">...</div>

// ✅ SOLUÇÃO 1: Largura fluida com teto máximo (Mobile-First Safe)
<div className="w-full max-w-[640px] bg-card p-6">...</div>

// ✅ SOLUÇÃO 2: Largura total no mobile e travada no breakpoint correspondente
<div className="w-full md:w-[640px] bg-card p-6">...</div>
```

Em redimensionamentos com proteção responsiva, uma largura superior a `340px` usa `max-w-full` / `w-full` ou um modificador de breakpoint (`sm:`, `md:`, `lg:`).

### 2.3 Altura (`height`) e Proteção contra Corte de Conteúdo (Overflow)
A manipulação da alça inferior de redimensionamento (`height`) exige análise estrita do papel atômico (`atomicRole`):

#### 1. Átomos (`atomicRole: "atom"` — `Button`, `Input`, `Badge`, `Avatar`)
* Elementos de controle e avatares possuem conteúdo previsível e padronizado.
* **Permitido:** Utilizar alturas fixas da escala Tailwind (`h-8`, `h-9`, `h-10`, `h-11`, `h-12`).

#### 2. Moléculas, Organismos e Páginas (`molecule`, `organism`, `page` — `Card`, `Hero`, `Section`, `Modal`, `Sidebar`)
* Em ajustes com proteção responsiva, textos longos precisam de espaço para crescer. Uma altura rígida pode deixar o texto vazar do card ou cortar o conteúdo quando houver `overflow: hidden`.
* **Soluções Corretas para Aumento Vertical:**
  1. **Se a intenção for garantir uma altura mínima visual:** Use `min-h-[...px]` (ex: `min-h-[420px]`), permitindo que o card cresça organicamente se o conteúdo expandir.
  2. **Se a intenção for dar respiro interno ao conteúdo:** Converta o aumento de altura em padding vertical adicional (`py-8`, `py-12`) ou aumente o espaçamento interno entre os blocos (`gap-6`, `space-y-6`).

---

## 3. Física de Movimentação e Arraste (`drag-nudged` e `reordered`)

### 3.1 Proibição de `position: absolute` / `fixed` no Fluxo Normal
No Canvas do Ajeito, o usuário arrasta elementos na tela como se estivesse no Figma. Porém, uma página web não é um canvas estático de coordenadas cartesianas absolutas; ela é uma árvore semântica com fluxo normal de documento (*Document Flow*).

* **REGRA FUNDAMENTAL:** **NUNCA** transforme um elemento em `position: absolute` ou `position: fixed` apenas porque o usuário o arrastou no Canvas!
* Retirar um elemento do fluxo destrói a responsividade, faz os elementos seguintes subirem e ocuparem o espaço vazio e colapsa a altura do container pai.
* Exceção única: elementos que já eram intrinsecamente posicionados de forma absoluta (como badges flutuantes em cantos de avatar, pins de mapas ou tooltips).

### 3.2 Árvore de Decisão para Deslocamento (`nudgeOffset`)
Quando o payload contiver `canvasActions: ["drag-nudged"]` com valores em `geometryDiff.nudgeOffset`:

```
                       [Usuário arrastou um elemento]
                                     │
               ┌─────────────────────┴─────────────────────┐
     O elemento foi afastado                     O elemento foi empurrado
    igualmente dos irmãos?                     para a ponta oposta do pai?
               │                                           │
       ┌───────┴───────┐                           ┌───────┴───────┐
      SIM             NÃO                         SIM             NÃO
       │               │                           │               │
Ajuste `gap-*`   Foi afastamento pontual      Use `ml-auto`     Ajuste margem pontual
no container PAI entre 2 blocos verticais?   ou `mt-auto` no   (`mt-*`, `mb-*`) no
                 Use `mt-*` ou `mb-*`         elemento filho    filho com escala 8pt
```

1. **Afastamento Simétrico:** Se o usuário arrastou um item criando espaço proporcional entre todos os irmãos, a alteração correta pertence ao **PAI** (`gap-4` $\rightarrow$ `gap-6` ou `space-y-4` $\rightarrow$ `space-y-6`).
2. **Empurrão de Extremidade:** Se o usuário arrastou um botão para a direita da barra de navegação ou para a base de um card vertical flexbox:
   - Use `ml-auto` (horizontal) ou `mt-auto` (vertical).
   - **NUNCA** use margens fixas gigantescas como `ml-[340px]` ou `mt-[180px]`.
3. **Deslocamento Pontual:** Use classes de margem direcionais (`mt-4`, `mb-6`) respeitando a escala do Tailwind. Se `exactValueRequested === true`, use `mt-[...px]`.

### 3.3 Reordenação Segura no JSX e em Coleções `.map()` (`layoutAction: reorder-in-parent`)
Quando o usuário arrasta um elemento trocando-o de posição com um irmão no DOM (em Flexbox, CSS Grid ou Grid Quebrado com `flex-wrap: wrap`), a engine executa uma animação fluida **FLIP (First, Last, Invert, Play)** e envia `layoutAction` estruturado:

```json
{
  "layoutAction": {
    "type": "reorder-in-parent",
    "previousIndex": 0,
    "newIndex": 2,
    "parentSelector": "div.pricing-grid",
    "isMapList": true,
    "itemKey": "pro-tier",
    "siblingKeys": ["starter-tier", "pro-tier", "enterprise-tier"],
    "suggestedAction": "Reordenar item de índice 0 (key: \"pro-tier\") para índice 2 no array de dados do .map()"
  }
}
```

#### Regras Estritas para Coleções `.map()` (`isMapList: true`):
* **Reordene o Array de Dados de Origem:** Se os dados da lista vierem de uma constante local (`const plans = [...]` ou `items = [...]`), mova cirurgicamente a posição do item de `previousIndex` para `newIndex` dentro do array. **Nunca crie nós JSX duplicados hardcoded fora do `.map()`**.
* **Preserve a Prop `key`:** Mantenha `key={item.id}` intacto e atrelado ao registro de dados único, nunca substituindo por índices voláteis (`key={index}`).

#### Regras para Irmãos JSX Estáticos (`isMapList: false`):
* **Preserve Comentários Adjacentes:** Se o bloco tinha `// Card Gratuito`, mova o comentário junto com a tag de abertura.
* **Mova Expressões Condicionais Completas:** Se o elemento estiver envolvido por `{isPremium && ( <Badge>Pro</Badge> )}`, mova a expressão condicional inteira, nunca apenas a tag interna.

---

## 4. Tabela de Decisão Arquitetural: Cenário $\rightarrow$ Erro $\rightarrow$ Solução

| Cenário no Canvas | Erro Comum de LLM | Impacto Negativo | Solução Arquitetural Correta |
| :--- | :--- | :--- | :--- |
| **Card em Grid de 3 colunas redimensionado horizontalmente** | Inserir `w-[500px]` no filho. | Quebra o grid, estufa a coluna e gera scroll horizontal na página. | Aplicar `col-span-2` no filho ou alterar `grid-cols-*` no container pai. |
| **Modal desktop esticado para 700px** | Inserir `w-[700px]`. | O modal estoura em telas mobile de 375px criando scroll horizontal. | Aplicar `w-full max-w-[700px]` ou `w-full md:w-[700px]`. |
| **Card esticado verticalmente para dar espaço** | Inserir `h-[520px]`. | Textos longos vazam ou são cortados por overflow em telas menores. | Aplicar `min-h-[520px]` ou aumentar o padding vertical (`py-8`) e `gap-*`. |
| **Botão de ação arrastado para o rodapé do card** | Inserir `mt-[120px]`. | Em cards com conteúdo dinâmico, o botão desce demais e quebra o layout. | Adicionar `flex flex-col` no card e aplicar `mt-auto` no botão de ação. |
| **Padding horizontal aumentado de 24px para 32px** | Escrever `className="p-6 px-8"`. | Precedência imprevisível no CSS compilado do Tailwind. | Decompor para `className="py-6 px-8"`. |
| **Elemento arrastado livremente na tela** | Aplicar `position: absolute; top: ...; left: ...`. | Arranca o elemento do fluxo, colapsa o pai e destrói o layout responsivo. | Usar margens de fluxo (`mt-*`, `ml-*`), auto-margins (`ml-auto`) ou `gap-*` no pai. |
| **Conflito de especificidade ao sobrescrever cor** | Inserir `!bg-blue-600` com exclamação. | Polui a cascata, quebra variantes de hover e impossibilita overrides futuros. | Remover a classe antiga concorrente ou ajustar a chamada do helper `cn()`. |

---

## 5. Exemplos Realistas de Código (Antes vs. Depois)

### Exemplo 1: Redimensionamento de Card em CSS Grid
```tsx
// ❌ ANTES (Tentativa ingênua da LLM que quebra o grid)
<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
  <div className="w-[600px] rounded-xl border bg-card p-6">Card 1</div>
  <div className="rounded-xl border bg-card p-6">Card 2</div>
  <div className="rounded-xl border bg-card p-6">Card 3</div>
</div>

// ✅ DEPOIS (Solução arquitetural limpa usando col-span)
<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
  <div className="col-span-1 md:col-span-2 rounded-xl border bg-card p-6">Card 1</div>
  <div className="rounded-xl border bg-card p-6">Card 2</div>
  <div className="rounded-xl border bg-card p-6">Card 3</div>
</div>
```

### Exemplo 2: Deslocamento de Botão para o Canto Oposto em Flexbox
```tsx
// ❌ ANTES (Margem fixa arbitrária frágil)
<div className="flex items-center p-4 border-b">
  <span className="font-semibold">Painel de Controle</span>
  <button className="ml-[420px] bg-primary text-white px-4 py-2 rounded-lg">Sair</button>
</div>

// ✅ DEPOIS (Margem automática flexível e responsiva)
<div className="flex items-center p-4 border-b">
  <span className="font-semibold">Painel de Controle</span>
  <button className="ml-auto bg-primary text-white px-4 py-2 rounded-lg">Sair</button>
</div>
```

### Exemplo 3: Decomposição de Shorthand de Padding
```tsx
// ❌ ANTES (Classes concorrentes com resultado imprevisível)
<section className="p-6 px-10 bg-slate-50">
  <h2>Seção Principal</h2>
</section>

// ✅ DEPOIS (Shorthand decomposto cirurgicamente)
<section className="py-6 px-10 bg-slate-50">
  <h2>Seção Principal</h2>
</section>
```

### Exemplo 4: Altura com Proteção de Overflow em Molécula
```tsx
// ❌ ANTES (Altura fixa propensa a vazamento de conteúdo)
<div className="h-[400px] flex flex-col rounded-2xl bg-card p-6 shadow-sm">
  <h3 className="text-xl font-bold">Plano Pro</h3>
  <p className="text-muted-foreground mt-2">{dynamicDescription}</p>
  <button className="mt-auto w-full btn-primary">Assinar</button>
</div>

// ✅ DEPOIS (min-height seguro que acomoda textos dinâmicos)
<div className="min-h-[400px] flex flex-col rounded-2xl bg-card p-6 shadow-sm">
  <h3 className="text-xl font-bold">Plano Pro</h3>
  <p className="text-muted-foreground mt-2">{dynamicDescription}</p>
  <button className="mt-auto w-full btn-primary">Assinar</button>
</div>
```
