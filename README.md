# 🎨 Ajeito — Canvas Visual Interativo ("Figma no Localhost")

> **Agent Skill 100% Autocontida** que transforma qualquer aplicação web rodando em `localhost` em um protótipo visual interativo estilo Figma/Webflow, sem necessidade de extensões do Chrome nem DevTools.

Compatível com **Claude Code**, **Google Antigravity**, **Cursor** e **Windsurf**.

---

## 🌟 O que é o Ajeito?

O **Ajeito** elimina o ciclo cansativo de inspecionar elementos pelo DevTools, adivinhar classes Tailwind e dar `Ctrl+C / Ctrl+V` de prompts gigantes:

1. Você digita **"bora ajeitar"** no chat do seu agente.
2. O Ajeito levanta um micro-servidor local zero-dependências (`http://localhost:4747`) e injeta uma tag `<script>` no layout do seu projeto (`layout.tsx`, `index.html`, etc.).
3. Você vai para o navegador:
   * **Hover & Seleção Direta:** Passe o mouse e clique em qualquer botão, card ou texto sem disparar links ou submits nativos da página.
   * **8 Alças de Resize:** Redimensione caixas visualmente com snap magnético no Grid de 4pt/8pt (ou arraste livre segurando `Shift`).
   * **Alças Internas de Radius e Padding:** Puxe os cantos internos para arredondar ou as barras violetas para dar respiro interno.
   * **HUD Contextual Flutuante:** Escolha onde aplicar a mudança (**📍 Só na Tela**, **🧩 Comp. Base** ou **🎨 DS + Docs**), troque cores com **cálculo WCAG 2.1 ao vivo** e ajuste flexbox.
4. Ao clicar em **"✨ Ajeitar Código (Pronto)"**, o navegador envia o payload JSON via `POST /apply`. O agente recebe os dados instantaneamente e edita o código-fonte original com precisão cirúrgica.

---

## 🚀 Como Usar no Dia a Dia

### Fluxo com o Agente de IA (Claude Code / Antigravity / Cursor)

Basta dizer no chat:
> *"bora ajeitar"* (ou *"/ajeito"*, *"abrir o ajeito"*)

O agente executará:
```bash
node scripts/ajeito-cli.mjs start && node scripts/ajeito-cli.mjs inject
node scripts/ajeito-cli.mjs wait
```

Faça suas edições visuais no navegador e clique em **✨ Ajeitar Código (Pronto)** na barra superior. O agente receberá o JSON e aplicará as classes Tailwind e estilos nos arquivos `.tsx`, `.vue` ou `.html`.

Para encerrar e deixar o repositório 100% limpo:
> *"fechar o ajeito"* (ou *"limpar o ajeito"*)

---

## 💻 Uso Direto via CLI (Modo Standalone / Manual)

Você também pode utilizar o Ajeito manualmente em qualquer projeto local:

| Comando | Descrição |
| :--- | :--- |
| `node scripts/ajeito-cli.mjs start` | Inicia o servidor HTTP em background na porta `4747` |
| `node scripts/ajeito-cli.mjs inject` | Injeta automaticamente a tag do canvas no `layout.tsx` ou `index.html` |
| `node scripts/ajeito-cli.mjs wait` | Fica em escuta (long-polling) e imprime o JSON do navegador no terminal |
| `node scripts/ajeito-cli.mjs clean` | Remove a tag `<script data-ajeito>` e encerra o servidor |

*(Também disponíveis via npm: `npm start`, `npm run inject`, `npm run wait`, `npm run clean`).*

---

## 🧪 Testes de Regressão

O projeto conta com uma suíte de testes de regressão automatizada utilizando o test runner nativo do Node.js (`node:test`), com zero dependências externas:

```bash
npm test
```
ou
```bash
node --test tests/**/*.test.mjs
```

### O que os testes cobrem:
* **`tests/fiber-inspector.test.mjs`:** Normalização de caminhos (Linux, macOS e Windows com letras de unidade `C:\`), parser de stack trace do React 19 em SSR/Vite e classificação de Design Atômico (`atom`, `molecule`, `organism`, `page`).
* **`tests/event-shield.test.mjs`:** Bloqueio de cliques nativos, suporte ao evento `auxclick` em minúsculas, isolamento de eventos dentro do `#ajeito-root` e atalhos de teclado (Escape, Ctrl+Z e Nudge).
* **`tests/selection-engine.test.mjs`:** Detecção heurística de listas `.map()`, contagem de irmãos e resolução de nós SVG aninhados sem quebrar em `instanceof HTMLElement`.
* **`tests/session-store.test.mjs`:** Mutações de estilo, pilha de Undo, detecção de múltiplos de 4pt vs medidas arbitrárias, geração de classes Tailwind sugeridas (`inferTailwindIntent`) e validação de acessibilidade WCAG 2.1 (AAA, AA, FAIL).
* **`tests/cli-server.test.mjs`:** Endpoints HTTP (`/health`, `/ajeito-canvas.js`, `/apply`, `/wait`, `/shutdown`), injeção idempotente em HTML e JSX, e restauração limpa dos arquivos de entrada.

---

## 📁 Estrutura do Projeto

```text
ajeito/
├── SKILL.md                           # Prompt de produção e instruções para o Agente de IA
├── especifica_o_sdd_e_demandas_ajeito_100_agent_skill.md # Documento de Engenharia e SDD
├── package.json                       # Configuração e scripts npm (test, build, start, etc.)
├── tsconfig.json                      # Tipagem estrita TypeScript (DOM + ES2022)
├── scripts/
│   ├── ajeito-server.mjs              # Servidor HTTP local zero-dependências (porta 4747)
│   ├── ajeito-cli.mjs                 # CLI orquestradora (start, inject, wait, clean)
│   ├── ajeito-canvas.js               # Bundle IIFE autocontido servido para o navegador
│   └── build.mjs                      # Verificação de integridade e build
├── src-canvas/                        # Código-fonte modular em TypeScript
│   ├── index.ts                       # Orquestrador principal do canvas
│   ├── types/schema.ts                # Contratos de dados (AjeitoPayload, TargetScope, etc.)
│   ├── core/                          # Motores centrais (Fiber, Shield, Selection, Store)
│   └── ui/                            # Interface (ShadowHost, Overlay, HUD, TopBar, Gizmos, Drag)
└── tests/                             # Suíte de testes de regressão automatizados
    ├── cli-server.test.mjs
    ├── event-shield.test.mjs
    ├── fiber-inspector.test.mjs
    ├── selection-engine.test.mjs
    └── session-store.test.mjs
```

---

## 📦 Instalação como Skill

### No Claude Code
Copie a pasta `ajeito` para a pasta de skills global do Claude:
```bash
# Linux/macOS
cp -r ajeito ~/.claude/skills/ajeito

# Windows (PowerShell)
Copy-Item -Path ".\ajeito" -Destination "$HOME\.claude\skills\ajeito" -Recurse -Force
```

### No Google Antigravity / Gemini CLI
Coloque a pasta dentro de `.agent/skills/ajeito` no seu projeto ou na sua pasta global de skills (`~/.gemini/antigravity/skills/ajeito`).

---

## 🛡️ Licença

MIT
