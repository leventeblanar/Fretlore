import type { BoardNote } from '../scales.ts';
import type { Position } from '../positions.ts';
import type { Tuning } from '../tuning.ts';
import { scaleWindow } from './windows.ts';

export const EXERCISES = ['octave', 'triples', 'quads', 'skips', 'fourths', 'nine'] as const;
export type Exercise = (typeof EXERCISES)[number];
export interface ExerciseStep extends BoardNote {
	finger?: number;
	beats: number;
}

function movement(a: BoardNote, b: BoardNote) {
	return Math.abs(a.fret - b.fret) + 2 * Math.abs(a.string - b.string);
}

/** Try each tonic from low to high. Keep the cheapest path to each physical
 * alternative of the next degree, so one duplicated pitch never adds a step. */
export function octavePath(board: readonly BoardNote[], size: number, position: Position | null) {
	const allowed = position && new Set(position.notes.map((n) => n.string + '-' + n.fret));
	const notes = board.filter((n) => !allowed || allowed.has(n.string + '-' + n.fret));
	const roots = [...new Set(notes.filter((n) => n.degree === 1).map((n) => n.midi))].sort(
		(a, b) => a - b
	);
	for (const root of roots) {
		let paths = notes
			.filter((n) => n.midi === root)
			.map((note) => ({ note, cost: 0, path: [note] }));
		for (let i = 1; i <= size && paths.length; i++) {
			const candidates = notes.filter((n) =>
				i === size
					? n.midi === root + 12
					: n.degree === i + 1 && n.midi > root && n.midi < root + 12
			);
			paths = candidates.map((note) => {
				const best = paths
					.map((p) => ({ cost: p.cost + movement(p.note, note), path: p.path }))
					.reduce((a, b) => (a.cost <= b.cost ? a : b));
				return { note, cost: best.cost, path: [...best.path, note] };
			});
		}
		if (paths.length) return paths.reduce((a, b) => (a.cost <= b.cost ? a : b)).path;
	}
	return [];
}

/** Three consecutive scale notes on each of three adjacent strings (pp. 349–350).
 * Prefer compact runs on the middle strings. */
export function nineNotePath(board: readonly BoardNote[], size: number, position: Position | null) {
	const allowed = position && new Set(position.notes.map((n) => n.string + '-' + n.fret));
	const strings = new Map<number, BoardNote[]>();
	for (const n of board) {
		if (allowed && !allowed.has(n.string + '-' + n.fret)) continue;
		const row = strings.get(n.string) ?? [];
		row.push(n);
		strings.set(n.string, row);
	}
	let best: BoardNote[] = [];
	let score = Infinity;
	for (const [string, row] of strings) {
		for (let i = 0; i + 2 < row.length; i++) {
			const run = row.slice(i, i + 3);
			for (let offset = 1; offset <= 2; offset++) {
				const last = run.at(-1);
				const next = strings.get(string + offset);
				if (!last || !next) break;
				const j = next.findIndex(
					(n) =>
						n.midi > last.midi && n.midi < last.midi + 12 && n.degree === (last.degree % size) + 1
				);
				if (j < 0 || j + 3 > next.length) break;
				run.push(...next.slice(j, j + 3));
			}
			if (run.length !== 9) continue;
			const frets = run.map((n) => n.fret);
			const span = Math.max(...frets) - Math.min(...frets);
			const cost = span * 10 + Math.abs(string - 1);
			if (span <= 6 && cost < score) {
				best = run;
				score = cost;
			}
		}
	}
	return best;
}

export function exerciseSteps(
	path: readonly BoardNote[],
	exercise: Exercise,
	fingers?: ReadonlyMap<string, number>
): ExerciseStep[] {
	const width = exercise === 'triples' ? 3 : 4;
	let order: BoardNote[];
	if (exercise === 'octave' || exercise === 'nine')
		order = [...path, ...path.slice(0, -1).reverse()];
	else if (exercise === 'skips' || exercise === 'fourths') {
		order = path.flatMap((note, i) => {
			const next = exercise === 'skips' ? path[i + 2] : path.find((n) => n.midi === note.midi + 5);
			return next ? [note, next] : [];
		});
	} else order = path.flatMap((_, i) => (i + width <= path.length ? path.slice(i, i + width) : []));
	return order.map((n) => {
		const finger = fingers?.get(n.string + '-' + n.fret);
		return { ...n, beats: 1, ...(finger === undefined ? {} : { finger }) };
	});
}

export function nearbyWindow(
	board: readonly BoardNote[],
	size: number,
	tuning: Tuning,
	frets: number,
	from: number,
	exercise: Exercise = 'octave'
) {
	const starts = Array.from({ length: frets - 3 }, (_, i) => i).sort(
		(a, b) => Math.abs(a - from) - Math.abs(b - from)
	);
	return starts.find((start) => {
		const shape = scaleWindow(board, tuning, frets, start, 'index');
		if (!shape) return false;
		const path =
			exercise === 'nine'
				? nineNotePath(shape.notes, size, null)
				: octavePath(shape.notes, size, null);
		return exerciseSteps(path, exercise).length > 0;
	});
}
