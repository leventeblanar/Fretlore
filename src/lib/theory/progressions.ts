import { shiftPosition, type Position } from './positions.ts';

/** A chord progression as scale degrees (1–7), so it works in any seven-note scale. */
export interface Progression {
	id: string;
	degrees: readonly number[];
}

export const PROGRESSIONS: readonly Progression[] = [
	{ id: 'all', degrees: [1, 2, 3, 4, 5, 6, 7] },
	{ id: '2-5-1', degrees: [2, 5, 1] },
	{ id: '1-4-5-1', degrees: [1, 4, 5, 1] },
	{ id: '1-6-4-5', degrees: [1, 6, 4, 5] },
	{ id: '1-5-6-4', degrees: [1, 5, 6, 4] },
	{ id: '1-7-6-5', degrees: [1, 7, 6, 5] }
];

/**
 * The position (or its copy an octave up) that starts closest to `fret`: playing a
 * progression there keeps the hand in one place while the chords change. On a tie the
 * lower one wins.
 */
export function nearestPosition(
	positions: readonly Position[],
	fret: number,
	maxFret: number
): Position | null {
	const candidates = positions.flatMap((p) =>
		p.maxFret + 12 <= maxFret ? [p, shiftPosition(p, 12)] : [p]
	);
	let best: Position | null = null;
	for (const p of candidates) {
		const d = Math.abs(p.minFret - fret);
		const bestD = best ? Math.abs(best.minFret - fret) : Infinity;
		if (d < bestD || (d === bestD && best && p.minFret < best.minFret)) best = p;
	}
	return best;
}
