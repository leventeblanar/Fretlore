# FretNoesis

Static, backend-free SvelteKit app (the contact form posts to Web3Forms) that shows scales, chords, arpeggios and chord progressions on a proportional guitar fretboard. The full design is in `FRETNOESIS_PLAN.md` (Hungarian).

## Commands

- `pnpm dev`: dev server
- `pnpm lint`: Prettier check + ESLint
- `pnpm check`: svelte-check (types, including `.svelte` files)
- `pnpm test`: Vitest unit tests (`src/**/*.test.ts`)
- `pnpm test:e2e`: Playwright smoke tests (`e2e/*.e2e.ts`, builds and previews first)
- `pnpm build`: static site into `build/`
- `pnpm format`: Prettier write

All of lint, check, test and build must pass before a commit; run `pnpm test:e2e` too when a page or the layout changes.

CI (`.github/workflows/ci.yml`) runs lint, check, test, build and test:e2e on every push. Deploys are separate: Cloudflare Workers Builds is connected to the repo and runs `pnpm run build` + `npx wrangler deploy` on every push (`wrangler.jsonc`: static assets from `build/`). `main` is production at https://fretlore.blanar-levente.workers.dev, other branches get preview URLs via `wrangler preview` (needs the `previews` block in `wrangler.jsonc`).

## Layout

- `src/routes/`: `+page.svelte` is the home page (what the app is, what it is for, where to send feedback; texts in `home` in `messages.ts`); `contact/+page.svelte` is the feedback form; one `+page.svelte` each for `scales`, `chords`, `arpeggios` and `progressions`; `+layout.svelte` holds the sidebar, the header (with the tuning picker and the metronome) and the intro.
- `src/lib/theory/`: pure music theory (notes, scales, positions, CAGED, chords, voicings, diatonic chords, progressions, tuning) plus the arpeggio engine in `arpeggio/`; `arpeggios.ts` adapts engine patterns to fretboard positions.
- `src/lib/catalog.ts`: what the pickers offer (scale groups, chord quality groups) and their option lists.
- `src/lib/state/`: one `*-selection.ts` per page (URL parse/serialize, with tests), `metronome.ts` and `tuning.svelte.ts` (the shared tuning).
- `src/lib/fretboard/`: `geometry.ts` (real fret spacing), `Fretboard.svelte` and its SVG layers in `layers/`.
- `src/lib/ui/`: shared components (pickers, chord diagram, key wheel, metronome, tuning picker, language switch, logo).
- `src/lib/audio/`: shared `AudioContext`, guitar samples, metronome scheduler.
- `src/lib/i18n/`, `src/lib/intro/`, `src/lib/styles/`: see the rules below.

## Rules

- `src/lib/theory` is pure TypeScript: no imports from Svelte, SvelteKit or the UI folders. ESLint enforces this.
- Internal math uses pitch classes (0–11); displayed note names come from `tonal` so spelling follows the scale or chord (G# in A harmonic minor, not Ab).
- UI follows `DESIGN_SYSTEM.md` ("Midnight Amber", reference image in `docs/design-reference.webp`); it replaces the "Esti stúdió" palette and fonts in `FRETNOESIS_PLAN.md`. Every color, font and spacing value comes from `src/lib/styles/tokens.css`. Amber means tonic/selection only.
- SvelteKit 3: config lives in `vite.config.ts` (no `svelte.config.js`); the lib alias is `#lib` (Node subpath imports: write the extension, e.g. `#lib/theory/scales.ts`).
- The site is prerendered, so `url.searchParams` cannot be read during prerendering: read URL state in the browser only. Each page has its own parser/serializer in `src/lib/state/` (`selection.ts` for Scales, `chord-selection.ts`, `arpeggio-selection.ts`, `progression-selection.ts`); the page reads it in `onMount` and writes it back with `replaceState`. Default values are left out of the URL. C major is the default key on Scales and Progressions.
- Arpeggios come from the engine in `src/lib/theory/arpeggio/` (design and decisions: `ARPEGGIO_ENGINE_SPEC.md`): every three- and four-note Tonal chord type, position, CAGED and two-string patterns (two notes per string, 7–1 / 3–5, three octaves, two versions) with left-hand fingers, and one-string tapping runs on every string from every chord tone (no fingers), for any tuning. dim7 and aug patterns are kept once per shape (`distinctShapes`) and moved along the neck by a minor or major third (`placements`; URL `shift=<frets>`, octaves for other chords); the dim triad gets the dim7 grid's missing window too. A pager above the neck steps through every pattern of the family at every place, from the nut up. Every pattern passes the independent validator (`validate.ts`); under Vitest an invalid pattern throws. `engine.test.ts` holds golden shapes and a snapshot: a change in ranking shows up there and must be justified.
- The arpeggio engine is on trial (since 2026-12-16): `ARPEGGIO_ENGINE_NOTE.md` (Hungarian) lists its commits and how to revert them; the tag `arpeggio-engine-v1` marks its state. Keep that note in sync if the engine is kept, changed or reverted.
- Tuning: every page uses the shared tuning from `src/lib/state/tuning.svelte.ts`, never a fixed `STANDARD`. Presets and the pure helpers (validation, URL format, per-string retune, add/remove a low string) live in `src/lib/theory/tuning.ts`: 6–8 strings, open strings E1–G4, no two strings on one pitch. The picker (`src/lib/ui/TuningPicker.svelte`) sits in the header; the tuning goes into every page's URL as `tuning=B1-E2-A2-D3-G3-B3-E4` (`s` for a sharp, left out for standard) and into `localStorage` (`fretnoesis-tuning`); the URL wins over the stored value. Each page calls `restoreTuning` in `onMount` and `withTuning` when it writes its query. String names in the UI come from the tuning (`src/lib/i18n/strings.ts`), not from a fixed E-A-D-G-B-E list. Scale CAGED shapes work on any tuning with the A–D–G–B–E strings (`cagedLayout` in `caged.ts`): extra low strings mirror the string with the same note (7-string low B = B string), dropped strings play the standard pattern shifted up by the drop. The arpeggio engine's CAGED family still needs six standard strings.
- Progressions: the user drags diatonic degree chords into a lane (up to 32 items, stored in the URL as degrees, `.7` for seventh chords) and they are played as arpeggios.
- Metronome: lives in the header (`src/lib/ui/Metronome.svelte`): a button next to the tuning picker shows the tempo and opens a modal window (native `<dialog>`) with tempo, meter accent and volume, plus a play button; space starts/stops it. In the window the −/+ buttons step by 1 and, held down, jump to the next ten (`stepBpm` in `src/lib/state/metronome.ts`); the number can be dragged up/down or clicked to type. Clicks are scheduled ahead on the Web Audio clock (`src/lib/audio/metronome.ts`); setting changes must reach a running metronome.
- Intro: `src/lib/intro/Intro.svelte` writes the name on the fretboard once per browser session (`sessionStorage`: `fretnoesis-intro`). The inline script in `src/app.html` decides whether it plays (`html[data-intro]`, skipped with reduced motion); e2e tests mark it as seen in `beforeEach`. The logo (`src/lib/ui/LogoMark.svelte`) follows `docs/logo-reference.webp`. The favicon (`src/lib/assets/favicon.png`, 64 px) and the Apple touch icon (`apple-touch-icon.png`, 180 px) are scaled down from `docs/icon-reference.png` (1254 px source) and linked in `+layout.svelte`.
- Contact: the form in `src/routes/contact/+page.svelte` (email + message) posts JSON from the browser to Web3Forms (`https://api.web3forms.com/submit`), which mails it to the owner. Its access key (`ACCESS_KEY` in that file) is public by design. There is a `botcheck` honeypot; e2e mocks the request, so tests never send mail.
- Sound: `src/lib/audio/guitar.ts` plays the FluidR3_GM nylon samples in `static/sounds/guitar/{midi}.mp3`, MIDI 28–88 (E1–E6, low enough for 8-string and dropped tunings; CC BY 3.0, credited in the sidebar and README).
- UI text is bilingual, English by default: every string lives in `src/lib/i18n/messages.ts` (`en` and `hu`, same shape), and components read it through `t()` from `src/lib/i18n/locale.svelte.ts`. Pages are prerendered in English; the flag switch at the bottom of the sidebar stores the choice in `localStorage` (`fretnoesis-locale`), and the inline script in `src/app.html` hides the page until a stored non-English language is applied. `src/lib/theory` stays language-free (positions carry a `PositionName`, not a label). Code, comments and identifiers are English.
- Work directly on `main` (no feature branches): every change is committed and pushed to `main` once the checks pass. Conventional Commits (`feat:`, `fix:`, `chore:` …).
- Keep this file current: every change that adds, moves, renames or removes a page, folder, file named here, storage key, URL parameter, command or rule updates `CLAUDE.md` in the same commit. Before committing, check that nothing here has gone stale.
