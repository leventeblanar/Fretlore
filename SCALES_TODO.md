# Skálák – folytatási napló

[Fejlesztési terv](docs/SCALES_DEPLOYMENT_PLAN.md) · [155 oldalpár jegyzéke](docs/scale-audit.csv)

## 2026-12-18 – skálák használata improvizációhoz

- [x] A Skála részletei panelen az oldalszám helyére akkordok és transzponált dallampéldák kerültek. Az oldalpárok belső nyilvántartása megmaradt.
- [x] A `src/lib/theory/scale/usage.ts` 32 skálánál a 26–29. oldal akkordkapcsolataiból indul ki. A modális rokonságot a katalógus hangkészlete alapján ellenőriztük. A kromatikánál a 340. oldal átmenőhangos ötlete szerepel. A többi 120 skála gyakorlóakkordjai a skála hangjaiból származnak. A rövid dallampéldák saját gyakorlási ötletek.
- [x] A `usage.test.ts` mind a 153 típust ellenőrzi mind a 12 alaphanggal.

## 2026-12-18 – közös választó az Akkordok és Arpeggiók oldalon

- [x] A `src/lib/ui/MusicPicker.svelte` kezeli a három oldal közös felületét, a kvintkört, a billentyűzetet és a mobilos visszalépést. A `ScaleFinder.svelte` és a `QualityFinder.svelte` adja át a megfelelő katalógust.
- [x] A `src/lib/quality-tree.ts` az Akkordok 15 és az Arpeggiók 43 típusát rendezi csoportokba. A keresés névvel, akkordjellel és képlettel is működik. Az akkordhoz hozzáadott hangok külön állíthatók.
- [ ] Telefonos próbán nyisd meg az `/arpeggios?q=7%235sus4` linket, majd nézd meg a kijelölt szeptimakkord alcsoportját és a hosszú neveket.

## 2026-12-18 – közös Key és Scale sáv

- [x] A Skálák oldal tetején a két gomb nyitja a kvintkört és a skálaválasztót. A `src/lib/scale-tree.ts` 8 csoportba és 29 alcsoportba rendezi a 153 skálát. Új skála felvételekor itt is add meg az azonosítóját. A fordításokat az `i18n/messages.ts` tartalmazza.
- [x] A `ScaleFinder.svelte` asztalon három oszlopot, mobilon egyszerre egy szintet mutat. A keresés közvetlen találatokat ad névvel és képlettel. Az akkordszűrés a panelen kívül is törölhető.
- [ ] Kiadás előtt valódi telefonon próbáld ki a hosszú neveket és a képernyő-billentyűzet melletti keresést. [Terv és látványvázlat](docs/SCALE_PICKER_PLAN.md)

## 2026-12-18 – teljes fekvés és váltott irány

**Innen folytasd** a gitáros próbával és a kiadás előtti ellenőrzéssel. A változtatások még helyiek. Az éles telepítés előtt nézd át a munkafát, a konfigurációt és a terv visszaállítási részét. A `.gitignore` korábban is módosított volt.

- [x] A gyakorló mind a hat feladatnál a teljes kijelölt tartományban keres, azonos hangmagasságon egy fogást használ. Kijelölés nélkül a teljes nyakat járja be. A váltott irány a választó sorrendjét követi a kezdőfekvéstől, az ötbundos nézetben egy bundonként lép. Ha az utolsó menet felfelé halad, ugyanott le is jön. A kiválasztott indulási pont az URL-ben marad, az aktuális fekvést és az irányt a fogólap és a gyakorló követi.

Próbák a helyi előnézetben

- `/scales?pos=1&exercise=octave&alternate=1` – C-dúr 1. fekvés fel, 2. le, 3. fel és tovább. Az ismétlés a teljes sorozatot kezdi újra.

- `/scales?key=G&scale=mixolydian-sharp-4&chord=7&exercise=fourths` – a G7 összes hangját tartalmazó skálák, G líd domináns, kvartpárok.
- `/scales?exercise=nine` – C-dúr, gördülő kilences csoportok fel és le.
- `/scales?key=A&scale=minor-blues&sys=window&start=5&label=finger&exercise=octave` – blues és ujjrend az ötödik bundtól.
- Keress rá a „magyar moll”, „Locrian ♮2”, „1 2 3 ♯4 5 6 ♭7” kifejezésekre. A keresés helyi, a kiválasztott skála, az akkord típusa és a gyakorlat megosztható.

- [x] 0. Progressions külön kilences engedélylistája, korábbi linkek és minták regressziós tesztjei.
- [x] 1. Összesen 19 skála EN/HU. Új oldalak a könyvből: 68, 100, 134, 136, 218, 336, 338, 340. A CSV current_id oszlopa a bővítés előtti állapotot rögzíti.
- [x] 2a. Ötbundos ablak az összes skálán, 12 kromatikus viszonyítási pont, tényleges kezdőbund, nyilak, ujjfelirat, URL. Standard hangolásban négy generált javaslat, más hangolásokon két alapváltozat. Az üres húr 0.
- [x] 2b. A `reference.test.ts` C-dúr 7–9. bundról induló példákat és a 8. bund négy ujjrendjét ellenőrzi (144–145. oldal). A 345. oldal felső VIII. mintája a függőleges változathoz tartozik, az alatta lévő 3NPS külön rendszer. A `validate.ts` a húrhangokból ellenőriz. Az azonos ujjrendek összevonva, a kisebb becsült erőfeszítés csillaggal jelölve. Egyedi hangolások tesztelve. 360 px szélességen 24→22 váltáskor az eltolt 19. kezdőbund 17-re kerül.
- [ ] Gitáros próba. Hasonlítsd össze a becslést a tényleges kényelemmel a `/scales?sys=window&start=8&label=finger` nézetben. A négy változat közül az app megőrzi a választást, a csillag csak ajánlás.
- [x] 3. Az `exercises.ts` a teljes fekvésen választ fogásokat. A `ScalePractice.svelte` kezeli a léptetést, hangot, némítást, ismétlést és a fogólap jelölőjét. URL-paraméterek: `exercise=octave` fel-le, `triples` és `quads` átfedő csoportok mindkét irányban. Hiányzó mintánál közeli ablakot ajánl, ha van. A `tempo.svelte.ts` és az `audio/metronome.ts` közös órát ad a fejlécnek és a gyakorlónak, egy hang jut egy ütésre. A tempó a meglévő metronómbeállítással együtt mentődik.
- [x] 4a. 134 új típus, összesen 153 eltérő hangkészlet. A 155 oldalpár három közös azonosítójú párt tartalmaz, a 340. oldal kromatikája külön tétel. A CSV app_id és decision oszlopa minden döntést rögzít. A 290. oldalon az ábra helyett a címnek megfelelő b7 szerepel, a többi 154 hangkészlet megegyezik az ábrából kinyerttel.
- [x] 4b. A `ScaleFinder.svelte` névre és képletre keres, a `scale-search.ts` mindkét nyelvet és az aliasokat használja. Az akkordszűrő a skála alaphangjára épít. A találatokat az összes akkordhang megléte alapján szűri, a fogólapon külön gyűrű jelöli őket. A szűrés nem váltja át magától a kiválasztott skálát.
- [x] 4c. Új gyakorlatok: `skips` egy fok kihagyásával, `fourths` tiszta kvartpárokkal, `nine` kilenc egymást követő hanggal, háromhangos lépésekkel. Egyes skálákban nincs tiszta kvart vagy teljes kilences minta. A gyakorlat ilyenkor jelzi a hiányt.
- [ ] Kiadás és éles ellenőrzés. A változtatások helyiek. A korábbi .gitignore módosítást hagyd érintetlenül.

## Kód és ellenőrzés

- `src/lib/theory/scale/definitions.ts` a library.ts képleteinek és a Tonal skáláinak feloldása. A `scales.ts` a hangnevekhez és a hangnem kiválasztásához is ezt használja.
- `src/lib/theory/scale/windows.ts` a teljes térképből válogat. A `src/routes/scales/+page.svelte` kapcsolja a fogólaphoz. A `src/lib/state/selection.ts` kezeli a sys=window, start, hand és label=finger paramétereket.
- Kiindulás 221 teszt. Most 248 Vitest és 30 Playwright teszt sikeres, a lint, a build és a pnpm check is átment. A lefedettségi mátrix 153 × 12 hangnem × 12 hangolás × 2 bundszám.
- Újraellenőrzés: `pnpm lint`, `pnpm check`, `pnpm test`, `pnpm build`, `pnpm test:e2e`. A 4199-es meglévő Vite előnézet miatt a Playwright a friss builden ideiglenes konfigurációval futott, a webServer parancsa `pnpm preview --bypass-lock` volt a 4173-as porton. A projekt eredeti konfigurációja változatlan.
