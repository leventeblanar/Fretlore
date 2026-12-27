import { it, expect } from 'vitest';
import { SCALES } from '../../catalog.ts';
import { scaleOnBoard, tonicName } from '../scales.ts';
import { STANDARD, TUNING_PRESETS } from '../tuning.ts';
import { scalePositions } from '../positions.ts';
import { scaleWindow } from './windows.ts';
import { positionPath, exerciseSteps, nearbyWindow, EXERCISES } from './exercises.ts';

const board = scaleOnBoard('A', 'minor blues', STANDARD, 24);
const first = scaleWindow(board, STANDARD, 24, 5, 'index');
const second = scaleWindow(board, STANDARD, 24, 6, 'index');

it('runs past the octave to the final C and returns to low A', () => {
	const steps = exerciseSteps(board, 'octave', [first]);
	expect(steps.map((n) => n.midi)).toEqual([
		45, 48, 50, 51, 52, 55, 57, 60, 62, 63, 64, 67, 69, 72, 69, 67, 64, 63, 62, 60, 57, 55, 52, 51,
		50, 48, 45
	]);
	expect(steps[3]).toMatchObject({ string: 1, fret: 6, finger: 1, beats: 1 });
	expect(steps.at(-1)?.descending).toBe(true);
});
it('starts on non-tonics and changes positions at the reversal', () => {
	const steps = exerciseSteps(board, 'octave', [first, second]);
	expect(steps).toHaveLength(28);
	expect(steps[13]).toMatchObject({ midi: 72, descending: false, position: { id: '5' } });
	expect(steps[14]).toMatchObject({ midi: 74, descending: true, position: { id: '6' } });
	expect(steps.at(-1)?.midi).toBe(48);
});
it('reverses every pattern with one shared peak and keeps complete groups going up', () => {
	const notes = scaleOnBoard('C', 'major', STANDARD, 24);
	const positions = scalePositions('C', 'major', STANDARD);
	for (const exercise of EXERCISES) {
		const run = exerciseSteps(notes, exercise, positions.slice(0, 1));
		const midis = run.map((n) => n.midi);
		expect(midis.length).toBeGreaterThan(1);
		expect(midis).toEqual([...midis].reverse());
		const up = run.filter((n) => !n.descending);
		expect(up.at(-1)?.midi).not.toBe(run[up.length]?.midi);
		if (exercise !== 'fourths') expect(new Set(up.map((n) => n.midi)).size).toBe(18);
		if (exercise === 'fourths')
			up.forEach((n, i) => {
				if (i % 2) expect(n.midi - (up[i - 1]?.midi ?? 0)).toBe(5);
			});
		if (exercise === 'triples')
			expect(up.slice(0, 6).map((n) => n.degree)).toEqual([1, 2, 3, 2, 3, 4]);
		if (exercise === 'quads')
			expect(up.slice(0, 8).map((n) => n.degree)).toEqual([1, 2, 3, 4, 2, 3, 4, 5]);
		if (exercise === 'skips') expect(up.slice(0, 4).map((n) => n.degree)).toEqual([1, 3, 2, 4]);
		if (exercise === 'nine') expect(up).toHaveLength(36);
		if (exercise === 'turns')
			expect(up.slice(0, 6).map((n) => n.degree)).toEqual([2, 1, 4, 3, 6, 5]);
		if (exercise === 'sixths') expect(up.slice(0, 4).map((n) => n.degree)).toEqual([1, 6, 2, 7]);
		if (exercise === 'sixes')
			expect(up.slice(0, 12).map((n) => n.degree)).toEqual([1, 2, 3, 4, 5, 6, 3, 4, 5, 6, 7, 1]);
		const chain = exerciseSteps(notes, exercise, positions.slice(0, 3));
		expect([...new Set(chain.map((n) => n.position?.id + '-' + n.descending))]).toEqual([
			'1-false',
			'2-true',
			'3-false',
			'3-true'
		]);
	}
});
it('swaps neighbours without losing the top note of an odd run', () => {
	if (!first) throw new Error('missing window');
	const odd = { ...first, notes: first.notes.slice(0, 5) };
	const up = exerciseSteps(board, 'turns', [odd]).filter((n) => !n.descending);
	expect(up.map((n) => n.midi)).toEqual([48, 45, 51, 50, 52, 51]);
});
it('does not borrow notes from other positions and suggests a suitable window', () => {
	if (!first) throw new Error('missing window');
	const partial = { ...first, notes: first.notes.slice(0, 4) };
	expect(exerciseSteps(board, 'nine', [partial])).toEqual([]);
	expect(nearbyWindow(board, STANDARD, 24, 5, 'nine')).toBe(5);
	expect(nearbyWindow(board.slice(0, 2), STANDARD, 24, 5, 'nine')).toBeUndefined();
});
it('covers every distinct pitch of every catalog scale and preset on the full board', () => {
	for (const scale of SCALES)
		for (const tuning of TUNING_PRESETS)
			for (let pc = 0; pc < 12; pc++) {
				const notes = scaleOnBoard(tonicName(pc, scale), scale, tuning, 22);
				const path = positionPath(notes, null);
				expect(path.map((n) => n.midi)).toEqual(
					[...new Set(notes.map((n) => n.midi))].sort((a, b) => a - b)
				);
			}
}, 20000);

it('chooses the smaller movement when two strings play the same pitch', () => {
	const path = positionPath(board, first);
	const duplicate = board.find((n) => n.midi === 50 && n.string === 0);
	if (!duplicate) throw new Error('missing alternative');
	expect(positionPath([duplicate, ...path], null)).toEqual(path);
});

it('preserves the physical fingering when descending in the next window', () => {
	const steps = exerciseSteps(board, 'triples', [first, second]);
	for (const n of steps) {
		const shape = n.descending ? second : first;
		expect(n.finger).toBe(shape?.fingers.get(n.string + '-' + n.fret));
	}
});
