import { Interval, Scale } from 'tonal';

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
 * ('b3', '7', '#4'), relative to the major scale.
 */
export function intervalLabel(name: string): string {
	const { num, alt, empty } = Interval.get(name);
	if (empty) throw new Error(`unknown interval: ${name}`);
	const accidental = alt < 0 ? 'b'.repeat(-alt) : '#'.repeat(alt);
	return accidental + String(((num - 1) % 7) + 1);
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
