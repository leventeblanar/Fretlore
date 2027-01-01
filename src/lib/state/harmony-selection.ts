/**
 * What the theory lessons about harmony (4–9) show, and how it is written to and read from
 * the URL. Defaults are left out; anything invalid falls back to its default.
 */
import { ARPEGGIO_ORDERS, STACK_RANGES, type ArpeggioOrder } from '../theory/harmony.ts';
import { tonicName } from '../theory/scales.ts';
import { readCount, readKey, writeKey, type Params } from './theory-selection.ts';

export type LessonScale = 'major' | 'aeolian';

const readScale = (params: Params): LessonScale =>
	params.get('scale') === 'aeolian' ? 'aeolian' : 'major';

const readDegree = (params: Params, fallback: number): number =>
	readCount(params.get('degree'), 7) || fallback;

/** Lesson 4: /theory/degrees?key=G&scale=aeolian&degree=5 */
export interface DegreeSelection {
	tonicPc: number;
	scale: LessonScale;
	degree: number;
}

export const DEFAULT_DEGREE: Readonly<DegreeSelection> = { tonicPc: 0, scale: 'major', degree: 3 };

export function parseDegree(params: Params): DegreeSelection {
	return {
		tonicPc: readKey(params, 0),
		scale: readScale(params),
		degree: readDegree(params, DEFAULT_DEGREE.degree)
	};
}

export function serializeDegree(sel: DegreeSelection): URLSearchParams {
	const params = new URLSearchParams();
	if (sel.tonicPc !== 0) writeKey(params, tonicName(sel.tonicPc, sel.scale));
	if (sel.scale !== 'major') params.set('scale', sel.scale);
	if (sel.degree !== DEFAULT_DEGREE.degree) params.set('degree', String(sel.degree));
	return params;
}

/** Lessons 5 and 6: /theory/triads?key=A&stack=3-7&inv=1 */
export interface StackSelection {
	rootPc: number;
	/** Semitones above the root: third, fifth and, in lesson 6, seventh. */
	offsets: number[];
	/** 0 = the root in the bass. */
	inversion: number;
}

export const defaultTriad = (): StackSelection => ({ rootPc: 0, offsets: [4, 7], inversion: 0 });
export const defaultSeventh = (): StackSelection => ({
	rootPc: 0,
	offsets: [4, 7, 11],
	inversion: 0
});

/** Minor chords are spelled like minor keys: C#m, not Dbm. */
export const stackRoot = (sel: Pick<StackSelection, 'rootPc' | 'offsets'>): string =>
	tonicName(sel.rootPc, sel.offsets[0] === 3 ? 'aeolian' : 'major');

export function parseStack(params: Params, defaults: StackSelection): StackSelection {
	const offsets = (params.get('stack') ?? '').split('-').map(Number);
	const valid =
		offsets.length === defaults.offsets.length &&
		offsets.every((n, i) => {
			const [low, high] = STACK_RANGES[i] ?? [1, 0];
			return Number.isInteger(n) && n >= low && n <= high;
		});
	return {
		rootPc: readKey(params, defaults.rootPc),
		offsets: valid ? offsets : defaults.offsets,
		inversion: readCount(params.get('inv'), defaults.offsets.length) ?? 0
	};
}

export function serializeStack(sel: StackSelection, defaults: StackSelection): URLSearchParams {
	const params = new URLSearchParams();
	if (sel.rootPc !== defaults.rootPc) writeKey(params, stackRoot(sel));
	if (sel.offsets.join() !== defaults.offsets.join()) params.set('stack', sel.offsets.join('-'));
	if (sel.inversion) params.set('inv', String(sel.inversion));
	return params;
}

/** The chords of lesson 7, each with a scale that fits around it. */
export const LESSON_CHORDS: Readonly<Record<string, string>> = {
	maj: 'major',
	m: 'aeolian',
	dim: 'locrian',
	maj7: 'major',
	'7': 'mixolydian',
	m7: 'dorian',
	m7b5: 'locrian'
};

/** Lesson 7: /theory/arpeggios?key=G&q=7&order=down&from=3&fret=2&scale=1 */
export interface ArpeggioLesson {
	rootPc: number;
	quality: string;
	order: ArpeggioOrder;
	/** Index of the chord tone it starts on. */
	from: number;
	/** First of the five frets it is played on. */
	fret: number;
	/** Show the scale around the chord. */
	scale: boolean;
}

export const MAX_START_FRET = 20;
export const DEFAULT_ARPEGGIO: Readonly<ArpeggioLesson> = {
	rootPc: 0,
	quality: 'maj7',
	order: 'up',
	from: 0,
	fret: 7,
	scale: false
};

const isSeventh = (quality: string) => quality.includes('7');

export function parseArpeggio(params: Params): ArpeggioLesson {
	const d = DEFAULT_ARPEGGIO;
	const q = params.get('q') ?? '';
	const quality = Object.hasOwn(LESSON_CHORDS, q) ? q : d.quality;
	const from = ['1', '3', '5', '7'].indexOf(params.get('from') ?? '1');
	return {
		rootPc: readKey(params, d.rootPc),
		quality,
		order: ARPEGGIO_ORDERS.find((o) => o === params.get('order')) ?? d.order,
		from: from < 0 || (from === 3 && !isSeventh(quality)) ? 0 : from,
		fret: readCount(params.get('fret'), MAX_START_FRET) ?? d.fret,
		scale: params.get('scale') === '1'
	};
}

export function serializeArpeggio(sel: ArpeggioLesson): URLSearchParams {
	const params = new URLSearchParams();
	const d = DEFAULT_ARPEGGIO;
	if (sel.rootPc !== d.rootPc)
		writeKey(params, tonicName(sel.rootPc, LESSON_CHORDS[sel.quality] ?? 'major'));
	if (sel.quality !== d.quality) params.set('q', sel.quality);
	if (sel.order !== d.order) params.set('order', sel.order);
	if (sel.from) params.set('from', String(sel.from * 2 + 1));
	if (sel.fret !== d.fret) params.set('fret', String(sel.fret));
	if (sel.scale) params.set('scale', '1');
	return params;
}

/** Lesson 8: /theory/keys?key=G&degree=5&sevenths=1&prog=1-6-4-5 */
export interface KeySelection {
	tonicPc: number;
	degree: number;
	sevenths: boolean;
	/** Four degrees. */
	progression: number[];
}

export const defaultKey = (): KeySelection => ({
	tonicPc: 0,
	degree: 1,
	sevenths: false,
	progression: [1, 4, 5, 1]
});

export function parseKeyLesson(params: Params): KeySelection {
	const d = defaultKey();
	const prog = params.get('prog') ?? '';
	return {
		tonicPc: readKey(params, d.tonicPc),
		degree: readDegree(params, d.degree),
		sevenths: params.get('sevenths') === '1',
		progression: /^[1-7](-[1-7]){3}$/.test(prog) ? prog.split('-').map(Number) : d.progression
	};
}

export function serializeKeyLesson(sel: KeySelection): URLSearchParams {
	const params = new URLSearchParams();
	const d = defaultKey();
	if (sel.tonicPc !== d.tonicPc) writeKey(params, tonicName(sel.tonicPc, 'major'));
	if (sel.degree !== d.degree) params.set('degree', String(sel.degree));
	if (sel.sevenths) params.set('sevenths', '1');
	if (sel.progression.join() !== d.progression.join())
		params.set('prog', sel.progression.join('-'));
	return params;
}

/** Lesson 9: /theory/playground?key=G&scale=aeolian&degree=5&sevenths=1&notes=1.5-2.4 */
export interface PlaygroundSelection {
	tonicPc: number;
	scale: LessonScale;
	degree: number;
	sevenths: boolean;
	/** The notes picked on the neck, in order; string 0 is the lowest. */
	notes: { string: number; fret: number }[];
}

export const MAX_PICKED = 16;

export const defaultPlayground = (): PlaygroundSelection => ({
	tonicPc: 0,
	scale: 'major',
	degree: 1,
	sevenths: false,
	notes: []
});

export function parsePlayground(params: Params): PlaygroundSelection {
	const notes = (params.get('notes') ?? '').split('-').flatMap((token) => {
		const m = token.match(/^([0-7])\.(\d|1\d|2[0-4])$/);
		return m ? [{ string: Number(m[1]), fret: Number(m[2]) }] : [];
	});
	return {
		tonicPc: readKey(params, 0),
		scale: readScale(params),
		degree: readDegree(params, 1),
		sevenths: params.get('sevenths') === '1',
		notes: notes.slice(0, MAX_PICKED)
	};
}

export function serializePlayground(sel: PlaygroundSelection): URLSearchParams {
	const params = new URLSearchParams();
	if (sel.tonicPc !== 0) writeKey(params, tonicName(sel.tonicPc, sel.scale));
	if (sel.scale !== 'major') params.set('scale', sel.scale);
	if (sel.degree !== 1) params.set('degree', String(sel.degree));
	if (sel.sevenths) params.set('sevenths', '1');
	if (sel.notes.length)
		params.set('notes', sel.notes.map((n) => `${n.string}.${n.fret}`).join('-'));
	return params;
}
