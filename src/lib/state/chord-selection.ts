/**
 * What the Chords page shows, and how it is written to and read from the URL,
 * e.g. /chords?root=Fs&q=m7&add=9,11&region=5&inv=1&v=x-9-7-9-9-x
 * Defaults are left out of the URL; anything invalid falls back to its default.
 */
import type { LabelMode } from '../fretboard/types.ts';
import { ADDED_TONES, QUALITIES } from '../theory/chords.ts';
import { pitchClass } from '../theory/notes.ts';
import { tonicName } from '../theory/scales.ts';
import { REGIONS } from '../theory/voicings.ts';

export type InversionFilter = 'all' | '0' | '1' | '2' | '3';

export interface ChordSelection {
	rootPc: number;
	/** Quality id: 'maj', 'm7b5'. */
	quality: string;
	/** Added tone ids in canonical order: ['9', '#11']. */
	added: string[];
	/** Index into REGIONS. */
	region: number;
	inversion: InversionFilter;
	/** Selected voicing id ('x-3-2-0-1-0'); '' = the best one. */
	voicing: string;
	label: Extract<LabelMode, 'name' | 'interval'>;
}

export const DEFAULT_CHORD_SELECTION: Readonly<ChordSelection> = {
	rootPc: 0,
	quality: 'maj',
	added: [],
	region: 0,
	inversion: 'all',
	voicing: '',
	label: 'interval'
};

/** How to spell the root: flats or sharps, whichever reads better for the chord's third. */
export function rootName(rootPc: number, quality: string): string {
	const minor = QUALITIES.find((q) => q.id === quality)?.intervals.includes('3m');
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

	const inv = params.get('inv');
	if (inv === '0' || inv === '1' || inv === '2' || inv === '3') sel.inversion = inv;

	const v = params.get('v') ?? '';
	if (/^([x0-9]{1,2}-){5}[x0-9]{1,2}$/.test(v)) sel.voicing = v;

	if (params.get('label') === 'name') sel.label = 'name';
	return sel;
}

export function serializeChordSelection(sel: ChordSelection): URLSearchParams {
	const params = new URLSearchParams();
	const d = DEFAULT_CHORD_SELECTION;
	if (sel.rootPc !== d.rootPc) params.set('root', toUrl(rootName(sel.rootPc, sel.quality)));
	if (sel.quality !== d.quality) params.set('q', sel.quality);
	if (sel.added.length) params.set('add', sel.added.map(toUrl).join(','));
	if (sel.region !== d.region) params.set('region', String(REGIONS[sel.region]?.minFret ?? 0));
	if (sel.inversion !== d.inversion) params.set('inv', sel.inversion);
	if (sel.voicing) params.set('v', sel.voicing);
	if (sel.label !== d.label) params.set('label', sel.label);
	return params;
}
