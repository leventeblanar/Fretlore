import { quickScales, scaleTree } from './scale-tree.ts';
import { expect, it } from 'vitest';
import { SCALES } from './catalog.ts';
import { searchScales, scaleInfo } from './scale-search.ts';
import { scaleDegrees, tonicName } from './theory/scales.ts';
import { pitchClass } from './theory/notes.ts';
import { DEFAULT_SELECTION, parseSelection, serializeSelection } from './state/selection.ts';
import { MESSAGES } from './i18n/messages.ts';

it('covers every spread once, with one selectable entry per relative pitch set', () => {
	const all = searchScales('');
	expect(all).toHaveLength(153);
	expect(new Set(all.map((s) => [...s.pitches].join()))).toHaveLength(153);
	expect(all.flatMap((s) => s.pages).sort((a, b) => a - b)).toEqual(
		Array.from({ length: 156 }, (_, i) => 30 + 2 * i)
	);
	for (const locale of ['en', 'hu'] as const)
		expect(new Set(SCALES.map((s) => MESSAGES[locale].scales.names[s]?.label)).size).toBe(153);
	for (const entry of all) {
		const query = serializeSelection({ ...DEFAULT_SELECTION, scale: entry.id });
		expect(parseSelection(query).scale).toBe(entry.id);
		for (let pc = 0; pc < 12; pc++) {
			const degrees = scaleDegrees(tonicName(pc, entry.id), entry.id);
			expect(degrees.map((n) => (pitchClass(n.note) - pc + 12) % 12)).toEqual(
				[...entry.pitches].sort((a, b) => a - b)
			);
		}
	}
});
it('resolves alternate spellings, HU and EN titles, formulas and shared pages', () => {
	for (const term of ['magyar moll', 'Hungarian minor', 'melodikus moll ♯4 ♭6', '1 2 b3 #4 5 b6 7'])
		expect(searchScales(term)[0]?.id).toBe('melodic minor sharp 4 b6');
	expect(searchScales('Dór b2b5')[0]?.pages).toEqual([260, 296]);
	expect(searchScales('Mixolydian b2b3b4b6')[0]?.pages).toEqual([224, 280]);
	expect(searchScales('Locrian ♮2 ♮6')[0]?.pages).toEqual([268, 294]);
	expect(searchScales('lydian dominant')[0]?.pages).toEqual([240]);
	expect(searchScales('harmonikus dur')[0]?.pages).toEqual([176]);
	expect(searchScales('nemletezo')).toEqual([]);
});
it('keeps every chord tone and resolves the disputed spellings', () => {
	const matches = searchScales('', [0, 4, 7, 10]).map((s) => s.id);
	expect(matches).toContain('mixolydian');
	expect(matches).not.toContain('major');
	expect(scaleInfo('locrian natural 2')?.formula).toBe('1 2 b3 4 b5 b6 b7');
	expect(scaleInfo('locrian b4 bb7')?.formula).toBe('1 b2 b3 b4 b5 b6 bb7');
	expect(scaleInfo('major b2 b3 b4')?.formula).toBe('1 b2 b3 b4 5 6 7');
});

it('places each scale in one bilingual branch and keeps quick links in the catalog', () => {
	const ids = scaleTree.flatMap((g) => g.branches.flatMap((b) => [...b.scales]));
	expect(ids.sort()).toEqual([...SCALES].sort());
	for (const id of quickScales) expect(ids).toContain(id);
	for (const {
		scales: { picker }
	} of Object.values(MESSAGES)) {
		for (const group of scaleTree) {
			expect(picker.families[group.id]).toBeTruthy();
			for (const branch of group.branches) {
				expect(picker.branches[branch.id]).toBeTruthy();
				expect(branch.scales.length).toBeGreaterThan(0);
			}
		}
	}
});
