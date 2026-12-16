# Arpeggio Engine Specification

Status: **proposal, not implemented yet.** This document describes a deterministic, tuning-independent engine that generates playable arpeggio fingerings for FretNoesis. It replaces the current `arpeggioPositions()` heuristic (`src/lib/theory/arpeggios.ts`) once it is implemented and accepted.

## 1. Goals and non-goals

### Goals

1. Cover **every three-note and four-note chord type in Tonal** (`ChordType.all()` filtered by interval count: 9 triad types and 34 four-note types in tonal 6.19). Tonal is the source of truth for chord definitions, intervals and note spelling.
2. Generate **coherent, ordered, playable sequences**, never just "every chord tone in a fret range".
3. Support these pattern families:
   - **CAGED positions** (where the tuning allows it),
   - **compact position patterns** (one hand position, no shift),
   - **single-octave and multi-octave patterns**, with or without position shifts,
   - **sweep patterns** (one note per adjacent string, rolls allowed),
   - **root position and every inversion** (the pattern starts on any chord tone),
   - **ascending and descending** note sequences.
4. Work for **any tuning, string count (4–10) and fret count (12–36)**.
5. Produce **left-hand finger assignments** with explicit shifts, stretches, rolls and slides.
6. Classify **difficulty** from measurable ergonomic features.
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
- gtr.institute (A maj7 page): organises fingerings into **five CAGED positions** (5-fret windows), **compact one-octave shapes by starting string**, **shapes with a shift**, **two-octave shapes**, **3-string sweeps in root position and both inversions**, 5- and 6-string sweeps, and **across-the-neck** 3-octave shapes. Each has a difficulty level (Elementary to Expert), roughly growing with span, shifts and range. Sweeps of a seventh chord use only the triad tones there; this engine keeps all chord tones by default and offers a triad-only sweep as an option (§6.5).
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
	/** Stable id, usable in the URL: 'caged-E', 'compact-s1-i0-o1', 'sweep-s0-6-i2' … */
	id: string;
	family: 'caged' | 'position' | 'compact' | 'multi-octave' | 'sweep';
	name: PatternName; // language-free, worded by the UI (like PositionName)
	chord: ChordSpec;
	inversion: number; // 0 = root position, 1 = first inversion …
	octaves: number; // 1, 2, 3; window families report the octaves they cover
	up: Fingering; // ascending fingering
	down: Fingering; // descending fingering (§6.6)
	minFret: number;
	maxFret: number;
	difficulty: Difficulty; // §8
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

- "Next string up" means the next string in `pitchOrder`. In ordinary tunings that is index + 1. In re-entrant tunings (ukulele GCEA, where the G is high) the order differs, and families that need adjacent pitch-ordered strings (sweeps) only use runs of strings where pitch order and physical order agree.
- Interval between adjacent strings is `openMidi[s+1] − openMidi[s]` and can be anything from 0 (unison courses, rejected as unsupported) to 12. Large intervals (open tunings, drop tunings) only change which frets are reachable.

The instrument is validated: at least 3 strings, every open string a valid Tonal note, `frets ≥ 12`, `scaleLengthMm > 0`. Invalid instruments throw before any search.

## 6. Generation

All families share one core: **target sequence → candidate locations → constrained dynamic programming over (location, finger, hand) → top-K distinct results → validation**.

### 6.0 Core: joint path and fingering search

**Target sequence.** Given a start pitch (a MIDI number holding the inversion's tone) and a length, the target sequence is the list of MIDI pitches of consecutive chord tones (ascending). Its length is `octaves × k + 1` (ending on the starting tone an octave or more higher), or for window families the run of chord-tone pitches available in the window.

**Candidates.** For each target pitch, the candidate locations are every string `s` with `0 ≤ pitch − openMidi[s] ≤ frets`, filtered by the family's window or string constraints. This is where the note map is used.

**Search state.** `(k, string, finger, hand)`: note _k_ of the target sequence is played on `string` with `finger`, and the index finger sits on fret `hand`. A fretted note at fret _f_ with finger _i_ is **in position** if `f = hand + i − 1`, a **low stretch** if `i = 1` and `f = hand − 1`, a **high stretch** if `i = 4` and `f = hand + 4` (or `i = 3`, `f = hand + 3` under the "three-finger" profile). Any other combination is not a legal state. An open string (fret 0) has finger 0 and leaves `hand` unchanged.

**Transitions** go from note _k_ to note _k+1_. Hard rules make a transition illegal:

- H1: ascending pitch must not move to a lower string in `pitchOrder` (descending paths mirror this). Equal string is allowed (two or more notes per string).
- H2: on the same string, ascending pitch needs a higher finger in the same hand position (or a shift).
- H3: the same finger on a different fret is only legal as a **slide/shift** on the same string, or as a **jump shift** across strings (expensive, multi-octave family only).
- H4: the same finger on the same fret on an adjacent string is a **roll**. It is legal only when the strings are adjacent in pitch order; never across a skipped string.
- H5: two notes on the same string with the same hand position cannot have fingers in reverse order to their frets.
- H6: the hand never leaves `[1, frets − 3]` (it may sit at fret 1 while open strings are used).
- H7: the family's window, shift budget and string set (below).

Soft rules carry the costs in §7. The DP minimises total cost. It is small (≤ ~25 notes × ≤ 10 strings × 5 fingers × ≤ 36 hand positions), so an exact DP over all states is used, not a heuristic beam.

**Top-K and diversity.** The DP keeps the _K_ best predecessors per state (K-best Viterbi). Results are then deduplicated by path (string sequence + frets): different fingerings of the same path are alternatives of one pattern, not separate patterns. Each family returns at most `limit` paths (default 3 per family slot).

**Determinism.** States are enumerated in a fixed order (k, then string index, then finger, then hand). Costs are integers (weights are scaled by 10, so no floating-point ties). Equal costs are broken lexicographically by: fewer shifts → smaller maximum fret span → lower mean fret → string sequence (lexicographic) → finger sequence (lexicographic).

### 6.1 CAGED family

**Applicability.** CAGED shapes are defined by open-chord shapes in standard tuning, so they only exist when the six strings (or the top six of a 7/8-string instrument) have the standard intervals 5-5-5-4-5 (`standardLike`). This includes E standard, Eb standard, D standard and the top six strings of B-standard 7-string. For any other tuning the CAGED family returns nothing and the UI hides it.

**Anchors.** Each shape is defined by where the root of the major chord sits and which finger plays it:

| Shape | Root string (0 = low E) | Root finger | Hand (index fret) |
| ----- | ----------------------- | ----------- | ----------------- |
| C     | 1 (A)                   | 4           | rootFret − 3      |
| A     | 1 (A)                   | 1           | rootFret          |
| G     | 0 (E)                   | 4           | rootFret − 3      |
| E     | 0 (E)                   | 2           | rootFret − 1      |
| D     | 2 (D)                   | 1           | rootFret          |

The anchors only fix the **hand position** (the window). They do not fix the notes. For non-major chords the root stays the anchor and the other tones land wherever they land in that window: this is how the minor, dominant and diminished CAGED arpeggios relate to the major ones. Windows are `hand − 1 … hand + 4` (one-fret stretch either side allowed, each use costs and is flagged). Like `caged.ts`, each shape is placed at the lowest location on the neck where the whole window fits (never cut off at the nut, `hand ≥ 1` unless the shape is open-position at hand 0 with open strings), and the octave-up copy is offered when `hand + 12 + 4 ≤ frets`.

**Notes.** The target sequence is **every chord-tone pitch reachable in the window, from the lowest to the highest, without gaps** (P2 holds across the whole run). If a chord-tone pitch between the lowest and highest is unreachable in the window, the run is cut at the gap and the longer contiguous part is kept (warning `truncated`). Each pitch gets exactly one location (the DP chooses, for example between the G-string fret 4 and B-string fret 0 copies of the same B).

CAGED patterns run from the lowest available chord tone, not from the root, so `inversion` is the tone the run starts on.

### 6.2 Position family (tuning-generic windows)

The generic counterpart of CAGED, which also replaces today's `arpeggioPositions()`: one window per chord tone, starting where that tone falls on the lowest string (first octave), 5 frets wide (4 + one stretch). It uses the same "full contiguous run inside the window" target as CAGED, so it works for any tuning and string count. The ids `'1'…'4'` and `PositionName { kind: 'from' }` stay unchanged, so existing URLs remain valid.

### 6.3 Compact family (one position, by start string)

For each **start string** `s` (in pitch order, as long as enough strings remain above it), each **inversion** `j` and `octaves ∈ {1, 2}`:

- start pitch = the lowest occurrence of tone `j` on string `s` with fret ≥ 1 (and the octave-up copy if it fits),
- target = `octaves × k + 1` consecutive chord tones,
- constraint: **no shift**, so all fretted notes lie inside `hand − 1 … hand + 4`.

A two-octave compact pattern is only possible where the instrument has enough strings and frets inside a single hand position. When the DP finds nothing, the combination is reported as unavailable (`reason: 'no-compact-fit'`) rather than produced with a forced stretch.

### 6.4 Multi-octave family (with shifts)

For each start string, inversion and `octaves ∈ {2, 3}` (3 only when the range allows it):

- target = `octaves × k + 1` consecutive chord tones from the start pitch,
- shift budget: at most `octaves` shifts (default), each at most 7 frets,
- preferred shift mechanics: a **guide-finger slide** on the same string (finger 1 sliding up on an ascending run, finger 4 or 3 sliding down on a descending one), or a position change while crossing to a new string with the arriving finger being 1 (ascending).

These are the "shapes with a shift" and "across the neck" patterns. The engine also returns the **diagonal** variant (one shift per octave, the hand climbing the neck) and the **box** variant (as few shifts as possible) when both exist, because they are both standard approaches. They differ in path, so they are distinct patterns.

### 6.5 Sweep family

A sweep plays **one note per string over consecutive strings** (in pitch order), so that one pick motion crosses them in one direction.

- Strings: a run `s … s + n − 1` with `n ∈ {3, 4, 5, 6}` (bounded by the string count), where pitch order equals physical order.
- Exceptions: the **top string** may carry 2 notes (or 3 for a 4-note chord across 6 strings) to reach the next octave tone with a hammer-on / pull-off, and the **bottom string** may carry 2 notes. These are the only multi-note strings.
- The next tone on string _s+1_ is forced: the next chord-tone pitch above the previous note, at fret `pitch − openMidi[s+1]`. So the shape follows from (start string, start tone) and the DP only assigns fingers and rolls.
- Span limit: 5 frets (4 + stretch); rolls (same fret on adjacent strings with one finger) are cheap here, unlike in other families.
- Default: every chord tone. Option `sweepTriadOnly` (default off) sweeps a four-note chord's triad only, as some teaching material does.
- Inversions: 3-string sweeps in every inversion (root, 1st, 2nd for triads; plus 3rd for four-note chords), 5- and 6-string sweeps from every start tone that fits.
- Stroke hint: `up` paths carry `stroke: 'down'` per note, `down` paths carry `stroke: 'up'`, with hammer/pull marked on the extra top/bottom string notes.

### 6.6 Descending sequences

The descending pattern uses **the same path reversed** (same notes and locations), so a pattern looks identical in both directions, as students expect. Its fingering is **recomputed** by the DP with descending rules (shift guides become fingers 4/3 sliding down, pull-offs instead of hammer-ons), because the best descending fingering of a multi-octave path is often different. If a family has a natural descending path that differs from the reversed one (multi-octave diagonal shapes shift at different places going down), it is generated as an explicit `down` path, and `ArpeggioPattern.down.notes` may then differ from the reversed `up.notes`. The validator checks P1–P5 for both directions separately.

`upAndDown()` (playback, `arpeggios.ts`) becomes `[...up.notes, ...down.notes.slice(1)]`.

## 7. Scoring

All weights live in one exported object `ERGONOMICS` so tests and tuning profiles can change them. Weights are integers (tenths), which keeps sums exact and ties deterministic.

### 7.1 Note costs

| Feature                                                          | Cost |
| ---------------------------------------------------------------- | ---- |
| In-position fretted note, fingers 1–3                            | 0    |
| In-position note with finger 4                                   | 3    |
| Low stretch (finger 1 one fret below the position)               | 15   |
| High stretch (finger 4 one fret above)                           | 15   |
| Open string inside a fretted pattern (allowed if `allowOpen`)    | 5    |
| Fret above 15 (small frets, crowded hand), per fret              | 1    |
| Hand position below 3 with span > 3 (wide frets), per extra fret | 5    |

### 7.2 Transition costs

| Feature                                                            | Cost                        |
| ------------------------------------------------------------------ | --------------------------- |
| Same string, next finger, no shift                                 | 0                           |
| Adjacent string (pitch order)                                      | 2                           |
| Skipped string (forbidden in sweeps and compact patterns)          | 30 per skipped string       |
| Roll (same finger, same fret, adjacent string), sweep family       | 5                           |
| Roll, other families                                               | 25                          |
| Same finger on consecutive notes, different string, different fret | illegal (except jump shift) |
| Guide-finger slide shift                                           | 20 + 5 × distance           |
| Shift on a string crossing                                         | 35 + 8 × distance           |
| Jump shift (same finger, new string, new fret), multi-octave only  | 60 + 10 × distance          |
| Three or more notes on one string (outside sweeps)                 | 10 per extra note           |

### 7.3 Pattern-level costs

| Feature                                      | Cost             |
| -------------------------------------------- | ---------------- |
| Fret span (max − min fretted) above 3        | 10 per fret      |
| Physical span above the profile limit (§7.4) | 2 per millimetre |

### 7.4 Physical span

Fret distance from the nut: `d(f) = L × (1 − 2^(−f/12))`. The physical span of a hand position is `d(maxFret) − d(minFret − 1)` (from the fret wire behind the lowest note to the one under the highest note). The default profile allows 115 mm (on a 648 mm scale, frets 1–4 are about 126 mm wide and frets 12–16 about 68 mm), so the same 5-fret shape is penalised at the nut but not at the 12th fret. Profiles:

| Profile    | Max fret span | Max physical span | Max shift | Rolls |
| ---------- | ------------- | ----------------- | --------- | ----- |
| `small`    | 4             | 95 mm             | 5         | yes   |
| `standard` | 5             | 115 mm            | 7         | yes   |
| `large`    | 6             | 135 mm            | 9         | yes   |

## 8. Difficulty classification

Difficulty is derived from **features** (stored on the pattern, so the UI can explain the rating), not from the raw cost:

```ts
interface Difficulty {
	level: 1 | 2 | 3 | 4 | 5; // beginner, elementary, intermediate, advanced, expert
	features: {
		notes: number;
		fretSpan: number;
		physicalSpanMm: number;
		stretches: number;
		shifts: number;
		maxShift: number;
		rolls: number;
		stringSkips: number;
		pinkyNotes: number;
		openStrings: number;
		octaves: number;
	};
}
```

Rule (the first matching row, from the top):

| Level          | Condition                                                                                               |
| -------------- | ------------------------------------------------------------------------------------------------------- |
| 5 expert       | octaves ≥ 3, or shifts ≥ 3, or maxShift ≥ 7, or physical span over the profile limit                    |
| 4 advanced     | shifts ≥ 1 with octaves ≥ 2, or a sweep over ≥ 5 strings, or stretches ≥ 2, or rolls ≥ 2 outside sweeps |
| 3 intermediate | octaves = 2 with no shift, or stretches = 1, or a sweep over 3–4 strings, or rolls = 1, or fretSpan = 5 |
| 2 elementary   | one octave, fretSpan ≤ 4, no stretch, pinky used                                                        |
| 1 beginner     | one octave, fretSpan ≤ 3, no stretch, no roll, no shift                                                 |

The thresholds are a starting point. The test suite pins the level of a set of well-known shapes (§10.3), so a threshold change that reclassifies them shows up as a test failure.

## 9. Validation

`validatePattern(pattern, chord, instrument, profile): Violation[]` is independent of the generator: it recomputes everything from the raw string/fret data and Tonal, without trusting any field the generator filled in. The generator calls it on every pattern and throws in development or tests (and silently drops the pattern in production) if it is not empty.

| Code              | Check                                                                                                    |
| ----------------- | -------------------------------------------------------------------------------------------------------- |
| `bad-string`      | `0 ≤ string < tuning.strings.length`                                                                     |
| `bad-fret`        | `0 ≤ fret ≤ instrument.frets`                                                                            |
| `pitch-mismatch`  | `midi === Note.midi(tuning.strings[string]) + fret`                                                      |
| `not-chord-tone`  | `midi % 12` is in the chord's pitch-class set (from `Chord.getChord(type, root).notes`)                  |
| `label-mismatch`  | `label`/`name` equal what Tonal gives for that tone (spelling check)                                     |
| `not-monotonic`   | pitches strictly ascending (`up`) / descending (`down`)                                                  |
| `skipped-tone`    | each step goes to the adjacent chord tone in cyclic order (P2)                                           |
| `wrong-start`     | the first note is the inversion's tone                                                                   |
| `wrong-range`     | the note count and end tone match `octaves` (non-window families)                                        |
| `duplicate-pitch` | no MIDI pitch twice in one direction                                                                     |
| `finger-range`    | fretted notes use 1–4, open strings 0                                                                    |
| `finger-position` | each note's fret fits its finger and hand (in position or a legal stretch)                               |
| `finger-order`    | H2/H5: no crossed fingers within a hand position                                                         |
| `illegal-roll`    | rolls only on adjacent strings at the same fret                                                          |
| `span`            | fret span and physical span within the profile                                                           |
| `shift-budget`    | shifts ≤ family budget, each ≤ profile max shift                                                         |
| `family-shape`    | family rules: CAGED/position notes inside the window; sweep: one note per string except the allowed ends |

Recorded variants from `arpeggio-variants.json` go through the same checks except the fingering ones (they have no fingers). Failing variants are hidden with a dev-console warning.

## 10. Test strategy

Tests are Vitest unit tests in `src/lib/theory/arpeggio/*.test.ts`, run by `pnpm test`.

### 10.1 Unit tests per module

- **Chord source**: exactly the 3- and 4-note Tonal types are listed; folding (`Madd9 → 1 2 3 5`, `quartal → 1 b3 4 b7`); spelling (`Cdim7` contains `Bbb`, `A harmonic`-style sharps stay sharps: `G#` in `E7`); symmetric period of dim7 = 3 and aug = 4; no duplicate pitch classes after folding.
- **Instrument**: rejects bad notes, fewer than 3 strings, unison courses; `pitchOrder` for re-entrant ukulele GCEA (strings G4 C4 E4 A4) is `[1, 2, 0, 3]`.
- **Note map**: count and content for C major on standard 24 frets; every entry's midi = open + fret.
- **DP core**: small hand-built targets with a known optimum (for example a three-note run that must roll versus shift), the hard rules H1–H7 each with a case that would otherwise be chosen.
- **Each family**: the number of patterns per chord type, ids, windows, and the "unavailable" reasons.
- **Difficulty**: features computed on hand-built fingerings; each level row hit by a dedicated case.
- **Validator**: every violation code has a negative test built by **mutating a valid pattern** (shift one fret, swap two fingers, drop a note, change a label, move a sweep note to a skipped string). A validator that passes mutated patterns fails the test.

### 10.2 Exhaustive property sweep

For every combination of:

- 12 roots (spelled with `rootName`),
- all 43 chord types,
- tunings: E standard, Eb standard, drop D, DADGAD, open G, B-standard 7-string, F#-standard 8-string, 4-string bass EADG, ukulele GCEA (re-entrant),
- fret counts 12, 22, 24,
- all families, inversions, start strings, octave counts and both directions,

assert: `validatePattern(...)` returns `[]`; ids are unique per request; the generator never throws for a valid instrument; and generation for one chord on one instrument stays within a time budget (target under 20 ms per chord type on CI hardware, measured as a total for the sweep so it is not flaky). The sweep is about 12 × 43 × 9 × 3 ≈ 14 000 requests, so it runs as one test file and only checks invariants.

### 10.3 Musical golden tests

A small set of well-known standard-tuning shapes that every guitar teacher agrees on, written by hand from general guitar knowledge (not copied from any source), pinned with path, fingers and difficulty level. Examples:

- C major, A shape at the 3rd fret: root under finger 1 on the A string, compact, level 1–2.
- G major, E shape at the 3rd fret, from the low G: the familiar 3-fret box.
- A minor 3-string sweep on strings G–B–E in root position, second inversion and first inversion, rolls marked where two tones share a fret.
- A dominant seventh one-octave shapes from the 6th and 5th strings.
- B diminished seventh: one shape, repeating every 3 frets (symmetry merge).

A golden test may only change with a commit message explaining why the new fingering is better.

### 10.4 Determinism tests

- The same request run twice (and with the Tonal chord list shuffled through a test seam) gives deep-equal output.
- A hash of the full output for a fixed set of requests is stored as a snapshot. Unintentional ranking changes break it.

### 10.5 Independent cross-check against reference principles

A short manual checklist (kept in this spec, executed once per family before release): for a handful of chords, compare the generated CAGED and sweep shapes with the reference material **by eye**: same window, same root placements, comparable difficulty order. No reference data is stored in the repository. Discrepancies lead either to a scoring change (with a golden test) or a documented deliberate difference.

## 11. Edge cases

| Case                                                                                  | Behaviour                                                                                                               |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Symmetric chords (dim7, aug)                                                          | Inversions merged (§4.3); positions that are exact transpositions within the shown range deduplicated, `symmetric` set. |
| Semitone-adjacent chord tones (`maj7` 7→1, `Madd4` 3→4, `Maddb9` 1→b2, `M7b6`)        | Usually same string, consecutive fingers; the DP handles it; golden test for maj7.                                      |
| Compound Tonal intervals (`9M`, `10m`, `13m`)                                         | Folded for ordering, labels keep the original (§4.2).                                                                   |
| Same pitch reachable on two strings (G–B overlap in standard tuning, any open tuning) | One location per pitch, chosen by the DP; never both.                                                                   |
| Open strings                                                                          | Allowed (finger 0) when the window reaches fret 0 and `allowOpen` (default on); open-position CAGED shapes use them.    |
| Low frets / window would cross the nut                                                | Window moves up an octave (as in `caged.ts` and `scalePositions`).                                                      |
| Few frets (12-fret instrument) or few strings (4-string bass)                         | Families that do not fit return `unavailable` with a reason; never a truncated multi-octave pattern.                    |
| Re-entrant tunings                                                                    | Pitch order used everywhere; sweeps only on runs where pitch and string order agree; CAGED unavailable.                 |
| Large string intervals (open tunings, drop tunings)                                   | Handled by candidates; more notes per string expected; no special casing.                                               |
| Unison or octave courses (12-string)                                                  | Unsupported, instrument validation error.                                                                               |
| Tonal type with no inversion meaning (`7no5`, 3 tones)                                | Treated like any 3-tone chord.                                                                                          |
| Enharmonic roots (Gb vs F#, double flats in dim7)                                     | Spelling from Tonal for the selected root name; pitch math unaffected.                                                  |
| Chord tones not reachable at all in a window (wide-interval chords like `quartal`)    | Run truncated at the gap with warning `truncated`; if fewer than `k + 1` notes remain, the window is dropped.           |
| Left-handed players                                                                   | Fingering is identical; mirroring is a display concern (fretboard), not an engine concern.                              |
| Recorded variants for chord types or tunings they no longer fit                       | Validator rejects them; hidden.                                                                                         |

## 12. Architecture and public API

```
src/lib/theory/arpeggio/
  index.ts            public API (below)
  chord-source.ts     Tonal adapter, folding, inversions, symmetry, QUALITY_TO_TONAL
  instrument.ts       Instrument, validation, pitch order, standardLike
  note-map.ts         NoteMap
  targets.ts          target pitch sequences (octave runs, window runs)
  search.ts           joint K-best DP over (note, string, finger, hand)
  ergonomics.ts       ERGONOMICS weights, profiles, physical span
  families/
    caged.ts
    position.ts
    compact.ts
    multi-octave.ts
    sweep.ts
  difficulty.ts
  validate.ts
  to-position.ts      ArpeggioPattern → Position (fretboard adapter)
```

```ts
interface ArpeggioRequest {
	root: string; // spelled: 'C', 'F#', 'Bb'
	type: string; // Tonal type name or alias: 'maj7', 'half-diminished'
	instrument: Instrument;
	families?: ArpeggioPattern['family'][]; // default: all applicable
	inversions?: number[]; // default: all
	octaves?: number[]; // default: family defaults
	profile?: 'small' | 'standard' | 'large'; // default 'standard'
	allowOpen?: boolean; // default true
	sweepTriadOnly?: boolean; // default false
	limit?: number; // per family slot, default 3
}

interface ArpeggioResult {
	patterns: ArpeggioPattern[]; // ordered: family order, then position on the neck, then cost
	unavailable: { family: string; slot: string; reason: string }[];
}

function generateArpeggios(req: ArpeggioRequest): ArpeggioResult;
function arpeggioChordTypes(): { name: string; aliases: string[]; size: 3 | 4 }[];
function validatePattern(p: ArpeggioPattern, instrument: Instrument, profile?: string): Violation[];
function toPosition(p: ArpeggioPattern, direction: 'up' | 'down'): Position;
```

Generation runs on demand in the browser for the current selection (one chord type, one root). No precomputed database is shipped: the engine itself is the database, and it is cheap enough (§10.2 budget). Results are memoised per request key in the UI.

## 13. Implementation plan

Each phase passes `pnpm lint`, `pnpm check`, `pnpm test` and `pnpm build` and is committed to `main` on its own.

1. **Foundations**: `chord-source`, `instrument`, `note-map`, `ergonomics`, `validate` with their unit tests. No UI change.
2. **Search core + position and compact families**, difficulty, property sweep for those families. Swap `arpeggioPositions()` to call the position family (same ids, same UI, now validated and fingered).
3. **CAGED, sweep and multi-octave families**, golden tests, descending fingerings, determinism snapshot.
4. **UI**: family / inversion / octave / direction pickers, finger numbers as a label mode on the fretboard, difficulty badge, the full Tonal type list in the quality picker (new strings in `messages.ts`, `en` and `hu`), URL state in `arpeggio-selection.ts`.
5. **Instrument settings** (tuning, string count, fret count) if the app gains a tuning picker; the engine supports it from phase 1.

## 14. Open questions

1. Should the quality picker offer all 43 Tonal types, or a curated subset with the rest behind a "more" group?
2. Should the descending pattern default to the reversed ascending path (proposed) or to its own optimal path?
3. Do recorded variants stay as a manual override layer, or are they retired once the engine covers the same shapes?
4. Is the `standard` ergonomic profile the right default for the target audience, and should the profile be user-selectable?
