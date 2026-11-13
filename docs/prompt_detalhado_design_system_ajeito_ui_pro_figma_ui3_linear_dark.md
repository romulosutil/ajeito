# 🎨 Prompt de Produção — Demanda 7: "Ajeito UI Pro" (Design System & Refinamento Visual)

> **Como usar este prompt:** Copie o bloco abaixo e cole no seu agente de codificação (Claude Code, Cursor, Gemini) junto com os arquivos `src-canvas/ui/shadow-host.ts`, `src-canvas/ui/floating-hud.ts`, `src-canvas/ui/topbar-bridge.ts`, `src-canvas/ui/selection-overlay.ts` e `scripts/ajeito-canvas.js`.

---

## 📋 Prompt para o Agente de IA

```markdown
Você é um Staff Design Engineer especialista em Developer Tools (com experiência na arquitetura visual do Figma UI3, Linear, Vercel Toolbar e Raycast).

Sua missão é refatorar a camada de interface visual do **Ajeito** (`shadow-host.ts`, `floating-hud.ts`, `topbar-bridge.ts`, `selection-overlay.ts` e sincronizar o bundle IIFE `scripts/ajeito-canvas.js`) para implementar o Design System **"Ajeito UI Pro"**, substituindo todos os emojis por ícones SVG vetoriais inline (14x14px, stroke 1.75px estilo Lucide), introduzindo CSS Custom Properties (`--ajeito-*`), tipografia tabular monoespaçada para números e *Scrubber Inputs* estilo Figma.

---

### 1. Restrições Arquiteturais Inegociáveis (Zero-Dependency & Shadow DOM)
1. **PROIBIDO adicionar dependências externas** (não importe React, Tailwind ou pacotes npm para dentro do `src-canvas/`). Todo o CSS deve continuar 100% encapsulado dentro do `<style>` do `ShadowHost` (`#ajeito-root`).
2. **PROIBIDO quebrar contratos existentes:** Todos os IDs, `data-scope`, `data-list-scope`, `data-prop`, callbacks do `SessionStore` e o envio HTTP `POST http://localhost:4747/apply` devem continuar funcionando exatamente como antes.
3. **Sincronização Obrigatória do Bundle:** Toda alteração feita nos arquivos TypeScript em `src-canvas/ui/` deve ser refletida imediatamente no arquivo executável `scripts/ajeito-canvas.js`.

---

### 2. Tokens Fundamentais do Design System (`--ajeito-*` no `:host`)
Substitua cores hardcoded espalhadas pelo CSS por variáveis semânticas definidas no `:host` do `shadow-host.ts`:

```css
:host {
  /* Surfaces (Dark Glassmorphism estilo Linear / Figma UI3) */
  --ajeito-bg-surface: rgba(13, 17, 23, 0.92);
  --ajeito-bg-elevated: rgba(22, 27, 34, 0.95);
  --ajeito-bg-control: #090d11;
  --ajeito-bg-hover: rgba(255, 255, 255, 0.06);
  --ajeito-bg-active: rgba(56, 189, 248, 0.14);

  /* Borders & Hairlines (Bordas internas sutis de 1px) */
  --ajeito-border-subtle: rgba(255, 255, 255, 0.08);
  --ajeito-border-default: rgba(255, 255, 255, 0.14);
  --ajeito-border-focus: #38bdf8;
  --ajeito-shadow-elevation: 0 20px 45px -10px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.08);

  /* Brand & Accents */
  --ajeito-accent-primary: #2563eb;
  --ajeito-accent-glow: #38bdf8;
  --ajeito-accent-gradient: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%);

  /* Papéis do Design Atômico (Atomic Roles) */
  --ajeito-atom-bg: rgba(59, 130, 246, 0.2);
  --ajeito-atom-fg: #60a5fa;
  --ajeito-molecule-bg: rgba(139, 92, 246, 0.2);
  --ajeito-molecule-fg: #a78bfa;
  --ajeito-organism-bg: rgba(236, 72, 153, 0.2);
  --ajeito-organism-fg: #f472b6;
  --ajeito-page-bg: rgba(16, 185, 129, 0.2);
  --ajeito-page-fg: #34d399;

  /* Tipografia */
  --ajeito-font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  --ajeito-font-mono: 'JetBrains Mono', 'Fira Code', 'SFMono-Regular', Consolas, ui-monospace, monospace;

  /* Raios e Transições */
  --ajeito-radius-sm: 6px;
  --ajeito-radius-md: 8px;
  --ajeito-radius-lg: 12px;
  --ajeito-radius-pill: 9999px;
  --ajeito-ease: cubic-bezier(0.16, 1, 0.3, 1);
}
```
* Aplique `font-variant-numeric: tabular-nums;` e `font-family: var(--ajeito-font-mono);` em todos os inputs numéricos, contadores de pixels (`dim-pill`), réguas de distância e badges de contraste WCAG para que os números nunca "pulem" lateralmente durante o arraste.

---

### 3. Biblioteca de Ícones SVG Vetoriais Inline (Zero Emojis)
Crie um objeto utilitário `AjeitoIcons` com funções que retornam strings `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">` limpas e substitua **todos** os emojis da interface:

| Uso na UI | Emoji Antigo | Novo Ícone SVG Vetorial (`AjeitoIcons`) |
| :--- | :---: | :--- |
| Logo Ajeito na TopBar | `🎨` | `sparkles` ou `layers` em `#38bdf8` |
| Modo Editar vs. Interagir | `✏️` / `👆` | `cursorClick` (seta de seleção) / `hand` (mão de navegação) |
| Fidelidade Grid 8pt vs. Pixel Exato | `🧲` / `🎯` | `magnet` (ímã de snap) / `crosshair` (mira de precisão) |
| Subir Nível Pai | `⬆️` | `cornerLeftUp` (seta subindo hierarquia) |
| Desfazer (Undo) | `↩️` | `rotateCcw` (seta curva de undo) |
| Escopo: Só na Tela | `📍` | `mapPin` / `frame` |
| Escopo: Componente Base | `🧩` | `component` (losango quádruplo estilo Figma Component) |
| Escopo: DS + `DESIGN.md` | `🎨` | `bookOpen` / `palette` |
| Conta-Gotas (`EyeDropper`) | `💧` | `pipette` (conta-gotas vetorial) |
| Flex Row / Col / Center | `↔` / `↕` / `🎯` | `arrowRight` / `arrowDown` / `alignCenter` |
| Status WCAG Pass / Fail | `✅` / `⚠️` | `checkCircle2` / `alertTriangle` |
| Botão Principal "Ajeitar Código" | `✨` | `wand2` / `sparkles` |

---

### 4. Micro-Interação Pro: "Scrubber Inputs" Estilo Figma no `floating-hud.ts`
No Figma e no Linear, o desenvolvedor não precisa apenas digitar no `<input type="number">`: ele pode **clicar e arrastar horizontalmente o rótulo (`label` / ícone) ao lado do input** para aumentar ou diminuir o valor em tempo real!

Implemente o helper `bindScrubberInput` nos campos de **Padding**, **Radius** e **Gap** do `floating-hud.ts`:
1. Cada input numérico deve vir dentro de um container `.ajeito-scrubber-field` contendo um prefixo `.ajeito-scrubber-label` com `cursor: ew-resize` (ex: `P` para Padding, `R` para Radius, `G` para Gap) + o `<input type="number">` + sufixo sutil `px`.
2. Quando o usuário segurar `mousedown` no `.ajeito-scrubber-label` e mover o mouse horizontalmente (`mousemove`):
   * Se `designFidelity === 'snap-to-system'` e `Shift` **não** estiver pressionado, varie em degraus do Grid (`4px` para Padding/Gap, `2px` para Radius).
   * Se `Shift` estiver pressionado ou `designFidelity === 'exact-pixel'`, varie de `1px` em `1px` e marque `exactValueRequested: true`.
   * Atualize o valor do input, aplique no DOM via `store.recordStyleChange` e sincronize o overlay a 60fps.

---

### 5. Refinamento dos Componentes Visuais

#### A. TopBar (`topbar-bridge.ts`)
* Transforme a TopBar em uma **cápsula flutuante dividida por separadores verticais sutis** (`.ajeito-divider { width: 1px; height: 18px; background: var(--ajeito-border-subtle); }`).
* Agrupe o **Modo (`Editar` | `Interagir`)** e a **Fidelidade (`Grid 8pt` | `Pixel Exato`)** como *pills* com indicador luminoso de estado ativo (ponto verde `#10b981` quando em modo de edição, roxo `#8b5cf6` quando em modo componente global).
* O botão **`Ajeitar Código`** deve exibir um badge contador em fonte mono (`background: rgba(255,255,255,0.18); padding: 1px 6px; border-radius: 999px`) e entrar em estado de *shimmer/pulse* sutil quando houver modificações pendentes (`modCount > 0`).

#### B. Floating HUD (`floating-hud.ts`)
* **Cabeçalho estilo Inspector do Figma:** Mostra a pílula colorida do papel atômico (`ATOM`, `MOLECULE`, `ORGANISM`, `PAGE`) com cores semânticas suaves (fundo translúcido + texto vibrante), o nome do componente em destaque e o nome do arquivo em fonte monoespaçada truncada com tooltip do caminho completo (`src/components/ui/button.tsx:18`).
* **Seletor de Escopo (`targetScope`) com Feedback Visual de Impacto:**
  * Quando o usuário selecionar **`Comp. Base`** (`component-definition`), a borda superior do HUD muda sutilmente para **Violeta (`#8b5cf6`)** (a mesma cor que o Figma usa para Main Components!) para deixar visualmente óbvio que ele está editando o componente mestre.
  * Quando selecionar **`DS + Docs`** (`design-system-and-docs`), a borda superior muda para **Esmeralda (`#10b981`)**.
  * Quando estiver em **`Só na Tela`** (`instance-only`), mantém o **Azul (`#38bdf8`)** padrão de instância.
* **Color Swatches Profissionais:** Em vez do `<input type="color">` nativo feio do navegador exposto diretamente, crie uma bolinha/quadrado `.ajeito-swatch-preview` de `16x16px` com borda interna de `1px solid rgba(255,255,255,0.25)` (que abre o `<input type="color" style="opacity:0;position:absolute">` ao clicar) acompanhada do código Hex em fonte monoespaçada (`#0F172A`).

#### C. Caixa de Seleção & Gizmos (`selection-overlay.ts` & `gizmo-handles.ts`)
* Mude a cor da caixa de seleção (`.ajeito-select-box`) dinamicamente conforme o `targetScope` do elemento selecionado:
  * **Azul (`#2563eb`)** para `instance-only` (Instância na tela).
  * **Violeta (`#8b5cf6` — Cor de Componente Mestre do Figma)** para `component-definition` ou `design-system-and-docs`! Assim o desenvolvedor bate o olho na página e sabe na hora se aquele ajuste é local ou global no Design System.

---

### 6. Entregáveis Esperados
Gere o código completo e atualizado dos seguintes arquivos:
1. `src-canvas/ui/shadow-host.ts` (com todos os tokens `--ajeito-*` e estilos refinados)
2. `src-canvas/ui/selection-overlay.ts` (com cor dinâmica Azul vs. Violeta estilo Figma Main Component e ícones SVG)
3. `src-canvas/ui/floating-hud.ts` (com `AjeitoIcons`, *Scrubber Inputs*, Swatches Hex em mono e borda temática por escopo)
4. `src-canvas/ui/topbar-bridge.ts` (com separadores verticais, ícones SVG e botão primário refinado)
5. `scripts/ajeito-canvas.js` (bundle IIFE completo, atualizado e pronto para rodar no navegador)
```