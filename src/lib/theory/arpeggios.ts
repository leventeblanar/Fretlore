import { Note } from 'tonal';
import type { Chord } from './chords.ts';
import type { FretPos } from './notes.ts';
import type { Position } from './positions.ts';
import type { Tuning } from './tuning.ts';

/** Hungarian "starting from …" by interval number: 'Tercről'. */
const FROM: Readonly<Record<number, string>> = {
	1: 'Alaphangról',
	2: 'Szekundról',
	3: 'Tercről',
	4: 'Kvartról',
	5: 'Kvintről',
	6: 'Szextről',
	7: 'Szeptimről'
};

/** Frets one arpeggio position covers: the starting fret and four above it. */
export const ARPEGGIO_WIDTH = 5;

/**
 * One arpeggio position per chord tone. Position n starts on chord tone n on the
 * lowest string (first octave, frets 0–11) and takes every chord tone in the
 * five frets from there, each pitch once (where the G–B step repeats a pitch,
 * the lower fret wins). The notes come in playing order, from low to high: the
 * route through the position. Together the positions cover the whole neck.
 */
export function arpeggioPositions(chord: Chord, tuning: Tuning): Position[] {
	const opens = tuning.strings.map((s) => Note.midi(s) ?? 0);
	const lowest = opens[0] ?? 0;
	const tones = chord.tones.filter((t) => t.role !== 'added');
	const pcs = new Set(tones.map((t) => t.pc));

	return tones.map((tone, i) => {
		const start = (tone.pc - (lowest % 12) + 12) % 12;
		const byMidi = new Map<number, FretPos>();
		opens.forEach((open, string) => {
			for (let fret = start; fret < start + ARPEGGIO_WIDTH; fret++) {
				const midi = open + fret;
				if (!pcs.has(midi % 12)) continue;
				const seen = byMidi.get(midi);
				if (!seen || fret < seen.fret) byMidi.set(midi, { string, fret });
			}
		});
		const notes = [...byMidi.entries()].sort(([a], [b]) => a - b).map(([, pos]) => pos);
		const num = Number.parseInt(tone.interval, 10);
		return {
			id: String(i + 1),
			label: FROM[num] ?? `${tone.label} hangról`,
			minFret: start,
			maxFret: start + ARPEGGIO_WIDTH - 1,
			notes
		};
	});
}

/** Up through the route and back down, without playing the top note twice. */
export function upAndDown<T>(route: readonly T[]): T[] {
	return [...route, ...route.slice(0, -1).reverse()];
}
