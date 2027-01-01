import { describe, expect, it } from 'vitest';
import {
	DEFAULT_ARPEGGIO,
	DEFAULT_DEGREE,
	defaultKey,
	defaultPlayground,
	defaultSeventh,
	defaultTriad,
	parseArpeggio,
	parseDegree,
	parseKeyLesson,
	parsePlayground,
	parseStack,
	serializeArpeggio,
	serializeDegree,
	serializeKeyLesson,
	serializePlayground,
	serializeStack
} from './harmony-selection.ts';

const params = (query: string) => new URLSearchParams(query);

/** Each lesson's round trip: query → selection → query. */
const LESSONS: Record<string, (query: string) => string> = {
	degrees: (q) => serializeDegree(parseDegree(params(q))).toString(),
	triads: (q) => serializeStack(parseStack(params(q), defaultTriad()), defaultTriad()).toString(),
	sevenths: (q) =>
		serializeStack(parseStack(params(q), defaultSeventh()), defaultSeventh()).toString(),
	arpeggios: (q) => serializeArpeggio(parseArpeggio(params(q))).toString(),
	keys: (q) => serializeKeyLesson(parseKeyLesson(params(q))).toString(),
	playground: (q) => serializePlayground(parsePlayground(params(q))).toString()
};

describe('harmony lesson URLs', () => {
	it('leaves the defaults out', () => {
		for (const roundTrip of Object.values(LESSONS)) expect(roundTrip('')).toBe('');
	});

	it.each([
		['degrees', 'key=Cs&scale=aeolian&degree=7'],
		['triads', 'key=Cs&stack=3-7&inv=2'],
		['triads', 'stack=4-6'],
		['sevenths', 'key=Bb&stack=4-7-10&inv=3'],
		['arpeggios', 'key=G&q=7&order=broken&from=7&fret=0&scale=1'],
		['keys', 'key=Ab&degree=5&sevenths=1&prog=1-6-4-5'],
		['playground', 'key=G&degree=5&sevenths=1&notes=1.5-2.4-7.24']
	])('%s: %s', (lesson, query) => {
		expect(LESSONS[lesson]?.(query)).toBe(query);
	});

	it('falls back on nonsense', () => {
		expect(parseDegree(params('key=X&scale=blues&degree=0'))).toEqual(DEFAULT_DEGREE);
		expect(parseStack(params('stack=5-7&inv=3'), defaultTriad())).toEqual(defaultTriad());
		expect(parseStack(params('stack=4-7'), defaultSeventh())).toEqual(defaultSeventh());
		expect(parseArpeggio(params('q=13&order=x&from=2&fret=21'))).toEqual(DEFAULT_ARPEGGIO);
		expect(parseArpeggio(params('q=m&from=7')).from).toBe(0);
		expect(parseKeyLesson(params('degree=8&prog=1-4-8-1'))).toEqual(defaultKey());
		expect(parsePlayground(params('notes=9.1-1.25-x'))).toEqual(defaultPlayground());
	});
});
