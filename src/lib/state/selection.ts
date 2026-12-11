/**
 * What the Scales page shows, and how it is written to and read from the URL,
 * e.g. /scales?key=A&scale=major&sys=caged&pos=E&oct=1
 * Defaults are left out of the URL; anything invalid falls back to its default.
 */
import { SCALES } from '../catalog.ts';
import type { LabelMode } from '../fretboard/types.ts';
import { supportsCaged } from '../theory/caged.ts';
import { pitchClass } from '../theory/notes.ts';
import { tonicName } from '../theory/scales.ts';

export type PositionSystem = '3nps' | 'caged';

export interface Selection {
	tonicPc: number;
	/** Scale id as tonal knows it: 'harmonic minor'. */
	scale: string;
	system: PositionSystem;
	/** Position id within the system ('1'…'7', 'C'…'D'); '' = the whole neck. */
	position: string;
	/** Show the position an octave (12 frets) higher. */
	octave: boolean;
	label: LabelMode;
	frets: 22 | 24;
}

export const DEFAULT_SELECTION: Readonly<Selection> = {
	tonicPc: 9,
	scale: 'harmonic minor',
	system: '3nps',
	position: '',
	octave: false,
	label: 'interval',
	frets: 24
};

const LABELS: readonly LabelMode[] = ['name', 'interval', 'degree', 'none'];

export function parseSelection(params: Pick<URLSearchParams, 'get'>): Selection {
	const sel: Selection = { ...DEFAULT_SELECTION };

	const scale = params.get('scale')?.replace(/-/g, ' ');
	if (scale && SCALES.some((s) => s.id === scale)) sel.scale = scale;

	const key = params.get('key')?.match(/^([A-Ga-g])(s|#|b)?$/);
	if (key) {
		const accidental = key[2] === 's' ? '#' : (key[2] ?? '');
		sel.tonicPc = pitchClass((key[1] ?? 'C').toUpperCase() + accidental);
	}

	if (params.get('sys') === 'caged' && supportsCaged(sel.scale)) sel.system = 'caged';

	const pos = params.get('pos') ?? '';
	const validPos = sel.system === 'caged' ? /^[CAGED]$/ : /^[1-7]$/;
	if (validPos.test(pos)) sel.position = pos;

	sel.octave = sel.position !== '' && params.get('oct') === '1';

	const label = params.get('label');
	if (label && (LABELS as readonly string[]).includes(label)) sel.label = label as LabelMode;

	if (params.get('frets') === '22') sel.frets = 22;

	return sel;
}

export function serializeSelection(sel: Selection): URLSearchParams {
	const params = new URLSearchParams();
	const d = DEFAULT_SELECTION;
	if (sel.tonicPc !== d.tonicPc || sel.scale !== d.scale) {
		params.set('key', tonicName(sel.tonicPc, sel.scale).replace('#', 's'));
	}
	if (sel.scale !== d.scale) params.set('scale', sel.scale.replace(/ /g, '-'));
	if (sel.system !== d.system) params.set('sys', sel.system);
	if (sel.position) params.set('pos', sel.position);
	if (sel.position && sel.octave) params.set('oct', '1');
	if (sel.label !== d.label) params.set('label', sel.label);
	if (sel.frets !== d.frets) params.set('frets', String(sel.frets));
	return params;
}
