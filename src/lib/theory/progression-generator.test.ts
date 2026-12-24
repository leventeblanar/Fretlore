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
import { NOTE_TICKS, TICKS_PER_BEAT, inStringRange, positionsOnNeck } from './progressions';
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
		positions: (degree, seventh) =>
			arpeggioPositions((seventh ? sevenths : triads)[degree - 1]!.chord, tuning),
		...overrides
	};
}

describe('generateDegrees', () => {
	it('starts on I and ends on IV or V, never repeating a chord', () => {
		for (let seed = 0; seed < 200; seed++) {
			const n = 2 + (seed % 15);
			const degrees = generateDegrees(n, seeded(seed));
			expect(degrees).toHaveLength(n);
			expect(degrees[0]).toBe(1);
			expect([4, 5]).toContain(degrees.at(-1));
			degrees.slice(1).forEach((d, i) => expect(d).not.toBe(degrees[i]));
		}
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

	it('keeps the hand within reach and every run on at least three notes', () => {
		const tunings = TUNING_PRESETS;
		for (const tuning of tunings) {
			for (const variation of ['none', 'some', 'lots'] as Variation[]) {
				for (let seed = 0; seed < 20; seed++) {
					const options = optionsFor(tuning, { variation, chords: 8 });
					const chords = generateProgression(options, seeded(seed));
					let anchor = options.anchor;
					for (const c of chords) {
						const onNeck = positionsOnNeck(options.positions(c.degree, c.seventh), 24);
						const position = onNeck.find((p) => p.minFret === c.fret);
						expect(position).toBeDefined();
						const nearest = Math.min(...onNeck.map((p) => Math.abs(p.minFret - anchor)));
						expect(Math.abs(c.fret! - anchor)).toBeLessThanOrEqual(Math.max(3, nearest));
						const kept = position!.notes.filter((n) =>
							inStringRange(n.string, tuning.strings.length, c.strings)
						);
						expect(kept.length).toBeGreaterThanOrEqual(3);
						anchor = c.fret!;
					}
				}
			}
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
		expect(notesIn(3, 'triplet')).toBe(9);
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
