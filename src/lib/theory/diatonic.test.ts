import { describe, expect, it } from 'vitest';
import { diatonicChords, hasSevenNotes } from './diatonic';

const symbols = (tonic: string, scale: string, sevenths: boolean) =>
	diatonicChords(tonic, scale, sevenths).map((d) => d.chord.symbol);
const numerals = (tonic: string, scale: string, sevenths: boolean) =>
	diatonicChords(tonic, scale, sevenths).map((d) => d.numeral);

describe('diatonicChords', () => {
	it('builds the A harmonic minor triads: i ii° III+ iv V VI vii°', () => {
		expect(numerals('A', 'harmonic minor', false)).toEqual([
			'i',
			'ii°',
			'III+',
			'iv',
			'V',
			'VI',
			'vii°'
		]);
		expect(symbols('A', 'harmonic minor', false)).toEqual([
			'Am',
			'Bdim',
			'Caug',
			'Dm',
			'E',
			'F',
			'G#dim'
		]);
	});

	it('builds the A harmonic minor seventh chords', () => {
		expect(symbols('A', 'harmonic minor', true)).toEqual([
			'Am(maj7)',
			'Bm7b5',
			'Cmaj7#5',
			'Dm7',
			'E7',
			'Fmaj7',
			'G#dim7'
		]);
		expect(numerals('A', 'harmonic minor', true)).toEqual([
			'i(maj7)',
			'iiø7',
			'III+maj7',
			'iv7',
			'V7',
			'VImaj7',
			'vii°7'
		]);
	});

	it('builds the major scale seventh chords', () => {
		expect(symbols('C', 'major', true)).toEqual([
			'Cmaj7',
			'Dm7',
			'Em7',
			'Fmaj7',
			'G7',
			'Am7',
			'Bm7b5'
		]);
		expect(numerals('C', 'major', true)).toEqual([
			'Imaj7',
			'ii7',
			'iii7',
			'IVmaj7',
			'V7',
			'vi7',
			'viiø7'
		]);
	});

	it('spells by the scale: E♭ major has A♭, not G#', () => {
		expect(symbols('Eb', 'major', false)).toEqual(['Eb', 'Fm', 'Gm', 'Ab', 'Bb', 'Cm', 'Ddim']);
	});

	it('works on every seven-note scale of the catalog, in triads and sevenths', () => {
		const scales = ['major', 'aeolian', 'harmonic minor', 'melodic minor', 'dorian', 'phrygian'];
		for (const scale of [...scales, 'lydian', 'mixolydian', 'locrian']) {
			for (const sevenths of [false, true]) {
				expect(diatonicChords('F#', scale, sevenths)).toHaveLength(7);
			}
		}
	});

	it('knows which scales have seven notes', () => {
		expect(hasSevenNotes('A', 'harmonic minor')).toBe(true);
		expect(hasSevenNotes('A', 'minor pentatonic')).toBe(false);
		expect(() => diatonicChords('A', 'minor pentatonic', false)).toThrow();
	});
});
