import { shiftPosition, type Position } from './positions.ts';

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
