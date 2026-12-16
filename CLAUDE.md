# FretNoesis

Static, backend-free SvelteKit app that shows scales, chords and arpeggios on a proportional guitar fretboard. The full design is in `FRETNOESIS_PLAN.md` (Hungarian).

## Commands

- `pnpm dev`: dev server
- `pnpm lint`: Prettier check + ESLint
- `pnpm check`: svelte-check (types, including `.svelte` files)
- `pnpm test`: Vitest unit tests (`src/**/*.test.ts`)
- `pnpm test:e2e`: Playwright smoke tests (`e2e/*.e2e.ts`, builds and previews first)
- `pnpm build`: static site into `build/`
- `pnpm format`: Prettier write

All of lint, check, test and build must pass before a commit.

CI (`.github/workflows/ci.yml`) runs the checks on every push. Deploys are separate: Cloudflare Workers Builds is connected to the repo and runs `pnpm run build` + `npx wrangler deploy` on every push (`wrangler.jsonc`: static assets from `build/`). `main` is production at https://fretlore.blanar-levente.workers.dev, other branches get preview URLs via `wrangler preview` (needs the `previews` block in `wrangler.jsonc`).

## Rules

- `src/lib/theory` is pure TypeScript: no imports from Svelte, SvelteKit or the UI folders. ESLint enforces this.
- Internal math uses pitch classes (0–11); displayed note names come from `tonal` so spelling follows the scale or chord (G# in A harmonic minor, not Ab).
- UI follows `DESIGN_SYSTEM.md` ("Midnight Amber", reference image in `docs/design-reference.webp`); it replaces the "Esti stúdió" palette and fonts in `FRETNOESIS_PLAN.md`. Every color, font and spacing value comes from `src/lib/styles/tokens.css`. Amber means tonic/selection only.
- SvelteKit 3: config lives in `vite.config.ts` (no `svelte.config.js`); the lib alias is `#lib` (Node subpath imports: write the extension, e.g. `#lib/theory/scales.ts`).
- The site is prerendered, so `url.searchParams` cannot be read during prerendering: read URL state in the browser only (`src/lib/state/selection.ts` parses/serializes it; the Scales page reads it in `onMount` and writes it back with `replaceState`).
- Arpeggios come from the engine in `src/lib/theory/arpeggio/` (design and decisions: `ARPEGGIO_ENGINE_SPEC.md`): every three- and four-note Tonal chord type, position/CAGED/compact/multi-octave/sweep patterns with left-hand fingers and a difficulty level, for any tuning. Every pattern passes the independent validator (`validate.ts`); under Vitest an invalid pattern throws. `engine.test.ts` holds golden shapes and a snapshot: a change in ranking shows up there and must be justified. The hand size (small/medium/large) is stored in `localStorage` (`fretnoesis-hand`).
- Intro: `src/lib/intro/Intro.svelte` writes the name on the fretboard once per browser session. The inline script in `src/app.html` decides whether it plays (`html[data-intro]`, skipped with reduced motion); e2e tests mark it as seen in `beforeEach`. The logo (`src/lib/ui/LogoMark.svelte`) follows `docs/logo-reference.webp`.
- Sound: `src/lib/audio/guitar.ts` plays the FluidR3_GM nylon samples in `static/sounds/guitar/{midi}.mp3` (CC BY 3.0, credited in the sidebar and README).
- Work directly on `main` (no feature branches): every change is committed and pushed to `main` once the checks pass. Conventional Commits (`feat:`, `fix:`, `chore:` …).
- UI text is bilingual, English by default: every string lives in `src/lib/i18n/messages.ts` (`en` and `hu`, same shape), and components read it through `t()` from `src/lib/i18n/locale.svelte.ts`. Pages are prerendered in English; the flag switch at the bottom of the sidebar stores the choice in `localStorage` (`fretnoesis-locale`), and the inline script in `src/app.html` hides the page until a stored non-English language is applied. `src/lib/theory` stays language-free (positions carry a `PositionName`, not a label). Code, comments and identifiers are English.
