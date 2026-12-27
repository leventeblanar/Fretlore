# Guitar Secrets: Harmonic Minor Revealed

Don Mock, Warner Bros. · 39 oldalas, fényképezett PDF · [áttekintés](README.md)

> A PDF hiányos: a nyomtatott 12., 18. és 25. oldal nincs benne. Emiatt nincs meg a 6C és a 7. példa, a második mesterfekvés négy arpeggiója (10D–G) és a bluesról szóló 9. fejezet.

## Miről szól

Az összhangzatos moll elsősorban **a V7 skálája**, nem az i. foké. A-mollban az E7 fölött szól, Am-re érve vissza kell váltani természetes mollra vagy dórra. Mock ezért azt kéri, hogy a formákat eleve „E7-skálaként” tanuld meg.

| PDF   | Tartalom                                                        |
| ----- | --------------------------------------------------------------- |
| 4–5   | Honnan jön a skála: a v7-ből V7 lesz                            |
| 6–7   | Öt függőleges forma, bekarikázott E7 referenciaakkorddal        |
| 8–10  | Szekvenciák: terc, négyes csoport, minden akkordhangról, szext  |
| 12–16 | A hét négyeshangzat és arpeggióik két mesterfekvésben           |
| 17–19 | A hét arpeggio egy domináns fölött                              |
| 20–22 | Moll ii–V–i                                                     |
| 23–27 | iv és VI, szűkített akkord, álló és feloldódó domináns, i(maj7) |
| 28–30 | Hármashangzatpárok                                              |
| 31–33 | Vízszintes formák                                               |
| 34–37 | Lickek                                                          |

## A hét arpeggio a domináns fölött

A-moll, E7 fölött (PDF 17). A hangokat újraszámoltam.

| Fok | Arpeggio | Az E7-hez mérve | Hangzás      |
| --- | -------- | --------------- | ------------ |
| i   | Am(maj7) | 11 #5 1 3       | E7(#5,11)    |
| ii  | Bm7b5    | 5 b7 b9 11      | E7(b9,11)    |
| III | Cmaj7#5  | #5 1 3 5        | E7(#5)       |
| iv  | Dm7      | b7 b9 11 #5     | E7(#5,b9,11) |
| V   | E7       | 1 3 5 b7        | E7           |
| VI  | Fmaj7    | b9 11 #5 1      | E7(#5,b9,11) |
| vii | G#dim7   | 3 5 b7 b9       | E7(b9)       |

## Formák

- **Függőleges:** öt forma, nagyjából két oktáv. Az első kettőt számszerűen is összevetettem az ötbundos ablakkal, mindkettő pontosan egyezik (`sys=window`, A-moll, 4. és 6. bund; a másodiknál a két felső húron eltolt kézzel).
- **Vízszintes:** 3–4 hang húronként. A 22A az A-moll skálát a 4.-től a 13. bundig viszi, húronként 4-3-4-3-4-3 hanggal; a 22B D-mollban 3-4-3-4-3-4 hanggal.
- **Hathangos változat** (24A–B): egy skálahang kihagyásával tiszta három hang/húr, gyors futamokhoz.

## További ötletek

- **Hármashangzatpár:** az V és a VI két szomszédos dúr hármas (A-mollban E és F). Csak ezekből is kihallatszik a skála. Ugyanígy a iv és az V (Dm és E).
- **Szűkített akkord:** a menetbeli dim7 többnyire álruhás V7b9. Azt kell megnézni, hová oldódik. Cmaj7–Bbdim7–Dm7 esetén a Bbdim7 valójában A7b9, tehát D összhangzatos moll.
- **Álló domináns:** hosszan kitartott E7 fölött a skála fríg domináns színt ad.
- **Ereszkedő basszus:** Am – Am(maj7)/G# – Am7/G – D7/F#. A második akkord V7-ként működik.

## Mi van meg, mi hiányzik

- **Megvan:** a skála és mind a hét módusza, a hét akkord a Progressziókban, a hét arpeggio, az ötbundos ablak. A `phrygian dominant` leírása már jelzi az anyaskálát.
- **Hiányzik:** az E7 kiemelése az A-moll skálán (a `chord=` a skála alaphangjára épít), a skálaváltás akkordonként, a hármashangzatpár, a terc- és szextszekvencia, a vízszintes forma.
- **Gyenge pont:** a három hang/húr rendszer itt kényelmetlen nyújtásokat ad (A-moll 5. fekvés, mély E húr: 0-1-4). Mock függőleges formái kényelmesebbek, ezért e skálánál az ablakot érdemes elsőnek ajánlani.

## Beépítés

1. **Referenciaakkord** a Skálák oldalon: az akkord alaphangja a skála bármely foka lehessen. Összhangzatos mollnál a felajánlott akkord a V7 legyen. URL: például `ref=5.7` (fok és szeptim, a Progressziók jelölésével).
2. **„A V7 fölött játszd” magyarázat** a skála részleteinél: a `usage.ts` a skálához ma az i. fok akkordjait adja. Az összhangzatos mollnál a V7 kerüljön előre, a feloldással együtt.
3. **Szekvenciák**: `thirds` és `sixths` az `exercises.ts`-ben. A mostani `skips` ugyanazt a hangsort adja, mint a tercek (n, n+2), ezért ahhoz elég az átnevezés vagy a felirat; valóban új a szext (n, n+5).
4. **Hét arpeggio egy fekvésben**: egy ablakon belül lapozható a skála hét akkordja, mindkét hangközfelirattal (saját és V7-hez mért).
5. **Progressziók**: moll ii–V–i sablon, akkordonként skálával: ii és V összhangzatos moll, i természetes moll vagy dór.
6. **Szűkített akkord értelmezése**: rövid tudáskártya az Akkordok oldalon dim7-nél, a négy lehetséges V7b9 felsorolásával.
