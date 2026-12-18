import { SCALES } from './catalog.ts';
import { MESSAGES } from './i18n/messages.ts';
import { aliases } from './i18n/scale-names.ts';
import { library, alternatePages } from './theory/scale/library.ts';
import { pitchClass } from './theory/notes.ts';
import { scaleDegrees } from './theory/scales.ts';

function normalize(text: string) {
	return text
		.toLowerCase()
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.replaceAll('♯', '#')
		.replaceAll('♭', 'b')
		.replaceAll('♮', 'natural')
		.replaceAll('δ', 'maj')
		.replace(/[\s,./()+–-]/g, '');
}

const pages = new Map<string, number[]>();
for (const [page, id] of [...library, ...alternatePages, [340, 'chromatic'] as const]) {
	pages.set(
		id,
		[...(pages.get(id) ?? []), page].sort((a, b) => a - b)
	);
}

const index = SCALES.map((id) => {
	const degrees = scaleDegrees('C', id);
	const formula = degrees.map((d) => d.interval).join(' ');
	const names = [
		id,
		MESSAGES.en.scales.names[id]?.label ?? '',
		MESSAGES.hu.scales.names[id]?.label ?? ''
	];
	const other = (aliases[id] ?? []).filter(
		(alias) => !names.some((name) => normalize(name) === normalize(alias))
	);
	const terms = [...names, ...other, formula].map(normalize);
	const pitches = new Set(degrees.map((d) => pitchClass(d.note)));
	return { id, formula, terms, pitches, other, pages: pages.get(id) ?? [] };
});

export function scaleInfo(id: string) {
	return index.find((s) => s.id === id);
}

/** Chord pitches are relative to the selected tonic, as is the search index. */
export function searchScales(query: string, required: readonly number[] = []) {
	const key = normalize(query);
	return index
		.filter(
			(s) => required.every((pc) => s.pitches.has(pc)) && s.terms.some((term) => term.includes(key))
		)
		.sort((a, b) => Number(b.terms.includes(key)) - Number(a.terms.includes(key)));
}
