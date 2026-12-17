/** The pattern families: what to play (targets and allowed locations) for each slot. */
import type { ChordSpec } from './chord-source.ts';
import { locations, nextTone, pathNote, toneRun, windowRun } from './board.ts';
import type { HandProfile } from './ergonomics.ts';
import type { InstrumentInfo } from './instrument.ts';
import { search } from './search.ts';
import type { Family, Fingering, PathNote, PatternName } from './types.ts';

export interface Context {
	spec: ChordSpec;
	info: InstrumentInfo;
	profile: HandProfile;
	allowOpen: boolean;
}

/** A found ascending fingering for one slot of a family, before assembly. */
export interface Draft {
	id: string;
	family: Family;
	name: PatternName;
	inversion: number;
	octaves: number;
	up: Fingering;
	maxShifts: number;
	allowJump: boolean;
	warnings: string[];
	window?: [number, number];
}

export interface Unavailable {
	family: Family;
	slot: string;
	reason: string;
}

type Result = { drafts: Draft[]; unavailable: Unavailable[] };

const openOk = (ctx: Context) => (_: number, fret: number) => ctx.allowOpen || fret > 0;

/** One window: every chord tone in it as a gap-free run, fingered in one hand position. */
function windowPattern(
	ctx: Context,
	family: Family,
	id: string,
	name: PatternName,
	strings: number[],
	core: [number, number],
	reach: [number, number]
): Draft | Unavailable {
	const { spec, info } = ctx;
	const run = windowRun(spec, info, strings, core, reach);
	if (run.pitches.length < spec.tones.length + 1)
		return { family, slot: id, reason: 'window-too-sparse' };
	const keep = (s: number, f: number) =>
		strings.includes(s) && f >= reach[0] && f <= reach[1] && openOk(ctx)(s, f);
	const choices = run.pitches.map((m) => locations(spec, info, m, keep));
	const [up] = search({ info, profile: ctx.profile, direction: 'up', choices, maxShifts: 0 });
	if (!up) return { family, slot: id, reason: 'no-fingering' };
	const first = up.notes[0];
	const last = up.notes.at(-1);
	return {
		id,
		family,
		name,
		inversion: first?.tone ?? 0,
		octaves: Math.max(1, Math.floor(((last?.midi ?? 0) - (first?.midi ?? 0)) / 12)),
		up,
		maxShifts: 0,
		allowJump: false,
		warnings: run.truncated ? ['truncated'] : [],
		window: core
	};
}

function collect(items: (Draft | Unavailable)[]): Result {
	const drafts: Draft[] = [];
	const unavailable: Unavailable[] = [];
	for (const x of items) {
		if ('up' in x) drafts.push(x);
		else unavailable.push(x);
	}
	return { drafts, unavailable };
}

const allStrings = (info: InstrumentInfo) => info.opens.map((_, i) => i);
const lowestString = (info: InstrumentInfo) => info.order[0] ?? 0;

/**
 * Position family: one 5-fret window per chord tone, starting where that tone falls on
 * the lowest string in the first octave (frets 0–11). Works for any tuning. For a
 * symmetric chord that cannot be fingered there, the hand may reach a fret further on
 * each side, and the window may start up to two frets lower. A dim triad also gets the
 * windows of the dim7 grid it lacks a tone of (`gridWindows`).
 */
export function positionFamily(ctx: Context): Result {
	const { spec, info } = ctx;
	const low = lowestString(info);
	const open = info.opens[low] ?? 0;
	return collect(
		spec.tones
			.map((tone, i) => {
				const start = (tone.pc - (open % 12) + 12) % 12;
				const interval = Number.parseInt(tone.interval, 10);
				const at = (lo: number, reach: [number, number]) =>
					windowPattern(
						ctx,
						'position',
						String(i + 1),
						{ kind: 'from', interval },
						allStrings(info),
						[lo, lo + 4],
						reach
					);
				let found = at(start, [start, start + 4]);
				// An aug window from a chord tone puts two tones a major third apart on the low
				// string and has no run one hand can finger. Its movable shape needs a fret of
				// reach on each side (the hand stretches), from this window or one a fret or two
				// lower that still starts on the same tone.
				for (let lo = start; spec.symmetric && !('up' in found) && lo >= start - 2; lo--) {
					const wider = at(lo, [Math.max(0, lo - 1), lo + 5]);
					if ('up' in wider && wider.inversion === i) found = wider;
				}
				return found;
			})
			.concat(gridWindows(ctx, open))
	);
}

/** Semitones of the diminished seventh grid: the chord a dim triad lives in. */
const DIM7_GRID = [0, 3, 6, 9];
const GRID_LABELS: Readonly<Record<number, string>> = { 9: 'bb7' };

/**
 * A chord made only of minor-third steps but not closed (the dim triad) gets a window on
 * every minor-third step on the lowest string, like dim7: the windows from its chord
 * tones, plus one from each missing step (C dim: from A, the bb7).
 */
function gridWindows(ctx: Context, open: number): (Draft | Unavailable)[] {
	const { spec, info } = ctx;
	const steps = spec.tones.map((t) => t.semitones);
	if (spec.symmetric || !steps.every((x) => DIM7_GRID.includes(x))) return [];
	return DIM7_GRID.filter((x) => !steps.includes(x)).map((x, k) => {
		const start = ((spec.tones[0]?.pc ?? 0) + x - (open % 12) + 24) % 12;
		return windowPattern(
			ctx,
			'position',
			String(spec.tones.length + k + 1),
			{ kind: 'grid', label: GRID_LABELS[x] ?? String(x) },
			allStrings(info),
			[start, start + 4],
			[start, start + 4]
		);
	});
}

/** CAGED windows (start relative to the E shape's root on the lowest standard string). */
const CAGED = [
	{ id: 'C', offset: 4 },
	{ id: 'A', offset: 6 },
	{ id: 'G', offset: 9 },
	{ id: 'E', offset: -1 },
	{ id: 'D', offset: 1 }
] as const;

export function cagedFamily(ctx: Context): Result {
	const { spec, info } = ctx;
	const base = info.standardBase;
	if (base === null)
		return {
			drafts: [],
			unavailable: [{ family: 'caged', slot: '*', reason: 'tuning-not-standard' }]
		};
	const strings = [0, 1, 2, 3, 4, 5].map((i) => base + i);
	const open = info.opens[base] ?? 0;
	const rootFret = ((spec.tones[0]?.pc ?? 0) - (open % 12) + 12) % 12;
	return collect(
		CAGED.map(({ id, offset }) => {
			const start = (((rootFret + offset) % 12) + 12) % 12;
			return windowPattern(
				ctx,
				'caged',
				`caged-${id}`,
				{ kind: 'shape', shape: id },
				strings,
				[start, start + 3],
				[Math.max(0, start - 1), start + 4]
			);
		})
	);
}

/** The lowest fret ≥ 0 where a chord tone sits on a string. */
function lowestFret(info: InstrumentInfo, string: number, pc: number): number {
	return (pc - ((info.opens[string] ?? 0) % 12) + 12) % 12;
}

/**
 * The two string groups of the two-string family, as chord-tone indices: the top tone
 * and the root on one string, the two middle tones on the next (7–1 | 3–5); triads drop
 * the top tone (1 | 3–5).
 */
function twoStringGroups(spec: ChordSpec): [number[], number[]] {
	return spec.tones.length === 4
		? [
				[3, 0],
				[1, 2]
			]
		: [[0], [1, 2]];
}

/**
 * Notes of a two-string pattern from `fret` on the lowest string: every string in pitch
 * order takes the next group, alternating, each note the next chord tone above the last.
 * Null if a note falls off the neck.
 */
function twoStringNotes(ctx: Context, groups: number[][], fret: number): PathNote[] | null {
	const { spec, info } = ctx;
	const notes: PathNote[] = [];
	let midi = -1;
	for (const [i, string] of info.order.entries()) {
		const open = info.opens[string] ?? 0;
		for (const tone of groups[i % 2] ?? []) {
			midi = midi < 0 ? open + fret : nextTone(spec, midi);
			const f = midi - open;
			if (f < 0 || f > info.instrument.frets || (!ctx.allowOpen && f === 0)) return null;
			const note = pathNote(spec, info, string, f);
			if (note.tone !== tone) return null;
			notes.push(note);
		}
	}
	return notes;
}

/**
 * Two-string family: two notes per string across every string, so each pair of strings
 * climbs an octave (three octaves on six strings) and the hand moves up the neck. Two
 * versions: the 7–1 group or the 3–5 group on the lowest string.
 */
export function twoStringFamily(ctx: Context): Result {
	const { spec, info } = ctx;
	const [a, b] = twoStringGroups(spec);
	const maxShifts = info.order.length;
	return collect(
		[
			[a, b],
			[b, a]
		].map((groups, v) => {
			const id = `two-string-${v + 1}`;
			const first = groups[0] ?? [];
			const low = info.order[0] ?? 0;
			const pc = spec.tones[first[0] ?? 0]?.pc ?? 0;
			for (let fret = lowestFret(info, low, pc); fret <= info.instrument.frets; fret += 12) {
				const notes = twoStringNotes(ctx, groups, fret);
				if (!notes) continue;
				const [up] = search({
					info,
					profile: ctx.profile,
					direction: 'up',
					choices: notes.map((n) => [n]),
					maxShifts,
					allowJump: true
				});
				if (!up) return { family: 'two-string', slot: id, reason: 'no-fingering' };
				const span = (notes.at(-1)?.midi ?? 0) - (notes[0]?.midi ?? 0);
				return {
					id,
					family: 'two-string',
					name: { kind: 'two-string', first },
					inversion: first[0] ?? 0,
					octaves: Math.max(1, Math.floor(span / 12)),
					up,
					maxShifts,
					allowJump: true,
					warnings: []
				};
			}
			return { family: 'two-string', slot: id, reason: 'no-fit' };
		})
	);
}

/** A tapping run's notes, unfingered: which hand plays which note is the player's choice. */
export function unfingered(notes: readonly PathNote[], direction: 'up' | 'down'): Fingering {
	return {
		direction,
		notes: notes.map((n) => ({ ...n, finger: 0, hand: null })),
		shifts: [],
		cost: 0
	};
}

/**
 * Tapping family: the chord on one string, every chord tone once from the start tone
 * (1 3 5 7, 3 5 7 1 …), on every string and from every chord tone, at the lowest place it fits.
 */
export function tappingFamily(ctx: Context): Result {
	const { spec, info } = ctx;
	const items: (Draft | Unavailable)[] = [];
	for (const string of info.order)
		spec.tones.forEach((tone, inversion) => {
			const id = `tap-s${string}-i${inversion}`;
			const open = info.opens[string] ?? 0;
			let fret = lowestFret(info, string, tone.pc);
			if (fret === 0 && !ctx.allowOpen) fret = 12;
			const pitches = toneRun(spec, open + fret, spec.tones.length);
			const top = (pitches.at(-1) ?? 0) - open;
			if (top > info.instrument.frets) {
				items.push({ family: 'tapping', slot: id, reason: 'no-fit' });
				return;
			}
			items.push({
				id,
				family: 'tapping',
				name: { kind: 'tapping', string, inversion },
				inversion,
				octaves: 1,
				up: unfingered(
					pitches.map((m) => pathNote(spec, info, string, m - open)),
					'up'
				),
				maxShifts: 0,
				allowJump: false,
				warnings: []
			});
		});
	return collect(items);
}
