import { describe, expect, it } from 'vitest';
import { intervalLabel, scaleDegrees } from './scales';

describe('intervalLabel', () => {
	it('writes intervals the way guitarists read them', () => {
		expect(['1P', '2M', '3m', '3M', '4A', '5d', '6m', '7m', '7M', '7d'].map(intervalLabel)).toEqual(
			['1', '2', 'b3', '3', '#4', 'b5', 'b6', 'b7', '7', 'bb7']
		);
	});

	it('rejects nonsense', () => {
		expect(() => intervalLabel('x')).toThrow();
	});
});

describe('scaleDegrees', () => {
	it('spells A harmonic minor as A B C D E F G#', () => {
		expect(scaleDegrees('A', 'harmonic minor').map((d) => d.note)).toEqual([
			'A',
			'B',
			'C',
			'D',
			'E',
			'F',
			'G#'
		]);
	});

	it('gives A harmonic minor the formula 1 2 b3 4 5 b6 7', () => {
		expect(scaleDegrees('A', 'harmonic minor').map((d) => d.interval)).toEqual([
			'1',
			'2',
			'b3',
			'4',
			'5',
			'b6',
			'7'
		]);
	});

	it('numbers the degrees from 1', () => {
		expect(scaleDegrees('C', 'major').map((d) => d.degree)).toEqual([1, 2, 3, 4, 5, 6, 7]);
	});

	it('rejects unknown scales', () => {
		expect(() => scaleDegrees('A', 'no such scale')).toThrow();
	});
});
