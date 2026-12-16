import { describe, expect, it } from 'vitest';
import { layoutWord, wordWidth, writeWords } from './letters';

describe('intro lettering', () => {
	it('measures words with one empty column between letters', () => {
		expect(wordWidth('FRET')).toBe(15);
		expect(wordWidth('NOESIS')).toBe(22);
	});

	it('fits both halves of the name on a 22 and a 24 fret board', () => {
		for (const frets of [22, 24]) {
			for (const dot of writeWords(['Fret', 'Noesis'], frets, 4).dots) {
				expect(dot.fret).toBeGreaterThanOrEqual(1);
				expect(dot.fret).toBeLessThanOrEqual(frets);
				expect(dot.string).toBeGreaterThanOrEqual(0);
				expect(dot.string).toBeLessThanOrEqual(5);
			}
		}
	});

	it('centers a word and puts the top row on the high E string', () => {
		const dots = layoutWord('I', 24);
		expect(new Set(dots.map((d) => d.fret))).toEqual(new Set([12]));
		expect(dots.find((d) => d.row === 0)?.string).toBe(5);
	});

	it('lights the columns in order and waits between words', () => {
		const { dots, steps } = writeWords(['Fret', 'Noesis'], 24, 4);
		const firstN = Math.min(...dots.filter((d) => d.fret === 2).map((d) => d.step));
		expect(firstN).toBe(15 + 4);
		expect(steps).toBe(15 + 4 + 22);
	});

	it('refuses a word that does not fit', () => {
		expect(() => layoutWord('FretNoesis', 24)).toThrow(RangeError);
	});
});
