/**
 * What the Arpeggios page shows, and how it is written to and read from the URL,
 * e.g. /arpeggios?root=Fs&q=m7&fam=tapping&pos=tap-s3-i1&shift=12, or /arpeggios?pos=all
 * for the whole neck. Defaults are left out of the URL; anything invalid falls back to
 * its default. A pattern id the chord does not have is fixed by the page.
 */
import { ARPEGGIO_QUALITIES } from '../catalog.ts';
import type { LabelMode } from '../fretboard/types.ts';
import { FAMILIES, type Family } from '../theory/arpeggio/types.ts';
import { pitchClass } from '../theory/notes.ts';
import { rootName } from './chord-selection.ts';

export interface ArpeggioSelection {
	frets: 22 | 24;
	rootPc: number;
	/** Quality id: 'maj', 'm7b5', or any other Tonal three- or four-note type id. */
	quality: string;
	family: Family;
	/** Pattern id within the family ('1', 'caged-E', 'two-string-2', 'tap-s3-i0'); '' = the whole neck. */
	position: string;
	/**
	 * Frets the pattern is moved by along the neck: octaves, or for dim7 and aug the
	 * chord's symmetry step (3 or 4 frets). Negative moves towards the nut.
	 */
	shift: number;
	label: Extract<LabelMode, 'name' | 'interval' | 'finger'>;
}

export const DEFAULT_ARPEGGIO_SELECTION: Readonly<ArpeggioSelection> = {
	frets: 24,
	rootPc: 0,
	quality: 'maj',
	family: 'position',
	position: '1',
	shift: 0,
	label: 'interval'
};

const toUrl = (s: string) => s.replace(/#/g, 's');
const LABELS = ['name', 'interval', 'finger'] as const;

export function parseArpeggioSelection(params: Pick<URLSearchParams, 'get'>): ArpeggioSelection {
	const sel: ArpeggioSelection = { ...DEFAULT_ARPEGGIO_SELECTION };

	const root = params.get('root')?.match(/^([A-Ga-g])(s|#|b)?$/);
	if (root) {
		const accidental = root[2] === 's' ? '#' : (root[2] ?? '');
		sel.rootPc = pitchClass((root[1] ?? 'C').toUpperCase() + accidental);
	}

	const q = params.get('q');
	if (q && ARPEGGIO_QUALITIES.includes(q)) sel.quality = q;

	const fam = params.get('fam');
	if (fam && (FAMILIES as readonly string[]).includes(fam)) sel.family = fam as Family;

	const pos = params.get('pos');
	if (pos === 'all') sel.position = '';
	else if (pos && /^[A-Za-z0-9-]{1,32}$/.test(pos)) sel.position = pos;

	const shift = params.get('shift');
	if (shift && /^-?\d{1,2}$/.test(shift)) sel.shift = Number(shift);
	else if (params.get('oct') === '1') sel.shift = 12; // links from before `shift`
	const label = params.get('label');
	if (label && (LABELS as readonly string[]).includes(label))
		sel.label = label as ArpeggioSelection['label'];
	if (params.get('frets') === '22') sel.frets = 22;
	return sel;
}

export function serializeArpeggioSelection(sel: ArpeggioSelection): URLSearchParams {
	const params = new URLSearchParams();
	const d = DEFAULT_ARPEGGIO_SELECTION;
	if (sel.rootPc !== d.rootPc) params.set('root', toUrl(rootName(sel.rootPc, sel.quality)));
	if (sel.quality !== d.quality) params.set('q', sel.quality);
	if (sel.family !== d.family) params.set('fam', sel.family);
	if (sel.position !== d.position) params.set('pos', sel.position || 'all');
	if (sel.shift && sel.position) params.set('shift', String(sel.shift));
	if (sel.label !== d.label) params.set('label', sel.label);
	if (sel.frets !== d.frets) params.set('frets', String(sel.frets));
	return params;
}
