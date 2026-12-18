import { expect, it } from 'vitest';
import { ARPEGGIO_QUALITIES } from './catalog.ts';
import { QUALITIES } from './theory/chords.ts';
import { MESSAGES } from './i18n/messages.ts';
import { qualityTree, quickQualities, searchQualities } from './quality-tree.ts';

it('places all arpeggio types exactly once and restricts chords to playable qualities', () => {
	const ids = qualityTree.flatMap((group) => group.branches.flatMap((branch) => [...branch.items]));
	expect(ids.sort()).toEqual([...ARPEGGIO_QUALITIES].sort());
	const basics = searchQualities('', false).map((item) => item.id);
	expect(basics.sort()).toEqual(QUALITIES.map((q) => q.id).sort());
	for (const id of quickQualities) expect(basics).toContain(id);
	for (const { qualities } of Object.values(MESSAGES)) {
		for (const group of qualityTree) {
			expect(qualities.families[group.id]).toBeTruthy();
			for (const branch of group.branches) expect(qualities.branches[branch.id]).toBeTruthy();
		}
	}
});
it('searches names, formulas and case-sensitive chord symbols', () => {
	for (const term of ['félszűkített', 'felszukitett', 'half-diminished', '1 ♭3 ♭5 ♭7']) {
		expect(searchQualities(term, false)[0]?.id).toBe('m7b5');
	}
	for (const id of ['m7', 'Madd9', 'madd9', '7#5sus4'])
		expect(searchQualities(id, true)[0]?.id).toBe(id);
	expect(searchQualities('M7', true)[0]?.id).toBe('maj7');
	expect(searchQualities('7#5sus4', false)).toEqual([]);
});
