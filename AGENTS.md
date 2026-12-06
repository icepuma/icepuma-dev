# icepuma.dev

The personal site of Stefan Ruzitschka (Principal Software Engineer, Dataciders SE), built with Astro, TypeScript and Tailwind CSS v4. The direction is "Dispatch after Dark": a PC-98-style pixel-art room in Berlin-Spandau at night, with Eiswerder across the Havel through the window. The monitor keeps running, the light follows the Berlin clock, Hedi the Labrador sleeps on the rug, and seven secrets are hidden in the room. See `DESIGN.md` and `PRODUCT.md`.

## Key Files

### Components
- `src/components/Scene.astro` - The stage: room, per-phase views, LEDs, beacon, monitor canvas, Hedi sprites, hotspots
- `src/components/Window.astro` - A section drawn as a window (title bar, Japanese sub-label, body)
- `src/components/Nav.astro` - Function-key bar; the secrets counter sits outside the `<nav>`

### Layouts and pages
- `src/layouts/MinimalLayout.astro` - Fonts, metadata, OG card, live region for announcements
- `src/pages/index.astro` - Dialogue box and the sections: projects, talks, about, stack, social
- `src/pages/secrets.astro` - Hints, spoilers and a public trigger for every secret
- `src/pages/404.astro` - "Bad end"; also a secret

### Utilities
- `src/utils/scene.ts` - Wires the scene: clock, phases, dialogue, pause, hotspots, eggs, counter
- `src/utils/monitor.ts` - Monitor programs as pure frames, and the canvas player
- `src/utils/secrets.ts` - The secrets, storage, the key-sequence detector, Morse timings (pure)
- `src/utils/stage.ts` - Integer-scale fit and crop for the stage
- `src/utils/schedule.ts` - Berlin clock and `scenePhase` (pure)

### Data and art
- `src/content/projects/*.md` - Six projects (name, url, order)
- `src/content/talks/talks.yaml` - Talks
- `src/content/stack/stack.yaml` - Seven categories, 21 tools
- `src/content/socials/links.yaml` - Four social links
- `public/scene/` - room.png (panes cut out), view-{night,dusk,day}.png, hedi-{sleep,awake,sit}.png
- `public/og.png` - Social card, the night scene at 2x

### Styling
- `src/styles/tokens.css` - The night palette, tagged for the contrast test
- `src/styles/global.css` - Base, stage, dialogue, windows, f-keys, secrets, motion

## Commands

```bash
bun run dev
bun run build   # lint, format, astro check, tsc for tests, build
bun test        # run after the build; content tests read dist/
```

Building inside a worktree nested in another checkout fails while Astro loads its config (vitejs/vite#23672). Build from a copy outside the checkout until oxc-resolver 11.25.0 lands.

## Conventions

- Use tabs for indentation
- Run `bun run build` before committing
- Change colours only in `tokens.css`; `tests/contrast.test.ts` measures them
- Place overlays in art pixels on the 418 by 187 stage; keep art at integer scale with `image-rendering: pixelated`
- Set DotGothic16 only at 16, 32 or 48px
- Every secret needs a hint and a public trigger in `SECRETS`; no single-key shortcuts
- Keep the content-test hooks: `project-row`, `stack-link`, `social-row`, `data-hotspot`, `data-clock`, `data-pause`, bare `<h3>` and `<dt>`, nothing hidden inside `<nav>`
- Utilities must not touch the DOM at import time
- Never invent biography; never play sound
- Keep components small; prefer Astro components for static content
