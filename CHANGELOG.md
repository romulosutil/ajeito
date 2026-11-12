# 📝 Changelog — Ajeito

Todas as alterações notáveis neste projeto serão documentadas neste arquivo.

O formato é baseado no [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/),
e este projeto adere ao [Semantic Versioning (SemVer 2.0.0)](https://semver.org/lang/pt-BR/).

---

## 🏷️ Regras de Versionamento Autônomo

A cada ciclo de melhorias, refatorações, correções ou expansão de recursos, o assistente avalia o escopo e define autonomamente o incremento de versão:

| Tipo | Incremento | Critério | Exemplo |
| :--- | :---: | :--- | :--- |
| **MAJOR** | `+1.0.0` | **Quebra de compatibilidade (Breaking Changes)**: alteração no contrato do payload JSON (`/apply`), incompatibilidade em comandos existentes da CLI ou mudança de arquitetura. | `1.1.0` $\rightarrow$ `2.0.0` |
| **MINOR** | `+0.1.0` | **Novas funcionalidades retrocompatíveis**: novos comandos CLI, novas ferramentas no Canvas, suporte a novos frameworks/agentes, novas engines de detecção. | `1.0.0` $\rightarrow$ `1.1.0` |
| **PATCH** | `+0.0.1` | **Correções e refinamentos**: bug fixes, ajustes visuais pontuais, pequenos ganhos de performance, melhorias em testes e correções de documentação. | `1.1.0` $\rightarrow$ `1.1.1` |

A cada novo lançamento, o assistente atualiza:
1. `"version"` no `package.json`
2. Nova seção no topo deste `CHANGELOG.md` com a data atual e lista clara de mudanças
3. Badge de versão no `README.md` e metadados no `SKILL.md`

---

## [1.3.0] - 2026-11-12

### ✨ Adicionado
- **Arquitetura de Subordinação da Cascata CSS & HTML no HUD e SessionStore:**
  - Todas as propriedades de estilo (**Cores**, **Tipografia & Peso**, **Bordas & Raio**, **Espaçamento & Layout**) agora são estruturalmente **subordinadas ao comportamento e estado ativo** (`🟢 Padrão/Base`, `✨ :hover`, `🎯 :focus`, `📂 :open / :active`), refletindo fielmente a cascata do CSS/HTML.
  - **Novos Controles de Tipografia no HUD:** Presets rápidos de peso da fonte (`Regular 400`, `Médio 500`, `Semi 600`, `Bold 700`) e tamanho de fonte (`12`, `14`, `16`, `18`, `20`, `24px` + input numérico livre) com mapeamento automático no Tailwind (`font-medium`, `text-lg`, `hover:font-bold`, etc.).
  - **Novos Controles de Bordas no HUD:** Espessura da borda (`0`, `1px`, `2px`, `4px`), cor da borda via color picker e raio de arredondamento integrados com herança de cascata.
  - **Simulação e Live Preview de Estados no Canvas:** Ao alternar o estado alvo no HUD (ex: clicar em `✨ Hover` ou `🎯 Foco`), o elemento no canvas renderiza instantaneamente os estilos correspondentes daquele estado sem corromper o estado base.
  - **Consciência de Herança na Cascata:** Tags visuais indicando se cada grupo de propriedades é `Herdado da Base` ou `Sobrescrito em :hover/:focus`, acompanhadas de botões `↩ Herdar` para reverter sobrescritas pontuais com um único clique.
  - **Subordinação de Usabilidade & Responsividade:** Contextualização do breakpoint ativo (`📱 Mobile`, `💻 Desktop`) e recálculo da auditoria de contraste WCAG 2.1 especificamente para as cores do estado ativo na cascata.
  - **Suporte Hierárquico no Payload (`cascadeDiffs`):** Contrato retrocompatível em `schema.ts` preservando `styleDiff` e expondo o detalhamento completo por ramos de estado (`cascadeDiffs.default`, `cascadeDiffs.hover`, `cascadeDiffs.focus`, etc.).

### 🐛 Corrigido
- Corrigido o bug onde comportamentos e estados ficavam isolados em uma caixa separada no topo enquanto cores, espaçamento e raios permaneciam planos e desconectados do estado ativo.
- Corrigida a perda de estilos base ao editar variantes de hover ou foco (que anteriormente aplicavam inline styles indiscriminadamente sobre o elemento base).
- Adicionados testes automatizados cobrindo inferência de Tailwind para tipografia, bordas e subordinação de cascata (`tests/cascade-subordination.test.mjs`).

---

## [1.2.0] - 2026-11-12

### ✨ Adicionado
- **Descoberta Automática de Entrypoints em Subdiretórios (`prototype/`, `frontend/`, etc.):**
  - A CLI (`inject` e `clean`) agora busca recursivamente em subdiretórios comuns de primeiro nível (`prototype/`, `frontend/`, `client/`, `app/`, `web/`, `ui/`, `demo/`) se nenhum arquivo raiz for encontrado imediatamente, permitindo rodar `node scripts/ajeito-cli.mjs inject` na raiz de qualquer monorepo ou projeto particionado sem precisar passar o caminho manual.
- **Reconhecimento Abrangente de Estados Headless e Vanilla (`data-open`, `open`, ARIA):**
  - Detecção nativa do atributo `data-open="true"` (e `data-closed`), muito comum em gavetas, modais e componentes headless (como no protótipo TaxShield).
  - Reconhecimento automático do atributo booleano nativo `open` em elementos `<dialog>` e `<details>`.
  - Suporte semântico para roles `dialog` e `alertdialog` e tags `<details>` / `<summary>`, classificando-os como interativos, colapsíveis e focáveis com notas de impacto CSS correspondentes.
- **Nomenclatura Semântica de Fallback para HTML Puro:**
  - Elementos inspecionados em páginas sem Fiber ou Vue agora geram identificadores descritivos combinando tag e classe principal (ex: `button.btn`, `aside.drawer`, `a.rail-btn`), facilitando a localização precisa do elemento pela IA em projetos estáticos.
- **Diretrizes Especializadas de CSS Puro e Design Tokens no `SKILL.md`:**
  - Adicionado o **Passo 2.8**, instruindo o agente sobre como mapear alterações para CSS Custom Properties (`var(--...)`), classes BEM e folhas de estilo como `tokens.css` e `components.css`.
- **Suíte de Testes de Interoperabilidade e QA com Protótipo:**
  - 19 testes automatizados cobrindo recursos do protótipo, integridade de fontes e estilos, orquestração CLI em subpastas, semântica de regras e conformidade WCAG nos tokens.

### 🐛 Corrigido
- Removido ponto-e-vírgula e chave excedente que geravam erro de sintaxe em `src-canvas/core/session-store.ts`.
- Ajustada a regex de fontes no teste de QA para aceitar ordem arbitrária de atributos em tags `<link>`.
- Expandida a validação de casos fiscais para incluir o bucket `cadastro`.

---

## [1.1.0] - 2026-11-12

### ✨ Adicionado
- **Detecção de Comportamentos e Estados Interativos (`InteractiveStateTarget`):**
  - Reconhecimento automático de elementos com estados dinâmicos via DOM, ARIA e React Fiber (`onClick`, `onMouseEnter`, `onFocus`, `useState`, `useReducer`).
  - Suporte a variantes condicionais de estilo (`hover:`, `focus:`, `data-[state=open]:`) diretamente pelo Canvas e no mapeamento de Tailwind CSS.
  - Alerta consultivo de impacto CSS para componentes colapsíveis ou modais controlados por bibliotecas modernas (como Radix UI, Headless UI e Tailwind).
- **CLI com Atualização Forçada e Sincronização Flexível:**
  - Adicionada a flag `--force` (`-f`) ao comando `ajeito update` para permitir atualização limpa com `git fetch + reset --hard origin/main` em casos de divergência local.
  - Comandos de instalação universal `npx ajeito install` e auto-sincronização `npx ajeito update`.
- **Suíte de Testes e Interoperabilidade com Protótipo:**
  - Suíte de regressão cobrindo 96 testes automatizados (`tests/**/*.test.mjs`).
  - Validação de interoperabilidade e design tokens com protótipos de alta fidelidade (TaxShield).
- **Processo Formal de Versionamento Semântico e Documentação:**
  - Criação do `CHANGELOG.md` institucional e integração no fluxo da skill.

### 🔄 Modificado
- Refatoração do `FloatingHUD` para exibir a pílula de comportamento (`.ajeito-behavior-pill`) e o seletor de estado alvo.
- Otimização do script de injeção da CLI para suportar layouts Next.js 15, Vite, Remix, Astro e Vue sem deixar arquivos residuais no encerramento (`clean`).

---

## [1.0.0] - 2026-11-11

### ✨ Lançamento Inicial (MVP)
- **Canvas Visual Interativo no Localhost:**
  - Inspeção e seleção direta de elementos sem abrir o DevTools com proteção contra disparo de eventos nativos (`EventShield`).
  - 8 alças interativas de redimensionamento com snap magnético no Grid de 4pt/8pt (e modo livre com `Shift`).
  - Alças de border-radius e guias contextuais de padding.
  - Navegação na árvore DOM e hierarquia de nós React/Vue via `Alt + Scroll`.
- **Auditoria de Acessibilidade ao Vivo:**
  - Cálculo de contraste e luminância em tempo real com conformidade WCAG 2.1 (AA / AAA) e alertas consultivos.
- **Micro-Servidor Local Integrado (`http://localhost:4747`):**
  - Endpoints de saúde (`/health`), entrega de bundle (`/ajeito-canvas.js`), escuta bloqueante (`/wait`) e recebimento de edições (`/apply`).
- **Arquitetura Zero-Dependency:**
  - Bundle autocontido e isolado em Shadow DOM, compatível com React 16–19, Vue 3, Next.js, Vite e HTML puro.
