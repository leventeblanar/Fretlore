/**
 * The theory lessons' tests: questions made by rule, so every run is different. A question is
 * data (the UI words it per language); `options` are note names, numbers or interval names.
 */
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

export type QuizTopic = 'notes' | 'intervals' | 'scales';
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
	| { kind: 'relative'; tonic: string; notes: string[] };

export type QuizQuestion = Asked & { options: string[]; answer: number };
type Kind = QuizQuestion['kind'];

export const QUIZ_LENGTH = 8;
/** Right answers that complete the lesson. */
export const QUIZ_PASS = 7;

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

const MAKERS: { [K in Kind]: (random: Random, tuning: Tuning) => QuizQuestion } = {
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
	}
};

const KINDS: Readonly<Record<QuizTopic, readonly Kind[]>> = {
	notes: ['move', 'count', 'fret', 'enharmonic'],
	intervals: ['name', 'build', 'size', 'invert'],
	scales: ['degree', 'step', 'spelling', 'outsider', 'relative']
};

/** What is asked, without the order of the answers: two alike would be a repeat. */
function key(q: QuizQuestion): string {
	return JSON.stringify({ ...q, options: null, answer: q.options[q.answer] });
}

/** A test of different questions, every kind of the lesson in turn. */
export function makeQuiz(
	topic: QuizTopic,
	tuning: Tuning,
	random: Random,
	length = QUIZ_LENGTH
): QuizQuestion[] {
	const kinds = KINDS[topic];
	const quiz = new Map<string, QuizQuestion>();
	while (quiz.size < length) {
		const q = MAKERS[kinds[quiz.size % kinds.length] ?? 'move'](random, tuning);
		quiz.set(key(q), q);
	}
	return shuffle(random, [...quiz.values()]);
}
