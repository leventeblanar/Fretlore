/**
 * Independent check of a generated pattern. Everything is recomputed from the raw string
 * and fret numbers, the tuning and Tonal; no field the generator filled in is trusted.
 */
import { ChordType, Interval, Note } from 'tonal';
import { PROFILES, type HandProfile } from './ergonomics.ts';
import { spanMm, type Instrument } from './instrument.ts';
import type { ArpeggioPattern, Fingering } from './types.ts';

export type ViolationCode =
	| 'bad-string'
	| 'bad-fret'
	| 'pitch-mismatch'
	| 'not-chord-tone'
	| 'label-mismatch'
	| 'not-monotonic'
	| 'skipped-tone'
	| 'wrong-start'
	| 'wrong-range'
	| 'duplicate-pitch'
	| 'finger-range'
	| 'finger-position'
	| 'finger-order'
	| 'illegal-roll'
	| 'span'
	| 'shift-budget'
	| 'family-shape'
	| 'direction-mismatch';

export interface Violation {
	code: ViolationCode;
	direction?: 'up' | 'down';
	at?: number;
	detail?: string;
}

const pcOf = (midi: number) => ((midi % 12) + 12) % 12;

/** What Tonal says the chord is: pitch class → interval label and spelled name. */
function tonalTones(type: string, root: string) {
	const t = ChordType.get(type === 'maj' ? 'M' : type);
	if (t.empty) throw new Error(`unknown chord type ${type}`);
	const byPc = new Map<number, { name: string; num: number; alt: number; semis: number }>();
	for (const interval of t.intervals) {
		const name = Note.transpose(root, interval);
		const iv = Interval.get(interval);
		byPc.set(Note.chroma(name) ?? -1, {
			name: Note.pitchClass(name),
			num: iv.num ?? 0,
			alt: iv.alt ?? 0,
			semis: (((iv.semitones ?? 0) % 12) + 12) % 12
		});
	}
	return byPc;
}

function labelOf(num: number, alt: number): string {
	return (alt < 0 ? 'b'.repeat(-alt) : '#'.repeat(alt)) + String(num);
}

function shiftBudget(p: ArpeggioPattern, strings: number): number {
	return p.family === 'two-string' ? strings : 0;
}

function checkFingering(
	p: ArpeggioPattern,
	f: Fingering,
	instrument: Instrument,
	profile: HandProfile,
	out: Violation[]
) {
	const dir = f.direction;
	const opens = instrument.tuning.strings.map((s) => Note.midi(s) ?? Number.NaN);
	const rank = opens.map((o) => opens.filter((x) => x < o).length);
	const tones = tonalTones(p.chord.id, p.chord.root);
	const sortedPcs = [...tones.entries()].sort((a, b) => a[1].semis - b[1].semis).map(([pc]) => pc);
	const add = (code: ViolationCode, at?: number, detail?: string) =>
		out.push({
			code,
			direction: dir,
			...(at === undefined ? {} : { at }),
			...(detail ? { detail } : {})
		});

	const fingered = p.family !== 'tapping';
	const seen = new Set<number>();
	f.notes.forEach((n, i) => {
		if (!Number.isInteger(n.string) || n.string < 0 || n.string >= opens.length)
			add('bad-string', i);
		if (!Number.isInteger(n.fret) || n.fret < 0 || n.fret > instrument.frets) add('bad-fret', i);
		const midi = (opens[n.string] ?? Number.NaN) + n.fret;
		if (midi !== n.midi) add('pitch-mismatch', i, `${n.midi} ≠ ${midi}`);
		const tone = tones.get(pcOf(midi));
		if (!tone) add('not-chord-tone', i);
		else {
			const name = n.name.replace(/-?\d+$/, '');
			if (
				name !== tone.name ||
				n.label !== labelOf(tone.num, tone.alt) ||
				Note.midi(n.name) !== midi
			)
				add('label-mismatch', i, `${n.name} ${n.label}`);
		}
		if (seen.has(midi)) add('duplicate-pitch', i);
		seen.add(midi);

		// Fingers (tapping patterns have none: every note is finger 0, no hand position).
		if (!fingered) {
			if (n.finger !== 0 || n.hand !== null) add('finger-range', i);
		} else if (n.fret === 0 ? n.finger !== 0 : n.finger < 1 || n.finger > 4) add('finger-range', i);
		else if (n.fret > 0) {
			const h = n.hand ?? Number.NaN;
			const home = h + n.finger - 1;
			const lowOk = n.finger === 1 && n.fret < h && h - n.fret <= profile.stretch;
			const highOk = n.finger === 4 && n.fret > h + 3 && n.fret - h - 3 <= profile.stretch;
			if (n.fret !== home && !lowOk && !highOk) add('finger-position', i);
		}

		const prev = f.notes[i - 1];
		if (!prev) return;
		const pm = (opens[prev.string] ?? 0) + prev.fret;
		if (dir === 'up' ? midi <= pm : midi >= pm) add('not-monotonic', i);
		// Adjacent chord tones only: the next tone of the cycle, at the nearest such pitch.
		const pi = sortedPcs.indexOf(pcOf(pm));
		const want = sortedPcs[(pi + (dir === 'up' ? 1 : sortedPcs.length - 1)) % sortedPcs.length];
		const gap = Math.abs(midi - pm);
		if (pcOf(midi) !== want || gap > 12) add('skipped-tone', i);
		if (
			dir === 'up'
				? (rank[n.string] ?? 0) < (rank[prev.string] ?? 0)
				: (rank[n.string] ?? 0) > (rank[prev.string] ?? 0)
		)
			add('family-shape', i, 'string order');
		if (fingered && n.fret > 0 && prev.fret > 0 && n.hand === prev.hand) {
			if (
				n.string === prev.string &&
				Math.sign(n.fret - prev.fret) !== Math.sign(n.finger - prev.finger)
			)
				add('finger-order', i);
			if (n.string !== prev.string && n.finger === prev.finger) {
				const adjacent = Math.abs((rank[n.string] ?? 0) - (rank[prev.string] ?? 0)) === 1;
				if (n.fret !== prev.fret || (!adjacent && n.finger !== 1)) add('illegal-roll', i);
			}
		}
	});

	// Hand positions: span per position.
	const hands = new Map<number, number[]>();
	for (const n of f.notes)
		if (n.fret > 0 && n.hand !== null) hands.set(n.hand, [...(hands.get(n.hand) ?? []), n.fret]);
	for (const [hand, fs] of hands) {
		const from = Math.min(hand, ...fs);
		const to = Math.max(hand + 3, ...fs);
		if (
			to - from + 1 > profile.maxHandFrets ||
			spanMm(from, to, instrument.scaleLengthMm) > profile.maxSpanMm
		)
			add('span', undefined, `hand ${hand}`);
	}
	let shifts = 0;
	let last: number | null = null;
	for (const n of f.notes) {
		if (n.fret === 0 || n.hand === null) continue;
		if (last !== null && n.hand !== last) {
			shifts++;
			if (Math.abs(n.hand - last) > profile.maxShift)
				add('shift-budget', undefined, 'shift too long');
		}
		last = n.hand;
	}
	if (shifts > shiftBudget(p, opens.length) || shifts !== f.shifts.length)
		add('shift-budget', undefined, `${shifts} shifts`);

	// Start and range.
	const first = f.notes[0];
	const lastNote = f.notes.at(-1);
	if (first && lastNote) {
		const startPc = dir === 'up' ? pcOf(first.midi) : pcOf(lastNote.midi);
		if (startPc !== sortedPcs[p.inversion]) add('wrong-start');
		if (p.family === 'tapping') {
			// Every chord tone once, within an octave.
			const expected = sortedPcs.length;
			if (f.notes.length !== expected || Math.abs(lastNote.midi - first.midi) >= 12)
				add('wrong-range', undefined, `${f.notes.length} notes`);
		}
	}

	// Family rules.
	const runs: { s: number; count: number }[] = [];
	for (const n of f.notes) {
		const r = runs.at(-1);
		if (r && r.s === n.string) r.count++;
		else runs.push({ s: n.string, count: 1 });
	}
	if (p.family === 'tapping' && runs.length !== 1)
		add('family-shape', undefined, 'tapping on one string');
	if (p.family === 'two-string') {
		if (runs.length !== opens.length) add('family-shape', undefined, 'two-string strings');
		runs.forEach((r, i) => {
			const prev = runs[i - 1];
			if (prev && Math.abs((rank[r.s] ?? 0) - (rank[prev.s] ?? 0)) !== 1)
				add('family-shape', undefined, 'two-string skips');
			if (r.count > 2) add('family-shape', undefined, 'two-string string');
		});
	}
}

/** Every rule a pattern breaks; [] if it is valid. */
export function validatePattern(p: ArpeggioPattern, instrument: Instrument): Violation[] {
	const profile = PROFILES[p.profile];
	const out: Violation[] = [];
	if (p.up.direction !== 'up' || p.down.direction !== 'down')
		out.push({ code: 'direction-mismatch' });
	checkFingering(p, p.up, instrument, profile, out);
	checkFingering(p, p.down, instrument, profile, out);
	const up = p.up.notes.map((n) => `${n.string}:${n.fret}`).join(' ');
	const down = [...p.down.notes]
		.reverse()
		.map((n) => `${n.string}:${n.fret}`)
		.join(' ');
	if (up !== down) out.push({ code: 'direction-mismatch', detail: 'down is not up reversed' });
	return out;
}
