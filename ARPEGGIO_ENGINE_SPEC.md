# Arpeggio Engine Specification

Status: **implemented** (`src/lib/theory/arpeggio/`). This document describes the deterministic, tuning-independent engine that generates playable arpeggio fingerings for FretNoesis. It replaced the earlier `arpeggioPositions()` heuristic; section 2 describes the code as it was before the engine.

## 1. Goals and non-goals

### Goals

1. Cover **every three-note and four-note chord type in Tonal** (`ChordType.all()` filtered by interval count: 9 triad types and 34 four-note types in tonal 6.19). Tonal is the source of truth for chord definitions, intervals and note spelling.
2. Generate **coherent, ordered, playable sequences**, never just "every chord tone in a fret range".
3. Support these pattern families:
   - **CAGED positions** (where the tuning allows it),
   - **tuning-generic positions** (one window per chord tone),
   - **two-string patterns** (two notes per string, three octaves up the neck, with shifts),
   - **one-string tapping runs** (no fingering),
   - **root position and every inversion** (the pattern starts on any chord tone),
   - **ascending and descending** note sequences.
4. Work for **any tuning, string count (4–10) and fret count (12–36)**.
5. Produce **left-hand finger assignments** with explicit shifts, stretches, rolls and slides.
6. ~~Classify difficulty~~ (removed 2026-12-17, §8).
7. **Validate** every generated pattern against chord intervals, actual pitches, the tuning and physical constraints. A pattern that fails validation is a bug, not something to display.
8. Stay **deterministic**: the same request always returns the same patterns in the same order (no randomness, no `Map`/`Set` iteration order dependence for ranking, explicit tie-breaks).

### Non-goals

- Right-hand picking indications beyond the sweep/alternate distinction (no full pick-stroke engine; see §11 for the minimal stroke hints).
- Five-note and larger chords (the architecture allows them, but scoring and tests target 3- and 4-note types).
- Chord voicings (block chords). They stay in `voicings.ts`.
- Copying fingering data from any book or website. Reference material is used only to derive general principles and to check generated results by hand (§10).

## 2. Inputs reviewed

### Existing codebase

| Module                               | What it does today                                                                                                                                                           | Relevance                                                                                                                             |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `theory/tuning.ts`                   | `Tuning { name, strings[] }`, open strings low→high as scientific pitch names.                                                                                               | Kept. The engine adds an `Instrument` (tuning + fret count + scale length).                                                           |
| `theory/notes.ts`                    | Pitch classes, `boardPositions()`, `midiAt()`.                                                                                                                               | Reused by the note map.                                                                                                               |
| `theory/chords.ts`                   | 15 hand-written `QUALITIES` and `buildChord()` (Tonal spelling, roles, added tones).                                                                                         | The engine reads Tonal directly; a small adapter maps the 15 existing quality ids to Tonal type names so URLs and the UI stay stable. |
| `theory/arpeggios.ts`                | One 5-fret window per chord tone on the lowest string, all chord tones in it, deduplicated by pitch, sorted by pitch. No fingers, no continuity check, standard-tuning bias. | Replaced by the `position` family (§6.2), which keeps the same windows but adds path validation and fingering.                        |
| `theory/caged.ts`                    | CAGED windows for scale modes, offsets relative to the E-shape root on the lowest string.                                                                                    | The chord-shape anchors in §6.1 use the same idea (shape = where the root sits under which finger).                                   |
| `theory/arpeggio-variants.ts` + JSON | Hand-recorded routes, relative to the position's starting fret. The JSON is currently empty.                                                                                 | Kept as an override layer: a recorded variant is validated by the same validator (§9) before it is shown.                             |
| `theory/positions.ts`                | `Position { id, name, minFret, maxFret, notes }`, consumed by the fretboard and the position picker.                                                                         | Every engine pattern converts to a `Position` (`toPosition()`), so the UI can migrate incrementally.                                  |
| `routes/arpeggios/+page.svelte`      | Picks quality, root, position; plays `upAndDown(position.notes)`.                                                                                                            | Later phase: family / inversion / octave / direction pickers and finger labels.                                                       |
| `fretboard/geometry.ts`              | Proportional fret positions for drawing.                                                                                                                                     | The theory layer must not import it; the engine has its own two-line fret-distance formula (§7.4).                                    |

Constraints from `CLAUDE.md` that shape the design:

- `src/lib/theory` is pure TypeScript with no Svelte/UI imports. The engine lives in `src/lib/theory/arpeggio/`.
- Internal math is pitch classes and MIDI numbers; displayed names come from Tonal.
- `theory` stays language-free: patterns carry structured names (like `PositionName`), never labels.

### Reference material (principles only)

- _Arpeggio and Scale Resources_ (Rich Cochrane, CC BY-NC-ND 2.0; the PDF stays out of the repository):
  - A **position** is the set of notes reachable without moving the index finger more than one fret from its place. Position-based fingerings are the primary learning unit because a position forms a visual shape.
  - The five **CAGED** shapes (C, A, G, E, D) each give one position; together they cover the neck and repeat every 12 frets. Each shape is placed by its root. The D shape overlaps the E and C shapes almost completely.
  - Symmetrical structures (diminished seventh, augmented triad) repeat within the octave, so they have fewer distinct shapes.
- gtr.institute (A maj7 page): organises fingerings into **five CAGED positions** (5-fret windows), **compact one-octave shapes by starting string**, **shapes with a shift**, **two-octave shapes**, **3-string sweeps in root position and both inversions**, 5- and 6-string sweeps, and **across-the-neck** 3-octave shapes. Each has a difficulty level (Elementary to Expert), roughly growing with span, shifts and range. Sweeps of a seventh chord use only the triad tones there; this engine sweeps every chord tone (a triad-only option is possible later).
- jazz-guitar-licks.com: arpeggio families (triads; maj7, m7, 7, m7b5, dim7, aug7, maj7#5, mMaj7, 6, m6, 7sus4) and their formulas. This confirms the chord coverage.
- guitarscale.org: whole-neck note maps per chord type. This is exactly the "note map" layer of §3, which this engine must **not** treat as a fingering.

## 3. Three distinct layers

The engine keeps three concepts apart. Each layer is computed from the previous one and validated on its own.

```
Chord (Tonal) ──► NoteMap ──► ArpeggioPath ──► Fingering ──► ArpeggioPattern
                  "where"      "what order"     "which finger"   + metadata, difficulty
```

### 3.1 Fretboard note map

Every fret position in a range that sounds a chord tone. It has no order and no choices. It is only used as input to path search and for the "show all chord tones" overlay.

```ts
interface MapNote {
	string: number; // 0 = lowest-pitched open string as given in the tuning (index order)
	fret: number; // 0 = open
	midi: number; // open midi + fret
	pc: PitchClass;
	tone: number; // index into ChordSpec.tones (0 = root)
}
type NoteMap = MapNote[]; // sorted by (string, fret)
```

### 3.2 Arpeggio path

An ordered list of map notes: **one physical location per sounded note**, in playing order. Invariants (checked by the validator):

- P1: pitches are strictly monotonic (ascending or descending according to `direction`);
- P2: every consecutive pair of notes are **adjacent chord tones**: in an ascending path, note _k+1_ is the next chord tone above note _k_ (cyclic tone order, octave-aware). No chord tone is skipped and none is repeated;
- P3: the first note is the chord tone requested by the inversion (§4.3);
- P4: the path spans exactly the requested range (number of octaves, or for window families the full contiguous chord-tone run inside the window);
- P5: each note's `midi` equals `openMidi[string] + fret`, and `fret` is within `[0, fretCount]`.

```ts
interface PathNote extends MapNote {
	label: string; // interval label from Tonal ('1', 'b3', '5', 'bb7')
	name: string; // spelled note from Tonal ('Bbb' in Cdim7), with octave: 'Bbb3'
}
interface ArpeggioPath {
	direction: 'up' | 'down';
	notes: PathNote[];
}
```

A path still says nothing about the hand: the same path can be fingered in several ways.

### 3.3 Left-hand fingering

A path plus, for every note, the finger and the hand position, plus the derived technique events.

```ts
type Finger = 0 | 1 | 2 | 3 | 4; // 0 = open string, 1 = index … 4 = pinky

interface FingeredNote extends PathNote {
	finger: Finger;
	/** Fret under the index finger at this moment ("position"); null for an open string. */
	hand: number | null;
	/** Set on the note where something happens before it is played. */
	event?: 'shift' | 'slide' | 'roll' | 'stretch-low' | 'stretch-high' | 'hammer' | 'pull';
}

interface Fingering {
	notes: FingeredNote[];
	shifts: { at: number; from: number; to: number; guide: Finger | null }[];
	cost: number; // total cost from §7, lower is better
}
```

### 3.4 Pattern (the public unit)

```ts
interface ArpeggioPattern {
	/** Stable id, usable in the URL: 'caged-E', 'two-string-1', 'tap-s3-i0' … */
	id: string;
	family: 'position' | 'caged' | 'two-string' | 'tapping';
	name: PatternName; // language-free, worded by the UI (like PositionName)
	chord: ChordSpec;
	inversion: number; // 0 = root position, 1 = first inversion …
	octaves: number; // 1, 2, 3; window families report the octaves they cover
	up: Fingering; // ascending fingering
	down: Fingering; // descending fingering (§6.6)
	minFret: number;
	maxFret: number;
	warnings: string[]; // machine codes, e.g. 'stretch', 'roll', 'open-string'
}
```

`toPosition(pattern, direction)` converts to the existing `Position` type for the fretboard.

## 4. Chord source (Tonal adapter)

### 4.1 Chord catalogue

```ts
interface ChordSpec {
	tonalType: string; // Tonal type name: 'major seventh'
	symbol: string; // 'Cmaj7' (Tonal symbol with the selected root)
	root: string; // spelled root, 'C', 'F#', 'Bb'
	tones: ChordToneSpec[]; // in ascending order inside one octave (see 4.2)
	symmetric: number | null; // transposition period in semitones (dim7 → 3, aug → 4), else null
}
interface ChordToneSpec {
	interval: string; // Tonal interval as defined: '3M', '9M', '10m'
	folded: string; // reduced to the first octave: '9M' → '2M', '10m' → '3m'
	semitones: number; // 0–11 after folding
	label: string; // guitarist label: '9', 'b3'
	pc: PitchClass;
	name: string; // spelled with Tonal: Note.transpose(root, interval)
}
```

- `arpeggioChordTypes()` returns `ChordType.all()` filtered to 3- or 4-interval types, sorted by (interval count, Tonal `setNum`, name) so the order never depends on Tonal's internal list order.
- An adapter `QUALITY_TO_TONAL` maps the existing 15 ids (`maj → 'major'`, `m7b5 → 'half-diminished'` …). The existing pickers and URLs keep working; new types are added under a "more" group later.
- Spelling always comes from Tonal (`Note.transpose(root, interval)`), never from the pitch class. The root itself is spelled by the existing `rootName()` logic (key-friendly spelling per quality).

### 4.2 Folding compound intervals

Several four-note Tonal types use compound intervals (`Madd9: 1P 3M 5P 9M`, `quartal: 1P 4P 7m 10m`, `7b13: 1P 3M 7m 13m`). An arpeggio cycles through the pitch classes in register order, so the engine folds each interval into the first octave (`9M → 2M`, `10m → 3m`, `13m → 6m`) and sorts the tones by folded semitones. `Madd9` therefore arpeggiates as 1-2-3-5, the standard close-position reading. The original interval is kept for the label (`9`, not `2`). If folding produces a duplicate pitch class, the type is rejected (none in tonal 6.19; a test guards against this).

### 4.3 Inversions

With _k_ tones (3 or 4) there are _k_ inversions. Inversion _j_ starts on tone _j_ of the folded order and climbs cyclically: root position of C7 = C E G Bb C …, first inversion = E G Bb C E …, third inversion = Bb C E G Bb …

For a **symmetric** chord (`symmetric !== null`), inversions that give the same shape transposed are merged: dim7 has one distinct interval sequence (3-3-3-3), so its four inversions are the same pattern at four places on the neck. The engine generates it once per window and reports `inversion` as the tone the pattern starts on.

The families still generate one pattern per window; `distinctShapes()` then keeps one pattern per shape (every family but tapping, whose start tone is picked separately), and `placements()` lists every place the shape fits on the neck in steps of the period (dim7: 3 frets, a minor third; aug: 4, a major third; other chords and tapping runs: 12), each fingered again by `shiftPattern()`, which renames the pattern after its new start tone. The Arpeggios page shows the shapes and offers the placements under "Where on the neck" (URL: `shift=<frets>`). An aug position window from a chord tone has two tones a major third apart on the low string and no one-position run; if a symmetric chord's window cannot be fingered, the position family lets the hand reach one fret further on each side and tries the window up to two frets lower, as long as the run still starts on the same tone (C aug from the root: `E8 E12 A11 D10 G9 G13 e8 e12`). The dim triad is not symmetric (a minor third up it is another dim triad), but it lives on the dim7 grid: its position family adds a window on the minor-third step it does not sound (C dim: from the bb7, frets 5–9, `PatternName` `{ kind: 'grid', label: 'bb7' }`), so it has a window every 3 frets like dim7.

## 5. Instrument model

```ts
interface Instrument {
	tuning: Tuning; // existing type; any number of strings
	frets: number; // highest fret, 12–36
	scaleLengthMm: number; // default 648 (25.5"); used only for physical span (§7.4)
}
```

Derived once: `openMidi[]` (via `Note.midi`), `pitchOrder[]` (string indices sorted by open pitch, ties by index) and `standardLike` (see §6.1).

**Tuning independence.** No algorithm assumes standard tuning, six strings, ascending string order or the G–B major third. Everything follows from `openMidi` and `frets`:

- "Next string up" means the next string in `pitchOrder`. In ordinary tunings that is index + 1. In re-entrant tunings (ukulele GCEA, where the G is high) the order differs, and families that need adjacent pitch-ordered strings only use runs of strings where pitch order and physical order agree.
- Interval between adjacent strings is `openMidi[s+1] − openMidi[s]` and can be anything from 0 (unison courses, rejected as unsupported) to 12. Large intervals (open tunings, drop tunings) only change which frets are reachable.

The instrument is validated: at least 3 strings, every open string a valid Tonal note, `frets ≥ 12`, `scaleLengthMm > 0`. Invalid instruments throw before any search.

## 6. Generation

All families share one core: **target sequence → candidate locations → constrained dynamic programming over (location, finger, hand) → best distinct results → validation**. Code: `search.ts` (core) and `families.ts`.

### 6.0 Core: joint path and fingering search

**Target sequence.** Given a start pitch (a MIDI number holding the inversion's tone) and a length, the target sequence is the list of MIDI pitches of consecutive chord tones (ascending). Its length is `octaves × k + 1` (ending on the starting tone a whole number of octaves higher), or for window families the run of chord-tone pitches available in the window.

**Candidates.** For each target pitch, the candidate locations are every string `s` with `0 ≤ pitch − openMidi[s] ≤ frets`, filtered by the family's window or string constraints. This is where the note map is used.

**Search state.** `(string, fret, finger, hand, low, high, shifts, notesOnString)`. Note _k_ is played on `string` with `finger` while the index finger sits on fret `hand`. A fretted note at fret _f_ with finger _i_ is **in position** if `f = hand + i − 1`, a **low stretch** if `i = 1` and `hand − stretch ≤ f < hand`, a **high stretch** if `i = 4` and `hand + 3 < f ≤ hand + 3 + stretch` (`stretch` comes from the hand profile, §7.4). Any other combination is not a legal state. `low`/`high` record the largest stretch used in the current hand position, so the frets the hand covers are `hand − low … hand + 3 + high`; they reset on a shift. An open string (fret 0) has finger 0 and leaves the hand where it is.

**Transitions** go from note _k_ to note _k+1_. Hard rules make a transition illegal:

- H1: ascending pitch must not move to a lower string in `pitchOrder` (descending paths mirror this). Equal string is allowed.
- H2: on the same string within one hand position, fingers follow the frets (higher fret → higher finger).
- H3: the same finger on two different frets in one hand position is illegal; across a shift it is a **guide-finger slide** (same string) or a **jump shift** (other string, two-string family only).
- H4: the same finger on the same fret on another string is a **roll** when the strings are adjacent in pitch order. Across a skipped string it is only legal for the index finger (a partial barre, expensive).
- H5: the hand covers at most `maxHandFrets` frets and `maxSpanMm` millimetres (§7.4).
- H6: a shift moves the hand in the direction of the run (up on ascending paths, down on descending ones), at most `maxShift` frets, and the family's shift budget is never exceeded.
- H7: the family's window and string set (below).

Soft rules carry the costs in §7. The DP keeps only reachable states (a `Map` keyed by a packed integer), so it is exact and small: about 30 ms for all families of one chord on a 24-fret guitar.

**Best results.** Each state keeps its `keep` best entries (3 for window families, 1 for the octave families, where only the single best route per slot is wanted). The cheapest final entries are unwound, ranked, and deduplicated by path (string + fret sequence): different fingerings of one path are not separate patterns.

**Determinism.** Costs are integers. The final ranking breaks equal costs by: fewer shifts → smaller fret span → lower total of frets → string sequence (lexicographic) → finger sequence (lexicographic). Candidates are enumerated in a fixed order. The same request always gives deep-equal output (tested, plus a snapshot).

### 6.1 CAGED family

**Applicability.** CAGED shapes are defined by open-chord shapes in standard tuning, so they only exist on six consecutive strings tuned 5-5-5-4-5 semitones apart (`standardBase`). This includes E standard, Eb standard, D standard and the top six strings of B-standard 7-string or 8-string guitars. For any other tuning the family reports `tuning-not-standard` and the UI hides it.

**Windows.** As in `caged.ts`, each shape is a 4-fret window placed relative to the fret of the chord root on the lowest standard string (the E shape's root):

| Shape | Window start (from the E-shape root fret) |
| ----- | ----------------------------------------- |
| C     | +4                                        |
| A     | +6                                        |
| G     | +9                                        |
| E     | −1                                        |
| D     | +1                                        |

The start is taken modulo 12, so every shape sits in the lowest place on the neck (an open-position shape uses open strings). For C major: C 0–3, A 2–5, G 5–8, E 7–10, D 9–12. The windows only fix the hand position, not the notes: for non-major chords the root stays the anchor and the other tones land wherever they fall, which is how minor, dominant and diminished CAGED arpeggios relate to the major ones.

**Notes.** The target is **every chord-tone pitch in the 4-fret core window, as one run without gaps** (P2). A missing chord tone inside the run may be filled from one fret outside the window (a stretch). If a gap remains, the longest gap-free part is kept (warning `truncated`). Each pitch gets exactly one location; the DP chooses between duplicates such as the G-string fret 4 and B-string fret 0 copies of one B. `inversion` is the tone the run starts on.

### 6.2 Position family (tuning-generic windows)

The generic counterpart of CAGED, and what `arpeggioPositions()` now returns: one window per chord tone, starting where that tone falls on the lowest-pitched string (frets 0–11), 5 frets wide, with the same gap-free run target. It works for any tuning and string count. The ids `'1'…'4'` and `PositionName { kind: 'from' }` are unchanged, so old URLs keep working.

### 6.3 Two-string family (three octaves up the neck)

Two notes per string over every string in pitch order, so each pair of strings climbs an octave (three octaves on six strings) and the hand moves diagonally up the neck.

- Groups (chord-tone indices in arpeggio order): the top tone and the root (`7–1`) on one string, the two middle tones (`3–5`) on the next, alternating. Triads drop the top tone: `1` alone, then `3–5`.
- Two versions: `two-string-1` puts the `7–1` group on the lowest string, `two-string-2` the `3–5` group. C maj7, version 1: `7(7) 1(8) | 3(7) 5(10) | 7(9) 1(10) | 3(9) 5(12) | 7(12) 1(13) | 3(12) 5(15)`.
- Every note is the next chord tone above the previous one; the first sits at the lowest fret of its tone on the lowest string, or an octave higher if a note would fall below the nut.
- Up to one shift per string, jump shifts allowed. The validator checks that every string is used once, in order, with at most two notes.

Replaced the compact, multi-octave and sweep families (2026-12-17): the page felt crowded with them.

### 6.4 Tapping family (one string)

The chord on one string, every chord tone once from the start tone (`1 3 5 7`, `3 5 7 1` …): every string, every chord tone (`tap-s{string}-i{tone}`), at the lowest fret it fits. On the page, switching strings picks the run (either octave) that starts nearest to the one shown, preferring runs at or above its fret, so the hand stays in the same area and moves up the neck rather than towards the nut. Which notes the fretting hand plays and which the picking hand taps is left to the player, so the pattern carries **no fingering**: every note has finger 0 and no hand position, and the validator skips the finger rules for this family but checks the string (one) and the range (`k` notes, within an octave).

### 6.6 Descending sequences

The descending fingering uses **the same notes reversed** (decided), so a pattern looks identical in both directions. Its fingering is **searched again** with descending rules: shifts go down the neck, slides go downwards (tapping patterns stay unfingered). The validator checks P1–P5 for both directions and that the descending notes are the ascending ones reversed. Playback is `[...up.notes, ...down.notes.slice(1)]` (`walkRoute()` in `arpeggios.ts`).

`shiftPattern(p, 12)` moves a pattern up an octave and fingers it again, because open strings become fretted notes (used by the page's "where on the neck" switch).

## 7. Scoring

All weights live in `ERGONOMICS` (`ergonomics.ts`). They are integers, which keeps sums exact and ties deterministic.

### 7.1 Note costs

| Feature                                                         | Cost                     |
| --------------------------------------------------------------- | ------------------------ |
| In-position fretted note, fingers 1–3                           | 0                        |
| Note played by the pinky                                        | 3                        |
| Stretch (index below or pinky above the position), per fret     | 15                       |
| Open string                                                     | 5                        |
| Fret above 15, per fret                                         | 1                        |
| Hand position wider than the profile's comfortable span, per mm | 1 (added when it widens) |

### 7.2 Transition costs

| Feature                                          | Cost                  |
| ------------------------------------------------ | --------------------- |
| Same string, next finger, no shift               | 0                     |
| Adjacent string (pitch order)                    | 2                     |
| Skipped string                                   | 30 per skipped string |
| Roll elsewhere                                   | 12                    |
| Index barre over a skipped string                | 40                    |
| Guide-finger slide shift                         | 20 + 5 × distance     |
| Shift with another finger (same or other string) | 35 + 8 × distance     |
| Jump shift (same finger, new string, new fret)   | 60 + 10 × distance    |
| Shift right after an open string                 | 10 + 3 × distance     |
| Each note beyond the second on one string        | 10                    |

### 7.3 Physical span

Fret distance from the nut: `d(f) = L × (1 − 2^(−f/12))`. A hand position covering frets `a … b` spans `d(b) − d(a − 1)` millimetres. On a 648 mm scale frets 1–4 measure about 134 mm and frets 12–15 about 71 mm, so the same shape costs more near the nut than at the 12th fret.

### 7.4 Hand profiles

The engine takes a hand profile (default `standard`); the page always uses `standard` (the hand-size switch was removed on 2026-12-17):

| Profile    | Stretch | Max frets covered | Max span | Comfortable span | Max shift |
| ---------- | ------- | ----------------- | -------- | ---------------- | --------- |
| `small`    | 1       | 5                 | 140 mm   | 110 mm           | 5         |
| `standard` | 1       | 6                 | 165 mm   | 125 mm           | 7         |
| `large`    | 2       | 7                 | 190 mm   | 140 mm           | 9         |

## 8. Difficulty classification

Removed (2026-12-17): the page no longer shows a difficulty, so the engine no longer rates patterns. The rating rules are in the tag `arpeggio-engine-v1`.

## 9. Validation

`validatePattern(pattern, instrument): Violation[]` is independent of the generator: it recomputes everything from the raw string/fret data, the tuning and Tonal, without trusting any field the generator filled in (the hand profile comes from `pattern.profile`). The generator calls it on every pattern and throws under Vitest (and drops the pattern in the app) if it is not empty.

| Code                 | Check                                                                                              |
| -------------------- | -------------------------------------------------------------------------------------------------- |
| `bad-string`         | `0 ≤ string < tuning.strings.length`                                                               |
| `bad-fret`           | `0 ≤ fret ≤ instrument.frets`                                                                      |
| `pitch-mismatch`     | `midi === Note.midi(tuning.strings[string]) + fret`                                                |
| `not-chord-tone`     | `midi % 12` is in the chord's pitch-class set (from `Chord.getChord(type, root).notes`)            |
| `label-mismatch`     | `label`/`name` equal what Tonal gives for that tone (spelling check)                               |
| `not-monotonic`      | pitches strictly ascending (`up`) / descending (`down`)                                            |
| `skipped-tone`       | each step goes to the adjacent chord tone in cyclic order (P2)                                     |
| `wrong-start`        | the first note is the inversion's tone                                                             |
| `wrong-range`        | tapping: `k` notes within an octave                                                                |
| `duplicate-pitch`    | no MIDI pitch twice in one direction                                                               |
| `finger-range`       | fretted notes use 1–4, open strings 0; tapping notes have no finger (0) and no hand                |
| `finger-position`    | each note's fret fits its finger and hand (in position or a legal stretch)                         |
| `finger-order`       | H2/H5: no crossed fingers within a hand position                                                   |
| `illegal-roll`       | rolls only on adjacent strings at the same fret                                                    |
| `span`               | fret span and physical span within the profile                                                     |
| `shift-budget`       | shifts ≤ family budget, each ≤ profile max shift                                                   |
| `family-shape`       | string order (H1); two-string: every string once, in order, at most two notes; tapping: one string |
| `direction-mismatch` | `up`/`down` labelled correctly, and the descending notes are the ascending ones reversed           |

## 10. Test strategy

Tests are Vitest unit tests in `src/lib/theory/arpeggio/engine.test.ts`, run by `pnpm test`. The Playwright smoke test covers the page (pattern types, the two-string version switch, the tapping string and start-tone switches, finger labels, the extra chord types).

### 10.1 Unit tests per module

- **Chord source**: exactly the 3- and 4-note Tonal types are listed; folding (`Madd9 → 1 2 3 5`, `quartal → 1 b3 4 b7`); spelling (`Cdim7` contains `Bbb`, `A harmonic`-style sharps stay sharps: `G#` in `E7`); symmetric period of dim7 = 3 and aug = 4; no duplicate pitch classes after folding.
- **Instrument**: rejects bad notes, fewer than 3 strings, unison courses; `pitchOrder` for re-entrant ukulele GCEA (strings G4 C4 E4 A4) is `[1, 2, 0, 3]`.
- **Note map**: count and content for C major on standard 24 frets; every entry's midi = open + fret.
- **DP core**: small hand-built targets with a known optimum (for example a three-note run that must roll versus shift), the hard rules H1–H7 each with a case that would otherwise be chosen.
- **Each family**: the number of patterns per chord type, ids, windows, and the "unavailable" reasons.
- **Validator**: every violation code has a negative test built by **mutating a valid pattern** (shift one fret, swap two fingers, drop a note, change a label, move a two-string note to a skipped string, cut a tapping run short). A validator that passes mutated patterns fails the test.

### 10.2 Exhaustive property sweep

Because `generateArpeggios` throws under Vitest when any pattern fails validation, generating is the assertion. The sweep covers:

- standard guitar: all 43 chord types × four roots (C, F#, Bb, Eb), every family and both directions; plus the 15 app types with the small and large hand;
- Eb standard (22 frets), drop D, DADGAD, open G (12 frets), B-standard 7-string, F#-standard 8-string, 4-string bass EADG (864 mm), ukulele GCEA (re-entrant, 330 mm): the 15 app types plus `Madd9`, `quartal`, `7sus4` and `Maddb9`, on E.

It also checks that ids are unique per request and that every chord yields patterns. The whole engine suite runs in about 9 seconds.

### 10.3 Musical golden tests

A small set of well-known standard-tuning shapes that every guitar teacher agrees on, written by hand from general guitar knowledge (not copied from any source), pinned with path and fingers. Examples:

- C major, A shape at the 3rd fret: root under finger 1 on the A string.
- G major, E shape at the 3rd fret, from the low G: the familiar 3-fret box.
- C maj7 two-string, both versions: `7–1 | 3–5` and `3–5 | 7–1` up the neck from the low E; the C triad drops the seventh.
- C maj7 tapped on the G string: frets 5 9 12 16, no fingers.

A golden test may only change with a commit message explaining why the new fingering is better.

### 10.4 Determinism tests

- The same request run twice gives deep-equal output.
- A summary of every pattern (id, path, fingers) for G maj, m7, 7 and dim7 is stored as a snapshot. Unintentional ranking changes break it.

### 10.5 Independent cross-check against reference principles

A short manual checklist (kept in this spec, executed once per family before release): for a handful of chords, compare the generated CAGED and two-string shapes with the reference material **by eye**: same window, same root placements. No reference data is stored in the repository. Discrepancies lead either to a scoring change (with a golden test) or a documented deliberate difference.

## 11. Edge cases

| Case                                                                                  | Behaviour                                                                                                                                            |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Symmetric chords (dim7, aug)                                                          | Repeating inversions merged (§4.3), `symmetric` set; one pattern per shape, moved along the neck by the period (`placements()`).                     |
| Semitone-adjacent chord tones (`maj7` 7→1, `Madd4` 3→4, `Maddb9` 1→b2, `M7b6`)        | Usually same string, consecutive fingers; the DP handles it; golden test for maj7.                                                                   |
| Compound Tonal intervals (`9M`, `10m`, `13m`)                                         | Folded for ordering, labels keep the original (§4.2).                                                                                                |
| Same pitch reachable on two strings (G–B overlap in standard tuning, any open tuning) | One location per pitch, chosen by the DP; never both.                                                                                                |
| Open strings                                                                          | Allowed (finger 0) when the window reaches fret 0 and `allowOpen` (default on); open-position CAGED shapes use them.                                 |
| Low frets / window at the nut                                                         | Windows start at frets 0–11; a window at fret 0 uses open strings. The two-string family tries an octave higher when the low placement does not fit. |
| Few frets (12-fret instrument) or few strings (4-string bass)                         | Families that do not fit return `unavailable` with a reason; never a truncated pattern.                                                              |
| Re-entrant tunings                                                                    | Pitch order used everywhere; strings taken in pitch order; CAGED unavailable.                                                                        |
| Large string intervals (open tunings, drop tunings)                                   | Handled by candidates; more notes per string expected; no special casing.                                                                            |
| Unison or octave courses (12-string)                                                  | Unsupported, instrument validation error.                                                                                                            |
| Tonal type with no inversion meaning (`7no5`, 3 tones)                                | Treated like any 3-tone chord.                                                                                                                       |
| Enharmonic roots (Gb vs F#, double flats in dim7)                                     | Spelling from Tonal for the selected root name; pitch math unaffected.                                                                               |
| Chord tones not reachable at all in a window (wide-interval chords like `quartal`)    | Run truncated at the gap with warning `truncated`; if fewer than `k + 1` notes remain, the window is dropped.                                        |
| Left-handed players                                                                   | Fingering is identical; mirroring is a display concern (fretboard), not an engine concern.                                                           |
| Recorded variants for chord types or tunings they no longer fit                       | Validator rejects them; hidden.                                                                                                                      |

## 12. Architecture and public API

```
src/lib/theory/arpeggio/
  index.ts            public API: generateArpeggios, shiftPattern, re-exports
  types.ts            MapNote, PathNote, FingeredNote, Fingering, ArpeggioPattern, PatternName
  chord-source.ts     Tonal adapter: catalogue, folding, inversions, symmetry, spelling
  instrument.ts       Instrument, validation, pitch order, standardBase, physical span
  board.ts            note map, located notes, tone runs, window runs
  search.ts           the K-best DP over (string, finger, hand, stretch, shifts)
  ergonomics.ts       ERGONOMICS weights and hand profiles
  families.ts         position, CAGED, two-string and tapping
  validate.ts         independent validator
  engine.test.ts      unit, golden, property and determinism tests
src/lib/theory/arpeggios.ts   patternPosition (→ Position), arpeggioPositions, walkRoute
```

```ts
interface ArpeggioRequest {
	root: string; // spelled: 'C', 'F#', 'Bb'
	type: string; // chord type id or Tonal alias: 'maj7', 'half-diminished'
	instrument?: Instrument; // default: 6-string standard, 24 frets, 648 mm
	families?: Family[]; // default: all
	profile?: 'small' | 'standard' | 'large'; // default 'standard'
	allowOpen?: boolean; // default true
}

interface ArpeggioResult {
	patterns: ArpeggioPattern[]; // family order, then slot order
	unavailable: { family: Family; slot: string; reason: string }[];
}

function generateArpeggios(req: ArpeggioRequest): ArpeggioResult;
function shiftPattern(
	p: ArpeggioPattern,
	semitones: number,
	instrument?: Instrument
): ArpeggioPattern | null;
function arpeggioChordTypes(): ArpeggioChordType[];
function validatePattern(p: ArpeggioPattern, instrument: Instrument): Violation[];
```

Generation runs on demand in the browser for the current selection; no precomputed database is shipped. Under Vitest an invalid pattern throws; in the app it is dropped and reported as `invalid`.

## 13. Implementation status

1. **Engine** (done): every module above, 54 tests including the property sweep over nine tunings.
2. **Position family behind `arpeggioPositions()`** (done): the Progressions page and the old position links use the engine.
3. **Arpeggios page** (done): pattern type (positions, CAGED, two-string, tapping), a picker per type (position cards; the two-string version; the tapping string and start tone), finger labels on the board and in the route (not for tapping), and the chord picker in three groups. The difficulty line, the hand-size switch and the compact, multi-octave and sweep types were removed on 2026-12-17. The hand-recorded variants (editor, JSON file, dev endpoint) are gone: the engine covers those patterns.
4. **Instrument settings** (later): the engine already takes any tuning, string count and fret count; the app has no tuning picker yet.

## 14. Decisions

1. The chord picker on the Arpeggios page has three groups: triads, four-note chords, and "More" (every other three- or four-note Tonal type, listed by symbol). The Chords page keeps its two groups.
2. The descending pattern is the ascending path reversed, with its own fingering.
3. Hand-recorded variants are retired, because the engine generates those patterns.
4. The page uses the standard hand profile; the engine still takes small and large (2026-12-17: hand-size switch and difficulty removed).
5. Pattern types on the page: positions, CAGED, two-string (7–1 / 3–5 per string pair, two versions) and one-string tapping (every string, every start tone). Compact, multi-octave and sweep were dropped (2026-12-17).
