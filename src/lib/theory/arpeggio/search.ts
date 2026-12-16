/**
 * The core: one location and one finger for every note of a target sequence, by an exact
 * K-best dynamic programme over (string, finger, hand position, stretch state, shifts,
 * notes on the current string). Hard rules make states or transitions illegal; soft rules
 * add integer costs from ERGONOMICS.
 */
import { ERGONOMICS as E, type HandProfile } from './ergonomics.ts';
import { spanMm, type InstrumentInfo } from './instrument.ts';
import type {
	Direction,
	Finger,
	FingeredNote,
	Fingering,
	NoteEvent,
	PathNote,
	Shift
} from './types.ts';

export interface SearchInput {
	info: InstrumentInfo;
	profile: HandProfile;
	direction: Direction;
	/** Per note in playing order, the locations allowed for it. */
	choices: readonly (readonly PathNote[])[];
	/** Most position shifts. 0 = one hand position. */
	maxShifts: number;
	/** Sweep rules: cheap rolls, no penalty for notes on one string, hammer/pull marks. */
	sweep?: boolean;
	/** Allow a shift where the same finger jumps to another string and fret. */
	allowJump?: boolean;
	/** How many distinct paths to return, best first. */
	limit?: number;
	/** Fingerings kept per state; more gives more alternative paths. Default 3. */
	keep?: number;
}

interface State {
	note: PathNote;
	finger: Finger;
	/** Index finger's fret; 0 = not set yet (only open strings so far). */
	hand: number;
	low: number;
	high: number;
	shifts: number;
	onString: number;
	event?: NoteEvent;
	shift?: Shift;
}

interface Entry {
	cost: number;
	state: State;
	prev: Entry | null;
}

interface Candidate {
	note: PathNote;
	finger: Finger;
	hand: number;
	low: number;
	high: number;
}

/** Finger and hand positions that can play a location under a profile. */
function candidates(note: PathNote, profile: HandProfile, frets: number): Candidate[] {
	if (note.fret === 0) return [{ note, finger: 0, hand: 0, low: 0, high: 0 }];
	const out: Candidate[] = [];
	const f = note.fret;
	const ok = (h: number) => h >= 1 && h + 3 <= Math.max(frets, 4);
	for (let finger = 1 as Finger; finger <= 4; finger = (finger + 1) as Finger) {
		const h = f - finger + 1;
		if (ok(h)) out.push({ note, finger, hand: h, low: 0, high: 0 });
		for (let s = 1; s <= profile.stretch; s++) {
			if (finger === 1 && ok(f + s)) out.push({ note, finger, hand: f + s, low: s, high: 0 });
			if (finger === 4 && ok(f - 3 - s))
				out.push({ note, finger, hand: f - 3 - s, low: 0, high: s });
		}
	}
	return out;
}

const INVALID = Number.POSITIVE_INFINITY;

function frameCost(
	hand: number,
	low: number,
	high: number,
	profile: HandProfile,
	scale: number
): number {
	if (hand === 0) return 0;
	if (4 + low + high > profile.maxHandFrets) return INVALID;
	const mm = spanMm(hand - low, hand + 3 + high, scale);
	if (mm > profile.maxSpanMm) return INVALID;
	return Math.max(0, Math.round(mm - profile.comfortSpanMm)) * E.spanMm;
}

function noteCost(c: Candidate): number {
	if (c.finger === 0) return E.openInFretted;
	let cost = 0;
	if (c.finger === 4) cost += E.pinky;
	cost += (c.low + c.high) * E.stretch;
	if (c.note.fret > E.highFretFrom) cost += (c.note.fret - E.highFretFrom) * E.highFret;
	return cost;
}

/** Cost and next state of moving from `a` to candidate `b`, or null if illegal. */
function step(
	a: State,
	b: Candidate,
	input: SearchInput,
	sign: 1 | -1
): { cost: number; state: State } | null {
	const { info, profile, sweep = false, allowJump = false, maxShifts } = input;
	const scale = info.instrument.scaleLengthMm;
	const s1 = a.note.string;
	const s2 = b.note.string;
	const r1 = info.rank[s1] ?? 0;
	const r2 = info.rank[s2] ?? 0;
	if ((r2 - r1) * sign < 0) return null; // H1: never back to a lower (higher) string
	let cost = noteCost(b);
	const gap = Math.abs(r2 - r1);
	if (gap === 1) cost += E.adjacentString;
	else if (gap > 1) cost += (gap - 1) * E.skippedString;
	const onString = s1 === s2 ? a.onString + 1 : 1;
	if (!sweep && onString > 2) cost += E.extraNoteOnString;
	let event: NoteEvent | undefined =
		sweep && s1 === s2 ? (sign > 0 ? 'hammer' : 'pull') : undefined;
	if (b.low > 0) event ??= 'stretch-low';
	if (b.high > 0) event ??= 'stretch-high';

	// Open string: the hand stays where it is.
	if (b.finger === 0) {
		return {
			cost,
			state: {
				note: b.note,
				finger: 0,
				hand: a.hand,
				low: a.low,
				high: a.high,
				shifts: a.shifts,
				onString,
				event
			}
		};
	}

	const base = { note: b.note, finger: b.finger, onString };
	// First fretted note, after open strings only.
	if (a.hand === 0) {
		const frame = frameCost(b.hand, b.low, b.high, profile, scale);
		if (frame === INVALID) return null;
		return {
			cost: cost + frame,
			state: { ...base, hand: b.hand, low: b.low, high: b.high, shifts: a.shifts, event }
		};
	}

	if (b.hand === a.hand) {
		if (a.finger !== 0) {
			if (s1 === s2) {
				// H2/H5: on one string, fingers follow the frets.
				if (
					b.finger === a.finger ||
					Math.sign(b.note.fret - a.note.fret) !== Math.sign(b.finger - a.finger)
				)
					return null;
			} else if (b.finger === a.finger) {
				if (b.note.fret !== a.note.fret) return null; // H3: one finger, two frets
				if (gap === 1)
					cost += sweep ? E.rollSweep : E.roll; // H4: roll
				else if (b.finger === 1) cost += E.barreOverSkip;
				else return null;
				event = 'roll';
			}
		}
		const low = Math.max(a.low, b.low);
		const high = Math.max(a.high, b.high);
		const before = frameCost(a.hand, a.low, a.high, profile, scale);
		const after = frameCost(a.hand, low, high, profile, scale);
		if (after === INVALID) return null;
		return {
			cost: cost + after - before,
			state: { ...base, hand: a.hand, low, high, shifts: a.shifts, event }
		};
	}

	// A position shift.
	const distance = Math.abs(b.hand - a.hand);
	if (distance > profile.maxShift || Math.sign(b.hand - a.hand) !== sign) return null;
	if (a.shifts + 1 > maxShifts) return null;
	let guide: Finger | null = null;
	if (a.finger === 0) {
		cost += E.openShift + distance * E.openShiftPerFret;
		event = 'shift';
	} else if (s1 === s2 && a.finger === b.finger) {
		cost += E.slideShift + distance * E.slideShiftPerFret;
		guide = b.finger;
		event = 'slide';
	} else if (s1 !== s2 && a.finger === b.finger) {
		if (!allowJump) return null;
		cost += E.jumpShift + distance * E.jumpShiftPerFret;
		event = 'shift';
	} else {
		cost += E.crossShift + distance * E.crossShiftPerFret;
		event = 'shift';
	}
	const frame = frameCost(b.hand, b.low, b.high, profile, scale);
	if (frame === INVALID) return null;
	return {
		cost: cost + frame,
		state: {
			...base,
			hand: b.hand,
			low: b.low,
			high: b.high,
			shifts: a.shifts + 1,
			event,
			shift: { at: -1, from: a.hand, to: b.hand, guide }
		}
	};
}

/** A number unique per state (strings < 16, frets and hands < 64, stretches < 4, shifts < 8). */
const keyOf = (s: State) =>
	((((((s.note.string * 64 + s.note.fret) * 5 + s.finger) * 64 + s.hand) * 4 + s.low) * 4 +
		s.high) *
		8 +
		s.shifts) *
		4 +
	Math.min(s.onString, 3);

function insert(list: Entry[], entry: Entry, keep: number) {
	let i = list.length;
	while (i > 0 && (list[i - 1]?.cost ?? 0) > entry.cost) i--;
	if (i >= keep) return;
	list.splice(i, 0, entry);
	if (list.length > keep) list.pop();
}

function unwind(entry: Entry, direction: Direction): Fingering {
	const states: State[] = [];
	for (let e: Entry | null = entry; e; e = e.prev) states.push(e.state);
	states.reverse();
	const shifts: Shift[] = [];
	const notes: FingeredNote[] = states.map((s, i) => {
		if (s.shift) shifts.push({ ...s.shift, at: i });
		const note: FingeredNote = { ...s.note, finger: s.finger, hand: s.hand === 0 ? null : s.hand };
		if (s.event && i > 0) note.event = s.event;
		else if (s.event === 'stretch-low' || s.event === 'stretch-high') note.event = s.event;
		return note;
	});
	// Before the first fretted note the hand is where it will be.
	const first = notes.find((n) => n.hand !== null)?.hand ?? null;
	for (const n of notes) {
		if (n.hand !== null) break;
		n.hand = first;
	}
	return { direction, notes, shifts, cost: entry.cost };
}

const pathKey = (f: Fingering) => f.notes.map((n) => `${n.string}:${n.fret}`).join(' ');

/** Tie-break keys after cost, as in the spec: shifts, widest hand, mean fret, strings, fingers. */
function compare(a: Fingering, b: Fingering): number {
	if (a.cost !== b.cost) return a.cost - b.cost;
	if (a.shifts.length !== b.shifts.length) return a.shifts.length - b.shifts.length;
	const span = (f: Fingering) => {
		const fr = f.notes.filter((n) => n.fret > 0).map((n) => n.fret);
		return fr.length ? Math.max(...fr) - Math.min(...fr) : 0;
	};
	if (span(a) !== span(b)) return span(a) - span(b);
	const mean = (f: Fingering) => f.notes.reduce((t, n) => t + n.fret, 0);
	if (mean(a) !== mean(b)) return mean(a) - mean(b);
	const sa = a.notes.map((n) => n.string).join(',');
	const sb = b.notes.map((n) => n.string).join(',');
	if (sa !== sb) return sa < sb ? -1 : 1;
	const fa = a.notes.map((n) => n.finger).join('');
	const fb = b.notes.map((n) => n.finger).join('');
	return fa < fb ? -1 : fa > fb ? 1 : 0;
}

/** The best fingerings of distinct paths through the choices, best first; [] if none is playable. */
export function search(input: SearchInput): Fingering[] {
	const { choices, profile, info, direction, limit = 1, keep = 3 } = input;
	if (!choices.length || choices.some((c) => !c.length)) return [];
	const sign = direction === 'up' ? 1 : -1;
	const frets = info.instrument.frets;
	const scale = info.instrument.scaleLengthMm;

	let layer = new Map<number, Entry[]>();
	for (const note of choices[0] ?? []) {
		for (const c of candidates(note, profile, frets)) {
			const frame = frameCost(c.hand, c.low, c.high, profile, scale);
			if (frame === INVALID) continue;
			const event: NoteEvent | undefined = c.low
				? 'stretch-low'
				: c.high
					? 'stretch-high'
					: undefined;
			const state: State = {
				note,
				finger: c.finger,
				hand: c.hand,
				low: c.low,
				high: c.high,
				shifts: 0,
				onString: 1,
				event
			};
			const key = keyOf(state);
			const list = layer.get(key) ?? [];
			insert(list, { cost: noteCost(c) + frame, state, prev: null }, keep);
			layer.set(key, list);
		}
	}

	for (let k = 1; k < choices.length; k++) {
		const next = new Map<number, Entry[]>();
		const cands = (choices[k] ?? []).flatMap((n) => candidates(n, profile, frets));
		for (const list of layer.values()) {
			for (const entry of list) {
				for (const c of cands) {
					const moved = step(entry.state, c, input, sign);
					if (!moved) continue;
					const key = keyOf(moved.state);
					const target = next.get(key) ?? [];
					insert(target, { cost: entry.cost + moved.cost, state: moved.state, prev: entry }, keep);
					next.set(key, target);
				}
			}
		}
		layer = next;
		if (!layer.size) return [];
	}

	// Unwind only the cheapest entries (plenty for `limit` distinct paths), then rank them fully.
	const entries = [...layer.values()].flat().sort((x, y) => x.cost - y.cost);
	const cut = entries[Math.min(entries.length, 64 * limit) - 1]?.cost ?? 0;
	const finals = entries.filter((e) => e.cost <= cut).map((e) => unwind(e, direction));
	finals.sort(compare);
	const seen = new Set<string>();
	const out: Fingering[] = [];
	for (const f of finals) {
		const key = pathKey(f);
		if (seen.has(key)) continue;
		seen.add(key);
		out.push(f);
		if (out.length >= limit) break;
	}
	return out;
}
