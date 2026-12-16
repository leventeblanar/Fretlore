import { describe, expect, it } from 'vitest';
import { arpeggioPositions } from './arpeggios';
import { buildChord } from './chords';
import { nearestPosition } from './progressions';
import { STANDARD } from './tuning';

describe('nearestPosition', () => {
	it('keeps the hand around the 5th fret through A harmonic minor', () => {
		const at5 = (root: string, q: string) =>
			nearestPosition(arpeggioPositions(buildChord(root, q), STANDARD), 5, 24);
		// Am from the root on the 5th fret; E from its third, G# on the 4th.
		expect(at5('A', 'm')).toMatchObject({ name: { kind: 'from', interval: 1 }, minFret: 5 });
		expect(at5('E', 'maj')).toMatchObject({ name: { kind: 'from', interval: 3 }, minFret: 4 });
	});

	it('uses the octave copy high up the neck', () => {
		const am = arpeggioPositions(buildChord('A', 'm'), STANDARD);
		// From the third (8–12) an octave up is 20–24: on a 22-fret neck it does not fit.
		expect(nearestPosition(am, 20, 24)?.minFret).toBe(20);
		expect(nearestPosition(am, 20, 22)?.minFret).toBe(17);
	});

	it('prefers the lower position on a tie', () => {
		const c = arpeggioPositions(buildChord('C', 'maj'), STANDARD);
		// From the third (0–4) and the fifth (3–7) are both near fret 1.5; 1 is closer to 0.
		expect(nearestPosition(c, 1, 24)?.minFret).toBe(0);
		expect(nearestPosition([], 5, 24)).toBeNull();
	});
});
