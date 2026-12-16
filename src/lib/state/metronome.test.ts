import { describe, expect, it } from 'vitest';
import {
	DEFAULT_SETTINGS,
	clampBpm,
	isAccent,
	parseSettings,
	serializeSettings
} from './metronome.ts';

describe('isAccent', () => {
	it('accents the first beat of the bar', () => {
		expect([0, 1, 2, 3].map((b) => isAccent(b, 4))).toEqual([true, false, false, false]);
		expect([0, 1, 2].map((b) => isAccent(b, 3))).toEqual([true, false, false]);
		expect([0, 1].map((b) => isAccent(b, 2))).toEqual([true, false]);
	});

	it('gives every click the same sound in 1/4', () => {
		expect(isAccent(0, 1)).toBe(false);
	});
});

describe('clampBpm', () => {
	it('rounds and keeps the tempo in range', () => {
		expect(clampBpm('96.6')).toBe(97);
		expect(clampBpm(5)).toBe(30);
		expect(clampBpm('999')).toBe(300);
	});

	it('falls back when the value is not a number', () => {
		expect(clampBpm('')).toBe(120);
		expect(clampBpm('abc', 88)).toBe(88);
		expect(clampBpm(undefined)).toBe(120);
	});
});

describe('settings storage', () => {
	it('round-trips', () => {
		const s = { bpm: 72, beats: 3, volume: 40 } as const;
		expect(parseSettings(serializeSettings(s))).toEqual(s);
	});

	it('uses the defaults for missing or broken data', () => {
		expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
		expect(parseSettings('not json')).toEqual(DEFAULT_SETTINGS);
		expect(parseSettings('{"bpm":"x","beats":5,"volume":"loud"}')).toEqual(DEFAULT_SETTINGS);
		expect(parseSettings('{"bpm":1000,"volume":150}')).toEqual({
			bpm: 300,
			beats: 4,
			volume: 100
		});
	});
});
