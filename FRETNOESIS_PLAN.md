# FretNoesis – projektindítás és UI koncepció

> Ez a dokumentum a FretNoesis projekt alapterve. Claude Code-nak: ezt kövesd a projekt felépítésénél, a v0.1 mérföldkővel kezdve (lásd a dokumentum végén).

## Áttekintés

A FretNoesis egy böngészőben futó, backend nélküli webapp. Egy nagy, valósághűen arányos fretboardon mutatja meg a skálákat, akkordokat, fordításokat és arpeggiókat fekvésenként. Az első verzió (v0.1) egyetlen dolgot csinál, de azt szépen: kiválasztasz egy hangnemet és egy skálát, és a board megmutatja az összes hangját.

| Modul        | Mit tud                                                                                              | Verzió    |
| ------------ | ---------------------------------------------------------------------------------------------------- | --------- |
| Skálák       | Hangnem és skálatípus választása, a teljes board kirajzolása, fekvések kiemelése (CAGED, 3 hang/húr) | v0.1–v0.2 |
| Akkordok     | Lefogható voicingok régiónként, fordítások, tetszőleges hozzáadott hangok (9, b9, 11, #11, 13…)      | v0.3      |
| Arpeggiók    | Akkordhangok fekvésenként, bejárási útvonalak a boardon                                              | v0.4      |
| Progressziók | Egy skála fokaira épülő akkordok (pl. harmonikus moll) egymás mellett, arpeggionként végiglépkedve   | v0.5      |

Egyelőre nincs benne: felhasználói fiók, backend, hanglejátszás, alternatív hangolások, balkezes mód. Ezek mind beférnek később, de az alap architektúrát nem befolyásolják.

## Tech stack

Minden a böngészőben fut, a zeneelméleti logika tiszta TypeScript, a megjelenítés Svelte + SVG. Statikusan buildelt oldal lesz, szerver nélkül.

| Réteg        | Választás                                         | Miért                                                                            |
| ------------ | ------------------------------------------------- | -------------------------------------------------------------------------------- |
| Nyelv        | TypeScript, `strict` + `noUncheckedIndexedAccess` | A hangok, intervallumok és voicingok típusai sok hibát már fordításkor megfognak |
| Framework    | SvelteKit + Svelte 5 (runes)                      | Kicsi bundle, finom reaktivitás sok SVG-elemre, beépített animációk              |
| Build        | Vite (a SvelteKit része)                          | Gyors dev szerver, HMR                                                           |
| Rajzolás     | SVG                                               | Élesen skálázódik, minden hang kattintható elem, CSS-sel stílusozható            |
| Zeneelmélet  | `tonal`                                           | Hangok, intervallumok, skálák, akkordnevek, enharmonikus írásmód                 |
| Stílus       | Svelte scoped CSS + CSS változók (design tokenek) | Teljes kontroll az esztétika felett, nincs utility-class zaj                     |
| Állapot      | Svelte runes + URL query paraméterek              | Megosztható linkek, pl. `/scales?key=A&scale=harmonic-minor&pos=3`               |
| Fontok       | `@fontsource` csomagok, self-hosted               | Nincs külső CDN, gyors és stabil betöltés                                        |
| Teszt        | Vitest (unit), Playwright (néhány smoke teszt)    | A theory modul a projekt szíve, azt kell alaposan tesztelni                      |
| Minőség      | ESLint, Prettier, `svelte-check`                  | Az `sv create` mindhármat be tudja állítani                                      |
| Csomagkezelő | pnpm                                              | Gyors, takarékos, szigorú függőségkezelés                                        |
| Hosting      | Cloudflare Pages vagy Vercel, `adapter-static`    | Ingyenes, minden branchhez preview URL                                           |

Hanglejátszáshoz később elég a Web Audio API vagy a Tone.js. Ez a mostani architektúrát nem érinti.

## Projekt inicializálás

A meglévő FretNoesis repo gyökerében nagyjából tíz perc alatt áll fel a váz. Lépések sorban:

1. Projekt létrehozása a repo gyökerébe:

   ```bash
   npx sv create .
   # Template: SvelteKit minimal
   # Type checking: TypeScript
   # Add-ons: prettier, eslint, vitest, playwright
   # Package manager: pnpm
   ```

2. Függőségek telepítése:

   ```bash
   pnpm add tonal
   pnpm add @fontsource-variable/fraunces @fontsource-variable/inter @fontsource/jetbrains-mono
   pnpm add -D @sveltejs/adapter-static
   ```

3. Statikus adapter beállítása a `svelte.config.js` fájlban:

   ```js
   import adapter from '@sveltejs/adapter-static';
   import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

   export default {
   	preprocess: vitePreprocess(),
   	kit: { adapter: adapter({ fallback: '404.html' }) }
   };
   ```

4. Prerender az egész oldalra, a `src/routes/+layout.ts` fájlban:

   ```ts
   export const prerender = true;
   ```

5. Szigorúbb TypeScript a `tsconfig.json` `compilerOptions` részében: `"noUncheckedIndexedAccess": true`. A `strict` alapból be van kapcsolva.
6. Fontok importálása a `src/routes/+layout.svelte` fájlban, a `tokens.css` és a `global.css` mellett.
7. Ellenőrzés: `pnpm dev` elindul, és `pnpm check`, `pnpm lint`, `pnpm test` mind zöld.
8. Első commit: `chore: scaffold SvelteKit + TS + tonal`.

## Mappastruktúra

Az egyetlen kemény szabály: a `lib/theory` nem importálhat semmit a Svelte-ből vagy a UI-ból. Így a zeneelméleti mag framework-független marad és könnyen tesztelhető.

```text
src/
  lib/
    theory/                 # tiszta TS, framework-független
      notes.ts              # pitch class, enharmonikus írásmód
      tuning.ts             # hangolások (standard E alapból)
      scales.ts             # skála a boardon, intervallum-címkék
      positions.ts          # CAGED és 3 hang/húr fekvések
      chords.ts             # akkordépítés, hozzáadott hangok
      voicings.ts           # lefogható voicingok generálása
      arpeggios.ts          # arpeggio-fekvések és útvonalak
      harmony.ts            # skálafokokra épülő akkordok
      *.test.ts
    fretboard/
      geometry.ts           # bundpozíciók, húrvastagság, koordináták
      Fretboard.svelte      # összerakja a rétegeket
      layers/
        Wood.svelte  Inlays.svelte  Frets.svelte  Nut.svelte
        Strings.svelte  PositionBand.svelte  Notes.svelte
    ui/                     # Select, SegmentedControl, Chip, KeyWheel, PositionCard
    state/
      selection.svelte.ts   # runes alapú állapot + URL-szinkron
    styles/
      tokens.css            # színek, térközök, fontok
      global.css
  routes/
    +layout.svelte          # app shell: fejléc, navigáció
    +layout.ts              # prerender = true
    +page.svelte            # nyitóoldal → /scales
    scales/+page.svelte
    chords/+page.svelte
    arpeggios/+page.svelte
    progressions/+page.svelte
static/
  favicon.svg
```

## Zeneelméleti modul

A fretboardon minden pozíció egy (húr, bund) pár. Minden további funkció ugyanazt csinálja: pozíciókat jelöl meg, és címkét tesz rájuk. A belső számolás pitch classokkal (0–11) megy, a megjelenített hangneveket a `tonal` adja a skála vagy az akkord helyes írásmódja szerint. A harmonikus mollban így G# lesz, nem Ab.

### Alaptípusok

```ts
export type PitchClass = number; // 0 = C … 11 = B

export interface Tuning {
	name: string;
	strings: string[]; // mélyről: ['E2','A2','D3','G3','B3','E4']
}

export interface FretPos {
	string: number; // 0 = mély E húr
	fret: number; // 0 = üres húr
}

export interface BoardNote extends FretPos {
	pc: PitchClass;
	name: string; // 'G#'
	interval: string; // '7M', '3m', '9'
	degree?: number; // skálafok, ha van
}

export interface Position {
	id: string; // 'caged-E', '3nps-2'
	label: string; // '2. fekvés (5–8. bund)'
	minFret: number;
	maxFret: number;
	notes: FretPos[];
}

export interface Voicing {
	frets: (number | null)[]; // húronként, null = nem szól
	barre?: { fret: number; from: number; to: number };
	span: number;
	bass: string; // basszushang intervalluma
	inversion: 0 | 1 | 2 | 3;
	score: number;
}
```

### Kulcsfüggvények

| Függvény                                 | Bemenet                          | Kimenet                                            |
| ---------------------------------------- | -------------------------------- | -------------------------------------------------- |
| `boardNotes(tuning, maxFret)`            | hangolás, bundszám               | a board minden pozíciója a hangjával               |
| `scaleOnBoard(tonic, scale, tuning)`     | 'A', 'harmonic minor'            | `BoardNote[]` intervallum- és fokcímkével          |
| `positions(notes, system)`               | skálahangok, 'caged' vagy '3nps' | `Position[]`                                       |
| `buildChord(root, quality, add)`         | 'C', 'maj7', ['9','#11']         | akkordhangok, jelölve, melyik kötelező             |
| `voicings(chord, opts)`                  | akkord, régió, max. fesztáv      | `Voicing[]` pontszám szerint rendezve              |
| `arpeggio(chord, position)`              | akkord, fekvés                   | az akkordhangok a fekvésen belül, sorrendben       |
| `diatonicChords(tonic, scale, sevenths)` | 'A', 'harmonic minor', true      | fokonkénti akkordok: i, ii°, III+, iv, V, VI, vii° |

### Voicing-generálás

Ez a projekt legérdekesebb algoritmusa. Egy régióban 6 húron legfeljebb kb. 120 ezer kombináció jöhet szóba, metszéssel ennek töredéke, így a böngészőben ezredmásodpercek alatt lefut.

1. Az akkordhangokat pitch classként veszed. Kötelező az alaphang, a terc, a szeptim és minden hozzáadott hang. A kvint elhagyható, sűrű akkordnál opcionálisan az alaphang is.
2. Minden húrra összegyűjtöd a régió (pl. 5–9. bund) azon bundjait, ahol akkordhang szól, plusz a „nem szól” opciót.
3. Húronként backtrackinggel építed a kombinációkat. Ha a lenyomott bundok fesztávja átlépi a határt (alapból 4), azt az ágat levágod.
4. Kiszűröd azokat, amelyekből hiányzik kötelező hang, kevesebb mint 3 húr szól, vagy a szóló húrok között túl nagy a lyuk.
5. Lefoghatóság: a lenyomott húrok száma legfeljebb 4. Kivétel, ha a legalsó bundon több húr barréval egy ujjal lefogható.
6. Pontozás fesztáv, ujjszám, hangismétlés és üres húrok alapján, majd rendezés.
7. Fordítás címkézése a basszushang alapján: 1 = alaphelyzet, 3 = első, 5 = második, 7 = harmadik fordítás.

Ha egy hozzáadott hanggal (pl. 13) egy régióban nincs lefogható voicing, a UI ezt jelzi, és felajánlja a legközelebbi régiót, ahol van.

### Tesztek, amikkel érdemes kezdeni

- Az A harmonikus moll hangjai: A B C D E F G#.
- Az A harmonikus moll diatonikus négyeshangzatai: Am(maj7), Bm7b5, Cmaj7#5, Dm7, E7, Fmaj7, G#dim7.
- A C-dúr voicingok között ott van a nyitott x-3-2-0-1-0.
- Egyetlen voicing fesztávja sem lépi át a megadott határt.

## Fretboard komponens

A board egyetlen SVG fix `viewBox`-szal (pl. 1600 × 320), 100% szélességben, így bármilyen képernyőméretre élesen skálázódik. A bundok helye valós gitárfizikából jön, ettől lesz „arányos”.

### Geometria

Az n-edik bund távolsága a nyeregtől, ha L a menzura:

```
d_n = L * (1 - 2^(-n/12))
```

A 12. bund pontosan L/2-nél van. A virtuális L-t úgy választod, hogy a 22. (vagy 24.) bund pont a kép szélére essen. Mivel a felső bundok így nagyon összeszorulnak, legyen egy `compression` paraméter (0–1): ez a valós és az egyenletes bundtávolság között interpolál. Alapértéknek 0,3 körüli érték jó: még gitárszerű, de a 17. bund fölött is kattintható.

- Hangpont: a két bund között, kicsit a felső bundhoz közelebb (kb. 55%-nál), ahova az ujj is kerül.
- Húrvastagság: a magas E-n 1 egység, a mély E-n 2,6, a 3 mély húr tekercselt mintázatú.
- Inlay-ek: 3, 5, 7, 9, 15, 17, 19, 21; a 12-n és 24-en dupla.
- Bundszámok a board alatt monospace fonttal.

### Rétegek

Minden réteg egy külön `<g>` és külön Svelte komponens. Alulról felfelé:

1. `Wood` – palisander gradiens, finom erezet `feTurbulence` filterrel.
2. `Inlays` – gyöngyházárnyalatú pontok.
3. `Frets` – nikkelszínű bundok, vékony fénycsíkkal.
4. `Nut` – csontszínű nyereg.
5. `Strings` – a húrok, enyhe árnyékkal.
6. `PositionBand` – az aktív fekvést kiemelő lekerekített sáv, rugós animációval mozog.
7. `Notes` – a hangpontok: alaphang gyűrűvel, aktív fekvés teljes színnel, a többi halványan.
8. Interakciós réteg – hover, tooltip, kattintás.

### Komponens API

```svelte
<Fretboard
  tuning={standard}
  frets={22}
  notes={boardNotes}            // BoardNote[]
  active={position}             // Position | null
  label="interval"              // 'name' | 'interval' | 'degree' | 'none'
  compression={0.3}
  onnoteclick={(n) => …}
/>
```

- Hozzáférhetőség: minden hangpont `role="button"` és `aria-label`, pl. „G#, 7. fok, 6. húr, 4. bund”.
- Teljesítmény: kb. 150 hangpont kulcsolt `{#each}`-ben, ez a Svelte-nek meg sem kottyan.
- Balkezes mód később egy `transform="scale(-1,1)"`-gel megoldható, a szövegek visszatükrözésével.

## UI koncepció: „Esti stúdió”

A hangulat olyan, mint egy gitár egy lámpafényes stúdióban: sötét, meleg alap, valósághű palisander fogólap, és egyetlen erős kiemelőszín, a csőerősítő izzójának borostyánja. A fretboard a főszereplő: teljes szélességben, a lap közepén, minden vezérlő körülötte.

### Layoutvázlat (Skálák oldal)

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ FretNoesis                    [Skálák]  Akkordok  Arpeggiók  Progressziók   │
├──────────────────────────────────────────────────────────────────────────┤
│ A · harmonikus moll              /scales?key=A&scale=harmonic-minor&pos=2 │
│ 1  2  b3  4  5  b6  7                                                     │
│                                                                          │
│ ┌──────────────────────────────────────────────────────────────────────┐ │
│ │ ║   |    |    |  ┌─────────────────┐  |   |   |  |  |  |  | |        │ │
│ │ ║   FRETBOARD – teljes szélesség,  │ AKTÍV FEKVÉS │   arányos bundok  │ │
│ │ ║   |    |    |  └─────────────────┘  |   |   |  |  |  |  | |        │ │
│ └──────────────────────────────────────────────────────────────────────┘ │
│ Kiemelt sáv = aktív fekvés · gyűrű = alaphang · halvány pont = többi hang │
│                                                                          │
│ [1. fekvés] [■ 2. fekvés ■] [3. fekvés] [4. fekvés] [5. fekvés]           │
│  0–4. bund    4–8. bund      7–10. bund  9–13. bund  12–15. bund          │
│                                                                          │
│ ┌ Hangnem · kvintkör ┐ ┌ Skála és rendszer ──┐ ┌ Címkék és színek ─────┐ │
│ │    (kvintkör,      │ │ [Harmonikus moll ▾] │ │ Hang [Intervallum] Fok│ │
│ │   A kiválasztva)   │ │ [CAGED] 3 hang/húr  │ │ ● 1  ● b3  ● 5  ● 7   │ │
│ └────────────────────┘ └─────────────────────┘ └───────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────┘
```

A vázlat a szerkezetet mutatja. A valódi színek a lenti palettából jönnek, sötét háttérrel.

### Layout

- Fejléc: FretNoesis logó balra (Fraunces italic), navigáció jobbra: Skálák · Akkordok · Arpeggiók · Progressziók.
- Hero: nagy cím a kiválasztott hangnemmel és skálával, alatta a képlet (1 2 b3 4 5 b6 7), jobbra a megosztható URL.
- Középen a fretboard, alatta egysoros jelmagyarázat.
- Fekvéskártyák: egy sor kártya a bundtartományokkal, a kiválasztott borostyán kerettel. A ← és → billentyűvel is lapozható.
- Vezérlők három panelben: kvintkörös hangnemválasztó, skála és fekvésrendszer, címkézés és színmagyarázat.
- Mobilon a fretboard vízszintesen görgethető, a panelek egymás alá kerülnek. Később jöhet függőleges board.

### Színpaletta

| Token                         | Hex               | Használat                                       |
| ----------------------------- | ----------------- | ----------------------------------------------- |
| `--bg`                        | #14110F           | Oldal háttér, meleg, majdnem fekete             |
| `--surface`                   | #1E1A17           | Panelek, kártyák                                |
| `--surface-raised`            | #2A2420           | Hover, kiválasztott elemek                      |
| `--wood`                      | #3B2418 → #24150E | Fogólap gradiens (palisander)                   |
| `--fret`                      | #C9C3B8           | Bundok (nikkel)                                 |
| `--string` / `--string-wound` | #D8CFC0 / #B79B6E | Sima és tekercselt húrok                        |
| `--text`                      | #EDE6DA           | Fő szöveg                                       |
| `--text-muted`                | #9A9088           | Másodlagos szöveg, halvány hangpontok           |
| `--accent`                    | #E8A33D           | Alaphang, kiválasztás, aktív fekvés (borostyán) |
| `--iv-third`                  | #6FB7A8           | Terc                                            |
| `--iv-fifth`                  | #8FA8E0           | Kvint                                           |
| `--iv-seventh`                | #C987B8           | Szeptim                                         |
| `--iv-ext`                    | #D9775A           | Bővítések: 9, 11, 13                            |

Az intervallumszínek minden oldalon ugyanazt jelentik. A terc mindig zöld, bármelyik akkordban vagy skálában, így a szem az intervallumokat is megtanulja, nem csak a mintákat.

### Tipográfia

- **Fraunces** (variable): címek és a nagy hangnemkijelzés. Karakteres, kicsit vintage, mint egy régi kottafedlap.
- **Inter** (variable): UI szövegek, vezérlők.
- **JetBrains Mono**: bundszámok, akkordképletek, voicing-jelölés (x-3-2-0-1-0).

### Mozgás és interakciók

- Fekvésváltáskor a kiemelő sáv rugós animációval csúszik át, a hangpontok fényereje áttűnik.
- Hangnemváltáskor a pontok crossfade-del cserélődnek, nem ugrálnak.
- Ha egy hang fölé viszed az egeret, az összes azonos hang felvillan a boardon. Ez a legjobb tanító effekt.
- Az akkordoldalon a hozzáadott hangok chipek (+9, +b9, +11, +#11, +13). Ha egy chip a választott régióban nem fogható le, halvány, és tooltip mutatja, hol van megoldás.
- A progresszióknál a fokok csempékként sorakoznak (i, ii°, III+, iv, V, VI, vii°). Kattintásra az arpeggio megjelenik a boardon.
- Finom részletek: zajtextúra a háttéren, lágy árnyék a board alatt, mintha lebegne. A `prefers-reduced-motion` beállítást tiszteletben tartja.

## Tooling

Minden push ugyanazt az öt lépést futtatja, és a main branch csak zöld build után deployol.

| Eszköz       | Parancs         | Mit véd                                                              |
| ------------ | --------------- | -------------------------------------------------------------------- |
| Prettier     | `pnpm format`   | Egységes formázás, nincs vita róla                                   |
| ESLint       | `pnpm lint`     | Hibás minták, nem használt importok                                  |
| svelte-check | `pnpm check`    | Típushibák a `.svelte` fájlokban is                                  |
| Vitest       | `pnpm test`     | A theory modul: skálák, voicingok, fordítások                        |
| Playwright   | `pnpm test:e2e` | 2–3 smoke teszt: betölt az oldal, hangnemváltás után frissül a board |

- CI (GitHub Actions vagy GitLab CI, ahol a repo él): `install → lint → check → test → build`.
- Deploy: a Cloudflare Pages vagy a Vercel közvetlenül a repóra kötve. Minden branch kap egy preview URL-t, a main megy élesbe.
- Commitok: Conventional Commits (`feat:`, `fix:`, `chore:`), így később automatikusan generálható changelog.
- Projekt szinten érdemes egy rövid `CLAUDE.md` vagy `CONTRIBUTING.md`, benne a `lib/theory` szabállyal és a parancsokkal.

## Mérföldkövek

Az alap a v0.1: egy szép, arányos fretboard egy skálával. Minden későbbi verzió erre épül, és mindegyik végén deployolható, kipróbálható oldal áll.

| Verzió                       | Tartalom                                                                                                                           | Kész, ha                                           |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| **v0.1 · Alap** (első lépés) | Projektváz, design tokenek, statikus Fretboard SVG arányos bundokkal. Hangnem- és skálaválasztás, a skála minden hangja a boardon. | Minden hangnemben helyes skála jelenik meg         |
| v0.2 · Fekvések              | CAGED és 3 hang/húr fekvések, animált kiemelő sáv. Fekvéskártyák, címkemódok, állapot az URL-ben.                                  | A megosztott link pontosan visszaállítja a nézetet |
| v0.3 · Akkordok              | Voicing-generátor régiónként, fordítások címkével. Hozzáadott hangok chipekkel, a nem lefogható esetek jelzése.                    | A voicing-tesztek zöldek                           |
| v0.4 · Arpeggiók             | Akkordhangok fekvésenként, ugyanazzal a fekvésrendszerrel. Bejárási útvonalak a boardon, lépésenkénti kiemeléssel.                 | Minden fekvésben megjelenik az arpeggio            |
| v0.5 · Progressziók          | Skálafokokra épülő akkordok csempékben (pl. harmonikus moll). Fokonkénti léptetés, mindegyik arpeggioként a boardon.               | A harmonikus moll összes foka bejárható            |
| Később                       | Hanglejátszás, balkezes mód, alternatív hangolások, függőleges mobil board.                                                        | –                                                  |

### A v0.1 első feladatai sorban

- [x] SvelteKit váz, adapter-static, fontok, `tokens.css`
- [x] `geometry.ts` a bundképlettel és a `compression` paraméterrel, tesztekkel
- [x] `Fretboard.svelte` a rétegekkel: fa, inlay-ek, bundok, nyereg, húrok
- [x] `notes.ts`, `scales.ts` és `scaleOnBoard` tesztekkel (A harmonikus moll)
- [x] Skálák oldal: hangnemválasztó, skálatípus, címkemód (plusz 22/24 bund és fekvésválasztó)
- [x] CI és első deploy egy preview URL-re
