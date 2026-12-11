import { describe, it, expect } from 'vitest';
import { Scale } from 'tonal';

// Smoke test for the music theory dependency. The real theory modules
// (notes.ts, scales.ts …) get their own tests as they are written.
describe('tonal', () => {
	it('spells A harmonic minor with G#, not Ab', () => {
		expect(Scale.get('A harmonic minor').notes).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G#']);
	});
});
