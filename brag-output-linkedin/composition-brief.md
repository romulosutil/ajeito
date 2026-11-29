# Hyperframes Composition Brief: Ajeito (LinkedIn Square 1:1)

## Objective
Create a 20-second LinkedIn-native `1080×1080` square launch video for **Ajeito** ("Figma no Localhost.").

## Output
- Composition directory: `brag-output-linkedin/composition/`
- Rendered video: `brag-output-linkedin/brag.mp4`
- Format: `square` — `1080x1080` at `30fps`
- Duration: `20s`

## Source Material
- Project root: `c:\Users\sutil\dev\Pessoal\skills\ajeito`
- Product name: **Ajeito**
- Tagline: **Figma no Localhost.**
- Verbatim copy: `bora ajeitar`, `Figma no Localhost.`, `Ajeitar Código`, `Esta tela` / `Comp. Base` / `DS + Docs`, `npx ajeito install`

## Creative Direction
- Tone preset: `polished` (mobile-first LinkedIn clarity: stacked vertical compositions inside `1080×1080`, `>= 28px` reading typography, mute-friendly visual labels).
- Strict sRGB hex palette (`#0B0C10`, `#14161D`, `#1E1E1E`, `#3B82F6` / `#1D4ED8`, `#8B5CF6` / `#6D28D9`, `#22C55E` / `#15803D`, `#F43F5E` / `#BE123C`), zero `oklch()`.

## Storyboard Summary
1. Hook (`0.0–3.5s`) — `"bora ajeitar"` typed → `✓ Canvas ativo em http://localhost:3000` → `Figma no Localhost.`
2. Canvas (`3.5–8.5s`) — `PricingCard` selected → 8 handles + `#F43F5E` distance ruler `16px → 24px` (`// beat-locked: 5.80s`)
3. HUD (`8.5–13.2s`) — Stacked HUD: scope cycle (`// beat-grid: 9.50s, 10.01s, 10.54s`) + WCAG fix `FAIL 2.8:1 → AAA 11.4:1` (`11.60s`)
4. Diff (`13.2–17.0s`) — Click `Ajeitar Código (3)` → Dev Mode JSX diff (`HeroCard.tsx:42`)
5. Outro (`17.0–20.0s`) — Official logo + `ajeito` + `Figma no Localhost.` + `npx ajeito install` (`// beat-locked: 17.91s`)

## Audio
- Music: `assets/music/happy-beats-business-moves-vol-11-by-ende-dot-app.mp3`
- Pre-extracted audio data: `assets/audio-data.json`
- SFX: low/medium HF-risk files copied under `assets/sfx/`.
