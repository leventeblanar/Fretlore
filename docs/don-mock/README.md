# Don Mock-könyvek: mit érdemes beépíteni

Öt könyv feldolgozása (2026-12-27). A PDF-ek a gyökér `Don Mock/` mappájában vannak, a `.gitignore` miatt nem kerülnek a repóba.

| Könyv                       | Összefoglaló                                   | Fő ötlet az appnak                                                  |
| --------------------------- | ---------------------------------------------- | ------------------------------------------------------------------- |
| Artful Arpeggios            | [artful-arpeggios.md](artful-arpeggios.md)     | Ismert arpeggio más akkord fölött: helyettesítési táblák            |
| Target Tones                | [target-tones.md](target-tones.md)             | Két négyhangos kromatikus rávezetés bármely célhangra               |
| Harmonic Minor Revealed     | [harmonic-minor.md](harmonic-minor.md)         | Az összhangzatos moll mint a V7 skálája, moll ii–V–i                |
| Melodic Minor Revealed      | [melodic-minor.md](melodic-minor.md)           | Egy dallamos moll négy helyen egy domináns fölött, két mesterfekvés |
| Symmetrical Scales Revealed | [symmetrical-scales.md](symmetrical-scales.md) | Szűkített és egészhangú skála: egy forma, eltolva                   |

## A közös gondolat

Mock három lépcsőben tanít: skála, arpeggio, dallam. Az app az első kettőben erős. Mindegyik könyv ugyanarra a kérdésre válaszol, amelyre az app ma nem: **„Itt ez az akkord. Mit játsszak fölötte, és milyen hangzást ad?”** Mock nem új móduszneveket tanít, hanem egy már ismert skálát vagy arpeggiót helyez az akkord fölé („up a half step”).

## Mi van már meg

- Mind az öt könyv összes skálája szerepel a katalógusban, a dallamos mollból kivont két pentaton is (`dominant ninth pentatonic` a IV. és az V. fokról).
- `usage.ts`: anyaskála és fok a móduszoknál. A `locrian b4` például már jelzi, hogy G-n az Ab dallamos moll 7. foka.
- Mind a 43 három- és négyhangú arpeggiotípus, balkezes ujjrenddel. A könyvekben szereplő alap arpeggiotípusok mind köztük vannak.
- Az ötbundos ablak (`sys=window`) kiadja Mock függőleges skálaformáit: a számszerűen ellenőrzött 10 formából 7 pontosan egyezik, a másik 3 csak egy-három ismétlődő hangban tér el.
- Skálagyakorló hat feladattal, tabulatúrával, hanggal és metronómmal.
- Akkordhangok kiemelése a skálán (`chord=7`), de csak a skála saját alaphangjáról.

## Mi hiányzik

Fontossági sorrendben. A méret becslés: S = egy-két fájl, M = új elméleti modul és kis felület, L = új oldal vagy adatmodell.

| #   | Funkció                                      | Mit ad                                                                                                                | Könyv                          | Méret |
| --- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ----- |
| 1   | **Szimmetrikus skálák fekvései**             | Három hang/húr a 8 hangú, két hang/húr a 6 hangú skálákon, formánként egyszer, kis terccel vagy egész hanggal eltolva | Symmetrical                    | S     |
| 2   | **Mit játsszak fölötte?**                    | Akkordhoz skálák és arpeggiók, a hangok az akkordhoz mérve (b9, #9, #5), „fél hanggal feljebb” szabállyal             | Artful, Harmonic, Melodic      | M     |
| 3   | **Célhang-gyakorlat**                        | Kromatikus rávezetés minden skála- vagy akkordhangra, tabbal és hanggal                                               | Target Tones                   | M     |
| 4   | **Új szekvenciák**                           | Tercek, szextek, 2-1-4-3, hatos csoport, eltolt hangsúly                                                              | mind                           | S     |
| 5   | **Referenciaakkord más alaphangról**         | E7 hangjai bekarikázva az A összhangzatos mollban; ebből épül a két mesterfekvés                                      | Harmonic, Melodic              | S–M   |
| 6   | **Hármashangzatpárok és bitonális arpeggio** | Két akkord egy futamban: V+VI, IV+V, négy dúr a szűkítettben, G7 + A                                                  | Artful, Harmonic, Symmetrical  | M     |
| 7   | **Vízszintes formák**                        | Négy hang/húr a szűkítettben, 3–4 hang/húr a mollokban                                                                | Harmonic, Melodic, Symmetrical | M     |
| 8   | **Lick-könyvtár**                            | Saját írású, transzponálható frázisok ii–V–I, V7 és álló akkord fölé                                                  | mind                           | L     |
| 9   | **Skála a progresszió akkordjaihoz**         | Akkordonként ajánlott skála, a fogólap akkordváltáskor vált                                                           | mind                           | L     |
| 10  | **Kísérősáv**                                | Egyszerű vamp vagy ii–V–I a gyakorláshoz; Mock minden skálát akkord fölött gyakoroltat                                | mind                           | M     |

**Állapot (2026-12-27):** az 1-es kész, a 4-esből csak a hangsúlyeltolás hiányzik. A többi nyitott pont a [TODO.md](../../TODO.md)-ben van.

### Javasolt sorrend

1. **Első kör: 1 és 4.** Kicsi, a mostani gyakorlóba illik, új oldalt nem igényel.
2. **Második kör: 2 és 5.** Ez adja a legtöbb lexikális tartalmat. A 2-es adatmodelljére épül a 6-os, a 8-as és a 9-es.
3. **Harmadik kör: 3**, majd 6 és 7.
4. **Később: 8, 9, 10.** A lick-könyvtárat csak akkor érdemes elkezdeni, ha a 2-es már megmondja, melyik lick melyik akkordra illik.

## Hogyan ábrázoljuk

| Ábra a könyvekben                           | Az appban                                                                                         |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Fekvő fogólap fekete pontokkal              | `Fretboard.svelte`, kész                                                                          |
| Bekarikázott alaphang vagy referenciaakkord | `chordPitches` a `Notes.svelte`-ben; független akkord-alaphang kell hozzá                         |
| Üres kör (választható hang)                 | Nincs. Halványabb pont új jelzőként, nem borostyánnal, mert az a tonikáé és a kijelölésé          |
| Összekötött, számozott arpeggio-pontok      | `RoutePath.svelte` és ujjfelirat, kész                                                            |
| Bekeretezett hathangos alakzatok            | Nincs. Keret két húr és egy bundtartomány köré; a `PositionBand.svelte` csak bundtartományt jelöl |
| Tab ujjszámokkal                            | `Tab.svelte`, kész (`sub`)                                                                        |
| Tab ritmussal, triolával, felütéssel        | Nincs. A `TabColumn` nem ismer hanghosszt; a lickekhez kell                                       |
| Akkordjel és zárójel a tab fölött (G7 \| A) | Nincs. A `groupStart` mellé egy feliratmező kell; a 6-os és a 8-as is használja                   |
| Bekarikázott célhang a tabban               | Nincs. Egy `accent` mező a `TabColumn`-ban                                                        |
| Kottasor                                    | Nem javaslom: nagy munka, a tab és a hangnév ugyanazt közli                                       |

## Lick-adatmodell (vázlat a 8-ashoz)

```ts
interface Lick {
	id: string;
	/** Félhangban az első akkord alaphangjától, így transzponálható. */
	notes: { semitones: number; string: number; ticks: number; target?: boolean }[];
	chords: { atTick: number; semitones: number; quality: string }[];
	/** Melyik skálából jön, az akkordhoz mérve: { up: 1, scale: 'melodic minor' }. */
	source: { atTick: number; up: number; scale: string }[];
	tags: ('ii-V-I' | 'ii-V-i' | 'V7' | 'static' | 'blues')[];
}
```

A `string` a standard hangolásra vonatkozik. Más hangolásnál a hangmagasságból kell új fogást keresni, vagy a licket el kell rejteni.

## Szerzői jog

A könyvek jogvédettek. Skálák, akkordhelyettesítések, szekvenciaszabályok és fogásminták elve szabadon felhasználható, de **Mock kiírt lickjeit, etűdjeit, szövegét és ábráit ne másoljuk az appba.** A lick-könyvtárba saját frázis vagy szabályból generált vonal kerüljön. Ezek az összefoglalók is saját megfogalmazások; a példákra csak sorszámmal hivatkoznak.

## Hogyan készült, mennyire megbízható

- A szöveget OCR-rel olvastam ki, a fontos ábrákat képként is megnéztem. Az oldalszám mindenütt a **PDF** oldalszáma.
- A skálaformákat és az akkordhelyettesítési táblákat az app saját elméleti moduljaival számoltam újra. A 11 átírt skálaforma minden hangja a skálában van, kihagyás nélkül.
- A hosszabb lickeket nem írtam át hangról hangra. A CD-k nincsenek meg.
- A Harmonic Minor PDF-ből három oldal hiányzik, részletek az összefoglalójában.
