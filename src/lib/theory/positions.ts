import { Note } from 'tonal';
import { pitchClass, type FretPos } from './notes.ts';
import { scaleDegrees } from './scales.ts';
import type { Tuning } from './tuning.ts';

export interface Position {
	/** 1-based: position n starts on scale degree n on the lowest string. */
	index: number;
	minFret: number;
	maxFret: number;
	notes: FretPos[];
}

/** Notes per string: 3 for seven-note scales, 2 for pentatonics. */
export function notesPerString(scaleSize: number): number {
	return scaleSize >= 7 ? 3 : 2;
}

/**
 * One position per scale degree. Position n starts on degree n on the lowest
 * string (in the first octave, frets 0–11) and climbs the scale, the same
 * number of notes on every string: the "3 notes per string" system for
 * seven-note scales and the five classic boxes for pentatonics.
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

		const frets = notes.map((n) => n.fret);
		return {
			index: i + 1,
			minFret: Math.min(...frets),
			maxFret: Math.max(...frets),
			notes
		};
	});
}
