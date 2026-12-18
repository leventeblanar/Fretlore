import { pitchClass } from '../notes.ts';
import type { BoardNote, ScaleDegree } from '../scales.ts';
import { openMidi, sameTuning, STANDARD, type Tuning } from '../tuning.ts';
import type { Hand } from './windows.ts';

interface WindowShape {
	minFret: number;
	maxFret: number;
	notes: readonly BoardNote[];
	fingers: ReadonlyMap<string, number>;
}

/** Rebuild the expected coordinates from the open pitches, independently of the board filter. */
export function validWindow(
	shape: WindowShape,
	degrees: readonly ScaleDegree[],
	tuning: Tuning,
	frets: number,
	start: number,
	hand: Hand
) {
	const shifted = hand.endsWith('-shift');
	const opens = openMidi(tuning);
	if (shifted && !sameTuning(tuning, STANDARD)) return false;
	if (
		!Number.isInteger(start) ||
		start < 0 ||
		shape.minFret !== start ||
		shape.maxFret !== start + 4 + Number(shifted) ||
		shape.maxFret > frets
	)
		return false;
	const byPitch = new Map(degrees.map((d) => [pitchClass(d.note), d]));
	const points = new Map(shape.notes.map((n) => [`${n.string}-${n.fret}`, n]));
	if (!points.size || points.size !== shape.notes.length || shape.fingers.size !== points.size)
		return false;
	for (const [string, open] of opens.entries()) {
		const first = start + Number(shifted && string >= opens.length - 2);
		const digits =
			first === 0 ? [0, 1, 2, 3, 4] : hand.startsWith('little') ? [1, 2, 3, 4, 4] : [1, 1, 2, 3, 4];
		for (const [offset, digit] of digits.entries()) {
			const fret = first + offset;
			const midi = open + fret;
			const degree = byPitch.get(midi % 12);
			if (!degree) continue;
			const key = `${string}-${fret}`;
			const n = points.get(key);
			if (
				!n ||
				n.midi !== midi ||
				n.pc !== midi % 12 ||
				n.degree !== degree.degree ||
				n.name !== degree.note ||
				n.interval !== degree.interval ||
				shape.fingers.get(key) !== digit
			)
				return false;
			points.delete(key);
		}
	}
	return points.size === 0;
}
