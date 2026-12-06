# Design System: icepuma.dev

## Overview

"Dispatch after Dark". The page opens on one pixel-art scene: a room in Berlin-Spandau at night, Eiswerder across the Havel through the window, a monitor that keeps running, a rack with blinking lamps, and Hedi asleep on the rug. Under it, a visual-novel dialogue box introduces Stefan and narrates the room. The sections below are PC-98 windows, and a function-key bar runs along the bottom. It is always a little after dark here: there is one dark palette and no theme switch.

## The scene

- Native stage of 418 by 187 art pixels (`src/utils/stage.ts`), shown at a whole number of device pixels per art pixel. On narrow screens it goes one size up and crops around a focus point between the desk and the rug.
- Layers (`src/components/Scene.astro`, art in `public/scene/`):
  - The room, with its window panes cut out.
  - Behind the panes, one view per phase: night, dusk, day.
  - Rack LEDs and the river's navigation light, drawn in CSS.
  - The monitor, a 28 by 26 canvas.
  - Three Hedi sprites: sleep, awake, sit.
  - A stepped radial shade for 03:00.
- Phases follow Berlin's hour (`scenePhase` in `src/utils/schedule.ts`): day 07–16, dusk 05–06 and 17–19, deep at 03, night the rest of the time. `?hour=` previews a phase.
- The monitor (`src/utils/monitor.ts`) draws pure, indexed frames at 8 fps. Its programs: code, uptime, boot (intar starting VMs) and a paw print. Two more are reserved for 03:00 (stars) and for the incident (alarm).
- `image-rendering: pixelated` on every layer. Never scale art by a fraction in CSS.

## Colors

The palette is in `src/styles/palette.ts`. `panda.config.ts` turns it into colour tokens, and the contrast test measures it.

- Grounds: `ground`, `panel`, `panelRaised`.
- Text: `text`, `muted`, `faint`.
- Signals:
  - `link` (pink): names and links.
  - `cyan`: categories and topics.
  - `amber`: focus, hover, the clock and the f-key numbers.
  - `green`: found secrets.
  - `red`: the incident and the navigation light.
- Every text colour meets 4.5:1 on every ground.

## Typography

- DotGothic16 (`--font-dot`, class `.dot`) for the interface: names, labels, keys and headings. It is drawn on a 16-dot grid, so set it only at 16, 32 or 48px, without smoothing.
- Atkinson Hyperlegible Next (`--font-read`) for everything you read.
- Japanese sub-labels (作品, 講演, 人物, 道具, 連絡) are decoration: `lang="ja"` and `aria-hidden`.

## Components

- **Dialogue box**: the h1 nameplate, the lede, the topic list, two calls to action (How I can help, Message me on LinkedIn), and a typed line (`[data-dialogue]`) whose full text sits in a screen-reader copy. It also holds the pause key.
- **Window** (`Window.astro`): a title bar with h2, the Japanese label and three boxes, then the body.
- **Save slots**: projects as numbered slots; on hover a ▶ appears.
- **Chapter**: a talk, with its date and event on the left.
- **Party** (`dl`): class, guild, base, party member.
- **Function keys** (`Nav.astro`): f·1 to f·6. The key for the section on screen lights amber. Phones show the words only and scroll sideways with a fade; numbers appear from 640px and Japanese labels from 1280px.
- **Keys** (`key` recipe): a raised plate with a two-pixel rule; the `primary` tone is solid amber, at most one or two per screen.
- **Cards** (`card` recipe): framed boxes inside windows; `interactive` lights amber on hover and focus.

## Secrets

`src/utils/secrets.ts` lists them; `src/utils/scene.ts` wires them. There are seven:

- The monitor changes channel.
- Hedi wakes.
- The navigation light flashes HEDI in Morse.
- ↑↑↓↓←→←→ runs an incident drill.
- The room is different at 03:00.
- `hedi()` in the console.
- The 404 page.

Finds are stored in localStorage and announced politely. There is no list of them on the site; `?egg=<id>` replays one.

## Motion

Stepped, never eased: LEDs, the beacon, the snore, the typing, the ▼ prompt. The pause key and `prefers-reduced-motion` stop all of it, including the monitor, which also stops when off screen or in a hidden tab.

## Do's and Don'ts

- Do place overlays in art pixels on the stage.
- Do keep content readable without JavaScript.
- Do add an `?egg=` replay for any new secret.
- Don't use raw hex outside `palette.ts`.
- Don't set DotGothic16 at in-between sizes.
- Don't invent biography or readings.
- Don't add sound.
