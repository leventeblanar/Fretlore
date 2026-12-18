import { describe, expect, it } from 'vitest';
import {
	DEFAULT_CHORD_SELECTION,
	parseChordSelection,
	rootName,
	serializeChordSelection,
	type ChordSelection
} from './chord-selection';

const parse = (q: string) => parseChordSelection(new URLSearchParams(q));

describe('chord selection in the URL', () => {
	it('gives the defaults for an empty URL', () => {
		expect(parse('')).toEqual(DEFAULT_CHORD_SELECTION);
		expect(serializeChordSelection(DEFAULT_CHORD_SELECTION).toString()).toBe('');
	});

	it('reads a full link', () => {
		expect(parse('root=Fs&q=m7&add=11,9&region=5&inv=1&v=x-9-7-9-9-x&label=name&frets=22')).toEqual(
			{
				frets: 22,
				rootPc: 6,
				quality: 'm7',
				added: ['9', '11'],
				view: 'region',
				region: 2,
				bass: 1,
				mode: 'close',
				octave: false,
				inversion: '1',
				voicing: 'x-9-7-9-9-x',
				label: 'name'
			}
		);
	});

	it('writes sharps in added tones as s', () => {
		const sel: ChordSelection = { ...DEFAULT_CHORD_SELECTION, quality: '7', added: ['b9', '#11'] };
		expect(serializeChordSelection(sel).toString()).toBe('q=7&add=b9%2Cs11');
		expect(parseChordSelection(serializeChordSelection(sel))).toEqual(sel);
	});

	it('ignores junk', () => {
		expect(parse('root=H&q=lol&add=15&region=2&inv=7&v=hello&label=degree')).toEqual(
			DEFAULT_CHORD_SELECTION
		);
	});

	it('round-trips', () => {
		const sel: ChordSelection = {
			frets: 22,
			rootPc: 10,
			quality: 'm7b5',
			added: ['11'],
			view: 'region',
			region: 4,
			bass: 1,
			mode: 'close',
			octave: false,
			inversion: '3',
			voicing: '9-x-10-10-10-x',
			label: 'interval'
		};
		expect(parseChordSelection(serializeChordSelection(sel))).toEqual(sel);
	});
});

describe('string view in the URL', () => {
	it('reads and writes the bass string', () => {
		const sel = parse('view=string&bass=2');
		expect(sel).toMatchObject({ view: 'string', bass: 2 });
		expect(serializeChordSelection(sel).toString()).toBe('view=string&bass=2');
	});

	it('leaves the region out in string view, and ignores a bad bass string', () => {
		expect(serializeChordSelection({ ...parse('view=string'), region: 3 }).toString()).toBe(
			'view=string'
		);
		expect(parse('view=string&bass=6').bass).toBe(1);
		expect(parse('view=string&bass=x').bass).toBe(1);
	});

	it('reads and writes the full mode and the octave, only in the string view', () => {
		const sel = parse('view=string&mode=full&oct=1');
		expect(sel).toMatchObject({ mode: 'full', octave: true });
		expect(serializeChordSelection(sel).toString()).toBe('view=string&mode=full&oct=1');
		expect(serializeChordSelection({ ...sel, view: 'region' }).toString()).toBe('');
		expect(parse('view=string&mode=wide&oct=2')).toMatchObject({ mode: 'close', octave: false });
	});
});

describe('rootName', () => {
	it('spells by the chord: Db major but C# minor', () => {
		expect(rootName(1, 'maj')).toBe('Db');
		expect(rootName(1, 'm7')).toBe('C#');
		expect(rootName(10, '7')).toBe('Bb');
	});
});
