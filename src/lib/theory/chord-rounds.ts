/**
 * A progression as chords to hold down: the whole of it in one place on the neck, then in
 * the next place up, and so on. Each time round is a "round": one voicing per chord, in
 * whatever inversion lies under the hand there.
 */
import type { Chord } from './chords.ts';
import type { StringRange } from './progressions.ts';
import type { Tuning } from './tuning.ts';
import { voicings, voicingTones, type Voicing } from './voicings.ts';

export interface ChordRound {
	/** One per chord of the progression; null = no voicing on the chosen strings. */
	voicings: (Voicing | null)[];
	/** Lowest and highest fret of the round (open strings count as 0). */
	minFret: number;
	maxFret: number;
}

export interface ChordRoundOptions {
	tuning: Tuning;
	/** Strings the chords stay on (1 = highest); null = any. */
	strings: StringRange | null;
}

/** Highest place (mean fret) the hand is sent to. */
const LAST_PLACE = 13;
/** Rounds stay within an octave of the first: above that the same shapes come again. */
const OCTAVE = 11;
/** A window is the four frets the hand covers and one it can reach by shifting. */
const WINDOW = 4;
/** Voicings of a chord considered per window, best first. */
const PER_WINDOW = 24;
/** Frets a round must lie above the one before. */
const MIN_STEP = 1.5;
/** Frets a chord may lie from the round's place before the round falls apart. */
const MAX_DRIFT = 3.5;
/** Open strings belong to open chords: none together with a fret above this one. */
const OPEN_MAX = 3;
/** Open chords are for the round at the nut: from this place up they cost OPEN_ABOVE. */
const OPEN_PLACE = 3;
const OPEN_ABOVE = 20;

// Choosing the rounds: one more round is worth this much cost per chord, less when it
// shares voicings with the round below it.
const ROUND = 15;
const SHARED = 12;

// Costs, in the unit of Voicing.score. Staying in the place matters most, then a small hand
// movement from chord to chord, then how good each voicing is by itself.
const PLACE = 3;
const HAND = 1;
const TOP_NOTE = 0.5;
const STRING_CHANGE = 1;
const QUALITY = 1;
/** A four-fret stretch is hard to grab in time. */
const STRETCH = 2;
/** Five or six strings over an inverted bass sound muddy; inversions live on fewer strings. */
const FULL_INVERSION = 4;

interface Candidate {
	voicing: Voicing;
	/** Mean fret of the fretted notes: where the hand is. */
	hand: number;
	/** How easy and full it is by itself. */
	quality: number;
	/** Highest sounding string and its fret, for a smooth top line. */
	top: { string: number; fret: number };
}

function candidate(voicing: Voicing): Candidate {
	const fretted = voicing.frets.filter((f): f is number => f !== null && f > 0);
	const sounding = voicing.frets.filter((f) => f !== null).length;
	const string = voicing.frets.findLastIndex((f) => f !== null);
	return {
		voicing,
		hand: fretted.length ? fretted.reduce((a, b) => a + b, 0) / fretted.length : 0,
		quality:
			QUALITY * voicing.score -
			(voicing.span >= 4 ? STRETCH : 0) -
			(voicing.inversion !== 0 && sounding > 4 ? FULL_INVERSION : 0),
		top: { string, fret: voicing.frets[string] ?? 0 }
	};
}

/** How far the hand has to travel from one voicing to the next. */
function move(a: Candidate, b: Candidate): number {
	const strings = a.voicing.frets.filter(
		(f, s) => (f === null) !== (b.voicing.frets[s] === null)
	).length;
	const top = a.top.string === b.top.string ? Math.abs(a.top.fret - b.top.fret) : 3;
	return HAND * Math.abs(a.hand - b.hand) + TOP_NOTE * top + STRING_CHANGE * strings;
}

/**
 * Every voicing of the chord in the first octave and a bit, once each. On fewer strings than
 * the chord has notes the root may be left out too, like the fifth: the bass has it.
 */
function candidates(chord: Chord, { tuning, strings }: ChordRoundOptions): Candidate[] {
	const room = strings ? strings.low - strings.high + 1 : tuning.strings.length;
	const tight = room < chord.tones.length;
	const source: Chord = tight
		? {
				...chord,
				tones: chord.tones.map((t) => (t.role === 'root' ? { ...t, required: false } : t))
			}
		: chord;
	const found = new Map<string, Voicing>();
	for (let minFret = 0; minFret <= LAST_PLACE; minFret++) {
		const maxFret = minFret + WINDOW;
		for (const v of voicings(source, { tuning, strings, minFret, maxFret, limit: PER_WINDOW })) {
			if (v.frets.includes(0) && Math.max(...v.frets.map((f) => f ?? 0)) > OPEN_MAX) continue;
			// Three different notes at least: 3 and 7 alone are not the chord yet.
			const tones = voicingTones(chord, v, tuning).flatMap((t) => (t ? [t.pc] : []));
			if (new Set(tones).size >= 3) found.set(v.id, v);
		}
	}
	return [...found.values()].map(candidate);
}

/** The cheapest way through the chords with the hand around fret `place`. */
function bestPath(
	steps: readonly (readonly Candidate[])[],
	place: number
): { path: Candidate[]; cost: number } {
	let ends: { cost: number; path: Candidate[] }[] = [{ cost: 0, path: [] }];
	for (const step of steps) {
		const near = step.filter((c) => Math.abs(c.hand - place) <= MAX_DRIFT);
		ends = (near.length ? near : step).map((c) => {
			const open = place >= OPEN_PLACE && c.voicing.frets.includes(0) ? OPEN_ABOVE : 0;
			const own = PLACE * Math.abs(c.hand - place) - c.quality + open;
			let best = { cost: Infinity, path: [] as Candidate[] };
			for (const e of ends) {
				const last = e.path.at(-1);
				const cost = e.cost + own + (last ? move(last, c) : 0);
				if (cost < best.cost) best = { cost, path: e.path };
			}
			return { cost: best.cost, path: [...best.path, c] };
		});
	}
	return ends.reduce((a, b) => (b.cost < a.cost ? b : a));
}

interface Path {
	path: Candidate[];
	/** Cost per chord. */
	cost: number;
	/** Mean fret of the hand over the whole round. */
	at: number;
	/** Every chord lies near the place. */
	compact: boolean;
}

/**
 * The best climb up the neck through `paths` (ordered from the nut up): many rounds, good
 * ones, each at least MIN_STEP above the last and starting on another voicing, all within
 * an octave.
 */
function climb(paths: readonly Path[]): Path[] {
	const cheapest = Math.min(...paths.map((p) => p.cost));
	let best: { value: number; path: Path[] } = { value: -Infinity, path: [] };
	paths.forEach((start, from) => {
		const ends: { value: number; path: Path[] }[] = [];
		for (const next of paths.slice(from)) {
			if (next.at - start.at > OCTAVE) continue;
			const own = ROUND - (next.cost - cheapest);
			let end = next === start ? { value: own, path: [start] } : null;
			for (const e of ends) {
				const last = e.path.at(-1)!;
				const same = next.path.filter((c, i) => c.voicing.id === last.path[i]?.voicing.id).length;
				const startsSame = next.path[0]?.voicing.id === last.path[0]?.voicing.id;
				if (next.at - last.at < MIN_STEP || startsSame) continue;
				const value = e.value + own - (SHARED * same) / next.path.length;
				if (!end || value > end.value) end = { value, path: [...e.path, next] };
			}
			if (!end) continue;
			ends.push(end);
			if (end.value > best.value) best = end;
		}
	});
	return best.path;
}

/**
 * The rounds of a progression from the nut up. Every round starts on another voicing of the
 * first chord, and lies higher than the round before it.
 */
export function chordRounds(chords: readonly Chord[], options: ChordRoundOptions): ChordRound[] {
	const bySymbol = new Map<string, Candidate[]>();
	const all = chords.map((chord) => {
		const known = bySymbol.get(chord.symbol) ?? candidates(chord, options);
		bySymbol.set(chord.symbol, known);
		return known;
	});
	const steps = all.filter((c) => c.length);
	if (!steps.length) return [];

	const paths: Path[] = Array.from({ length: LAST_PLACE }, (_, i) => {
		const place = i + 1;
		const { path, cost } = bestPath(steps, place);
		return {
			path,
			cost: cost / path.length,
			at: path.reduce((sum, c) => sum + c.hand, 0) / path.length,
			compact: path.every((c) => Math.abs(c.hand - place) <= MAX_DRIFT)
		};
	});
	const compact = paths.filter((p) => p.compact);

	const kept = climb(compact.length ? compact : paths);

	return kept.map(({ path }) => {
		const rest = [...path];
		const played = path.flatMap((c) => c.voicing.frets.filter((f): f is number => f !== null));
		return {
			voicings: all.map((c) => (c.length ? (rest.shift()?.voicing ?? null) : null)),
			minFret: Math.min(...played),
			maxFret: Math.max(...played)
		};
	});
}
