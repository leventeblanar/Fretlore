import { expect, it } from 'vitest';
import { SCALES } from '../../catalog.ts';
import { pitchClass } from '../notes.ts';
import { scaleDegrees, scaleOnBoard, tonicName } from '../scales.ts';
import { STANDARD, TUNING_PRESETS } from '../tuning.ts';
import { scaleWindow, windowLayout } from './windows.ts';

it('keeps the eight source formulas in all keys', () => {
	const expected: Record<string, string> = {
		'dominant ninth pentatonic': '1 2 3 5 b7',
		'major ninth pentatonic': '1 2 3 5 7',
		'minor blues': '1 b3 4 #4 5 b7',
		'phrygian dominant': '1 b2 3 4 5 b6 b7',
		'whole tone': '1 2 3 #4 #5 b7',
		'half whole diminished': '1 b2 #2 3 #4 5 6 b7',
		'whole half diminished': '1 2 b3 4 b5 #5 6 7',
		chromatic: '1 b2 2 b3 3 4 b5 5 b6 6 b7 7'
	};
	for (const [scale, formula] of Object.entries(expected)) {
		expect(SCALES).toContain(scale);
		for (let pc = 0; pc < 12; pc++) {
			const degrees = scaleDegrees(tonicName(pc, scale), scale);
			expect(degrees.map((d) => d.interval).join(' ')).toBe(formula);
			const offsets = degrees.map((d) => (pitchClass(d.note) - pc + 12) % 12);
			expect(offsets).toEqual([...new Set(offsets)].sort((a, b) => a - b));
		}
	}
});

// One case per tuning: the same coverage without one test running for ten seconds.
it.each(TUNING_PRESETS)(
	'covers every board point including open strings and the final fret: $name',
	(tuning) => {
		for (const scale of SCALES)
			for (let pc = 0; pc < 12; pc++)
				for (const frets of [22, 24]) {
					const board = scaleOnBoard(tonicName(pc, scale), scale, tuning, frets);
					const covered = new Set();
					for (let start = 0; start <= frets - 4; start++) {
						const window = scaleWindow(board, tuning, frets, start, 'index');
						for (const n of window?.notes ?? []) {
							if (n.fret < start || n.fret > start + 4) throw new Error('outside window');
							covered.add(n);
						}
					}
					expect(covered.size).toBe(board.length);
				}
	},
	15000
);

it('refilters A blues at each start and assigns fingers to physical positions', () => {
	const board = scaleOnBoard('A', 'minor blues', STANDARD, 24);
	const first = scaleWindow(board, STANDARD, 24, 5, 'index');
	expect(first?.notes.slice(0, 7).map((n) => n.name)).toEqual(['A', 'C', 'D', 'D#', 'E', 'G', 'A']);
	expect(first?.fingers.get('1-6')).toBe(1);
	expect(scaleWindow(board, STANDARD, 24, 5, 'little')?.fingers.get('1-6')).toBe(2);
	expect(scaleWindow(board, STANDARD, 24, 6, 'index')?.notes[0]?.name).toBe('C');
	expect(
		scaleWindow(board, STANDARD, 24, 5, 'index-shift')?.notes.some(
			(n) => n.string === 5 && n.fret === 5
		)
	).toBe(false);
	expect(scaleWindow(board, STANDARD, 24, 20, 'little-shift')).toBeNull();
	expect(scaleWindow(board, STANDARD, 24, 0, 'index')?.fingers.get('0-0')).toBe(0);
	expect(
		windowLayout({ ...STANDARD, strings: ['D2', ...STANDARD.strings.slice(1)] }, 22, 'little-shift')
			.shift
	).toBe(false);
});
