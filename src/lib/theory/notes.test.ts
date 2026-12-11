import { describe, expect, it } from 'vitest';
import { boardPositions, midiAt, pitchClass } from './notes';
import { STANDARD } from './tuning';

describe('pitchClass', () => {
	it('treats enharmonic spellings as the same pitch class', () => {
		expect(pitchClass('C')).toBe(0);
		expect(pitchClass('G#')).toBe(8);
		expect(pitchClass('Ab3')).toBe(8);
		expect(pitchClass('B#')).toBe(0);
	});

	it('rejects nonsense', () => {
		expect(() => pitchClass('H')).toThrow();
	});
});

describe('boardPositions', () => {
	const board = boardPositions(STANDARD, 24);
	const at = (string: number, fret: number) =>
		board.find((p) => p.string === string && p.fret === fret);

	it('has every string from fret 0 to the last fret', () => {
		expect(board).toHaveLength(6 * 25);
	});

	it('knows the open strings E A D G B E', () => {
		expect([0, 1, 2, 3, 4, 5].map((s) => at(s, 0)?.pc)).toEqual([4, 9, 2, 7, 11, 4]);
		expect(at(0, 0)?.midi).toBe(40);
	});

	it('reaches the same note at the 5th fret as the next open string (except G→B)', () => {
		expect(at(0, 5)?.midi).toBe(at(1, 0)?.midi);
		expect(at(3, 4)?.midi).toBe(at(4, 0)?.midi);
	});

	it('is an octave higher at the 12th and two at the 24th fret', () => {
		expect((at(5, 12)?.midi ?? 0) - (at(5, 0)?.midi ?? 0)).toBe(12);
		expect(at(5, 24)?.pc).toBe(4);
	});
});

describe('midiAt', () => {
	it('gives the MIDI number of a fretted note', () => {
		expect(midiAt(STANDARD, { string: 0, fret: 0 })).toBe(40);
		expect(midiAt(STANDARD, { string: 0, fret: 3 })).toBe(43);
		expect(midiAt(STANDARD, { string: 5, fret: 24 })).toBe(88);
	});
});
