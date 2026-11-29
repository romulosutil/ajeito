# Hyperframes Composition Brief: Ajeito

## Objective
Create a 20-second polished launch-style brag video for **Ajeito** ("Figma no Localhost.").

## Output
- Composition directory: `brag-output/composition/`
- Rendered video: `brag-output/brag.mp4`
- Format: `landscape` — `1920x1080` at `30fps`
- Duration: `20s`

## Source Material
- Project root: `c:\Users\sutil\dev\Pessoal\skills\ajeito`
- Primary files read: `README.md`, `SKILL.md`, `src-canvas/ui/shadow-host/styles-base.ts`, `docs/brand-guidelines.md`
- Product name: **Ajeito**
- Tagline / strongest claim: **Figma no Localhost.**
- Key UI or visual moment to recreate: Selected UI card in `localhost:3000` with Ajeito bounding box, 8 resize handles, `#F43F5E` distance rulers, Floating HUD Inspector (`MOLECULE` badge, scope cascade `Esta tela` / `Comp. Base` / `DS + Docs`, live WCAG 2.1 `AAA 11.4:1`), and Dev Mode JSX diff (`HeroCard.tsx:42`).
- Copy that must appear verbatim:
  - `bora ajeitar`
  - `Figma no Localhost.`
  - `Ajeitar Código`
  - `Esta tela` / `Comp. Base` / `DS + Docs`
  - `npx ajeito install`

## Creative Direction
- Tone preset: `polished`
- Creative direction: Crisp developer-tool launch film — Figma UI3 / Linear precision meets the direct warmth of `"bora ajeitar"`.
- Interpretation: Confident pacing with snappy entrances (`expo.out` / `power4.out`) and generous settled reading holds; zero generic SaaS fluff; real UI states and exact Tailwind diff copy.
- Angle: Show the entire loop in 20 seconds — from saying `"bora ajeitar"` to manipulating a live component in `localhost`, choosing cascade scope + WCAG auto-fix, and clicking `Ajeitar Código` to emit a clean JSX diff.
- Hook: Terminal/agent prompt bar typing `"bora ajeitar"` → snaps into `Figma no Localhost.`
- Outro / punchline: Official **Ajeito** vector mark (`assets/brand/logo-mark.svg`) + `Figma no Localhost.` + `npx ajeito install`.
- Avoid:
  - Generic SaaS language
  - Abstract filler visuals
  - Unrelated visual redesign
  - `oklch()` CSS colors (use strict sRGB hex/rgb so `hyperframes check` audits 100% of text contrast)

## Visual Identity
- Background: `#0B0C10` (Void Canvas) and `#1E1E1E` (Inspector Surface), `#14161D` (Card/Browser stage)
- Text: `#F2F2F2` (Primary), `#B3B3B3` (Secondary), `#8C8C8C` (Tertiary)
- Accent: `#3B82F6` (Ajeito Blue / Esta tela), `#8B5CF6` (Component Violet / Comp. Base), `#22C55E` (Emerald DS / WCAG Pass), `#F43F5E` (Figma Measure Rose)
- Display font: `Inter` / `Montserrat` (bundled in Hyperframes; JetBrains Mono for tabular metrics & diffs)
- Body font: `Inter`
- Visual references from the project: `src-canvas/ui/shadow-host/styles-base.ts`, `assets/brand/logo-mark.svg`, `assets/brand/01-hero-banner.png`

## Storyboard
Use the storyboard in `brag-output/brag-plan.md` as the creative contract.

Scene summary:
1. Hook: `"bora ajeitar"` — `3.5s` (`0.0s → 3.5s`) — Typed prompt → `✓ Canvas ativo em localhost:3000` → `Figma no Localhost.`
2. Live Canvas Manipulation — `5.0s` (`3.5s → 8.5s`) — Cursor selects `PricingCard` → 8 handles + `#F43F5E` distance rulers animate `16px → 24px` padding & radius.
3. Floating HUD: Escopo & WCAG 2.1 — `4.7s` (`8.5s → 13.2s`) — HUD slides in; scope cycles `Esta tela` → `Comp. Base` → `DS + Docs` on beat grid; WCAG badge flips `FAIL 2.8:1 → AAA 11.4:1`.
4. Entrega Fast-Path & Diff JSX — `3.8s` (`13.2s → 17.0s`) — Click `Ajeitar Código (3)` → Dev Mode shows `- p-4 rounded-lg` / `+ p-6 rounded-2xl bg-blue-600` at `HeroCard.tsx:42`.
5. Brand Outro — `3.0s` (`17.0s → 20.0s`) — Ajeito logo lockup + `Figma no Localhost.` + `npx ajeito install`.

## Audio
- Audio role: Warm, clean rhythmic bed with tactile UI & keyboard accents
- Audio arc: Keypresses build into the `1.60s` reveal, rhythmic bed supports canvas & HUD interaction, clean bell chimes on the `17.91s` outro lockup as music fades out.
- Music: `assets/music/happy-beats-business-moves-vol-11-by-ende-dot-app.mp3`
- Music treatment: Starts at `0s`, `data-volume="0.34"`, `data-fade-in="0.3"`, `data-fade-out="1.4"` (clean exit at 20s).
- Music cue guidance: `happy-beats-business-moves-vol-11-by-ende-dot-app.music-cues.json` (114.84 BPM). Major strong cues at `1.60s`, `5.80s`, `17.91s`; sequential beat grid at `9.50s`, `10.01s`, `10.54s`, `14.22s`, `14.76s`.
- Audio-reactive treatment: Subtle; modulate background ambient glow opacity/scale and card border halo using extracted RMS/bass data (fallback to clean rhythmic pulse if `audio-data.json` extraction is unavailable). No waveform/equalizer visuals.
- Audio-coupled moments:
  - Scene 1 (`0.35s–1.45s`) — Randomized keyboard keypresses (`keypress-001..012.wav`)
  - Scene 1 (`1.60s`) — Reveal accent (`impactSoft_medium_001.ogg`, `// beat-locked`)
  - Scene 2 (`4.23s`, `5.80s`) — Selection click (`click_003.ogg`) + adjustment confirm (`rollover2.ogg`, `// beat-locked`)
  - Scene 3 (`9.50s`, `10.01s`, `10.54s`, `11.60s`) — Scope switches (`switch_007.ogg`, `click_005.ogg`, `// beat-grid`) + WCAG pass (`bong_001.ogg`)
  - Scene 4 (`13.60s`, `14.22s`) — Click `Ajeitar Código` (`click2.ogg`) + diff confirm (`impactSoft_medium_004.ogg`)
  - Scene 5 (`17.91s`) — Logo payoff chime (`impactBell_heavy_000.ogg`, `// beat-locked`)
- SFX selection guidance: Low/medium HF-risk files only per `sfx-analysis.md`.
- Audio files: Placed under `brag-output/composition/assets/`.

## Hyperframes Instructions
- Follow Hyperframes composition contract (`compositions/scene-*.html` inside `<template>`, `#root`, `window.__timelines[id]`, `fromTo()` tweens only, `data-start` + `data-duration`, every `<audio>` has an `id`, relative `assets/...` paths).
- Use bundled fonts (`Inter`, `JetBrains Mono`, `Montserrat`) so no external font fails offline or lint.
- Run `npx hyperframes check` inside `brag-output/composition/` until 0 errors and full text contrast coverage.
