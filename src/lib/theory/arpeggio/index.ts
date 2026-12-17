/**
 * The arpeggio engine: deterministic, tuning-independent arpeggio fingerings for every
 * three- and four-note chord type in Tonal. See ARPEGGIO_ENGINE_SPEC.md.
 */
import { chordSpec } from './chord-source.ts';
import { PROFILES, type ProfileId } from './ergonomics.ts';
import {
	cagedFamily,
	positionFamily,
	tappingFamily,
	twoStringFamily,
	unfingered,
	type Context,
	type Draft,
	type Unavailable
} from './families.ts';
import { analyzeInstrument, GUITAR, type Instrument, type InstrumentInfo } from './instrument.ts';
import { pathNote } from './board.ts';
import { search } from './search.ts';
import {
	FAMILIES,
	type ArpeggioPattern,
	type Family,
	type FingeredNote,
	type PathNote,
	type PatternName
} from './types.ts';
import { validatePattern } from './validate.ts';

export * from './types.ts';
export { arpeggioChordTypes, chordSpec, findChordType, type ChordSpec } from './chord-source.ts';
export { GUITAR, analyzeInstrument, type Instrument } from './instrument.ts';
export { PROFILES, PROFILE_IDS, type ProfileId } from './ergonomics.ts';
export { noteMap } from './board.ts';
export { validatePattern, type Violation } from './validate.ts';

export interface ArpeggioRequest {
	/** Spelled root: 'C', 'F#', 'Bb'. */
	root: string;
	/** Chord type id or any Tonal alias: 'maj7', 'm7b5', 'half-diminished'. */
	type: string;
	instrument?: Instrument;
	families?: readonly Family[];
	profile?: ProfileId;
	/** Allow open strings (default true). */
	allowOpen?: boolean;
}

export interface ArpeggioResult {
	patterns: ArpeggioPattern[];
	unavailable: Unavailable[];
}

const GENERATORS: Record<
	Family,
	(ctx: Context) => { drafts: Draft[]; unavailable: Unavailable[] }
> = {
	position: positionFamily,
	caged: cagedFamily,
	'two-string': twoStringFamily,
	tapping: tappingFamily
};

const strip = (n: FingeredNote): PathNote => ({
	string: n.string,
	fret: n.fret,
	midi: n.midi,
	pc: n.pc,
	tone: n.tone,
	label: n.label,
	name: n.name
});

function assemble(ctx: Context, d: Draft): ArpeggioPattern | null {
	const reversed = [...d.up.notes].reverse().map(strip);
	const [down] =
		d.family === 'tapping'
			? [unfingered(reversed, 'down')]
			: search({
					info: ctx.info,
					profile: ctx.profile,
					direction: 'down',
					choices: reversed.map((n) => [n]),
					maxShifts: d.maxShifts,
					allowJump: d.allowJump
				});
	if (!down) return null;
	const frets = d.up.notes.map((n) => n.fret);
	const warnings = [...d.warnings];
	const notes = d.up.notes;
	if (notes.some((n) => n.event === 'stretch-low' || n.event === 'stretch-high'))
		warnings.push('stretch');
	if (notes.some((n) => n.event === 'roll')) warnings.push('roll');
	if (notes.some((n) => n.fret === 0)) warnings.push('open-string');
	if (d.up.shifts.length) warnings.push('shift');
	return {
		id: d.id,
		family: d.family,
		name: d.name,
		chord: ctx.spec,
		inversion: d.inversion,
		octaves: d.octaves,
		up: d.up,
		down,
		minFret: Math.min(...frets),
		maxFret: Math.max(...frets),
		...(d.window ? { window: d.window } : {}),
		profile: ctx.profile.id,
		warnings
	};
}

/** True under Vitest and the dev server: invalid patterns throw instead of being dropped. */
const strict = typeof process !== 'undefined' && process.env?.VITEST === 'true';

/** Every pattern of the requested families for one chord, validated. */
export function generateArpeggios(req: ArpeggioRequest): ArpeggioResult {
	const instrument = req.instrument ?? GUITAR;
	const ctx: Context = {
		spec: chordSpec(req.root, req.type),
		info: analyzeInstrument(instrument),
		profile: PROFILES[req.profile ?? 'standard'],
		allowOpen: req.allowOpen ?? true
	};
	const patterns: ArpeggioPattern[] = [];
	const unavailable: Unavailable[] = [];
	for (const family of FAMILIES) {
		if (req.families && !req.families.includes(family)) continue;
		const out = GENERATORS[family](ctx);
		unavailable.push(...out.unavailable);
		for (const d of out.drafts) {
			const p = assemble(ctx, d);
			if (!p) {
				unavailable.push({ family, slot: d.id, reason: 'no-descending-fingering' });
				continue;
			}
			const violations = validatePattern(p, instrument);
			if (violations.length) {
				if (strict)
					throw new Error(
						`invalid pattern ${p.id} of ${p.chord.symbol}: ${JSON.stringify(violations)}`
					);
				unavailable.push({ family, slot: d.id, reason: 'invalid' });
				continue;
			}
			patterns.push(p);
		}
	}
	return { patterns, unavailable };
}

/**
 * A pattern's name after a move: a symmetric chord's shape moved by a minor or major third
 * starts on another chord tone, so the names that count from the start tone follow it.
 */
function renamed(
	p: ArpeggioPattern,
	notes: readonly PathNote[],
	info: InstrumentInfo
): PatternName {
	const n = p.name;
	const first = notes[0]?.tone ?? 0;
	if (n.kind === 'from')
		return { kind: 'from', interval: Number.parseInt(p.chord.tones[first]?.interval ?? '1', 10) };
	if (n.kind === 'two-string') {
		const low = info.order[0] ?? 0;
		return { kind: 'two-string', first: notes.filter((x) => x.string === low).map((x) => x.tone) };
	}
	if (n.kind === 'tapping') return { ...n, inversion: first };
	return n;
}

/**
 * The same pattern `semitones` frets higher (12 = an octave up), fingered again: open
 * strings become fretted notes, so the fingers can change. Null if it leaves the neck or
 * cannot be fingered there.
 */
export function shiftPattern(
	p: ArpeggioPattern,
	semitones: number,
	instrument: Instrument = GUITAR
): ArpeggioPattern | null {
	const info = analyzeInstrument(instrument);
	const profile = PROFILES[p.profile];
	if (p.up.notes.some((n) => n.fret + semitones < 0 || n.fret + semitones > instrument.frets))
		return null;
	const ctx: Context = { spec: p.chord, info, profile, allowOpen: true };
	const notes = p.up.notes.map((n) => pathNote(p.chord, info, n.string, n.fret + semitones));
	const maxShifts = p.family === 'two-string' ? info.order.length : 0;
	const allowJump = p.family === 'two-string';
	const [up] =
		p.family === 'tapping'
			? [unfingered(notes, 'up')]
			: search({
					info,
					profile,
					direction: 'up',
					choices: notes.map((n) => [n]),
					maxShifts,
					allowJump
				});
	if (!up) return null;
	const shifted = assemble(ctx, {
		id: p.id,
		family: p.family,
		name: renamed(p, up.notes, info),
		inversion: up.notes[0]?.tone ?? p.inversion,
		octaves: p.octaves,
		up,
		maxShifts,
		allowJump,
		warnings: p.warnings.filter((w) => w === 'truncated'),
		...(p.window ? { window: [p.window[0] + semitones, p.window[1] + semitones] } : {})
	});
	if (!shifted || validatePattern(shifted, instrument).length) return null;
	return shifted;
}

/**
 * How many frets `b` lies above `a` if it is the same shape (same strings in the same
 * order, every fret moved by the same amount); null otherwise.
 */
export function shapeOffset(a: ArpeggioPattern, b: ArpeggioPattern): number | null {
	const x = a.up.notes;
	const y = b.up.notes;
	if (x.length !== y.length || !x.length) return null;
	const d = (y[0]?.fret ?? 0) - (x[0]?.fret ?? 0);
	return x.every((n, i) => n.string === y[i]?.string && n.fret + d === y[i]?.fret) ? d : null;
}

/**
 * A symmetric chord (dim7, aug) repeats every few frets, so the patterns of a family are
 * often one shape at several places: keep the first of each shape, the others are its
 * placements. Tapping keeps every run (its start tone is picked separately); other
 * chords are returned unchanged.
 */
export function distinctShapes(patterns: readonly ArpeggioPattern[]): ArpeggioPattern[] {
	const kept: ArpeggioPattern[] = [];
	for (const p of patterns) {
		const merge = p.chord.symmetric !== null && p.family !== 'tapping';
		if (merge && kept.some((k) => k.family === p.family && shapeOffset(k, p) !== null)) continue;
		kept.push(p);
	}
	return kept;
}

/** The step a pattern moves by without changing its shape or chord: the chord's symmetry period (dim7: 3 frets, aug: 4), else an octave. Tapping runs move by octaves. */
export function placementStep(p: ArpeggioPattern): number {
	return p.family !== 'tapping' && p.chord.symmetric ? p.chord.symmetric : 12;
}

export interface Placement {
	/** Frets from the pattern as generated (negative: towards the nut). */
	shift: number;
	pattern: ArpeggioPattern;
}

/**
 * Every place on the neck the same shape can be played, in steps of `placementStep`
 * (the pattern itself is shift 0), lowest first. A place is left out if the shape or its
 * window leaves the neck, or it cannot be fingered there.
 */
export function placements(p: ArpeggioPattern, instrument: Instrument = GUITAR): Placement[] {
	const step = placementStep(p);
	const lo = Math.min(p.minFret, p.window?.[0] ?? p.minFret);
	const hi = Math.max(p.maxFret, p.window?.[1] ?? p.maxFret);
	const out: Placement[] = [];
	for (let shift = -Math.floor(lo / step) * step; hi + shift <= instrument.frets; shift += step) {
		const pattern = shift === 0 ? p : shiftPattern(p, shift, instrument);
		if (pattern) out.push({ shift, pattern });
	}
	return out;
}
