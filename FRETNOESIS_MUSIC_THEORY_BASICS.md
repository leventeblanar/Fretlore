# FretNoesis — Music Theory Basics: What You Need to Know

> Product and curriculum specification · v1.0 · English-first · Interactive, guitar-aware music theory

## 1. Vision

Build a dedicated top-level navigation section called **Music Theory Basics**, with page heading **What You Need to Know**. It is not a textbook, nor a separate full music school. It is the conceptual bridge between seeing colored notes on a fretboard and understanding **why those notes belong to a scale, chord, or arpeggio**.

**Core promise:** _See it. Change it. Hear it. Understand it. Use it._

Audience: guitarists who can play but lack theoretical foundations, while remaining accessible to absolute beginners. No notation-reading prerequisite. Offer optional staff notation later, not as the primary interface.

### Learning outcomes

After the core path, learners should be able to:

1. Explain the chromatic collection and semitone distances on a keyboard and guitar.
2. Construct major and natural minor scales from interval patterns.
3. Distinguish pitch names, intervals, scale degrees, and chord tones.
4. Construct major/minor/diminished/augmented triads and common seventh chords.
5. Explain what an arpeggio is and identify chord tones on the fretboard.
6. Understand the basic relationship between key, diatonic chords, and simple progressions.
7. Transfer the same structure to different roots and fretboard positions.

## 2. Product principles

- **One concept per screen.** Each lesson starts with a 1–3 sentence explanation, followed immediately by interaction.
- **No dead diagrams.** Every primary visualization has at least one meaningful control: root selector, draggable note, fret click, stepper, play/compare, or reveal.
- **Three questions per lesson:** What am I seeing? Why does it work? How do I use it on guitar?
- **Shared musical state:** root, scale/chord type, selected notes, tuning, and fret range should be reusable between lessons and existing FretNoesis explorers.
- **Sound is optional but valuable:** play notes and chords via Web Audio or an existing audio engine; provide mute and volume controls; do not autoplay.
- **Accessible:** keyboard-operable controls, text labels for colors, visible focus, screen-reader descriptions, reduced-motion support, and no sound-only assessments.
- **Mobile-first:** responsive fretboard/keyboard views, large touch targets, horizontal scroll when necessary.
- **Progressive depth:** default explanations are short; a “Why?” disclosure opens deeper details.
- **Avoid implying that a fingering shape _is_ a scale.** Musical intervals are independent of instrument layout.

## 3. Navigation and lesson shell

Top-level menu: `Music Theory Basics`

Page title: `What You Need to Know`

Intro: “Learn why scales, chords and arpeggios work—not just where to put your fingers.”

Suggested path:

```text
Music Theory Basics
├── 01 · Notes & Semitones
├── 02 · Intervals
├── 03 · Building Scales
├── 04 · Scale Degrees & Functions
├── 05 · Building Triads
├── 06 · Seventh Chords
├── 07 · Arpeggios & Chord Tones
├── 08 · Keys & Diatonic Harmony
└── 09 · Put It Together (Playground)
```

Each lesson uses the same shell:

1. **Question:** e.g. “Why does C major contain these seven notes?”
2. **Explanation:** 40–100 words, plain language.
3. **Interactive experiment:** live visual + editable controls.
4. **Prediction:** ask learner what will happen before changing a control.
5. **Takeaway:** one sentence, one formula, one concrete guitar application.
6. **Try it:** a small auto-checked challenge with hints and explanations.
7. **Open in Fretboard Explorer:** pass the exact root, notes, tuning and view state.

Progress: `not started / explored / completed`; no punitive scoring. Let users skip lessons and revisit any page.

## 4. Detailed interactive curriculum

### Lesson 01 — Notes & Semitones

**Question:** Why are there twelve pitch classes, and what is one fret worth?

**Teach:** Western 12-tone equal temperament divides the octave into 12 equal semitone steps. A guitar fret moves one semitone; an octave is 12 semitones. The chromatic sequence repeats at the octave. On a piano, E–F and B–C are adjacent white keys with no black key between them. Explain that note names can have enharmonic equivalents (C♯/D♭).

**Interactive:** Dual synchronized piano keyboard and guitar string. Click any key or fret to highlight the same sounding pitch class in both. Move a `+/- semitones` stepper (0–12); show chromatic count and the octave loop. Toggle note names and enharmonic spellings.

**Controls:** starting pitch, semitone offset, instrument view, show/hide names, play.

**Challenge:** “Starting on E, move up one semitone.” Expected: F. “Starting on B, move up one semitone.” Expected: C.

**Guitar bridge:** The same note appears in multiple locations on the fretboard.

### Lesson 02 — Intervals

**Question:** What is the distance between two notes?

**Teach:** An interval is the relationship between two pitches. Introduce semitone count and conventional interval names. Distinguish melodic (successive) and harmonic (simultaneous) intervals. Direction and octave placement matter; pitch-class distance alone does not capture every compound interval or spelling.

**Interactive:** Two draggable markers on a 12-step circular strip, plus a two-note fretboard view. Show semitone distance and interval label; play separately or together. Include a `within one octave` mode and an `extended` mode.

**Controls:** note A, note B, direction, play together/separately, display spelling.

**Reference for simple ascending intervals:** 0 P1, 1 m2, 2 M2, 3 m3, 4 M3, 5 P4, 6 A4/d5 (context-dependent), 7 P5, 8 m6, 9 M6, 10 m7, 11 M7, 12 P8. The displayed interval _name_ depends on written letter spelling, not just semitone distance.

**Challenge:** “Build a perfect fifth above C.” Expected: G, 7 semitones.

**Guitar bridge:** An interval shape moves with the root (subject to string tuning differences, notably G–B in standard tuning).

### Lesson 03 — Building Scales

**Question:** Why are these notes in a major or minor scale?

**Teach:** A scale is an ordered collection of pitches organized around a tonic. A major scale follows W–W–H–W–W–W–H (2–2–1–2–2–2–1 semitones). Natural minor follows W–H–W–W–H–W–W (2–1–2–2–1–2–2). The final step closes the octave. The root may change while the interval recipe remains fixed.

**Interactive:** Seven movable step tiles (1 or 2 semitones) across a 12-step strip. Presets: major, natural minor. Changing a step recomputes all subsequent pitches, warns if the total no longer spans 12 semitones, and shows the resulting custom collection. Piano and fretboard highlights update live. Animate cumulative distances rather than merely showing a precomputed note list.

**Controls:** tonic, preset, step tiles, play ascending/descending, toggle degree numbers.

**Challenge:** “Complete the major-scale step pattern.” Expected: 2,2,1,2,2,2,1.

**Guitar bridge:** Switch from keyboard to fretboard without changing the selected pitches.

**Important spelling:** Use diatonic letter-aware spelling. C major = C D E F G A B; G major = G A B C D E F♯; F major = F G A B♭ C D E. Do not label F major as containing A♯ merely because it shares a pitch class with B♭.

### Lesson 04 — Scale Degrees & Functions

**Question:** Why does the third matter more than its fret number?

**Teach:** Scale degrees describe a note's position relative to the tonic. Show 1–7 and conventional labels (tonic, supertonic, mediant, subdominant, dominant, submediant, leading tone for major). Introduce the idea that the third contributes strongly to major/minor character and the seventh can create pull toward the tonic. Avoid presenting functional tendencies as universal rules across all styles.

**Interactive:** Select a degree; highlight all its fretboard occurrences, show pitch name and distance from tonic, and optionally play degree → tonic. Transpose the tonic and watch degree roles stay the same.

**Controls:** tonic, scale type, degree 1–7, compare major/minor, audio.

**Challenge:** “What is degree 3 in G major?” Expected: B.

### Lesson 05 — Building Triads

**Question:** Why does 1–3–5 create an ordinary chord?

**Teach:** Triads stack two thirds. Major triad intervals from root: 0,4,7; minor: 0,3,7; diminished: 0,3,6; augmented: 0,4,8. Explain that “third” refers to letter-name span while major/minor quality also depends on semitones. Show inversions as reorderings of chord tones with a different bass note, not different pitch-class sets.

**Interactive:** Stack three draggable notes on a semitone ladder. Show root-to-third and third-to-fifth distances, identify chord quality, play as block chord or arpeggio, and locate the tones on the guitar. Preset buttons and an inversion toggle.

**Controls:** root, third offset, fifth offset, triad preset, inversion, play.

**Challenge:** “Turn C major (C–E–G) into C minor by changing one note.” Expected: E → E♭.

### Lesson 06 — Seventh Chords

**Question:** What changes when we add one more third?

**Teach:** Seventh chords add a seventh above the root. Common formulas in semitones: maj7 [0,4,7,11], dominant 7 [0,4,7,10], minor 7 [0,3,7,10], minor-major 7 [0,3,7,11], half-diminished 7 [0,3,6,10], diminished 7 [0,3,6,9]. Teach naming and construction before harmonic function.

**Interactive:** Add a fourth draggable note to the triad builder; compare sound and chord-tone overlays. Show degrees 1,3,5,7 and alteration labels (♭3, ♭5, ♭7) where relevant.

**Controls:** root, chord quality, seventh quality, compare A/B, play.

**Challenge:** “Change Cmaj7 to C7.” Expected: B → B♭.

### Lesson 07 — Arpeggios & Chord Tones

**Question:** Why is an arpeggio the same chord played differently?

**Teach:** An arpeggio is a chord's notes played successively rather than simultaneously. Separate chord tones from non-chord scale tones; explain that chord-tone targeting can clarify harmony during improvisation. Do not imply only chord tones are valid melody notes.

**Interactive:** Toggle between chord playback and ascending/descending/arbitrary note-order arpeggio. Fretboard shows chord tones in one style and other scale tones in another. Let learner choose a fretboard path and hear it; display note degree and interval from the chord root.

**Controls:** chord, inversion, fret range, tuning, playback pattern, chord tones only / full scale.

**Challenge:** “Find the 3rd and 7th of G7.” Expected: B and F.

### Lesson 08 — Keys & Diatonic Harmony

**Question:** How can one scale generate several chords?

**Teach:** Build a triad on each degree by taking every other scale note (1–3–5, 2–4–6, etc., wrapping around). In a major key, the diatonic triad qualities are I ii iii IV V vi vii°. For diatonic seventh chords: Imaj7 ii7 iii7 IVmaj7 V7 vi7 viiø7. Distinguish “key” from “scale”; briefly explain tonic and harmonic context. Save modes, secondary dominants, harmonic minor and modal interchange for advanced follow-ups.

**Interactive:** Choose a major key; rotate a degree selector through I–vii°. Animate stacking scale thirds, update Roman numerals and chord names, and play a simple I–IV–V–I progression. A chord-sequence builder lets users drag diatonic chords into 4 slots.

**Controls:** key, degree, triad/seventh, progression slots, tempo, play.

**Challenge:** “Which three major triads are diatonic to C major?” Expected: C, F, G.

### Lesson 09 — Put It Together: Interactive Playground

**Question:** Can you explain what you are playing?

**Interactive:** One shared workspace with tonic, scale, diatonic chord, arpeggio, piano, and guitar. User picks a scale, selects a chord derived from it, reveals chord tones, then builds a short note sequence. Every selected note displays `pitch name · scale degree · chord role · interval from root`. Offer “Explain this selection” with a deterministic rules-based explanation (not necessarily AI-generated).

**Capstone:** In G major, select the V7 chord, show its four chord tones, and play them as an arpeggio. Expected: D–F♯–A–C.

**Exit:** “Explore this on the FretNoesis fretboard” with transferable state.

## 5. Music calculation engine: rules and safeguards

Use one canonical theory layer for all views; never duplicate music calculations inside UI components. If the existing project already uses `tonal`, prefer reusing it for note spelling, interval naming, scales and chords; wrap it in a domain adapter so UI is not tied to library-specific return shapes.

Suggested types (conceptual, not a required framework):

```ts
type PitchClass = number; // 0..11, for equal-tempered pitch-class math
type NoteSpelling = string; // e.g. "F#", "Gb", "E#"
type ScaleDefinition = {
	id: string;
	displayName: string;
	steps: number[]; // 7 steps for heptatonic examples, sum = 12
	degreeLabels: string[];
};
type LessonState = {
	tonic: NoteSpelling;
	scaleId: string;
	tuning: NoteSpelling[]; // ordered consistently low to high
	fretStart: number;
	fretEnd: number;
	selectedDegrees: number[];
};
```

Essential pure functions:

- `pitchClass(note)` and `transposePitchClass(pc, semitones)` for numeric pitch matching.
- `spellScale(tonic, scaleDefinition)` for correct letter-based scale spelling.
- `cumulativeSteps(steps)` for visualizing scale construction.
- `identifyInterval(noteA, noteB, octaveContext)` using both spelling and semitone distance.
- `buildChord(root, formula)` and `identifyChord(notes, bass?)` with explicit handling of ambiguous sets/inversions.
- `getFretboardPositions(pitches, tuning, fretStart, fretEnd)` for all occurrences.
- `diatonicChords(scale, stackSize)` for stacked thirds.
- `serializeExplorerState(state)` for navigation into existing tools.

**Critical edge cases:**

- Enharmonic pitch equivalence is not identical to theoretical spelling (F♯ ≠ G♭ as written notes, though equal in 12-TET pitch class).
- A tritone can be augmented fourth or diminished fifth depending on spelling.
- The interval from C to the next C is an octave, not merely a unison.
- Standard tuning has a major third between G and B strings; don't hard-code uniform cross-string fret shapes.
- Support alternative tunings via explicit open-string MIDI pitches or note+octave, not just pitch-class labels, if register/audio matters.
- Separate scale pitch-class membership from scale-degree naming and chord function.
- If a custom step pattern doesn't total 12, label it an experiment rather than a valid seven-note octave-spanning scale.
- Sound generation should use absolute pitch/register; spellings are for display.

## 6. Reusable UI components

Build these once and compose them across lessons:

| Component            | Purpose                                      | Minimum interactions                       |
| -------------------- | -------------------------------------------- | ------------------------------------------ |
| `TheoryLessonShell`  | Explanation, experiment, challenge, takeaway | next/back, hint, complete                  |
| `PianoKeyboard`      | Pitch visualization                          | press key, highlight notes, play           |
| `FretboardView`      | Guitar positions                             | press fret, root/degree/chord-tone overlay |
| `ChromaticRing`      | 12 pitch classes                             | choose root, rotate, compare               |
| `IntervalBuilder`    | Two-note relationship                        | drag/step notes, play                      |
| `ScaleStepBuilder`   | Scale construction                           | change W/H tiles, transpose                |
| `DegreeInspector`    | Relative note function                       | select degree, show occurrences            |
| `ChordStackBuilder`  | Triads/sevenths                              | drag notes, toggle quality/inversion       |
| `ArpeggioPlayer`     | Ordered chord notes                          | select order, play/stop                    |
| `ProgressionBuilder` | Diatonic harmony                             | add/reorder chords, play                   |
| `TheoryChallenge`    | Lightweight knowledge checks                 | submit, hint, explain                      |

Use a consistent visual vocabulary: tonic/root = distinct marker; selected note = high contrast; chord tones = separate pattern/label; out-of-scale notes = dimmed. Never rely on color alone.

## 7. Worked examples and acceptance tests

| Scenario                         | Expected result                                |
| -------------------------------- | ---------------------------------------------- |
| C + 1 semitone                   | C♯/D♭ pitch class; context determines spelling |
| E + 1 semitone                   | F                                              |
| B + 1 semitone                   | C                                              |
| C major steps                    | 2,2,1,2,2,2,1                                  |
| C major notes                    | C D E F G A B                                  |
| G major notes                    | G A B C D E F♯                                 |
| F major notes                    | F G A B♭ C D E                                 |
| A natural minor                  | A B C D E F G                                  |
| C major triad                    | C E G                                          |
| C minor triad                    | C E♭ G                                         |
| Cmaj7                            | C E G B                                        |
| C7                               | C E G B♭                                       |
| G7                               | G B D F                                        |
| G major V7                       | D F♯ A C                                       |
| C major diatonic triads          | C Dm Em F G Am Bdim                            |
| Major triad inversions           | same three pitch classes, changing bass        |
| Standard guitar E string fret 12 | E, one octave above open E                     |

For each interactive lesson, add tests for: calculation correctness, keyboard/touch operation, selected-note synchronization, audio stop/dispose, and route-state transfer.

## 8. Suggested implementation order

### Phase 1 — Minimum useful course

1. Route and reusable lesson shell.
2. Shared theory adapter and unit tests.
3. Lessons 01–03: chromatic notes, intervals, scale builder.
4. Synchronized piano/fretboard visualization and basic sound.
5. Persist lightweight local progress and integrate `Open in Fretboard Explorer`.

**Phase 1 done when:** a beginner can build C major from steps, transpose it to G major, hear the result, and see the same notes on the fretboard.

### Phase 2 — Harmony foundations

6. Lessons 04–07: degrees, triads, seventh chords, arpeggios.
7. Shared chord builder and chord-tone overlay.
8. Interactive exercises with explanatory feedback.

### Phase 3 — Musical context

9. Lessons 08–09: diatonic harmony, progression builder, integrated playground.
10. Mobile/accessibility polish, user testing, optional staff notation and advanced lesson links.

Do **not** implement all nine lessons as static prose pages first. Validate one complete interaction pattern end-to-end before expanding.

## 9. Editorial guidelines

- Write for a guitarist, not a conservatory exam.
- Start with a question and a visible example; introduce the technical term afterward.
- Use both **degree formulas** (1–3–5, 1–♭3–5) and **semitone formulas** (0–4–7, 0–3–7), and explain their different meanings.
- Never say “a scale is just a shape” or “the key tells you which notes are allowed.”
- Prefer “common tendency” over “must resolve” when describing musical function.
- Distinguish natural minor from harmonic and melodic minor; do not silently substitute one.
- Every example should have a playable guitar application and a transposition exercise.
- Keep terminology consistent: tonic (scale/key center), root (chord reference), degree (position in scale), interval (distance between notes).

## 10. References and further study

Recommended sources for **curriculum accuracy**, not material to reproduce verbatim:

- **Open Music Theory** (open textbook): foundations, scales, intervals, triads, seventh chords and harmony. Check the specific edition/license before adapting text or images.
- **musictheory.net**: useful benchmark for short lessons and exercises; do not copy content or UI.
- **Tonal.js documentation**: practical reference if Tonal is already part of the application.
- **The Advancing Guitarist — Mick Goodrick**: optional guitarist-oriented perspective; more advanced than this introductory course.

Use original explanations, original graphics, and independently implemented interactive exercises. Verify terminology and notation against more than one reliable reference.

## 11. Claude Code handoff prompt

> Read `FRETNOESIS_MUSIC_THEORY_BASICS.md` as the product specification. First inspect the existing FretNoesis repository: routing, UI components, fretboard implementation, audio utilities, theory libraries (especially Tonal.js), state management, and test setup. Propose a short implementation plan that reuses existing infrastructure and avoids duplicate theory calculations. Implement **Phase 1 only** unless asked otherwise. Preserve existing design conventions. Include accessible interactive controls, tests for music-theory edge cases, and a working `Open in Fretboard Explorer` action. Do not invent existing routes or APIs; discover them in the repo. Show the plan and list of affected files before making major architectural changes.

---

**Product success criterion:** A learner can answer not only “Where are the notes?” but “Why these notes, why this interval, and how do I use them on guitar?”
