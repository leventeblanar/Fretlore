/**
 * What the Scales page shows, and how it is written to and read from the URL,
 * e.g. /scales?key=A&scale=major&sys=caged&pos=E&oct=1
 * Defaults are left out of the URL; anything invalid falls back to its default.
 */
import { EXERCISES, type Exercise } from '../theory/scale/exercises.ts';
import { HANDS, type Hand } from '../theory/scale/windows.ts';
import { QUALITIES } from '../theory/chords.ts';
import { SCALES } from '../catalog.ts';
import type { LabelMode } from '../fretboard/types.ts';
import { supportsCaged } from '../theory/caged.ts';
import { pitchClass } from '../theory/notes.ts';
import { scaleDegrees, tonicName } from '../theory/scales.ts';

export type PositionSystem = '3nps' | 'caged' | 'window';

export interface Selection {
	tonicPc: number;
	/** Stable scale id: 'harmonic minor'. */
	scale: string;
	quality: string;
	system: PositionSystem;
	hand: Hand;
	alternate: boolean;
	exercise: Exercise | '';
	/** Position id within the system ('1'…'8', 'C'…'D'); '' = the whole neck. */
	position: string;
	/** Show the position an octave (12 frets) higher. */
	octave: boolean;
	label: LabelMode;
	frets: 22 | 24;
}

export const DEFAULT_SELECTION: Readonly<Selection> = {
	tonicPc: 0,
	scale: 'major',
	quality: '',
	system: '3nps',
	hand: 'index',
	exercise: '',
	alternate: false,
	position: '',
	octave: false,
	label: 'interval',
	frets: 24
};

const LABELS: readonly LabelMode[] = ['name', 'interval', 'degree', 'none'];

export function parseSelection(params: Pick<URLSearchParams, 'get'>): Selection {
	const sel: Selection = { ...DEFAULT_SELECTION };

	sel.quality = QUALITIES.find((q) => q.id === params.get('chord'))?.id ?? '';
	sel.exercise = EXERCISES.find((e) => e === params.get('exercise')) ?? '';
	const scale = params.get('scale')?.replace(/-/g, ' ');
	if (scale && SCALES.includes(scale)) sel.scale = scale;

	const key = params.get('key')?.match(/^([A-Ga-g])(s|#|b)?$/);
	if (key) {
		const accidental = key[2] === 's' ? '#' : (key[2] ?? '');
		sel.tonicPc = pitchClass((key[1] ?? 'C').toUpperCase() + accidental);
	}

	if (params.get('sys') === 'caged' && supportsCaged(sel.scale)) sel.system = 'caged';

	if (params.get('sys') === 'window') sel.system = 'window';
	const pos = params.get('pos') ?? '';
	const validPos =
		sel.system === 'caged'
			? /^[CAGED]$/.test(pos)
			: /^[1-8]$/.test(pos) && Number(pos) <= scaleDegrees('C', sel.scale).length;
	if (sel.system === 'window') {
		const start = params.get('start') ?? '';
		if (/^(?:[0-9]|1[0-9]|20)$/.test(start)) sel.position = start;
		sel.hand = HANDS.find((h) => h === params.get('hand')) ?? 'index';
	} else if (validPos) sel.position = pos;

	sel.octave = sel.system !== 'window' && sel.position !== '' && params.get('oct') === '1';

	const label = params.get('label');
	if (label && (LABELS as readonly string[]).includes(label)) sel.label = label as LabelMode;

	if (label === 'finger' && sel.system === 'window' && sel.position) sel.label = 'finger';
	if (params.get('frets') === '22') sel.frets = 22;

	sel.alternate = !!sel.exercise && !!sel.position && params.get('alternate') === '1';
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
	if (sel.system === 'window') {
		if (sel.position) params.set('start', sel.position);
		if (sel.hand !== 'index') params.set('hand', sel.hand);
	} else if (sel.position) params.set('pos', sel.position);
	if (sel.system !== 'window' && sel.position && sel.octave) params.set('oct', '1');
	if (sel.label !== d.label) params.set('label', sel.label);
	if (sel.frets !== d.frets) params.set('frets', String(sel.frets));
	if (sel.quality) params.set('chord', sel.quality);
	if (sel.exercise) params.set('exercise', sel.exercise);
	if (sel.exercise && sel.position && sel.alternate) params.set('alternate', '1');
	return params;
}
