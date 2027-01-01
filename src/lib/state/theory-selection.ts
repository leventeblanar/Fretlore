/**
 * What each theory lesson shows, and how it is written to and read from the URL. Defaults are
 * left out; anything invalid falls back to its default.
 */
import { chromaticName, type Accidentals } from '../theory/intervals.ts';
import { pitchClass } from '../theory/notes.ts';
import { findScaleBySteps, scaleSteps } from '../theory/scale/steps.ts';
import { tonicName } from '../theory/scales.ts';

export type Params = Pick<URLSearchParams, 'get'>;

export function readKey(params: Params, fallback: number): number {
	const key = params.get('key')?.match(/^([A-Ga-g])(s|#|b)?$/);
	if (!key) return fallback;
	const accidental = key[2] === 's' ? '#' : (key[2] ?? '');
	return pitchClass((key[1] ?? 'C').toUpperCase() + accidental);
}

/** A whole number from 0 to `max`, or null. */
export function readCount(text: string | null, max: number): number | null {
	return text && /^\d{1,2}$/.test(text) && Number(text) <= max ? Number(text) : null;
}

export const writeKey = (params: URLSearchParams, name: string) =>
	params.set('key', name.replace('#', 's'));

/** Lesson 1: /theory/notes?key=B&up=1&names=flat */
export interface NotesSelection {
	startPc: number;
	/** Semitones above the start, 0–12. */
	up: number;
	names: Accidentals | 'none';
}

export const DEFAULT_NOTES: Readonly<NotesSelection> = { startPc: 9, up: 3, names: 'sharp' };

export function parseNotes(params: Params): NotesSelection {
	const names = params.get('names');
	return {
		startPc: readKey(params, DEFAULT_NOTES.startPc),
		up: readCount(params.get('up'), 12) ?? DEFAULT_NOTES.up,
		names: names === 'flat' || names === 'none' ? names : 'sharp'
	};
}

export function serializeNotes(sel: NotesSelection): URLSearchParams {
	const params = new URLSearchParams();
	if (sel.startPc !== DEFAULT_NOTES.startPc) writeKey(params, chromaticName(sel.startPc, 'sharp'));
	if (sel.up !== DEFAULT_NOTES.up) params.set('up', String(sel.up));
	if (sel.names !== DEFAULT_NOTES.names) params.set('names', sel.names);
	return params;
}

/** Lesson 2: /theory/intervals?key=D&down=7&alt=1 */
export interface IntervalSelection {
	fromPc: number;
	/** 0–24; over 12 is beyond the octave. */
	semitones: number;
	direction: 'up' | 'down';
	/** The interval's other spelling: C–Gb for C–F#. */
	respelled: boolean;
}

export const DEFAULT_INTERVAL: Readonly<IntervalSelection> = {
	fromPc: 0,
	semitones: 4,
	direction: 'up',
	respelled: false
};

export function parseInterval(params: Params): IntervalSelection {
	const down = readCount(params.get('down'), 24);
	return {
		fromPc: readKey(params, DEFAULT_INTERVAL.fromPc),
		semitones: down ?? readCount(params.get('up'), 24) ?? DEFAULT_INTERVAL.semitones,
		direction: down === null ? 'up' : 'down',
		respelled: params.get('alt') === '1'
	};
}

export function serializeInterval(sel: IntervalSelection): URLSearchParams {
	const params = new URLSearchParams();
	const d = DEFAULT_INTERVAL;
	if (sel.fromPc !== d.fromPc) writeKey(params, tonicName(sel.fromPc, 'major'));
	if (sel.direction === 'down' || sel.semitones !== d.semitones)
		params.set(sel.direction, String(sel.semitones));
	if (sel.respelled) params.set('alt', '1');
	return params;
}

/** Lesson 3: /theory/scales?key=A&steps=2122122 */
export interface StepsSelection {
	tonicPc: number;
	/** Seven steps of 1 or 2 semitones. */
	steps: number[];
}

export const defaultSteps = (): StepsSelection => ({ tonicPc: 0, steps: scaleSteps('major') });

export function parseSteps(params: Params): StepsSelection {
	const sel = defaultSteps();
	sel.tonicPc = readKey(params, sel.tonicPc);
	const steps = params.get('steps');
	if (steps && /^[12]{7}$/.test(steps)) sel.steps = [...steps].map(Number);
	return sel;
}

/** The tonic's spelling: the one with fewer accidentals in minor for minor steps, else in major. */
export const stepsTonic = (sel: StepsSelection): string =>
	tonicName(sel.tonicPc, findScaleBySteps(sel.steps, ['major', 'aeolian']) ?? 'major');

export function serializeSteps(sel: StepsSelection): URLSearchParams {
	const params = new URLSearchParams();
	const d = defaultSteps();
	if (sel.tonicPc !== d.tonicPc) writeKey(params, stepsTonic(sel));
	if (sel.steps.join() !== d.steps.join()) params.set('steps', sel.steps.join(''));
	return params;
}
