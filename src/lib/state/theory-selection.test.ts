import { describe, expect, it } from 'vitest';
import {
	DEFAULT_INTERVAL,
	DEFAULT_NOTES,
	defaultSteps,
	parseInterval,
	parseNotes,
	parseSteps,
	serializeInterval,
	serializeNotes,
	serializeSteps
} from './theory-selection.ts';

const params = (query: string) => new URLSearchParams(query);

describe('theory lesson URLs', () => {
	it('leaves the defaults out', () => {
		expect(serializeNotes({ ...DEFAULT_NOTES }).toString()).toBe('');
		expect(serializeInterval({ ...DEFAULT_INTERVAL }).toString()).toBe('');
		expect(serializeSteps(defaultSteps()).toString()).toBe('');
	});

	it.each(['key=Cs&up=0', 'key=B&up=1&names=flat', 'names=none'])('notes: %s', (query) => {
		expect(serializeNotes(parseNotes(params(query))).toString()).toBe(query);
	});

	it.each(['up=7', 'key=Bb&down=4', 'down=24&alt=1'])('intervals: %s', (query) => {
		expect(serializeInterval(parseInterval(params(query))).toString()).toBe(query);
	});

	it.each(['key=G', 'key=Cs&steps=2122122', 'key=Db&steps=2222222'])('steps: %s', (query) => {
		expect(serializeSteps(parseSteps(params(query))).toString()).toBe(query);
	});

	it('falls back on nonsense', () => {
		expect(parseNotes(params('key=H&up=13&names=x'))).toEqual(DEFAULT_NOTES);
		expect(parseInterval(params('up=-3&down=99&alt=yes'))).toEqual(DEFAULT_INTERVAL);
		expect(parseSteps(params('steps=2213221'))).toEqual(defaultSteps());
	});
});
