import { Note } from 'tonal';
import { STANDARD, type Tuning } from '../tuning.ts';

export interface Instrument {
	tuning: Tuning;
	/** Highest fret, 12–36. */
	frets: number;
	/** Nut to bridge, for the physical hand span. 648 mm = 25.5". */
	scaleLengthMm: number;
}

export const GUITAR: Instrument = { tuning: STANDARD, frets: 24, scaleLengthMm: 648 };

export interface InstrumentInfo {
	instrument: Instrument;
	/** MIDI of each open string, in tuning order. */
	opens: number[];
	/** String indices from the lowest-pitched open string up. */
	order: number[];
	/** rank[string] = place of the string in `order`. */
	rank: number[];
	/**
	 * Index of the lowest of six consecutive strings tuned like standard guitar
	 * (fourths and a major third: 5-5-5-4-5), the highest such run; null if none.
	 * CAGED shapes exist only there.
	 */
	standardBase: number | null;
}

const STANDARD_STEPS = [5, 5, 5, 4, 5];

/** Checks the instrument and derives what the engine needs. Throws on an invalid one. */
export function analyzeInstrument(instrument: Instrument): InstrumentInfo {
	const { tuning, frets, scaleLengthMm } = instrument;
	if (tuning.strings.length < 3 || tuning.strings.length > 12)
		throw new Error('an instrument needs 3–12 strings');
	if (!Number.isInteger(frets) || frets < 12 || frets > 36)
		throw new Error(`fret count must be 12–36, not ${frets}`);
	if (!(scaleLengthMm > 0)) throw new Error('scale length must be positive');
	const opens = tuning.strings.map((s) => {
		const midi = Note.midi(s);
		if (midi === null) throw new Error(`unknown open string: ${s}`);
		return midi;
	});
	if (new Set(opens).size !== opens.length)
		throw new Error('strings tuned to the same pitch (courses) are not supported');

	const order = opens.map((_, i) => i).sort((a, b) => (opens[a] ?? 0) - (opens[b] ?? 0) || a - b);
	const rank: number[] = [];
	order.forEach((s, r) => (rank[s] = r));

	let standardBase: number | null = null;
	for (let s = 0; s + 5 < opens.length; s++) {
		const fits = STANDARD_STEPS.every(
			(step, i) => (opens[s + i + 1] ?? 0) - (opens[s + i] ?? 0) === step
		);
		if (fits) standardBase = s;
	}
	return { instrument, opens, order, rank, standardBase };
}

/** Distance of a fret from the nut in millimetres (fret 0 = the nut). */
export function fretDistance(fret: number, scaleLengthMm: number): number {
	return scaleLengthMm * (1 - 2 ** (-fret / 12));
}

/** Width of the frets from..to (inclusive, from ≥ 1): from the fret wire behind `from` to the one under `to`. */
export function spanMm(from: number, to: number, scaleLengthMm: number): number {
	return fretDistance(to, scaleLengthMm) - fretDistance(Math.max(0, from - 1), scaleLengthMm);
}
