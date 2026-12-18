import { describe, expect, it } from 'vitest';
import {
	DEFAULT_ARPEGGIO_SELECTION,
	parseArpeggioSelection,
	serializeArpeggioSelection
} from './arpeggio-selection';

const parse = (q: string) => parseArpeggioSelection(new URLSearchParams(q));

describe('arpeggio selection in the URL', () => {
	it('starts from C major, from the root, with an empty URL', () => {
		expect(parse('')).toEqual(DEFAULT_ARPEGGIO_SELECTION);
		expect(serializeArpeggioSelection(DEFAULT_ARPEGGIO_SELECTION).toString()).toBe('');
	});

	it('reads and writes every field', () => {
		const query = 'root=Fs&q=m7&fam=two-string&pos=two-string-2&shift=12&label=finger&frets=22';
		const sel = parse(query);
		expect(sel).toEqual({
			frets: 22,
			rootPc: 6,
			quality: 'm7',
			family: 'two-string',
			position: 'two-string-2',
			shift: 12,
			label: 'finger'
		});
		expect(serializeArpeggioSelection(sel).toString()).toBe(query);
	});

	it('accepts the extra Tonal chord types', () => {
		const sel = parse('q=7%235sus4');
		expect(sel.quality).toBe('7#5sus4');
		expect(serializeArpeggioSelection(sel).toString()).toBe('q=7%235sus4');
	});

	it('still reads the old position links', () => {
		expect(parse('pos=3')).toMatchObject({ family: 'position', position: '3' });
	});

	it('moves a shape by any step, and still reads the old octave links', () => {
		expect(parse('q=dim7&shift=-3').shift).toBe(-3);
		const old = parse('oct=1');
		expect(old.shift).toBe(12);
		expect(serializeArpeggioSelection(old).toString()).toBe('shift=12');
	});

	it('writes the whole neck as pos=all, without a move', () => {
		const sel = parse('pos=all&shift=3');
		expect(sel.position).toBe('');
		expect(serializeArpeggioSelection(sel).toString()).toBe('pos=all');
	});

	it('drops the retired pattern types', () => {
		expect(parse('fam=sweep&pos=sweep-s3-3-i0').family).toBe('position');
	});

	it('falls back to the defaults on nonsense', () => {
		expect(parse('root=H&q=lol&fam=box&pos=<x>&oct=2&shift=x3&label=degree')).toEqual(
			DEFAULT_ARPEGGIO_SELECTION
		);
	});
});
