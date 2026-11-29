# Diretrizes de Marca — Ajeito

> **Identidade Oficial da Marca** · Versão 1.0  
> **Tagline principal:** *Figma no Localhost.*  
> **Frase de ativação:** `"bora ajeitar"`

---

## 1. Essência & Posicionamento

### O que é o Ajeito
O **Ajeito** é uma Agent Skill autocontida (Node ≥ 18, zero dependências de runtime) que injeta um canvas visual interativo estilo Figma diretamente sobre qualquer aplicação web rodando em `localhost`. Sem extensões de navegador, sem DevTools e sem copiar e colar prompts gigantes: o desenvolvedor ou designer manipula a interface ao vivo e entrega um diff cirúrgico ao agente de código.

### Missão
Eliminar o atrito entre ajustar um pixel no navegador e editar a classe exata no código-fonte.

### Pilares da Marca
1. **Precisão Cirúrgica:** Alças de redimensionamento em Grid 4pt/8pt, compensação matemática de âncora (`⚓ O/N`), scrubbers com Pointer Lock API (`0.25x` a `100x`), validação WCAG 2.1 ao vivo e edição via *Fast-Path* direto no componente React/Vue/HTML.
2. **Zero Dependências, Zero Intrusão:** Um único bundle IIFE isolado em Shadow DOM (`#ajeito-root`), com `EventShield` que bloqueia cliques nativos da página e `clean` que remove qualquer vestígio antes do commit.
3. **Fluxo Direto em Português:** Natural, acessível e sem formalidade artificial — tudo começa com um simples `"bora ajeitar"`.

---

## 2. Voz, Tom & Mensagens

### Personalidade Verbal
- **Direto e técnico:** Fala a língua de quem constrói interfaces (tokens, React Fiber, cascata CSS, WCAG AA/AAA, diff JSX), sem jargão vazio.
- **Caloroso sem ser infantil:** O nome *Ajeito* e o gatilho `"bora ajeitar"` trazem proximidade brasileira aliada à precisão de ferramentas como Figma UI3 e Linear.
- **Confiante pelos fatos:** Mostra números e comportamentos reais (22 famílias Tailwind, 244 cores, 8 alças, contraste 4.5:1) em vez de promessas genéricas.

### Tabela Certo vs. Errado

| ✅ Use (Voz Ajeito) | ❌ Evite (Clichê SaaS genérico) |
|---|---|
| *Figma no Localhost.* | *Revolucione seu workflow de frontend com IA.* |
| *Diga `"bora ajeitar"`, ajuste na tela e clique em **Ajeitar código**.* | *Potencialize sua produtividade em 10x sem esforço.* |
| *Zero dependências de runtime. Roda em Shadow DOM.* | *Solução enterprise next-gen escalável.* |
| *Contraste WCAG 2.1 calculado em tempo real com auto-correção para 4.5:1.* | *Design acessível e moderno ao alcance de um clique.* |

### Mensagens-Chave
- **Headline curta:** `Figma no Localhost.`
- **Subtítulo oficial:** `Selecione, redimensione e ajuste qualquer elemento direto no navegador. O agente aplica o diff no código-fonte em segundos.`
- **Elevator pitch (1 frase):** `Agent Skill 100% autocontida que transforma seu app em localhost num canvas visual estilo Figma e grava as mudanças direto no código.`

---

## 3. Logotipo & Regras de Uso

### Conceito do Símbolo (`logo-mark`)
O símbolo do Ajeito nasce da união entre:
- Um **monograma geométrico "A"** construído por duas hastes inclinadas com gradiente contínuo do **Ajeito Blue (`#3B82F6`)** ao **Component Violet (`#8B5CF6`)** e uma barra horizontal luminosa de alinhamento/snap em **Cyan (`#38BDF8`) → Emerald (`#10B981`)**.
- Uma **caixa delimitadora de seleção (`bounding box`)** com **4 alças brancas quadradas nos vértices** (`#FFFFFF` com contorno `#3B82F6`), remetendo imediatamente às alças de redimensionamento do canvas interativo.

### Biblioteca de Variantes (`assets/brand/`)

| Arquivo | Uso recomendado | Fundo ideal |
|---|---|---|
| `logo-mark.svg` / `.png` | Símbolo isolado, avatar quadrado, marcas d'água | Transparente sobre escuro ou claro |
| `logo-icon-dark.svg` / `.png` | Ícone de app, launcher, card de integração | Squircle escuro `#14161D` |
| `logo-horizontal-dark.svg` / `.png` | Headers, documentação, banners e vídeos dark | `#0B0C10`, `#1E1E1E` ou escuro |
| `logo-horizontal-light.svg` / `.png` | Documentação clara, slides light, impressos | `#FFFFFF` ou `#F8FAFC` |
| `logo-stacked-dark.svg` / `.svg` light | Capas verticais, telas de splash, selos | Escuro ou claro conforme versão |
| `logo-mono-white.svg` / `logo-mono-black.svg` | Carimbos, rodapés monocromáticos, gravações | Alto contraste uniforme |
| `favicon.svg` | Aba do navegador (otimizado para 16px–32px) | Qualquer tema |

### Área de Respiro (Clear Space) & Tamanhos Mínimos
- **Área de proteção:** Mantenha ao redor de todo o logotipo um respiro mínimo igual a **0,5× a largura de uma alça/módulo** (equivalente a `64px` no canvas `512×512`).
- **Tamanho mínimo digital:**
  - Símbolo isolado (`logo-mark` / `favicon`): **16×16 px** (usando `favicon.svg`) ou **24×24 px** (`logo-mark.svg`).
  - Lockup horizontal (`logo-horizontal-*`): **120 px** de largura mínima para preservar a leitura do wordmark e subline.

### Usos Incorretos
- Não esticar, comprimir ou rotacionar o símbolo fora da proporção original.
- Não remover as alças de seleção nos formatos principais (`logo-mark`, `logo-horizontal-*`), pois elas são parte estrutural da identidade.
- Não aplicar sombras pesadas, brilhos neon difusos ou contornos extras sobre o wordmark.
- Não posicionar a versão escura (`logo-horizontal-dark`) sobre fundos claros sem contraste mínimo 4.5:1 (e vice-versa).

---

## 4. Paleta de Cores & Acessibilidade WCAG 2.1

Baseada diretamente nos tokens reais do **Inspector UI3** do Ajeito (`src-canvas/ui/shadow-host/styles-base.ts`).

### Superfícies & Neutros

| Token | Nome | Hex | RGB | Papel |
|---|---|---|---|---|
| `--ajeito-bg-void` | Void Canvas | `#0B0C10` | `11, 12, 16` | Fundo principal de apresentações, heros e banners |
| `--ajeito-bg-surface` | Inspector Surface | `#1E1E1E` | `30, 30, 30` | Superfície base do HUD e TopBar |
| `--ajeito-bg-elevated` | Elevated Panel | `#2B2B2B` | `43, 43, 43` | Popovers, menus, cards elevados |
| `--ajeito-bg-control` | Control Input | `#2A2A2A` | `42, 42, 42` | Inputs, scrubbers e botões secundários |
| `--ajeito-text-primary` | Ink Primary | `#F2F2F2` | `242, 242, 242` | Títulos e texto principal em fundo escuro (`16.8:1` sobre `#0B0C10`, **AAA**) |
| `--ajeito-text-secondary` | Ink Secondary | `#B3B3B3` | `179, 179, 179` | Descrições e labels (`8.9:1` sobre `#0B0C10`, **AAA**) |
| `--ajeito-text-tertiary` | Ink Tertiary | `#8C8C8C` | `140, 140, 140` | Metadados e separadores (`5.4:1` sobre `#0B0C10`, **AA**) |
| `--ajeito-light-bg` | Light Paper | `#FFFFFF` | `255, 255, 255` | Fundo claro para documentação e logotipo light |
| `--ajeito-light-ink` | Light Ink | `#0F172A` | `15, 23, 42` | Texto principal sobre fundo claro (`17.8:1`, **AAA**) |

### Acentos da Marca & Escopos em Cascata

| Token | Nome | Hex | RGB | Uso Semântico |
|---|---|---|---|---|
| `--ajeito-accent` | Ajeito Blue | `#3B82F6` | `59, 130, 246` | Seleção padrão, escopo **Esta tela** (`instance-only`), foco |
| `--ajeito-accent-hover` | Blue Hover | `#2F6FE0` | `47, 111, 224` | Estados ativos, badges de seleção, CTAs |
| `--ajeito-accent-glow` | Sky Glow | `#60A5FA` | `96, 165, 250` | Papel atômico `ATOM`, ícones em destaque |
| `--ajeito-component` | Component Violet | `#8B5CF6` | `139, 92, 246` | Escopo **Comp. Base** (`component-definition`), borda do HUD mestre |
| `--ajeito-component-soft` | Violet Soft | `#A78BFA` | `167, 139, 250` | Papel atômico `MOLECULE`, textos violeta em dark |
| `--ajeito-success` | Emerald DS | `#22C55E` | `34, 197, 94` | Escopo **DS + Docs**, status WCAG `AA/AAA`, confirmação |
| `--ajeito-measure` | Figma Measure Rose | `#F43F5E` | `244, 63, 94` | Réguas de distância (`Alt` / Nudge) e colapso |
| `--ajeito-spacing-guide` | Spacing Pink | `#EC4899` | `236, 72, 153` | Guias de padding e papel atômico `ORGANISM` (`#F472B6`) |

---

## 5. Tipografia

| Função | Família Principal | Fallback | Peso | Uso |
|---|---|---|---|---|
| **Display & Títulos** | `Plus Jakarta Sans` | `Inter, system-ui, sans-serif` | `700` / `800` | Headlines de marca, wordmark, títulos de banner |
| **Interface (UI)** | `Inter` | `system-ui, -apple-system, 'Segoe UI', sans-serif` | `400` / `500` / `600` | HUD, botões, descrições e documentação |
| **Código & Métricas** | `JetBrains Mono` | `'SF Mono', Consolas, ui-monospace, monospace` | `400` / `500` / `600` | Classes Tailwind, diffs JSX, hex, `dim-pill` com `font-variant-numeric: tabular-nums` |

---

## 6. Linguagem Visual do Canvas

Para que qualquer material de comunicação seja reconhecido imediatamente como **Ajeito**, utilize estes códigos visuais reais do produto:
- **Caixa de seleção ativa:** Borda sólida `1.5px` na cor do escopo (`#3B82F6` azul para instância, `#8B5CF6` violeta para componente, `#22C55E` verde para Design System) com **alças quadradas brancas de 8×8px** e badge superior esquerdo mostrando o nome do componente.
- **Réguas de distância:** Linhas tracejadas em `#F43F5E` com pílulas numéricas em `JetBrains Mono` (`16px`, `24px`).
- **Pílulas de Design Atômico:** `ATOM` (`#60A5FA`), `MOLECULE` (`#A78BFA`), `ORGANISM` (`#F472B6`), `PAGE` (`#34D399`) sobre fundo translúcido 16%.
- **HUD Flutuante:** Superfície `#1E1E1E` com hairline `1px rgba(255,255,255,0.08)` e borda superior colorida pelo escopo selecionado.
