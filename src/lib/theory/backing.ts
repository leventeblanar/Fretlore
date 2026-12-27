/**
 * Backing tracks: which chords to play under a scale or a chord (plans), and what the
 * drums, bass and guitar play in each bar (a plain rock/pop groove in eighths).
 */
import { buildChord, type Chord } from './chords.ts';
import { diatonicChords, hasSevenNotes, type DiatonicChord } from './diatonic.ts';
import { pitchClass, type PitchClass } from './notes.ts';
import { TICKS_PER_BEAT } from './progressions.ts';
import { scaleDegrees, tonicName } from './scales.ts';

/** What the user is practising: the scale or chord the backing goes under. */
export type BackingSource =
	| { kind: 'scale'; tonic: string; scale: string }
	| { kind: 'chord'; root: string; quality: string; added: readonly string[] };

export interface BackingChord {
	/** 'Am7'. */
	symbol: string;
	/** 'i7', '' for a chord with no key around it. */
	numeral: string;
	root: PitchClass;
	/** Perfect, diminished or augmented fifth, if the chord has one. */
	fifth: PitchClass | null;
	pcs: readonly PitchClass[];
	/** Scale degree and size, so the Progressions page can open it; null outside a key. */
	degree: { degree: number; seventh: boolean } | null;
}

export type PlanId = 'vamp' | 'static' | 'oneFourFive' | 'twoFiveOne' | 'pop' | 'blues';

export interface BackingPlan {
	id: PlanId;
	/** One chord per bar; the plan loops. */
	bars: readonly BackingChord[];
}

const FIFTHS = ['5P', '5d', '5A'];

function fromChord(
	chord: Chord,
	numeral = '',
	degree: BackingChord['degree'] = null
): BackingChord {
	return {
		symbol: chord.symbol,
		numeral,
		root: chord.tones[0]!.pc,
		fifth: chord.tones.find((t) => FIFTHS.includes(t.interval))?.pc ?? null,
		pcs: chord.tones.map((t) => t.pc),
		degree
	};
}

/** Best first: the chord on the tonic that says most about the scale without leaving it. */
const TONIC_CHORDS = ['7', 'maj', 'm7', 'm', 'm7b5', 'dim', 'aug', 'sus4', 'sus2'];

/** One chord on the tonic with only notes of the scale; the bare root (and fifth) if none fits. */
export function tonicChord(tonic: string, scale: string): BackingChord {
	const pcs = new Set(scaleDegrees(tonic, scale).map((d) => pitchClass(d.note)));
	for (const quality of TONIC_CHORDS) {
		const chord = buildChord(tonic, quality);
		if (chord.tones.every((t) => pcs.has(t.pc))) return fromChord(chord);
	}
	const root = pitchClass(tonic);
	const fifth = pcs.has((root + 7) % 12) ? (root + 7) % 12 : null;
	return {
		symbol: fifth === null ? tonic : `${tonic}5`,
		numeral: '',
		root,
		fifth,
		pcs: fifth === null ? [root] : [root, fifth],
		degree: null
	};
}

/** Degrees, one per bar; '5.7' is a seventh chord (as in the Progressions URL). */
type Degrees = readonly string[];

/** The two or three chords that show each scale's own colour. */
const VAMPS: Readonly<Record<string, Degrees>> = {
	major: ['1', '1', '4', '4'],
	aeolian: ['1', '1', '6', '7'],
	'harmonic minor': ['1', '1', '5.7', '5.7'],
	'melodic minor': ['1', '1', '4.7', '4.7'],
	dorian: ['1.7', '1.7', '4.7', '4.7'],
	phrygian: ['1', '1', '2', '2'],
	lydian: ['1', '1', '2', '2'],
	mixolydian: ['1', '1', '7', '7'],
	'phrygian dominant': ['1', '1', '2', '2']
};

const PROGRESSIONS: readonly (readonly [PlanId, Degrees])[] = [
	['oneFourFive', ['1', '1', '4', '5']],
	['twoFiveOne', ['2.7', '5.7', '1.7', '1.7']],
	['pop', ['1', '5', '6', '4']]
];

/** The 12-bar form, in degrees above the tonic. */
const BLUES = ['1P', '1P', '1P', '1P', '4P', '4P', '1P', '1P', '5P', '4P', '1P', '5P'];
const BLUES_NUMERAL: Readonly<Record<string, string>> = { '1P': 'I7', '4P': 'IV7', '5P': 'V7' };
const BLUES_SCALES = ['minor blues', 'minor pentatonic', 'major pentatonic'];

function diatonic(tonic: string, scale: string): Record<'triads' | 'sevenths', DiatonicChord[]> {
	try {
		if (hasSevenNotes(tonic, scale))
			return {
				triads: diatonicChords(tonic, scale, false),
				sevenths: diatonicChords(tonic, scale, true)
			};
	} catch {
		// Some scales stack up to chords without a name: they get the single chord only.
	}
	return { triads: [], sevenths: [] };
}

function scalePlans(tonic: string, scale: string): BackingPlan[] {
	const chords = diatonic(tonic, scale);
	const plan = (id: PlanId, degrees: Degrees): BackingPlan[] => {
		const bars = degrees.flatMap((code) => {
			const degree = Number(code[0]);
			const seventh = code.endsWith('.7');
			const c = (seventh ? chords.sevenths : chords.triads)[degree - 1];
			return c ? [fromChord(c.chord, c.numeral, { degree, seventh })] : [];
		});
		if (bars.length < degrees.length) return [];
		// A diminished or augmented chord has no rest in it: only the ii of a ii–V–I may be one.
		const unstable = bars.some(
			(b) => b.fifth !== (b.root + 7) % 12 && !(id === 'twoFiveOne' && b.degree?.degree === 2)
		);
		return unstable ? [] : [{ id, bars }];
	};

	const blues = BLUES.map((interval) => {
		const pc = (pitchClass(tonic) + { '1P': 0, '4P': 5, '5P': 7 }[interval]!) % 12;
		const root = interval === '1P' ? tonic : tonicName(pc, 'mixolydian');
		return fromChord(buildChord(root, '7'), BLUES_NUMERAL[interval]);
	});

	return [
		...plan('vamp', VAMPS[scale] ?? []).filter((p) => p.bars.length),
		{ id: 'static', bars: [tonicChord(tonic, scale)] },
		...(BLUES_SCALES.includes(scale) ? [{ id: 'blues' as const, bars: blues }] : []),
		...PROGRESSIONS.flatMap(([id, degrees]) => plan(id, degrees))
	];
}

/** Where a chord sits in a ii–V–I, and whether that one is in minor. */
const ROLES: Readonly<Record<string, { bar: 0 | 1 | 2; minor: boolean }>> = {
	m: { bar: 0, minor: false },
	m7: { bar: 0, minor: false },
	m7b5: { bar: 0, minor: true },
	'7': { bar: 1, minor: false },
	maj: { bar: 2, minor: false },
	maj7: { bar: 2, minor: false },
	'6': { bar: 2, minor: false },
	m6: { bar: 2, minor: true },
	mMaj7: { bar: 2, minor: true }
};

function chordPlans(source: Extract<BackingSource, { kind: 'chord' }>): BackingPlan[] {
	const own = buildChord(source.root, source.quality, source.added);
	const plans: BackingPlan[] = [{ id: 'static', bars: [fromChord(own)] }];
	const role = ROLES[source.quality];
	if (!role) return plans;

	const { bar, minor } = role;
	// Semitones from the tonic up to the ii, the V and the I.
	const above = [2, 7, 0] as const;
	const tonicPc = (pitchClass(source.root) - above[bar] + 12) % 12;
	const tonic = tonicName(tonicPc, minor ? 'harmonic minor' : 'major');
	const notes = scaleDegrees(tonic, minor ? 'harmonic minor' : 'major').map((d) => d.note);
	const cadence = [
		{ root: notes[1]!, quality: minor ? 'm7b5' : 'm7', numeral: minor ? 'iiø7' : 'ii7' },
		{ root: notes[4]!, quality: '7', numeral: 'V7' },
		{ root: tonic, quality: minor ? 'm' : 'maj7', numeral: minor ? 'i' : 'Imaj7' }
	].map((c, i) => fromChord(i === bar ? own : buildChord(c.root, c.quality), c.numeral));
	plans.push({ id: 'twoFiveOne', bars: [cadence[0]!, cadence[1]!, cadence[2]!, cadence[2]!] });
	return plans;
}

/** The backings offered for what is being practised, the default first. */
export function backingPlans(source: BackingSource): BackingPlan[] {
	return source.kind === 'scale' ? scalePlans(source.tonic, source.scale) : chordPlans(source);
}

/** The plan's chords with the bars a chord is held for merged: i7 i7 IV7 IV7 → i7 IV7. */
export function planChords(plan: BackingPlan): BackingChord[] {
	return plan.bars.filter((c, i) => c.symbol !== plan.bars[i - 1]?.symbol);
}

export type BackingPart = 'guitar' | 'bass' | 'drums';
export const BACKING_PARTS: readonly BackingPart[] = ['guitar', 'bass', 'drums'];
export type Drum = 'kick' | 'snare' | 'hat' | 'stick';

export interface BackingEvent {
	/** Ticks from the start of the bar. */
	start: number;
	/** Ticks. */
	length: number;
	/** 0–1. */
	volume: number;
	play: { part: 'drums'; drum: Drum } | { part: 'guitar' | 'bass'; midis: readonly number[] };
}

/** Lowest and highest bass note the groove can ask for. */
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

const drum = (name: Drum, start: number, volume: number): BackingEvent => ({
	start,
	length: 1,
	volume,
	play: { part: 'drums', drum: name }
});

/** Bars after which the drummer plays a small fill. */
const PHRASE = 4;

/** What the band plays in bar `index` (counted from the start), a bar being 3 or 4 beats. */
export function backingBar(plan: BackingPlan, index: number, beats: 3 | 4): BackingEvent[] {
	const chord = plan.bars[index % plan.bars.length]!;
	const next = plan.bars[(index + 1) % plan.bars.length]!;
	const at = (beat: number) => beat * TICKS_PER_BEAT;
	const fill = index % PHRASE === PHRASE - 1;

	const drums = [
		...Array.from({ length: beats * 2 }, (_, i) => drum('hat', at(i / 2), i % 2 ? 0.45 : 0.8)),
		...(beats === 4
			? [
					drum('kick', at(0), 1),
					drum('kick', at(2), 0.9),
					drum('kick', at(2.5), 0.75),
					drum('snare', at(1), 0.9),
					drum('snare', at(3), 0.9)
				]
			: [drum('kick', at(0), 1), drum('snare', at(1), 0.6), drum('snare', at(2), 0.8)]),
		...(fill ? [drum('snare', at(beats - 0.5), 0.7)] : [])
	];

	const root = bassNote(chord.root);
	const fifth = chord.fifth === null ? root : root + ((chord.fifth - chord.root + 12) % 12);
	const target = bassNote(next.root);
	// Lead into a new chord from a semitone away; otherwise stay on the chord.
	const last = next.root === chord.root ? fifth : target > BASS_LOW ? target - 1 : target + 1;
	const bass = (midi: number, beat: number, length: number, volume = 0.9): BackingEvent => ({
		start: at(beat),
		length: at(length),
		volume,
		play: { part: 'bass', midis: [midi] }
	});
	const line =
		beats === 4
			? [bass(root, 0, 1.5), bass(root, 1.5, 0.5, 0.75), bass(root, 2, 1), bass(last, 3, 1, 0.8)]
			: [bass(root, 0, 1.5), bass(root, 1.5, 0.5, 0.75), bass(last, 2, 1, 0.8)];

	const midis = compVoicing(chord);
	const stab = (beat: number, length: number, volume: number): BackingEvent => ({
		start: at(beat),
		length: at(length),
		volume,
		play: { part: 'guitar', midis }
	});
	const comp = [
		stab(0, 1, 0.55),
		stab(1.5, 0.5, 0.42),
		...(beats === 4 ? [stab(2.5, 1, 0.48)] : [])
	];

	return [...drums, ...line, ...comp].sort((a, b) => a.start - b.start);
}

/** One bar of stick clicks before the band comes in. */
export function countIn(beats: 3 | 4): BackingEvent[] {
	return Array.from({ length: beats }, (_, i) => drum('stick', i * TICKS_PER_BEAT, i ? 0.7 : 1));
}

/** Every sampled note a plan needs, so it can be fetched before it is played. */
export function planNotes(plan: BackingPlan): Record<'guitar' | 'bass', number[]> {
	const out = { guitar: new Set<number>(), bass: new Set<number>() };
	for (const beats of [3, 4] as const)
		plan.bars.forEach((_, i) => {
			for (const { play } of backingBar(plan, i, beats))
				if (play.part !== 'drums') for (const m of play.midis) out[play.part].add(m);
		});
	return { guitar: [...out.guitar], bass: [...out.bass] };
}
