/**
 * What the Chords page shows, and how it is written to and read from the URL,
 * e.g. /chords?root=Fs&q=m7&add=9,11&region=5&inv=1&v=x-9-7-9-9-x
 * or, by bass string: /chords?view=string&bass=1 (0 = the lowest string), &mode=full for full voicings
 * instead of close triads, &oct=1 for the shape 12 frets up.
 * Defaults are left out of the URL; anything invalid falls back to its default.
 */
import type { LabelMode } from '../fretboard/types.ts';
import { ADDED_TONES, QUALITIES, findQuality } from '../theory/chords.ts';
import { pitchClass } from '../theory/notes.ts';
import { tonicName } from '../theory/scales.ts';
import { MAX_STRINGS } from '../theory/tuning.ts';
import { REGIONS } from '../theory/voicings.ts';

export type InversionFilter = 'all' | '0' | '1' | '2' | '3';

/** Look for voicings in a fret region, or with the bass on one string anywhere on the neck. */
export type ChordView = 'region' | 'string';

/** In the string view: close shapes on adjacent strings (1-3-5, 3-5-1, 5-1-3), or full voicings. */
export type StringMode = 'close' | 'full';

/**
 * Strings the bass can be on in the string view: all but the top two (low E, A, D, G on a
 * 6-string). The URL may name any of them for the largest guitar; the page checks the tuning.
 */
export function bassStrings(stringCount: number): number[] {
	return Array.from({ length: Math.max(0, stringCount - 2) }, (_, i) => i);
}

export interface ChordSelection {
	frets: 22 | 24;
	rootPc: number;
	/** Quality id: 'maj', 'm7b5'. */
	quality: string;
	/** Added tone ids in canonical order: ['9', '#11']. */
	added: string[];
	view: ChordView;
	/** Index into REGIONS (region view). */
	region: number;
	/** Bass string, 0 = the lowest string (string view). */
	bass: number;
	/** String view: close shapes or full voicings. */
	mode: StringMode;
	/** String view: show the chosen shape 12 frets higher, when it fits. */
	octave: boolean;
	inversion: InversionFilter;
	/** Selected voicing id ('x-3-2-0-1-0'); '' = the best one. */
	voicing: string;
	label: Extract<LabelMode, 'name' | 'interval'>;
}

export const DEFAULT_CHORD_SELECTION: Readonly<ChordSelection> = {
	frets: 24,
	rootPc: 0,
	quality: 'maj',
	added: [],
	view: 'region',
	region: 0,
	bass: 1,
	mode: 'close',
	octave: false,
	inversion: 'all',
	voicing: '',
	label: 'interval'
};

/** How to spell the root: flats or sharps, whichever reads better for the chord's third. */
export function rootName(rootPc: number, quality: string): string {
	const minor = findQuality(quality)?.intervals.includes('3m');
	return tonicName(rootPc, minor ? 'aeolian' : 'major');
}

const toUrl = (s: string) => s.replace(/#/g, 's');
const fromUrl = (s: string) => s.replace(/s/g, '#');

export function parseChordSelection(params: Pick<URLSearchParams, 'get'>): ChordSelection {
	const sel: ChordSelection = { ...DEFAULT_CHORD_SELECTION, added: [] };

	const root = params.get('root')?.match(/^([A-Ga-g])(s|#|b)?$/);
	if (root) {
		const accidental = root[2] === 's' ? '#' : (root[2] ?? '');
		sel.rootPc = pitchClass((root[1] ?? 'C').toUpperCase() + accidental);
	}

	const q = params.get('q');
	if (q && QUALITIES.some((x) => x.id === q)) sel.quality = q;

	const added = new Set((params.get('add') ?? '').split(',').map(fromUrl));
	sel.added = ADDED_TONES.filter((t) => added.has(t.id)).map((t) => t.id);

	const region = REGIONS.findIndex((r) => String(r.minFret) === params.get('region'));
	if (region >= 0) sel.region = region;

	if (params.get('view') === 'string') sel.view = 'string';
	const bass = Number(params.get('bass'));
	if (bassStrings(MAX_STRINGS).includes(bass) && params.get('bass') !== null) sel.bass = bass;
	if (params.get('mode') === 'full') sel.mode = 'full';
	if (params.get('oct') === '1') sel.octave = true;

	const inv = params.get('inv');
	if (inv === '0' || inv === '1' || inv === '2' || inv === '3') sel.inversion = inv;

	const v = params.get('v') ?? '';
	if (/^([x0-9]{1,2}-){5}[x0-9]{1,2}$/.test(v)) sel.voicing = v;

	if (params.get('label') === 'name') sel.label = 'name';
	if (params.get('frets') === '22') sel.frets = 22;
	return sel;
}

export function serializeChordSelection(sel: ChordSelection): URLSearchParams {
	const params = new URLSearchParams();
	const d = DEFAULT_CHORD_SELECTION;
	if (sel.rootPc !== d.rootPc) params.set('root', toUrl(rootName(sel.rootPc, sel.quality)));
	if (sel.quality !== d.quality) params.set('q', sel.quality);
	if (sel.added.length) params.set('add', sel.added.map(toUrl).join(','));
	if (sel.view !== d.view) params.set('view', sel.view);
	if (sel.view === 'region' && sel.region !== d.region) {
		params.set('region', String(REGIONS[sel.region]?.minFret ?? 0));
	}
	if (sel.view === 'string') {
		if (sel.bass !== d.bass) params.set('bass', String(sel.bass));
		if (sel.mode !== d.mode) params.set('mode', sel.mode);
		if (sel.octave) params.set('oct', '1');
	}
	if (sel.inversion !== d.inversion) params.set('inv', sel.inversion);
	if (sel.voicing) params.set('v', sel.voicing);
	if (sel.label !== d.label) params.set('label', sel.label);
	if (sel.frets !== d.frets) params.set('frets', String(sel.frets));
	return params;
}
