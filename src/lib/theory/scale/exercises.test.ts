import { it, expect } from 'vitest';
import { SCALES } from '../../catalog.ts';
import { scaleDegrees, scaleOnBoard, tonicName } from '../scales.ts';
import { STANDARD, TUNING_PRESETS } from '../tuning.ts';
import { scaleWindow } from './windows.ts';
import { octavePath, exerciseSteps, nearbyWindow, nineNotePath } from './exercises.ts';

const board = scaleOnBoard('A', 'minor blues', STANDARD, 24);
const window = scaleWindow(board, STANDARD, 24, 5, 'index');
const path = octavePath(board, 6, window);

it('plays the A blues octave once in each direction without repeating the peak', () => {
	const steps = exerciseSteps(path, 'octave', window?.fingers);
	expect(steps.map((s) => s.name)).toEqual([
		'A',
		'C',
		'D',
		'D#',
		'E',
		'G',
		'A',
		'G',
		'E',
		'D#',
		'D',
		'C',
		'A'
	]);
	expect(steps.map((s) => s.midi)).toEqual([45, 48, 50, 51, 52, 55, 57, 55, 52, 51, 50, 48, 45]);
	expect(steps[3]).toMatchObject({ string: 1, fret: 6, finger: 1, beats: 1 });
});
it('rolls complete overlapping groups only', () => {
	expect(exerciseSteps(path, 'triples').map((n) => n.degree)).toEqual([
		1, 2, 3, 2, 3, 4, 3, 4, 5, 4, 5, 6, 5, 6, 1
	]);
	expect(exerciseSteps(path, 'quads').map((n) => n.degree)).toEqual([
		1, 2, 3, 4, 2, 3, 4, 5, 3, 4, 5, 6, 4, 5, 6, 1
	]);
});
it('never fills a missing degree with a note outside the selection', () => {
	if (!window) throw new Error('missing window');
	const partial = { ...window, notes: window.notes.filter((n) => n.degree !== 4) };
	expect(octavePath(board, 6, partial)).toEqual([]);
	expect(nearbyWindow(board, 6, STANDARD, 24, 5)).toBe(5);
	expect(
		nearbyWindow(
			board.filter((n) => n.degree !== 4),
			6,
			STANDARD,
			24,
			5
		)
	).toBeUndefined();
});
it('chooses a nearby fingering when more than one string plays the same pitch', () => {
	const duplicate = board.find((n) => n.midi === 50 && n.string === 0);
	if (!duplicate) throw new Error('missing alternative');
	expect(octavePath([duplicate, ...path], 6, null)).toEqual(path);
});
it('finds a complete ordered octave for every catalog entry and preset on the full board', () => {
	for (const scale of SCALES)
		for (const tuning of TUNING_PRESETS)
			for (let pc = 0; pc < 12; pc++) {
				const tonic = tonicName(pc, scale);
				const size = scaleDegrees(tonic, scale).length;
				const notes = octavePath(scaleOnBoard(tonic, scale, tuning, 22), size, null);
				expect(notes.length).toBe(size + 1);
				expect(
					notes.every((n, i) => n.degree === (i % size) + 1 && n.midi > (notes[i - 1]?.midi ?? 0))
				).toBe(true);
				expect((notes.at(-1)?.midi ?? 0) - (notes[0]?.midi ?? 0)).toBe(12);
			}
});

it('plays only perfect fourths and skips exactly one scale degree', () => {
	const notes = octavePath(scaleOnBoard('C', 'major', STANDARD, 24), 7, null);
	expect(exerciseSteps(notes, 'fourths').map((n) => n.name)).toEqual([
		'C',
		'F',
		'D',
		'G',
		'E',
		'A',
		'G',
		'C'
	]);
	expect(exerciseSteps(notes, 'skips').map((n) => n.name)).toEqual([
		'C',
		'E',
		'D',
		'F',
		'E',
		'G',
		'F',
		'A',
		'G',
		'B',
		'A',
		'C'
	]);
});
it('keeps a nine-note run on three adjacent strings and returns without doubling the top', () => {
	const notes = scaleOnBoard('C', 'major', STANDARD, 22);
	const run = nineNotePath(notes, 7, null);
	expect(run).toHaveLength(9);
	const first = run[0]?.string ?? -1;
	expect(run.map((n) => n.string - first)).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2]);
	expect(run.every((n, i) => i === 0 || n.degree === ((run[i - 1]?.degree ?? 0) % 7) + 1)).toBe(
		true
	);
	expect(exerciseSteps(run, 'nine')).toHaveLength(17);
	expect(
		nineNotePath(
			notes.filter((n) => n.string < 2),
			7,
			null
		)
	).toHaveLength(0);
});
