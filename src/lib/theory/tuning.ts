import { Note } from 'tonal';

export interface Tuning {
	/** A preset id ('standard', 'drop-d', 'seven-standard' …) or 'custom'. The UI words it. */
	name: string;
	/** Open strings from the lowest: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4']. */
	strings: readonly string[];
}

export const STANDARD: Tuning = {
	name: 'standard',
	strings: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4']
};

/** The tunings the picker offers, grouped by string count in this order. */
export const TUNING_PRESETS: readonly Tuning[] = [
	STANDARD,
	{ name: 'eb-standard', strings: ['Eb2', 'Ab2', 'Db3', 'Gb3', 'Bb3', 'Eb4'] },
	{ name: 'd-standard', strings: ['D2', 'G2', 'C3', 'F3', 'A3', 'D4'] },
	{ name: 'drop-d', strings: ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
	{ name: 'drop-c', strings: ['C2', 'G2', 'C3', 'F3', 'A3', 'D4'] },
	{ name: 'dadgad', strings: ['D2', 'A2', 'D3', 'G3', 'A3', 'D4'] },
	{ name: 'open-g', strings: ['D2', 'G2', 'D3', 'G3', 'B3', 'D4'] },
	{ name: 'open-d', strings: ['D2', 'A2', 'D3', 'F#3', 'A3', 'D4'] },
	{ name: 'seven-standard', strings: ['B1', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
	{ name: 'seven-drop-a', strings: ['A1', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
	{ name: 'eight-standard', strings: ['F#1', 'B1', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
	{ name: 'eight-drop-e', strings: ['E1', 'B1', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'] }
];

export const MIN_STRINGS = 6;
export const MAX_STRINGS = 8;
/** Lowest and highest open string the editor allows: E1 … G4. */
export const LOWEST_OPEN = 28;
export const HIGHEST_OPEN = 67;

/** The open string as MIDI: openMidi(STANDARD)[0] === 40. */
export function openMidi(tuning: Tuning): number[] {
	return tuning.strings.map((s) => {
		const midi = Note.midi(s);
		if (midi === null) throw new Error(`unknown open string: ${s}`);
		return midi;
	});
}

/**
 * A playable tuning for this app: 6–8 strings, each a known note within E1–G4,
 * no two strings on the same pitch (the arpeggio engine does not take courses).
 */
export function isValidTuning(strings: readonly string[]): boolean {
	if (strings.length < MIN_STRINGS || strings.length > MAX_STRINGS) return false;
	const midis = strings.map((s) => Note.midi(s));
	if (midis.some((m) => m === null || m < LOWEST_OPEN || m > HIGHEST_OPEN)) return false;
	return new Set(midis).size === midis.length;
}

/** Same open pitches (Eb and D# count as one). */
export function sameTuning(a: Tuning, b: Tuning): boolean {
	const x = openMidi(a);
	const y = openMidi(b);
	return x.length === y.length && x.every((m, i) => m === y[i]);
}

/** The preset with these open pitches, else a 'custom' tuning that keeps the given spelling. */
export function tuningOf(strings: readonly string[]): Tuning {
	const custom: Tuning = { name: 'custom', strings: [...strings] };
	return TUNING_PRESETS.find((p) => sameTuning(p, custom)) ?? custom;
}

/**
 * URL form: the open strings from the lowest, '-' between them and 's' for a sharp:
 * 'B1-E2-A2-D3-G3-B3-E4', 'D2-A2-D3-Fs3-A3-D4'.
 */
export function formatTuning(tuning: Tuning): string {
	return tuning.strings.map((s) => s.replace('#', 's')).join('-');
}

/** Reads formatTuning's output back; null if it is not a valid tuning. */
export function parseTuning(text: string | null | undefined): Tuning | null {
	if (!text) return null;
	const strings = text.split('-').map((s) => {
		const m = s.match(/^([A-Ga-g])(s|#|b)?(\d)$/);
		if (!m) return '';
		const accidental = m[2] === 's' ? '#' : (m[2] ?? '');
		return `${(m[1] ?? '').toUpperCase()}${accidental}${m[3]}`;
	});
	return isValidTuning(strings) ? tuningOf(strings) : null;
}

/** One string `semitones` higher or lower; null if that leaves the allowed range or doubles a string. */
export function retune(tuning: Tuning, string: number, semitones: number): Tuning | null {
	const midis = openMidi(tuning);
	const now = midis[string];
	if (now === undefined) return null;
	const next = now + semitones;
	const strings = tuning.strings.map((s, i) => (i === string ? Note.fromMidiSharps(next) : s));
	return isValidTuning(strings) ? tuningOf(strings) : null;
}

/** A lower string added under the lowest (a fourth down, as on 7- and 8-string guitars). */
export function addLowString(tuning: Tuning): Tuning | null {
	const lowest = openMidi(tuning)[0];
	if (lowest === undefined) return null;
	const strings = [Note.fromMidiSharps(lowest - 5), ...tuning.strings];
	return isValidTuning(strings) ? tuningOf(strings) : null;
}

/** The tuning without its lowest string. */
export function removeLowString(tuning: Tuning): Tuning | null {
	const strings = tuning.strings.slice(1);
	return isValidTuning(strings) ? tuningOf(strings) : null;
}
