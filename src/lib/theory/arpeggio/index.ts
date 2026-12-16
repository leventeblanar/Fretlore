/**
 * The arpeggio engine: deterministic, tuning-independent arpeggio fingerings for every
 * three- and four-note chord type in Tonal. See ARPEGGIO_ENGINE_SPEC.md.
 */
import { chordSpec } from './chord-source.ts';
import { difficulty } from './difficulty.ts';
import { PROFILES, type ProfileId } from './ergonomics.ts';
import {
	cagedFamily,
	compactFamily,
	multiOctaveFamily,
	positionFamily,
	sweepFamily,
	type Context,
	type Draft,
	type Unavailable
} from './families.ts';
import { analyzeInstrument, GUITAR, type Instrument } from './instrument.ts';
import { pathNote } from './board.ts';
import { search } from './search.ts';
import {
	FAMILIES,
	type ArpeggioPattern,
	type Family,
	type FingeredNote,
	type PathNote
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
	compact: compactFamily,
	'multi-octave': multiOctaveFamily,
	sweep: sweepFamily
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
	const [down] = search({
		info: ctx.info,
		profile: ctx.profile,
		direction: 'down',
		choices: reversed.map((n) => [n]),
		maxShifts: d.maxShifts,
		sweep: d.sweep,
		allowJump: d.allowJump
	});
	if (!down) return null;
	const frets = d.up.notes.map((n) => n.fret);
	const diff = difficulty(d.up, ctx.info, d.family, d.octaves, ctx.profile);
	const warnings = [...d.warnings];
	if (diff.features.stretches) warnings.push('stretch');
	if (diff.features.rolls) warnings.push('roll');
	if (diff.features.openStrings) warnings.push('open-string');
	if (diff.features.shifts) warnings.push('shift');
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
		difficulty: diff,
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
	const pathOf = (p: { up: { notes: readonly { string: number; fret: number }[] } }) =>
		p.up.notes.map((n) => `${n.string}:${n.fret}`).join(' ');
	const compactPaths = new Set<string>();
	for (const family of FAMILIES) {
		if (req.families && !req.families.includes(family)) continue;
		const out = GENERATORS[family](ctx);
		unavailable.push(...out.unavailable);
		for (const d of out.drafts) {
			// A multi-octave route that needs no shift is the compact pattern again.
			if (family === 'compact') compactPaths.add(pathOf(d));
			else if (family === 'multi-octave' && compactPaths.has(pathOf(d))) {
				unavailable.push({ family, slot: d.id, reason: 'same-as-compact' });
				continue;
			}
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
	const maxShifts = p.family === 'multi-octave' ? p.octaves : 0;
	const sweep = p.family === 'sweep';
	const allowJump = p.family === 'multi-octave';
	const [up] = search({
		info,
		profile,
		direction: 'up',
		choices: notes.map((n) => [n]),
		maxShifts,
		sweep,
		allowJump
	});
	if (!up) return null;
	const shifted = assemble(ctx, {
		id: p.id,
		family: p.family,
		name: p.name,
		inversion: p.inversion,
		octaves: p.octaves,
		up,
		maxShifts,
		sweep,
		allowJump,
		warnings: p.warnings.filter((w) => w === 'truncated'),
		...(p.window ? { window: [p.window[0] + semitones, p.window[1] + semitones] } : {})
	});
	if (!shifted || validatePattern(shifted, instrument).length) return null;
	return shifted;
}
