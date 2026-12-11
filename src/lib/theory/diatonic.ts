import { Interval } from 'tonal';
import { QUALITIES, buildChord, type Chord } from './chords.ts';
import { scaleDegrees } from './scales.ts';

export interface DiatonicChord {
	/** 1–7. */
	degree: number;
	/** Roman numeral with its quality mark: 'i', 'ii°', 'III+', 'V7', 'viiø7'. */
	numeral: string;
	chord: Chord;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

/** What follows the numeral, by quality id. Minor qualities also lower the numeral's case. */
const MARK: Readonly<Record<string, string>> = {
	maj: '',
	m: '',
	dim: '°',
	aug: '+',
	'7': '7',
	maj7: 'maj7',
	m7: '7',
	mMaj7: '(maj7)',
	m7b5: 'ø7',
	dim7: '°7',
	'maj7#5': '+maj7'
};

/**
 * The chords built on each degree of a seven-note scale by stacking the scale's own
 * thirds: triads, or seventh chords with `sevenths`. A harmonic minor:
 * i, ii°, III+, iv, V, VI, vii° — or Am(maj7), Bm7b5, Cmaj7#5, Dm7, E7, Fmaj7, G#dim7.
 */
export function diatonicChords(tonic: string, scale: string, sevenths: boolean): DiatonicChord[] {
	const notes = scaleDegrees(tonic, scale).map((d) => d.note);
	if (notes.length !== 7) throw new Error(`not a seven-note scale: ${tonic} ${scale}`);
	const size = sevenths ? 4 : 3;

	return notes.map((root, i) => {
		const stack = Array.from({ length: size }, (_, k) => notes[(i + 2 * k) % 7] ?? root);
		const intervals = stack.map((n) => Interval.distance(root, n));
		const quality = QUALITIES.find(
			(q) => q.intervals.length === size && q.intervals.every((iv, k) => iv === intervals[k])
		);
		if (!quality) throw new Error(`no chord quality for ${stack.join(' ')}`);
		const roman = ROMAN[i] ?? '';
		const minor = quality.intervals.includes('3m');
		return {
			degree: i + 1,
			numeral: `${minor ? roman.toLowerCase() : roman}${MARK[quality.id] ?? ''}`,
			chord: buildChord(root, quality.id)
		};
	});
}

/** Scales diatonicChords() works on: the seven-note ones. */
export function hasSevenNotes(tonic: string, scale: string): boolean {
	return scaleDegrees(tonic, scale).length === 7;
}
