# Brag Plan: Ajeito (LinkedIn Square 1:1)

## 9-Question Rubric
1. **What is the app?** O **Ajeito** é uma Agent Skill autocontida (`Node >= 18`, zero dependências de runtime) que injeta um canvas visual estilo Figma direto no `localhost` do seu app e grava o diff no código-fonte.
2. **What is the funniest or most impressive claim?** Dizer `"bora ajeitar"`, arrastar caixas e corrigir contraste WCAG 2.1 ao vivo no navegador e clicar em **Ajeitar Código** para gravar o diff no editor — sem extensão do Chrome, sem DevTools e sem colar prompts gigantes.
3. **What is the visual hook?** Caixa de seleção `#3B82F6` com 8 alças brancas, réguas `#F43F5E`, Floating HUD (`MOLECULE`), alternância de escopo (`Esta tela` → `Comp. Base` → `DS + Docs`) e badge WCAG (`FAIL 2.8:1 → AAA 11.4:1`).
4. **What should be shown from the actual UI?** Fluxo completo em `1080×1080` legível no mobile sem áudio: prompt `"bora ajeitar"` → card `PricingCard` com alças + régua `24px` → Floating HUD com escopo + WCAG → clique em **Ajeitar Código** + diff JSX (`HeroCard.tsx:42`).
5. **What is the shortest satisfying video?** 20 segundos (`1080×1080`, 30fps, 5 cenas).
6. **What tone fits best?** `polished` — preciso, direto e legível no feed mobile do LinkedIn.
7. **What should the audio feel like?** Base musical `happy-beats-business-moves-vol-11-by-ende-dot-app.mp3` (`114.84 BPM`), digitação mecânica real e SFX táteis alinhados aos beats (`1.60s`, `4.23s`, `5.80s`, `9.50s..10.54s`, `14.22s..14.76s`, `17.91s`).
8. **What should the share caption say?** Diga "bora ajeitar", ajuste layout e contraste WCAG direto no localhost e clique em Ajeitar Código para gravar o diff no seu editor.
9. **What's the user flow worth showing?** `"bora ajeitar"` → selecionar e redimensionar no canvas → trocar escopo e corrigir WCAG no HUD → clicar `Ajeitar Código` → diff validado por AST.

## Format & Specs
- **Format:** `square` (`1080×1080`, 30fps) — otimizado para LinkedIn feed mobile e desktop
- **Duration:** `20s` (5 cenas)
- **Voiceover:** Desativado

## Audio direction
- **Music:** `happy-beats-business-moves-vol-11-by-ende-dot-app.mp3` (`114.84 BPM`, `data-volume="0.34"`, fade-in `0.3s`, fade-out `1.4s`)
- **Cue guidance:** Strong cues `1.60s`, `5.80s`, `17.91s`; sequential beat grid `9.50s / 10.01s / 10.54s` e `14.22s / 14.76s`.
- **Audio-reactive treatment:** Subtle glow scale/opacity pulse modulated from extracted RMS/bass peaks; no waveforms.

## Storyboard (1080×1080)
- **Scene 1 — Hook (`0.0s → 3.5s`):** Prompt box central digitando `"bora ajeitar"` + beat-locked (`1.60s`) `✓ Canvas ativo em localhost:3000` + título grande empilhado **"Figma no Localhost."**.
- **Scene 2 — Live Canvas (`3.5s → 8.5s`):** Janela quadrada `localhost:3000/checkout`, cursor clica `PricingCard` (`4.23s`), caixa azul `#3B82F6` + 8 alças + régua `24px` (`// beat-locked: 5.80s`).
- **Scene 3 — Floating HUD (`8.5s → 13.2s`):** Layout vertical empilhado (título em cima + HUD largo embaixo), escopos no beat grid (`9.50s / 10.01s / 10.54s`) e flip WCAG `FAIL 2.8:1 → AAA 11.4:1` (`11.60s`).
- **Scene 4 — Fast-Path Diff (`13.2s → 17.0s`):** Clique em **Ajeitar Código (3)** (`13.60s`) + card Dev Mode com diff `HeroCard.tsx:42` em linhas grandes (`>= 28px`) para leitura no celular.
- **Scene 5 — Outro (`17.0s → 20.0s`):** Marca **Ajeito** centralizada (`logo-mark.svg` + `ajeito`), **"Figma no Localhost."**, `npx ajeito install` (`28px`) e `github.com/romulosutil/ajeito`.
