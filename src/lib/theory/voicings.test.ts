import { describe, expect, it } from 'vitest';
import { buildChord } from './chords';
import { STANDARD } from './tuning';
import {
	closeVoicings,
	nearestRegion,
	shiftVoicing,
	voicingRange,
	voicings,
	voicingsOnString,
	voicingTones
} from './voicings';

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

describe('voicingsOnString', () => {
	const onA = voicingsOnString(buildChord('C', 'maj'), { tuning: STANDARD, string: 1 });

	it('puts the bass on the chosen string for every voicing', () => {
		expect(onA.length).toBeGreaterThan(0);
		for (const v of onA) {
			expect(v.frets[0]).toBeNull();
			expect(v.frets[1]).not.toBeNull();
		}
	});

	it('gives C on the A string at fret 3, E at fret 7 and G at fret 10', () => {
		const bassFret = (inv: number) => onA.find((v) => v.inversion === inv)?.frets[1];
		expect([bassFret(0), bassFret(1), bassFret(2)]).toEqual([3, 7, 10]);
		expect(onA.find((v) => v.inversion === 0)?.id).toBe('x-3-2-0-1-0');
	});

	it('orders by inversion and keeps at most 3 of each', () => {
		const invs = onA.map((v) => v.inversion ?? 4);
		expect(invs).toEqual([...invs].sort((a, b) => a - b));
		for (const i of [0, 1, 2]) expect(invs.filter((x) => x === i).length).toBeLessThanOrEqual(3);
	});

	it('also works for seventh chords on the D string, with all four inversions', () => {
		const list = voicingsOnString(buildChord('G', '7'), { tuning: STANDARD, string: 2 });
		expect(new Set(list.map((v) => v.inversion))).toEqual(new Set([0, 1, 2, 3]));
		for (const v of list) expect(v.frets.slice(0, 2)).toEqual([null, null]);
	});

	it('reports the fret range of a voicing', () => {
		const v = onA.find((x) => x.inversion === 0);
		expect(v && voicingRange(v)).toEqual({ minFret: 0, maxFret: 3 });
	});
});

describe('voicingsOnString octave copies', () => {
	it('keeps only the lower of two identical shapes an octave apart', () => {
		const list = voicingsOnString(buildChord('C', 'maj'), {
			tuning: STANDARD,
			string: 1,
			perInversion: 10
		});
		const keys = list.map((v) => {
			const fretted = v.frets.filter((f): f is number => f !== null);
			const shift = Math.min(...fretted) >= 12 ? 12 : 0;
			return v.frets.map((f) => (f === null ? 'x' : f - shift)).join('-');
		});
		expect(new Set(keys).size).toBe(keys.length);
	});
});

describe('closeVoicings', () => {
	const c = buildChord('C', 'maj');

	it('stacks C major on the A string: 1-3-5, 3-5-1, 5-1-3', () => {
		const list = closeVoicings(c, { tuning: STANDARD, string: 1 });
		expect(list.map((v) => [v.id, v.bass, v.inversion])).toEqual([
			['x-3-2-0-x-x', '1', 0],
			['x-7-5-5-x-x', '3', 1],
			['x-10-10-9-x-x', '5', 2]
		]);
		for (const v of list) {
			expect(voicingTones(c, v, STANDARD).flatMap((t) => (t ? [t.label] : []))).toHaveLength(3);
		}
	});

	it('plays the notes in inversion order from the bass up', () => {
		const list = closeVoicings(c, { tuning: STANDARD, string: 1 });
		const labels = list.map((v) =>
			voicingTones(c, v, STANDARD)
				.flatMap((t) => (t ? [t.label] : []))
				.join('-')
		);
		expect(labels).toEqual(['1-3-5', '3-5-1', '5-1-3']);
	});

	it('moves a shape that would go below the nut up an octave, whole', () => {
		// E major from the open low E would need fret -1 for G# on the A string.
		const e = closeVoicings(buildChord('E', 'maj'), { tuning: STANDARD, string: 0 })[0];
		expect(e?.id).toBe('12-11-9-x-x-x');
	});

	it('gives seventh chords four notes on four strings, with all four inversions', () => {
		const list = closeVoicings(buildChord('G', '7'), { tuning: STANDARD, string: 0 });
		expect(list.map((v) => v.inversion)).toEqual([0, 1, 2, 3]);
		for (const v of list) expect(v.frets.filter((f) => f !== null)).toHaveLength(4);
	});

	it('handles the G–B string step: A minor on the G string is x-x-x-2-1-0', () => {
		expect(closeVoicings(buildChord('A', 'm'), { tuning: STANDARD, string: 3 })[0]?.id).toBe(
			'x-x-x-2-1-0'
		);
	});

	it('needs enough strings above the bass', () => {
		expect(closeVoicings(buildChord('G', '7'), { tuning: STANDARD, string: 3 })).toEqual([]);
	});

	it('leaves added tones out', () => {
		const list = closeVoicings(buildChord('C', 'maj', ['9']), { tuning: STANDARD, string: 1 });
		expect(list).toHaveLength(3);
	});
});

describe('shiftVoicing', () => {
	it('moves every played string, open ones too', () => {
		const v = closeVoicings(buildChord('C', 'maj'), { tuning: STANDARD, string: 1 })[0];
		expect(v && shiftVoicing(v, 12).id).toBe('x-15-14-12-x-x');
	});
});
