/**
 * What the Arpeggios page shows, and how it is written to and read from the URL,
 * e.g. /arpeggios?root=Fs&q=m7&pos=3&oct=1&alt=2, or /arpeggios?pos=all for the whole neck.
 * Defaults are left out of the URL; anything invalid falls back to its default.
 */
import type { LabelMode } from '../fretboard/types.ts';
import { QUALITIES } from '../theory/chords.ts';
import { pitchClass } from '../theory/notes.ts';
import { rootName } from './chord-selection.ts';

export interface ArpeggioSelection {
	rootPc: number;
	/** Quality id: 'maj', 'm7b5'. */
	quality: string;
	/** Position id ('1' = from the root, '2' = from the next chord tone …); '' = the whole neck. */
	position: string;
	/** Show the position 12 frets higher, when it fits. */
	octave: boolean;
	/** Recorded variant of the position: '1' = the first one; '' = the generated route. */
	variant: string;
	label: Extract<LabelMode, 'name' | 'interval'>;
}

export const DEFAULT_ARPEGGIO_SELECTION: Readonly<ArpeggioSelection> = {
	rootPc: 0,
	quality: 'maj',
	position: '1',
	octave: false,
	variant: '',
	label: 'interval'
};

const toUrl = (s: string) => s.replace(/#/g, 's');

export function parseArpeggioSelection(params: Pick<URLSearchParams, 'get'>): ArpeggioSelection {
	const sel: ArpeggioSelection = { ...DEFAULT_ARPEGGIO_SELECTION };

	const root = params.get('root')?.match(/^([A-Ga-g])(s|#|b)?$/);
	if (root) {
		const accidental = root[2] === 's' ? '#' : (root[2] ?? '');
		sel.rootPc = pitchClass((root[1] ?? 'C').toUpperCase() + accidental);
	}

	const q = params.get('q');
	if (q && QUALITIES.some((x) => x.id === q)) sel.quality = q;

	const pos = params.get('pos');
	if (pos === 'all') sel.position = '';
	else if (pos && /^[1-4]$/.test(pos)) sel.position = pos;

	if (params.get('oct') === '1') sel.octave = true;
	const alt = params.get('alt');
	if (alt && /^[1-9]\d?$/.test(alt) && sel.position) sel.variant = alt;
	if (params.get('label') === 'name') sel.label = 'name';
	return sel;
}

export function serializeArpeggioSelection(sel: ArpeggioSelection): URLSearchParams {
	const params = new URLSearchParams();
	const d = DEFAULT_ARPEGGIO_SELECTION;
	if (sel.rootPc !== d.rootPc) params.set('root', toUrl(rootName(sel.rootPc, sel.quality)));
	if (sel.quality !== d.quality) params.set('q', sel.quality);
	if (sel.position !== d.position) params.set('pos', sel.position || 'all');
	if (sel.octave && sel.position) params.set('oct', '1');
	if (sel.variant && sel.position) params.set('alt', sel.variant);
	if (sel.label !== d.label) params.set('label', sel.label);
	return params;
}
