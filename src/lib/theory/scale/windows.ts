import { validWindow } from './validate.ts';
import type { BoardNote, ScaleDegree } from '../scales.ts';
import { sameTuning, STANDARD, type Tuning } from '../tuning.ts';

export const HANDS = ['index', 'little', 'index-shift', 'little-shift'] as const;
export type Hand = (typeof HANDS)[number];

export function windowLayout(tuning: Tuning, frets: number, hand: Hand) {
	const shift = hand.endsWith('-shift') && sameTuning(tuning, STANDARD);
	return { shift, lastStart: frets - 4 - Number(shift) };
}

/** Filter the actual board again after moving the hand on the top two strings. */
export function scaleWindow(
	board: readonly BoardNote[],
	tuning: Tuning,
	frets: number,
	start: number,
	hand: Hand
) {
	const { shift, lastStart } = windowLayout(tuning, frets, hand);
	if (!Number.isInteger(start) || start < 0 || start > lastStart) return null;
	const fingers = new Map<string, number>();
	const notes = board.filter((n) => {
		const first = start + Number(shift && n.string >= 4);
		const offset = n.fret - first;
		if (offset < 0 || offset > 4) return false;
		const finger = hand.startsWith('index') ? Math.max(1, offset) : Math.min(4, offset + 1);
		fingers.set(`${n.string}-${n.fret}`, first === 0 ? offset : finger);
		return true;
	});
	return { id: String(start), minFret: start, maxFret: start + 4 + Number(shift), notes, fingers };
}

type Shape = NonNullable<ReturnType<typeof scaleWindow>>;

// Heuristic for an ascending pass, low string first. Penalize reaching outside
// four frets and moving the same finger between different frets in succession.
function effort(shape: Shape, hand: Hand) {
	let cost = hand.endsWith('-shift') ? 1 : 0;
	let previous: BoardNote | undefined;
	let previousFinger = 0;
	for (const n of shape.notes) {
		const finger = shape.fingers.get(`${n.string}-${n.fret}`);
		const first = shape.minFret + Number(hand.endsWith('-shift') && n.string >= 4);
		if (first > 0 && n.fret - first === (hand.startsWith('index') ? 0 : 4)) cost++;
		if (previous && finger && finger === previousFinger && n.fret !== previous.fret) cost += 2;
		previous = n;
		previousFinger = finger ?? 0;
	}
	return cost;
}

export function windowChoices(
	board: readonly BoardNote[],
	degrees: readonly ScaleDegree[],
	tuning: Tuning,
	frets: number,
	start: number
) {
	const seen = new Set<string>();
	return HANDS.flatMap((hand) => {
		const shape = scaleWindow(board, tuning, frets, start, hand);
		if (!shape || !validWindow(shape, degrees, tuning, frets, start, hand)) return [];
		const key = JSON.stringify([...shape.fingers]);
		if (seen.has(key)) return [];
		seen.add(key);
		return [{ hand, shape, cost: effort(shape, hand) }];
	}).sort((a, b) => a.cost - b.cost);
}
