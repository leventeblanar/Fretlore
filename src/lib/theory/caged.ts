import { pitchClass, type FretPos } from './notes.ts';
import { fretRange, type Position } from './positions.ts';
import { scaleDegrees } from './scales.ts';
import { openMidi, type Tuning } from './tuning.ts';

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

/** Steps between the A, D, G, B and E strings of standard tuning. */
const UPPER_STEPS = [5, 5, 4, 5];

/**
 * How each string of a tuning plays the CAGED shapes, or null if it cannot.
 *
 * The shapes need the A–D–G–B–E strings of standard tuning (any pitch, 5-5-4-5 semitones
 * apart). Every other string gets a "virtual" standard pitch, a fourth below the string
 * above it (E under A, B under E, F# under B) or above the one below it, and plays the
 * shape of that virtual string, `shift` frets higher where it is tuned lower:
 * - a 7-string's low B is the high B two octaves down, so it mirrors the B string;
 * - a dropped string (drop D, drop A) is the same pattern moved up by the drop.
 */
export function cagedLayout(
	tuning: Tuning
): { virtual: number[]; shift: number[]; lowE: number } | null {
	const opens = openMidi(tuning);
	let base = -1;
	for (let b = 0; b + UPPER_STEPS.length < opens.length; b++) {
		if (UPPER_STEPS.every((step, i) => (opens[b + i + 1] ?? 0) - (opens[b + i] ?? 0) === step)) {
			base = b;
		}
	}
	if (base < 0) return null;

	const virtual = [...opens];
	for (let i = base - 1; i >= 0; i--) virtual[i] = (virtual[i + 1] ?? 0) - 5;
	for (let i = base + UPPER_STEPS.length + 1; i < opens.length; i++) {
		virtual[i] = (virtual[i - 1] ?? 0) + 5;
	}
	const shift = opens.map((open, i) => {
		const d = ((((virtual[i] ?? open) - open) % 12) + 12) % 12;
		return d > 6 ? d - 12 : d;
	});
	// The (virtual) low E, a fourth under the A string: the E shape's root sits on it.
	return { virtual, shift, lowE: (opens[base] ?? 0) - 5 };
}

/** True if this tuning has the strings the CAGED shapes need (see cagedLayout). */
export function cagedFits(tuning: Tuning): boolean {
	return cagedLayout(tuning) !== null;
}

/**
 * The five CAGED shapes of a mode, in C-A-G-E-D order, each in the lowest place
 * on the neck where the whole shape fits (never cut off at the nut).
 */
export function cagedPositions(tonic: string, scale: string, tuning: Tuning): Position[] {
	const offset = MODE_OFFSET[scale];
	if (offset === undefined) throw new Error(`no CAGED shapes for ${scale}`);
	const layout = cagedLayout(tuning);
	if (!layout) throw new Error('this tuning has no CAGED shapes');
	const { virtual, shift, lowE } = layout;

	const parentPc = (pitchClass(tonic) - offset + 12) % 12;
	const root = (parentPc - (lowE % 12) + 12) % 12;

	const scalePcs = new Set(scaleDegrees(tonic, scale).map((d) => pitchClass(d.note)));

	return SHAPES.map(({ id, offset: shapeOffset }) => {
		// Window start in 0…11. A shape that would hang one fret below the nut
		// (start 11 → frets -1…2) is incomplete there, so it lives at 11–14 instead.
		const start = (((root + shapeOffset) % 12) + 12) % 12;
		const notes: FretPos[] = [];
		virtual.forEach((open, string) => {
			for (let fret = start; fret < start + WINDOW; fret++) {
				if (scalePcs.has((open + fret) % 12)) {
					notes.push({ string, fret: fret + (shift[string] ?? 0) });
				}
			}
		});
		// A string shifted down past the nut takes the whole shape an octave up.
		const lift = notes.some((n) => n.fret < 0) ? 12 : 0;
		for (const n of notes) n.fret += lift;
		return { id, name: { kind: 'shape', shape: id }, ...fretRange(notes), notes };
	});
}
