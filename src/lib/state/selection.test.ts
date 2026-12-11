import { describe, expect, it } from 'vitest';
import { DEFAULT_SELECTION, parseSelection, serializeSelection, type Selection } from './selection';

const parse = (query: string) => parseSelection(new URLSearchParams(query));

describe('parseSelection', () => {
	it('gives the defaults for an empty URL', () => {
		expect(parse('')).toEqual(DEFAULT_SELECTION);
	});

	it('reads the plan example /scales?key=A&scale=harmonic-minor&pos=3', () => {
		expect(parse('key=A&scale=harmonic-minor&pos=3')).toMatchObject({
			tonicPc: 9,
			scale: 'harmonic minor',
			position: '3'
		});
	});

	it('reads sharps written as s or # and flats as b', () => {
		expect(parse('key=Fs').tonicPc).toBe(6);
		expect(parse('key=F%23').tonicPc).toBe(6);
		expect(parse('key=Db').tonicPc).toBe(1);
	});

	it('only allows CAGED for the modes, and CAGED positions only with CAGED', () => {
		expect(parse('scale=major&sys=caged&pos=E')).toMatchObject({ system: 'caged', position: 'E' });
		expect(parse('scale=harmonic-minor&sys=caged&pos=E')).toMatchObject({
			system: '3nps',
			position: ''
		});
		expect(parse('scale=major&pos=E').position).toBe('');
	});

	it('ignores junk instead of breaking', () => {
		expect(parse('key=H&scale=klezmer&pos=99&label=x&frets=7&oct=yes')).toEqual(DEFAULT_SELECTION);
	});

	it('only shifts an octave when a position is chosen', () => {
		expect(parse('oct=1').octave).toBe(false);
		expect(parse('pos=5&oct=1').octave).toBe(true);
	});
});

describe('serializeSelection', () => {
	it('leaves the defaults out', () => {
		expect(serializeSelection(DEFAULT_SELECTION).toString()).toBe('');
	});

	it('writes a readable URL', () => {
		const sel: Selection = {
			...DEFAULT_SELECTION,
			tonicPc: 6,
			scale: 'major',
			system: 'caged',
			position: 'E',
			octave: true,
			label: 'name',
			frets: 22
		};
		expect(serializeSelection(sel).toString()).toBe(
			'key=Fs&scale=major&sys=caged&pos=E&oct=1&label=name&frets=22'
		);
	});

	it('round-trips through the URL', () => {
		const sel: Selection = {
			...DEFAULT_SELECTION,
			tonicPc: 1,
			scale: 'dorian',
			system: 'caged',
			position: 'A'
		};
		expect(parseSelection(serializeSelection(sel))).toEqual(sel);
	});
});
