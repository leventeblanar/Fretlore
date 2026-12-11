import { describe, expect, it } from 'vitest';
import {
	DEFAULT_PROGRESSION_SELECTION,
	PROGRESSION_SCALES,
	parseProgressionSelection,
	serializeProgressionSelection
} from './progression-selection';

const parse = (q: string) => parseProgressionSelection(new URLSearchParams(q));

describe('progression selection in the URL', () => {
	it('starts from A harmonic minor with an empty URL', () => {
		expect(parse('')).toEqual(DEFAULT_PROGRESSION_SELECTION);
		expect(serializeProgressionSelection(DEFAULT_PROGRESSION_SELECTION).toString()).toBe('');
	});

	it('reads and writes every field', () => {
		const query = 'key=Fs&scale=melodic-minor&chords=7&prog=2-5-1&step=3&region=9&label=name';
		const sel = parse(query);
		expect(sel).toMatchObject({
			tonicPc: 6,
			scale: 'melodic minor',
			sevenths: true,
			progression: '2-5-1',
			step: 2,
			label: 'name'
		});
		expect(serializeProgressionSelection(sel).toString()).toBe(query);
	});

	it('falls back to the defaults on nonsense, and offers no pentatonics', () => {
		expect(
			parse('key=H&scale=minor-pentatonic&chords=3&prog=9-9&step=12&region=2&label=degree')
		).toEqual(DEFAULT_PROGRESSION_SELECTION);
		expect(parse('prog=2-5-1&step=4').step).toBe(0);
		expect(PROGRESSION_SCALES.map((s) => s.id)).not.toContain('major pentatonic');
	});
});
