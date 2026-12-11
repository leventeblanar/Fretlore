/**
 * What the Progressions page shows, and how it is written to and read from the URL,
 * e.g. /progressions?key=C&scale=major&chords=7&prog=2-5-1&step=2&region=7
 * Defaults (A harmonic minor, every degree, triads, around the 5th fret) are left out.
 */
import { SCALES } from '../catalog.ts';
import type { LabelMode } from '../fretboard/types.ts';
import { hasSevenNotes } from '../theory/diatonic.ts';
import { pitchClass } from '../theory/notes.ts';
import { PROGRESSIONS } from '../theory/progressions.ts';
import { tonicName } from '../theory/scales.ts';
import { REGIONS } from '../theory/voicings.ts';

/** Scales the page offers: the seven-note ones (no pentatonics). */
export const PROGRESSION_SCALES = SCALES.filter((s) => hasSevenNotes('C', s.id));

export interface ProgressionSelection {
	tonicPc: number;
	scale: string;
	sevenths: boolean;
	/** Progression id: 'all', '2-5-1' … */
	progression: string;
	/** Index of the chord within the progression. */
	step: number;
	/** Index into REGIONS: where on the neck to play the arpeggios. */
	region: number;
	label: Extract<LabelMode, 'name' | 'interval'>;
}

export const DEFAULT_PROGRESSION_SELECTION: Readonly<ProgressionSelection> = {
	tonicPc: 9,
	scale: 'harmonic minor',
	sevenths: false,
	progression: 'all',
	step: 0,
	region: Math.max(
		0,
		REGIONS.findIndex((r) => r.minFret === 5)
	),
	label: 'interval'
};

export function parseProgressionSelection(
	params: Pick<URLSearchParams, 'get'>
): ProgressionSelection {
	const sel: ProgressionSelection = { ...DEFAULT_PROGRESSION_SELECTION };

	const scale = params.get('scale')?.replace(/-/g, ' ');
	if (scale && PROGRESSION_SCALES.some((s) => s.id === scale)) sel.scale = scale;

	const key = params.get('key')?.match(/^([A-Ga-g])(s|#|b)?$/);
	if (key) {
		const accidental = key[2] === 's' ? '#' : (key[2] ?? '');
		sel.tonicPc = pitchClass((key[1] ?? 'C').toUpperCase() + accidental);
	}

	if (params.get('chords') === '7') sel.sevenths = true;

	const prog = PROGRESSIONS.find((p) => p.id === params.get('prog'));
	if (prog) sel.progression = prog.id;

	const step = Number(params.get('step'));
	const length = (prog ?? PROGRESSIONS[0])?.degrees.length ?? 7;
	if (Number.isInteger(step) && step >= 1 && step <= length) sel.step = step - 1;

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
	if (sel.sevenths) params.set('chords', '7');
	if (sel.progression !== d.progression) params.set('prog', sel.progression);
	if (sel.step !== d.step) params.set('step', String(sel.step + 1));
	if (sel.region !== d.region) params.set('region', String(REGIONS[sel.region]?.minFret ?? 0));
	if (sel.label !== d.label) params.set('label', sel.label);
	return params;
}
