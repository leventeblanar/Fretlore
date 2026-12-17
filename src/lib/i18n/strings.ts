import { Note } from 'tonal';
import type { Tuning } from '../theory/tuning.ts';

/** What the UI needs to name a string of the current tuning; the messages word it. */
export interface StringName {
	/** Pitch class of the open string as tonal spells it: 'E', 'Bb', 'F#'. */
	note: string;
	/** Counted the guitarist's way: 1 = the highest string. */
	number: number;
	lowest: boolean;
	highest: boolean;
}

/** One name per string, in tuning order (index 0 = the lowest string). */
export function stringNames(tuning: Tuning): StringName[] {
	const n = tuning.strings.length;
	return tuning.strings.map((s, i) => ({
		note: Note.pitchClass(s),
		number: n - i,
		lowest: i === 0,
		highest: i === n - 1
	}));
}
