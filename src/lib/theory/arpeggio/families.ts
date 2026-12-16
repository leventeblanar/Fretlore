/** The pattern families: what to play (targets and allowed locations) for each slot. */
import { distinctInversions, type ChordSpec } from './chord-source.ts';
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
	sweep: boolean;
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
		sweep: false,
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
 * the lowest string in the first octave (frets 0–11). Works for any tuning.
 */
export function positionFamily(ctx: Context): Result {
	const { spec, info } = ctx;
	const low = lowestString(info);
	const open = info.opens[low] ?? 0;
	return collect(
		spec.tones.map((tone, i) => {
			const start = (tone.pc - (open % 12) + 12) % 12;
			const interval = Number.parseInt(tone.interval, 10);
			return windowPattern(
				ctx,
				'position',
				String(i + 1),
				{ kind: 'from', interval },
				allStrings(info),
				[start, start + 4],
				[start, start + 4]
			);
		})
	);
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

/** Strings from `from` upwards in pitch order. */
const stringsFrom = (info: InstrumentInfo, from: number) => info.order.slice(info.rank[from] ?? 0);

/** The lowest fret ≥ 0 where a chord tone sits on a string. */
function lowestFret(info: InstrumentInfo, string: number, pc: number): number {
	return (pc - ((info.opens[string] ?? 0) % 12) + 12) % 12;
}

function octavePattern(
	ctx: Context,
	family: 'compact' | 'multi-octave',
	string: number,
	inversion: number,
	octaves: number
): Draft | Unavailable {
	const { spec, info } = ctx;
	const id = `${family}-s${string}-i${inversion}-o${octaves}`;
	const tone = spec.tones[inversion];
	if (!tone) return { family, slot: id, reason: 'no-tone' };
	const allowed = new Set(stringsFrom(info, string));
	const keep = (s: number, f: number) => allowed.has(s) && openOk(ctx)(s, f);
	const count = octaves * spec.tones.length + 1;
	const maxShifts = family === 'compact' ? 0 : octaves;
	const allowJump = family === 'multi-octave';
	// The lowest place the tone sits on the start string, else an octave up.
	for (let fret = lowestFret(info, string, tone.pc); fret <= info.instrument.frets; fret += 12) {
		if (!ctx.allowOpen && fret === 0) continue;
		const start = (info.opens[string] ?? 0) + fret;
		const pitches = toneRun(spec, start, count);
		const choices = pitches.map((m, k) =>
			k === 0 ? [pathNote(spec, info, string, fret)] : locations(spec, info, m, keep)
		);
		// One best route per slot: keeping one fingering per state is exact for the best one.
		const [up] = search({
			info,
			profile: ctx.profile,
			direction: 'up',
			choices,
			maxShifts,
			allowJump,
			keep: 1
		});
		if (up)
			return {
				id,
				family,
				name: { kind: 'string', family, string, inversion, octaves },
				inversion,
				octaves,
				up,
				maxShifts,
				sweep: false,
				allowJump,
				warnings: []
			};
	}
	return { family, slot: id, reason: family === 'compact' ? 'no-compact-fit' : 'no-fit' };
}

function octaveFamily(
	ctx: Context,
	family: 'compact' | 'multi-octave',
	octaveCounts: number[]
): Result {
	const { spec, info } = ctx;
	const items: (Draft | Unavailable)[] = [];
	for (const octaves of octaveCounts)
		for (const string of info.order)
			for (const inversion of distinctInversions(spec)) {
				// Need room above the start string: at least one string per octave.
				if (info.order.length - (info.rank[string] ?? 0) < Math.min(3, octaves + 1)) continue;
				items.push(octavePattern(ctx, family, string, inversion, octaves));
			}
	return collect(items);
}

export const compactFamily = (ctx: Context) => octaveFamily(ctx, 'compact', [1, 2]);
export const multiOctaveFamily = (ctx: Context) => octaveFamily(ctx, 'multi-octave', [2, 3]);

/**
 * Runs of consecutive strings whose physical order is also their pitch order (re-entrant
 * strings break a run), `n` strings long.
 */
function sweepRuns(info: InstrumentInfo, n: number): number[][] {
	const out: number[][] = [];
	for (let s = 0; s + n <= info.opens.length; s++) {
		const run = Array.from({ length: n }, (_, i) => s + i);
		if (run.every((x, i) => i === 0 || (info.rank[x] ?? 0) === (info.rank[x - 1] ?? 0) + 1))
			out.push(run);
	}
	return out;
}

/**
 * Notes of a sweep: one per string, two on the bottom string if needed. With `finish`,
 * one or two more notes on the top string when they end the sweep on its starting tone.
 */
function sweepNotes(ctx: Context, run: number[], fret: number, finish: boolean): PathNote[] | null {
	const { spec, info } = ctx;
	const first = run[0] ?? 0;
	const notes: PathNote[] = [pathNote(spec, info, first, fret)];
	let at = 0;
	let onBottom = 1;
	let midi = notes[0]?.midi ?? 0;
	while (at < run.length - 1) {
		const next = nextTone(spec, midi);
		const s = run[at + 1] ?? 0;
		const f = next - (info.opens[s] ?? 0);
		if (f >= 0) {
			at++;
			notes.push(pathNote(spec, info, s, f));
		} else if (at === 0 && onBottom < 2) {
			onBottom++;
			notes.push(pathNote(spec, info, first, next - (info.opens[first] ?? 0)));
		} else return null;
		midi = next;
	}
	// Finish on the starting tone if one or two more notes on the top string get there.
	const top = run.at(-1) ?? 0;
	const maxExtra = finish ? (spec.tones.length === 4 && run.length >= 6 ? 2 : 1) : 0;
	const extra: PathNote[] = [];
	for (let m = midi; extra.length < maxExtra;) {
		m = nextTone(spec, m);
		const f = m - (info.opens[top] ?? 0);
		if (f > info.instrument.frets) break;
		extra.push(pathNote(spec, info, top, f));
		if (extra.at(-1)?.tone === notes[0]?.tone) {
			notes.push(...extra);
			break;
		}
	}
	if (notes.some((n) => n.fret > info.instrument.frets || (!ctx.allowOpen && n.fret === 0)))
		return null;
	return notes;
}

/** Most extra cost the finishing top-string notes of a sweep may add. */
const FINISH_BUDGET = 12;

export function sweepFamily(ctx: Context): Result {
	const { spec, info } = ctx;
	const items: (Draft | Unavailable)[] = [];
	for (let n = 3; n <= Math.min(6, info.opens.length); n++) {
		for (const run of sweepRuns(info, n)) {
			const first = run[0] ?? 0;
			for (const inversion of distinctInversions(spec)) {
				const id = `sweep-s${first}-${n}-i${inversion}`;
				const tone = spec.tones[inversion];
				let draft: Draft | null = null;
				for (
					let fret = lowestFret(info, first, tone?.pc ?? 0);
					fret <= info.instrument.frets && !draft;
					fret += 12
				) {
					// The finishing top notes only when they cost little more than stopping without them.
					const finger = (notes: PathNote[] | null) =>
						notes
							? search({
									info,
									profile: ctx.profile,
									direction: 'up',
									choices: notes.map((x) => [x]),
									maxShifts: 0,
									sweep: true
								})[0]
							: undefined;
					const plain = finger(sweepNotes(ctx, run, fret, false));
					const finished = finger(sweepNotes(ctx, run, fret, true));
					const up =
						finished && (!plain || finished.cost - plain.cost <= FINISH_BUDGET) ? finished : plain;
					const notes = up?.notes ?? [];
					if (up)
						draft = {
							id,
							family: 'sweep',
							name: { kind: 'sweep', from: first, strings: n, inversion },
							inversion,
							octaves: Math.max(
								1,
								Math.floor(((notes.at(-1)?.midi ?? 0) - (notes[0]?.midi ?? 0)) / 12)
							),
							up,
							maxShifts: 0,
							sweep: true,
							allowJump: false,
							warnings: []
						};
				}
				items.push(draft ?? { family: 'sweep', slot: id, reason: 'no-fit' });
			}
		}
	}
	return collect(items);
}
