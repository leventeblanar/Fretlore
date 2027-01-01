import { Interval, Note } from 'tonal';
import { describe, expect, it } from 'vitest';
import { MESSAGES } from '../i18n/messages.ts';
import { foldOctave } from './intervals.ts';
import { pitchClass } from './notes.ts';
import { makeQuiz, quizSize, type QuizQuestion, type QuizTopic } from './quiz.ts';
import { STANDARD, TUNING_PRESETS, type Tuning } from './tuning.ts';

/** A repeatable random source (mulberry32). */
function seeded(seed: number) {
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const TOPICS: QuizTopic[] = [
	'notes',
	'intervals',
	'scales',
	'degrees',
	'triads',
	'sevenths',
	'arpeggios',
	'keys',
	'playground'
];

/** Chord symbols by their semitones, written out apart from the app's own table. */
const CHORDS: Record<string, number[]> = {
	'': [0, 4, 7],
	m: [0, 3, 7],
	dim: [0, 3, 6],
	aug: [0, 4, 8],
	maj7: [0, 4, 7, 11],
	'7': [0, 4, 7, 10],
	m7: [0, 3, 7, 10],
	'm(maj7)': [0, 3, 7, 11],
	m7b5: [0, 3, 6, 10],
	dim7: [0, 3, 6, 9]
};
const QUALITY_SUFFIX: Record<string, string> = { maj: '', mMaj7: 'm(maj7)' };
function chordPcs(symbol: string): number[] {
	const [, root = 'C', suffix = ''] = symbol.match(/^([A-G][b#]?)(.*)$/) ?? [];
	return (CHORDS[suffix] ?? []).map((n) => foldOctave(pitchClass(root) + n));
}
const pcs = (notes: string) => notes.split(' ').map(pitchClass);
/** The letters climb in thirds: C Eb G, not C D# G. */
const inThirds = (notes: string) =>
	notes
		.split(' ')
		.every(
			(n, i, all) =>
				i === 0 ||
				('CDEFGAB'.indexOf(n[0] ?? '') - 'CDEFGAB'.indexOf(all[i - 1]?.[0] ?? '') + 7) % 7 === 2
		);
const LABELS: Record<string, number> = {
	'1': 0,
	b3: 3,
	'3': 4,
	b5: 6,
	'5': 7,
	'#5': 8,
	bb7: 9,
	b7: 10,
	'7': 11
};
const DEGREES = ['tonic', 'supertonic', 'mediant', 'subdominant', 'dominant', 'submediant'];
/** Is the chord made of the notes of this major scale? */
const inKey = (symbol: string, tonic: string) =>
	chordPcs(symbol).every((pc) => STEPS.major.includes(foldOctave(pc - pitchClass(tonic))));
const up = (from: string, to: string) => foldOctave(pitchClass(to) - pitchClass(from));
const STEPS = { major: [0, 2, 4, 5, 7, 9, 11], aeolian: [0, 2, 3, 5, 7, 8, 10] };

/** Is this option a right answer? Worked out apart from the generator. */
function holds(q: QuizQuestion, option: string, tuning: Tuning): boolean {
	switch (q.kind) {
		case 'move':
			return up(q.from, option) === foldOctave(q.semitones);
		case 'count':
			return Number(option) === up(q.from, q.to);
		case 'fret': {
			const open = tuning.strings[tuning.strings.length - q.string] ?? '';
			return up(open, option) === q.fret % 12;
		}
		case 'enharmonic':
			return option !== q.note && up(q.note, option) === 0;
		case 'name':
			return Note.transpose(q.from, option) === q.to;
		case 'build':
			return Note.transpose(q.from, q.interval) === option;
		case 'size':
			return Interval.semitones(q.interval) === Number(option);
		case 'invert':
			return Interval.invert(q.interval) === option;
		case 'degree':
			return up(q.tonic, option) === STEPS[q.scale][q.degree - 1];
		case 'spelling': {
			const letters = 'CDEFGAB';
			const at = (letters.indexOf(q.tonic[0] ?? '') + q.degree - 1) % 7;
			return option[0] === letters[at] && up(q.tonic, option) === STEPS[q.scale][q.degree - 1];
		}
		case 'step': {
			const offsets = [...STEPS[q.scale], 12];
			return Number(option) === (offsets[q.step] ?? 0) - (offsets[q.step - 1] ?? 0);
		}
		case 'outsider':
			return !STEPS[q.scale].includes(up(q.tonic, option));
		case 'relative':
			return up(q.tonic, option) === 9;
		case 'degreeOf':
			return STEPS[q.scale][Number(option) - 1] === up(q.tonic, q.note);
		case 'degreeName': {
			const seventh = q.scale === 'major' ? 'leadingTone' : 'subtonic';
			return option === [...DEGREES, seventh][q.degree - 1];
		}
		case 'tonicOf':
			return up(option, q.note) === STEPS.major[q.degree - 1];
		case 'distance':
			return Number(option) === STEPS[q.scale][q.degree - 1];
		case 'chordTones':
			return inThirds(option) && pcs(option).join() === chordPcs(q.symbol).join();
		case 'chordName':
			return chordPcs(option).join() === q.notes.map(pitchClass).join();
		case 'chordNote': {
			const root = chordPcs(q.symbol)[0] ?? 0;
			return foldOctave(pitchClass(option) - root) === LABELS[q.label];
		}
		case 'formula':
			return option === CHORDS[QUALITY_SUFFIX[q.quality] ?? q.quality]?.join('-');
		case 'inversion':
			return chordPcs(q.symbol)[Number(option)] === pitchClass(q.bass);
		case 'alter': {
			const [from = '', to = ''] = option.split(' → ');
			const changed = chordPcs(q.from).map((pc) => (pc === pitchClass(from) ? pitchClass(to) : pc));
			return changed.join() === chordPcs(q.to).join();
		}
		case 'notInChord':
			return !chordPcs(q.symbol).includes(pitchClass(option));
		case 'roleOf': {
			const root = chordPcs(q.symbol)[0] ?? 0;
			return foldOctave(pitchClass(q.note) - root) === LABELS[option];
		}
		case 'order': {
			const notes = pcs(option);
			const root = chordPcs(q.symbol)[0] ?? 0;
			const turn = notes.map((pc, i) => foldOctave((notes[i + 1] ?? notes[0] ?? 0) - pc));
			const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
			// Once round the chord is one octave up; going down it is more than one.
			const rises = sum(turn) === 12;
			return (
				foldOctave((notes[0] ?? 0) - root) === LABELS[q.label] && rises === (q.direction === 'up')
			);
		}
		case 'diatonic':
		case 'numeral': {
			const numeral = q.kind === 'diatonic' ? q.numeral : option;
			const symbol = q.kind === 'diatonic' ? option : q.symbol;
			const roman = (numeral.match(/^[IVivx]+/)?.[0] ?? '').toUpperCase();
			const degree = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'].indexOf(roman);
			const root = chordPcs(symbol)[0] ?? 0;
			return (
				foldOctave(root - pitchClass(q.tonic)) === STEPS.major[degree] && inKey(symbol, q.tonic)
			);
		}
		case 'foreign':
			return !inKey(option, q.tonic);
		case 'keyOf':
			return q.symbols.every((symbol) => inKey(symbol, option));
	}
}

describe('makeQuiz', () => {
	it.each(TOPICS)('%s: exactly one option is right in every question', (topic) => {
		for (const tuning of [STANDARD, ...TUNING_PRESETS.slice(-2)])
			for (let seed = 0; seed < 150; seed++) {
				const quiz = makeQuiz(topic, tuning, seeded(seed));
				expect(quiz).toHaveLength(quizSize(topic).length);
				for (const q of quiz) {
					expect(new Set(q.options).size).toBe(q.options.length);
					expect(q.options.length).toBeGreaterThanOrEqual(2);
					const right = q.options.flatMap((o, i) => (holds(q, o, tuning) ? [i] : []));
					expect(right, JSON.stringify(q)).toEqual([q.answer]);
				}
			}
	});

	it('asks something else the next time', () => {
		expect(makeQuiz('notes', STANDARD, seeded(1))).not.toEqual(
			makeQuiz('notes', STANDARD, seeded(2))
		);
	});

	it('is worded in both languages', () => {
		for (const { theory } of [MESSAGES.en, MESSAGES.hu])
			for (const topic of TOPICS)
				for (let seed = 0; seed < 20; seed++)
					for (const q of makeQuiz(topic, STANDARD, seeded(seed))) {
						const words = [
							theory.quiz.ask(q),
							theory.quiz.explain(q),
							...q.options.map((o) => theory.quiz.option(q, o))
						];
						for (const text of words) expect(text).not.toMatch(/undefined|NaN|^\s*$/);
					}
	});
});
