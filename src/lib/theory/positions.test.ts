import { describe, expect, it } from 'vitest';
import { SCALES } from '../catalog';
import { hasStringPatterns, scalePositions, shiftPosition } from './positions';
import { scaleOnBoard, scaleSymmetry } from './scales';
import { STANDARD } from './tuning';

const fretsOnString = (notes: { string: number; fret: number }[], s: number) =>
	notes.filter((n) => n.string === s).map((n) => n.fret);

describe('scalePositions', () => {
	it('gives the five classic A minor pentatonic boxes, box 1 at frets 5–8', () => {
		const boxes = scalePositions('A', 'minor pentatonic', STANDARD);
		expect(boxes).toHaveLength(5);
		const box1 = boxes[0]?.notes ?? [];
		expect([0, 1, 2, 3, 4, 5].map((s) => fretsOnString(box1, s))).toEqual([
			[5, 8],
			[5, 7],
			[5, 7],
			[5, 7],
			[5, 8],
			[5, 8]
		]);
		expect([boxes[0]?.minFret, boxes[0]?.maxFret]).toEqual([5, 8]);
	});

	it('builds C major 3 notes per string from C on the 8th fret', () => {
		const pos1 = scalePositions('C', 'major', STANDARD)[0]?.notes ?? [];
		expect([0, 1, 2, 3, 4, 5].map((s) => fretsOnString(pos1, s))).toEqual([
			[8, 10, 12],
			[8, 10, 12],
			[9, 10, 12],
			[9, 10, 12],
			[10, 12, 13],
			[10, 12, 13]
		]);
	});

	it('starts position n on degree n of the scale, on the low E string', () => {
		// A harmonic minor on low E: A=5, B=7, C=8, D=10, E=0, F=1, G#=4.
		const starts = scalePositions('A', 'harmonic minor', STANDARD).map((p) => p.notes[0]?.fret);
		expect(scalePositions('A', 'harmonic minor', STANDARD).map((p) => p.name)[0]).toEqual({
			kind: 'pattern',
			n: 1
		});
		expect(starts).toEqual([5, 7, 8, 10, 0, 1, 4]);
	});

	it('keeps every position playable: 3 notes per string, small span, on the board', () => {
		for (const scale of ['major', 'harmonic minor', 'melodic minor', 'locrian']) {
			for (const tonic of ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']) {
				for (const p of scalePositions(tonic, scale, STANDARD)) {
					expect(p.notes).toHaveLength(18);
					expect(p.minFret).toBeGreaterThanOrEqual(0);
					expect(Math.min(...p.notes.map((n) => n.fret))).toBe(p.minFret);
					expect(p.maxFret).toBeLessThanOrEqual(22);
					expect(p.maxFret - p.minFret).toBeLessThanOrEqual(7);
				}
			}
		}
	});
});

describe('symmetric scales', () => {
	const frets = (scale: string, tonic: string, i: number) => {
		const notes = scalePositions(tonic, scale, STANDARD)[i]?.notes ?? [];
		return [0, 1, 2, 3, 4, 5].map((s) => fretsOnString(notes, s));
	};

	it('finds how far a scale moves onto itself', () => {
		expect(scaleSymmetry('C', 'whole tone')).toBe(2);
		expect(scaleSymmetry('G', 'half whole diminished')).toBe(3);
		expect(scaleSymmetry('C', 'whole half diminished')).toBe(3);
		expect(scaleSymmetry('C', 'augmented')).toBe(4);
		expect(scaleSymmetry('C', 'major')).toBeNull();
	});

	it('offers string patterns for them, but not for other six-note scales or the chromatic', () => {
		for (const scale of ['whole tone', 'half whole diminished', 'whole half diminished'])
			expect(hasStringPatterns('C', scale)).toBe(true);
		for (const scale of ['minor blues', 'chromatic'])
			expect(hasStringPatterns('C', scale)).toBe(false);
	});

	it('plays C diminished three notes per string from the 8th fret', () => {
		expect(frets('whole half diminished', 'C', 0)).toEqual([
			[8, 10, 11],
			[8, 9, 11],
			[7, 9, 10],
			[7, 8, 10],
			[7, 9, 10],
			[7, 8, 10]
		]);
	});

	it('names two diminished shapes and one whole tone shape, by the degree they start on', () => {
		const names = (scale: string) => scalePositions('G', scale, STANDARD).map((p) => p.name);
		expect(names('half whole diminished').slice(0, 3)).toEqual([
			{ kind: 'symmetric', n: 1, of: 2, from: '1' },
			{ kind: 'symmetric', n: 2, of: 2, from: 'b2' },
			{ kind: 'symmetric', n: 1, of: 2, from: '#2' }
		]);
		expect(names('whole tone').every((n) => n?.kind === 'symmetric' && n.of === 1)).toBe(true);
	});

	it('gives positions with the same shape name the same shape, all in the scale', () => {
		for (const scale of SCALES) {
			if (!hasStringPatterns('A', scale) || scaleSymmetry('A', scale) === null) continue;
			const board = new Set(
				scaleOnBoard('A', scale, STANDARD, 24).map((n) => `${n.string}-${n.fret}`)
			);
			const shapes = new Map<number, string>();
			for (const p of scalePositions('A', scale, STANDARD)) {
				if (p.name?.kind !== 'symmetric') throw new Error(`${scale}: not named as symmetric`);
				expect(p.notes.every((n) => board.has(`${n.string}-${n.fret}`))).toBe(true);
				const shape = p.notes.map((n) => `${n.string}:${n.fret - p.minFret}`).join(' ');
				expect(shapes.get(p.name.n) ?? shape).toBe(shape);
				shapes.set(p.name.n, shape);
			}
			expect(new Set(shapes.values()).size).toBe(shapes.size);
		}
	});
});

describe('shiftPosition', () => {
	it('moves a shape up an octave, fret by fret', () => {
		const open = scalePositions('A', 'major', STANDARD)[4];
		expect([open?.minFret, open?.maxFret]).toEqual([0, 5]);
		const up = open && shiftPosition(open, 12);
		expect([up?.minFret, up?.maxFret]).toEqual([12, 17]);
		expect(up?.notes.map((n) => n.fret)).toEqual(open?.notes.map((n) => n.fret + 12));
	});
});
