import { describe, expect, it } from 'vitest';
import { scalePositions } from './positions';
import {
	STANDARD,
	TUNING_PRESETS,
	addLowString,
	formatTuning,
	isValidTuning,
	openMidi,
	parseTuning,
	removeLowString,
	retune,
	tuningOf
} from './tuning';

describe('tuning presets', () => {
	it('are all valid and distinct', () => {
		for (const p of TUNING_PRESETS) expect(isValidTuning(p.strings), p.name).toBe(true);
		const keys = TUNING_PRESETS.map((p) => openMidi(p).join(','));
		expect(new Set(keys).size).toBe(keys.length);
	});

	it('give 3-notes-per-string positions that stay on a 24-fret board', () => {
		for (const tuning of TUNING_PRESETS) {
			for (const p of scalePositions('F', 'major', tuning)) {
				expect(p.minFret, tuning.name).toBeGreaterThanOrEqual(0);
				expect(p.maxFret, tuning.name).toBeLessThanOrEqual(24);
			}
		}
	});
});

describe('formatTuning / parseTuning', () => {
	it('round-trips every preset', () => {
		for (const p of TUNING_PRESETS) expect(parseTuning(formatTuning(p))).toEqual(p);
	});

	it('writes sharps as s and reads them back', () => {
		expect(formatTuning(tuningOf(['D2', 'A2', 'D3', 'F#3', 'A3', 'D4']))).toBe(
			'D2-A2-D3-Fs3-A3-D4'
		);
	});

	it('recognises a preset by its pitches, whatever the spelling', () => {
		expect(parseTuning('Ds2-Gs2-Cs3-Fs3-As3-Ds4')?.name).toBe('eb-standard');
		expect(parseTuning('B1-E2-A2-D3-G3-B3-E4')?.name).toBe('seven-standard');
	});

	it('keeps anything else as a custom tuning', () => {
		expect(parseTuning('C2-G2-D3-G3-B3-E4')).toEqual({
			name: 'custom',
			strings: ['C2', 'G2', 'D3', 'G3', 'B3', 'E4']
		});
	});

	it('rejects junk, too few or too many strings, doubled strings and out-of-range notes', () => {
		for (const bad of [
			null,
			'',
			'x',
			'E2-A2-D3-G3-B3',
			'C1-F1-B1-E2-A2-D3-G3-B3-E4',
			'E2-E2-D3-G3-B3-E4',
			'D1-A2-D3-G3-B3-E4',
			'E2-A2-D3-G3-B3-E5'
		]) {
			expect(parseTuning(bad), String(bad)).toBeNull();
		}
	});
});

describe('editing a tuning', () => {
	it('retunes one string and names the result', () => {
		expect(retune(STANDARD, 0, -2)?.name).toBe('drop-d');
		expect(retune(STANDARD, 3, 1)).toEqual({
			name: 'custom',
			strings: ['E2', 'A2', 'D3', 'G#3', 'B3', 'E4']
		});
	});

	it('refuses to double a string or leave the range', () => {
		expect(retune(STANDARD, 0, 5)).toBeNull();
		expect(retune(tuningOf(['E1', 'B1', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4']), 0, -1)).toBeNull();
	});

	it('adds and removes low strings a fourth apart, within 6–8 strings', () => {
		const seven = addLowString(STANDARD);
		expect(seven?.name).toBe('seven-standard');
		const eight = seven && addLowString(seven);
		expect(eight?.name).toBe('eight-standard');
		expect(eight && addLowString(eight)).toBeNull();
		expect(eight && removeLowString(eight)).toEqual(seven);
		expect(removeLowString(STANDARD)).toBeNull();
	});
});
