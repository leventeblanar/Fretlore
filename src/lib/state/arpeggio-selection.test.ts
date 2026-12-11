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
		const query = 'root=Fs&q=m7&pos=3&oct=1&alt=2&label=name';
		const sel = parse(query);
		expect(sel).toEqual({
			rootPc: 6,
			quality: 'm7',
			position: '3',
			octave: true,
			variant: '2',
			label: 'name'
		});
		expect(serializeArpeggioSelection(sel).toString()).toBe(query);
	});

	it('writes the whole neck as pos=all, without an octave', () => {
		const sel = parse('pos=all&oct=1&alt=1');
		expect(sel.variant).toBe('');
		expect(sel.position).toBe('');
		expect(serializeArpeggioSelection(sel).toString()).toBe('pos=all');
	});

	it('falls back to the defaults on nonsense', () => {
		expect(parse('root=H&q=lol&pos=9&oct=2&alt=x&label=degree')).toEqual(
			DEFAULT_ARPEGGIO_SELECTION
		);
	});
});
