# Brag Plan: Ajeito

## 9-Question Rubric

1. **What is the app?**  
   O **Ajeito** é uma Agent Skill autocontida (Node ≥ 18, zero dependências de runtime) que injeta um canvas visual interativo estilo Figma diretamente no `localhost` do seu app e grava as alterações visuais no código-fonte.

2. **What is the funniest or most impressive claim?**  
   Você literalmente diz **"bora ajeitar"**, arrasta caixas e cores direto no navegador com validação WCAG 2.1 ao vivo e clica em **Ajeitar Código** para o agente aplicar o diff JSX/Tailwind no seu editor — sem extensão do Chrome, sem DevTools e sem copiar e colar prompts gigantes.

3. **What is the visual hook?**  
   A caixa de seleção azul do Ajeito (`#3B82F6`) com 8 alças brancas, réguas de distância vermelhas estilo Figma (`#F43F5E`), o Floating HUD com pílulas de Design Atômico (`MOLECULE`), seletor de escopo que muda o canvas de cor (`Esta tela` azul → `Comp. Base` violeta → `DS + Docs` esmeralda) e o badge WCAG passando de `FAIL 2.8:1` para `AAA 11.4:1` ao vivo.

4. **What should be shown from the actual UI?**  
   O fluxo real do canvas em `localhost`: o prompt do agente recebendo `"bora ajeitar"`, o card selecionado com alças de redimensionamento e réguas, o Floating HUD Inspector com scrubbers (`P`/`R`) + seletor de escopo + badge WCAG, e o painel Dev Mode gerando o diff JSX aplicado em `HeroCard.tsx:42`.

5. **What is the shortest satisfying video?**  
   20 segundos (`1920×1080`, 30fps) — Hook (3.5s) → Manipulação no Canvas (5.0s) → Escopo & WCAG no HUD (4.7s) → Ajeitar Código & Diff JSX (3.8s) → Lockup Final (3.0s).

6. **What tone fits best?**  
   - **Tone preset:** `polished`  
   - **Creative direction:** Filme de lançamento técnico e preciso — precisão de ferramenta nativa estilo Figma UI3 / Linear com o calor direto de `"bora ajeitar"`.

7. **What should the audio feel like?**  
   Base musical limpa e ritmada (`happy-beats-business-moves-vol-11-by-ende-dot-app.mp3`, 114.84 BPM), com cliques de teclado reais na digitação de `"bora ajeitar"`, cliques táteis de baixo risco nos seletores de escopo e um sino suave no lockup final.

8. **What should the share caption say?**  
   Diga "bora ajeitar", ajuste padding, raio e contraste WCAG direto no localhost e clique em Ajeitar Código para gravar o diff no seu editor. Figma no Localhost — zero dependências de runtime, compatível com React, Vue, Next.js e Vite.

9. **What's the user flow worth showing?**  
   `Entry` (`"bora ajeitar"` → canvas ativo em `localhost`) → `Key action` (selecionar card, ajustar padding/radius com réguas `#F43F5E`, trocar escopo para `Comp. Base` e corrigir contraste WCAG) → `Result` (clicar **Ajeitar Código** e ver o diff Tailwind aplicado no `.tsx`).

---

## Format & Specs
- **Format:** `landscape` (`1920×1080`, 30fps)
- **Duration:** `20s` (5 cenas)
- **Voiceover:** Desativado (`--voice` não solicitado)
- **Language:** Português (pt-BR)

## Share copy (draft)
Diga "bora ajeitar", ajuste layout e contraste WCAG direto no navegador e clique em Ajeitar Código para aplicar o diff no seu código-fonte.

## Audio direction
- **Role:** Warm, clean rhythmic bed with tactile UI & keyboard accents
- **Music:** `happy-beats-business-moves-vol-11-by-ende-dot-app.mp3` (Sascha Ende, CC BY 4.0)
- **Music treatment:** Starts at `0s`, `data-volume="0.34"`, subtle fade-in `0.3s`, gentle fade-out over the final `1.5s` (`18.5s → 20.0s`) so the final chime rings cleanly.
- **Music cue guidance:**
  - Preset: `happy-beats-business-moves-vol-11-by-ende-dot-app.music-cues.json` (114.84 BPM)
  - Strong cues in window: `1.60s` (1.00), `3.70s` (1.00), `5.80s` (1.00), `8.96s` (1.00), `12.65s` (1.00), `17.91s` (1.00)
  - Beat-grid windows for sequential events: `9.50s`, `10.01s`, `10.54s` (scope cycle) and `13.70s`, `14.22s`, `14.76s` (diff lines).
- **Audio-reactive treatment:** Subtle; use extracted RMS/bass/treble energy (or fallback smooth envelope if extraction unavailable) to gently breathe the ambient background radial glow and selected card halo. No waveform or equalizer graphics.
- **SFX posture:** Moderate, low/medium high-frequency risk only (`keyboard/keypress-001..012.wav`, `interface/click_003.ogg`, `interface/switch_007.ogg`, `impact/impactSoft_medium_001.ogg`, `impact/impactBell_heavy_000.ogg`).
- **Audio-coupled moments:** Typed `"bora ajeitar"` keystrokes, bounding box snap at `3.70s`, scope switches in Scene 3, "Ajeitar Código" click + JSX diff lines in Scene 4, final logo chime at `17.91s`.
- **Restraint rule:** No high-frequency bright casino fanfare, no constant clicking during holds, no audio overlapping speech (no VO).

## Storyboard

### Scene 1 — Hook: "bora ajeitar" — 3.5s (`0.0s → 3.5s`)
- **Visual:** Dark void `#0B0C10` com grid sutil. Barra de comando do agente no centro. O texto `"bora ajeitar"` é digitado caractere a caractere. Em `1.60s` (`// beat-locked`), o status `✓ Canvas ativo em localhost:3000` surge e a headline **"Figma no Localhost."** entra com blur-in e segura firme para leitura.
- **Sequential/interaction:** Yes — digitação simulada caractere por caractere (`0.35s → 1.45s`), depois reveal do status e headline.
- **Audio intent:** Cliques táteis de teclado seguidos de confirmação limpa no beat `1.60s`.
- **Audio-coupled idea:** `keyboard/keypress-001..012.wav` nos caracteres + `impactSoft_medium_001.ogg` em `1.60s`.
- **Transition mood:** Whip / morph → Scene 2 (`3.5s`).

### Scene 2 — Live Canvas Manipulation — 5.0s (`3.5s → 8.5s`)
- **Visual:** Janela limpa de app em `http://localhost:3000/checkout` mostrando um `PricingCard` (`R$ 149/mês`, botão `Assinar agora`). Cursor simulado move-se até o card e clica em `4.23s`; imediatamente a caixa de seleção azul Ajeito (`#3B82F6`) com 8 alças brancas envolve o card. Em `5.80s` (`// beat-locked`), a alça lateral/padding é puxada: as réguas tracejadas vermelhas (`#F43F5E`) exibem `16px → 24px` e o dim-pill `384 × 248` em `JetBrains Mono` atualiza ao vivo.
- **Sequential/interaction:** Yes — movimento do cursor → clique de seleção → arraste suave alterando padding/radius com réguas dinâmicas.
- **Audio intent:** Clique preciso na seleção e som macio na confirmação do ajuste.
- **Audio-coupled idea:** `interface/click_003.ogg` no clique, `ui/rollover2.ogg` sutil ao completar o ajuste em `5.80s`.
- **Transition mood:** Clean slide-in do HUD → Scene 3 (`8.5s`).

### Scene 3 — Floating HUD: Escopo & WCAG 2.1 — 4.7s (`8.5s → 13.2s`)
- **Visual:** O Floating HUD Inspector do Ajeito (`#1E1E1E`, badge `MOLECULE`, `Card.tsx:42`) desliza ao lado do card. O seletor de escopo alterna nos beats consecutivos (`// beat-grid`): `Esta tela` (`#3B82F6` em `9.50s`) → `Comp. Base` (`#8B5CF6` em `10.01s`) → `DS + Docs` (`#22C55E` em `10.54s`), mudando a cor da borda do HUD e da seleção ao vivo. Em seguida, o controle de contraste WCAG corrige `FAIL 2.8:1` → `AAA 11.4:1` em 1 clique (`11.60s`).
- **Sequential/interaction:** Yes — alternância sequencial das 3 pílulas de escopo + clique no botão de contraste WCAG.
- **Audio intent:** Ticks limpos em cada troca de escopo e toque de confirmação positiva na aprovação WCAG.
- **Audio-coupled idea:** `interface/switch_007.ogg` / `interface/click_005.ogg` nos beats `9.50s / 10.01s / 10.54s` e `interface/bong_001.ogg` na correção WCAG.
- **Transition mood:** Zoom/carry para o botão `Ajeitar Código` → Scene 4 (`13.2s`).

### Scene 4 — Entrega Fast-Path & Diff JSX — 3.8s (`13.2s → 17.0s`)
- **Visual:** Cursor clica em **"✨ Ajeitar Código (3)"** na TopBar em `13.60s`. Abre o painel **Dev Mode** com o arquivo real `src/components/HeroCard.tsx:42` exibindo o diff em sequência (`// beat-grid` em `14.22s` e `14.76s`):
  - `- className="p-4 rounded-lg bg-slate-800"`
  - `+ className="p-6 rounded-2xl bg-blue-600"`
  Selo abaixo: `Zero deps · React · Vue · Next · Vite`.
- **Sequential/interaction:** Yes — clique no botão principal seguido de aparição linha a linha do diff.
- **Audio intent:** Clique firme seguido de revelação limpa de código.
- **Audio-coupled idea:** `ui/click2.ogg` no clique + `impactSoft_medium_004.ogg` na confirmação do diff.
- **Transition mood:** Blur swap limpo → Scene 5 (`17.0s`).

### Scene 5 — Brand Outro — 3.0s (`17.0s → 20.0s`)
- **Visual:** Fundo void `#0B0C10` com glow azul-violeta sutil. O logotipo oficial **Ajeito** (`assets/brand/logo-mark.svg` + wordmark `ajeito`) entra com precisão (`// beat-locked` em `17.91s`), acompanhado da tagline **"Figma no Localhost."** e do comando `npx ajeito install`, mantendo 2s inteiros de leitura estável até `20.0s`.
- **Sequential/interaction:** None (entrada única limpa + hold estável).
- **Audio intent:** Sino grave limpo (`impactBell_heavy_000.ogg`) no impacto do logo em `17.91s` enquanto a música faz fade-out suave.
- **Audio-coupled idea:** `impactBell_heavy_000.ogg` em `17.91s`.

**Music mood for this video:** upbeat (clean modern tech pulse)  
**Audio summary:** Pulso rítmico limpo em 114.84 BPM conduzindo cliques reais de teclado, micro-interações táteis de HUD e um sino de fechamento na marca Ajeito.
