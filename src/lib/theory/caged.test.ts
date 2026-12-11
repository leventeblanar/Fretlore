import { describe, expect, it } from 'vitest';
import { cagedPositions, supportsCaged } from './caged';
import { pitchClass } from './notes';
import { scaleDegrees } from './scales';
import { STANDARD } from './tuning';

const byString = (notes: { string: number; fret: number }[]) =>
	[0, 1, 2, 3, 4, 5].map((s) => notes.filter((n) => n.string === s).map((n) => n.fret));

describe('supportsCaged', () => {
	it('is true for the seven modes only', () => {
		for (const s of ['major', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian', 'locrian']) {
			expect(supportsCaged(s)).toBe(true);
		}
		for (const s of ['harmonic minor', 'melodic minor', 'minor pentatonic']) {
			expect(supportsCaged(s)).toBe(false);
		}
	});
});

describe('cagedPositions', () => {
	const shapes = (tonic: string, scale: string) =>
		Object.fromEntries(cagedPositions(tonic, scale, STANDARD).map((p) => [p.id, p]));

	it('returns the shapes in C A G E D order', () => {
		expect(cagedPositions('G', 'major', STANDARD).map((p) => p.label)).toEqual([
			'C forma',
			'A forma',
			'G forma',
			'E forma',
			'D forma'
		]);
	});

	it('places G major E shape at frets 2–5 with the textbook fingering', () => {
		const e = shapes('G', 'major').E;
		expect([e?.minFret, e?.maxFret]).toEqual([2, 5]);
		expect(byString(e?.notes ?? [])).toEqual([
			[2, 3, 5],
			[2, 3, 5],
			[2, 4, 5],
			[2, 4, 5],
			[3, 5],
			[2, 3, 5]
		]);
	});

	it('spreads the G major shapes along the neck: E 2–5, D 4–7, C 7–10, A 9–12, G 0–3', () => {
		const s = shapes('G', 'major');
		expect(['E', 'D', 'C', 'A', 'G'].map((id) => [s[id]?.minFret, s[id]?.maxFret])).toEqual([
			[2, 5],
			[4, 7],
			[7, 10],
			[9, 12],
			[0, 3]
		]);
	});

	it('uses the open position (with open strings) when a window starts below the nut', () => {
		// E major: the E shape is the open position.
		const e = shapes('E', 'major').E;
		expect(e?.minFret).toBe(0);
		expect(e?.maxFret).toBe(2);
	});

	it('gives the modes the shapes of their parent major scale', () => {
		// A aeolian and E phrygian share C major's notes, so the same shapes.
		const c = cagedPositions('C', 'major', STANDARD);
		expect(cagedPositions('A', 'aeolian', STANDARD)).toEqual(c);
		expect(cagedPositions('E', 'phrygian', STANDARD)).toEqual(c);
	});

	it('contains every note of the scale in every shape, all of them in the scale', () => {
		for (const [tonic, scale] of [
			['G', 'major'],
			['D', 'dorian'],
			['F#', 'mixolydian'],
			['Bb', 'lydian'],
			['C#', 'locrian']
		] as const) {
			const pcs = new Set(scaleDegrees(tonic, scale).map((d) => pitchClass(d.note)));
			for (const p of cagedPositions(tonic, scale, STANDARD)) {
				const open = [40, 45, 50, 55, 59, 64];
				const found = new Set(p.notes.map((n) => ((open[n.string] ?? 0) + n.fret) % 12));
				expect(found).toEqual(pcs);
				expect(p.maxFret - p.minFret).toBeLessThanOrEqual(3);
			}
		}
	});

	it('refuses scales that are not modes', () => {
		expect(() => cagedPositions('A', 'harmonic minor', STANDARD)).toThrow();
	});
});
