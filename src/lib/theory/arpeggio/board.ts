/** The note map (layer 1) and the building blocks of target sequences. */
import { spellAt, toneIndexOf, type ChordSpec } from './chord-source.ts';
import type { InstrumentInfo } from './instrument.ts';
import type { MapNote, PathNote } from './types.ts';

/** Every chord tone on the board between two frets, by string then fret. */
export function noteMap(
	spec: ChordSpec,
	info: InstrumentInfo,
	minFret = 0,
	maxFret = info.instrument.frets
): MapNote[] {
	const out: MapNote[] = [];
	info.opens.forEach((open, string) => {
		for (
			let fret = Math.max(0, minFret);
			fret <= Math.min(maxFret, info.instrument.frets);
			fret++
		) {
			const midi = open + fret;
			const tone = toneIndexOf(spec, midi);
			if (tone >= 0) out.push({ string, fret, midi, pc: midi % 12, tone });
		}
	});
	return out;
}

/** A located chord tone with its Tonal label and spelling. */
export function pathNote(
	spec: ChordSpec,
	info: InstrumentInfo,
	string: number,
	fret: number
): PathNote {
	const midi = (info.opens[string] ?? 0) + fret;
	const tone = toneIndexOf(spec, midi);
	const t = spec.tones[tone];
	if (!t) throw new Error(`not a chord tone: string ${string} fret ${fret}`);
	return { string, fret, midi, pc: midi % 12, tone, label: t.label, name: spellAt(t, midi) };
}

/** The next chord tone above (dir 1) or below (dir -1) a pitch. */
export function nextTone(spec: ChordSpec, midi: number, dir: 1 | -1 = 1): number {
	for (let m = midi + dir; ; m += dir) if (toneIndexOf(spec, m) >= 0) return m;
}

/** `count` consecutive chord tones from `start` upwards (start included). */
export function toneRun(spec: ChordSpec, start: number, count: number): number[] {
	const out = [start];
	while (out.length < count) out.push(nextTone(spec, out.at(-1) ?? start));
	return out;
}

/** Where a pitch can be played, optionally only on some strings and frets. */
export function locations(
	spec: ChordSpec,
	info: InstrumentInfo,
	midi: number,
	keep: (string: number, fret: number) => boolean = () => true
): PathNote[] {
	const out: PathNote[] = [];
	info.opens.forEach((open, string) => {
		const fret = midi - open;
		if (fret >= 0 && fret <= info.instrument.frets && keep(string, fret))
			out.push(pathNote(spec, info, string, fret));
	});
	return out;
}

/**
 * The chord-tone pitches a window offers, as one run without gaps: every pitch in the
 * core frets, gaps filled from the reach frets, then the longest run of consecutive chord
 * tones. Returns the run and whether anything was cut off.
 */
export function windowRun(
	spec: ChordSpec,
	info: InstrumentInfo,
	strings: readonly number[],
	core: [number, number],
	reach: [number, number]
): { pitches: number[]; truncated: boolean } {
	const inRange = (r: [number, number]) => (s: number, f: number) =>
		strings.includes(s) && f >= r[0] && f <= r[1];
	const pitchesIn = (r: [number, number]) =>
		new Set(
			noteMap(spec, info, r[0], r[1])
				.filter((n) => inRange(r)(n.string, n.fret))
				.map((n) => n.midi)
		);
	const coreSet = pitchesIn(core);
	const reachSet = pitchesIn(reach);
	if (!coreSet.size) return { pitches: [], truncated: false };
	const lo = Math.min(...coreSet);
	const hi = Math.max(...coreSet);
	const runs: number[][] = [];
	let run: number[] = [];
	let truncated = false;
	for (let m = lo; m <= hi; m = nextTone(spec, m)) {
		if (coreSet.has(m) || reachSet.has(m)) run.push(m);
		else {
			truncated = true;
			if (run.length) runs.push(run);
			run = [];
		}
	}
	if (run.length) runs.push(run);
	const best = runs.reduce((a, b) => (b.length > a.length ? b : a), [] as number[]);
	return { pitches: best, truncated };
}
