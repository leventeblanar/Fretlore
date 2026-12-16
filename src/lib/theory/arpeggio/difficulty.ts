import type { HandProfile } from './ergonomics.ts';
import { spanMm, type InstrumentInfo } from './instrument.ts';
import type { Difficulty, DifficultyFeatures, Family, Fingering } from './types.ts';

/** True if the note is played by a finger stretched out of its hand position. */
export function isStretched(n: { finger: number; fret: number; hand: number | null }): boolean {
	if (n.finger === 0 || n.hand === null) return false;
	return (n.finger === 1 && n.fret < n.hand) || (n.finger === 4 && n.fret > n.hand + 3);
}

/** Measurable features of a fingering. */
export function features(
	f: Fingering,
	info: InstrumentInfo,
	family: Family,
	octaves: number
): DifficultyFeatures {
	const fretted = f.notes.filter((n) => n.fret > 0);
	const frets = fretted.map((n) => n.fret);
	let handFrets = 0;
	let physicalSpanMm = 0;
	const hands = new Map<number, number[]>();
	for (const n of fretted)
		if (n.hand !== null) hands.set(n.hand, [...(hands.get(n.hand) ?? []), n.fret]);
	for (const [hand, fs] of hands) {
		const from = Math.min(hand, ...fs);
		const to = Math.max(hand + 3, ...fs);
		handFrets = Math.max(handFrets, to - from + 1);
		physicalSpanMm = Math.max(physicalSpanMm, spanMm(from, to, info.instrument.scaleLengthMm));
	}
	let stringSkips = 0;
	f.notes.forEach((n, i) => {
		const prev = f.notes[i - 1];
		if (prev && Math.abs((info.rank[n.string] ?? 0) - (info.rank[prev.string] ?? 0)) > 1)
			stringSkips++;
	});
	return {
		notes: f.notes.length,
		fretSpan: frets.length ? Math.max(...frets) - Math.min(...frets) : 0,
		handFrets,
		physicalSpanMm: Math.round(physicalSpanMm),
		stretches: f.notes.filter(isStretched).length,
		shifts: f.shifts.length,
		maxShift: Math.max(0, ...f.shifts.map((s) => Math.abs(s.to - s.from))),
		rolls: f.notes.filter((n) => n.event === 'roll').length,
		stringSkips,
		pinkyNotes: f.notes.filter((n) => n.finger === 4).length,
		openStrings: f.notes.filter((n) => n.fret === 0).length,
		octaves,
		sweepStrings: family === 'sweep' ? new Set(f.notes.map((n) => n.string)).size : 0
	};
}

/**
 * Level from the features, first matching rule from the top. Octave counts only rate the
 * octave families: a window family's range comes from the window, not from the player.
 */
export function classify(
	x: DifficultyFeatures,
	family: Family,
	profile: HandProfile
): Difficulty['level'] {
	const octaveFamily = family === 'compact' || family === 'multi-octave';
	const oct = octaveFamily ? x.octaves : 1;
	const sweep = family === 'sweep';
	if (oct >= 3 || x.shifts >= 3 || x.maxShift >= 7 || x.physicalSpanMm > profile.maxSpanMm)
		return 5;
	if (
		(x.shifts >= 1 && oct >= 2) ||
		x.sweepStrings >= 5 ||
		x.stretches >= 2 ||
		(!sweep && x.rolls >= 4) ||
		x.stringSkips >= 2
	)
		return 4;
	if (
		oct === 2 ||
		x.shifts >= 1 ||
		x.stretches === 1 ||
		sweep ||
		x.rolls >= 3 ||
		x.fretSpan >= 5 ||
		x.stringSkips === 1
	)
		return 3;
	if (x.pinkyNotes > 0 || x.fretSpan === 4 || x.rolls >= 1) return 2;
	return 1;
}

export function difficulty(
	f: Fingering,
	info: InstrumentInfo,
	family: Family,
	octaves: number,
	profile: HandProfile
): Difficulty {
	const x = features(f, info, family, octaves);
	return { level: classify(x, family, profile), features: x };
}
