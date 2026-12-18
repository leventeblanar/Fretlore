import { expect, it } from 'vitest';
import { scaleDegrees, scaleOnBoard } from '../scales.ts';
import { STANDARD, tuningOf } from '../tuning.ts';
import { validWindow } from './validate.ts';
import { windowChoices, scaleWindow, type Hand } from './windows.ts';

const board = scaleOnBoard('C', 'major', STANDARD, 24);
const degrees = scaleDegrees('C', 'major');

// Jim Gleason, Encyclopedia of Scales pp. 144–145, rows 7, 1, b2.
// From low E to high E, each pair is fret/finger. Compare VIII on p. 345
// with the vertical shape, not the separate three-notes-per-string system.
function fingering(start: number, hand: Hand) {
	const shape = scaleWindow(board, STANDARD, 24, start, hand);
	return STANDARD.strings.map((_, string) =>
		shape?.notes
			.filter((n) => n.string === string)
			.map((n) => `${n.fret}/${shape.fingers.get(`${string}-${n.fret}`)}`)
			.join(' ')
	);
}
it('matches the three adjacent C major index stretches', () => {
	expect(fingering(7, 'index')).toEqual([
		'7/1 8/1 10/3',
		'7/1 8/1 10/3',
		'7/1 9/2 10/3',
		'7/1 9/2 10/3',
		'8/1 10/3',
		'7/1 8/1 10/3'
	]);
	expect(fingering(8, 'index')).toEqual([
		'8/1 10/2 12/4',
		'8/1 10/2 12/4',
		'9/1 10/2 12/4',
		'9/1 10/2 12/4',
		'8/1 10/2 12/4',
		'8/1 10/2 12/4'
	]);
	expect(fingering(9, 'index')).toEqual([
		'10/1 12/3 13/4',
		'10/1 12/3',
		'9/1 10/1 12/3',
		'9/1 10/1 12/3',
		'10/1 12/3 13/4',
		'10/1 12/3 13/4'
	]);
});
it('matches both shifted alternatives and the unshifted little finger at VIII', () => {
	expect(fingering(8, 'little')).toEqual([
		'8/1 10/3 12/4',
		'8/1 10/3 12/4',
		'9/2 10/3 12/4',
		'9/2 10/3 12/4',
		'8/1 10/3 12/4',
		'8/1 10/3 12/4'
	]);
	for (const hand of ['index', 'little'] as const) {
		const shifted = fingering(8, `${hand}-shift`);
		expect(shifted.slice(0, 4)).toEqual(fingering(8, hand).slice(0, 4));
		expect(shifted.slice(4)).toEqual(
			Array(2).fill(hand === 'index' ? '10/1 12/3 13/4' : '10/2 12/4 13/4')
		);
	}
});
it('rejects missing, doubled, mistuned and misfingered points', () => {
	const shape = scaleWindow(board, STANDARD, 24, 8, 'index');
	if (!shape) throw new Error('missing reference');
	const first = shape.notes[0];
	if (!first) throw new Error('empty reference');
	const valid = (candidate: typeof shape) =>
		validWindow(candidate, degrees, STANDARD, 24, 8, 'index');
	expect(valid(shape)).toBe(true);
	expect(valid({ ...shape, notes: shape.notes.slice(1) })).toBe(false);
	expect(valid({ ...shape, notes: [first, ...shape.notes] })).toBe(false);
	expect(
		valid({ ...shape, notes: [{ ...first, midi: first.midi + 1 }, ...shape.notes.slice(1)] })
	).toBe(false);
	expect(valid({ ...shape, fingers: new Map(shape.fingers).set('0-8', 4) })).toBe(false);
});
it('merges identical open shapes, ranks stretches and omits impossible shifts', () => {
	const choices = (start: number) => windowChoices(board, degrees, STANDARD, 24, start);
	expect(choices(0).map((c) => c.hand)).toEqual(['index', 'index-shift', 'little-shift']);
	expect(choices(8)).toHaveLength(4);
	expect(choices(8).map((c) => c.cost)).toEqual(
		choices(8)
			.map((c) => c.cost)
			.sort((a, b) => a - b)
	);
	expect(choices(20)).toHaveLength(2);
	expect(choices(21)).toHaveLength(0);
});
it('checks six and eight string custom tunings with extreme gaps and nonascending pitches', () => {
	for (const strings of [
		['E1', 'G4', 'C2', 'F3', 'B2', 'D4'],
		['E1', 'F1', 'F#1', 'G1', 'G#1', 'A1', 'A#1', 'G4']
	]) {
		const tuning = tuningOf(strings);
		const notes = scaleOnBoard('C', 'major', tuning, 22);
		for (const start of [0, 1, 18]) {
			const choices = windowChoices(notes, degrees, tuning, 22, start);
			expect(choices.map((c) => c.hand).sort()).toEqual(
				start === 0 ? ['index'] : ['index', 'little']
			);
		}
	}
});
