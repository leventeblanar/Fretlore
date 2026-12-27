import { describe, expect, it } from 'vitest';
import { arpeggioPositions } from './arpeggios';
import { diatonicChords } from './diatonic';
import {
	chordBeats,
	generateDegrees,
	generateProgression,
	notesIn,
	stringRanges,
	type GeneratorOptions,
	type SeventhsMode,
	type Variation
} from './progression-generator';
import {
	NOTE_TICKS,
	TICKS_PER_BEAT,
	inStringRange,
	positionsOnNeck,
	runNotes
} from './progressions';
import { STANDARD, TUNING_PRESETS, type Tuning } from './tuning';

/** A small seeded generator (mulberry32), so every run of the tests is the same. */
function seeded(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** Positions by chord and tuning, worked out once, as the page does. */
const positionCache = new Map<string, ReturnType<typeof arpeggioPositions>>();

function optionsFor(tuning: Tuning, overrides: Partial<GeneratorOptions> = {}): GeneratorOptions {
	const triads = diatonicChords('C', 'major', false);
	const sevenths = diatonicChords('C', 'major', true);
	return {
		chords: 4,
		beats: 4,
		sevenths: 'some',
		variation: 'some',
		stringCount: tuning.strings.length,
		maxFret: 24,
		anchor: 5,
		positions: (degree, seventh) => {
			const { chord } = (seventh ? sevenths : triads)[degree - 1]!;
			const key = `${chord.symbol} ${tuning.strings.join('-')}`;
			let found = positionCache.get(key);
			if (!found) positionCache.set(key, (found = arpeggioPositions(chord, tuning)));
			return found;
		},
		...overrides
	};
}

describe('generateDegrees', () => {
	it('starts on I and ends on IV or V, a chord staying for two blocks at most', () => {
		let repeats = 0;
		for (let seed = 0; seed < 200; seed++) {
			const n = 2 + (seed % 15);
			const degrees = generateDegrees(n, seeded(seed));
			expect(degrees).toHaveLength(n);
			expect(degrees[0]).toBe(1);
			expect([4, 5]).toContain(degrees.at(-1));
			degrees.slice(2).forEach((d, i) => {
				if (d === degrees[i + 1]) expect(d).not.toBe(degrees[i]);
			});
			repeats += degrees.slice(1).filter((d, i) => d === degrees[i]).length;
		}
		expect(repeats).toBeGreaterThan(0);
		expect(generateDegrees(1, seeded(1))).toEqual([1]);
	});
});

describe('generateProgression', () => {
	it('fills whole bars of the meter with every chord', () => {
		for (const beats of [1, 2, 3, 4]) {
			for (let seed = 0; seed < 40; seed++) {
				const chords = generateProgression(
					optionsFor(STANDARD, { beats, variation: 'lots', chords: 6 }),
					seeded(seed)
				);
				for (const c of chords) {
					const ticks = c.count * NOTE_TICKS[c.value];
					expect(ticks).toBe(chordBeats(beats) * TICKS_PER_BEAT);
					expect(ticks % (beats * TICKS_PER_BEAT)).toBe(0);
					expect(c.count).toBeLessThanOrEqual(32);
				}
			}
		}
	});

	it('slides at most 7 frets, moves a repeated chord and keeps three notes per run', () => {
		for (const tuning of TUNING_PRESETS) {
			for (const variation of ['none', 'some', 'lots'] as Variation[]) {
				for (let seed = 0; seed < 20; seed++) {
					const options = optionsFor(tuning, { variation, chords: 8 });
					const chords = generateProgression(options, seeded(seed));
					let anchor = options.anchor;
					chords.forEach((c, i) => {
						const before = chords[i - 1];
						const onNeck = positionsOnNeck(options.positions(c.degree, c.seventh), 24);
						const position = onNeck.find((p) => p.minFret === c.fret);
						expect(position).toBeDefined();
						if (before?.degree === c.degree && onNeck.length > 1) {
							expect(c.fret).not.toBe(before.fret);
						}
						const nearest = Math.min(
							...onNeck
								.filter((p) => before?.degree !== c.degree || p.minFret !== before.fret)
								.map((p) => Math.abs(p.minFret - anchor))
						);
						expect(Math.abs(c.fret! - anchor)).toBeLessThanOrEqual(Math.max(7, nearest));
						const kept = position!.notes.filter((n) =>
							inStringRange(n.string, tuning.strings.length, c.strings)
						);
						expect(kept.length).toBeGreaterThanOrEqual(3);
						anchor = c.fret!;
					});
				}
			}
		}
	});

	it('starts each run on the string where the run before ended', () => {
		let matched = 0;
		let changes = 0;
		for (const variation of ['some', 'lots'] as Variation[]) {
			for (let seed = 0; seed < 40; seed++) {
				const options = optionsFor(STANDARD, { variation, chords: 8 });
				const runs = generateProgression(options, seeded(seed)).map((c) => {
					const position = positionsOnNeck(options.positions(c.degree, c.seventh), 24).find(
						(p) => p.minFret === c.fret
					)!;
					const route = position.notes.filter((n) => inStringRange(n.string, 6, c.strings));
					return runNotes(route, c.count, c.direction);
				});
				runs.slice(1).forEach((run, i) => {
					changes++;
					if (run[0]!.string === runs[i]!.at(-1)!.string) matched++;
				});
			}
		}
		expect(matched).toBe(changes);
	});

	it('prefers the three highest strings for three-string runs, but not only those', () => {
		for (const variation of ['some', 'lots'] as Variation[]) {
			let top = 0;
			let inner = 0;
			for (let seed = 0; seed < 100; seed++) {
				const options = optionsFor(STANDARD, { variation, chords: 8 });
				for (const { strings } of generateProgression(options, seeded(seed))) {
					if (!strings || strings.low - strings.high !== 2) continue;
					if (strings.high === 1) top++;
					else inner++;
				}
			}
			expect(top).toBeGreaterThan(inner * 2);
			expect(inner).toBeGreaterThan(0);
		}
	});

	it('plays every chord the same way without variation', () => {
		const chords = generateProgression(
			optionsFor(STANDARD, { variation: 'none', chords: 8 }),
			seeded(7)
		);
		const values = new Set(chords.map((c) => c.value));
		expect(values.size).toBe(1);
		for (const c of chords) {
			expect(c.strings).toBeNull();
			expect(c.direction).toBe('updown');
		}
	});

	it('changes the strings, position or direction with variation', () => {
		const chords = generateProgression(
			optionsFor(STANDARD, { variation: 'lots', chords: 16 }),
			seeded(3)
		);
		const looks = new Set(chords.map((c) => JSON.stringify([c.strings, c.direction])));
		expect(looks.size).toBeGreaterThan(3);
	});

	it('follows the sevenths setting', () => {
		const all = (sevenths: SeventhsMode) =>
			generateProgression(optionsFor(STANDARD, { sevenths, chords: 16 }), seeded(11)).map(
				(c) => c.seventh
			);
		expect(all('none').every((s) => !s)).toBe(true);
		expect(all('all').every((s) => s)).toBe(true);
		expect(new Set(all('some')).size).toBe(2);
	});
});

describe('helpers', () => {
	it('fills a chord with notes of one value', () => {
		expect(chordBeats(4)).toBe(4);
		expect(chordBeats(3)).toBe(3);
		expect(chordBeats(2)).toBe(4);
		expect(chordBeats(1)).toBe(4);
		expect(notesIn(4, 'eighth')).toBe(8);
		expect(notesIn(3, 'eighthTriplet')).toBe(9);
		expect(notesIn(3, 'sixteenth')).toBe(12);
	});

	it('lists every string, then five, four and three among the highest six', () => {
		expect(stringRanges(6)).toEqual([
			null,
			{ high: 1, low: 5 },
			{ high: 2, low: 6 },
			{ high: 1, low: 4 },
			{ high: 2, low: 5 },
			{ high: 3, low: 6 },
			{ high: 1, low: 3 },
			{ high: 2, low: 4 },
			{ high: 3, low: 5 },
			{ high: 4, low: 6 }
		]);
		expect(stringRanges(8)).toHaveLength(10);
	});
});
