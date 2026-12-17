import { describe, expect, it } from 'vitest';
import { SCALES, QUALITY_GROUPS } from '../catalog.ts';
import { STANDARD, TUNING_PRESETS } from '../theory/tuning.ts';
import { DEFAULT_LOCALE, LOCALES, MESSAGES, isLocale } from './messages.ts';
import { stringNames } from './strings.ts';

describe('messages', () => {
	it('defaults to English', () => {
		expect(DEFAULT_LOCALE).toBe('en');
		expect(isLocale('hu')).toBe(true);
		expect(isLocale('de')).toBe(false);
	});

	it('names every scale and chord quality in every language', () => {
		for (const locale of LOCALES) {
			const m = MESSAGES[locale];
			for (const scale of SCALES) expect(m.scales.names[scale]?.label).toBeTruthy();
			for (const g of QUALITY_GROUPS)
				for (const q of g.qualities) expect(m.qualities.names[q]).toBeTruthy();
		}
	});

	it('words position names per language', () => {
		const { en, hu } = MESSAGES;
		expect(en.positions.name({ kind: 'pattern', n: 1 })).toBe('Position 1');
		expect(hu.positions.name({ kind: 'pattern', n: 1 })).toBe('1. fekvés');
		expect(en.positions.name({ kind: 'shape', shape: 'E' })).toBe('E shape');
		expect(hu.positions.name({ kind: 'shape', shape: 'E' })).toBe('E forma');
		expect(en.positions.name({ kind: 'from', interval: 1 })).toBe('From the root');
		expect(en.positions.name({ kind: 'from', interval: 3 })).toBe('From the 3rd');
		expect(hu.positions.name({ kind: 'from', interval: 3 })).toBe('Tercről');
	});

	it('puts the Hungarian article and suffix on string names', () => {
		const std = stringNames(STANDARD);
		expect(MESSAGES.hu.chords.voicingsOnString(std[1]!)).toBe('Fogások · basszus az A (5.) húron');
		expect(MESSAGES.hu.chords.noneFromString(std[0]!, 'C')).toBe(
			'A mély E (6.) húrról nincs lefogható C.'
		);
		expect(MESSAGES.hu.arpeggios.onString(std[5]!)).toBe('Az e (1.) húron');
		expect(MESSAGES.hu.arpeggios.onString(std[4]!)).toBe('A H (2.) húron');
		expect(MESSAGES.en.chords.voicingsOnString(std[1]!)).toBe(
			'Voicings · bass on the A (5th) string'
		);
	});

	it('names the strings of other tunings from their open notes', () => {
		const seven = stringNames(TUNING_PRESETS.find((p) => p.name === 'seven-standard')!);
		expect(seven.map(MESSAGES.en.board.stringShort)).toEqual([
			'B (7th)',
			'E (6th)',
			'A (5th)',
			'D (4th)',
			'G (3rd)',
			'B (2nd)',
			'e (1st)'
		]);
		expect(MESSAGES.hu.board.stringShort(seven[0]!)).toBe('H (7.)');
		expect(MESSAGES.en.chords.bassOn(seven[0]!)).toBe('Bass on the low B (7th) string');
	});

	it('names every tuning preset in every language', () => {
		for (const locale of LOCALES) {
			for (const p of TUNING_PRESETS) expect(MESSAGES[locale].tuning.names[p.name]).toBeTruthy();
		}
	});

	it('writes English ordinals', () => {
		expect([1, 2, 3, 4, 11].map(MESSAGES.en.voicings.inversion)).toEqual([
			'1st inversion',
			'2nd inversion',
			'3rd inversion',
			'4th inversion',
			'11th inversion'
		]);
	});
});
