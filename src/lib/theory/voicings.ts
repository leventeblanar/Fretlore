import { Note } from 'tonal';
import type { Chord, ChordTone } from './chords.ts';
import { inStringRange, type StringRange } from './progressions.ts';
import type { Tuning } from './tuning.ts';

export interface Voicing {
	/** 'x-3-2-0-1-0', lowest string first. */
	id: string;
	/** Per string, lowest first; null = not played. */
	frets: (number | null)[];
	barre?: { fret: number; from: number; to: number };
	/** Frets covered by the fretted notes (x-3-2-0-1-0 → 3). */
	span: number;
	fingers: number;
	/** Interval label of the lowest note: '1', '3', '5', '7', '9'. */
	bass: string;
	/** 0 = root position, 1–3 = inversions by bass; null = an added note in the bass. */
	inversion: 0 | 1 | 2 | 3 | null;
	score: number;
}

export interface VoicingOptions {
	tuning: Tuning;
	/** Region on the neck; minFret 0 allows open strings. */
	minFret: number;
	maxFret: number;
	/** Most frets the hand may cover. Default 4. */
	maxSpan?: number;
	/** How many to return, best first. Default 30. */
	limit?: number;
	/** Fix the bass: this string plays this fret, every lower string is muted. */
	bass?: { string: number; fret: number };
	/** Play only these strings (1 = highest), mute the rest; null or left out = any string. */
	strings?: StringRange | null;
}

const INVERSION: Readonly<Record<string, 0 | 1 | 2 | 3>> = {
	root: 0,
	third: 1,
	fifth: 2,
	seventh: 3
};

/** All playable voicings of a chord inside a fret region, best first. */
export function voicings(chord: Chord, opts: VoicingOptions): Voicing[] {
	const { tuning, minFret, maxFret, maxSpan = 4, limit = 30, bass, strings = null } = opts;
	const opens = tuning.strings.map((s) => {
		const midi = Note.midi(s);
		if (midi === null) throw new Error(`unknown open string: ${s}`);
		return midi;
	});
	const toneByPc = new Map<number, ChordTone>(chord.tones.map((t) => [t.pc, t]));
	const required = chord.tones.filter((t) => t.required).map((t) => t.pc);

	// Choices per string: muted, open (only in the open region) or a chord tone's fret.
	const choices = opens.map((open, string) => {
		if (!inStringRange(string, opens.length, strings)) return [null];
		if (bass && string < bass.string) return [null];
		if (bass && string === bass.string) {
			return toneByPc.has((open + bass.fret) % 12) ? [bass.fret] : [];
		}
		const list: (number | null)[] = [null];
		if (minFret === 0 && toneByPc.has(open % 12)) list.push(0);
		for (let f = Math.max(1, minFret); f <= maxFret; f++) {
			if (toneByPc.has((open + f) % 12)) list.push(f);
		}
		return list;
	});

	const found: Voicing[] = [];
	const frets: (number | null)[] = [];

	function walk(string: number, lo: number, hi: number) {
		if (string === opens.length) {
			const v = evaluate(frets, opens, toneByPc, required);
			if (v) found.push(v);
			return;
		}
		for (const f of choices[string] ?? []) {
			let nlo = lo;
			let nhi = hi;
			if (f !== null && f > 0) {
				nlo = Math.min(lo, f);
				nhi = Math.max(hi, f);
				if (nhi - nlo + 1 > maxSpan) continue; // prune: the hand can't reach
			}
			frets.push(f);
			walk(string + 1, nlo, nhi);
			frets.pop();
		}
	}
	walk(0, Infinity, -Infinity);

	found.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
	return dropContained(found).slice(0, limit);
}

function evaluate(
	frets: readonly (number | null)[],
	opens: readonly number[],
	toneByPc: ReadonlyMap<number, ChordTone>,
	required: readonly number[]
): Voicing | null {
	const sounding = frets.flatMap((f, s) =>
		f === null ? [] : [{ s, f, midi: (opens[s] ?? 0) + f }]
	);
	if (sounding.length < 3) return null;

	const pcs = new Set(sounding.map((n) => n.midi % 12));
	if (!required.every((pc) => pcs.has(pc))) return null;

	// At most one muted string between the lowest and highest played string.
	const first = sounding[0]?.s ?? 0;
	const last = sounding[sounding.length - 1]?.s ?? 0;
	const gaps = last - first + 1 - sounding.length;
	if (gaps > 1) return null;

	const fretted = sounding.filter((n) => n.f > 0);
	const lowest = fretted.length ? Math.min(...fretted.map((n) => n.f)) : 0;
	const highest = fretted.length ? Math.max(...fretted.map((n) => n.f)) : 0;
	const span = fretted.length ? highest - lowest + 1 : 0;

	// Fingers: one per fretted note, or a barre on the lowest fret plus one per note above it.
	let fingers = fretted.length;
	let barre: Voicing['barre'];
	if (fingers > 4) {
		const atLowest = fretted.filter((n) => n.f === lowest).map((n) => n.s);
		const from = Math.min(...atLowest);
		const to = Math.max(...atLowest);
		const coverable = frets.slice(from, to + 1).every((f) => f !== null && f >= lowest);
		if (!coverable || atLowest.length < 2) return null;
		fingers = 1 + fretted.filter((n) => n.f > lowest).length;
		if (fingers > 4) return null;
		barre = { fret: lowest, from, to };
	}

	const bassTone = toneByPc.get((sounding[0]?.midi ?? 0) % 12);
	if (!bassTone) return null;
	const inversion = INVERSION[bassTone.role] ?? null;
	const opensUsed = sounding.length - fretted.length;
	const repeats = sounding.length - pcs.size;

	const score =
		sounding.length * 2.5 -
		span * 1.5 -
		fingers -
		repeats -
		gaps * 3 +
		opensUsed +
		(inversion === 0 ? 3 : 0) -
		(barre ? 1 : 0);

	return {
		id: frets.map((f) => (f === null ? 'x' : String(f))).join('-'),
		frets: [...frets],
		...(barre ? { barre } : {}),
		span,
		fingers,
		bass: bassTone.label,
		inversion,
		score
	};
}

/**
 * Drops a voicing when a better one plays the same notes on the same strings
 * plus some more, from the same bass string (x-3-2-0-1-x next to x-3-2-0-1-0).
 * Upper-string shapes (x-x-x-5-5-3) stay: they start on another string.
 */
function dropContained(sorted: readonly Voicing[]): Voicing[] {
	const kept: Voicing[] = [];
	for (const v of sorted) {
		const contained = kept.some(
			(k) =>
				lowestString(k) === lowestString(v) &&
				v.frets.every((f, s) => f === null || k.frets[s] === f)
		);
		if (!contained) kept.push(v);
	}
	return kept;
}

function lowestString(v: Voicing): number {
	return v.frets.findIndex((f) => f !== null);
}

/** Interval labels of a voicing's notes, lowest string first (null for muted strings). */
export function voicingTones(chord: Chord, v: Voicing, tuning: Tuning): (ChordTone | null)[] {
	return v.frets.map((f, s) => {
		if (f === null) return null;
		const midi = (Note.midi(tuning.strings[s] ?? '') ?? 0) + f;
		return chord.tones.find((t) => t.pc === midi % 12) ?? null;
	});
}

export interface Region {
	minFret: number;
	maxFret: number;
}

/** Where on the neck the chords page looks for voicings. Region 0 includes the open strings. */
export const REGIONS: readonly Region[] = [0, 3, 5, 7, 9, 12].map((minFret) => ({
	minFret,
	maxFret: minFret + 4
}));

/**
 * The region closest to `from` (by index) that has at least one voicing of the
 * chord, or null when the chord is unplayable everywhere.
 */
export function nearestRegion(
	chord: Chord,
	from: number,
	tuning: Tuning,
	regions: readonly Region[] = REGIONS
): number | null {
	const order = regions
		.map((_, i) => i)
		.sort((a, b) => Math.abs(a - from) - Math.abs(b - from) || a - b);
	for (const i of order) {
		const r = regions[i];
		if (r && voicings(chord, { tuning, ...r, limit: 1 }).length) return i;
	}
	return null;
}

export interface StringVoicingOptions {
	tuning: Tuning;
	/** The string the bass note is on (0 = low E). */
	string: number;
	/** Highest fret to use. Default 24. */
	maxFret?: number;
	/** Most frets the hand may cover. Default 4. */
	maxSpan?: number;
	/** Best voicings kept per inversion. Default 3. */
	perInversion?: number;
}

/**
 * The chord's voicings with the bass on one string, anywhere on the neck:
 * root position, then each inversion, e.g. C on the A string at frets 3, 7 and 10.
 */
export function voicingsOnString(chord: Chord, opts: StringVoicingOptions): Voicing[] {
	const { tuning, string, maxFret = 24, maxSpan = 4, perInversion = 3 } = opts;
	const open = Note.midi(tuning.strings[string] ?? '');
	if (open === null) throw new Error(`no string ${string} in this tuning`);
	const pcs = new Set(chord.tones.map((t) => t.pc));

	const found = new Map<string, Voicing>();
	for (let fret = 0; fret <= maxFret; fret++) {
		if (!pcs.has((open + fret) % 12)) continue;
		const reach = maxSpan - 1;
		const list = voicings(chord, {
			tuning,
			minFret: fret <= reach ? 0 : fret - reach,
			maxFret: Math.min(maxFret, fret + reach),
			maxSpan,
			limit: 50,
			bass: { string, fret }
		});
		for (const v of list) found.set(v.id, v);
	}

	const order = (v: Voicing) => (v.inversion === null ? 4 : v.inversion);
	const low = (v: Voicing) => voicingRange(v).minFret;
	const sorted = [...found.values()].sort(
		(a, b) => order(a) - order(b) || b.score - a.score || low(a) - low(b)
	);
	// The same shape 12 frets higher adds nothing: keep the lower copy.
	const shapes = new Set<string>();
	const unique = sorted.filter((v) => {
		const shift = low(v) >= 12 ? 12 : 0;
		const key = v.frets.map((f) => (f === null ? 'x' : f - shift)).join('-');
		if (shapes.has(key)) return false;
		shapes.add(key);
		return true;
	});
	const kept = new Map<number, number>();
	return unique.filter((v) => {
		const n = kept.get(order(v)) ?? 0;
		kept.set(order(v), n + 1);
		return n < perInversion;
	});
}

/** Lowest and highest fret a voicing uses (open strings count as 0). */
export function voicingRange(v: Voicing): { minFret: number; maxFret: number } {
	const played = v.frets.filter((f): f is number => f !== null);
	return { minFret: Math.min(...played), maxFret: Math.max(...played) };
}

export interface CloseVoicingOptions {
	tuning: Tuning;
	/** The bass string (0 = low E); the chord climbs the strings above it. */
	string: number;
	/** Highest fret on the board. Default 24. */
	maxFret?: number;
}

/**
 * Close-position voicings on adjacent strings, one per inversion: a triad on
 * three strings (1-3-5, 3-5-1, 5-1-3) or a seventh chord on four. Each note is
 * the next chord tone above the one below it. Added tones are left out: these
 * are the chord's basic shapes. A shape that would need a fret below the nut is
 * moved up an octave, whole.
 */
export function closeVoicings(chord: Chord, opts: CloseVoicingOptions): Voicing[] {
	const { tuning, string, maxFret = 24 } = opts;
	const tones = chord.tones.filter((t) => t.role !== 'added');
	const opens = tuning.strings.map((s) => Note.midi(s) ?? 0);
	if (string + tones.length > opens.length) return [];

	return tones.flatMap((_, k) => {
		const order = [...tones.slice(k), ...tones.slice(0, k)];
		const bassOpen = opens[string] ?? 0;
		const first = order[0];
		if (!first) return [];
		let pitch = bassOpen + ((first.pc - (bassOpen % 12) + 12) % 12);
		const frets: (number | null)[] = opens.map(() => null);
		order.forEach((tone, i) => {
			if (i > 0) pitch += (tone.pc - (pitch % 12) + 12) % 12 || 12;
			frets[string + i] = pitch - (opens[string + i] ?? 0);
		});

		const played = frets.filter((f): f is number => f !== null);
		const shift = Math.min(...played) < 0 ? 12 : 0;
		const placed = frets.map((f) => (f === null ? null : f + shift));
		const top = Math.max(...placed.filter((f): f is number => f !== null));
		if (top > maxFret) return [];

		const fretted = placed.filter((f): f is number => f !== null && f > 0);
		const span = fretted.length ? Math.max(...fretted) - Math.min(...fretted) + 1 : 0;
		return [
			{
				id: placed.map((f) => (f === null ? 'x' : String(f))).join('-'),
				frets: placed,
				span,
				fingers: fretted.length,
				bass: first.label,
				inversion: INVERSION[first.role] ?? null,
				score: 0
			}
		];
	});
}

/** The same voicing `semitones` frets higher (12 = an octave up). */
export function shiftVoicing(v: Voicing, semitones: number): Voicing {
	const frets = v.frets.map((f) => (f === null ? null : f + semitones));
	return {
		...v,
		id: frets.map((f) => (f === null ? 'x' : String(f))).join('-'),
		frets,
		...(v.barre ? { barre: { ...v.barre, fret: v.barre.fret + semitones } } : {})
	};
}
