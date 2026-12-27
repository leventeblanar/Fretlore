/**
 * What the drums, bass and guitar of the backing track play in each bar, by style.
 * Pure: times are ticks (12 per beat), notes are MIDI numbers.
 */
import type { BackingChord, BackingPlan } from './backing.ts';
import type { PitchClass } from './notes.ts';
import { TICKS_PER_BEAT } from './progressions.ts';

export type BackingPart = 'guitar' | 'bass' | 'drums';
export const BACKING_PARTS: readonly BackingPart[] = ['guitar', 'bass', 'drums'];

export const DRUMS = ['kick', 'snare', 'rim', 'hat', 'open', 'pedal', 'ride', 'crash'] as const;
export type Drum = (typeof DRUMS)[number];

export const STYLES = ['rock', 'shuffle', 'ballad', 'bossa', 'swing'] as const;
export type Style = (typeof STYLES)[number];

/** The tempo (BPM) each style feels at home in: a hint, the metronome decides. */
export const STYLE_TEMPO: Readonly<Record<Style, readonly [number, number]>> = {
	rock: [90, 140],
	shuffle: [80, 130],
	ballad: [55, 80],
	bossa: [110, 150],
	swing: [120, 200]
};

export interface BackingEvent {
	/** Ticks from the start of the bar. */
	start: number;
	/** Ticks. */
	length: number;
	/** 0–1. */
	volume: number;
	play: { part: 'drums'; drum: Drum } | { part: 'guitar' | 'bass'; midis: readonly number[] };
}

/** Lowest and highest bass note a groove can ask for. */
export const BASS_LOW = 28;
export const BASS_HIGH = 47;
/** The guitar comps in the middle of the neck, above the bass and under most solo lines. */
const COMP_LOW = 52;
const COMP_CENTER = 60;
/** Most notes in a comping chord. */
const COMP_NOTES = 4;

const bassNote = (pc: PitchClass) => BASS_LOW + ((pc - BASS_LOW + 120) % 12);

/** A close voicing around the middle of the neck, avoiding semitone clusters. */
export function compVoicing(chord: BackingChord): number[] {
	// Too many notes: the bass has the root, and the fifth adds the least.
	let pcs = [...chord.pcs];
	for (const spare of [chord.root, chord.fifth])
		if (pcs.length > COMP_NOTES) pcs = pcs.filter((pc) => pc !== spare);
	pcs = [...new Set(pcs)].slice(-COMP_NOTES).sort((a, b) => a - b);

	const cost = (midis: number[]) =>
		Math.abs(midis.reduce((a, b) => a + b, 0) / midis.length - COMP_CENTER) +
		midis.filter((m, i) => i > 0 && m - midis[i - 1]! === 1).length * 4;
	return pcs
		.map((_, turn) => {
			const midis: number[] = [];
			for (const pc of [...pcs.slice(turn), ...pcs.slice(0, turn)]) {
				const floor = midis.length ? midis.at(-1)! + 1 : COMP_LOW;
				midis.push(floor + ((pc - floor + 120) % 12));
			}
			return midis;
		})
		.reduce((best, midis) => (cost(midis) < cost(best) ? midis : best));
}

/** Everything a style needs to know about the bar it plays. */
interface Bar {
	four: boolean;
	/** Bars alternate: some patterns are two bars long. */
	odd: boolean;
	/** The last bar of a four-bar phrase. */
	fill: boolean;
	/** The first bar of a later eight-bar section. */
	section: boolean;
	root: number;
	third: number;
	fifth: number;
	/** The bass note that leads into the next bar. */
	lead: number;
	/** The guitar's voicing. */
	midis: readonly number[];
}

/** [beat, volume] of each hit. */
type Hits = readonly (readonly [number, number])[];
/** [beat, length in beats, volume] of each chord stab. */
type Stabs = readonly (readonly [number, number, number])[];
/** [midi, beat, length in beats, volume] of each bass note. */
type Line = readonly (readonly [number, number, number, number])[];

const ticks = (beat: number) => Math.round(beat * TICKS_PER_BEAT);

const hits = (drum: Drum, list: Hits): BackingEvent[] =>
	list.map(([beat, volume]) => ({
		start: ticks(beat),
		length: 1,
		volume,
		play: { part: 'drums', drum }
	}));
const comp = (midis: readonly number[], list: Stabs): BackingEvent[] =>
	list.map(([beat, length, volume]) => ({
		start: ticks(beat),
		length: ticks(length),
		volume,
		play: { part: 'guitar', midis }
	}));
const bass = (list: Line): BackingEvent[] =>
	list.map(([midi, beat, length, volume]) => ({
		start: ticks(beat),
		length: ticks(length),
		volume,
		play: { part: 'bass', midis: [midi] }
	}));

/** The same hit on every step of `step` beats: loud on the beat, softer between. */
const steady = (beats: number, step: number, on: number, off: number): Hits =>
	Array.from({ length: Math.round(beats / step) }, (_, i) => [
		i * step,
		Number.isInteger(i * step) ? on : off
	]);

/** The long-short pair of a triplet feel falls this far into the beat. */
const SWUNG = 2 / 3;

/** Quarter notes up the chord, the last one leading on. */
const walk = (b: Bar): Line =>
	(b.four ? [b.root, b.third, b.fifth, b.lead] : [b.root, b.fifth, b.lead]).map(
		(midi, i) => [midi, i, 0.95, i ? 0.8 : 0.9] as const
	);

const PLAY: Readonly<Record<Style, (b: Bar) => BackingEvent[]>> = {
	rock(b) {
		const beats = b.four ? 4 : 3;
		const hat = steady(beats, 0.5, 0.8, 0.5).filter(([beat]) => beat || !b.section);
		return [
			...(b.section ? hits('crash', [[0, 0.8]]) : []),
			...hits('hat', b.fill ? hat.slice(0, -1) : hat),
			...(b.fill ? hits('open', [[beats - 0.5, 0.65]]) : []),
			...hits(
				'kick',
				b.four
					? [[0, 1], ...(b.odd ? ([[1.5, 0.7]] as const) : []), [2, 0.9], [2.5, 0.75]]
					: [[0, 1]]
			),
			...hits(
				'snare',
				b.four
					? [
							[1, 0.95],
							[3, 1]
						]
					: [
							[1, 0.5],
							[2, 0.9]
						]
			),
			...(b.fill
				? hits('snare', [
						[beats - 0.5, 0.6],
						[beats - 0.25, 0.75]
					])
				: []),
			...bass([
				...steady(beats - 0.5, 0.5, 0.9, 0.7).map(([beat, v]) => [b.root, beat, 0.45, v] as const),
				[b.lead, beats - 0.5, 0.45, 0.8]
			]),
			...comp(b.midis, [
				[0, 1.4, 0.55],
				[1.5, 0.5, 0.42],
				...(b.four ? ([[2.5, 1.2, 0.48]] as const) : [])
			])
		];
	},

	shuffle(b) {
		const beats = b.four ? 4 : 3;
		const swung = Array.from({ length: beats }, (_, i) => [
			[i, 0.8] as const,
			[i + SWUNG, 0.5] as const
		]).flat();
		return [
			...hits('hat', swung),
			...hits(
				'kick',
				b.four
					? [
							[0, 1],
							[1 + SWUNG, 0.6],
							[2, 0.9]
						]
					: [[0, 1]]
			),
			...hits(
				'snare',
				b.four
					? [
							[1, 0.95],
							[3, 1]
						]
					: [[2, 0.9]]
			),
			...hits(
				'snare',
				b.fill
					? [
							[beats - 1 + 1 / 3, 0.6],
							[beats - 1 + SWUNG, 0.75]
						]
					: [[1 + SWUNG, 0.25]]
			),
			...bass(walk(b)),
			...comp(b.midis, [
				[SWUNG, 0.3, 0.42],
				[1, 0.6, 0.5],
				...(b.four
					? ([
							[2 + SWUNG, 0.3, 0.42],
							[3, 0.6, 0.5]
						] as const)
					: [])
			])
		];
	},

	ballad(b) {
		const beats = b.four ? 4 : 3;
		// The chord picked note by note: up and back down, ringing on.
		const up = b.midis;
		const cycle = [...up, ...up.slice(1, -1).reverse()];
		const picked = Array.from({ length: beats * 2 }, (_, i) => {
			const beat = i / 2;
			return comp(
				[cycle[i % cycle.length]!],
				[[beat, Math.min(2, beats - beat), i % 2 ? 0.42 : 0.55]]
			);
		}).flat();
		return [
			...hits('hat', steady(beats, 0.5, 0.5, 0.35)),
			...hits(
				'kick',
				b.four
					? [
							[0, 0.8],
							[2, 0.55],
							[2.5, 0.45]
						]
					: [[0, 0.8]]
			),
			...hits(
				'rim',
				b.four
					? [
							[1, 0.65],
							[3, 0.7]
						]
					: [[2, 0.65]]
			),
			...(b.fill ? hits('open', [[beats - 0.5, 0.4]]) : []),
			...bass(
				b.four
					? [
							[b.root, 0, 1.9, 0.9],
							[b.root, 2, 1.4, 0.75],
							[b.lead, 3.5, 0.5, 0.65]
						]
					: [
							[b.root, 0, 1.9, 0.9],
							[b.lead, 2, 0.9, 0.7]
						]
			),
			...picked
		];
	},

	bossa(b) {
		const beats = b.four ? 4 : 3;
		return [
			...hits('hat', steady(beats, 0.5, 0.55, 0.4)),
			...hits(
				'kick',
				b.four
					? [
							[0, 0.7],
							[1.5, 0.4],
							[2, 0.65],
							[3.5, 0.4]
						]
					: [
							[0, 0.7],
							[2.5, 0.4]
						]
			),
			// The bossa clave takes two bars: three hits, then two.
			...hits(
				'rim',
				b.four
					? b.odd
						? [
								[1, 0.7],
								[2.5, 0.65]
							]
						: [
								[0, 0.7],
								[1.5, 0.65],
								[3, 0.7]
							]
					: b.odd
						? [[1, 0.7]]
						: [
								[0, 0.7],
								[1.5, 0.65]
							]
			),
			...bass(
				b.four
					? [
							[b.root, 0, 1.4, 0.9],
							[b.fifth, 1.5, 0.45, 0.65],
							[b.fifth, 2, 1.4, 0.85],
							[b.lead, 3.5, 0.45, 0.65]
						]
					: [
							[b.root, 0, 1.4, 0.9],
							[b.fifth, 1.5, 0.9, 0.75],
							[b.lead, 2.5, 0.45, 0.65]
						]
			),
			...comp(
				b.midis,
				b.four
					? b.odd
						? [
								[0.5, 0.9, 0.45],
								[1.5, 0.9, 0.42],
								[3, 0.8, 0.48]
							]
						: [
								[0, 0.8, 0.5],
								[1, 0.4, 0.4],
								[2.5, 1, 0.48]
							]
					: [
							[0, 0.8, 0.5],
							[1.5, 0.9, 0.45]
						]
			)
		];
	},

	swing(b) {
		return [
			...hits(
				'ride',
				b.four
					? [
							[0, 0.7],
							[1, 0.85],
							[1 + SWUNG, 0.5],
							[2, 0.7],
							[3, 0.85],
							[3 + SWUNG, 0.5]
						]
					: [
							[0, 0.8],
							[1, 0.7],
							[1 + SWUNG, 0.5],
							[2, 0.7]
						]
			),
			...hits(
				'pedal',
				b.four
					? [
							[1, 0.7],
							[3, 0.7]
						]
					: [[1, 0.7]]
			),
			...hits('kick', [[0, 0.35]]),
			...(b.odd ? hits('snare', [[(b.four ? 2 : 1) + SWUNG, 0.35]]) : []),
			...(b.fill && b.four ? hits('snare', [[3 + SWUNG, 0.45]]) : []),
			...bass(walk(b)),
			...comp(
				b.midis,
				b.odd && b.four
					? [
							[SWUNG, 0.4, 0.45],
							[2 + SWUNG, 0.9, 0.48]
						]
					: [
							[0, 1.3, 0.5],
							[1 + SWUNG, 0.35, 0.45]
						]
			)
		];
	}
};

/** What the band plays in bar `index` (counted from the start), a bar being 3 or 4 beats. */
export function backingBar(
	plan: BackingPlan,
	index: number,
	beats: 3 | 4,
	style: Style
): BackingEvent[] {
	const chord = plan.bars[index % plan.bars.length]!;
	const next = plan.bars[(index + 1) % plan.bars.length]!;
	const root = bassNote(chord.root);
	const above = (pc: PitchClass) => root + ((pc - chord.root + 12) % 12);
	const fifth = chord.fifth === null ? root : above(chord.fifth);
	const thirds = chord.pcs.map(above).filter((m) => m - root >= 2 && m - root <= 5);
	const third = thirds.find((m) => m - root === 3 || m - root === 4) ?? thirds[0] ?? fifth;
	const target = bassNote(next.root);
	return PLAY[style]({
		four: beats === 4,
		odd: index % 2 === 1,
		fill: index % 4 === 3,
		section: index > 0 && index % 8 === 0,
		root,
		third,
		fifth,
		// Into a new chord from a semitone away; otherwise stay on this one.
		lead: next.root === chord.root ? third : target > BASS_LOW ? target - 1 : target + 1,
		midis: compVoicing(chord)
	}).sort((a, b) => a.start - b.start);
}

/** One bar of sticks before the band comes in. */
export const countIn = (beats: 3 | 4): BackingEvent[] =>
	hits(
		'rim',
		Array.from({ length: beats }, (_, i) => [i, i ? 0.65 : 0.9])
	);

/** Every guitar and bass note a plan needs, so it can be fetched before it is played. */
export function planNotes(plan: BackingPlan, style: Style): Record<'guitar' | 'bass', number[]> {
	const out = { guitar: new Set<number>(), bass: new Set<number>() };
	// Patterns are at most two bars long.
	for (const beats of [3, 4] as const)
		for (let i = 0; i < plan.bars.length * 2; i++)
			for (const { play } of backingBar(plan, i, beats, style))
				if (play.part !== 'drums') for (const m of play.midis) out[play.part].add(m);
	return { guitar: [...out.guitar], bass: [...out.bass] };
}
