# Guitar Secrets: Symmetrical Scales Revealed

Don Mock, Warner Bros. · 65 oldalas PDF · [áttekintés](README.md)

## Miről szól

A szűkített (egész-fél) és az egészhangú skála ismétli önmagát, ezért **egyetlen forma elég, a többi ennek az eltolása**. Az app ezt az elvet az arpeggióknál (dim7, aug) már használja, a skáláknál még nem.

| Skála      | Ismétlődés   | Hány különböző skála | Név az appban                                    |
| ---------- | ------------ | -------------------- | ------------------------------------------------ |
| Szűkített  | 3 bundonként | 3                    | `whole half diminished`, `half whole diminished` |
| Egészhangú | 2 bundonként | 2                    | `whole tone`                                     |

| PDF   | Tartalom                                        |
| ----- | ----------------------------------------------- |
| 5–6   | Móduszok, álló és feloldódó domináns            |
| 7–18  | Szűkített: formák és szekvenciák                |
| 19–20 | Szűkített arpeggiók                             |
| 21–28 | Használat ii–V–I-ben, hathangos alakzatok       |
| 29–36 | Négy dúr hármashangzat, álló akkordok           |
| 37–45 | Egészhangú: formák, szekvenciák, arpeggiók      |
| 46–53 | Használat ii–V–I-ben, II7 és álló akkord fölött |
| 54–58 | A fogólap geometriája, X-alakzatok              |
| 59–63 | Lickek                                          |

## Melyik akkordra melyik

- **G7 fölött szűkített:** G-ről fél hanggal indul (`half whole`), vagy fél hanggal feljebb, Ab-ról egésszel (`whole half`). A kettő ugyanaz. Hangjai: 1 b9 #9 3 #11 5 13 b7, tehát a #5 kivételével minden alteráció.
- **Ugyanaz a vonal négy dominánsra jó:** G7, Bb7, Db7, E7. Három szomszédos bundon mind a 12 domináns lefedhető.
- **G7 fölött egészhangú:** 1 9 3 b5 #5 b7. Bármelyik hangja lehet alaphang. A II7 kedvelt skálája is.
- **Moll ii–V:** a m7b5 és a V7b9 fölött ugyanaz a szűkített skála használható.

## Formák

| Forma                         | Bundok a mély E-től a magas E-ig                           | Az appban                                                         |
| ----------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------- |
| Szűkített, 3 hang/húr (3A, C) | 8-10-11, 8-9-11, 7-9-10, 7-8-10, 7-9-10, 7-8-10            | A `scalePositions` pontosan ezt adja, de az oldal nem kínálja fel |
| Szűkített, vízszintes (3C, G) | 3-4-6-7, 4-5-7-8, 5-6-8-9, 6-7-9-10, 8-9-11-12, 9-10-12-13 | Nincs                                                             |
| Egészhangú alapforma (41A, A) | 5-7-9, 6-8, 5-7-9, 6-8, 6-8, 5-7-9                         | Az ablak az 5. bundtól pontosan ez                                |
| Egészhangú, 2 hang/húr (41C)  | húronként kettő, felfelé játszva lefelé csúszik            | A `scalePositions` ezt számolja, de az oldal nem kínálja fel      |
| Egészhangú, 3 hang/húr (41D)  | húronként két egész lépés, felfelé kúszik                  | Nincs                                                             |

A Skálák oldalon a `nps` feltétel csak az öt- és a héthangú skálákat engedi (`src/routes/scales/+page.svelte`). A számítás a nyolchangúra is jó, de 8 fekvést ad, amelyből csak 2 különböző alakú; az egészhangúnál 6-ból csak 1.

## Alakzatok

- **Hathangos szűkített alakzat** (PDF 27): a 3A forma három egyforma részre bomlik a 6–5., a 4–3. és a 2–1. húron. Egy rajta kitalált dallam mindhárom helyen megismételhető.
- **Öthangos egészhangú alakzat** (PDF 40): ugyanez, 3 + 2 hanggal.
- **X-alakzat** (PDF 55–57): az egészhangú skála a nyakon X-ekbe rendeződik. Háromhúros példa C-ről: 8–9–10, majd 8–9–10 a másik átlón vissza.

## Akkordok a skálában

A fél-egész skála 1, b3, b5 és 6 fokán egyaránt épül **dúr, moll, m7, 7 és m7b5** akkord, dim7 pedig mind a nyolc hangján (kiszámolva). A7 fölött így a négy dúr hármas: **A, C, Eb, F#**. A tizenkét hangjuk ismétlés nélkül a skála nyolc hangja. Mock ezt tartja a skála legjobb kulcsának.

## Szekvenciák

| Elv                                | Példa  |
| ---------------------------------- | ------ |
| 2-1-4-3-6-5                        | 4      |
| Négyes csoport, húrpárról húrpárra | 5      |
| Ereszkedő hatos csoport            | 9, 46  |
| Hangköz a dim7 hangjai fölé        | 10–12  |
| Öt- és héthangos csoport           | 13, 45 |
| Hangsúlyeltolás 1–3 tizenhatoddal  | 6A     |
| Ugyanaz triolában, nyolcadban      | 6B     |
| Oktáváthelyezés                    | 72–74  |
| Húronként fordított sorrend        | 68     |

A hangközös elvhez szabály is tartozik: a dim7 négy hangja fölé nagy tercet, kvintet vagy kis szeptimet téve a fél-egész; kvartot, kis szextet vagy nagy szeptimet téve az egész-fél skála jön ki.

## Beépítés

1. **Fekvések a szimmetrikus skálákon** (első lépésnek ezt javaslom): az `nps` engedje a 6 és a 8 hangot, de csak a szimmetrikus skáláknál. A fekvésekből formánként egy maradjon, a lapozó pedig 2, illetve 3 bundonként léptesse. Az arpeggiomotor `distinctShapes` és `placements` függvénye mutatja a mintát. A felirat egészhangúnál „2 hang/húr” legyen.
2. **„Négy alaphang” jelzés**: a skála részleteinél írjuk ki, hogy G7, Bb7, Db7 és E7 fölött ugyanaz.
3. **Alakzat-ismétlő gyakorlat** (`exercise=shape`): a hathangos alakzaton választható sorrend, amelyet a program a három húrpáron megismétel. Szabály alapján generál, kész licket nem másol.
4. **Négy hármashangzat** gyakorlat a szűkített skálán: a négy dúr arpeggio egy fekvésben, váltakozva.
5. **Vízszintes forma**: négy hang/húr, felfelé 1-2-4-4, lefelé 4-3-1-1 ujjrenddel. Az ujjrend irányfüggő; az arpeggiomotor `up` és `down` mezője ezt már ismeri, a skálagyakorló még nem.
6. **Hangsúlyeltolás** kapcsoló a gyakorlóban: ugyanaz a hangsor 1–3 hanggal eltolt csoportosítással.
