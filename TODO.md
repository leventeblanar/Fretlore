# Teendők

Ami kész, az innen kikerül, a története a gitben marad. A háttér a Don Mock-könyvek feldolgozása: [docs/don-mock/README.md](docs/don-mock/README.md). A könyvek lickjeit, szövegét és ábráit nem másoljuk át, saját vagy szabályból generált vonalak kellenek.

## 1. „Mit játsszak fölötte?”

Akkordból indulva megmutatja, milyen skála és arpeggio szól fölötte, és milyen hangzást ad.

- [ ] `src/lib/theory/superimpose.ts`: szabályok `{ over, up, quality }` alakban, a hangok szerepe (b9, #9, #5) és a hangzás neve számolva. Teszt: a 30 soros tábla az [artful-arpeggios.md](docs/don-mock/artful-arpeggios.md)-ben.
- [ ] Skálák egy domináns fölé, feszültség szerint rendezve: a dallamos moll négy használata, összhangzatos moll, szűkített, egészhangú ([melodic-minor.md](docs/don-mock/melodic-minor.md)). Mindkét név látsszon: „Ab dallamos moll” és „G alterált”.
- [ ] Panel az Akkordok oldalon („Arpeggiók és skálák fölé”) és az Arpeggiók oldalon („Mi fölött szól jól?”), a találat a megfelelő oldalra visz.
- [ ] Feliratváltó az Arpeggiók oldalon: saját hangköz vagy az akkordhoz mért (URL: `over=G7`).
- [ ] Referenciaakkord más alaphangról a Skálák oldalon, például E7 az A összhangzatos mollban (URL: `ref=5.7`). A mostani `chord=` csak a skála alaphangjára épít ([harmonic-minor.md](docs/don-mock/harmonic-minor.md)).
- [ ] Két domináns mesterfekvés: az akkord fix, a skálák gombbal válthatók.

## 2. Célhang-gyakorlat, hármashangzatpárok, vízszintes formák

- [ ] `src/lib/theory/scale/approach.ts`: a két kromatikus rávezetés. Fél hanggal a cél fölött lévő skálahangnál +1 −2 −1 0, minden más esetben +2 +1 −1 0 ([target-tones.md](docs/don-mock/target-tones.md)).
- [ ] `exercise=target` a Skálák oldalon: akkordhangokra vagy minden skálahangra, felütéssel, hogy a cél ütésre essen. A skálán kívüli hang külön jelölést kap, a célhang karikát.
- [ ] Hangérték-választó a skálagyakorlóban (ma egy hang jut egy ütésre).
- [ ] Hármashangzatpárok: V+VI az összhangzatos, IV+V a dallamos mollban, négy dúr hármas a szűkítettben. Utána bitonális arpeggio (G7 + A).
- [ ] Vízszintes formák: négy hang/húr a szűkítettben (fel 1-2-4-4, le 4-3-1-1), 3–4 hang/húr a mollokban, három hang/húr az egészhangúban.
- [ ] Alakzat-ismétlő gyakorlat a szimmetrikus skálákon: egy két húron kitalált dallam megismétlése a másik húrpárokon ([symmetrical-scales.md](docs/don-mock/symmetrical-scales.md)).
- [ ] Hangsúlyeltolás a gyakorlóban: ugyanaz a hangsor 1–3 hanggal eltolt csoportosítással.

## 3. Később

- [ ] Lick-könyvtár saját frázisokkal ii–V–I, V7 és álló akkord fölé. Az 1. pont után érdemes elkezdeni. A tabhoz hanghossz, akkordjel és kiemelés kell.
- [ ] Skálaajánlás a progresszió akkordjaihoz: a fogólap akkordváltáskor skálát vált. Sablonok: dúr ii–V–I, moll ii–V–i.
- [ ] Kísérősáv a Progressziók oldalon: a sávba húzott akkordokat kísérje, ütemenként vagy az akkord hosszával.
- [ ] Balkezes mód.
- [ ] Függőleges fogólap mobilon.

## 4. Zeneelméleti alapok

Az 1–3. lecke kész, a leírás: [FRETNOESIS_MUSIC_THEORY_BASICS.md](FRETNOESIS_MUSIC_THEORY_BASICS.md).

- [ ] 4–7. lecke: skálafokok, hármashangzatok, szeptimakkordok, arpeggiók. Közös akkordépítő és akkordhang-jelölés.
- [ ] 8–9. lecke: hangnemek és diatonikus akkordok, akkordmenet-építő, közös játszótér.

## Kézi próbák

- [ ] Telefonon: a hangközök jelölőinek húzása a körben, és a lépésépítő oldalra görgetése.
- [ ] Gitárral: kényelmes-e, amit a csillag ajánl a `/scales?sys=window&start=8&label=finger` nézetben?
- [ ] Telefonon: hosszú skálanevek és keresés a képernyő-billentyűzet mellett a skálaválasztóban.
- [ ] Telefonon: `/arpeggios?q=7%235sus4`, a kijelölt szeptimakkord alcsoportja és a hosszú nevek.
