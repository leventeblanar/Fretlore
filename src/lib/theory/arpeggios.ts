import {
	generateArpeggios,
	GUITAR,
	type ArpeggioPattern,
	type FingeredNote
} from './arpeggio/index.ts';
import type { Chord } from './chords.ts';
import type { Position } from './positions.ts';
import type { Tuning } from './tuning.ts';

/**
 * A pattern as a fretboard position: the ascending notes in playing order, framed by its
 * window (window families) or by the frets it uses.
 */
export function patternPosition(p: ArpeggioPattern): Position {
	const [lo, hi] = p.window ?? [p.minFret, p.maxFret];
	const name =
		p.name.kind === 'from' || p.name.kind === 'shape' || p.name.kind === 'grid'
			? p.name
			: undefined;
	return {
		id: p.id,
		...(name ? { name } : {}),
		minFret: Math.min(lo, p.minFret),
		maxFret: Math.max(hi, p.maxFret),
		notes: p.up.notes.map(({ string, fret }) => ({ string, fret }))
	};
}

/**
 * One arpeggio position per chord tone: a five-fret window starting on that tone on the
 * lowest string (frets 0–11), with every chord tone in it as one fingered run from low to
 * high (the engine's position family). Added tones are left out.
 */
export function arpeggioPositions(chord: Chord, tuning: Tuning): Position[] {
	return generateArpeggios({
		root: chord.root,
		type: chord.quality.id,
		instrument: { ...GUITAR, tuning },
		families: ['position']
	}).patterns.map(patternPosition);
}

/** Up through the pattern with its ascending fingering, then down with the descending one. */
export function walkRoute(p: ArpeggioPattern): FingeredNote[] {
	return [...p.up.notes, ...p.down.notes.slice(1)];
}

/** Up through the route and back down, without playing the top note twice. */
export function upAndDown<T>(route: readonly T[]): T[] {
	return [...route, ...route.slice(0, -1).reverse()];
}
