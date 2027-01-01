import { Interval, Note } from 'tonal';
import { describe, expect, it } from 'vitest';
import { MESSAGES } from '../i18n/messages.ts';
import { foldOctave } from './intervals.ts';
import { pitchClass } from './notes.ts';
import { QUIZ_LENGTH, makeQuiz, type QuizQuestion, type QuizTopic } from './quiz.ts';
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

const TOPICS: QuizTopic[] = ['notes', 'intervals', 'scales'];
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
	}
}

describe('makeQuiz', () => {
	it.each(TOPICS)('%s: exactly one option is right in every question', (topic) => {
		for (const tuning of [STANDARD, ...TUNING_PRESETS.slice(-2)])
			for (let seed = 0; seed < 150; seed++) {
				const quiz = makeQuiz(topic, tuning, seeded(seed));
				expect(quiz).toHaveLength(QUIZ_LENGTH);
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
