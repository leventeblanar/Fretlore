import type { BoardNote } from '../scales.ts';
import type { Position } from '../positions.ts';
import type { Tuning } from '../tuning.ts';
import { scaleWindow } from './windows.ts';

// Keep "octave" as the URL id of the original straight run.
export const EXERCISES = [
	'octave',
	'turns',
	'triples',
	'quads',
	'sixes',
	'nine',
	'skips',
	'fourths',
	'sixths'
] as const;
export type Exercise = (typeof EXERCISES)[number];
export type PracticePosition = Position & { fingers?: ReadonlyMap<string, number> };
export interface ExerciseStep extends BoardNote {
	finger?: number;
	beats: number;
	position: PracticePosition | null;
	descending: boolean;
	group: number;
}

function movement(a: BoardNote, b: BoardNote) {
	return Math.abs(a.fret - b.fret) + 2 * Math.abs(a.string - b.string);
}

/** Cover the entire range. For duplicate pitches keep the least movement
 * across the run, without losing the string/fret used by the marker. */
export function positionPath(board: readonly BoardNote[], position: Position | null) {
	const allowed = position && new Set(position.notes.map((n) => n.string + '-' + n.fret));
	const pitches = new Map<number, BoardNote[]>();
	for (const n of board) {
		if (allowed && !allowed.has(n.string + '-' + n.fret)) continue;
		const row = pitches.get(n.midi) ?? [];
		row.push(n);
		pitches.set(n.midi, row);
	}
	let paths: { note: BoardNote; cost: number; path: BoardNote[] }[] = [];
	for (const candidates of [...pitches.entries()].sort(([a], [b]) => a - b).map(([, row]) => row)) {
		paths = candidates.map((note) => {
			if (!paths.length) return { note, cost: 0, path: [note] };
			const best = paths
				.map((p) => ({ cost: p.cost + movement(p.note, note), path: p.path }))
				.reduce((a, b) => (a.cost <= b.cost ? a : b));
			return { note, cost: best.cost, path: [...best.path, note] };
		});
	}
	return paths.length ? paths.reduce((a, b) => (a.cost <= b.cost ? a : b)).path : [];
}

function ascending(path: BoardNote[], exercise: Exercise) {
	if (exercise === 'octave') return path.length > 1 ? [path] : [];
	if (exercise === 'turns') {
		// Neighbours swapped, two by two: 2-1, 4-3, 6-5 … An odd note left on top joins the one below.
		const pairs: BoardNote[][] = [];
		for (let i = 1; i < path.length; i += 2) pairs.push([path[i]!, path[i - 1]!]);
		if (path.length > 1 && path.length % 2) pairs.push([path.at(-1)!, path.at(-2)!]);
		return pairs;
	}
	if (exercise === 'skips' || exercise === 'fourths' || exercise === 'sixths') {
		return path.flatMap((note, i) => {
			const next =
				exercise === 'fourths'
					? path.find((n) => n.midi === note.midi + 5)
					: path[i + (exercise === 'skips' ? 2 : 5)];
			return next ? [[note, next]] : [];
		});
	}
	const [width, advance] = (
		{ triples: [3, 1], quads: [4, 1], sixes: [6, 2], nine: [9, 3] } as const
	)[exercise];
	const groups: BoardNote[][] = [];
	// Longer groups move up two or three notes at a time. Anchor
	// the last complete group to the top even on a non-3NPS fingering.
	for (let i = 0; i + width <= path.length; i += advance) groups.push(path.slice(i, i + width));
	if (groups.length && groups.at(-1)?.at(-1) !== path.at(-1)) groups.push(path.slice(-width));
	return groups;
}

/** One position turns around at the top. With several, change direction
 * at each new position. If the last pass goes up, finish by coming down. */
export function exerciseSteps(
	board: readonly BoardNote[],
	exercise: Exercise,
	positions: readonly (PracticePosition | null)[]
) {
	const steps: ExerciseStep[] = [];
	let group = 0;
	let descending = false;
	function append(
		groups: BoardNote[][],
		position: PracticePosition | null,
		down: boolean,
		turn = false
	) {
		const ordered = down ? groups.slice().reverse() : groups;
		for (const [i, row] of ordered.entries()) {
			const notes = down ? row.slice().reverse() : row;
			for (const [j, n] of notes.entries()) {
				if (turn && i === 0 && j === 0) continue;
				const finger = position?.fingers?.get(n.string + '-' + n.fret);
				steps.push({
					...n,
					beats: 1,
					position,
					descending: down,
					group,
					...(finger === undefined ? {} : { finger })
				});
			}
			group++;
		}
	}
	let last: BoardNote[][] = [];
	let finalPosition: PracticePosition | null = null;
	for (const position of positions) {
		const groups = ascending(positionPath(board, position), exercise);
		if (!groups.length) {
			if (!steps.length) return [];
			continue;
		}
		append(groups, position, descending);
		last = groups;
		finalPosition = position;
		descending = !descending;
	}
	if (descending) append(last, finalPosition, true, true);
	return steps;
}

export function nearbyWindow(
	board: readonly BoardNote[],
	tuning: Tuning,
	frets: number,
	from: number,
	exercise: Exercise
) {
	const starts = Array.from({ length: frets - 3 }, (_, i) => i).sort(
		(a, b) => Math.abs(a - from) - Math.abs(b - from)
	);
	return starts.find((start) => {
		const shape = scaleWindow(board, tuning, frets, start, 'index');
		return shape && ascending(positionPath(shape.notes, null), exercise).length > 0;
	});
}
