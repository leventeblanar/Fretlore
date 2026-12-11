/**
 * What the Progressions page shows, and how it is written to and read from the URL,
 * e.g. /progressions?key=C&scale=major&prog=2.7-5.7-1.7&step=2&region=7
 * A progression item is a scale degree, with ".7" for the seventh chord: "5.7" = V7.
 * Defaults (A harmonic minor, an empty progression, around the 5th fret) are left out.
 */
import { SCALES } from '../catalog.ts';
import type { LabelMode } from '../fretboard/types.ts';
import { hasSevenNotes } from '../theory/diatonic.ts';
import { pitchClass } from '../theory/notes.ts';
import { tonicName } from '../theory/scales.ts';
import { REGIONS } from '../theory/voicings.ts';

/** Scales the page offers: the seven-note ones (no pentatonics). */
export const PROGRESSION_SCALES = SCALES.filter((s) => hasSevenNotes('C', s.id));

/** Longest progression the URL keeps. */
export const MAX_ITEMS = 32;

export interface ProgressionItem {
	/** 1–7. */
	degree: number;
	/** Seventh chord instead of the triad. */
	seventh: boolean;
}

export interface ProgressionSelection {
	tonicPc: number;
	scale: string;
	items: ProgressionItem[];
	/** Index of the chord in focus within the progression. */
	step: number;
	/** Index into REGIONS: where on the neck to play the arpeggios. */
	region: number;
	label: Extract<LabelMode, 'name' | 'interval'>;
}

export const DEFAULT_PROGRESSION_SELECTION: Readonly<ProgressionSelection> = {
	tonicPc: 9,
	scale: 'harmonic minor',
	items: [],
	step: 0,
	region: Math.max(
		0,
		REGIONS.findIndex((r) => r.minFret === 5)
	),
	label: 'interval'
};

/** '2.7-5.7-1' → ii7, V7, I (triad). */
export function encodeItems(items: readonly ProgressionItem[]): string {
	return items.map((i) => `${i.degree}${i.seventh ? '.7' : ''}`).join('-');
}

export function decodeItems(text: string): ProgressionItem[] {
	return text
		.split('-')
		.slice(0, MAX_ITEMS)
		.flatMap((token) => {
			const m = token.match(/^([1-7])(\.7)?$/);
			return m ? [{ degree: Number(m[1]), seventh: m[2] !== undefined }] : [];
		});
}

export function parseProgressionSelection(
	params: Pick<URLSearchParams, 'get'>
): ProgressionSelection {
	const sel: ProgressionSelection = { ...DEFAULT_PROGRESSION_SELECTION, items: [] };

	const scale = params.get('scale')?.replace(/-/g, ' ');
	if (scale && PROGRESSION_SCALES.some((s) => s.id === scale)) sel.scale = scale;

	const key = params.get('key')?.match(/^([A-Ga-g])(s|#|b)?$/);
	if (key) {
		const accidental = key[2] === 's' ? '#' : (key[2] ?? '');
		sel.tonicPc = pitchClass((key[1] ?? 'C').toUpperCase() + accidental);
	}

	sel.items = decodeItems(params.get('prog') ?? '');

	const step = Number(params.get('step'));
	if (Number.isInteger(step) && step >= 1 && step <= sel.items.length) sel.step = step - 1;

	const region = REGIONS.findIndex((r) => String(r.minFret) === params.get('region'));
	if (region >= 0) sel.region = region;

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
	if (sel.region !== d.region) params.set('region', String(REGIONS[sel.region]?.minFret ?? 0));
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
