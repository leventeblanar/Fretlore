import { describe, expect, it } from 'vitest';
import { intervalFamily, intervalLabel, scaleDegrees, scaleOnBoard, tonicName } from './scales';
import { STANDARD } from './tuning';

describe('intervalLabel', () => {
	it('writes intervals the way guitarists read them', () => {
		expect(
			['1P', '2M', '3m', '3M', '4A', '5d', '6m', '7m', '7M', '7d'].map((i) => intervalLabel(i))
		).toEqual(['1', '2', 'b3', '3', '#4', 'b5', 'b6', 'b7', '7', 'bb7']);
	});

	it('rejects nonsense', () => {
		expect(() => intervalLabel('x')).toThrow();
	});
});

describe('scaleDegrees', () => {
	it('spells A harmonic minor as A B C D E F G#', () => {
		expect(scaleDegrees('A', 'harmonic minor').map((d) => d.note)).toEqual([
			'A',
			'B',
			'C',
			'D',
			'E',
			'F',
			'G#'
		]);
	});

	it('gives A harmonic minor the formula 1 2 b3 4 5 b6 7', () => {
		expect(scaleDegrees('A', 'harmonic minor').map((d) => d.interval)).toEqual([
			'1',
			'2',
			'b3',
			'4',
			'5',
			'b6',
			'7'
		]);
	});

	it('numbers the degrees from 1', () => {
		expect(scaleDegrees('C', 'major').map((d) => d.degree)).toEqual([1, 2, 3, 4, 5, 6, 7]);
	});

	it('rejects unknown scales', () => {
		expect(() => scaleDegrees('A', 'no such scale')).toThrow();
	});
});

describe('scaleOnBoard', () => {
	const notes = scaleOnBoard('A', 'harmonic minor', STANDARD, 24);
	const onString = (s: number, maxFret: number) =>
		notes.filter((n) => n.string === s && n.fret <= maxFret);

	it('maps A harmonic minor on the low E string up to the 12th fret', () => {
		expect(onString(0, 12).map((n) => [n.fret, n.name, n.interval])).toEqual([
			[0, 'E', '5'],
			[1, 'F', 'b6'],
			[4, 'G#', '7'],
			[5, 'A', '1'],
			[7, 'B', '2'],
			[8, 'C', 'b3'],
			[10, 'D', '4'],
			[12, 'E', '5']
		]);
	});

	it('spells every note the way the scale does, never Ab', () => {
		expect(new Set(notes.map((n) => n.name))).toEqual(
			new Set(['A', 'B', 'C', 'D', 'E', 'F', 'G#'])
		);
	});

	it('only includes scale notes, and all of them on every string', () => {
		for (let s = 0; s < 6; s++) {
			expect(new Set(onString(s, 12).map((n) => n.degree)).size).toBe(7);
		}
		// 7 of 12 pitch classes, frets 0–24 on 6 strings.
		expect(notes.length).toBeGreaterThan(80);
		expect(notes.length).toBeLessThan(95);
	});

	it('finds the right notes for every key', () => {
		for (const tonic of ['C', 'F#', 'Bb', 'Eb', 'G']) {
			const degrees = scaleDegrees(tonic, 'major');
			const pcs = new Set(scaleOnBoard(tonic, 'major', STANDARD, 12).map((n) => n.pc));
			expect(pcs.size).toBe(7);
			for (const n of scaleOnBoard(tonic, 'major', STANDARD, 12)) {
				expect(degrees[n.degree - 1]?.note).toBe(n.name);
			}
		}
	});
});

describe('intervalFamily', () => {
	it('groups intervals into root, third, seventh and the rest', () => {
		expect(['1', 'b3', '3', '7', 'b7', 'bb7', '5', 'b6', '#4'].map(intervalFamily)).toEqual([
			'root',
			'third',
			'third',
			'seventh',
			'seventh',
			'seventh',
			'other',
			'other',
			'other'
		]);
	});
});

describe('tonicName', () => {
	it('picks the spelling with fewer accidentals', () => {
		expect(tonicName(1, 'major')).toBe('Db');
		expect(tonicName(1, 'aeolian')).toBe('C#');
		expect(tonicName(3, 'major')).toBe('Eb');
		expect(tonicName(8, 'aeolian')).toBe('G#');
		expect(tonicName(10, 'major')).toBe('Bb');
		expect(tonicName(9, 'harmonic minor')).toBe('A');
	});

	it('goes with sharps on a tie (F# major vs Gb major)', () => {
		expect(tonicName(6, 'major')).toBe('F#');
	});
});
