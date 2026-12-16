import { describe, expect, it } from 'vitest';
import { Note } from 'tonal';
import { arpeggioPositions, upAndDown } from './arpeggios';
import { buildChord } from './chords';
import { STANDARD } from './tuning';

const opens = STANDARD.strings.map((s) => Note.midi(s) ?? 0);
const midi = (n: { string: number; fret: number }) => (opens[n.string] ?? 0) + n.fret;

describe('arpeggioPositions', () => {
	const c = buildChord('C', 'maj');
	const positions = arpeggioPositions(c, STANDARD);

	it('gives one position per chord tone, named by the tone it starts on', () => {
		expect(positions.map((p) => [p.id, p.name, p.minFret, p.maxFret])).toEqual([
			['1', { kind: 'from', interval: 1 }, 8, 12],
			['2', { kind: 'from', interval: 3 }, 0, 4],
			['3', { kind: 'from', interval: 5 }, 3, 7]
		]);
	});

	it('walks the open C shape from the low E up', () => {
		const fromThird = positions[1];
		expect(fromThird?.notes.map((n) => `${n.string}:${n.fret}`)).toEqual([
			'0:0',
			'0:3',
			'1:3',
			'2:2',
			'3:0',
			'4:1',
			'5:0',
			'5:3'
		]);
	});

	it('plays only chord tones, each pitch once, from low to high, inside the window', () => {
		for (const chord of [
			c,
			buildChord('G', '7'),
			buildChord('F#', 'm7b5'),
			buildChord('D', 'sus4')
		]) {
			for (const p of arpeggioPositions(chord, STANDARD)) {
				const pitches = p.notes.map(midi);
				expect(pitches).toEqual([...new Set(pitches)].sort((a, b) => a - b));
				for (const n of p.notes) {
					expect(chord.tones.map((t) => t.pc)).toContain(midi(n) % 12);
					expect(n.fret).toBeGreaterThanOrEqual(p.minFret);
					expect(n.fret).toBeLessThanOrEqual(p.maxFret);
				}
				expect(p.notes[0]).toEqual({ string: 0, fret: p.minFret });
			}
		}
	});

	it('keeps the lower fret where the G–B step repeats a pitch', () => {
		// The G on the G string's 12th fret is the same pitch as the B string's 8th.
		const fromRoot = positions[0];
		expect(fromRoot?.notes).toContainEqual({ string: 4, fret: 8 });
		expect(fromRoot?.notes).not.toContainEqual({ string: 3, fret: 12 });
	});

	it('covers the first twelve frets with no gap', () => {
		for (const chord of [c, buildChord('A', 'm7'), buildChord('E', 'sus2')]) {
			const covered = new Set(
				arpeggioPositions(chord, STANDARD).flatMap((p) =>
					Array.from({ length: p.maxFret - p.minFret + 1 }, (_, i) => (p.minFret + i) % 12)
				)
			);
			expect(covered.size).toBe(12);
		}
	});

	it('gives seventh chords four positions, and leaves added tones out', () => {
		expect(arpeggioPositions(buildChord('G', '7'), STANDARD).map((p) => p.name)).toEqual(
			[1, 3, 5, 7].map((interval) => ({ kind: 'from', interval }))
		);
		expect(arpeggioPositions(buildChord('C', 'maj', ['9']), STANDARD)).toHaveLength(3);
	});
});

describe('upAndDown', () => {
	it('goes up and comes back without repeating the top', () => {
		expect(upAndDown([1, 2, 3])).toEqual([1, 2, 3, 2, 1]);
		expect(upAndDown([])).toEqual([]);
	});
});
