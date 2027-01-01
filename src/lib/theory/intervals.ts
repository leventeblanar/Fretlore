/**
 * Semitones and interval names between two written notes. The name follows the letters, not
 * only the distance: C–F# is an augmented fourth, C–Gb a diminished fifth.
 */
import { Interval, Note } from 'tonal';
import { boardPositions, type BoardPos } from './notes.ts';
import type { Tuning } from './tuning.ts';

export type Accidentals = 'sharp' | 'flat';

const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
/** The usual interval label for each number of semitones, for notes without a scale around them. */
const LABELS = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];

/** Folds any whole number of semitones into 0–11. */
export const foldOctave = (semitones: number): number => ((semitones % 12) + 12) % 12;

/** The name of a pitch class without a key: 'C#' or 'Db'. */
export function chromaticName(pc: number, accidentals: Accidentals): string {
	return (accidentals === 'flat' ? FLATS : SHARPS)[foldOctave(pc)] ?? 'C';
}

/** 'b3' for 3 semitones (and for 15). */
export function chromaticLabel(semitones: number): string {
	return LABELS[foldOctave(semitones)] ?? '1';
}

const SIMPLE = ['1P', '2m', '2M', '3m', '3M', '4P', '4A', '5P', '6m', '6M', '7m', '7M', '8P'];
/** The same distances written with the neighbouring letter. */
const RESPELLED = ['2d', '1A', '3d', '2A', '4d', '3A', '5d', '6d', '5A', '7d', '6A', '8d', '7A'];

/** Tonal name of an ascending interval of 0–24 semitones; `respelled` = its other spelling. */
export function intervalName(semitones: number, respelled = false): string {
	if (!Number.isInteger(semitones) || semitones < 0 || semitones > 24)
		throw new Error(`not an interval of 0-24 semitones: ${semitones}`);
	const octaves = semitones > 12 ? 1 : 0;
	const name = (respelled ? RESPELLED : SIMPLE)[semitones - octaves * 12] ?? '1P';
	return `${Number.parseInt(name) + octaves * 7}${name.replace(/\d+/, '')}`;
}

/** The note an interval away from `note` ('C4'), keeping the interval's spelling. */
export function noteAway(note: string, interval: string, direction: 'up' | 'down'): string {
	const result = Note.transpose(note, direction === 'up' ? interval : `-${interval}`);
	if (!result) throw new Error(`cannot move ${note} by ${interval}`);
	return result;
}

export interface IntervalInfo {
	/** Ascending, 0 for two names of one pitch. */
	semitones: number;
	/** Letters spanned: 3 = third, 8 = octave, 10 = tenth. */
	number: number;
	/** P, M, m, A or d (AA, dd … for the rare ones). */
	quality: string;
}

/** The interval between two notes with octaves ('C4', 'G4'), in either order. */
export function intervalBetween(a: string, b: string): IntervalInfo {
	const [x, y] = [Note.get(a), Note.get(b)];
	if (x.empty || y.empty || x.oct === undefined || y.oct === undefined)
		throw new Error(`needs two notes with octaves: ${a}, ${b}`);
	const letter = (n: typeof x) => (n.oct ?? 0) * 7 + n.step;
	// Two spellings of one pitch are ordered by their letters: C# before Db.
	const swap = x.height > y.height || (x.height === y.height && letter(x) > letter(y));
	const interval = Interval.get(Interval.distance(swap ? b : a, swap ? a : b));
	return {
		semitones: Math.abs(interval.semitones),
		number: Math.abs(interval.num),
		quality: interval.q
	};
}

/** '5P' → a fifth, perfect. */
export function parseIntervalName(name: string): Pick<IntervalInfo, 'number' | 'quality'> {
	const { num, q, empty } = Interval.get(name);
	if (empty) throw new Error(`unknown interval: ${name}`);
	return { number: Math.abs(num), quality: q };
}

export interface IntervalShape {
	from: BoardPos;
	to: BoardPos;
}

/**
 * Where to grab an interval: for every string with the first note, its lowest place there and
 * the nearest second note, on another string if it is within reach. `semitones` is signed.
 */
export function intervalShapes(
	fromPc: number,
	semitones: number,
	tuning: Tuning,
	maxFret: number
): IntervalShape[] {
	const board = boardPositions(tuning, maxFret);
	// Neighbouring strings first, unless skipping one saves a real stretch.
	const reach = (from: BoardPos, to: BoardPos) =>
		Math.abs(to.fret - from.fret) + Math.abs(to.string - from.string) * 2;
	return tuning.strings.flatMap((_, string) => {
		for (const from of board.filter((p) => p.string === string && p.pc === foldOctave(fromPc))) {
			const ends = board.filter((p) => p.midi === from.midi + semitones);
			const near = ends.filter((p) => p.string !== string && Math.abs(p.fret - from.fret) <= 5);
			const to = (near.length ? near : ends).sort((a, b) => reach(from, a) - reach(from, b))[0];
			if (to) return [{ from, to }];
		}
		return [];
	});
}
