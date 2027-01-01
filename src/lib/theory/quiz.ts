/**
 * The theory lessons' tests: questions made by rule, so every run is different. A question is
 * data (the UI words it per language); `options` are note names, numbers or interval names.
 */
import { Note } from 'tonal';
import { buildChord, type Chord } from './chords.ts';
import { diatonicChords } from './diatonic.ts';
import { stackOffsets } from './harmony.ts';
import {
	chromaticName,
	intervalBetween,
	intervalName,
	noteAway,
	type Accidentals
} from './intervals.ts';
import { pitchClass } from './notes.ts';
import { scaleSteps } from './scale/steps.ts';
import { scaleDegrees, tonicName } from './scales.ts';
import { openMidi, type Tuning } from './tuning.ts';

type Lesson =
	'notes' | 'intervals' | 'scales' | 'degrees' | 'triads' | 'sevenths' | 'arpeggios' | 'keys';
/** A lesson, or the last one, which asks about all of them. */
export type QuizTopic = Lesson | 'playground';
export type QuizScale = 'major' | 'aeolian';

type Asked =
	/** `path` is every note on the way, both ends included. */
	| { kind: 'move'; from: string; semitones: number; path: string[] }
	| { kind: 'count'; from: string; to: string; path: string[] }
	/** `string` is the guitarist's number: 1 = highest. */
	| { kind: 'fret'; string: number; open: string; fret: number }
	| { kind: 'enharmonic'; note: string }
	| { kind: 'name'; from: string; to: string; semitones: number; letters: string[] }
	| { kind: 'build'; from: string; interval: string; semitones: number; letters: string[] }
	/** `example` is the note that far above C. */
	| { kind: 'size'; interval: string; example: string }
	| { kind: 'invert'; interval: string }
	| { kind: 'degree'; tonic: string; scale: QuizScale; degree: number; notes: string[] }
	| { kind: 'step'; scale: QuizScale; step: number; steps: number[] }
	| { kind: 'spelling'; tonic: string; scale: QuizScale; degree: number; notes: string[] }
	| { kind: 'outsider'; tonic: string; scale: QuizScale; notes: string[] }
	| { kind: 'relative'; tonic: string; notes: string[] }
	| { kind: 'degreeOf'; tonic: string; scale: QuizScale; note: string; notes: string[] }
	/** Options are DEGREE_NAMES. */
	| { kind: 'degreeName'; scale: QuizScale; degree: number }
	| { kind: 'tonicOf'; note: string; degree: number; notes: string[] }
	| { kind: 'distance'; scale: QuizScale; degree: number; steps: number[] }
	/** `symbol` is the chord's: 'Cm7'; `notes` its tones, root first. Options: 'C Eb G Bb'. */
	| { kind: 'chordTones'; symbol: string; labels: string[] }
	| { kind: 'chordName'; notes: string[]; labels: string[] }
	| { kind: 'chordNote'; symbol: string; label: string; notes: string[] }
	/** Options: '0-4-7'. */
	| { kind: 'formula'; quality: string; labels: string[] }
	/** Options: the inversion's number. */
	| { kind: 'inversion'; symbol: string; bass: string; notes: string[] }
	/** Two chords on one root, one note apart. Options: 'E → Eb'. */
	| { kind: 'alter'; from: string; to: string; before: string[]; after: string[] }
	| { kind: 'notInChord'; symbol: string; notes: string[] }
	| { kind: 'roleOf'; symbol: string; note: string; notes: string[]; labels: string[] }
	| { kind: 'order'; symbol: string; label: string; direction: 'up' | 'down'; notes: string[] }
	/** `chords` are all seven of the major key. */
	| { kind: 'diatonic'; tonic: string; numeral: string; chords: string[] }
	| { kind: 'numeral'; tonic: string; symbol: string; chords: string[]; numerals: string[] }
	| { kind: 'foreign'; tonic: string; chords: string[] }
	| { kind: 'keyOf'; symbols: string[]; chords: string[] };

export type QuizQuestion = Asked & { options: string[]; answer: number };
type Kind = QuizQuestion['kind'];

/** How many questions, and how many right answers complete the lesson. The last test is longer. */
export const quizSize = (topic: QuizTopic): { length: number; pass: number } =>
	topic === 'playground' ? { length: 12, pass: 10 } : { length: 8, pass: 7 };

/** The degrees' names from 1 to 7; a natural minor scale has a subtonic instead of a leading tone. */
export const DEGREE_NAMES = [
	'tonic',
	'supertonic',
	'mediant',
	'subdominant',
	'dominant',
	'submediant',
	'leadingTone'
] as const;
export type DegreeName = (typeof DEGREE_NAMES)[number] | 'subtonic';

export const degreeName = (degree: number, scale: QuizScale): DegreeName =>
	degree === 7 && scale === 'aeolian' ? 'subtonic' : (DEGREE_NAMES[degree - 1] ?? 'tonic');

type Random = () => number;

const between = (random: Random, low: number, high: number) =>
	low + Math.floor(random() * (high - low + 1));

function pick<T>(random: Random, list: readonly T[]): T {
	const item = list[Math.floor(random() * list.length)];
	if (item === undefined) throw new Error('nothing to pick from');
	return item;
}

function shuffle<T>(random: Random, list: readonly T[]): T[] {
	return list
		.map((item) => ({ item, at: random() }))
		.sort((a, b) => a.at - b.at)
		.map(({ item }) => item);
}

/** Mixes the right answer among up to three wrong ones. */
function ask(random: Random, asked: Asked, right: string, wrong: readonly string[]): QuizQuestion {
	const others = shuffle(
		random,
		[...new Set(wrong)].filter((w) => w !== right)
	).slice(0, 3);
	const options = shuffle(random, [right, ...others]);
	return { ...asked, options, answer: options.indexOf(right) };
}

const plain = (note: string) => note.replace(/-?\d+$/, '');
const NEAR = [-2, -1, 1, 2];
/** The notes around a note, none of them another name for it. */
const neighbours = (note: string, accidentals: Accidentals) =>
	NEAR.map((n) => chromaticName(pitchClass(note) + n, accidentals));
const accidentalsOf = (note: string): Accidentals => (note.includes('b') ? 'flat' : 'sharp');
const nearNumbers = (n: number, max: number) =>
	[...NEAR, -3, 3]
		.map((d) => n + d)
		.filter((x) => x >= 1 && x <= max)
		.map(String);

/** Letters from one note up to another: E, F, G. */
function lettersUp(from: string, count: number): string[] {
	const start = 'CDEFGAB'.indexOf(from[0] ?? 'C');
	return Array.from({ length: count }, (_, i) => 'CDEFGAB'[(start + i) % 7] ?? 'C');
}

/** Starting notes whose intervals stay readable. */
const ROOTS = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'Bb', 'Eb'];

/** An interval of 1–12 semitones up from a note, without double sharps or flats. */
function intervalUp(random: Random) {
	for (;;) {
		const from = pick(random, ROOTS);
		const semitones = between(random, 1, 12);
		const interval = intervalName(semitones, semitones === 6 && random() < 0.5);
		const end = noteAway(`${from}4`, interval, 'up');
		const to = plain(end);
		if (to.length > 2) continue;
		const letters = lettersUp(from, intervalBetween(`${from}4`, end).number);
		return { from, to, semitones, interval, letters };
	}
}

function scaleQuestion(random: Random) {
	const scale = pick<QuizScale>(random, ['major', 'aeolian']);
	const tonic = tonicName(between(random, 0, 11), scale);
	return { scale, tonic, notes: scaleDegrees(tonic, scale).map((d) => d.note) };
}

const TRIADS = ['maj', 'm', 'dim', 'aug'];
const SEVENTHS = ['maj7', '7', 'm7', 'mMaj7', 'm7b5', 'dim7'];
const qualitiesOf = (lesson: Lesson): string[] =>
	lesson === 'triads'
		? TRIADS
		: lesson === 'sevenths'
			? SEVENTHS
			: ['maj', 'm', 'dim', 'maj7', '7', 'm7', 'm7b5'];

const names = (chord: Chord) => chord.tones.map((t) => t.name);
const readable = (notes: readonly string[]) => notes.every((n) => /^[A-G][b#]?$/.test(n));

/** A chord of the lesson's kinds, without double sharps or flats. */
function someChord(random: Random, lesson: Lesson): Chord {
	for (;;) {
		const quality = pick(random, qualitiesOf(lesson));
		const minor = stackOffsets(quality)[0] === 3;
		const root = tonicName(between(random, 0, 11), minor ? 'aeolian' : 'major');
		const chord = buildChord(root, quality);
		if (readable(names(chord))) return chord;
	}
}

/** Chords that turn into each other by moving one note a semitone. */
const ONE_APART: Readonly<Partial<Record<Lesson, readonly [string, string][]>>> = {
	triads: [
		['maj', 'm'],
		['m', 'dim'],
		['maj', 'aug']
	],
	sevenths: [
		['maj7', '7'],
		['7', 'm7'],
		['m7', 'm7b5'],
		['m7b5', 'dim7'],
		['maj7', 'mMaj7']
	]
};

const rotate = <T>(list: readonly T[], by: number): T[] => [
	...list.slice(by),
	...list.slice(0, by)
];

function majorKey(random: Random, sevenths = random() < 0.4) {
	const tonic = tonicName(between(random, 0, 11), 'major');
	const list = diatonicChords(tonic, 'major', sevenths);
	return {
		tonic,
		list,
		chords: list.map((d) => d.chord.symbol),
		numerals: list.map((d) => d.numeral)
	};
}

/** The same root with the other third: what the key does not have there. */
function flipped(chord: Chord): string {
	const seventh = chord.tones.length === 4;
	const minor = chord.quality.intervals.includes('3m');
	return buildChord(chord.root, minor ? (seventh ? '7' : 'maj') : seventh ? 'm7' : 'm').symbol;
}

const MAKERS: { [K in Kind]: (random: Random, tuning: Tuning, lesson: Lesson) => QuizQuestion } = {
	move(random) {
		const accidentals = pick<Accidentals>(random, ['sharp', 'flat']);
		const start = between(random, 0, 11);
		const semitones = between(random, 1, 7) * (random() < 0.6 ? 1 : -1);
		const path = Array.from({ length: Math.abs(semitones) + 1 }, (_, i) =>
			chromaticName(start + i * Math.sign(semitones), accidentals)
		);
		const [from = '', to = ''] = [path[0], path.at(-1)];
		return ask(random, { kind: 'move', from, semitones, path }, to, neighbours(to, accidentals));
	},
	count(random) {
		const accidentals = pick<Accidentals>(random, ['sharp', 'flat']);
		const start = between(random, 0, 11);
		const semitones = between(random, 1, 11);
		const path = Array.from({ length: semitones + 1 }, (_, i) =>
			chromaticName(start + i, accidentals)
		);
		const [from = '', to = ''] = [path[0], path.at(-1)];
		return ask(
			random,
			{ kind: 'count', from, to, path },
			String(semitones),
			nearNumbers(semitones, 12)
		);
	},
	fret(random, tuning) {
		const index = between(random, 0, tuning.strings.length - 1);
		const fret = between(random, 1, 12);
		const open = plain(tuning.strings[index] ?? 'E2');
		const note = chromaticName((openMidi(tuning)[index] ?? 40) + fret, accidentalsOf(open));
		return ask(
			random,
			{ kind: 'fret', string: tuning.strings.length - index, open, fret },
			note,
			neighbours(note, accidentalsOf(open))
		);
	},
	enharmonic(random) {
		const black = [1, 3, 6, 8, 10];
		const [given, other] = shuffle<Accidentals>(random, ['sharp', 'flat']);
		const pc = pick(random, black);
		return ask(
			random,
			{ kind: 'enharmonic', note: chromaticName(pc, given ?? 'sharp') },
			chromaticName(pc, other ?? 'flat'),
			black.map((p) => chromaticName(p, other ?? 'flat'))
		);
	},
	name(random) {
		const { from, to, semitones, interval, letters } = intervalUp(random);
		const near = NEAR.map((n) => semitones + n).filter((n) => n >= 1 && n <= 12);
		// The tritone's other name is the trap: the letters tell them apart.
		const wrong = semitones === 6 ? [intervalName(6), intervalName(6, true)] : [];
		return ask(random, { kind: 'name', from, to, semitones, letters }, interval, [
			...wrong,
			...near.map((n) => intervalName(n))
		]);
	},
	build(random) {
		const { from, to, semitones, interval, letters } = intervalUp(random);
		return ask(
			random,
			{ kind: 'build', from, interval, semitones, letters },
			to,
			neighbours(to, accidentalsOf(to))
		);
	},
	size(random) {
		const semitones = between(random, 1, 12);
		const interval = intervalName(semitones);
		return ask(
			random,
			{ kind: 'size', interval, example: plain(noteAway('C4', interval, 'up')) },
			String(semitones),
			nearNumbers(semitones, 13)
		);
	},
	invert(random) {
		// Not the tritone, whose inversion sounds the same, and not the octave.
		const semitones = pick(random, [1, 2, 3, 4, 5, 7, 8, 9, 10, 11]);
		const right = 12 - semitones;
		return ask(
			random,
			{ kind: 'invert', interval: intervalName(semitones) },
			intervalName(right),
			NEAR.map((n) => right + n)
				.filter((n) => n >= 1 && n <= 11)
				.map((n) => intervalName(n))
		);
	},
	degree(random) {
		const { scale, tonic, notes } = scaleQuestion(random);
		const degree = between(random, 2, 7);
		const note = notes[degree - 1] ?? '';
		const accidentals = accidentalsOf(notes.join(''));
		return ask(
			random,
			{ kind: 'degree', tonic, scale, degree, notes },
			note,
			neighbours(note, accidentals)
		);
	},
	step(random) {
		const scale = pick<QuizScale>(random, ['major', 'aeolian']);
		const steps = scaleSteps(scale);
		const step = between(random, 1, 7);
		const right = steps[step - 1] ?? 2;
		// Always in the same order: a pair needs no shuffling.
		return { kind: 'step', scale, step, steps, options: ['2', '1'], answer: right === 2 ? 0 : 1 };
	},
	spelling(random) {
		for (;;) {
			const { scale, tonic, notes } = scaleQuestion(random);
			const degree = between(random, 2, 7);
			const note = notes[degree - 1] ?? '';
			if (note.length === 1) continue;
			const other = (['sharp', 'flat'] as const)
				.map((a) => chromaticName(pitchClass(note), a))
				.filter((name) => name !== note);
			return ask(random, { kind: 'spelling', tonic, scale, degree, notes }, note, other);
		}
	},
	outsider(random) {
		const { scale, tonic, notes } = scaleQuestion(random);
		const inside = new Set(notes.map(pitchClass));
		const outside = Array.from({ length: 12 }, (_, pc) => pc).filter((pc) => !inside.has(pc));
		return ask(
			random,
			{ kind: 'outsider', tonic, scale, notes },
			chromaticName(pick(random, outside), accidentalsOf(notes.join(''))),
			notes
		);
	},
	relative(random) {
		const tonic = tonicName(between(random, 0, 11), 'major');
		const notes = scaleDegrees(tonic, 'major').map((d) => d.note);
		const right = notes[5] ?? '';
		return ask(
			random,
			{ kind: 'relative', tonic, notes },
			right,
			[1, 2, 4].map((i) => notes[i] ?? '')
		);
	},
	degreeOf(random) {
		const { scale, tonic, notes } = scaleQuestion(random);
		const degree = between(random, 2, 7);
		return ask(
			random,
			{ kind: 'degreeOf', tonic, scale, note: notes[degree - 1] ?? '', notes },
			String(degree),
			nearNumbers(degree, 7)
		);
	},
	degreeName(random) {
		const scale = pick<QuizScale>(random, ['major', 'aeolian']);
		const degree = between(random, 1, 7);
		const wrong = DEGREE_NAMES.map((_, i) => degreeName(i + 1, scale));
		return ask(random, { kind: 'degreeName', scale, degree }, degreeName(degree, scale), wrong);
	},
	tonicOf(random) {
		const pc = between(random, 0, 11);
		const tonic = tonicName(pc, 'major');
		const notes = scaleDegrees(tonic, 'major').map((d) => d.note);
		const degree = between(random, 2, 7);
		return ask(
			random,
			{ kind: 'tonicOf', note: notes[degree - 1] ?? '', degree, notes },
			tonic,
			[1, 2, 5, 7, 10, 11].map((n) => tonicName(pc + n, 'major'))
		);
	},
	distance(random) {
		const scale = pick<QuizScale>(random, ['major', 'aeolian']);
		const steps = scaleSteps(scale);
		const degree = between(random, 2, 7);
		const semitones = steps.slice(0, degree - 1).reduce((sum, n) => sum + n, 0);
		return ask(
			random,
			{ kind: 'distance', scale, degree, steps: steps.slice(0, degree - 1) },
			String(semitones),
			nearNumbers(semitones, 12)
		);
	},
	chordTones(random, _, lesson) {
		const chord = someChord(random, lesson);
		const others = qualitiesOf(lesson).map((q) => buildChord(chord.root, q));
		return ask(
			random,
			{ kind: 'chordTones', symbol: chord.symbol, labels: chord.tones.map((t) => t.label) },
			names(chord).join(' '),
			others.filter((c) => c.tones.length === chord.tones.length).map((c) => names(c).join(' '))
		);
	},
	chordName(random, _, lesson) {
		const chord = someChord(random, lesson);
		return ask(
			random,
			{ kind: 'chordName', notes: names(chord), labels: chord.tones.map((t) => t.label) },
			chord.symbol,
			qualitiesOf(lesson).map((q) => buildChord(chord.root, q).symbol)
		);
	},
	chordNote(random, _, lesson) {
		const chord = someChord(random, lesson);
		const tone = pick(random, chord.tones.slice(1));
		return ask(
			random,
			{ kind: 'chordNote', symbol: chord.symbol, label: tone.label, notes: names(chord) },
			tone.name,
			neighbours(tone.name, accidentalsOf(names(chord).join('')))
		);
	},
	formula(random, _, lesson) {
		const list = qualitiesOf(lesson);
		const quality = pick(random, list);
		const write = (q: string) => [0, ...stackOffsets(q)].join('-');
		return ask(
			random,
			{
				kind: 'formula',
				quality,
				labels: buildChord('C', quality).tones.map((t) => t.label)
			},
			write(quality),
			list.map(write)
		);
	},
	inversion(random, _, lesson) {
		const chord = someChord(random, lesson);
		const bass = between(random, 0, chord.tones.length - 1);
		return ask(
			random,
			{
				kind: 'inversion',
				symbol: chord.symbol,
				bass: names(chord)[bass] ?? '',
				notes: names(chord)
			},
			String(bass),
			chord.tones.map((_tone, i) => String(i))
		);
	},
	alter(random, _, lesson) {
		for (;;) {
			const [from, to] = pick(random, ONE_APART[lesson] ?? ONE_APART.triads ?? []);
			const root = pick(random, ROOTS);
			const [a, b] = shuffle(random, [buildChord(root, from), buildChord(root, to)]);
			if (!a || !b) continue;
			const [before, after] = [names(a), names(b)];
			const at = before.findIndex((note, i) => note !== after[i]);
			const move = (note: string, by: string) => `${note} → ${Note.transpose(note, by)}`;
			const wrong = before.flatMap((note) => [move(note, '1A'), move(note, '-1A')]);
			if (!readable([...before, ...after])) continue;
			return ask(
				random,
				{ kind: 'alter', from: a.symbol, to: b.symbol, before, after },
				`${before[at] ?? ''} → ${after[at] ?? ''}`,
				wrong.filter((w) => w.split(' → ').every((n) => readable([n])))
			);
		}
	},
	notInChord(random, _, lesson) {
		const chord = someChord(random, lesson);
		const inside = new Set(chord.tones.map((t) => t.pc));
		const outside = Array.from({ length: 12 }, (__, pc) => pc).filter((pc) => !inside.has(pc));
		return ask(
			random,
			{ kind: 'notInChord', symbol: chord.symbol, notes: names(chord) },
			chromaticName(pick(random, outside), accidentalsOf(names(chord).join(''))),
			names(chord)
		);
	},
	roleOf(random, _, lesson) {
		const chord = someChord(random, lesson);
		const tone = pick(random, chord.tones);
		const labels = chord.tones.map((t) => t.label);
		return ask(
			random,
			{ kind: 'roleOf', symbol: chord.symbol, note: tone.name, notes: names(chord), labels },
			tone.label,
			['1', 'b3', '3', '5', 'b7', '7'].filter((label) => label !== tone.label)
		);
	},
	order(random, _, lesson) {
		const chord = someChord(random, lesson);
		const notes = names(chord);
		const from = between(random, 0, notes.length - 1);
		const direction = pick(random, ['up', 'down'] as const);
		const up = rotate(notes, from);
		// Down from a tone: that tone, then the others backwards.
		const down = [up[0] ?? '', ...up.slice(1).toReversed()];
		return ask(
			random,
			{
				kind: 'order',
				symbol: chord.symbol,
				label: chord.tones[from]?.label ?? '1',
				direction,
				notes
			},
			(direction === 'up' ? up : down).join(' '),
			[up, down, rotate(up, 1), rotate(down, 1)].map((list) => list.join(' '))
		);
	},
	diatonic(random) {
		const { tonic, list, chords } = majorKey(random);
		const i = between(random, 0, 6);
		const right = list[i];
		if (!right) throw new Error('a key has seven chords');
		return ask(
			random,
			{ kind: 'diatonic', tonic, numeral: right.numeral, chords },
			right.chord.symbol,
			[flipped(right.chord), ...rotate(chords, i + 1).slice(0, 2), chords[(i + 3) % 7] ?? '']
		);
	},
	numeral(random) {
		const { tonic, chords, numerals } = majorKey(random);
		const i = between(random, 0, 6);
		return ask(
			random,
			{ kind: 'numeral', tonic, symbol: chords[i] ?? '', chords, numerals },
			numerals[i] ?? '',
			numerals
		);
	},
	foreign(random) {
		const { tonic, list, chords } = majorKey(random, false);
		return ask(
			random,
			{ kind: 'foreign', tonic, chords },
			flipped(pick(random, list).chord),
			chords
		);
	},
	keyOf(random) {
		const { tonic, chords } = majorKey(random, false);
		const pc = pitchClass(tonic);
		return ask(
			random,
			// IV, V and I together belong to one major key only.
			{
				kind: 'keyOf',
				symbols: shuffle(
					random,
					[0, 3, 4].map((i) => chords[i] ?? '')
				),
				chords
			},
			tonic,
			[2, 5, 7, 10].map((n) => tonicName(pc + n, 'major'))
		);
	}
};

const KINDS: Readonly<Record<Lesson, readonly Kind[]>> = {
	notes: ['move', 'count', 'fret', 'enharmonic'],
	intervals: ['name', 'build', 'size', 'invert'],
	scales: ['degree', 'step', 'spelling', 'outsider', 'relative'],
	degrees: ['degree', 'degreeOf', 'degreeName', 'tonicOf', 'distance'],
	triads: ['chordTones', 'chordName', 'formula', 'inversion', 'alter'],
	sevenths: ['chordTones', 'chordName', 'formula', 'chordNote', 'alter'],
	arpeggios: ['chordNote', 'roleOf', 'order', 'notInChord'],
	keys: ['diatonic', 'numeral', 'foreign', 'keyOf']
};
const ALL = Object.keys(KINDS) as Lesson[];

/** What is asked, without the order of the answers: two alike would be a repeat. */
function key(q: QuizQuestion): string {
	return JSON.stringify({ ...q, options: null, answer: q.options[q.answer] });
}

/** A test of different questions, every kind of the lesson in turn. */
export function makeQuiz(
	topic: QuizTopic,
	tuning: Tuning,
	random: Random,
	length = quizSize(topic).length
): QuizQuestion[] {
	/** The last lesson goes round the lessons; the others round their own kinds. */
	const turn = (i: number): [Lesson, Kind] => {
		if (topic === 'playground') {
			const lesson = ALL[i % ALL.length] ?? 'notes';
			return [lesson, pick(random, KINDS[lesson])];
		}
		return [topic, KINDS[topic][i % KINDS[topic].length] ?? 'move'];
	};
	const quiz = new Map<string, QuizQuestion>();
	while (quiz.size < length) {
		const [lesson, kind] = turn(quiz.size);
		const q = MAKERS[kind](random, tuning, lesson);
		quiz.set(key(q), q);
	}
	return shuffle(random, [...quiz.values()]);
}
