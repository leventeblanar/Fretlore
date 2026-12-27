import { Note } from 'tonal';
import { pitchClass, type FretPos } from './notes.ts';
import { scaleDegrees, scaleSymmetry } from './scales.ts';
import type { Tuning } from './tuning.ts';

/**
 * A position's name as data, worded by the UI: the n-th 3-notes-per-string pattern,
 * a CAGED shape, or an arpeggio position starting from the chord tone with this
 * interval number (1 = root, 3 = third …).
 */
export type PositionName =
	| { kind: 'pattern'; n: number }
	/** The n-th of a symmetric scale's `of` different shapes, starting on the degree `from`: 'b3'. */
	| { kind: 'symmetric'; n: number; of: number; from: string }
	| { kind: 'shape'; shape: string }
	| { kind: 'from'; interval: number }
	/** A window starting where a tone the chord leaves out would be: 'bb7'. */
	| { kind: 'grid'; label: string };

export interface Position {
	/** Stable id within its system, used in the URL: '1'…'7' or 'C', 'A', 'G', 'E', 'D'. */
	id: string;
	/** What the picker calls it (the UI words it per language); absent for ad hoc shapes. */
	name?: PositionName;
	/** Name of the recorded variant laid on it, if any: 'v1', 'Sweep'. */
	variant?: string;
	minFret: number;
	maxFret: number;
	notes: FretPos[];
}

/** Notes per string: 3 for seven-note scales, 2 for pentatonics. */
export function notesPerString(scaleSize: number): number {
	return scaleSize >= 7 ? 3 : 2;
}

/**
 * Which scales have positions with the same number of notes on every string: the five- and
 * seven-note ones, and the symmetric six- and eight-note ones (whole tone, augmented,
 * diminished), whose shape repeats along the neck. Not the chromatic scale: it has no shape.
 */
export function hasStringPatterns(tonic: string, scale: string): boolean {
	const size = scaleDegrees(tonic, scale).length;
	if (size === 5 || size === 7) return true;
	return (size === 6 || size === 8) && scaleSymmetry(tonic, scale) !== null;
}

/**
 * One position per scale degree. Position n starts on degree n on the lowest
 * string (in the first octave, frets 0–11) and climbs the scale, the same
 * number of notes on every string: the "3 notes per string" system for
 * seven-note scales and the five classic boxes for pentatonics. A symmetric scale has
 * fewer shapes than degrees (diminished 2, whole tone 1): its positions are named by shape.
 */
export function scalePositions(tonic: string, scale: string, tuning: Tuning): Position[] {
	const degrees = scaleDegrees(tonic, scale);
	const pcs = degrees.map((d) => pitchClass(d.note));
	const opens = tuning.strings.map((s) => {
		const midi = Note.midi(s);
		if (midi === null) throw new Error(`unknown open string: ${s}`);
		return midi;
	});
	const lowest = opens[0] ?? 0;
	const perString = notesPerString(pcs.length);
	const symmetry = hasStringPatterns(tonic, scale) ? scaleSymmetry(tonic, scale) : null;
	const shapes = symmetry === null ? 0 : (pcs.length * symmetry) / 12;

	return pcs.map((startPc, i) => {
		// First occurrence of the starting degree on the lowest string.
		let midi = lowest + ((startPc - (lowest % 12) + 12) % 12);
		let degree = i;
		const notes: FretPos[] = [];

		opens.forEach((open, string) => {
			for (let n = 0; n < perString; n++) {
				notes.push({ string, fret: midi - open });
				// Step to the next scale degree, upwards.
				const next = (degree + 1) % pcs.length;
				const step = ((pcs[next] ?? 0) - (pcs[degree] ?? 0) + 12) % 12;
				midi += step;
				degree = next;
			}
		});

		// Never cut a shape off at the nut: if it would need a fret below 0, use it an octave up.
		const shift = Math.min(...notes.map((n) => n.fret)) < 0 ? 12 : 0;
		for (const n of notes) n.fret += shift;
		const frets = notes.map((n) => n.fret);
		return {
			id: String(i + 1),
			name: shapes
				? { kind: 'symmetric', n: (i % shapes) + 1, of: shapes, from: degrees[i]?.interval ?? '1' }
				: { kind: 'pattern', n: i + 1 },
			minFret: Math.min(...frets),
			maxFret: Math.max(...frets),
			notes
		};
	});
}

export function fretRange(notes: readonly FretPos[]): { minFret: number; maxFret: number } {
	const frets = notes.map((n) => n.fret);
	return { minFret: Math.min(...frets), maxFret: Math.max(...frets) };
}

/** The same shape `semitones` frets higher (12 = an octave up). */
export function shiftPosition(p: Position, semitones: number): Position {
	return {
		...p,
		minFret: p.minFret + semitones,
		maxFret: p.maxFret + semitones,
		notes: p.notes.map((n) => ({ ...n, fret: n.fret + semitones }))
	};
}
