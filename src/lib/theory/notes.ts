import { Note } from 'tonal';
import type { Tuning } from './tuning.ts';

/** 0 = C … 11 = B. */
export type PitchClass = number;

export interface FretPos {
	/** 0 = lowest string. */
	string: number;
	/** 0 = open string. */
	fret: number;
}

export interface BoardPos extends FretPos {
	pc: PitchClass;
	/** MIDI number, e.g. 40 for the open low E. */
	midi: number;
}

/** Pitch class of a note name: pitchClass('G#') === 8, pitchClass('Ab3') === 8. */
export function pitchClass(note: string): PitchClass {
	const chroma = Note.chroma(note);
	if (chroma === undefined || Number.isNaN(chroma)) throw new Error(`unknown note: ${note}`);
	return chroma;
}

/** Every position on the board from fret 0 to maxFret, string by string. */
export function boardPositions(tuning: Tuning, maxFret: number): BoardPos[] {
	return tuning.strings.flatMap((open, string) => {
		const base = Note.midi(open);
		if (base === null) throw new Error(`unknown open string: ${open}`);
		return Array.from({ length: maxFret + 1 }, (_, fret) => ({
			string,
			fret,
			midi: base + fret,
			pc: (base + fret) % 12
		}));
	});
}

/** MIDI number of a fretted note: midiAt(STANDARD, { string: 0, fret: 3 }) === 43 (G2). */
export function midiAt(tuning: Tuning, pos: FretPos): number {
	const open = Note.midi(tuning.strings[pos.string] ?? '');
	if (open === null) throw new Error(`no string ${pos.string}`);
	return open + pos.fret;
}
