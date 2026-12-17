import type { PitchClass } from '../notes.ts';
import type { ChordSpec } from './chord-source.ts';
import type { ProfileId } from './ergonomics.ts';

/** A chord tone on the board: layer 1, the note map. No order, no choice. */
export interface MapNote {
	/** Index in the tuning (0 = first listed, normally the lowest string). */
	string: number;
	/** 0 = open string. */
	fret: number;
	midi: number;
	pc: PitchClass;
	/** Index into ChordSpec.tones (0 = root). */
	tone: number;
}

/** A sounded note of an ordered arpeggio path: layer 2. */
export interface PathNote extends MapNote {
	/** Guitarist interval label: '1', 'b3', 'bb7', '9'. */
	label: string;
	/** Spelled by Tonal, with octave: 'Bbb3'. */
	name: string;
}

export type Direction = 'up' | 'down';

/** 0 = open string (or no finger: tapping patterns leave the hands to the player), 1 = index … 4 = pinky. */
export type Finger = 0 | 1 | 2 | 3 | 4;

export type NoteEvent = 'shift' | 'slide' | 'roll' | 'stretch-low' | 'stretch-high';

/** A path note with its left-hand finger: layer 3, the fingering. */
export interface FingeredNote extends PathNote {
	finger: Finger;
	/** Fret under the index finger while this note sounds; null before any fretted note. */
	hand: number | null;
	/** What the hand does to reach this note. */
	event?: NoteEvent;
}

export interface Shift {
	/** Index of the note reached by the shift. */
	at: number;
	from: number;
	to: number;
	/** Finger that slides along the string, if the shift is a guide-finger slide. */
	guide: Finger | null;
}

export interface Fingering {
	direction: Direction;
	notes: FingeredNote[];
	shifts: Shift[];
	/** Total cost from ERGONOMICS; lower is easier. */
	cost: number;
}

export type Family = 'position' | 'caged' | 'two-string' | 'tapping';

export const FAMILIES: readonly Family[] = ['position', 'caged', 'two-string', 'tapping'];

/** A pattern's name as data; the UI words it per language. */
export type PatternName =
	| { kind: 'from'; interval: number }
	| { kind: 'shape'; shape: string }
	/** A window on a minor-third step the chord does not sound (dim triad: the bb7). */
	| { kind: 'grid'; label: string }
	/** Two notes per string; `first` lists the chord tones (indices) on the lowest string. */
	| { kind: 'two-string'; first: number[] }
	| { kind: 'tapping'; string: number; inversion: number };

export interface ArpeggioPattern {
	/** Stable within a request, usable in the URL: 'caged-E', 'two-string-1', 'tap-s3-i0'. */
	id: string;
	family: Family;
	name: PatternName;
	chord: ChordSpec;
	/** Chord tone the pattern starts on (0 = root position, 1 = first inversion …). */
	inversion: number;
	/** Octaves covered (whole octaves rounded down, at least 1 for full runs). */
	octaves: number;
	up: Fingering;
	/** The same notes in reverse, fingered for descending. */
	down: Fingering;
	minFret: number;
	maxFret: number;
	/** The frets a window family's hand position is built on (CAGED, position); absent otherwise. */
	window?: [number, number];
	profile: ProfileId;
	/** Machine codes: 'truncated', 'stretch', 'roll', 'open-string', 'shift'. */
	warnings: string[];
}
