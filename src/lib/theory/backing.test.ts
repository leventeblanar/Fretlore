import { describe, expect, it } from 'vitest';
import { SCALES, ARPEGGIO_QUALITIES } from '../catalog.ts';
import { backingPlans, planChords, tonicChord, type BackingSource } from './backing.ts';
import { BASS_HIGH, BASS_LOW, STYLES, planNotes } from './grooves.ts';
import { pitchClass } from './notes.ts';
import { scaleDegrees } from './scales.ts';

const scale = (tonic: string, name: string): BackingSource => ({
	kind: 'scale',
	tonic,
	scale: name
});
const chord = (root: string, quality: string): BackingSource => ({
	kind: 'chord',
	root,
	quality,
	added: []
});
const symbols = (source: BackingSource, id?: string) => {
	const plans = backingPlans(source);
	const plan = id ? plans.find((p) => p.id === id) : plans[0];
	return plan && planChords(plan).map((c) => c.symbol);
};

describe('backingPlans', () => {
	it('starts with the vamp that shows the scale', () => {
		expect(symbols(scale('A', 'dorian'))).toEqual(['Am7', 'D7']);
		expect(symbols(scale('G', 'mixolydian'))).toEqual(['G', 'F']);
		expect(symbols(scale('F', 'lydian'))).toEqual(['F', 'G']);
		expect(symbols(scale('E', 'phrygian'))).toEqual(['Em', 'F']);
		expect(symbols(scale('A', 'harmonic minor'))).toEqual(['Am', 'E7']);
	});

	it('offers common progressions, without diminished chords to rest on', () => {
		expect(symbols(scale('C', 'major'), 'pop')).toEqual(['C', 'G', 'Am', 'F']);
		expect(symbols(scale('C', 'major'), 'twoFiveOne')).toEqual(['Dm7', 'G7', 'Cmaj7']);
		expect(symbols(scale('E', 'phrygian'), 'pop')).toBeUndefined();
		expect(backingPlans(scale('B', 'locrian')).map((p) => p.id)).toEqual(['static']);
	});

	it('plays one chord under other scales, and a 12-bar blues under the blues scale', () => {
		expect(symbols(scale('A', 'minor blues'))).toEqual(['Am7']);
		const blues = backingPlans(scale('A', 'minor blues')).find((p) => p.id === 'blues')!;
		expect(blues.bars.map((c) => c.symbol).join(' ')).toBe('A7 A7 A7 A7 D7 D7 A7 A7 E7 D7 A7 E7');
	});

	it('puts a chord into the ii–V–I it belongs to', () => {
		expect(symbols(chord('D', 'm7'))).toEqual(['Dm7']);
		expect(symbols(chord('D', 'm7'), 'twoFiveOne')).toEqual(['Dm7', 'G7', 'Cmaj7']);
		expect(symbols(chord('G', '7'), 'twoFiveOne')).toEqual(['Dm7', 'G7', 'Cmaj7']);
		expect(symbols(chord('B', 'm7b5'), 'twoFiveOne')).toEqual(['Bm7b5', 'E7', 'Am']);
		expect(symbols(chord('C', 'aug'), 'twoFiveOne')).toBeUndefined();
	});

	it('works for every scale and chord the app offers, on sampled notes', () => {
		const sources = [
			...SCALES.flatMap((s) => ['C', 'F#', 'E'].map((t) => scale(t, s))),
			...ARPEGGIO_QUALITIES.map((q) => chord('Bb', q))
		];
		for (const source of sources) {
			const plans = backingPlans(source);
			expect(plans.length).toBeGreaterThan(0);
			for (const plan of plans) {
				const all = STYLES.map((style) => planNotes(plan, style));
				const guitar = all.flatMap((n) => n.guitar);
				const bass = all.flatMap((n) => n.bass);
				expect(Math.min(...bass)).toBeGreaterThanOrEqual(BASS_LOW);
				expect(Math.max(...bass)).toBeLessThanOrEqual(BASS_HIGH);
				expect(Math.min(...guitar)).toBeGreaterThanOrEqual(52);
				expect(Math.max(...guitar)).toBeLessThanOrEqual(76);
			}
		}
	});

	it('keeps the single chord inside the scale', () => {
		for (const s of SCALES) {
			const pcs = scaleDegrees('C', s).map((d) => pitchClass(d.note));
			for (const pc of tonicChord('C', s).pcs) expect(pcs).toContain(pc);
		}
	});
});
