# icepuma.dev

Personal website. Astro, Panda CSS, Cloudflare Workers.

```bash
bun install
bun run dev
bun run build
bun run preview
bun run deploy
```

Run `bun run build && bun test` to check the build, colour contrast, the
Berlin clock and scene phases, stage scaling, the monitor's frames, the
secrets, and the built pages. The content tests read `dist/`.

## Adding content

- **Project**: add `src/content/projects/<slug>.md` with `name`, `url` and
  `order` (lower comes first); the body is the one-line description.
- **Talk, video, course, stream…**: add an entry to
  `src/content/talks/talks.yaml`. `kind` is one of talk, workshop, video,
  stream, course, podcast or article (default talk); `event` is the conference
  or channel; `place` and `cta` (link text) are optional. Newest first.
- **Stack tool**: add `- name: …` and `url: …` under a category in
  `src/content/stack/stack.yaml`.
- **Social link**: add an entry to `src/content/socials/links.yaml`.
- **Section**: add it to `src/sections.ts`, then a `<Window id="…">` in
  `src/pages/index.astro`; the function key appears on its own.

Then run `bun run build && bun test`.

See [DESIGN.md](DESIGN.md) for the scene, palette, type and secrets.
