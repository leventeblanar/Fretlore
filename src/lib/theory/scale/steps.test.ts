import { describe, expect, it } from 'vitest';
import { SCALES } from '../../catalog.ts';
import { scaleDegrees } from '../scales.ts';
import { STANDARD, TUNING_PRESETS } from '../tuning.ts';
import {
	buildScale,
	cumulativeSteps,
	findScaleBySteps,
	midiFrom,
	pathOnNeck,
	scaleSteps
} from './steps.ts';

const MAJOR = [2, 2, 1, 2, 2, 2, 1];
const MINOR = [2, 1, 2, 2, 1, 2, 2];
const names = (tonic: string, steps: number[]) =>
	buildScale(tonic, steps)
		.tones.map((t) => t.note)
		.join(' ');

describe('scale steps', () => {
	it('reads the steps of the scales', () => {
		expect(scaleSteps('major')).toEqual(MAJOR);
		expect(scaleSteps('aeolian')).toEqual(MINOR);
		expect(cumulativeSteps(MAJOR)).toEqual([0, 2, 4, 5, 7, 9, 11, 12]);
	});

	it.each([
		['C', MAJOR, 'C D E F G A B'],
		['G', MAJOR, 'G A B C D E F#'],
		['F', MAJOR, 'F G A Bb C D E'],
		['F#', MAJOR, 'F# G# A# B C# D# E#'],
		['A', MINOR, 'A B C D E F G']
	])('builds %s with one letter per note', (tonic, steps, expected) => {
		expect(names(tonic, steps)).toBe(expected);
	});

	it('builds the same scale the Scales page shows', () => {
		for (const scale of ['major', 'aeolian', 'dorian', 'lydian', 'melodic minor'])
			expect(buildScale('Eb', scaleSteps(scale)).tones).toEqual(scaleDegrees('Eb', scale));
	});

	it('calls steps that miss the octave an experiment and keeps them readable', () => {
		const wide = buildScale('C', [2, 2, 2, 2, 2, 2, 2]);
		expect(wide).toMatchObject({ total: 14, closes: false });
		const narrow = buildScale('C', [1, 1, 1, 1, 1, 1, 1]);
		expect(narrow).toMatchObject({ total: 7, closes: false });
		expect(narrow.tones.map((t) => t.note).join(' ')).toBe('C C# D D# E F F#');
	});

	it('recognises the scales it knows', () => {
		expect(findScaleBySteps(MAJOR, SCALES)).toBe('major');
		expect(findScaleBySteps([2, 1, 2, 2, 2, 1, 2], SCALES)).toBe('dorian');
		expect(findScaleBySteps([2, 2, 2, 2, 2, 2, 2], SCALES)).toBeNull();
	});
});

describe('pathOnNeck', () => {
	it('plays C major in the usual one-octave shape', () => {
		const midis = cumulativeSteps(MAJOR).map((n) => 48 + n);
		expect(pathOnNeck(midis, STANDARD, 24).map((p) => p && `${p.string}-${p.fret}`)).toEqual([
			'1-3',
			'1-5',
			'2-2',
			'2-3',
			'2-5',
			'3-2',
			'3-4',
			'3-5'
		]);
	});

	it('finds every pitch in every preset tuning', () => {
		for (const tuning of TUNING_PRESETS)
			for (let pc = 0; pc < 12; pc++) {
				const midis = cumulativeSteps(MAJOR).map((n) => midiFrom(pc, 48) + n);
				expect(pathOnNeck(midis, tuning, 24).map((p) => p?.midi)).toEqual(midis);
			}
	});
});
