/**
 * What the Progressions page shows, and how it is written to and read from the URL,
 * e.g. /progressions?key=C&scale=major&prog=2.7p5-5.7n4qs13p7du-1p5&step=2
 * A progression item is a scale degree, with ".7" for the seventh chord ("5.7" = V7),
 * followed by how it is played, each part left out when it is the default:
 *   n<count><value>  notes and note value (q, e, s; triplets qt, t = eighth, st): n8e = 8 eighths
 *   s<high><low>     strings, 1 = the highest: s13 = the three thinnest strings
 *   p<fret>          the arpeggio position starting nearest this fret
 *   d<u|d>           run up or down only (the default goes up and back down)
 * With mode=chords the progression is held down as chords instead: round=<n> is the place on
 * the neck (1 = at the nut) and strings=<high><low> the strings the chords stay on.
 * Defaults (C major, an empty progression, arpeggios) are left out.
 */
import type { LabelMode } from '../fretboard/types.ts';
import { pitchClass } from '../theory/notes.ts';
import {
	NOTE_VALUES,
	type NoteValue,
	type RunDirection,
	type StringRange
} from '../theory/progressions.ts';
import { tonicName } from '../theory/scales.ts';

/** Only scales with supported triads and sevenths on every degree. */
export const PROGRESSION_SCALES: readonly string[] = [
	'major',
	'aeolian',
	'harmonic minor',
	'melodic minor',
	'dorian',
	'phrygian',
	'lydian',
	'mixolydian',
	'locrian'
];

/** Longest progression the URL keeps. */
export const MAX_ITEMS = 32;

/** Most notes one chord of the progression plays. */
export const MAX_NOTES = 32;

/** Strings the URL can name (8-string guitars). */
const MAX_STRINGS = 8;

export interface ProgressionItem {
	/** 1–7. */
	degree: number;
	/** Seventh chord instead of the triad. */
	seventh: boolean;
	/** Notes the chord's run plays, 1–MAX_NOTES. */
	count: number;
	value: NoteValue;
	/** Strings the run stays on; null = every string. */
	strings: StringRange | null;
	/** The arpeggio position starting nearest this fret; null = near the previous chord's. */
	fret: number | null;
	direction: RunDirection;
}

/** How a chord is played until the user changes it: eight eighths, up and down, every string. */
export const DEFAULT_RUN = {
	count: 8,
	value: 'eighth',
	strings: null,
	fret: null,
	direction: 'updown'
} as const satisfies Omit<ProgressionItem, 'degree' | 'seventh'>;

/** A chord with the default run. */
export function newItem(degree: number, seventh: boolean): ProgressionItem {
	return { degree, seventh, ...DEFAULT_RUN };
}

const VALUE_CODE: Record<NoteValue, string> = {
	quarter: 'q',
	eighth: 'e',
	sixteenth: 's',
	quarterTriplet: 'qt',
	eighthTriplet: 't',
	sixteenthTriplet: 'st'
};

/** Practise the progression as arpeggio runs, or as chords to hold down. */
export type ProgressionMode = 'arpeggios' | 'chords';

/** Fewest strings a chord is played on. */
const MIN_CHORD_STRINGS = 3;

export interface ProgressionSelection {
	mode: ProgressionMode;
	tonicPc: number;
	scale: string;
	items: ProgressionItem[];
	/** Index of the chord in focus within the progression. */
	step: number;
	/** Chords mode: index of the round, from the nut up. */
	round: number;
	/** Chords mode: strings the chords stay on; null = any. */
	chordStrings: StringRange | null;
	label: Extract<LabelMode, 'name' | 'interval'>;
}

export const DEFAULT_PROGRESSION_SELECTION: Readonly<ProgressionSelection> = {
	mode: 'arpeggios',
	tonicPc: 0,
	scale: 'major',
	items: [],
	step: 0,
	round: 0,
	chordStrings: null,
	label: 'interval'
};

/** URL code of each run direction ('b': down and back up); `updown` is the default. */
const DIRECTION_CODE: Readonly<Record<RunDirection, string>> = {
	updown: '',
	up: 'u',
	down: 'd',
	downup: 'b'
};
const DIRECTIONS = Object.keys(DIRECTION_CODE) as RunDirection[];

function encodeItem(i: ProgressionItem): string {
	let token = `${i.degree}${i.seventh ? '.7' : ''}`;
	if (i.count !== DEFAULT_RUN.count || i.value !== DEFAULT_RUN.value) {
		token += `n${i.count}${VALUE_CODE[i.value]}`;
	}
	if (i.strings) token += `s${i.strings.high}${i.strings.low}`;
	if (i.fret !== null) token += `p${i.fret}`;
	if (i.direction !== DEFAULT_RUN.direction) token += `d${DIRECTION_CODE[i.direction]}`;
	return token;
}

const ITEM =
	/^([1-7])(\.7)?(?:n(\d{1,2})(qt|st|[qets]))?(?:s([1-8])([1-8]))?(?:p(\d{1,2}))?(?:d([udb]))?$/;

function decodeItem(token: string): ProgressionItem | null {
	const m = token.match(ITEM);
	if (!m) return null;
	const item = newItem(Number(m[1]), m[2] !== undefined);
	const count = Number(m[3]);
	const value = NOTE_VALUES.find((v) => VALUE_CODE[v] === m[4]);
	if (value && count >= 1 && count <= MAX_NOTES) {
		item.count = count;
		item.value = value;
	}
	const high = Number(m[5]);
	const low = Number(m[6]);
	if (high >= 1 && high <= low && low <= MAX_STRINGS) item.strings = { high, low };
	if (m[7] !== undefined) item.fret = Number(m[7]);
	const direction = DIRECTIONS.find((d) => DIRECTION_CODE[d] === m[8]);
	if (direction) item.direction = direction;
	return item;
}

/** '2.7-5.7n4q-1p5' → ii7, V7 (four quarters), I (triad, position near the 5th fret). */
export function encodeItems(items: readonly ProgressionItem[]): string {
	return items.map(encodeItem).join('-');
}

export function decodeItems(text: string): ProgressionItem[] {
	return text
		.split('-')
		.slice(0, MAX_ITEMS)
		.flatMap((token) => decodeItem(token) ?? []);
}

export function parseProgressionSelection(
	params: Pick<URLSearchParams, 'get'>
): ProgressionSelection {
	const sel: ProgressionSelection = { ...DEFAULT_PROGRESSION_SELECTION, items: [] };

	const scale = params.get('scale')?.replace(/-/g, ' ');
	if (scale && PROGRESSION_SCALES.includes(scale)) sel.scale = scale;

	const key = params.get('key')?.match(/^([A-Ga-g])(s|#|b)?$/);
	if (key) {
		const accidental = key[2] === 's' ? '#' : (key[2] ?? '');
		sel.tonicPc = pitchClass((key[1] ?? 'C').toUpperCase() + accidental);
	}

	sel.items = decodeItems(params.get('prog') ?? '');

	const step = Number(params.get('step'));
	if (Number.isInteger(step) && step >= 1 && step <= sel.items.length) sel.step = step - 1;

	if (params.get('mode') === 'chords') {
		sel.mode = 'chords';
		const round = Number(params.get('round'));
		if (Number.isInteger(round) && round >= 1) sel.round = round - 1;
		const strings = params.get('strings')?.match(/^([1-8])([1-8])$/);
		const high = Number(strings?.[1]);
		const low = Number(strings?.[2]);
		if (low - high + 1 >= MIN_CHORD_STRINGS) sel.chordStrings = { high, low };
	}

	if (params.get('label') === 'name') sel.label = 'name';
	return sel;
}

export function serializeProgressionSelection(sel: ProgressionSelection): URLSearchParams {
	const params = new URLSearchParams();
	const d = DEFAULT_PROGRESSION_SELECTION;
	if (sel.tonicPc !== d.tonicPc || sel.scale !== d.scale) {
		params.set('key', tonicName(sel.tonicPc, sel.scale).replace('#', 's'));
	}
	if (sel.scale !== d.scale) params.set('scale', sel.scale.replace(/ /g, '-'));
	if (sel.items.length) params.set('prog', encodeItems(sel.items));
	if (sel.step > 0 && sel.step < sel.items.length) params.set('step', String(sel.step + 1));
	if (sel.mode === 'chords') {
		params.set('mode', sel.mode);
		if (sel.round > 0 && sel.items.length) params.set('round', String(sel.round + 1));
		if (sel.chordStrings) {
			params.set('strings', `${sel.chordStrings.high}${sel.chordStrings.low}`);
		}
	}
	if (sel.label !== d.label) params.set('label', sel.label);
	return params;
}

/** Move the item at `from` so that it lands before the item now at `to` (to = length: the end). */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
	const item = list[from];
	if (item === undefined) return [...list];
	const rest = list.filter((_, i) => i !== from);
	const at = to > from ? to - 1 : to;
	return [...rest.slice(0, at), item, ...rest.slice(at)];
}

/** Insert `item` before position `at` (at = length: the end). */
export function insertItem<T>(list: readonly T[], item: T, at: number): T[] {
	return [...list.slice(0, at), item, ...list.slice(at)];
}
