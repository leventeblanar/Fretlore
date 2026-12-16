import { describe, expect, it } from 'vitest';
import { ChordType } from 'tonal';
import { locations, noteMap, pathNote, windowRun } from './board.ts';
import {
	arpeggioChordTypes,
	chordSpec,
	distinctInversions,
	findChordType,
	spellAt
} from './chord-source.ts';
import { PROFILES } from './ergonomics.ts';
import { analyzeInstrument, GUITAR, spanMm, type Instrument } from './instrument.ts';
import { search } from './search.ts';
import { generateArpeggios, validatePattern, type ArpeggioPattern } from './index.ts';

const path = (p: ArpeggioPattern | undefined) =>
	p?.up.notes.map((n) => `${n.string}:${n.fret}`).join(' ');
const fingers = (p: ArpeggioPattern | undefined) => p?.up.notes.map((n) => n.finger).join('');
const find = (root: string, type: string, id: string, req: object = {}) =>
	generateArpeggios({ root, type, ...req }).patterns.find((p) => p.id === id);

describe('chord source', () => {
	it('lists exactly the three- and four-note Tonal chord types, in a fixed order', () => {
		const all = arpeggioChordTypes();
		const tonal = ChordType.all().filter(
			(t) => t.intervals.length === 3 || t.intervals.length === 4
		);
		expect(all).toHaveLength(tonal.length);
		expect(all.filter((t) => t.size === 3)).toHaveLength(
			tonal.filter((t) => t.intervals.length === 3).length
		);
		expect(new Set(all.map((t) => t.id)).size).toBe(all.length);
		expect(all[0]?.size).toBe(3);
		expect(all.at(-1)?.size).toBe(4);
	});

	it('knows the app ids and Tonal aliases', () => {
		expect(findChordType('maj')?.tonalName).toBe('major');
		expect(findChordType('M')?.id).toBe('maj');
		expect(findChordType('half-diminished')?.id).toBe('m7b5');
		expect(findChordType('ø')?.id).toBe('m7b5');
		expect(findChordType('maj9')).toBeUndefined();
	});

	it('folds compound intervals for the order and keeps them in the label', () => {
		const add9 = chordSpec('C', 'Madd9');
		expect(add9.tones.map((t) => t.label)).toEqual(['1', '9', '3', '5']);
		expect(add9.tones.map((t) => t.folded)).toEqual(['1P', '2M', '3M', '5P']);
		expect(chordSpec('C', 'quartal').tones.map((t) => t.label)).toEqual(['1', 'b10', '4', 'b7']);
	});

	it('spells with Tonal, not from pitch classes', () => {
		expect(chordSpec('C', 'dim7').tones.map((t) => t.name)).toEqual(['C', 'Eb', 'Gb', 'Bbb']);
		expect(chordSpec('E', '7').tones.map((t) => t.name)).toEqual(['E', 'G#', 'B', 'D']);
		expect(chordSpec('Bb', 'maj7').symbol).toBe('Bbmaj7');
		const bbb = chordSpec('C', 'dim7').tones[3];
		expect(bbb && spellAt(bbb, 57)).toBe('Bbb3');
	});

	it('finds symmetric chords and merges their repeating inversions', () => {
		expect(chordSpec('B', 'dim7').symmetric).toBe(3);
		expect(chordSpec('C', 'aug').symmetric).toBe(4);
		expect(chordSpec('C', 'maj7').symmetric).toBeNull();
		expect(distinctInversions(chordSpec('B', 'dim7'))).toEqual([0]);
		expect(distinctInversions(chordSpec('C', 'aug'))).toEqual([0]);
		expect(distinctInversions(chordSpec('C', 'maj7'))).toEqual([0, 1, 2, 3]);
	});

	it('never folds two tones of a Tonal type onto one pitch class', () => {
		for (const t of arpeggioChordTypes()) expect(() => chordSpec('C', t.id)).not.toThrow();
	});
});

describe('instrument', () => {
	it('rejects what it cannot play', () => {
		const bad =
			(strings: string[], frets = 24) =>
			() =>
				analyzeInstrument({ tuning: { name: 'x', strings }, frets, scaleLengthMm: 648 });
		expect(bad(['E2', 'A2'])).toThrow();
		expect(bad(['E2', 'A2', 'H9'])).toThrow();
		expect(bad(['E2', 'E2', 'A2'])).toThrow();
		expect(bad(['E2', 'A2', 'D3'], 5)).toThrow();
	});

	it('orders strings by pitch, also for re-entrant tunings', () => {
		const uke = analyzeInstrument({
			tuning: { name: 'uke', strings: ['G4', 'C4', 'E4', 'A4'] },
			frets: 15,
			scaleLengthMm: 330
		});
		expect(uke.order).toEqual([1, 2, 0, 3]);
		expect(uke.standardBase).toBeNull();
		expect(analyzeInstrument(GUITAR).standardBase).toBe(0);
		const seven = analyzeInstrument({
			...GUITAR,
			tuning: { name: '7', strings: ['B1', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'] }
		});
		expect(seven.standardBase).toBe(1);
	});

	it('measures the hand span on the real fret spacing', () => {
		expect(spanMm(1, 4, 648)).toBeCloseTo(133.7, 1);
		expect(spanMm(12, 15, 648)).toBeLessThan(75);
	});
});

describe('note map and runs', () => {
	const info = analyzeInstrument(GUITAR);
	const c = chordSpec('C', 'maj');

	it('maps every chord tone with its real pitch', () => {
		const map = noteMap(c, info);
		expect(map.every((n) => n.midi === (info.opens[n.string] ?? 0) + n.fret)).toBe(true);
		expect(map.every((n) => [0, 4, 7].includes(n.pc))).toBe(true);
		// 3 tones × 2 octaves per string on 24 frets, plus the fret-24 duplicates.
		expect(map.length).toBeGreaterThan(36);
	});

	it('takes a window as one gap-free run and flags what it cuts', () => {
		const run = windowRun(c, info, [0, 1, 2, 3, 4, 5], [2, 5], [1, 6]);
		expect(run.truncated).toBe(false);
		expect(run.pitches[0]).toBe(43); // G2 on the low E's 3rd fret
		const sparse = windowRun(chordSpec('C', 'quartal'), info, [0, 1], [0, 1], [0, 1]);
		expect(sparse.pitches.length).toBeLessThanOrEqual(2);
	});
});

describe('search hard rules', () => {
	const info = analyzeInstrument(GUITAR);
	const c = chordSpec('C', 'maj');
	const run = (notes: [number, number][], direction: 'up' | 'down' = 'up', maxShifts = 0) =>
		search({
			info,
			profile: PROFILES.standard,
			direction,
			choices: notes.map(([s, f]) => [pathNote(c, info, s, f)]),
			maxShifts
		});

	it('never goes back to a lower string on the way up', () => {
		// C3 on the A string, then E3 on the low E string: back down a string.
		expect(
			run([
				[1, 3],
				[0, 12]
			])
		).toEqual([]);
		expect(
			run(
				[
					[1, 3],
					[0, 3]
				],
				'down'
			)
		).toHaveLength(1);
	});

	it('rolls one finger across adjacent strings at one fret', () => {
		const [f] = run([
			[0, 3],
			[1, 3]
		]);
		expect(f?.notes.map((n) => n.finger)).toEqual([f?.notes[0]?.finger, f?.notes[0]?.finger]);
		expect(f?.notes[1]?.event).toBe('roll');
	});

	it('needs a shift beyond one hand position, and only if allowed', () => {
		expect(
			run([
				[1, 3],
				[1, 7],
				[1, 10]
			])
		).toEqual([]);
		const [f] = run(
			[
				[1, 3],
				[1, 7],
				[1, 10]
			],
			'up',
			1
		);
		expect(f?.shifts).toHaveLength(1);
	});

	it('keeps fingers in fret order on one string', () => {
		const [f] = run([
			[1, 3],
			[1, 7]
		]);
		const [a, b] = f?.notes ?? [];
		expect((a?.finger ?? 0) < (b?.finger ?? 0)).toBe(true);
	});

	it('returns nothing when a note has nowhere to go', () => {
		expect(
			search({ info, profile: PROFILES.standard, direction: 'up', choices: [[], []], maxShifts: 0 })
		).toEqual([]);
	});

	it('finds the open strings', () => {
		const opens = locations(c, info, 55, (_, f) => f === 0); // G3: the open G string
		expect(opens.map((n) => n.string)).toEqual([3]);
	});
});

describe('families (standard guitar)', () => {
	it('puts the five CAGED shapes of C major where guitarists play them', () => {
		const all = generateArpeggios({ root: 'C', type: 'maj', families: ['caged'] }).patterns;
		expect(all.map((p) => [p.id, p.minFret, p.maxFret])).toEqual([
			['caged-C', 0, 3],
			['caged-A', 2, 5],
			['caged-G', 5, 8],
			['caged-E', 7, 10],
			['caged-D', 8, 12]
		]);
		// The A shape: x-3-5-5-5-3 with the low G and the E on the D string's 2nd fret.
		expect(path(all[1])).toBe('0:3 1:3 2:2 2:5 3:5 4:5 5:3');
		// The open C shape.
		expect(path(all[0])).toBe('0:0 0:3 1:3 2:2 3:0 4:1 5:0 5:3');
	});

	it('plays the G major E shape as the familiar box at the 3rd fret', () => {
		const e = find('G', 'maj', 'caged-E');
		expect(path(e)).toBe('0:3 1:2 1:5 2:5 3:4 4:3 5:3');
		expect(e?.difficulty.level).toBeLessThanOrEqual(2);
	});

	it('keeps the position ids of the old arpeggio positions', () => {
		const pos = generateArpeggios({ root: 'C', type: 'maj', families: ['position'] }).patterns;
		expect(pos.map((p) => [p.id, p.name])).toEqual([
			['1', { kind: 'from', interval: 1 }],
			['2', { kind: 'from', interval: 3 }],
			['3', { kind: 'from', interval: 5 }]
		]);
		expect(path(pos[1])).toBe('0:0 0:3 1:3 2:2 3:0 4:1 5:0 5:3');
	});

	it('gives a compact one-octave shape from the A string in one hand position', () => {
		const p = find('C', 'maj', 'compact-s1-i0-o1');
		expect(path(p)).toBe('1:3 2:2 3:0 3:5');
		expect(p?.up.shifts).toEqual([]);
		expect(p?.difficulty.level).toBeLessThanOrEqual(2);
	});

	it('climbs three octaves with shifts', () => {
		const p = find('C', 'maj', 'multi-octave-s0-i0-o3');
		expect(p?.up.notes).toHaveLength(10);
		expect(p?.up.shifts.length).toBeGreaterThan(0);
		expect(p?.difficulty.level).toBe(5);
	});

	it('sweeps A minor over the top three strings in every inversion, one note per string', () => {
		const am = generateArpeggios({
			root: 'A',
			type: 'm',
			families: ['sweep'],
			allowOpen: false
		}).patterns;
		const top3 = am.filter((p) => p.id.startsWith('sweep-s3-3-'));
		expect(top3.map((p) => p.inversion)).toEqual([0, 1, 2]);
		for (const p of top3) {
			const strings = p.up.notes.map((n) => n.string);
			expect(strings.slice(0, 3)).toEqual([3, 4, 5]);
		}
		// The finishing A on the top string would need a second stretch, so the sweep stops at E.
		expect(path(top3[0])).toBe('3:14 4:13 5:12');
		expect(fingers(top3[0])).toBe('321');
	});

	it('gives the diminished seventh one compact shape per string, repeating every three frets', () => {
		const dim = generateArpeggios({ root: 'B', type: 'dim7', families: ['compact'] }).patterns;
		expect(new Set(dim.map((p) => p.inversion))).toEqual(new Set([0]));
	});

	it('reports what does not fit instead of forcing it', () => {
		const r = generateArpeggios({ root: 'C', type: 'maj', families: ['compact'] });
		expect(r.unavailable.some((u) => u.reason === 'no-compact-fit')).toBe(true);
	});

	it('has no CAGED shapes off standard tuning', () => {
		const dadgad: Instrument = {
			...GUITAR,
			tuning: { name: 'DADGAD', strings: ['D2', 'A2', 'D3', 'G3', 'A3', 'D4'] }
		};
		const r = generateArpeggios({
			root: 'D',
			type: 'maj',
			instrument: dadgad,
			families: ['caged']
		});
		expect(r.patterns).toEqual([]);
		expect(r.unavailable[0]?.reason).toBe('tuning-not-standard');
	});

	it('fingers the descending route separately over the same notes', () => {
		const p = find('C', 'maj', 'multi-octave-s0-i0-o3');
		expect(p?.down.notes.map((n) => `${n.string}:${n.fret}`)).toEqual(
			[...(p?.up.notes ?? [])].reverse().map((n) => `${n.string}:${n.fret}`)
		);
	});

	it('lets the hand profile change what fits', () => {
		const small = generateArpeggios({ root: 'C', type: 'maj7', profile: 'small' }).patterns.length;
		const large = generateArpeggios({ root: 'C', type: 'maj7', profile: 'large' }).patterns.length;
		expect(large).toBeGreaterThanOrEqual(small);
	});
});

describe('validator', () => {
	const base = find('C', 'maj', 'compact-s1-i0-o1') as ArpeggioPattern;
	const clone = (): ArpeggioPattern => structuredClone(base);
	const codes = (p: ArpeggioPattern) => new Set(validatePattern(p, GUITAR).map((v) => v.code));

	it('accepts the generated pattern', () => {
		expect(validatePattern(base, GUITAR)).toEqual([]);
	});

	it.each([
		[
			'pitch-mismatch',
			(p: ArpeggioPattern) => void ((p.up.notes[1] as { fret: number }).fret += 1)
		],
		['bad-string', (p: ArpeggioPattern) => void ((p.up.notes[1] as { string: number }).string = 9)],
		['bad-fret', (p: ArpeggioPattern) => void ((p.up.notes[1] as { fret: number }).fret = 99)],
		[
			'label-mismatch',
			(p: ArpeggioPattern) => void ((p.up.notes[1] as { label: string }).label = '5')
		],
		[
			'label-mismatch',
			(p: ArpeggioPattern) => void ((p.up.notes[1] as { name: string }).name = 'Fb3')
		],
		['skipped-tone', (p: ArpeggioPattern) => void p.up.notes.splice(1, 1)],
		['wrong-range', (p: ArpeggioPattern) => void p.up.notes.pop()],
		[
			'finger-position',
			(p: ArpeggioPattern) => void ((p.up.notes[0] as { finger: number }).finger = 4)
		],
		[
			'finger-range',
			(p: ArpeggioPattern) => void ((p.up.notes[2] as { finger: number }).finger = 2)
		],
		['direction-mismatch', (p: ArpeggioPattern) => void p.down.notes.reverse()],
		['wrong-start', (p: ArpeggioPattern) => void (p.inversion = 1)],
		['not-monotonic', (p: ArpeggioPattern) => void p.up.notes.reverse()]
	])('catches %s', (code, mutate) => {
		const p = clone();
		mutate(p);
		expect(codes(p)).toContain(code);
	});

	it('catches a note that is not a chord tone', () => {
		const p = clone();
		const n = p.up.notes[1] as { fret: number; midi: number };
		n.fret += 1;
		n.midi += 1;
		expect(codes(p)).toContain('not-chord-tone');
	});

	it('catches a sweep that skips a string', () => {
		const sweep = find('C', 'maj', 'sweep-s1-3-i0') as ArpeggioPattern;
		const p = structuredClone(sweep);
		(p.up.notes[1] as { string: number; fret: number; midi: number }).string = 3;
		(p.up.notes[1] as { fret: number }).fret = (p.up.notes[1]?.midi ?? 0) - 55;
		expect(codes(p)).toContain('family-shape');
	});
});

const TUNINGS: Instrument[] = [
	GUITAR,
	{
		...GUITAR,
		tuning: { name: 'Eb', strings: ['Eb2', 'Ab2', 'Db3', 'Gb3', 'Bb3', 'Eb4'] },
		frets: 22
	},
	{ ...GUITAR, tuning: { name: 'Drop D', strings: ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'] } },
	{ ...GUITAR, tuning: { name: 'DADGAD', strings: ['D2', 'A2', 'D3', 'G3', 'A3', 'D4'] } },
	{
		...GUITAR,
		tuning: { name: 'Open G', strings: ['D2', 'G2', 'D3', 'G3', 'B3', 'D4'] },
		frets: 12
	},
	{ ...GUITAR, tuning: { name: '7-string', strings: ['B1', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'] } },
	{
		...GUITAR,
		tuning: { name: '8-string', strings: ['F#1', 'B1', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'] }
	},
	{ tuning: { name: 'Bass', strings: ['E1', 'A1', 'D2', 'G2'] }, frets: 20, scaleLengthMm: 864 },
	{ tuning: { name: 'Ukulele', strings: ['G4', 'C4', 'E4', 'A4'] }, frets: 15, scaleLengthMm: 330 }
];

const APP_TYPES = [
	'maj',
	'm',
	'dim',
	'aug',
	'sus2',
	'sus4',
	'7',
	'maj7',
	'm7',
	'mMaj7',
	'm7b5',
	'dim7',
	'maj7#5',
	'6',
	'm6'
];

describe('every generated pattern is valid', () => {
	it('on standard guitar: every Tonal type, four roots, every profile', { timeout: 60_000 }, () => {
		for (const root of ['C', 'F#', 'Bb', 'Eb'])
			for (const t of arpeggioChordTypes()) {
				// generateArpeggios throws under Vitest when a pattern fails validation.
				const r = generateArpeggios({ root, type: t.id });
				expect(r.patterns.length).toBeGreaterThan(0);
				expect(new Set(r.patterns.map((p) => p.id)).size).toBe(r.patterns.length);
			}
		for (const profile of ['small', 'large'] as const)
			for (const type of APP_TYPES) generateArpeggios({ root: 'A', type, profile });
	});

	it.each(TUNINGS.slice(1).map((t) => [t.tuning.name, t] as const))(
		'on %s',
		{ timeout: 60_000 },
		(_, instrument) => {
			for (const type of [...APP_TYPES, 'Madd9', 'quartal', '7sus4', 'Maddb9']) {
				const r = generateArpeggios({ root: 'E', type, instrument });
				expect(r.patterns.length).toBeGreaterThan(0);
				for (const p of r.patterns)
					expect(p.up.notes.every((n) => n.fret <= instrument.frets)).toBe(true);
			}
		}
	);
});

describe('determinism', () => {
	it('returns the same patterns every time', () => {
		const a = generateArpeggios({ root: 'F#', type: 'm7b5' });
		const b = generateArpeggios({ root: 'F#', type: 'm7b5' });
		expect(a).toEqual(b);
	});

	it('keeps a stable output for a fixed set of requests', () => {
		const summary = ['maj', 'm7', '7', 'dim7'].flatMap((type) =>
			generateArpeggios({ root: 'G', type }).patterns.map(
				(p) => `${type} ${p.id} L${p.difficulty.level} ${path(p)} ${fingers(p)}`
			)
		);
		expect(summary).toMatchSnapshot();
	});
});
