import { describe, expect, it } from 'vitest';
import { arpeggioPositions } from './arpeggios';
import { buildChord } from './chords';
import {
	NOTE_TICKS,
	TICKS_PER_BEAT,
	eventsBetween,
	inStringRange,
	nearestPosition,
	positionsOnNeck,
	routeOnStrings,
	runNotes,
	runTimeline,
	shiftStrings
} from './progressions';
import { STANDARD } from './tuning';

describe('shiftStrings', () => {
	it('moves a range across the strings and stops at the edges', () => {
		expect(shiftStrings({ high: 1, low: 3 }, 6, 1)).toEqual({ high: 2, low: 4 });
		expect(shiftStrings({ high: 4, low: 6 }, 6, -1)).toEqual({ high: 3, low: 5 });
		expect(shiftStrings({ high: 1, low: 3 }, 6, -1)).toBeNull();
		expect(shiftStrings({ high: 4, low: 6 }, 6, 1)).toBeNull();
		expect(shiftStrings({ high: 4, low: 6 }, 7, 1)).toEqual({ high: 5, low: 7 });
		expect(shiftStrings(null, 6, 1)).toBeNull();
	});
});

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

describe('positionsOnNeck', () => {
	it('adds the octave copies that fit, from the nut up', () => {
		const am = arpeggioPositions(buildChord('A', 'm'), STANDARD);
		const all = positionsOnNeck(am, 24);
		expect(all.map((p) => p.minFret)).toEqual([...all.map((p) => p.minFret)].sort((a, b) => a - b));
		expect(all.length).toBeGreaterThan(am.length);
		expect(all.every((p) => p.maxFret <= 24)).toBe(true);
	});
});

describe('routeOnStrings', () => {
	const route = [0, 1, 2, 3, 4, 5].map((string) => ({ string, fret: 5 }));

	it('keeps the notes on the chosen strings, 1 = the highest', () => {
		expect(routeOnStrings(route, 6, { high: 1, low: 3 }).map((n) => n.string)).toEqual([3, 4, 5]);
		expect(routeOnStrings(route, 6, null)).toEqual(route);
		expect(inStringRange(0, 7, { high: 1, low: 6 })).toBe(false);
	});

	it('falls back to the whole route rather than go silent', () => {
		expect(routeOnStrings(route.slice(0, 2), 6, { high: 1, low: 2 })).toHaveLength(2);
	});
});

describe('runNotes', () => {
	const route = ['1', '3', '5', '8'];

	it('goes up and back down without repeating the turns', () => {
		expect(runNotes(route, 8, 'updown')).toEqual(['1', '3', '5', '8', '5', '3', '1', '3']);
	});

	it('goes up or down only, round again', () => {
		expect(runNotes(route, 8, 'downup')).toEqual(['8', '5', '3', '1', '3', '5', '8', '5']);
		expect(runNotes(route, 6, 'up')).toEqual(['1', '3', '5', '8', '1', '3']);
		expect(runNotes(route, 5, 'down')).toEqual(['8', '5', '3', '1', '8']);
		expect(runNotes(['1'], 3, 'updown')).toEqual(['1', '1', '1']);
		expect(runNotes([], 4, 'up')).toEqual([]);
	});
});

describe('runTimeline and eventsBetween', () => {
	const timeline = runTimeline([
		{ notes: ['a', 'b', 'c'], ticks: NOTE_TICKS.eighthTriplet },
		{ notes: ['d', 'e'], ticks: NOTE_TICKS.quarter }
	]);

	it('lays the chords one after the other', () => {
		expect(timeline.total).toBe(TICKS_PER_BEAT * 3);
		expect(timeline.starts).toEqual([0, TICKS_PER_BEAT]);
		expect(timeline.events.map((e) => e.start)).toEqual([0, 4, 8, 12, 24]);
	});

	it('finds the notes of one beat, looping round', () => {
		const beat = (n: number) =>
			eventsBetween(timeline, n * TICKS_PER_BEAT, (n + 1) * TICKS_PER_BEAT).map((e) => e.note);
		expect(beat(0)).toEqual(['a', 'b', 'c']);
		expect(beat(1)).toEqual(['d']);
		expect(beat(3)).toEqual(['a', 'b', 'c']);
		// Five eighths last two and a half beats: the loop restarts mid-beat.
		// Two beats of quarter triplets: the middle note falls between the beats.
		const triplets = runTimeline([{ notes: [1, 2, 3], ticks: NOTE_TICKS.quarterTriplet }]);
		expect(triplets.total).toBe(TICKS_PER_BEAT * 2);
		expect(eventsBetween(triplets, 0, TICKS_PER_BEAT).map((e) => e.note)).toEqual([1, 2]);
		const odd = runTimeline([{ notes: [1, 2, 3, 4, 5], ticks: NOTE_TICKS.eighth }]);
		expect(eventsBetween(odd, 24, 36).map((e) => [e.note, e.at])).toEqual([
			[5, 24],
			[1, 30]
		]);
	});
});
