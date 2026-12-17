# Arpeggio-motor: jegyzet a visszavonáshoz

Állapot (2026-12-16): **próbaidőn van.** Elkészült és élesben fut, de nem biztos, hogy marad: a felület egyelőre zavarosnak tűnik. Ez a jegyzet leírja, mi változott, és hogyan lehet egy lépésben visszaállni.

## Mi került be

Három commit a `main`-en:

| Commit    | Mit csinál                                                                                                                                                                                                                       |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bc0258e` | `ARPEGGIO_ENGINE_SPEC.md`: a motor terve (architektúra, keresés, pontozás, validálás, tesztek).                                                                                                                                  |
| `06ea59e` | A motor: `src/lib/theory/arpeggio/` (minden 3–4 hangú Tonal-akkordtípus; fekvés, CAGED, kompakt, többoktávos és sweep minták balkezes ujjrenddel; nehézségi szint; független validátor; `engine.test.ts`).                       |
| `1aa3b9b` | Az Arpeggiók oldal a motorra épül: mintatípus-váltó, ujj-feliratok, nehézség, kézméret (`localStorage`: `fretnoesis-hand`), akkordválasztó három csoportban. A kézzel felvett variánsok (szerkesztő, JSON, dev végpont) törölve. |

Érintett fájlok a motoron kívül: `src/routes/arpeggios/+page.svelte`, `src/lib/theory/arpeggios.ts`, `src/lib/theory/chords.ts`, `src/lib/catalog.ts`, `src/lib/state/arpeggio-selection.ts` (+ teszt), `src/lib/state/chord-selection.ts`, `src/lib/i18n/messages.ts`, `src/lib/fretboard/` (`Fretboard.svelte`, `layers/Notes.svelte`, `types.ts`), `vite.config.ts`, `e2e/smoke.e2e.ts`, `CLAUDE.md`.

## Módosítás a próbaidő alatt (2026-12-17)

Az oldal túl zsúfolt volt, ezért egyszerűsödött (commit: `f611e54`):

- Kikerült a nehézségi szint és a kézméret-választó (a `fretnoesis-hand` kulcsot már semmi nem írja); a motor sem számol nehézséget (`difficulty.ts` törölve), és a keresőből kikerültek a sweep-szabályok.
- A Kompakt, Többoktávos és Sweep típus helyett két új van: **Két húros** (húronként két hang, 7–1 | 3–5 váltakozva, három oktáv a nyakon felfelé; két változat aszerint, melyik pár van a mély húron; hármashangzatnál a szeptim kimarad) és **Tapping** (az akkord egy húron, minden akkordhang egyszer a kezdőhangtól, minden húron és minden akkordhangról; húrváltáskor a legközelebbi fekvést adja, inkább a nyakon felfelé; ujjrend nélkül, mert a kezek elosztása a játékosra van bízva).
- A fekvések és a CAGED formák nem változtak (a snapshot ezekre ugyanaz maradt).

Ha csak ezt a módosítást kell visszavonni, elég ezt az egy commitot revertálni; a régi típusok és a nehézség visszajönnek.

## Szimmetrikus akkordok (2026-12-17)

A szűkített szeptim (dim7) és a bővített (aug) akkord kis, ill. nagy tercenként ismétlődik, ezért ugyanaz a forma tolható végig a nyakon:

- `distinctShapes()` (`index.ts`): családonként csak egy minta marad minden formából (a tapping kivétel, ott a kezdőhang külön választható).
- `placements()`: a forma minden helye a nyakon 3 (dim7) vagy 4 (aug) bundos lépésekben, más akkordnál oktávonként; a „Hol a nyakon” választó ezeket kínálja, az URL-ben `shift=<bund>` (a régi `oct=1` 12-nek számít).
- `shiftPattern()` a mintát az új kezdőhang szerint nevezi át (pl. kis terccel feljebb „A b3-tól”).
- A fekvés-család aug akkordnál eddig gyakran üres volt (a mély húron két hang nagy terc távolságban nem fért egy fekvésbe); szimmetrikus akkordnál most egy-egy bundnyi nyújtás is megengedett, és az ablak legfeljebb két bunddal lejjebb is kezdődhet. Más akkordokon nem változott semmi (a snapshot ugyanaz).

Visszavonás: ennek az egy commitnak a revertálása.

Utána (külön commit): a szűkített hármashangzat (dim) is megkapja a dim7 rácsát, vagyis a fekvés-család egy negyedik ablakot is ad ott, ahol a hiányzó bb7 lenne („A bb7 helyéről”, C dim-nél az 5–9. bund). Az Arpeggiók oldalon a nyak fölé lapozó került: előző/következő fekvés a családon belül, a nyakon alulról felfelé, minden eltolással együtt; alatta a mostani minta neve, bundjai és sorszáma.

## Visszavonás

Az egész motor visszavonásához előbb a fenti módosító commitot kell revertálni, utána a három eredetit (a legújabbal kezdve), majd jön a szokásos ellenőrzés és push:

```sh
git revert --no-edit 1aa3b9b 06ea59e bc0258e
git rm ARPEGGIO_ENGINE_NOTE.md && git commit -m "chore: remove arpeggio engine note"
pnpm lint && pnpm check && pnpm test && pnpm build && pnpm test:e2e
git push
```

Ezt egy külön munkakönyvtárban kipróbáltam: ütközés nélkül lefut, és az eredmény pontosan a motor előtti állapot (`39e4692`). Visszajön a régi Arpeggiók oldal, a variánsszerkesztő és az üres `arpeggio-variants.json` is.

Ha a spec maradjon, csak a kód menjen: `git revert --no-edit 1aa3b9b 06ea59e`.

Ha csak a felület zavaró, a motor viszont hasznos: elég az `1aa3b9b`-t visszavonni. Ekkor a régi oldal jön vissza, a motor kód és tesztek maradnak, de nem használja őket semmi (a régi `arpeggioPositions()` is visszaáll).

## Ha később mégis kellene

A git-történetben minden megmarad. A motor állapota az `arpeggio-engine-v1` címkén is elérhető:

```sh
git show arpeggio-engine-v1:ARPEGGIO_ENGINE_SPEC.md
git checkout arpeggio-engine-v1 -- src/lib/theory/arpeggio   # csak a motort hozza vissza
```
