# Guitar Secrets: Melodic Minor Revealed

Don Mock, Warner Bros. · 49 oldalas PDF · [áttekintés](README.md)

## Miről szól

Egyetlen skála (a „jazz” dallamos moll, fel és le ugyanaz) sok akkord fölött. Mock nem hét móduszt tanít, hanem azt, **honnan indítsd ugyanazt a dallamos mollt** az akkordhoz képest. Az öt könyv közül ez adja a legtöbbet a hiányzó „mit játsszak fölötte” funkcióhoz.

| PDF   | Tartalom                                                        |
| ----- | --------------------------------------------------------------- |
| 4–6   | A skála eredete                                                 |
| 7–11  | Öt függőleges forma, szekvenciák                                |
| 13–20 | A hét négyeshangzat és arpeggióik két mesterfekvésben           |
| 21–31 | Álló és feloldódó domináns, a négy használat                    |
| 32–34 | Arpeggiók alterált domináns fölött, a két domináns mesterfekvés |
| 35–38 | Nem domináns akkordok, menetek elemzése                         |
| 39–42 | Hármashangzatpár, vízszintes formák, pentatonok                 |
| 43–48 | „Outside” játék, kromatika, lickek                              |

## A négy használat

G7 fölött, a hangok a G7-hez mérve:

| Szabály                 | Skála            | Hangok             | Hangzás                      | Módusz az appban     |
| ----------------------- | ---------------- | ------------------ | ---------------------------- | -------------------- |
| Kvinttel feljebb        | D dallamos moll  | 5 13 b7 1 9 3 #11  | G7#11, állóra is jó          | `mixolydian sharp 4` |
| **Fél hanggal feljebb** | Ab dallamos moll | b9 #9 3 b5 #5 b7 1 | alterált, minden feszültség  | `locrian b4`         |
| Egész hanggal lejjebb   | F dallamos moll  | b7 1 b9 #9 11 5 13 | b9, #9 és 13; **nincs terc** | `dorian b2`          |
| Kvarttal feljebb        | C dallamos moll  | 11 5 #5 b7 1 9 3   | #5, enyhe feszültség         | `mixolydian b6`      |

Elméletileg az ötödik, a Bb dallamos moll is szóba jön, mert abban sincs nagy szeptim; Mock ezt nem ajánlja.

**Az app ezt már félig tudja:** mind a négy módusz a katalógusban van, és az anyaskála is ki van írva. Csak fordítva kell keresni: G7-et kell választani, és onnan kellene a négy javaslatot látni.

### Arpeggiók az alterált domináns fölött

Ezt Mock házi feladatnak hagyja (PDF 32). Ab dallamos moll G7 fölött, az app moduljaival kiszámolva:

| Arpeggio  | G7-hez mérve |
| --------- | ------------ |
| Abm(maj7) | b9 3 #5 1    |
| Bbm7      | #9 b5 b7 b9  |
| Cbmaj7#5  | 3 #5 1 #9    |
| Db7       | b5 b7 b9 3   |
| Eb7       | #5 1 #9 b5   |
| Fm7b5     | b7 b9 3 #5   |
| Gm7b5     | 1 #9 b5 b7   |

Ugyanígy a másik három használatra is kijön a hét-hét arpeggio, összesen 28.

## A két mesterfekvés

Mock mindent két ismert dominánsfogás köré rendez. Az 5. bundnál:

| Használat             | 1. fekvés: A7, alaphang a 6. húron | 2. fekvés: D7, alaphang az 5. húron |
| --------------------- | ---------------------------------- | ----------------------------------- |
| Kvinttel feljebb      | E dallamos moll, 4. forma          | A dallamos moll, 2. forma           |
| Fél hanggal feljebb   | Bb, 1–2. forma                     | Eb, 4–5. forma                      |
| Egész hanggal lejjebb | G, 2–3. forma                      | C, 5. és 1. forma                   |
| Kvarttal feljebb      | D, 5. forma                        | G, 3. forma                         |

A kéz egy helyben marad, csak a skála változik. Ez jó képernyő: egy fogás, négy kapcsoló, helyben átszíneződő fogólap.

## Formák

Mind az öt függőleges formát összevetettem az ötbundos ablakkal. Négy pontosan egyezik; a negyedik formánál az ablak egyetlen ismétlődő hanggal többet mutat.

| Forma (A dallamos moll) | 1.                | 2.  | 3.  | 4.  | 5.  |
| ----------------------- | ----------------- | --- | --- | --- | --- |
| Ablak kezdőbundja       | 1 (eltolt kézzel) | 4   | 6   | 9   | 11  |

A vízszintes formák (39–40. példa) 3–4 hangot tesznek egy húrra, és a nyak nagy részén végigvisznek.

## További ötletek

- **Hármashangzatpár:** a IV és az V két dúr hármas egész hang távolságra (A-mollban D és E). A két szeptimakkord együtt kiadja mind a hét hangot.
- **Két pentaton:** A dallamos mollból D9 és E9 pentaton. Mindkettő a `dominant ninth pentatonic`, D-ről, illetve E-ről; csak a kapcsolat hiányzik.
- **Más akkordok:** i(maj7), III maj7#5, vi m7b5 (Dm7b5 fölött F dallamos moll), vii m7b5 inkább állóakkordként.
- **Outside:** álló Cm7 fölött néha a G7 alterált skálái, két-négy ütemes ki-be lépésekkel.

## Beépítés

1. **„Mit játsszak fölötte?” panel**, közös a többi könyvvel (`superimpose.ts`):
   - bemenet: akkord és helyzet (feloldódik dúrra, feloldódik mollra, áll),
   - kimenet: skálák feszültség szerint rendezve, kiírt szabállyal és a hangok szerepével,
   - minden sor a Skálák oldalra visz a megfelelő kulccsal, skálával és fekvéssel.
2. **Kétféle nézőpont**: „G alterált” és „Ab dallamos moll” ugyanaz a hangkészlet. Mutassuk mindkét nevet, a Mock-féle szabály legyen elöl.
3. **Mesterfekvés nézet**: a referenciaakkord (lásd [harmonic-minor.md](harmonic-minor.md)) fix, a négy skála gombbal váltható.
4. **Pentatonkapcsolat** a skála részleteinél: „Ebben a skálában benne van: D9 pentaton, E9 pentaton”. Ez részhalmaz-keresés a katalóguson, minden skálára működik.
5. **Szekvenciák**: a 6–9. példák elve (négyes csoport, háromhangos visszalépés, hatos ereszkedő csoport) az `exercises.ts`-be.
