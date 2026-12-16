import { Note } from 'tonal';
import { boardPositions, pitchClass } from './notes.ts';
import { fretRange, type Position } from './positions.ts';
import { scaleDegrees } from './scales.ts';
import type { Tuning } from './tuning.ts';

/**
 * Semitones from the parent major scale's tonic up to the mode's tonic.
 * Only these scales have CAGED shapes here: the seven modes of the major scale.
 */
const MODE_OFFSET: Readonly<Record<string, number>> = {
	major: 0,
	ionian: 0,
	dorian: 2,
	phrygian: 4,
	lydian: 5,
	mixolydian: 7,
	aeolian: 9,
	minor: 9,
	locrian: 11
};

export function supportsCaged(scale: string): boolean {
	return scale in MODE_OFFSET;
}

/**
 * Each shape is a 4-fret window ("one finger per fret"), placed relative to the
 * fret of the parent major's tonic on the lowest string (the E shape's root).
 * In G major (root at fret 3): E 2–5, D 4–7, C 7–10, A 9–12, G 12–15.
 */
const SHAPES = [
	{ id: 'C', offset: 4 },
	{ id: 'A', offset: 6 },
	{ id: 'G', offset: 9 },
	{ id: 'E', offset: -1 },
	{ id: 'D', offset: 1 }
] as const;

const WINDOW = 4;

/**
 * The five CAGED shapes of a mode, in C-A-G-E-D order, each in the lowest place
 * on the neck where the whole shape fits (never cut off at the nut).
 */
export function cagedPositions(tonic: string, scale: string, tuning: Tuning): Position[] {
	const offset = MODE_OFFSET[scale];
	if (offset === undefined) throw new Error(`no CAGED shapes for ${scale}`);

	const lowestOpen = Note.midi(tuning.strings[0] ?? '');
	if (lowestOpen === null) throw new Error('unknown tuning');
	const parentPc = (pitchClass(tonic) - offset + 12) % 12;
	const root = (parentPc - (lowestOpen % 12) + 12) % 12;

	const scalePcs = new Set(scaleDegrees(tonic, scale).map((d) => pitchClass(d.note)));
	const board = boardPositions(tuning, 11 + WINDOW).filter((p) => scalePcs.has(p.pc));

	return SHAPES.map(({ id, offset: shapeOffset }) => {
		// Window start in 0…11. A shape that would hang one fret below the nut
		// (start 11 → frets -1…2) is incomplete there, so it lives at 11–14 instead.
		const start = (((root + shapeOffset) % 12) + 12) % 12;
		const end = start + WINDOW - 1;
		const notes = board
			.filter((p) => p.fret >= start && p.fret <= end)
			.map(({ string, fret }) => ({ string, fret }));
		return { id, name: { kind: 'shape', shape: id }, ...fretRange(notes), notes };
	});
}
