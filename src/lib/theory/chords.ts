import { Note } from 'tonal';
import { findChordType } from './arpeggio/chord-source.ts';
import { boardPositions, pitchClass, type PitchClass } from './notes.ts';
import { intervalLabel, type BoardNote } from './scales.ts';
import type { Tuning } from './tuning.ts';

export type ToneRole = 'root' | 'third' | 'fifth' | 'seventh' | 'added';

export interface ChordTone {
	/** tonal interval name: '3M', '9m'. */
	interval: string;
	/** Guitarist 'b9', '#11'. */
	label: string;
	/** Spelled from the root: 'Bb' in C7. */
	name: string;
	pc: PitchClass;
	role: ToneRole;
	/** A voicing must contain every required tone. */
	required: boolean;
}

export interface ChordQuality {
	id: string;
	/** Printed after the root: 'm7b5'. */
	symbol: string;
	intervals: readonly string[];
}

export const QUALITIES: readonly ChordQuality[] = [
	{ id: 'maj', symbol: '', intervals: ['1P', '3M', '5P'] },
	{ id: 'm', symbol: 'm', intervals: ['1P', '3m', '5P'] },
	{ id: '7', symbol: '7', intervals: ['1P', '3M', '5P', '7m'] },
	{ id: 'maj7', symbol: 'maj7', intervals: ['1P', '3M', '5P', '7M'] },
	{ id: 'm7', symbol: 'm7', intervals: ['1P', '3m', '5P', '7m'] },
	{
		id: 'mMaj7',
		symbol: 'm(maj7)',
		intervals: ['1P', '3m', '5P', '7M']
	},
	{ id: 'm7b5', symbol: 'm7b5', intervals: ['1P', '3m', '5d', '7m'] },
	{ id: 'dim', symbol: 'dim', intervals: ['1P', '3m', '5d'] },
	{ id: 'dim7', symbol: 'dim7', intervals: ['1P', '3m', '5d', '7d'] },
	{ id: 'aug', symbol: 'aug', intervals: ['1P', '3M', '5A'] },
	{
		id: 'maj7#5',
		symbol: 'maj7#5',
		intervals: ['1P', '3M', '5A', '7M']
	},
	{ id: '6', symbol: '6', intervals: ['1P', '3M', '5P', '6M'] },
	{ id: 'm6', symbol: 'm6', intervals: ['1P', '3m', '5P', '6M'] },
	{ id: 'sus2', symbol: 'sus2', intervals: ['1P', '2M', '5P'] },
	{ id: 'sus4', symbol: 'sus4', intervals: ['1P', '4P', '5P'] }
];

/** Notes that can be added on top of any chord. */
export const ADDED_TONES: readonly { id: string; interval: string }[] = [
	{ id: 'b9', interval: '9m' },
	{ id: '9', interval: '9M' },
	{ id: '#9', interval: '9A' },
	{ id: '11', interval: '11P' },
	{ id: '#11', interval: '11A' },
	{ id: 'b13', interval: '13m' },
	{ id: '13', interval: '13M' }
];

export interface Chord {
	root: string;
	quality: ChordQuality;
	added: readonly string[];
	/** 'Cmaj7(9,#11)'. */
	symbol: string;
	tones: ChordTone[];
}

function roleOf(interval: string): ToneRole {
	const num = Number.parseInt(interval, 10);
	if (num === 1) return 'root';
	if (num === 2 || num === 3 || num === 4) return 'third';
	if (num === 5) return 'fifth';
	if (num === 6 || num === 7) return 'seventh';
	return 'added';
}

/**
 * A quality by id: one of QUALITIES, or any other three- or four-note Tonal chord type
 * (the Arpeggios page offers them all), named by its Tonal alias.
 */
export function findQuality(id: string): ChordQuality | undefined {
	const known = QUALITIES.find((q) => q.id === id);
	if (known) return known;
	const t = findChordType(id);
	return t && t.id === id ? { id: t.id, symbol: t.id, intervals: t.intervals } : undefined;
}

export function buildChord(root: string, qualityId: string, added: readonly string[] = []): Chord {
	const quality = findQuality(qualityId);
	if (!quality) throw new Error(`unknown chord quality: ${qualityId}`);
	return chordOf(root, quality, added);
}

/** A chord from its intervals, which need not have a name of their own. */
export function chordOf(root: string, quality: ChordQuality, added: readonly string[] = []): Chord {
	const extra = ADDED_TONES.filter((t) => added.includes(t.id));
	if (extra.length !== new Set(added).size)
		throw new Error(`unknown added tone in ${added.join(',')}`);

	const intervals = [...quality.intervals, ...extra.map((t) => t.interval)];
	// Dense chords (5+ notes) may drop the root; the bass player has it.
	const dense = intervals.length >= 5;

	const tones = intervals.map((interval) => {
		const role = roleOf(interval);
		const name = Note.transpose(root, interval).replace(/\d/g, '');
		const perfectFifth = interval === '5P';
		return {
			interval,
			label: intervalLabel(interval, true),
			name: Note.pitchClass(name) || name,
			pc: pitchClass(name),
			role,
			required: !(perfectFifth || (role === 'root' && dense))
		};
	});

	const suffix = extra.length ? `(${extra.map((t) => t.id).join(',')})` : '';
	return {
		root,
		quality,
		added: extra.map((t) => t.id),
		symbol: `${root}${quality.symbol}${suffix}`,
		tones
	};
}

/** Every position on the board that plays a chord tone, labelled like a scale note. */
export function chordOnBoard(chord: Chord, tuning: Tuning, maxFret: number): BoardNote[] {
	const byPc = new Map(chord.tones.map((t, i) => [t.pc, { t, i }]));
	return boardPositions(tuning, maxFret).flatMap((pos) => {
		const hit = byPc.get(pos.pc);
		return hit ? [{ ...pos, name: hit.t.name, interval: hit.t.label, degree: hit.i + 1 }] : [];
	});
}
