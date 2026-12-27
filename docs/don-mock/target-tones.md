# Target Tones

Don Mock, Guitar Axis Masterclass, 2003 · 26 oldalas PDF · [áttekintés](README.md)

## Miről szól

A jazzes hangzás egyik fő eszköze, hogy a fontos hangra kromatikusan rávezetünk. A könyv két négyhangos képletet ad: három hang előkészít, a negyedik a cél, és ez ütemsúlyra esik.

## A két képlet

| Képlet | Félhang a célhoz mérve | Példa        | Mikor                                                  |
| ------ | ---------------------- | ------------ | ------------------------------------------------------ |
| **#1** | +2, +1, −1, 0          | D Db B **C** | A skála következő hangja a cél fölött egész hangra van |
| **#2** | +1, −2, −1, 0          | F D D# **E** | A skála következő hangja a cél fölött fél hangra van   |

A választás tehát kiszámítható a skálából:

- **C7:** az 1, az 5 és a b7 előtt #1, a 3 előtt #2.
- **Cmaj7:** az 1 és az 5 előtt #1, a 3 és a 7 előtt #2.
- **Cm7:** mind a négy hang előtt #1.
- **Összhangzatos moll:** a b6 fölött másfél hang a távolság. Mock itt is a #1-et használja (18. példa, PDF 12). A szabály ezért: fél hangnál #2, minden más esetben #1.

**Ritmus:** nyolcadnál a képlet az „és”-re indul (1 _és_ 2 _és_ **3**), tizenhatodnál a második tizenhatodra. A cél mindkét esetben ütésre esik.

**Lefelé:** sorban haladva két képlet határán megkettőződne egy hang. Mock kihagyja az egyiket, így háromhangos csoportok lesznek, és a hangsúly eltolódik a négyes lüktetéshez képest (19. példa, PDF 13).

## A könyv felépítése

| PDF   | Tartalom                                                                      |
| ----- | ----------------------------------------------------------------------------- |
| 4–6   | A két képlet, két-két arpeggióforma C7-re, Cmaj7-re és Cm7-re                 |
| 7–8   | Nyolcados frázisok: ugyanez, a célhangok sorrendjét keverve                   |
| 9–10  | Tizenhatodok, a képletek elmélete                                             |
| 11–14 | Skálahangok célzása: dúr, eol, összhangzatos moll, dallamos moll              |
| 14–15 | Ritmizálás: ugyanaz a vonal egyenletesen és szinkópálva                       |
| 15–19 | Blues- és jazzvonalak, dúr és moll ii–V–I                                     |
| 20–22 | Kétkórusos Bb jazz-blues etűd                                                 |
| 23–24 | Akkordmenetek a kísérősávokhoz: C7, Cm7, Cmaj7, ii–V–I, moll ii–V–i, Bb blues |

## Mi van meg, mi hiányzik

- **Megvan:** a könyv összes arpeggiója és skálája, a gyakorló, a tab, a metronóm. A `usage.ts` a kromatikus skálánál egy mondatban említi az átmenőhangot.
- **Hiányzik:** maga a rávezetés. Az `exercises.ts` csak a skála hangjaiból választ (`BoardNote`), skálán kívüli hangot nem tud lejátszani vagy kiírni.

## Beépítés

1. **`src/lib/theory/scale/approach.ts`**: `approach(target, scalePcs)` visszaadja a négy hangot. Tiszta függvény, a fenti szabályok a tesztek.
2. **Új gyakorlat a Skálák oldalon**, `exercise=target`:
   - cél: az akkord hangjai (`chord`) vagy a skála minden hangja,
   - irány: fel vagy le, lefelé a megkettőzött hang kihagyásával,
   - a kezdés felütés, hogy a cél ütésre essen.
3. **Fogáskeresés**: a négy hangot a fekvéshez közel, lehetőleg egy húron kell elhelyezni. Mock is egy vagy két szomszédos húrt használ. A hangokat a teljes nyakból (`boardPositions`) kell venni, nem a skála pontjaiból.
4. **Megjelenítés**: a skálán kívüli hang külön, semleges jelölést kapjon a fogólapon és a tabban, a célhang legyen bekarikázva. Borostyánt csak a tonika kapjon.
5. **Arpeggiók oldal**: ugyanez a kapcsoló az útvonalra („Kromatikus rávezetéssel”).
6. **Később a Progressziók oldalon**: az akkordváltás első hangja legyen célhang, az előző akkord utolsó három hangja pedig a rávezetés. Ez a futamokat össze is kötné.

Az új gyakorlathoz nyolcad kell, a skálagyakorló viszont ma egy hangot játszik ütésenként. A progresszióknál használt hangérték-választót érdemes ide is áthozni.

## Mit ne vegyünk át

A 9–33. példa kész lick és etűd, ezeket ne másoljuk. A két képletből és a célhangok sorrendjéből saját vonalak generálhatók.
