import { ChordType, Interval, Note } from 'tonal';
import { pitchClass, type PitchClass } from '../notes.ts';
import { intervalLabel } from '../scales.ts';

/** One chord tone, as Tonal defines and spells it. */
export interface ChordToneSpec {
	/** Tonal interval as defined by the chord type: '3M', '9M', '10m'. */
	interval: string;
	/** Folded into the first octave: '9M' → '2M'. Sets the order inside the arpeggio. */
	folded: string;
	/** Semitones above the root after folding, 0–11. */
	semitones: number;
	/** Guitarist label of the original interval: 'b3', '9'. */
	label: string;
	pc: PitchClass;
	/** Spelled from the root by Tonal: 'Bbb' in Cdim7. */
	name: string;
}

export interface ChordSpec {
	/** Stable id: the Tonal alias used in URLs ('maj7', 'm7b5', '7#5sus4'). */
	id: string;
	/** Tonal type name, '' for the types Tonal leaves unnamed. */
	tonalName: string;
	root: string;
	/** 'Cmaj7'. */
	symbol: string;
	/** In arpeggio order: by folded semitones, the root first. */
	tones: ChordToneSpec[];
	/** Smallest transposition (semitones) that maps the chord onto itself: dim7 → 3, aug → 4. */
	symmetric: number | null;
}

export interface ArpeggioChordType {
	id: string;
	tonalName: string;
	aliases: readonly string[];
	intervals: readonly string[];
	size: 3 | 4;
}

/** Tonal's first alias, with Tonal's 'M' (major triad) written as 'maj' like the rest of the app. */
function typeId(aliases: readonly string[], name: string): string {
	const first = aliases[0] ?? name;
	return first === 'M' ? 'maj' : first;
}

let catalogue: ArpeggioChordType[] | null = null;

/**
 * Every three- and four-note chord type in Tonal, sorted by size, then by Tonal's
 * pitch-class set number, then by id, so the order never depends on Tonal's list order.
 */
export function arpeggioChordTypes(): readonly ArpeggioChordType[] {
	catalogue ??= ChordType.all()
		.filter((t) => t.intervals.length === 3 || t.intervals.length === 4)
		.map((t) => ({
			id: typeId(t.aliases, t.name),
			tonalName: t.name,
			aliases: t.aliases,
			intervals: t.intervals,
			size: t.intervals.length as 3 | 4,
			setNum: t.setNum
		}))
		.sort((a, b) => a.size - b.size || a.setNum - b.setNum || (a.id < b.id ? -1 : 1))
		.map((t) => ({
			id: t.id,
			tonalName: t.tonalName,
			aliases: t.aliases,
			intervals: t.intervals,
			size: t.size
		}));
	return catalogue;
}

/** The chord type for an id or any Tonal alias/name; undefined if unknown or not 3–4 notes. */
export function findChordType(idOrAlias: string): ArpeggioChordType | undefined {
	const all = arpeggioChordTypes();
	const key = idOrAlias === 'M' ? 'maj' : idOrAlias;
	return (
		all.find((t) => t.id === key) ??
		all.find((t) => t.aliases.includes(idOrAlias) || (t.tonalName && t.tonalName === idOrAlias))
	);
}

/** Smallest transposition 1–11 that maps the pitch-class set onto itself, or null. */
export function symmetryPeriod(semitones: readonly number[]): number | null {
	const set = new Set(semitones);
	for (let p = 1; p < 12; p++) {
		if (12 % p !== 0) continue;
		if (semitones.every((s) => set.has((s + p) % 12))) return p;
	}
	return null;
}

/** Folded tones of a chord type on a root (spelled: 'C', 'F#', 'Bb'). */
export function chordSpec(root: string, type: string): ChordSpec {
	const t = findChordType(type);
	if (!t) throw new Error(`unknown 3- or 4-note chord type: ${type}`);
	if (Note.get(root).empty) throw new Error(`unknown root: ${root}`);
	const tones = t.intervals.map((interval) => {
		const folded = Interval.simplify(interval);
		const semitones = (((Interval.semitones(interval) ?? 0) % 12) + 12) % 12;
		const name = Note.transpose(root, interval);
		return {
			interval,
			folded,
			semitones,
			label: intervalLabel(interval, true),
			pc: pitchClass(name),
			name: Note.pitchClass(name)
		};
	});
	tones.sort((a, b) => a.semitones - b.semitones);
	if (new Set(tones.map((x) => x.semitones)).size !== tones.length)
		throw new Error(`chord type ${type} folds two tones onto one pitch class`);
	return {
		id: t.id,
		tonalName: t.tonalName,
		root,
		symbol: `${root}${t.id === 'maj' ? '' : t.id}`,
		tones,
		symmetric: symmetryPeriod(tones.map((x) => x.semitones))
	};
}

/** Semitone steps between consecutive tones, cyclic: maj7 → [4, 3, 4, 1]. */
export function steps(spec: ChordSpec): number[] {
	return spec.tones.map((tone, i) => {
		const next = spec.tones[(i + 1) % spec.tones.length] ?? tone;
		return (next.semitones - tone.semitones + 12) % 12 || 12;
	});
}

/**
 * Inversions that give a different interval sequence. Symmetric chords repeat:
 * dim7 has one (0), aug one (0), maj7 four (0–3).
 */
export function distinctInversions(spec: ChordSpec): number[] {
	const s = steps(spec);
	const seen = new Set<string>();
	const out: number[] = [];
	s.forEach((_, j) => {
		const key = [...s.slice(j), ...s.slice(0, j)].join(',');
		if (seen.has(key)) return;
		seen.add(key);
		out.push(j);
	});
	return out;
}

/** Index of the chord tone a MIDI pitch plays, or -1. */
export function toneIndexOf(spec: ChordSpec, midi: number): number {
	return spec.tones.findIndex((t) => t.pc === ((midi % 12) + 12) % 12);
}

/** Spelled note with octave for a pitch played as tone `tone`: 'Bbb3' for MIDI 57 in Cdim7. */
export function spellAt(tone: ChordToneSpec, midi: number): string {
	const base = Math.floor(midi / 12) - 1;
	for (const octave of [base, base + 1, base - 1]) {
		const name = `${tone.name}${octave}`;
		if (Note.midi(name) === midi) return name;
	}
	throw new Error(`cannot spell ${tone.name} at ${midi}`);
}
