import { Note, Scale } from 'tonal';

import { library } from './library.ts';

const formulas = new Map(library.map(([, id, intervals]) => [id, intervals.split(' ')]));

export function resolveScale(tonic: string, scale: string) {
	const intervals = formulas.get(scale);
	if (intervals) {
		return { intervals, notes: intervals.map((i) => Note.transpose(tonic, i)) };
	}
	const result = Scale.get(`${tonic} ${scale}`);
	if (result.empty) throw new Error(`unknown scale: ${tonic} ${scale}`);
	return result;
}
