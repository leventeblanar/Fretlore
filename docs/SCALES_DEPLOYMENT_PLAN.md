# Fretlore – a Skálák oldal fejlesztési és kiadási terve

**Javaslat 2026. december 18-án.** A meglévő `/scales` oldalon a gitáros először válasszon hangnemet és skálát, aztán keressen kényelmes fekvést, végül ugyanott indíthasson gyakorlatot. A teljes nyak maradjon az alapnézet. A bővítéshez elég a statikus SvelteKit alkalmazás.

**Az első kipróbálható cél** A-moll bluesban az 5. bund környékén látszik az A–C–D–D♯–E–G hangkészlet. A gitáros meghallgathatja az A-tól a következő A-ig tartó sort, kiemelheti a hozzáadott ♯4-et, majd ugyanabban a hangnemben átléphet a szomszédos fekvésbe. Visszaváltva moll pentatonra csak a plusz hang tűnik el a teljes térképről. Ez egyetlen feladatban teszi próbára a képletet, a fekvést és a lejátszót.

## Mit tartalmaz a könyv?

Forrás Jim Gleason _Encyclopedia of Scales_, v1.1, [helyi PDF](../zzEncyclopediaOfScales.pdf). Az oldalszámok a 352 oldalas fájlra vonatkoznak. A [feldolgozási jegyzék](scale-audit.csv) oldalpáronként tartalmazza a rövid nevet, az ábra jelöléseit, a félhangokat az alaptól, a telepített Tonal azonos hangkészletű típusát, az app jelenlegi azonosítóját és a feltűnt eltéréseket.

| Oldal   | Tartalom                                                                   | Felhasználás                                                                     |
| ------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| 2–10    | Útmutató, CD-lista, tartalom, ábraolvasás, TAB                             | Külön jelmagyarázat a skálafokhoz, hangközhöz, ujjhoz. A CD-lista nem hanganyag. |
| 11–14   | Hangközpont, öt oktávalak, függőleges játék                                | Alaphangok keresése, oktávpárok, nyakterületek                                   |
| 15–18   | Négy ujjrend, transzponálás, 12 fekvés, váltások                           | A generátor szabályai és kényelmi szempontjai                                    |
| 19–29   | Hármashangzatok, szeptimakkordok, improvizáció                             | Akkordhangok kiemelése, később akkord szerinti keresés                           |
| 30–115  | 43 ötfokú tétel                                                            | Pentatonok akkordhangokkal, pl. domináns 9 a 68. oldalon                         |
| 116–143 | 14 hatfokú tétel                                                           | Egészhangú, blues, bővített, átmenőhangos változatok                             |
| 144–335 | 96 hétfokú tétel                                                           | Dúr, líd, mixolíd, dór, eol, fríg, lokriszi és moll változatok                   |
| 336–339 | Két nyolcfokú tétel                                                        | Fél–egész és egész–fél szűkített külön kezdőlépéssel                             |
| 340     | Kromatika és beszúrás                                                      | Önálló 12 hangú térkép és külön gyakorlati művelet                               |
| 341–345 | Dúr vonalak, 7 alapminta, 12 fekvés, 3NPS és váltás                        | C-dúr összehasonlító nézet és referencia                                         |
| 346–352 | Kvartok, húrcsoportok, kilenchangos egységek, kvartciklus, skálaátalakítás | Fokozatos gyakorlatsor és két skála különbsége                                   |

### Mennyit érdemes importálni?

A 30–339. oldal mind a 155 párján összevetettem a két hosszú fogólapábra szövegkoordinátáiból kinyert hangközök halmazát. Páron belül egyeztek. Az alaphanghoz viszonyított, oktávon belüli félhangok alapján **152 különböző készlet** adódott. A 224/280., 260/296. és 268/294. kezdőoldalak páronként egyeznek. A 340. oldal külön kezelendő. A 155 sorból 74 egyezik a helyi `ScaleType.all()` valamelyik `chroma` értékével, 81-hez saját képlet szükséges a jelenlegi adatok szerint. Mind a 11 meglévő típus szerepel.

Ez gépi előszűrés, néhány ábra vizuális ellenőrzésével. Az egyezés nem igazolja az elnevezést, a helyes hangírást vagy a konkrét ujjrendet. A CSV munkalista, ne kerüljön közvetlenül a kliensbe. Minden sor kapjon ellenőrzött képletet vagy indokolt függő státuszt. Példák a döntésekre:

- A 30. és 50. oldal maradjon a meglévő moll és dúr pentaton kereshető másik neve. A 218. oldalt a „Phrygian dominant” és „Mixolydian b2b6” keresés is találja meg.
- A 290. oldal címe és az eol ♭5 megfeleltetés ♭7-et kíván, a képen 7 áll. A cím szerinti képletet külön teszttel rögzítsük, az eredeti eltérést őrizzük meg.
- A 244. oldalon ♯5 és ♭6, a 332.-en ♯6 és ♭7 ugyanazon hangmagasság. Egy pont legyen a húron, a felirat a választott képletet kövesse. A 300. és 312. oldalon a 6 hangmagassága a cím szerint ♭♭7. A 154. oldal pozícióábráján felbukkanó ♯2-t külön ellenőrizni kell.
- A 136. oldali ♯4 és a bluesban használatos ♭5 azonos helyre esik. Összehasonlításkor félhangot, megjelenítéskor a választott zenei értelmezést használjuk.

## Hol indul a változtatás a kódban?

Minden alábbi útvonal az `src/` alatt értendő. A jelenlegi működést a forrás alapján követtem végig.

1. `lib/catalog.ts` → `SCALE_GROUPS` és `SCALES` adja a 4 alap-, 5 további modális és 2 pentaton választást. A címkék a `lib/i18n/messages.ts` angol és magyar szótárából jönnek.
2. `routes/scales/+page.svelte` → `onMount` visszatölti a hangolást és a `lib/state/selection.ts` által olvasott URL-t. A `sel` a választás. A Svelte `$derived` értékei automatikusan újraszámolódnak, ha például a hangnem vagy a hangolás változik. Az oldal `$effect` segítségével javítja az érvénytelen választást és sekély `goto` hívással frissíti a címet.
3. `lib/theory/scales.ts` → `scaleDegrees` a Tonaltól kér neveket és hangközöket. A `tonicName` előjegyzésszámlálása is Tonalt hív. Mindkét helyet át kell vezetni a közös képletkezelésre. A `scaleOnBoard` a hangolás szerinti összes helyet szűri. A `degree` sorszám, így moll pentatonban a második hang hangköze ♭3.
4. `lib/theory/positions.ts` → `scalePositions` fokonként indul a legmélyebb húron, húronként hét hangtól hármat, alatta kettőt vesz. Negatív bundnál egyszer 12-t emel. Az oldal csak a felső ismétlés illeszkedését vizsgálja. Ez nem garantál kényelmes vagy érvényes alapmintát minden új skálára és hangolásra. A `caged.ts` meglévő skála- és hangolásvizsgálata maradjon.
5. A `Fretboard.svelte` ma `notes` és `active` alapján színez. Az arpeggióknál használt `route`, `step`, `fingers` és `onselect` már rendelkezésre áll. A skálaoldalon nincs gyakorlatsor-lejátszó. Az arpeggiómotor mintakeresője akkordokra épül, a validálás és lapozás ötlete átvehető.
6. **Kiadás előtti függőség** a `lib/state/progression-selection.ts` az összes skálát a `hasSevenNotes` alapján szűri. Egy ismeretlen típus már inicializáláskor hibát okozhat, egy hétfokú típusból pedig előállhat nem támogatott akkord. Elsőként rögzítsük a mai kilenc progressziós típust külön listában. Új típus csak mind a hét fok hármas- és szeptimakkordjainak ellenőrzése után kerülhessen ide.

## Hogyan lesz egy ábrából teljes nyak?

**A képlet a kiindulópont.** Egyetlen teljes oktáv elegendő, ha az alaphang, a hangolás és az összes fok ismert. Hiányos részletből több skála is következhet. Ilyenkor a cím, a képlet vagy további ábra igazolja a hiányzó fokokat. A bizonytalan alakzat maradjon külön példa. A szerző ujjválasztása egyetlen mintából nem vezethető le egyértelműen.

### Javasolt tiszta TypeScript modulok a lib/theory/scale/ könyvtárban

- `definitions.ts` tárolja a stabil azonosítót, rendezett hangközöket, névváltozatokat, családot, opcionális Tonal-nevet, forrásoldalt és ellenőrzési állapotot. Az előjeles fokból számoljuk a félhangot. Azonos félhangkészlet összeköthet két értelmezést. A szövegek maradjanak a szótárban.
- `resolve.ts` állítsa elő a mai `ScaleDegree[]` adatot. A saját képletekhez hangközzel transzponáljon, hogy A harmonikus mollban G♯ maradjon. A 12 bites maszk gyors összevetésre jó. A hangközök írásmódja külön megmarad.
- `windows.ts` generáljon helyeket, `fingerings.ts` rendelje hozzá az ujjakat, `validate.ts` számolja újra függetlenül a hangokat. A mai `Position` legyen adapter a megjelenítéshez. A lejátszási sorrend külön `exercises.ts` kimenet legyen, mert egy hang többször is előfordulhat.

### Generálási szabályok és próba

1. Minden húron 0-tól a kiválasztott 22. vagy 24. bundig számoljunk. A pont akkor tartozik a skálába, ha `(openMidi + fret - tonicPc + 12) % 12` a képlet része. Azonos MIDI két húron két választható fogás marad.
2. Öt egymást követő bund kezdete legyen `a`. A legalsó húr `a` bundjának alaphanghoz mért félhangja adja a 12 lehetséges címkét. Ez a viszonyítási pont skálán kívül is lehet. Minden illeszkedő fizikai kezdőbundot vizsgáljunk meg. A 12 címke, az 5/7 fok szerinti indulás és az öt CAGED-alak külön választás.
3. Az öt bund hangjait húronként szűrjük. Normál hangolásban az öt bund lefedi a következő húr előtti félhangokat, a G–B határon átfedés lehet. A térképen maradjon minden pont. Folyamatos futamhoz hangmagasságonként válasszunk fogást a legkisebb ugrással, a hiányzó fokot ne ugorjuk át.
4. A 15. oldal alapján az öt bundhoz a mutatóujjas nyújtás jelöltje `1 1 2 3 4`, a kisujjasé `1 2 3 4 4`. Mindkettőnek legyen változata, amely a két magas húron egy bunddal feljebb helyezi az ablakot. Ott újra szűrjük a hangokat. Az üres húr külön 0, a nyitott fekvés külön változat. Az azonos ujjal elért szomszédos hangoknál jelöljük a váltást. Ezek generált javaslatok, kézi összevetés után kaphatnak ellenőrzött jelölést.
5. A hangolást minden alkalommal a `tuning.current` adja. Drop D, 7–8 húr és egyedi hangolás esetén újraszámítás szükséges. A két magas húros eltolást kezdetben csak standard hangolásnál kínáljuk. A kényelmetlen nyújtás, a szomszédos húrokon eltérő bundra kerülő azonos ujj és a gyakori váltás rontsa a rangsort. Hiányos oktávnál maradjon a térkép, a teljes oktávot igénylő feladat kínáljon közeli megfelelő fekvést.
6. Stabil sorrendben járjuk be a fizikai helyeket. Azonos húrokon és bundokon azonos ujjrend egyszer szerepeljen. A szimmetrikus skálák ismétlődő formáit csoportosítsuk, minden tényleges hely és tonikajelölés megőrzésével. A 2NPS és 3NPS csak ellenőrzött, játszható mintánál jelenjen meg. Hat, nyolc és tizenkét hangnál az ablak legyen az első elérhető fekvésrendszer.

**Kézzel ellenőrizhető példa.** A-moll blues, standard hangolás, 5–9. bund, eltolás nélkül. A mély E húron az 5. és 8. bund A és C. Az A húron az 5., 6., 7. bund D, D♯, E. A D húron az 5. és 7. bund G és A. Ez egy teljes oktáv. A 6–10. bund ablakában a mély E 6. bundja B♭, ezért a ♭2 címkéjű sor első skálahangja a 8. bundon C. Ha az első mintát egy bunddal egyszerűen feljebb tolnánk, B♭-moll bluest kapnánk. A 17–21. bund viszont az eredeti fogás oktávja.

## Gyakorlás és felület

- A jelenlegi skálaválasztó kapjon keresést angol és magyar névre, aliasra és képletre. A gyakori skálák maradjanak elöl. A rendszerkapcsoló jelenleg csak CAGED esetén látszik, ezt az elérhető rendszerek számához kell kötni. A nyak felett legyen előző/következő, bundtartomány és ujjrend. Mobilon elég egy sor és egy lenyitható rész.
- **Első gyakorlatok** egy oktáv fel–le egyszer játszott csúcshanggal, majd gördülő hármasok és négyesek. Hármasoknál `1 2 3 | 2 3 4 | 3 4 5` a skála sorszámait jelenti. A hiányos utolsó csoport kimarad. Ismétléskor a közös határhang egyszer szóljon. Ezek saját gyakorlatsablonok.
- **Könyvhöz kötött folytatás** alaphangkeresés és oktávpárok (11–14.), C-dúr 3NPS váltással (345.), kilenc hang három húron oda-vissza (349–350.), C–F–B♭ kvartlépések (351.), dúrból harmonikus moll a 3. és 6. fok leszállításával (352.). Kromatikus beszúráskor (340.) csak a gyakorlat eseménye kap átmenőhangot. Ezt külön pontként rajzoljuk ki, a skálaképlet maradjon változatlan.
- **Lejátszás** a lépések tartalmazzák a húr–bund párt, MIDI-t, időtartamot ütésekben és opcionális ujjat. A hang és a kiemelés ugyanazt a sorrendet kövesse. Elsőként léptetés, indítás, szünet, újrakezdés, ismétlés és tempó. A fejléc metronómjával közös Web Audio időalap, a szóköz jelenlegi funkciója maradjon. A `lib/audio/guitar.ts` mintái MIDI 28–88 között szólnak. Ezen kívül legyen jelzett néma gyakorlás. Váltáskor az előre ütemezett hangokat és a késve betöltődő lépéseket is érvénytelenítsük.
- **Későbbi akkordnézet** a kiválasztott akkord hangjait tényleges hangmagasság alapján emeljük ki. Például G7 esetén a G–B–D–F megléte szűrő lehet. A többi fok színezőhangként jelenjen meg. Ez önmagában nem dönti el, mi illik egy akkordmenetbe.

## Kiadási sorrend és elfogadás

| Lépés               | Eredmény                                                                      | Akkor mehet tovább, ha…                                                                                                        |
| ------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 0. Alapállapot      | Régi URL-ek, 11 skála, 9 progressziós típus tesztje, külön progressziós lista | A jelenlegi hangok és pozícióazonosítók változatlanok                                                                          |
| 1. Képlet és térkép | 68., 100., 134., 136., 218., 336., 338. és 340. oldal, összesen 8 új típus    | Mind a 19 típus mind a 12 alaphangon helyes. A 100. oldal saját képlettel is működik. Hibás fekvés helyett teljes nyak látszik |
| 2. Fekvés           | 12 ablakcímke, négy ujjrendjelölt, lapozás, hangolásfüggő ellenőrzés          | A 144–145. és 345. oldal C-dúr példái és a fenti blues próba összevetve, eltérések dokumentálva                                |
| 3. Gyakorló         | Első három sablon, hang, követés, ismétlés                                    | A-moll blues példa végigjátszható, a skálaváltás leállítja a hangot, mobilon és billentyűzettel is használható                 |
| 4. Teljes katalógus | Családonként ellenőrzött adagok, keresés, majd haladó feladatok               | A 155 sor mindegyikének van döntése, a vitás tételek nem publikálódnak automatikusan                                           |

**URL-szerződés.** A régi `/scales?key=A&scale=major&sys=caged&pos=E&oct=1` maradjon érvényes. Javasolt új példa `/scales?key=A&scale=minor-blues&sys=window&start=5&hand=index&exercise=octave`. A mostani `pos` csak 1–7 vagy CAGED betű lehet, a kötőjelet a parser szóközzé alakítja. Explicit slug–azonosító táblával és rendszerenkénti ellenőrzéssel bővítsük. A `start` tényleges bund, így ablaknál nincs szükség `oct` paraméterre. Hangolás visszatöltése után validáljunk. Megosztott link sose indítson magától hangot.

**Tesztmátrix.** Vitest alatt minden jóváhagyott képlet × 12 alaphang × 22/24 bund × gyári hangolások. Ellenőrizzük a bundhatárt, hangkészletet, oktávazonosságot, sorrendet, stabil azonosítókat és az összes ablak együttes lefedettségét a széleken is. Egyedi hangolásnál külön negatív eset a hiányzó fok és a túl széles fogás. Playwright alatt régi és új link újratöltése, EN/HU, CAGED kiesése, 24→22 váltás, hangoláscsere játék közben, Progressions és Arpeggios próba. A kényelmet valódi gitáron is értékeljük.

**Telepítés.** A projekt CI-jével egyezően minden lépés előtt és után `pnpm lint`, `pnpm check`, `pnpm test`, `pnpm build`, `pnpm test:e2e`. A PDF és a CSV nélkül is épüljön az app. A `build/` kimenetbe csak az ellenőrzött definíciók kerüljenek. A `wrangler.jsonc` szerint a Cloudflare ezt a könyvtárat szolgálja ki. A repo leírása szerint a push külön telepítést indít, ezért a helyi ellenőrzés előzze meg a main frissítését. Először helyi statikus előnézetben, majd az éles címen is nyissuk meg a két fenti linket és a Progressions oldalt.

**Visszaállítás.** Minden lépés külön visszavonható commit legyen. Kiadás előtt rögzítsük az utolsó működő commitot és buildet. Hibás képletnél az érintett definíciót vegyük ki a választható készletből. Lejátszási hibánál a 3. lépés visszavonható a térképek megtartásával. Betöltési vagy progressziós hibánál az utolsó működő buildet állítsuk vissza, majd a hibás változást visszavonó committal hozzuk összhangba a forrást. Ismételjük meg a linkpróbákat. Adatbázis-migráció nincs.
