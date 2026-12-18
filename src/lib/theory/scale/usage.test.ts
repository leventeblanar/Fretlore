import { expect, it } from 'vitest';
import { SCALES } from '../../catalog.ts';
import { scaleDegrees, tonicName } from '../scales.ts';
import { scaleUsage } from './usage.ts';

it('transposes every practice line and its harmonic context into all twelve keys', () => {
	const charts = new Set<string>();
	for (const id of SCALES) {
		for (let pc = 0; pc < 12; pc++) {
			const tonic = tonicName(pc, id);
			const notes = scaleDegrees(tonic, id);
			const usage = scaleUsage(id, notes);
			expect(usage.line.length).toBeGreaterThanOrEqual(2);
			for (const d of usage.line) expect(notes).toContain(d);
			if (usage.source === 'chromatic') {
				expect(usage.chords).toEqual([]);
				continue;
			}
			expect(usage.chords.length).toBeGreaterThan(0);
			for (const chord of usage.chords) expect(chord.startsWith(tonic)).toBe(true);
			if (usage.source === 'chart') {
				charts.add(id);
				if (usage.mode) {
					const { parent, degree, tonic: root } = usage.mode;
					const parentNotes = scaleDegrees(root, parent).map((d) => d.note);
					expect(parentNotes[degree - 1]).toBe(tonic);
					expect(parentNotes.sort()).toEqual(notes.map((d) => d.note).sort());
				}
			}
		}
	}
	expect(charts.size).toBe(32);
});

it('keeps dominant and diminished settings separate', () => {
	const chords = (id: string) => scaleUsage(id, scaleDegrees('G', id)).chords;
	expect(chords('half whole diminished')).toContain('G7(b9)');
	expect(chords('whole half diminished')).toEqual(['Gdim7']);
	expect(chords('locrian b4')).toContain('G7alt');
	expect(chords('minor pentatonic')).toContain('Gm7');
});
