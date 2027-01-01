import { describe, expect, it } from 'vitest';
import { chordRounds, type ChordRound } from './chord-rounds';
import { buildChord, type Chord } from './chords';
import { diatonicChords } from './diatonic';
import { STANDARD, TUNING_PRESETS, type Tuning } from './tuning';
import { voicingTones } from './voicings';

const chords = (...list: [string, string][]) => list.map(([root, q]) => buildChord(root, q));
const TWO_FIVE_ONE = chords(['D', 'm7'], ['G', '7'], ['C', 'maj7']);
const ids = (r: ChordRound | undefined) => r?.voicings.map((v) => v?.id);
const labels = (chord: Chord, round: ChordRound, i: number, tuning: Tuning = STANDARD) =>
	voicingTones(chord, round.voicings[i]!, tuning).flatMap((t) => (t ? [t.label] : []));

describe('chordRounds', () => {
	it('starts a ii–V–I with the open chords, then the barre chords at the 3rd fret', () => {
		const rounds = chordRounds(TWO_FIVE_ONE, { tuning: STANDARD, strings: null });
		expect(ids(rounds[0])).toEqual(['x-x-0-2-1-1', '3-2-0-0-0-1', 'x-3-2-0-0-0']);
		expect(ids(rounds[1])).toEqual(['x-5-3-5-3-5', '3-5-3-4-3-3', 'x-3-5-4-5-3']);
		expect(rounds.length).toBeGreaterThanOrEqual(5);
	});

	it('climbs the neck, each round on another voicing of the first chord', () => {
		for (const strings of [null, { high: 1, low: 3 }, { high: 1, low: 4 }, { high: 2, low: 5 }]) {
			const rounds = chordRounds(TWO_FIVE_ONE, { tuning: STANDARD, strings });
			expect(rounds.length).toBeGreaterThanOrEqual(4);
			const middle = rounds.map((r) => r.minFret + r.maxFret);
			expect(middle).toEqual([...middle].sort((a, b) => a - b));
			rounds.slice(1).forEach((r, i) => {
				expect(r.voicings[0]?.id).not.toBe(rounds[i]?.voicings[0]?.id);
			});
		}
	});

	it('uses inversions and stays on the chosen strings', () => {
		const rounds = chordRounds(TWO_FIVE_ONE, { tuning: STANDARD, strings: { high: 1, low: 4 } });
		const voicings = rounds.flatMap((r) => r.voicings);
		expect(new Set(voicings.map((v) => v?.inversion)).size).toBeGreaterThanOrEqual(3);
		for (const v of voicings) expect(v?.frets.slice(0, 2)).toEqual([null, null]);
	});

	it('leaves out the root or the fifth when three strings hold a seventh chord', () => {
		const progression = chords(['B', 'm7b5'], ['E', '7'], ['A', 'm7']);
		const rounds = chordRounds(progression, { tuning: STANDARD, strings: { high: 1, low: 3 } });
		expect(rounds.length).toBeGreaterThan(0);
		for (const r of rounds) {
			progression.forEach((chord, i) => {
				const played = labels(chord, r, i);
				expect(new Set(played).size).toBe(3);
				expect(played.some((l) => l.includes('3'))).toBe(true);
				expect(played.some((l) => l.includes('7'))).toBe(true);
			});
		}
	});

	it.each(TUNING_PRESETS.map((t) => [t.strings.join('-'), t] as const))(
		'finds a playable round for every chord in %s',
		(_, tuning) => {
			for (const seventh of [false, true]) {
				const progression = diatonicChords('F#', 'harmonic minor', seventh).map((d) => d.chord);
				const rounds = chordRounds(progression, { tuning, strings: null });
				expect(rounds.length).toBeGreaterThanOrEqual(2);
				for (const v of rounds.flatMap((r) => r.voicings)) {
					expect(v).not.toBeNull();
					expect(v!.span).toBeLessThanOrEqual(4);
					expect(v!.fingers).toBeLessThanOrEqual(4);
				}
			}
		}
	);

	it('has no rounds without chords, or on too few strings', () => {
		expect(chordRounds([], { tuning: STANDARD, strings: null })).toEqual([]);
		const strings = { high: 1, low: 2 };
		expect(chordRounds(TWO_FIVE_ONE, { tuning: STANDARD, strings })).toEqual([]);
	});
});
