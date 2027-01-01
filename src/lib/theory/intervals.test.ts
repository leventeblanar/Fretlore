import { describe, expect, it } from 'vitest';
import {
	chromaticName,
	intervalBetween,
	intervalName,
	intervalShapes,
	noteAway
} from './intervals.ts';
import { STANDARD } from './tuning.ts';

describe('chromatic names', () => {
	it('puts nothing between E and F or B and C', () => {
		expect(chromaticName(4 + 1, 'sharp')).toBe('F');
		expect(chromaticName(11 + 1, 'flat')).toBe('C');
	});

	it('spells the notes between both ways', () => {
		expect(chromaticName(1, 'sharp')).toBe('C#');
		expect(chromaticName(1, 'flat')).toBe('Db');
	});
});

describe('intervalBetween', () => {
	it.each([
		['C4', 'G4', 7, 5, 'P'],
		['G4', 'C4', 7, 5, 'P'],
		['C4', 'C5', 12, 8, 'P'],
		['C4', 'C4', 0, 1, 'P'],
		['C4', 'F#4', 6, 4, 'A'],
		['C4', 'Gb4', 6, 5, 'd'],
		['C4', 'D#4', 3, 2, 'A'],
		['C4', 'E5', 16, 10, 'M'],
		['C#4', 'Db4', 0, 2, 'd'],
		['Db4', 'C#4', 0, 2, 'd'],
		['C4', 'B#4', 12, 7, 'A']
	])('%s–%s', (a, b, semitones, number, quality) => {
		expect(intervalBetween(a, b)).toEqual({ semitones, number, quality });
	});

	it('agrees with every name it can be given, up and down', () => {
		for (const tonic of ['C4', 'F#4', 'Bb3'])
			for (const direction of ['up', 'down'] as const)
				for (const respelled of [false, true])
					for (let semitones = 0; semitones <= 24; semitones++) {
						const name = intervalName(semitones, respelled);
						const info = intervalBetween(tonic, noteAway(tonic, name, direction));
						expect(`${info.number}${info.quality}`).toBe(name);
						expect(info.semitones).toBe(semitones);
					}
	});
});

describe('intervalShapes', () => {
	const shape = (pc: number, semitones: number, string: number) => {
		const found = intervalShapes(pc, semitones, STANDARD, 24).find((s) => s.from.string === string);
		return found && [found.from.fret, found.to.string, found.to.fret];
	};

	it('finds the power chord shape and its shift over the G and B strings', () => {
		expect(shape(7, 7, 0)).toEqual([3, 1, 5]);
		// D on the G string: the fifth is one fret further on the B string.
		expect(shape(2, 7, 3)).toEqual([7, 4, 10]);
	});

	it('always sounds the distance it was asked for', () => {
		for (let pc = 0; pc < 12; pc++)
			for (let semitones = -24; semitones <= 24; semitones++) {
				const shapes = intervalShapes(pc, semitones, STANDARD, 24);
				expect(shapes.length).toBeGreaterThan(0);
				for (const s of shapes) expect(s.to.midi - s.from.midi).toBe(semitones);
			}
	});
});
