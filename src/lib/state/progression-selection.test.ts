import { describe, expect, it } from 'vitest';
import {
	DEFAULT_PROGRESSION_SELECTION,
	PROGRESSION_SCALES,
	decodeItems,
	encodeItems,
	insertItem,
	moveItem,
	newItem,
	parseProgressionSelection,
	serializeProgressionSelection
} from './progression-selection';

const parse = (q: string) => parseProgressionSelection(new URLSearchParams(q));

describe('progression selection in the URL', () => {
	it('starts from C major with an empty progression and an empty URL', () => {
		expect(parse('')).toEqual(DEFAULT_PROGRESSION_SELECTION);
		expect(serializeProgressionSelection(DEFAULT_PROGRESSION_SELECTION).toString()).toBe('');
	});

	it('reads and writes every field', () => {
		const query = 'key=Fs&scale=melodic-minor&prog=2.7-5.7n4qs13p7du-1p12&step=3&label=name';
		const sel = parse(query);
		expect(sel).toMatchObject({
			tonicPc: 6,
			scale: 'melodic minor',
			items: [
				newItem(2, true),
				{
					degree: 5,
					seventh: true,
					count: 4,
					value: 'quarter',
					strings: { high: 1, low: 3 },
					fret: 7,
					direction: 'up'
				},
				{ ...newItem(1, false), fret: 12 }
			],
			step: 2,
			label: 'name'
		});
		expect(serializeProgressionSelection(sel).toString()).toBe(query);
	});

	it('keeps the round and the strings of the chords mode', () => {
		const query = 'prog=2.7-5.7-1.7&mode=chords&round=3&strings=14';
		const sel = parse(query);
		expect(sel).toMatchObject({ mode: 'chords', round: 2, chordStrings: { high: 1, low: 4 } });
		expect(serializeProgressionSelection(sel).toString()).toBe(query);
		// Fewer than three strings hold no chord; without the mode the rest means nothing.
		expect(parse('mode=chords&round=0&strings=12')).toMatchObject({ round: 0, chordStrings: null });
		expect(parse('round=3&strings=14')).toEqual(DEFAULT_PROGRESSION_SELECTION);
	});

	it('skips bad items, and falls back to the defaults on nonsense', () => {
		expect(decodeItems('1-8-4.5-x-5.7')).toEqual([newItem(1, false), newItem(5, true)]);
		// A bad part drops the token; out-of-range counts and string ranges fall back to the default.
		expect(decodeItems('1n8x-2n0e-3n40s-4s31-5s19-6dz')).toEqual([
			newItem(2, false),
			newItem(3, false),
			newItem(4, false)
		]);
		expect(parse('key=H&scale=minor-pentatonic&prog=9&step=4&region=2&label=degree')).toEqual(
			DEFAULT_PROGRESSION_SELECTION
		);
		expect(parse('prog=1-5&step=3').step).toBe(0);
		expect(PROGRESSION_SCALES).not.toContain('major pentatonic');
	});

	it('round-trips items', () => {
		const items = decodeItems('1-6.7-4-5.7');
		expect(encodeItems(items)).toBe('1-6.7-4-5.7');
		const runs = '1n16ss46p3-2.7n3tdd-7s11-4db-5n6qts13p7-6n24stdu';
		expect(encodeItems(decodeItems(runs))).toBe(runs);
		// The default run is left out.
		expect(encodeItems(decodeItems('3n8e'))).toBe('3');
	});
});

describe('moveItem and insertItem', () => {
	it('moves an item before another, either way', () => {
		expect(moveItem(['a', 'b', 'c', 'd'], 0, 3)).toEqual(['b', 'c', 'a', 'd']);
		expect(moveItem(['a', 'b', 'c', 'd'], 3, 1)).toEqual(['a', 'd', 'b', 'c']);
		expect(moveItem(['a', 'b', 'c'], 0, 3)).toEqual(['b', 'c', 'a']);
		expect(moveItem(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'b', 'c']);
	});

	it('inserts at a position or at the end', () => {
		expect(insertItem(['a', 'b'], 'x', 0)).toEqual(['x', 'a', 'b']);
		expect(insertItem(['a', 'b'], 'x', 2)).toEqual(['a', 'b', 'x']);
	});
});

it('keeps progression scales independent of the expanded scale picker', () => {
	expect(PROGRESSION_SCALES).toHaveLength(9);
	expect(parseProgressionSelection(new URLSearchParams('scale=phrygian-dominant')).scale).toBe(
		'major'
	);
});
