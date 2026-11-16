# 🏛️ Arquitetura de Componentes, Hierarquia e Fronteiras de Abstração

> **Manual de Engenharia de Componentes para a Skill Ajeito**  
> **Nível de Aplicação:** Obrigatório para navegação na árvore de componentes (React, Vue, Svelte), manipulação de props vs. classes, Class Variance Authority (`cva`) e estruturas de lista (`.map`).  
> **Objetivo:** Impedir a geração de "código espaguete", preservar contratos de interface e garantir que edições visuais respeitem a semântica do Design System.

---

## 1. Respeito às Fronteiras de Componentes (Call-Site vs. Definição Base)

### 1.1 Decodificando a Pilha `componentStack`
O Ajeito inspeciona os nós do DOM e os nós internos do React Fiber para entregar uma pilha de frames ordenada do elemento mais interno até a rota da página:

```json
{
  "componentStack": [
    { "componentName": "Button", "fileName": "src/components/ui/button.tsx", "lineNumber": 24, "atomicRole": "atom", "isDesignSystemPrimitive": true },
    { "componentName": "PricingCard", "fileName": "src/components/pricing-card.tsx", "lineNumber": 45, "atomicRole": "molecule", "isDesignSystemPrimitive": false },
    { "componentName": "PricingSection", "fileName": "src/components/pricing-section.tsx", "lineNumber": 18, "atomicRole": "organism", "isDesignSystemPrimitive": false },
    { "componentName": "PricingPage", "fileName": "src/app/pricing/page.tsx", "lineNumber": 12, "atomicRole": "page", "isDesignSystemPrimitive": false }
  ],
  "targetScope": "instance-only"
}
```

* **Frame `0` (`componentStack[0]`):** É a definição base do átomo (`src/components/ui/button.tsx`).
* **Frame `1` a `N-1`:** São os componentes intermediários que instanciam o componente filho (chamados de *Call-Site*).
* **Frame `N`:** É a página ou rota consumidora.

### 1.1.1 Props e Ambiente (RSC) em cada frame
Os frames também carregam `props` (de `memoizedProps`, higienizadas), `isServerComponent`, `renderEnv` e `rscReason`:

```json
{ "componentName": "PricingCard", "fileName": "src/app/pricing/page.tsx", "atomicRole": "molecule",
  "props": { "variant": "outline", "onClick": "[Function: onSelect]", "children": "[ReactNode x2]" },
  "isServerComponent": false, "renderEnv": "client", "rscReason": "Possui manipulador de eventos cliente (onClick)" }
```

* Use `props` para preferir props nativas (`variant`, `size`) e achar o call-site; elas são valores de runtime, não código.
* `renderEnv: "server"` impede hooks, event handlers e APIs do navegador no arquivo; extraia um componente `"use client"` quando precisar de interatividade.

### 1.2 A Armadilha do Wrapper e a Prioridade da API de Props
Quando `targetScope === "instance-only"` (📍 **Esta tela**), o objetivo do usuário é alterar a aparência de **todas as instâncias iguais daquele componente naquela página** (ex.: todos os itens de uma lista), sem alterar o componente base nem as outras páginas do aplicativo.

* `pageInstances.count` (quando presente) diz quantas instâncias iguais a página tem, contando a editada. Com `count > 1`, edite **onde a página as renderiza**: o JSX dentro do `.map()` (uma edição cobre todas), **cada** call-site repetido no arquivo da página/rota, ou um wrapper local da página. Nunca resolva editando o componente base compartilhado.
* `listContext.listScope === "single-item"` ("Só este") tem precedência: só aquele item muda, mesmo em Esta tela (seção 3.2, Caso B).

#### Regra de Prioridade:
1. **1º Lugar — Props Semânticas Nativas do Componente:**  
   Antes de injetar classes utilitárias no `className`, verifique a interface do componente (`interface ButtonProps`). Se o componente já possui props para o que o usuário quer mudar, **SEMPRE prefira usar as props nativas!**
   - Mudança de tamanho (`height`/`padding`): prefira `size="lg"` ou `size="sm"` em vez de `h-12 px-6`.
   - Mudança de cor/estilo: prefira `variant="secondary"`, `variant="outline"` ou `variant="ghost"` em vez de `bg-slate-200 text-slate-900 border-...`.
   - Mudança de espaçamento em layouts: prefira `<Stack gap={6}>` em vez de `<Stack className="gap-6">`.

2. **2º Lugar — Injeção de `className` no Call-Site:**  
   Se não existir uma prop semântica correspondente:
   - Certifique-se de que o componente consome e repassa a prop `className` para o seu nó raiz (ex: via `cn(buttonVariants({ variant, size }), className)`).
   - Se o componente aceitar `className`, aplique a classe utilitária no ponto de chamada (Call-Site) na página/organismo pai.

3. **3º Lugar — A Armadilha do Wrapper Inútil:**  
   **NUNCA** envolva um componente em uma `<div>` arbitrária apenas para passar classes CSS, a menos que seja estritamente necessário para posicionamento flex/grid:
   ```tsx
   // ❌ CÓDIGO ESPAGUETE: Wrapper desnecessário que quebra acessibilidade e seletores CSS filhos
   <div className="bg-red-500 rounded-lg">
     <Button>Salvar</Button>
   </div>

   // ✅ CÓDIGO LIMPO: Uso da variante semântica ou repasse correto de classes
   <Button variant="destructive">Salvar</Button>
   ```

### 1.3 Edição Segura em Definições de Componentes (`targetScope === "component-definition"`)
Quando o usuário seleciona explicitamente o modo `🧩 Componente` no HUD do Ajeito, a alteração deve ser gravada no arquivo base (`componentStack[0].fileName`): todas as telas herdam, inclusive a atual.

**Override no call-site:** se a tela atual passa ao componente um `className`, prop ou `style` inline do mesmo grupo (ex.: `<Button className="rounded-md">` com `cn(..., className)`, que vence a base), a mudança na base não apareceria no elemento editado. Remova ou ajuste esse override para o elemento ficar com o valor novo. Em `design-system-and-docs` (🎨 Design system) valem as mesmas garantias, mais o token do tema e o `DESIGN.md`; nunca só a documentação.

No ecossistema moderno, a maioria dos componentes primitivos utiliza `cva` (*Class Variance Authority*) ou `tailwind-variants` (`tv`):

```tsx
// src/components/ui/button.tsx
import { cva, type VariantProps } from "class-variance-authority";

export const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);
```

#### Diretrizes Cirúrgicas para Editar `cva`:
1. **Edite a classe onde ela já vive (sem mover):** compare `originalClasses` com o `cva`. Se a classe antiga está na **string base comum** (ex.: `rounded-md` em `cva("... rounded-md ...")`), troque-a ali mesmo, no lugar (`rounded-full`): é a definição global e todas as instâncias herdam. Nunca a retire da base para enfiá-la em variantes. Se a classe vive numa **variante**, identifique a variante alvo pelas `props` da instância (ex.: `variant="secondary"`) e altere exclusivamente a string dela: **NÃO altere `default` nem adicione ao bloco base** uma classe que só existe nessa variante, a menos que o usuário tenha pedido para alterar o estilo de todos os botões indistintamente.
2. **Preserve Modificadores de Estado e Opacidade:** Observe que `bg-secondary hover:bg-secondary/80` possui um modificador `hover:`. Se o fundo mudou para `bg-amber-500`, atualize também o hover correspondente: `hover:bg-amber-600` ou `hover:bg-amber-500/90`.
3. **Mantenha a Sintaxe Válida do Objeto:** Não remova vírgulas ou aspas que delimitam as chaves do `cva`.

---

## 2. Herança Tipográfica e de Cores na Árvore DOM

### 2.1 Matriz de Herança do CSS
Compreender quais propriedades CSS cascateiam automaticamente para os filhos é essencial para não poluir o código:

| Tipo de Propriedade | Herda Automaticamente nos Filhos? | Exemplos no Tailwind | Onde deve ser aplicada? |
| :--- | :---: | :--- | :--- |
| **Cor do Texto** | **SIM** | `text-slate-400`, `text-white` | No container pai se todo o bloco compartilha a cor; no filho se for destaque isolado. |
| **Família / Peso da Fonte** | **SIM** | `font-mono`, `font-bold` | No container pai se todo o texto for mono; no filho se for apenas um título. |
| **Alinhamento de Texto** | **SIM** | `text-center`, `text-right` | No container pai do bloco de texto. |
| **Background / Fundo** | **NÃO** | `bg-white`, `bg-card` | No elemento específico que deve ter a superfície colorida. |
| **Bordas** | **NÃO** | `border`, `rounded-xl` | No elemento específico que delimita a caixa. |
| **Padding / Margin** | **NÃO** | `p-6`, `m-4` | No elemento cujo espaçamento interno ou externo está sendo regulado. |
| **Width / Height** | **NÃO** | `w-full`, `h-10` | No elemento cuja caixa está sendo dimensionada. |

### 2.2 O Anti-Padrão da Poluição de Classes Filhas
Se o usuário alterou a cor do texto de um card inteiro para cinza claro (`text-slate-400`):

```tsx
// ❌ ANTES (Anti-padrão de poluição: classe repetida em todos os nós filhos)
<div className="rounded-xl border p-6 bg-slate-950">
  <h3 className="text-xl font-bold text-slate-400">Título</h3>
  <p className="mt-2 text-slate-400">Descrição detalhada do plano.</p>
  <ul className="mt-4">
    <li className="text-slate-400">Recurso A</li>
    <li className="text-slate-400">Recurso B</li>
  </ul>
</div>

// ✅ DEPOIS (Código limpo aproveitando a herança natural do CSS)
<div className="rounded-xl border p-6 bg-slate-950 text-slate-400">
  <h3 className="text-xl font-bold text-white">Título</h3>
  <p className="mt-2">Descrição detalhada do plano.</p>
  <ul className="mt-4">
    <li>Recurso A</li>
    <li>Recurso B</li>
  </ul>
</div>
```

*Note que o título `<h3>` sobrescreve a herança apenas onde um contraste mais alto é necessário (`text-white`).*

---

## 3. Preservação de Estruturas Internas do JSX (`children`, Ícones, Slots e `.map()`)

### 3.1 Edições Cirúrgicas de Texto e Preservação de Filhos JSX (`textDiff`)
Quando o Ajeito envia uma edição de texto (`textDiff`), ele enriquece o payload com detecção profunda da árvore de nós filhos e interpolações:

```json
{
  "textDiff": {
    "changed": true,
    "original": "Criar Projeto",
    "current": "Novo Workspace",
    "originalHtml": "<svg class=\"mr-2 h-4 w-4\">...</svg>Criar Projeto",
    "currentHtml": "<svg class=\"mr-2 h-4 w-4\">...</svg>Novo Workspace",
    "hasPreservedChildren": true,
    "preservedChildren": [
      {
        "type": "icon",
        "tagName": "svg",
        "className": "mr-2 h-4 w-4"
      }
    ],
    "hasInterpolations": false,
    "interpolationHints": [],
    "richTextTags": [],
    "suggestedReplacement": "<svg class=\"mr-2 h-4 w-4\">...</svg>Novo Workspace"
  }
}
```

O elemento no código-fonte raramente contém texto puro. Ele frequentemente contém ícones SVG, badges ou expressões JSX dinâmicas:

```tsx
// Código original no JSX
<Button variant="default">
  <PlusIcon className="mr-2 h-4 w-4" />
  Criar Projeto
</Button>
```

#### Regras Obrigatórias para Edição Cirúrgica de Texto:
1. **NUNCA substitua os `children` inteiros por uma string pura:**  
   Substituir `<Button>...</Button>` por `<Button>Novo Workspace</Button>` apaga o `<PlusIcon />`, introduzindo uma regressão visual grave.
2. **Substitua Apenas o Nó de Texto:**  
   Localize o nó de texto exato correspondente a `textDiff.original` e substitua cirurgicamente mantendo `<PlusIcon className="mr-2 h-4 w-4" />` intacto antes ou depois do texto.
3. **Preserve Filhos Detectados (`hasPreservedChildren === true`):**  
   Inspecione `textDiff.preservedChildren`. Se contiver ícones (`type: 'icon'`), badges (`type: 'badge'`) ou slots (`type: 'slot'`), garanta que suas tags JSX originais permaneçam no código exatamente na mesma ordem estrutural.
4. **Preserve Expressões Dinâmicas e Variáveis (`hasInterpolations === true`):**  
   Se `hasInterpolations: true` e houver pistas em `textDiff.interpolationHints` (ou se o código contiver `{user.firstName || "Visitante"}`):
   ```tsx
   // Original:
   <span>Bem-vindo, {user.firstName || "Visitante"}!</span>
   ```
   E o usuário alterou no Canvas para *"Bem-vindo, Rômulo!"* (porque o navegador renderizou o nome mockado), **NÃO hardcodeie** *"Bem-vindo, Rômulo!"* no código! Identifique que se tratava de uma variável `{user.firstName}` e preserve a expressão dinâmica.
   Se a intenção foi alterar o texto de prefixo/sufixo estático (ex.: *"Olá"* para *"Bem-vindo"*), altere somente o fragmento textual literal.
5. **Formatação Rich-Text Básico (`richTextTags`):**  
   Quando o usuário utiliza atalhos (`Ctrl+B`, `Ctrl+I`, `Ctrl+U`, `Ctrl+` `) ou a barra de formatação flutuante do Canvas:
   ```json
   "richTextTags": [
     { "tag": "strong", "text": "Novo Workspace" }
   ]
   ```
   Traduza cirurgicamente para a tag JSX semântica (`<strong>Novo Workspace</strong>`) ou classe de peso/estilo equivalente conforme o design system do projeto.
6. **Orientação por `suggestedReplacement`:**  
   Utilize `textDiff.suggestedReplacement` como referência para conferir a ordenação correta entre os nós de texto e os nós filhos preservados.

---

### 3.2 Regras Estritas para Listas e `.map()` (`listContext`)
Quando o elemento inspecionado faz parte de uma coleção repetida no DOM (ex: itens de navegação, cards de pricing, linhas de tabela):

```json
{
  "listContext": {
    "isLikelyListItem": true,
    "siblingCount": 3,
    "itemIndex": 1,
    "listScope": "single-item"
  }
}
```

`listScope` tem precedência sobre `pageInstances`: em Esta tela, `all-items` (ou `pageInstances.count > 1` sem `listContext`) altera o template do `.map()`; `single-item` altera só o item clicado.

#### Caso A: `listScope === "all-items"` (Edição Global do Template da Lista)
O usuário deseja que a mudança de espaçamento, cor ou tamanho seja aplicada a **todos os itens** da lista.
* **Ação do Agente:** Edite o template JSX retornado de dentro da função `.map()`:
```tsx
// Altera o template compartilhado no map
{items.map((item) => (
  <Card key={item.id} className="p-8"> {/* p-6 alterado para p-8 para todos */}
    <h4>{item.title}</h4>
  </Card>
))}
```

#### Caso B: `listScope === "single-item"` (Edição Específica do Item Clicado)
O usuário quer destacar especificamente **o segundo card** da tela (ex: tornando-o o plano recomendado com borda azul e tag "Mais Popular").

* **Se os dados da lista vierem de uma constante no mesmo arquivo (`const tiers = [...]`):**  
  **NÃO faça gambiarras no JSX!** Adicione ou atualize a propriedade no objeto correspondente do array:
  ```tsx
  // ✅ CORRETO: Atualiza os dados de origem no array constante
  const pricingTiers = [
    { name: "Starter", price: 29, featured: false },
    { name: "Pro", price: 79, featured: true }, // <- Propriedade atualizada no índice 1!
    { name: "Enterprise", price: 199, featured: false }
  ];
  ```
* **Se a lista for dinâmica ou não houver chave de destaque nos dados:**  
  Aplique uma condição pontual utilizando o índice `index`:
  ```tsx
  {plans.map((plan, index) => (
    <Card 
      key={plan.id}
      className={cn("p-6", index === 1 && "border-primary ring-2 ring-primary")}
    >
      ...
    </Card>
  ))}
  ```

---

## 4. Tabela de Decisão Arquitetural: Cenário $\rightarrow$ Erro $\rightarrow$ Solução

| Cenário no Canvas | Erro Comum de LLM | Impacto Negativo | Solução Arquitetural Correta |
| :--- | :--- | :--- | :--- |
| **Botão de ícone + texto renomeado no Canvas** | Substituir o conteúdo por `<Button>Novo Texto</Button>`. | Apaga o ícone SVG `<PlusIcon />` e quebra o alinhamento. | Substituir cirurgicamente apenas o nó de texto, preservando o ícone. |
| **Componente possui prop `variant="outline"`** | Injetar `className="border border-slate-300 bg-white"`. | Cria classes concorrentes com as variantes internas do componente. | Usar a prop nativa do componente: `<Button variant="outline">`. |
| **Edição no segundo card de uma lista estática** | Duplicar o JSX fora do `.map()` criando um card hardcoded. | Código espaguete, duplicação massiva e quebra da iteração. | Atualizar a propriedade no item de índice 1 no array `const plans = [...]`. |
| **Mudar cor de 4 parágrafos no mesmo card** | Injetar `text-slate-400` em cada um dos 4 parágrafos. | Poluição de classes e dificuldade de manutenção futura. | Aplicar `text-slate-400` no container pai do card. |
| **Esta tela com `pageInstances.count: 8` em itens de um `.map()`** | Adicionar a classe só no elemento clicado (`index === n`) ou editar o componente base compartilhado. | Só um item muda, ou todas as telas mudam sem o usuário pedir. | Editar o JSX dentro do `.map()` (ou cada call-site da página). |
| **Componente com `className="rounded-md"` no call-site da tela atual** | Editar só a base do `cva`. | O override do call-site vence e o elemento editado não muda. | Editar a base e remover/ajustar o override do call-site. |
| **Alteração em componente base com `cva`** | Adicionar a classe nova na base comum quando a classe antiga vive só numa variante, ou mover uma classe da base para as variantes. | Altera inesperadamente as outras variantes (`ghost`, `link`, etc.) ou muda o escopo da regra. | Trocar a classe onde ela já vive: base se estava na base; chave da variante selecionada se estava na variante. |
| **Texto renderizado com variável `{user.name}`** | Substituir a expressão JSX por `"Olá, Usuário Mockado"`. | Destrói a dinâmica de dados da aplicação em produção. | Preservar a interpolação dinâmica `{user.name}` intacta. |

---

## 5. Exemplos Realistas de Código (Antes vs. Depois)

### Exemplo 1: Preservação de Ícones na Edição de Texto de Botão
```tsx
// ❌ ANTES (Substituição ingênua que deletou o ícone)
<Button variant="default">
  Salvar Alterações
</Button>

// ✅ DEPOIS (Substituição cirúrgica preservando o ícone filho)
<Button variant="default">
  <CheckIcon className="mr-2 h-4 w-4" />
  Salvar Alterações
</Button>
```

### Exemplo 2: Edição Segura de Variante no `cva`
```tsx
// ❌ ANTES (Classes injetadas nas classes base, quebrando todas as variantes)
export const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-blue-600 text-white", // <- ERRO!
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        secondary: "bg-secondary text-secondary-foreground",
        outline: "text-foreground",
      }
    }
  }
);

// ✅ DEPOIS (Edição restrita à variante secondary sem afetar default ou outline)
export const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        secondary: "bg-blue-600 text-white hover:bg-blue-700", // <- Alvo correto!
        outline: "text-foreground",
      }
    }
  }
);
```

### Exemplo 3: Atualização de Item Específico de Lista via Dados
```tsx
// ❌ ANTES (Gambiarras condicionais cheias de ternários no JSX)
const tiers = [{ id: "free" }, { id: "pro" }, { id: "team" }];
// No JSX:
{tiers.map((tier) => (
  <div className={tier.id === "pro" ? "border-2 border-primary bg-accent/20" : "border"}>...</div>
))}

// ✅ DEPOIS (Propriedade semântica no array de dados estáticos)
const tiers = [
  { id: "free", featured: false },
  { id: "pro", featured: true }, // <- Propriedade semântica limpa
  { id: "team", featured: false }
];
// No JSX:
{tiers.map((tier) => (
  <div className={cn("border rounded-xl p-6", tier.featured && "border-primary ring-2 ring-primary")}>
    {tier.featured && <Badge className="mb-2">Recomendado</Badge>}
    ...
  </div>
))}
```
