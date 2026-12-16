import { describe, expect, it } from 'vitest';
import { scalePositions, shiftPosition } from './positions';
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

describe('shiftPosition', () => {
	it('moves a shape up an octave, fret by fret', () => {
		const open = scalePositions('A', 'major', STANDARD)[4];
		expect([open?.minFret, open?.maxFret]).toEqual([0, 5]);
		const up = open && shiftPosition(open, 12);
		expect([up?.minFret, up?.maxFret]).toEqual([12, 17]);
		expect(up?.notes.map((n) => n.fret)).toEqual(open?.notes.map((n) => n.fret + 12));
	});
});
