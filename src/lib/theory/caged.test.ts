import { describe, expect, it } from 'vitest';
import { cagedFits, cagedPositions, supportsCaged } from './caged';
import { pitchClass } from './notes';
import { scaleDegrees } from './scales';
import { STANDARD, TUNING_PRESETS, openMidi, type Tuning } from './tuning';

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
		expect(cagedPositions('G', 'major', STANDARD).map((p) => p.name)).toEqual(
			['C', 'A', 'G', 'E', 'D'].map((shape) => ({ kind: 'shape', shape }))
		);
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

	it('never cuts a shape off at the nut: A major A shape lives at 11–14, complete', () => {
		const a = shapes('A', 'major').A;
		expect([a?.minFret, a?.maxFret]).toEqual([11, 14]);
		const open = [40, 45, 50, 55, 59, 64];
		const pcs = new Set(a?.notes.map((n) => ((open[n.string] ?? 0) + n.fret) % 12));
		// A B C# D E F# G#: all seven, including the 3rd, 6th and 7th.
		expect(pcs).toEqual(new Set([9, 11, 1, 2, 4, 6, 8]));
	});

	it('keeps shapes that start right on the nut there (G major G shape, 0–3)', () => {
		const g = shapes('G', 'major').G;
		expect([g?.minFret, g?.maxFret]).toEqual([0, 3]);
	});

	it('puts every shape of every key on the board, whole', () => {
		for (const tonic of ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']) {
			for (const p of cagedPositions(tonic, 'major', STANDARD)) {
				expect(p.minFret).toBeGreaterThanOrEqual(0);
				expect(p.maxFret).toBeLessThanOrEqual(14);
				expect(new Set(p.notes.map((n) => n.string)).size).toBe(6);
			}
		}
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

describe('cagedPositions in other tunings', () => {
	const preset = (name: string): Tuning => {
		const t = TUNING_PRESETS.find((p) => p.name === name);
		if (!t) throw new Error(name);
		return t;
	};
	const onString = (p: { notes: { string: number; fret: number }[] } | undefined, s: number) =>
		(p?.notes ?? []).filter((n) => n.string === s).map((n) => n.fret);

	it('fits standard, 7- and 8-string, drop and Eb/D standard tunings, not open ones', () => {
		for (const name of [
			'standard',
			'eb-standard',
			'd-standard',
			'drop-d',
			'drop-c',
			'seven-standard',
			'seven-drop-a',
			'eight-standard',
			'eight-drop-e'
		]) {
			expect(cagedFits(preset(name)), name).toBe(true);
		}
		for (const name of ['dadgad', 'open-g', 'open-d'])
			expect(cagedFits(preset(name)), name).toBe(false);
	});

	it('7-string: the six upper strings keep the standard shapes, the low B mirrors the B string', () => {
		const six = cagedPositions('G', 'major', STANDARD);
		const seven = cagedPositions('G', 'major', preset('seven-standard'));
		seven.forEach((p, i) => {
			for (let s = 0; s < 6; s++) expect(onString(p, s + 1)).toEqual(onString(six[i], s));
			expect(onString(p, 0)).toEqual(onString(p, 5));
		});
	});

	it('drop D: the low D plays the low E pattern two frets higher, the rest is unchanged', () => {
		const std = cagedPositions('G', 'major', STANDARD);
		const drop = cagedPositions('G', 'major', preset('drop-d'));
		drop.forEach((p, i) => {
			expect(onString(p, 0)).toEqual(onString(std[i], 0).map((f) => f + 2));
			for (let s = 1; s < 6; s++) expect(onString(p, s)).toEqual(onString(std[i], s));
		});
		// G major E shape: F# G A on the low D at frets 4, 5, 7.
		expect(
			onString(
				drop.find((p) => p.id === 'E'),
				0
			)
		).toEqual([4, 5, 7]);
	});

	it('keeps every note in the scale and on the board, in every preset that fits', () => {
		for (const tuning of TUNING_PRESETS.filter(cagedFits)) {
			const open = openMidi(tuning);
			for (const tonic of ['C', 'E', 'F#', 'Ab', 'B']) {
				const pcs = new Set(scaleDegrees(tonic, 'major').map((d) => pitchClass(d.note)));
				for (const p of cagedPositions(tonic, 'major', tuning)) {
					expect(p.minFret).toBeGreaterThanOrEqual(0);
					expect(p.maxFret).toBeLessThanOrEqual(24);
					expect(new Set(p.notes.map((n) => n.string)).size).toBe(open.length);
					for (const n of p.notes)
						expect(pcs.has(((open[n.string] ?? 0) + n.fret) % 12)).toBe(true);
				}
			}
		}
	});

	it('refuses tunings without the A–D–G–B–E strings', () => {
		expect(() => cagedPositions('G', 'major', preset('dadgad'))).toThrow();
	});
});
