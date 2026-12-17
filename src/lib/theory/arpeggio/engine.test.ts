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
import {
	distinctShapes,
	generateArpeggios,
	placements,
	validatePattern,
	type ArpeggioPattern
} from './index.ts';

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
		expect(e?.up.shifts).toEqual([]);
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

	it('climbs three octaves two notes per string, 7–1 then 3–5, in two versions', () => {
		const two = generateArpeggios({ root: 'C', type: 'maj7', families: ['two-string'] }).patterns;
		expect(two.map((p) => [p.id, p.name])).toEqual([
			['two-string-1', { kind: 'two-string', first: [3, 0] }],
			['two-string-2', { kind: 'two-string', first: [1, 2] }]
		]);
		expect(path(two[0])).toBe('0:7 0:8 1:7 1:10 2:9 2:10 3:9 3:12 4:12 4:13 5:12 5:15');
		expect(two[0]?.up.notes.map((n) => n.label).join(' ')).toBe('7 1 3 5 7 1 3 5 7 1 3 5');
		expect(path(two[1])).toBe('0:0 0:3 1:2 1:3 2:2 2:5 3:4 3:5 4:5 4:8 5:7 5:8');
		expect(two[0]?.up.shifts.length).toBeGreaterThan(0);
	});

	it('leaves the seventh out of the two-string pattern of a triad', () => {
		const p = find('C', 'maj', 'two-string-1');
		expect(path(p)).toBe('0:8 1:7 1:10 2:10 3:9 3:12 4:13 5:12 5:15');
		expect(path(find('C', 'maj', 'two-string-2'))).toBe('0:0 0:3 1:3 2:2 2:5 3:5 4:5 4:8 5:8');
	});

	it('taps the chord on every string from every chord tone, each tone once', () => {
		const tap = generateArpeggios({ root: 'C', type: 'maj7', families: ['tapping'] }).patterns;
		expect(tap).toHaveLength(24);
		const g = tap.find((p) => p.id === 'tap-s3-i0');
		expect(path(g)).toBe('3:5 3:9 3:12 3:16');
		expect(g?.name).toEqual({ kind: 'tapping', string: 3, inversion: 0 });
		// No fingers: which hand plays which note is the player's choice.
		expect(g?.up.notes.every((n) => n.finger === 0 && n.hand === null)).toBe(true);
		expect(path(tap.find((p) => p.id === 'tap-s0-i1'))).toBe('0:0 0:3 0:7 0:8');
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
		const p = find('C', 'maj7', 'two-string-1');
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

describe('symmetric chords move as one shape', () => {
	const shapes = (type: string) => distinctShapes(generateArpeggios({ root: 'C', type }).patterns);

	it('keeps one dim7 position and moves it by minor thirds along the neck', () => {
		const positions = shapes('dim7').filter((p) => p.family === 'position');
		expect(positions.map((p) => p.id)).toEqual(['1']);
		const at = placements(positions[0] as ArpeggioPattern);
		expect(at.map((x) => x.shift)).toEqual([-6, -3, 0, 3, 6, 9, 12]);
		const shape = (p: ArpeggioPattern) =>
			p.up.notes.map((n) => `${n.string}:${n.fret - p.minFret}`);
		for (const { pattern } of at) {
			expect(shape(pattern)).toEqual(shape(positions[0] as ArpeggioPattern));
			expect(fingers(pattern)).toBe(fingers(positions[0]));
			expect(validatePattern(pattern, GUITAR)).toEqual([]);
		}
		// Moved a minor third up, the shape starts on the b3 and is named after it.
		const up = at.find((x) => x.shift === 3)?.pattern;
		expect(up?.up.notes[0]?.label).toBe('b3');
		expect(up?.name).toEqual({ kind: 'from', interval: 3 });
	});

	it('finds a movable aug position and moves aug shapes by major thirds', () => {
		for (const root of ['C', 'F', 'A', 'Eb']) {
			const all = distinctShapes(generateArpeggios({ root, type: 'aug' }).patterns);
			for (const family of ['position', 'caged', 'two-string'] as const) {
				const moves = all
					.filter((p) => p.family === family)
					.map((p) => placements(p).map((x) => x.shift));
				expect(moves.flat().every((s) => s % 4 === 0)).toBe(true);
				expect(Math.max(...moves.map((m) => m.length))).toBeGreaterThan(2);
			}
		}
		// C aug from the root: one hand position with a fret of reach on each side.
		const c = find('C', 'aug', '1');
		expect(path(c)).toBe('0:8 0:12 1:11 2:10 3:9 3:13 5:8 5:12');
		expect(placements(c as ArpeggioPattern).map((x) => x.shift)).toEqual([-8, -4, 0, 4, 8]);
	});

	it('gives the dim triad a window on every minor-third step', () => {
		const positions = generateArpeggios({
			root: 'C',
			type: 'dim',
			families: ['position']
		}).patterns;
		expect(positions.map((p) => p.window?.[0])).toEqual([8, 11, 2, 5]);
		expect(positions[3]?.name).toEqual({ kind: 'grid', label: 'bb7' });
		expect(path(positions[3])).toBe('0:8 1:6 1:9 3:5 3:8 4:7 5:8');
	});

	it('leaves other chords and tapping runs alone, and moves them by octaves', () => {
		const maj7 = generateArpeggios({ root: 'C', type: 'maj7' }).patterns;
		expect(distinctShapes(maj7)).toEqual(maj7);
		const tapping = shapes('dim7').filter((p) => p.family === 'tapping');
		expect(tapping).toHaveLength(6 * 4);
		expect(placements(tapping[0] as ArpeggioPattern).every((x) => x.shift % 12 === 0)).toBe(true);
	});
});

describe('validator', () => {
	const base = find('C', 'maj', '2') as ArpeggioPattern;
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
			(p: ArpeggioPattern) => void ((p.up.notes[1] as { label: string }).label = '3')
		],
		[
			'label-mismatch',
			(p: ArpeggioPattern) => void ((p.up.notes[1] as { name: string }).name = 'Abb2')
		],
		['skipped-tone', (p: ArpeggioPattern) => void p.up.notes.splice(1, 1)],
		[
			'finger-position',
			(p: ArpeggioPattern) => void ((p.up.notes[1] as { finger: number }).finger = 4)
		],
		[
			'finger-range',
			(p: ArpeggioPattern) => void ((p.up.notes[0] as { finger: number }).finger = 2)
		],
		['direction-mismatch', (p: ArpeggioPattern) => void p.down.notes.reverse()],
		['wrong-start', (p: ArpeggioPattern) => void (p.inversion = 0)],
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

	it('catches a two-string pattern that skips a string', () => {
		const p = structuredClone(find('C', 'maj7', 'two-string-1') as ArpeggioPattern);
		const n = p.up.notes[2] as { string: number; fret: number };
		n.string = 2;
		n.fret -= 5;
		expect(codes(p)).toContain('family-shape');
	});

	it('catches a tapping run that is cut short or gets fingers', () => {
		const tap = find('C', 'maj7', 'tap-s3-i0') as ArpeggioPattern;
		const short = structuredClone(tap);
		short.up.notes.pop();
		expect(codes(short)).toContain('wrong-range');
		const long = structuredClone(tap);
		long.up.notes.push({
			...pathNote(long.chord, analyzeInstrument(GUITAR), 3, 17),
			finger: 0,
			hand: null
		});
		expect(codes(long)).toContain('wrong-range');
		const fingered = structuredClone(tap);
		(fingered.up.notes[1] as { finger: number }).finger = 2;
		expect(codes(fingered)).toContain('finger-range');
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
				(p) => `${type} ${p.id} ${path(p)} ${fingers(p)}`
			)
		);
		expect(summary).toMatchSnapshot();
	});
});
