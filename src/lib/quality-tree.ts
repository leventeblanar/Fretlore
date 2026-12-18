import { QUALITY_GROUPS, ARPEGGIO_QUALITIES } from './catalog.ts';
import { MESSAGES } from './i18n/messages.ts';
import { buildChord } from './theory/chords.ts';
import { findChordType } from './theory/arpeggio/chord-source.ts';

export const qualityTree = [
	{
		id: 'three',
		branches: [
			{ id: 'basic', items: ['maj', 'm'] },
			{ id: 'fifths', items: ['dim', 'aug', 'Mb5', 'm#5'] },
			{ id: 'suspended', items: ['sus2', 'sus4'] },
			{ id: 'shell', items: ['7no5'] }
		]
	},
	{
		id: 'sevenths',
		branches: [
			{ id: 'major', items: ['maj7', 'mMaj7', 'maj7#5', 'M7b5', 'oM7', 'M7b6', 'mb6M7'] },
			{ id: 'minor', items: ['7', 'm7', 'm7b5', '7#5', '7b5', 'm7#5'] },
			{ id: 'diminished', items: ['dim7'] },
			{ id: 'suspended', items: ['7sus4', 'M7sus4', '7#5sus4', 'M7#5sus4'] }
		]
	},
	{
		id: 'colors',
		branches: [
			{ id: 'sixths', items: ['6', 'm6', 'mb6'] },
			{ id: 'fourths', items: ['Madd4', 'madd4', 'sus24', 'quartal'] },
			{ id: 'ninths', items: ['Madd9', 'madd9', 'Maddb9', 'mb6b9', 'M#5add9', '+add#9'] },
			{ id: 'dominant', items: ['9no5', 'alt7', '7b13'] }
		]
	}
] as const;
export const quickQualities = ['maj', 'm', '7', 'maj7', 'm7'];

function normalize(text: string) {
	return text
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.replaceAll('♯', '#')
		.replaceAll('♭', 'b')
		.replace(/[\s,()]/g, '');
}
const index = ARPEGGIO_QUALITIES.map((id) => {
	const type = findChordType(id);
	const formula = buildChord('C', id)
		.tones.map((t) => t.label)
		.join(' ');
	const terms = [
		id,
		formula,
		...Object.values(MESSAGES).map((m) => m.qualities.names[id]),
		type?.tonalName,
		...(type?.aliases ?? [])
	]
		.filter((s): s is string => !!s)
		.map(normalize);
	return { id, formula, terms };
});
const basics = new Set<string>(QUALITY_GROUPS.flatMap((g) => g.qualities));
export const qualityFormula = (id: string) => index.find((entry) => entry.id === id)?.formula;

export function searchQualities(query: string, arpeggio: boolean) {
	const key = normalize(query);
	const lower = key.toLowerCase();
	// Preserve case for exact symbols such as M7 and m7, but allow case-insensitive names.
	function rank(entry: (typeof index)[number]) {
		if (entry.id === key) return 0;
		if (entry.terms.includes(key)) return 1;
		if (entry.terms.some((term) => term.toLowerCase() === lower)) return 2;
		return 3;
	}
	const available = index.filter((entry) => arpeggio || basics.has(entry.id));
	if (!key) return available;
	return available
		.filter((entry) => entry.terms.some((term) => term.toLowerCase().includes(lower)))
		.sort((a, b) => rank(a) - rank(b));
}
