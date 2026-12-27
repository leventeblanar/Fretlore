/**
 * A random diatonic progression that can be played straight away: chords that follow the
 * usual functional moves, each one lasting whole bars of the metronome's meter, played as
 * arpeggio runs that pick up on the string where the chord before left off.
 */
import type { FretPos } from './notes.ts';
import type { Position } from './positions.ts';
import {
	NOTE_TICKS,
	TICKS_PER_BEAT,
	inStringRange,
	positionsOnNeck,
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

/**
 * Where each degree tends to go next, by harmonic function: tonic (I, vi, iii) to
 * subdominant (IV, ii) to dominant (V, vii°) and back. A chord may also stay for another
 * block (REPEAT), played in another position.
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

/** Weight of a chord staying for the next block; never three blocks in a row. */
const REPEAT = 1.5;

/** Chords a looping progression may end on: they lead back to the I it starts on. */
const LAST = [4, 5];

/**
 * The degrees of a progression of `n` chords: it starts on I, moves along NEXT (or stays
 * for one more block) and ends on IV or V, so it turns round to the I again when it loops.
 */
export function generateDegrees(n: number, random: Random): number[] {
	if (n <= 1) return [1];
	for (let attempt = 0; attempt < 500; attempt++) {
		const degrees = [1];
		while (degrees.length < n) {
			const last = degrees.at(-1)!;
			const stayed = degrees.length >= 2 && degrees.at(-2) === last;
			degrees.push(pick(random, [...NEXT[last]!, ...(stayed ? [] : [[last, REPEAT] as const])]));
		}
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
	['eighthTriplet', 2],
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

/**
 * How likely a string range is by its highest string: sweep runs mostly live on the thinnest
 * strings, so a range from string 1 comes first and the inner ones are an occasional change.
 */
const FROM_STRING: Readonly<Record<number, number>> = { 1: 10, 2: 2, 3: 1, 4: 1 };
/** Every string: a full run, less often than the ones on the thinnest strings. */
const ALL_STRINGS = 5;

const rangeWeight = (range: StringRange | null) =>
	range ? (FROM_STRING[range.high] ?? 1) : ALL_STRINGS;

/**
 * Weight of a run that ends on string 2: no range on the thinnest strings starts there, so
 * the next run would have to move to the inner strings to pick up from it.
 */
const DEAD_END = 0.25;

/** How much more likely, with some variation, the next chord keeps the strings. */
const KEEP_STRINGS = 4;

/** Fewest notes a run's route should have: a full triad. */
const MIN_ROUTE = 3;

/**
 * Frets the hand may slide from one chord's position to the next: a real shift, but not
 * across the neck. Closer positions are still more likely.
 */
const MAX_SHIFT = 7;

const DIRECTIONS: readonly RunDirection[] = ['updown', 'up', 'downup', 'down'];

/** The note a run starts on: the lowest of its route going up, the highest going down. */
const firstNote = (route: readonly FretPos[], direction: RunDirection) =>
	direction === 'up' || direction === 'updown' ? route[0]! : route.at(-1)!;

interface Run {
	position: Position;
	strings: StringRange | null;
	direction: RunDirection;
	route: FretPos[];
}

/**
 * A random progression: degrees and sevenths, a whole number of bars per chord, and a
 * run on each chord. A chord that stays for another block moves to another position.
 * Without variation every chord runs up and down on every string in the position nearest
 * the one before. With variation the strings, the position (up to MAX_SHIFT frets away) and
 * the direction change, and each run starts on the string where the one before ended,
 * near the fret it ended on. The thinnest strings are preferred (rangeWeight).
 */
export function generateProgression(options: GeneratorOptions, random: Random): GeneratedChord[] {
	const { variation, stringCount, maxFret } = options;
	const span = chordBeats(options.beats);
	const baseValue = pick(random, VALUES);
	const ranges = stringRanges(stringCount);

	let anchor = options.anchor;
	let previous: { degree: number; fret: number | null; strings: StringRange | null } | null = null;
	let end: FretPos | null = null;

	return generateDegrees(Math.max(1, options.chords), random).map((degree) => {
		const seventh =
			options.sevenths === 'all' ||
			(options.sevenths === 'some' && random() < (degree === 5 ? 0.6 : 0.3));
		const value = variation === 'lots' && random() < 0.3 ? pick(random, VALUES) : baseValue;
		const count = notesIn(span, value);

		const onNeck = positionsOnNeck(options.positions(degree, seventh), maxFret);
		// The same chord again: somewhere else on the neck, if it has anywhere else.
		const repeated = previous?.degree === degree;
		const others = onNeck.filter((p) => !repeated || p.minFret !== previous?.fret);
		const candidates = others.length ? others : onNeck;
		const distance = (p: Position) => Math.abs(p.minFret - anchor);
		const nearest = [...candidates].sort((a, b) => distance(a) - distance(b))[0];

		let run: Run | null = null;
		if (variation === 'none') {
			if (nearest) run = { position: nearest, strings: null, direction: 'updown', route: [] };
		} else {
			const reach = Math.max(MAX_SHIFT, nearest ? distance(nearest) : 0);
			const runs: Run[] = [];
			for (const position of candidates.filter((p) => distance(p) <= reach)) {
				for (const strings of ranges) {
					const route = position.notes.filter((n) => inStringRange(n.string, stringCount, strings));
					if (route.length < MIN_ROUTE) continue;
					for (const direction of DIRECTIONS) runs.push({ position, strings, direction, route });
				}
			}
			// Pick up on the string where the last run ended, or as near to it as the chord allows.
			const gap = (r: Run) =>
				end ? Math.abs(firstNote(r.route, r.direction).string - end.string) : 0;
			const best = Math.min(...runs.map(gap));
			const fitting = runs.filter((r) => gap(r) === best);
			if (fitting.length) {
				run = pick(
					random,
					fitting.map((r) => {
						const slide = end ? Math.abs(firstNote(r.route, r.direction).fret - end.fret) : 0;
						const kept = variation === 'some' && sameRange(r.strings, previous?.strings ?? null);
						const last = runNotes(r.route, count, r.direction).at(-1)!;
						return [
							r,
							(1 / (1 + slide)) *
								(1 / (1 + distance(r.position) / 3)) *
								(kept ? KEEP_STRINGS : 1) *
								rangeWeight(r.strings) *
								(stringCount - last.string === 2 ? DEAD_END : 1)
						] as const;
					})
				);
				end = runNotes(run.route, count, run.direction).at(-1)!;
			}
		}
		if (run) anchor = run.position.minFret;
		previous = { degree, fret: run?.position.minFret ?? null, strings: run?.strings ?? null };

		return {
			degree,
			seventh,
			count,
			value,
			strings: run?.strings ?? null,
			fret: run?.position.minFret ?? null,
			direction: run?.direction ?? 'updown'
		};
	});
}
