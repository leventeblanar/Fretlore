import { describe, expect, it } from 'vitest';
import { buildChord, chordOnBoard } from './chords';
import { STANDARD } from './tuning';

describe('buildChord', () => {
	it('spells and labels a C major triad', () => {
		const c = buildChord('C', 'maj');
		expect(c.symbol).toBe('C');
		expect(c.tones.map((t) => [t.name, t.label, t.role])).toEqual([
			['C', '1', 'root'],
			['E', '3', 'third'],
			['G', '5', 'fifth']
		]);
	});

	it('marks the root, third and seventh as required, a perfect fifth as optional', () => {
		const c = buildChord('C', 'maj7');
		expect(c.tones.map((t) => [t.label, t.required])).toEqual([
			['1', true],
			['3', true],
			['5', false],
			['7', true]
		]);
	});

	it('makes added notes required, and lets a 5-note chord drop its root', () => {
		const c = buildChord('C', 'maj7', ['9']);
		expect(c.symbol).toBe('Cmaj7(9)');
		expect(c.tones.find((t) => t.label === '9')?.required).toBe(true);
		expect(c.tones.find((t) => t.label === '1')?.required).toBe(false);
	});

	it('keeps altered fifths required and lets dense chords drop the root', () => {
		const c = buildChord('B', 'm7b5', ['11']);
		expect(c.tones.find((t) => t.label === 'b5')?.required).toBe(true);
		expect(c.tones.find((t) => t.role === 'root')?.required).toBe(false);
	});

	it('writes extensions with their own numbers and flats/sharps', () => {
		const c = buildChord('C', '7', ['b9', '#11', '13']);
		expect(c.tones.map((t) => t.label)).toEqual(['1', '3', '5', 'b7', 'b9', '#11', '13']);
		expect(c.tones.map((t) => t.name)).toEqual(['C', 'E', 'G', 'Bb', 'Db', 'F#', 'A']);
		expect(c.symbol).toBe('C7(b9,#11,13)');
	});

	it('spells the diatonic seventh chords of A harmonic minor (plan test)', () => {
		const chords = [
			['A', 'mMaj7'],
			['B', 'm7b5'],
			['D', 'm7'],
			['E', '7'],
			['F', 'maj7'],
			['G#', 'dim7']
		] as const;
		expect(
			chords.map(([r, q]) =>
				buildChord(r, q)
					.tones.map((t) => t.name)
					.join(' ')
			)
		).toEqual(['A C E G#', 'B D F A', 'D F A C', 'E G# B D', 'F A C E', 'G# B D F']);
	});

	it('rejects unknown qualities and added notes', () => {
		expect(() => buildChord('C', 'nope')).toThrow();
		expect(() => buildChord('C', 'maj', ['15'])).toThrow();
	});
});

describe('chordOnBoard', () => {
	it('marks every C major chord tone on the board with its interval', () => {
		const notes = chordOnBoard(buildChord('C', 'maj'), STANDARD, 12);
		expect(new Set(notes.map((n) => n.name))).toEqual(new Set(['C', 'E', 'G']));
		const lowE = notes.filter((n) => n.string === 0).map((n) => [n.fret, n.interval]);
		expect(lowE).toEqual([
			[0, '3'],
			[3, '5'],
			[8, '1'],
			[12, '3']
		]);
	});
});
