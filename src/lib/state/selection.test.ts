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

	it('knows eight positions for the diminished scale and seven for major', () => {
		expect(parse('scale=whole-half-diminished&pos=8').position).toBe('8');
		expect(parse('scale=major&pos=8').position).toBe('');
		expect(parse('scale=whole-tone&pos=7').position).toBe('');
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
			'key=Fs&sys=caged&pos=E&oct=1&label=name&frets=22'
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

it('round trips open windows and discards incompatible octave shifts', () => {
	const sel = parse(
		'key=A&scale=minor-blues&sys=window&start=0&hand=index-shift&label=finger&oct=1'
	);
	expect(sel).toMatchObject({ position: '0', hand: 'index-shift', label: 'finger', octave: false });
	expect(parseSelection(serializeSelection(sel))).toEqual(sel);
	expect(parse('sys=window&start=-1&hand=x&label=finger')).toMatchObject({
		position: '',
		hand: 'index',
		label: 'interval'
	});
});

it('shares the exercise without autoplay and ignores unknown templates', () => {
	for (const exercise of ['octave', 'triples', 'quads']) {
		const sel = parse('exercise=' + exercise);
		expect(sel.exercise).toBe(exercise);
		expect(serializeSelection(sel).toString()).toBe('exercise=' + exercise);
	}
	expect(parse('exercise=unknown')).toEqual(DEFAULT_SELECTION);
});

it('shares alternating practice only when a starting position and exercise are selected', () => {
	const sel = parse('pos=1&exercise=octave&alternate=1');
	expect(sel.alternate).toBe(true);
	expect(parseSelection(serializeSelection(sel))).toEqual(sel);
	expect(parse('exercise=octave&alternate=1').alternate).toBe(false);
	expect(parse('pos=1&alternate=1').alternate).toBe(false);
});
