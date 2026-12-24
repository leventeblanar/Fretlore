/**
 * A random diatonic progression that can be played straight away: chords that follow the
 * usual functional moves, each one lasting whole bars of the metronome's meter, played as
 * arpeggio runs that stay near the chord before.
 */
import type { Position } from './positions.ts';
import {
	NOTE_TICKS,
	TICKS_PER_BEAT,
	inStringRange,
	positionsOnNeck,
	routeOnStrings,
	runNotes,
	type NoteValue,
	type RunDirection,
	type StringRange
} from './progressions.ts';

/** A number in [0, 1): Math.random, or a seeded generator in tests. */
export type Random = () => number;

/** Seventh chords: never, now and then (the V most often), or every chord. */
export type SeventhsMode = 'none' | 'some' | 'all';

/**
 * How much the arpeggios change from chord to chord: not at all (every string, up and down,
 * the nearest position), a little (the strings mostly stay, the position and direction
 * move), or a lot (strings, position, direction and note value all move).
 */
export type Variation = 'none' | 'some' | 'lots';

export interface GeneratorOptions {
	/** Number of chords, at least 1. */
	chords: number;
	/** Quarter notes per bar: the metronome's meter (1–4). */
	beats: number;
	sevenths: SeventhsMode;
	variation: Variation;
	/** Strings of the tuning. */
	stringCount: number;
	maxFret: number;
	/** The arpeggio positions of the chord on a scale degree (1–7). */
	positions: (degree: number, seventh: boolean) => readonly Position[];
	/** Fret the first chord's position starts near. */
	anchor: number;
}

/** What the user chooses; the rest of the options come from the page. */
export type GenerateRequest = Pick<GeneratorOptions, 'chords' | 'sevenths' | 'variation'>;

export interface GeneratedChord {
	degree: number;
	seventh: boolean;
	count: number;
	value: NoteValue;
	/** null = every string. */
	strings: StringRange | null;
	/** minFret of the chord's position. */
	fret: number | null;
	direction: RunDirection;
}

type Weighted<T> = readonly (readonly [T, number])[];

function pick<T>(random: Random, options: Weighted<T>): T {
	const total = options.reduce((sum, [, w]) => sum + w, 0);
	let r = random() * total;
	for (const [value, w] of options) {
		r -= w;
		if (r < 0) return value;
	}
	return options[options.length - 1]![0];
}

const pickOne = <T>(random: Random, list: readonly T[]): T =>
	list[Math.floor(random() * list.length)]!;

/**
 * Where each degree tends to go next, by harmonic function: tonic (I, vi, iii) to
 * subdominant (IV, ii) to dominant (V, vii°) and back. No chord follows itself.
 */
const NEXT: Readonly<Record<number, Weighted<number>>> = {
	1: [
		[4, 3],
		[5, 3],
		[6, 3],
		[2, 2],
		[3, 1]
	],
	2: [
		[5, 5],
		[4, 1],
		[7, 1]
	],
	3: [
		[6, 3],
		[4, 2]
	],
	4: [
		[5, 3],
		[1, 2],
		[2, 2],
		[6, 1],
		[7, 1]
	],
	5: [
		[1, 4],
		[6, 3],
		[4, 1]
	],
	6: [
		[4, 3],
		[2, 3],
		[5, 2],
		[3, 1]
	],
	7: [
		[1, 3],
		[3, 1]
	]
};

/** Chords a looping progression may end on: they lead back to the I it starts on. */
const LAST = [4, 5];

/**
 * The degrees of a progression of `n` chords: it starts on I, moves along NEXT and ends
 * on IV or V, so it turns round to the I again when it loops.
 */
export function generateDegrees(n: number, random: Random): number[] {
	if (n <= 1) return [1];
	for (let attempt = 0; attempt < 500; attempt++) {
		const degrees = [1];
		while (degrees.length < n) degrees.push(pick(random, NEXT[degrees.at(-1)!]!));
		if (LAST.includes(degrees.at(-1)!)) return degrees;
	}
	// Practically unreachable: I, then IV–V pairs.
	return Array.from({ length: n }, (_, i) => (i === 0 ? 1 : (n - i) % 2 ? 5 : 4));
}

/** Beats one chord lasts: one bar, or two of the short 2/4 bar; 1/4 has no bar, so four beats. */
export function chordBeats(beats: number): number {
	return beats >= 3 ? beats : 4;
}

const VALUES: Weighted<NoteValue> = [
	['eighth', 4],
	['triplet', 2],
	['sixteenth', 2],
	['quarter', 1]
];

/** Notes of `value` that fill `beats` exactly. */
export const notesIn = (beats: number, value: NoteValue): number =>
	(beats * TICKS_PER_BEAT) / NOTE_TICKS[value];

/**
 * The string ranges the arpeggios move between, as guitarists count (1 = highest): every
 * string, then five, four and three neighbouring strings among the six highest.
 */
export function stringRanges(stringCount: number): (StringRange | null)[] {
	const out: (StringRange | null)[] = [null];
	for (const size of [5, 4, 3]) {
		for (let high = 1; high + size - 1 <= Math.min(6, stringCount); high++) {
			out.push({ high, low: high + size - 1 });
		}
	}
	return out;
}

const sameRange = (a: StringRange | null, b: StringRange | null) =>
	a === b || (!!a && !!b && a.high === b.high && a.low === b.low);

/** How likely the next chord keeps the strings of the one before. */
const KEEP_STRINGS: Record<Exclude<Variation, 'none'>, number> = { some: 0.6, lots: 0.25 };

/** Fewest notes a run's route should have: a full triad. */
const MIN_ROUTE = 3;

/** Frets the hand may move from one chord's position to the next. */
const REACH = 3;

/**
 * A random progression: degrees and sevenths, a whole number of bars per chord, and a
 * run on each chord whose position stays within reach of the one before. With variation,
 * the strings, the position and the direction change from chord to chord, and a run starts
 * where the one before ended: after a run that ends high, the next one goes down.
 */
export function generateProgression(options: GeneratorOptions, random: Random): GeneratedChord[] {
	const { variation, stringCount, maxFret } = options;
	const span = chordBeats(options.beats);
	const baseValue = pick(random, VALUES);
	const ranges = stringRanges(stringCount);

	let anchor = options.anchor;
	let strings: StringRange | null = null;
	let endsHigh: boolean | null = null;

	return generateDegrees(Math.max(1, options.chords), random).map((degree) => {
		const seventh =
			options.sevenths === 'all' ||
			(options.sevenths === 'some' && random() < (degree === 5 ? 0.6 : 0.3));
		const value = variation === 'lots' && random() < 0.3 ? pick(random, VALUES) : baseValue;
		const count = notesIn(span, value);

		const onNeck = positionsOnNeck(options.positions(degree, seventh), maxFret);
		const byDistance = [...onNeck].sort(
			(a, b) => Math.abs(a.minFret - anchor) - Math.abs(b.minFret - anchor)
		);
		const nearest = byDistance[0];
		const near = byDistance.filter((p) => Math.abs(p.minFret - anchor) <= REACH);
		const position = variation === 'none' || !near.length ? nearest : pickOne(random, near);

		let direction: RunDirection = 'updown';
		if (position && variation !== 'none') {
			const fits = (r: StringRange | null) =>
				position.notes.filter((n) => inStringRange(n.string, stringCount, r)).length >= MIN_ROUTE;
			const keep = random() < KEEP_STRINGS[variation] && fits(strings);
			if (!keep) {
				const others = ranges.filter((r) => !sameRange(r, strings) && fits(r));
				strings = others.length ? pickOne(random, others) : null;
			}
			direction =
				endsHigh === null
					? pick(random, [
							['updown', 2],
							['up', 1],
							['downup', 1],
							['down', 1]
						])
					: endsHigh
						? pick(random, [
								['downup', 2],
								['down', 1]
							])
						: pick(random, [
								['updown', 2],
								['up', 1]
							]);
			const route = routeOnStrings(position.notes, stringCount, strings);
			const last = runNotes(
				route.map((_, i) => i),
				count,
				direction
			).at(-1)!;
			endsHigh = last >= (route.length - 1) / 2;
		}
		if (position) anchor = position.minFret;

		return {
			degree,
			seventh,
			count,
			value,
			strings: variation === 'none' ? null : strings,
			fret: position?.minFret ?? null,
			direction
		};
	});
}
