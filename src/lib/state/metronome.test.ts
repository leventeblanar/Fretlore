import { describe, expect, it } from 'vitest';
import {
	DEFAULT_SETTINGS,
	clampBpm,
	isAccent,
	stepBpm,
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

describe('stepBpm', () => {
	it('steps by one', () => {
		expect(stepBpm(120, 1)).toBe(121);
		expect(stepBpm(120, -1)).toBe(119);
	});

	it('jumps to the next multiple of ten when coarse', () => {
		expect(stepBpm(123, 1, true)).toBe(130);
		expect(stepBpm(123, -1, true)).toBe(120);
		expect(stepBpm(120, 1, true)).toBe(130);
		expect(stepBpm(120, -1, true)).toBe(110);
	});

	it('stays within the limits', () => {
		expect(stepBpm(300, 1)).toBe(300);
		expect(stepBpm(295, 1, true)).toBe(300);
		expect(stepBpm(34, -1, true)).toBe(30);
		expect(stepBpm(30, -1)).toBe(30);
	});
});
