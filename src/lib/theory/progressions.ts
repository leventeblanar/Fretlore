import type { FretPos } from './notes.ts';
import { shiftPosition, type Position } from './positions.ts';

/**
 * Every position with its copy an octave up where that still fits on the neck, ordered
 * from the nut up: what a progression chord can be played in.
 */
export function positionsOnNeck(positions: readonly Position[], maxFret: number): Position[] {
	return positions
		.flatMap((p) => (p.maxFret + 12 <= maxFret ? [p, shiftPosition(p, 12)] : [p]))
		.sort((a, b) => a.minFret - b.minFret || a.maxFret - b.maxFret);
}

/**
 * The position (or its copy an octave up) that starts closest to `fret`: playing a
 * progression there keeps the hand in one place while the chords change. On a tie the
 * lower one wins.
 */
export function nearestPosition(
	positions: readonly Position[],
	fret: number,
	maxFret: number
): Position | null {
	let best: Position | null = null;
	for (const p of positionsOnNeck(positions, maxFret)) {
		const d = Math.abs(p.minFret - fret);
		const bestD = best ? Math.abs(best.minFret - fret) : Infinity;
		if (d < bestD) best = p;
	}
	return best;
}

/**
 * A range of strings, counted the guitarist's way (1 = the highest string): `{ high: 1,
 * low: 3 }` is the three thinnest strings.
 */
export interface StringRange {
	high: number;
	low: number;
}

/**
 * The range moved across the neck by `delta` strings (-1 = one string higher), keeping its
 * size; null when it would leave the neck, or when it is every string already.
 */
export function shiftStrings(
	range: StringRange | null,
	stringCount: number,
	delta: number
): StringRange | null {
	if (!range) return null;
	const high = range.high + delta;
	const low = range.low + delta;
	return high >= 1 && low <= stringCount ? { high, low } : null;
}

/** Is the string at tuning index `index` (0 = lowest) inside the range? */
export function inStringRange(
	index: number,
	stringCount: number,
	range: StringRange | null
): boolean {
	if (!range) return true;
	const number = stringCount - index;
	return number >= range.high && number <= range.low;
}

/**
 * The notes of a route that lie on the chosen strings; the whole route if none of them do,
 * so a chord never falls silent.
 */
export function routeOnStrings<T extends FretPos>(
	route: readonly T[],
	stringCount: number,
	range: StringRange | null
): T[] {
	const kept = route.filter((n) => inStringRange(n.string, stringCount, range));
	return kept.length ? kept : [...route];
}

export type RunDirection = 'up' | 'down' | 'updown' | 'downup';

/**
 * `count` notes of a run through `route` (given low to high): up, down, up and back down,
 * or down and back up, going round again as often as needed. The two-way runs never repeat
 * the turning notes: 1 3 5 3 1 3 5 3.
 */
export function runNotes<T>(route: readonly T[], count: number, direction: RunDirection): T[] {
	if (!route.length || count <= 0) return [];
	const up = [...route];
	const down = [...route].reverse();
	const cycle =
		direction === 'up'
			? up
			: direction === 'down'
				? down
				: direction === 'updown'
					? [...up, ...down.slice(1, -1)]
					: [...down, ...up.slice(1, -1)];
	return Array.from({ length: count }, (_, i) => cycle[i % cycle.length] as T);
}

/** Ticks per quarter note: enough for quarters, eighths, sixteenths and their triplets. */
export const TICKS_PER_BEAT = 12;

export const NOTE_VALUES = [
	'quarter',
	'eighth',
	'sixteenth',
	'quarterTriplet',
	'eighthTriplet',
	'sixteenthTriplet'
] as const;

export type NoteValue = (typeof NOTE_VALUES)[number];

export const NOTE_TICKS: Readonly<Record<NoteValue, number>> = {
	quarter: 12,
	eighth: 6,
	sixteenth: 3,
	quarterTriplet: 8,
	eighthTriplet: 4,
	sixteenthTriplet: 2
};

/** One sounding note of a progression run, timed in ticks from the start of the run. */
export interface RunEvent<T> {
	/** Index of the chord in the progression. */
	chord: number;
	/** Index of the note within the chord's run. */
	index: number;
	note: T;
	start: number;
	length: number;
}

export interface RunTimeline<T> {
	events: RunEvent<T>[];
	/** Length of the whole run in ticks. */
	total: number;
	/** Tick at which each chord starts. */
	starts: number[];
}

/** The chords' runs one after the other: each note lasts `ticks`. */
export function runTimeline<T>(
	chords: readonly { notes: readonly T[]; ticks: number }[]
): RunTimeline<T> {
	const events: RunEvent<T>[] = [];
	const starts: number[] = [];
	let at = 0;
	chords.forEach((c, chord) => {
		starts.push(at);
		c.notes.forEach((note, index) => {
			events.push({ chord, index, note, start: at, length: c.ticks });
			at += c.ticks;
		});
	});
	return { events, total: at, starts };
}

/**
 * The events that start in [from, to) when the run is looped from tick 0 on, with `at`
 * the absolute tick each one starts on.
 */
export function eventsBetween<T>(
	timeline: RunTimeline<T>,
	from: number,
	to: number
): (RunEvent<T> & { at: number })[] {
	const { events, total } = timeline;
	if (!events.length || total <= 0 || to <= from) return [];
	const out: (RunEvent<T> & { at: number })[] = [];
	for (let loop = Math.floor(from / total); loop * total < to; loop++) {
		for (const e of events) {
			const at = loop * total + e.start;
			if (at >= from && at < to) out.push({ ...e, at });
		}
	}
	return out;
}
