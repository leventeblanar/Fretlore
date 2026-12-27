# FretNoesis

Skálák, akkordok, fordítások és arpeggiók egy nagy, valósághűen arányos gitár-fretboardon. Böngészőben fut, backend nélkül.

Ami még hátravan: [TODO.md](TODO.md).

## Fejlesztés

Kell hozzá Node 24+ és pnpm (`npm i -g pnpm`).

```bash
pnpm install
pnpm dev          # http://localhost:5173
```

| Parancs         | Mit csinál                                                                           |
| --------------- | ------------------------------------------------------------------------------------ |
| `pnpm lint`     | Prettier + ESLint                                                                    |
| `pnpm check`    | Típusellenőrzés (`.svelte` fájlokban is)                                             |
| `pnpm test`     | Unit tesztek (Vitest)                                                                |
| `pnpm test:e2e` | Smoke tesztek (Playwright; első alkalommal: `pnpm exec playwright install chromium`) |
| `pnpm build`    | Statikus build a `build/` mappába                                                    |

## Deploy

A Cloudflare Workers (`fretlore` alkalmazás) közvetlenül a GitHub repóra van kötve: minden push után maga buildel (`pnpm run build`) és deployol (`npx wrangler deploy`), a beállítás a [wrangler.jsonc](wrangler.jsonc)-ben van.

- `main` → éles oldal: https://fretlore.blanar-levente.workers.dev
- bármely más branch → saját preview URL (a Cloudflare dashboardon és a GitHub commit checkjeinél látszik)

A GitHub Actions ([ci.yml](.github/workflows/ci.yml)) ettől függetlenül minden pushnál lefuttatja az ellenőrzéseket.

## Hangminták

A lejátszás nylonhúros gitármintákat használ a [FluidR3_GM](https://member.keymusician.com/Member/FluidR3_GM/index.html) soundfontból (Frank Wen), a [midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts) átiratában. Licenc: [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). A fájlok: `static/sounds/guitar/28.mp3` … `88.mp3` (MIDI-szám szerint, E1–E6, a 7 és 8 húros, illetve mélyre hangolt gitárokhoz). A kísérősáv basszusa ugyanennek a készletnek az `electric_bass_finger` hangszere: `static/sounds/bass/28.mp3` … `47.mp3` (E1–B2). A dob a [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums) felvételeiből készült (CC0): `static/sounds/drums/`, dobonként halk és erős ütés, két-két változatban, a mikrofonállásokból monóra keverve.
