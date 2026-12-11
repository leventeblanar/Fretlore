import { Interval, Scale } from 'tonal';
import { boardPositions, pitchClass, type BoardPos } from './notes.ts';
import type { Tuning } from './tuning.ts';

export interface ScaleDegree {
	/** 1-based scale degree. */
	degree: number;
	/** Note name spelled for this scale, e.g. 'G#' in A harmonic minor. */
	note: string;
	/** Interval from the tonic in guitarist notation: '1', 'b3', '#4', 'bb7'. */
	interval: string;
}

/**
 * Converts a tonal interval ('3m', '7M', '4A') into the label guitarists use
 * ('b3', '7', '#4'), relative to the major scale. With `compound`, chord
 * extensions keep their number: '9m' → 'b9' instead of 'b2'.
 */
export function intervalLabel(name: string, compound = false): string {
	const { num, alt, empty } = Interval.get(name);
	if (empty) throw new Error(`unknown interval: ${name}`);
	const accidental = alt < 0 ? 'b'.repeat(-alt) : '#'.repeat(alt);
	// Scales fold everything into one octave; chords keep 9, 11 and 13.
	return accidental + String(compound ? num : ((num - 1) % 7) + 1);
}

/** The degrees of a scale, e.g. scaleDegrees('A', 'harmonic minor'). */
export function scaleDegrees(tonic: string, scale: string): ScaleDegree[] {
	const s = Scale.get(`${tonic} ${scale}`);
	if (s.empty) throw new Error(`unknown scale: ${tonic} ${scale}`);
	return s.notes.map((note, i) => ({
		degree: i + 1,
		note,
		interval: intervalLabel(s.intervals[i] ?? '1P')
	}));
}

export interface BoardNote extends BoardPos {
	/** Spelled for the scale: 'G#' in A harmonic minor, never 'Ab'. */
	name: string;
	/** Guitarist interval label from the tonic: '1', 'b3', '7'. */
	interval: string;
	degree: number;
}

/** Every position on the board that belongs to the scale, with its name, interval and degree. */
export function scaleOnBoard(
	tonic: string,
	scale: string,
	tuning: Tuning,
	maxFret: number
): BoardNote[] {
	const byPc = new Map(scaleDegrees(tonic, scale).map((d) => [pitchClass(d.note), d]));
	return boardPositions(tuning, maxFret).flatMap((pos) => {
		const d = byPc.get(pos.pc);
		return d ? [{ ...pos, name: d.note, interval: d.interval, degree: d.degree }] : [];
	});
}

/** Which color family an interval belongs to; the same on every page. */
export type IntervalFamily = 'root' | 'third' | 'seventh' | 'other';

export function intervalFamily(interval: string): IntervalFamily {
	const number = interval.replace(/^[b#]+/, '');
	if (number === '1') return 'root';
	if (number === '3') return 'third';
	if (number === '7') return 'seventh';
	return 'other';
}

const SPELLINGS: readonly (readonly string[])[] = [
	['C'],
	['C#', 'Db'],
	['D'],
	['D#', 'Eb'],
	['E'],
	['F'],
	['F#', 'Gb'],
	['G'],
	['G#', 'Ab'],
	['A'],
	['A#', 'Bb'],
	['B']
];

function accidentals(tonic: string, scale: string): number {
	return Scale.get(`${tonic} ${scale}`).notes.join('').replace(/[^#b]/g, '').length;
}

/**
 * How to spell the tonic of a pitch class for a scale: the spelling with fewer
 * sharps and flats in the scale wins (Db major, but C# minor). Ties go to sharps.
 */
export function tonicName(pc: number, scale: string): string {
	const options = SPELLINGS[((pc % 12) + 12) % 12] ?? ['C'];
	return options.reduce((best, name) =>
		accidentals(name, scale) < accidentals(best, scale) ? name : best
	);
}
