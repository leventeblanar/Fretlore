# Key és Scale egy sorban

**Tervezési javaslat a Skálák oldalhoz** · [Kattintható látványterv](scale-picker-preview.html)

A fogólap tetején az **A ⌄** és a **Moll blues ⌄** legyen maga a cím. Mindkettő nyitható. Az alaphang egy kis gombnyi helyet foglal, a skálanév kapja a szabad szélességet. A skálát egyetlen, háromoszlopos panelből választjuk ki. A fogólap helyben marad, amikor megnyílik a panel.

A HTML külön fájlként nyitható meg. A példában a skálapanel eleve nyitott, hogy rögtön látszódjon a hierarchia. A kész alkalmazásban zárva indulna. A terv valódi katalógusadatokat használ. A fogólap szemléltető vázlat, az alkalmazás saját SVG-je és lejátszója változatlanul megmaradna.

## Zárt állapot

```text
[ A  ⌄ ] [ Moll blues             ⌄ ]    Felirat [ Hangnév | Hangköz | Fok ]   [22 | 24]
 A · 1     C · ♭3     D · 4     D♯ · ♯4     E · 5     G · ♭7
───────────────────────────────────────────────────────────────────────────────────────
                                  F O G Ó L A P
                        Jelmagyarázat · Fekvés · Ujjrend
                                     Gyakorlás
```

- A mostani címsor helyére kerül a választó. A két alsó kártya felszabadul, egy skálaváltás után a fogólap látható marad. A fejléc metronómja és hangolásválasztója a helyén marad.
- A 232 × 232 pixeles kvintkör csak az alaphanggomb megnyitására jelenik meg. Marad a jelenlegi sorrend és hangnévírás. A rádiógomb kiválasztása bezárja a panelt. Az alaphang és a skála külön módosítható.
- A hangok és hangközök közös, tömör sora kiváltja a jelenlegi képletet és az alsó nagy foklapkákat. A sorszám, hangnév és hangköz részletes listája, az aliasok és a könyvoldal a „Skála részletei” alatt megmarad. Hosszú képletnél tördelés, a skálanév mindig kiolvasható.
- A címsor akadálymentes neve továbbra is az aktuális hangnem és skála. A két gomb külön kapja meg az „Alaphang” és a „Skála” nevet, az értéket és a nyitott állapotot.

## Nyitott skálapanel

Felül egyetlen kereső és a jelenlegi akkordszűrő. Alatta három egymás mellett látható lista. A második és harmadik oszlop rögtön az aktuális skála útvonalát mutatja. Az első két oszlopban a szám a szűrés után elérhető skálák darabszáma. A harmadikban minden sorban ott a képlet is.

| 1. Csoport                  | 2. Alcsoport                                                                                 | 3. Példa                           |
| --------------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------- |
| Alapskálák · 9              | Dúr és moll · 4, további móduszok · 5                                                        | Harmonikus moll                    |
| Pentatonok · 43             | 7/11 és 7/♯11 · 10, 6/9 · 9, domináns 9 és sus · 12, moll és dúr 9 · 7, 7/6 · 5              | Moll pentaton a 7/11 családban     |
| Bővített hangkészletek · 14 | Hat hang 11 vagy ♯11 fokkal · 6, 9/6 · 3, blues és rokonai · 3, hét hang pentaton alapon · 2 | Moll blues                         |
| Dúr és líd · 30             | Dúr ♭2 · 6, ♯2 · 4, egyéb · 7, líd ♭2 · 5, ♯2 · 4, egyéb · 4                                 | Dupla harmonikus dúr = dúr ♭2 ♭6   |
| Mixolíd és domináns · 21    | ♭2 · 7, ♯2 · 5, módosított 4. fok · 5, módosított 5. vagy 6. fok · 4                         | Fríg domináns a ♭2 ágban           |
| Moll és rokonai · 20        | Dór · 7, eol és fríg · 5, melodikus moll · 8                                                 | Magyar moll = melodikus moll ♯4 ♭6 |
| Lokriszi · 11               | Tiszta 4. fok · 5, leszállított 4. fok · 6                                                   | Alterált = lokriszi ♭4             |
| Szimmetrikus · 5            | 6 hang · 2, 8 hang · 2, 12 hang · 1                                                          | Szűkített fél–egész                |

A táblázat 153 egyedi azonosítót fed le. A példányonkénti besorolás a látványtervben végigjárható. A második szint ott épül hangszámra, ahol ez tényleg szűkít. A többféleképp besorolható alakzatnak egy elsődleges útvonala van. Például a mixolíd ♭2 ♯4 az első módosított fok szerint a ♭2 ágba kerül. A keresés minden elnevezést figyelembe vesz.

**Használhatósági javaslat.** A kész panel tetején legyen egy rövid, külön „Gyakori” sor a dúr, természetes moll, dúr és moll pentaton, valamint moll blues közvetlen kiválasztásához. Ez megkíméli a kezdőt attól, hogy ismernie kelljen a moll pentaton 7/11 elnevezését. Ezek ugyanazokra az azonosítókra mutató gyorsgombok. A látványtervben egyelőre a három oszlop önmagában próbálható ki.

## Viselkedés

1. Nyitáskor a jelenlegi ág és a kiválasztott skála látszik. A köztes választás csak a jobb oldali listákat frissíti. A fogólap, az URL és a futó gyakorlat változatlan.
2. A végleges skála kattintásra vagy Enterre lép életbe. Ekkor a meglévő logika érvényesíti a fekvést és újraszámolja a gyakorlatot. A panel becsukódik, a fókusz visszatér a nyitógombra. Escape és kívülre kattintás elveti a böngészést.
3. Kereséskor mindkét nyelv, az ékezet nélküli név, alias és képlet működik. Javasolt a kész verzióban a találatokat közvetlenül elérhetővé tenni a teljes útvonallal. Például a „magyar moll” találatra egy kattintás elég legyen. A vázlatban a találatok az oszlopokat szűkítik. Üres eredménynél maradjon látható a kereső és legyen szűrőtörlés.
4. Az akkordszűrő a jelenlegi alaphangot használja. A kiválasztott akkord legyen zárt állapotban is látható és törölhető, a fogólap gyűrűi maradjanak meg. A vázlat csak a találatszűrést szemlélteti.
5. Keskeny képernyőn alulról nyíló panelen egyszerre egy szint látszik. A „Vissza” egy szintet lép, a kereső megmarad. Asztalon a nyílbillentyűk sorok és oszlopok között mozognak. Érintéssel is végigjárható, rámutatás önmagában nem vált ágat.

## Beépítési határ egy későbbi fejlesztéshez

- A `src/routes/scales/+page.svelte` tartja a `sel.tonicPc`, `sel.scale`, `sel.quality` értékeket. A panel nyitottsága és az éppen böngészett ág helyi UI-állapot. A jelenlegi megosztott linkek változatlanok.
- A meglévő `KeyWheel.svelte` egy kis nyitható rétegbe kerül csak a Skálák oldalon. A Chords, Arpeggios és Progressions ugyanazt a komponenst használja, ezért a közös kvintkör mérete globálisan ne változzon.
- A `ScaleFinder.svelte` használja tovább a `scale-search.ts` keresést. A háromszintű besorolás stabil skálaazonosítókra épüljön. A könyvoldal és a fordítás változhat. Az eredeti `catalog.ts` listáját a Progressions is használja, ott maradjon a kilenc engedélyezett típus.
- A látvány a Midnight Amber tokenjeit követi. A kiválasztott útvonal borostyán, a képletek és a darabszámok visszafogott színűek. Minden kattintható sor kapjon jól látható fókuszkeretet.
- Elfogadáskor ellenőrizendő a 153 azonosító egyszeri besorolása, a kétnyelvű kereső, a hosszú nevek, az üres találat, a mobilos visszalépés, az Escape és a böngészés közbeni folyamatos lejátszás. A régi, mindig látható skálalistát és kvintkört feltételező böngészőteszteket az új nyitási lépéssel kell kiegészíteni.
