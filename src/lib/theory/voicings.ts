import { Note } from 'tonal';
import type { Chord, ChordTone } from './chords.ts';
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
}

const INVERSION: Readonly<Record<string, 0 | 1 | 2 | 3>> = {
	root: 0,
	third: 1,
	fifth: 2,
	seventh: 3
};

/** All playable voicings of a chord inside a fret region, best first. */
export function voicings(chord: Chord, opts: VoicingOptions): Voicing[] {
	const { tuning, minFret, maxFret, maxSpan = 4, limit = 30 } = opts;
	const opens = tuning.strings.map((s) => {
		const midi = Note.midi(s);
		if (midi === null) throw new Error(`unknown open string: ${s}`);
		return midi;
	});
	const toneByPc = new Map<number, ChordTone>(chord.tones.map((t) => [t.pc, t]));
	const required = chord.tones.filter((t) => t.required).map((t) => t.pc);

	// Choices per string: muted, open (only in the open region) or a chord tone's fret.
	const choices = opens.map((open) => {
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
