import { describe, expect, it } from 'vitest';
import { buildChord } from './chords';
import { STANDARD } from './tuning';
import { nearestRegion, voicings, voicingTones } from './voicings';

const OPEN = { tuning: STANDARD, minFret: 0, maxFret: 4, limit: 200 };
const ids = (chord: ReturnType<typeof buildChord>, opts = OPEN) =>
	voicings(chord, opts).map((v) => v.id);

describe('voicings', () => {
	it('finds the open C major chord x-3-2-0-1-0, and ranks it first (plan test)', () => {
		const list = voicings(buildChord('C', 'maj'), OPEN);
		expect(list.map((v) => v.id)).toContain('x-3-2-0-1-0');
		expect(list[0]?.id).toBe('x-3-2-0-1-0');
		expect(list[0]).toMatchObject({ bass: '1', inversion: 0, fingers: 3, span: 3 });
	});

	it('finds the other open chords: G, Am, D, E7', () => {
		expect(ids(buildChord('G', 'maj'))).toContain('3-2-0-0-0-3');
		expect(ids(buildChord('A', 'm'))).toContain('x-0-2-2-1-0');
		expect(ids(buildChord('D', 'maj'))).toContain('x-x-0-2-3-2');
		expect(ids(buildChord('E', '7'))).toContain('0-2-0-1-0-0');
	});

	it('finds the F barre chord with a full barre on the 1st fret', () => {
		const f = voicings(buildChord('F', 'maj'), {
			tuning: STANDARD,
			minFret: 1,
			maxFret: 5,
			limit: 200
		}).find((v) => v.id === '1-3-3-2-1-1');
		expect(f).toMatchObject({ barre: { fret: 1, from: 0, to: 5 }, fingers: 4 });
	});

	it('never exceeds the span limit (plan test)', () => {
		for (const [root, q] of [
			['C', 'maj7'],
			['E', '7'],
			['Bb', 'm7b5'],
			['F#', 'dim7']
		] as const) {
			for (const region of [0, 3, 5, 7, 9, 12]) {
				for (const maxSpan of [3, 4]) {
					const list = voicings(buildChord(root, q), {
						tuning: STANDARD,
						minFret: region,
						maxFret: region + 4,
						maxSpan,
						limit: 500
					});
					for (const v of list) expect(v.span).toBeLessThanOrEqual(maxSpan);
				}
			}
		}
	});

	it('only returns playable voicings with every required tone', () => {
		const chord = buildChord('C', 'maj7', ['9']);
		const required = chord.tones.filter((t) => t.required).map((t) => t.label);
		const list = voicings(chord, { tuning: STANDARD, minFret: 5, maxFret: 9, limit: 500 });
		expect(list.length).toBeGreaterThan(0);
		for (const v of list) {
			const labels = voicingTones(chord, v, STANDARD).flatMap((t) => (t ? [t.label] : []));
			for (const r of required) expect(labels).toContain(r);
			expect(labels.length).toBeGreaterThanOrEqual(3);
			expect(v.fingers).toBeLessThanOrEqual(4);
		}
	});

	it('labels inversions by the bass note', () => {
		const list = voicings(buildChord('C', 'maj'), OPEN);
		expect(list.find((v) => v.id === '0-3-2-0-1-0')).toMatchObject({ bass: '3', inversion: 1 });
		expect(list.find((v) => v.id === '3-3-2-0-1-0')).toMatchObject({ bass: '5', inversion: 2 });
	});

	it('drops a voicing when a better one contains it from the same bass string', () => {
		expect(ids(buildChord('C', 'maj'))).not.toContain('x-3-2-0-1-x');
	});

	it('keeps upper-string shapes next to the full barre chord', () => {
		const region = { tuning: STANDARD, minFret: 3, maxFret: 7, limit: 200 };
		expect(ids(buildChord('C', 'maj'), region)).toEqual(
			expect.arrayContaining(['x-3-5-5-5-3', 'x-x-x-5-5-3'])
		);
	});

	it('finds dense voicings when they exist: C7(b9,#11,13) in the open region', () => {
		expect(ids(buildChord('C', '7', ['b9', '#11', '13']))).toContain('0-0-4-3-2-0');
	});

	it('returns nothing when a region cannot hold the chord', () => {
		// A single fret, no open strings: four different notes cannot fit.
		expect(voicings(buildChord('C', 'maj7'), { tuning: STANDARD, minFret: 1, maxFret: 1 })).toEqual(
			[]
		);
	});
});

describe('nearestRegion', () => {
	it('stays put when the current region works', () => {
		expect(nearestRegion(buildChord('C', 'maj'), 2, STANDARD)).toBe(2);
	});

	it('finds the closest region that has a voicing', () => {
		const regions = [
			{ minFret: 1, maxFret: 1 },
			{ minFret: 2, maxFret: 2 },
			{ minFret: 3, maxFret: 7 }
		];
		expect(nearestRegion(buildChord('C', 'maj7'), 0, STANDARD, regions)).toBe(2);
	});
});
