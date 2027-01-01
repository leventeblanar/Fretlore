import { describe, expect, it } from 'vitest';
import { QUALITIES, buildChord } from './chords.ts';
import { diatonicChords } from './diatonic.ts';
import {
	arpeggioRun,
	noteRole,
	smoothChords,
	stackChord,
	stackOffsets,
	stackQuality,
	stackedThirds
} from './harmony.ts';
import { pitchClass } from './notes.ts';
import { scaleDegrees } from './scales.ts';

const names = (root: string, offsets: number[]) =>
	stackChord(root, offsets)
		.tones.map((t) => t.name)
		.join(' ');

describe('stacked thirds', () => {
	it.each([
		['C', [4, 7], 'maj', 'C E G'],
		['C', [3, 7], 'm', 'C Eb G'],
		['B', [3, 6], 'dim', 'B D F'],
		['C', [4, 8], 'aug', 'C E G#'],
		['C', [4, 7, 11], 'maj7', 'C E G B'],
		['C', [4, 7, 10], '7', 'C E G Bb'],
		['G', [4, 7, 10], '7', 'G B D F'],
		['B', [3, 6, 9], 'dim7', 'B D F Ab']
	])('%s %j is %s', (root, offsets, quality, notes) => {
		expect(stackQuality(offsets)).toBe(quality);
		expect(stackOffsets(quality)).toEqual(offsets);
		expect(names(root, offsets)).toBe(notes);
	});

	it('spells stacks without a name too, and does not take them for sixth chords', () => {
		expect(stackQuality([4, 6])).toBeNull();
		expect(names('C', [4, 6])).toBe('C E Gb');
		expect(stackQuality([4, 7, 9])).toBeNull();
		expect(names('C', [4, 7, 9])).toBe('C E G Bbb');
	});

	it('measures the thirds between the tones', () => {
		const thirds = (q: string) =>
			stackedThirds(buildChord('C', q)).map((i) => `${i.number}${i.quality}`);
		expect(thirds('maj')).toEqual(['3M', '3m']);
		expect(thirds('m7b5')).toEqual(['3m', '3m', '3M']);
		for (const q of ['maj', 'm', 'dim', 'aug', '7', 'maj7', 'm7', 'dim7'])
			expect(QUALITIES.some((x) => x.id === q)).toBe(true);
	});
});

describe('arpeggioRun', () => {
	it('puts the notes in order', () => {
		const notes = [1, 3, 5, 7];
		expect(arpeggioRun(notes, 'down')).toEqual([7, 5, 3, 1]);
		expect(arpeggioRun(notes, 'updown')).toEqual([1, 3, 5, 7, 5, 3, 1]);
		expect(arpeggioRun(notes, 'broken')).toEqual([1, 5, 3, 7]);
		expect(arpeggioRun([1, 3], 'broken')).toEqual([1, 3]);
	});
});

describe('smoothChords', () => {
	it('keeps every chord whole, over its root, and the hand nearly still', () => {
		for (const sevenths of [false, true]) {
			const chords = diatonicChords('Eb', 'major', sevenths).map((d) =>
				d.chord.tones.map((t) => t.pc)
			);
			const played = smoothChords([0, 3, 4, 0, 5, 1, 4, 2].map((i) => chords[i] ?? []));
			played.forEach(([bass = 0, ...upper], i) => {
				const pcs = chords[[0, 3, 4, 0, 5, 1, 4, 2][i] ?? 0] ?? [];
				expect(bass % 12).toBe(pcs[0]);
				expect(new Set(upper.map((n) => n % 12))).toEqual(new Set(pcs));
				expect(upper[0]).toBeGreaterThan(bass);
				const before = played[i - 1]?.slice(1);
				if (before) expect(Math.abs((upper[0] ?? 0) - (before[0] ?? 0))).toBeLessThanOrEqual(5);
			});
		}
	});
});

describe('noteRole', () => {
	const scale = scaleDegrees('G', 'major');
	const d7 = buildChord('D', '7');

	it('names a note in the key and over the chord', () => {
		expect(noteRole(pitchClass('F#'), scale, d7)).toEqual({
			name: 'F#',
			degree: 7,
			chordTone: '3',
			fromRoot: { semitones: 4, number: 3, quality: 'M' }
		});
		expect(noteRole(pitchClass('C'), scale, d7)).toMatchObject({ chordTone: 'b7', degree: 4 });
		expect(noteRole(pitchClass('B'), scale, d7)).toMatchObject({
			chordTone: null,
			fromRoot: { semitones: 9, number: 6, quality: 'M' }
		});
		expect(noteRole(pitchClass('F'), scale, d7)).toBeNull();
	});

	it('measures upwards within an octave for every chord of every key', () => {
		for (const tonic of ['C', 'F#', 'Db', 'B', 'Cb'])
			for (const { chord } of diatonicChords(tonic, 'major', true))
				for (const d of scaleDegrees(tonic, 'major')) {
					const role = noteRole(pitchClass(d.note), scaleDegrees(tonic, 'major'), chord);
					const up = (pitchClass(d.note) - pitchClass(chord.root) + 12) % 12;
					expect(role?.fromRoot.semitones).toBe(up);
				}
	});
});
