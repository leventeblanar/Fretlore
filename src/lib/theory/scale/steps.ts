/** Building a seven-note scale from its steps: 2-2-1-2-2-2-1 is a major scale on any tonic. */
import { Interval, Note } from 'tonal';
import { chromaticLabel, chromaticName, foldOctave } from '../intervals.ts';
import { boardPositions, pitchClass, type BoardPos } from '../notes.ts';
import { intervalLabel, scaleDegrees, type ScaleDegree } from '../scales.ts';
import type { Tuning } from '../tuning.ts';
import { resolveScale } from './definitions.ts';

/** The running total after each step, from the tonic: [0, 2, 4, 5, 7, 9, 11, 12]. */
export function cumulativeSteps(steps: readonly number[]): number[] {
	const sums = [0];
	for (const step of steps) sums.push((sums.at(-1) ?? 0) + step);
	return sums;
}

/** The steps of a scale, the last one closing the octave: 'major' → [2, 2, 1, 2, 2, 2, 1]. */
export function scaleSteps(scale: string): number[] {
	const at = resolveScale('C', scale).intervals.map((i) => Interval.semitones(i));
	return at.map((from, i) => (at[i + 1] ?? 12) - from);
}

export interface BuiltScale {
	/** The seven notes, spelled one letter each when that stays readable. */
	tones: ScaleDegree[];
	/** Semitones from the tonic to each note, ending with where the last step lands. */
	offsets: number[];
	total: number;
	/** The steps add up to an octave; otherwise it is an experiment, not a scale. */
	closes: boolean;
}

/** Semitones of the major scale's degrees, which interval names are measured from. */
const MAJOR = [0, 2, 4, 5, 7, 9, 11];

/** '3m' for degree 3 and 3 semitones. */
function degreeInterval(degree: number, semitones: number): string {
	const alt = semitones - (MAJOR[degree - 1] ?? 0);
	if (alt > 0) return `${degree}${'A'.repeat(alt)}`;
	if (degree === 1 || degree === 4 || degree === 5)
		return `${degree}${alt === 0 ? 'P' : 'd'.repeat(-alt)}`;
	return `${degree}${alt === 0 ? 'M' : alt === -1 ? 'm' : 'd'.repeat(-alt - 1)}`;
}

/** Stacks seven steps on a tonic. */
export function buildScale(tonic: string, steps: readonly number[]): BuiltScale {
	if (steps.length !== 7) throw new Error(`needs seven steps, got ${steps.length}`);
	const offsets = cumulativeSteps(steps);
	const total = offsets[7] ?? 0;
	const closes = total === 12;
	const lettered = offsets.slice(0, 7).map((semitones, i) => {
		const interval = degreeInterval(i + 1, semitones);
		return {
			degree: i + 1,
			note: Note.transpose(tonic, interval),
			interval: intervalLabel(interval)
		};
	});
	// Steps that miss the octave drift away from their letters: name those by pitch alone.
	const readable = closes || lettered.every((t) => /^[A-G][b#]?$/.test(t.note));
	const accidentals = tonic.includes('b') || tonic === 'F' ? 'flat' : 'sharp';
	const tones = readable
		? lettered
		: offsets.slice(0, 7).map((semitones, i) => ({
				degree: i + 1,
				note: i === 0 ? tonic : chromaticName(pitchClass(tonic) + semitones, accidentals),
				interval: chromaticLabel(semitones)
			}));
	return { tones, offsets, total, closes };
}

/** The first of the given scales that has exactly these steps. */
export function findScaleBySteps(
	steps: readonly number[],
	scales: readonly string[]
): string | null {
	const wanted = steps.join();
	return (
		scales.find(
			(id) => scaleDegrees('C', id).length === steps.length && scaleSteps(id).join() === wanted
		) ?? null
	);
}

/**
 * Where to play the pitches in one place on the neck: the first at its lowest fret, the others
 * on the lowest string within one fret below and three above it. Pitches off the neck are null.
 */
export function pathOnNeck(
	midis: readonly number[],
	tuning: Tuning,
	maxFret: number
): (BoardPos | null)[] {
	const board = boardPositions(tuning, maxFret);
	const places = (midi: number) => board.filter((p) => p.midi === midi);
	const first = places(midis[0] ?? -1).sort((a, b) => a.fret - b.fret)[0];
	if (!first) return midis.map(() => null);
	const low = Math.max(0, first.fret - 1);
	const outside = (p: BoardPos) => Math.max(low - p.fret, p.fret - (low + 4), 0);
	return midis.map(
		(midi, i) =>
			(i === 0
				? first
				: places(midi).sort((a, b) => outside(a) - outside(b) || a.string - b.string)[0]) ?? null
	);
}

/** The lowest MIDI number of a pitch class from `from` up. */
export const midiFrom = (pc: number, from: number): number => from + foldOctave(pc - from);
