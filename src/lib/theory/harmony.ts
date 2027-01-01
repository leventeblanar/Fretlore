/** Chords as the theory lessons build them: stacked thirds, arpeggio orders, smooth changes, note roles. */
import { Interval } from 'tonal';
import { QUALITIES, chordOf, type Chord } from './chords.ts';
import { intervalBetween, noteAway, type IntervalInfo } from './intervals.ts';
import { pitchClass } from './notes.ts';
import { midiFrom } from './scale/steps.ts';
import type { ScaleDegree } from './scales.ts';

/** How far each tone above the root can be moved and still be a third, a fifth, a seventh. */
export const STACK_RANGES = [
	[3, 4],
	[6, 8],
	[9, 11]
] as const;

const NAMES: readonly Readonly<Record<number, string>>[] = [
	{ 3: '3m', 4: '3M' },
	{ 6: '5d', 7: '5P', 8: '5A' },
	{ 9: '7d', 10: '7m', 11: '7M' }
];

/** Semitones above the root → interval names: [3, 7, 10] → 1P 3m 5P 7m. */
export function stackIntervals(offsets: readonly number[]): string[] {
	return [
		'1P',
		...offsets.map((n, i) => {
			const name = NAMES[i]?.[n];
			if (!name) throw new Error(`not a stack of thirds: ${offsets.join('-')}`);
			return name;
		})
	];
}

/** Semitones above the root of a quality's other tones: 'm7' → [3, 7, 10]. */
export function stackOffsets(quality: string): number[] {
	const found = QUALITIES.find((q) => q.id === quality);
	if (!found) throw new Error(`unknown chord quality: ${quality}`);
	return found.intervals.slice(1).map((i) => Interval.semitones(i));
}

/** The quality with exactly these intervals; C E G Bbb is no C6, which has an A. */
export function stackQuality(offsets: readonly number[]): string | null {
	const wanted = stackIntervals(offsets).join(' ');
	return QUALITIES.find((q) => q.intervals.join(' ') === wanted)?.id ?? null;
}

/** The chord on a root, also when it has no common name (its symbol is then the root alone). */
export function stackChord(root: string, offsets: readonly number[]): Chord {
	const id = stackQuality(offsets);
	const quality = QUALITIES.find((q) => q.id === id) ?? {
		id: '',
		symbol: '',
		intervals: stackIntervals(offsets)
	};
	return chordOf(root, quality);
}

/** The thirds a chord is stacked from, bottom up. */
export function stackedThirds(chord: Chord): IntervalInfo[] {
	const notes = chord.tones.map((tone) => noteAway(`${chord.root}4`, tone.interval, 'up'));
	return notes.slice(1).map((note, i) => intervalBetween(notes[i] ?? note, note));
}

export const ARPEGGIO_ORDERS = ['up', 'down', 'updown', 'broken'] as const;
export type ArpeggioOrder = (typeof ARPEGGIO_ORDERS)[number];

/** Notes going up, put in playing order; 'broken' skips one and steps back: 1-5-3-7-5-1. */
export function arpeggioRun<T>(rising: readonly T[], order: ArpeggioOrder): T[] {
	switch (order) {
		case 'up':
			return [...rising];
		case 'down':
			return rising.toReversed();
		case 'updown':
			return [...rising, ...rising.slice(0, -1).toReversed()];
		case 'broken':
			return rising.length < 3
				? [...rising]
				: rising.slice(2).flatMap((note, i) => [rising[i] ?? note, note]);
	}
}

/** A close chord going up from the tone at `first`, its lowest note at or above `low`. */
function closeFrom(pcs: readonly number[], first: number, low: number): number[] {
	const order = [...pcs.slice(first), ...pcs.slice(0, first)];
	const notes: number[] = [];
	for (const pc of order) notes.push(midiFrom(pc, (notes.at(-1) ?? low - 1) + 1));
	return notes;
}

/**
 * Chords (pitch classes, root first) as MIDI notes that move as little as possible from one
 * to the next, each over its root in the bass.
 */
export function smoothChords(chords: readonly (readonly number[])[]): number[][] {
	let previous: number[] | null = null;
	return chords.map((pcs) => {
		const before: number[] | null = previous;
		const choices = pcs.flatMap((_, first) => [
			closeFrom(pcs, first, 48),
			closeFrom(pcs, first, 55)
		]);
		const move = (notes: readonly number[]) =>
			before
				? notes.reduce((sum, n) => sum + Math.min(...before.map((b) => Math.abs(b - n))), 0) +
					Math.abs((notes[0] ?? 0) - (before[0] ?? 0)) / 10
				: 0;
		const upper = before
			? choices.reduce((best, c) => (move(c) < move(best) ? c : best))
			: closeFrom(pcs, 0, 48);
		previous = upper;
		return [midiFrom(pcs[0] ?? 0, 36), ...upper];
	});
}

export interface NoteRole {
	name: string;
	/** 1–7 in the scale. */
	degree: number;
	/** '3' or 'b7' in the chord; null = a scale note outside it. */
	chordTone: string | null;
	/** Ascending, from the chord's root. */
	fromRoot: IntervalInfo;
}

/** What a note of the scale does over a chord; null for a note outside the scale. */
export function noteRole(pc: number, scale: readonly ScaleDegree[], chord: Chord): NoteRole | null {
	const tone = scale.find((d) => pitchClass(d.note) === pc);
	if (!tone) return null;
	const root = `${chord.root}4`;
	// Written in the octave above the root: B over C is a seventh, C over B a second.
	const above = [4, 5]
		.map((octave) => `${tone.note}${octave}`)
		.find((note) => Interval.semitones(Interval.distance(root, note)) >= 0);
	return {
		name: tone.note,
		degree: tone.degree,
		chordTone: chord.tones.find((t) => t.pc === pc)?.label ?? null,
		fromRoot: intervalBetween(root, above ?? root)
	};
}
