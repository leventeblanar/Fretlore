import { describe, expect, it } from 'vitest';
import { defaultBackingSettings, parseBackingSettings } from './backing.ts';

describe('parseBackingSettings', () => {
	it('reads back what was saved', () => {
		const settings = {
			plan: 'pop' as const,
			style: 'swing' as const,
			volume: 40,
			parts: { guitar: false, bass: true, drums: true }
		};
		expect(parseBackingSettings(JSON.stringify(settings))).toEqual(settings);
	});

	it('falls back to the defaults', () => {
		for (const raw of [null, 'x', '3', '{"plan":"polka","style":"polka","volume":"9","parts":[]}'])
			expect(parseBackingSettings(raw)).toEqual(defaultBackingSettings());
		expect(parseBackingSettings('{"volume":900}').volume).toBe(100);
	});
});
