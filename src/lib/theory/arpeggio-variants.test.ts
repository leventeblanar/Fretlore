import { describe, expect, it } from 'vitest';
import { arpeggioPositions } from './arpeggios';
import {
	applyVariant,
	parseVariants,
	toVariantRoute,
	variantsFor,
	type ArpeggioVariant
} from './arpeggio-variants';
import { buildChord } from './chords';
import { STANDARD } from './tuning';

const cFromRoot = arpeggioPositions(buildChord('C', 'maj'), STANDARD)[0];
const gFromRoot = arpeggioPositions(buildChord('G', 'maj'), STANDARD)[0];
const eFromRoot = arpeggioPositions(buildChord('E', 'maj'), STANDARD)[0];

// Recorded on C major from the root (frets 8–12): C on the low E, then E and G on the A string.
const variant: ArpeggioVariant = {
	quality: 'maj',
	position: '1',
	name: 'v1',
	route: [
		{ string: 0, offset: 0 },
		{ string: 1, offset: -1 },
		{ string: 1, offset: 2 }
	]
};

describe('arpeggio variants', () => {
	it('records notes relative to the position start, and lays them back on it', () => {
		if (!cFromRoot) throw new Error('no position');
		const notes = [
			{ string: 0, fret: 8 },
			{ string: 1, fret: 7 },
			{ string: 1, fret: 10 }
		];
		expect(toVariantRoute(notes, cFromRoot)).toEqual(variant.route);
		expect(applyVariant(variant, cFromRoot)).toMatchObject({ minFret: 7, maxFret: 10, notes });
	});

	it('works in every key: in G it starts on the low E 3rd fret', () => {
		if (!gFromRoot) throw new Error('no position');
		expect(applyVariant(variant, gFromRoot).notes).toEqual([
			{ string: 0, fret: 3 },
			{ string: 1, fret: 2 },
			{ string: 1, fret: 5 }
		]);
	});

	it('moves up an octave instead of going below the nut', () => {
		if (!eFromRoot) throw new Error('no position');
		// E starts on the open low E: one fret lower does not exist.
		expect(applyVariant(variant, eFromRoot).notes[1]).toEqual({ string: 1, fret: 11 });
	});

	it('finds the variants of one quality and position', () => {
		const other = { ...variant, position: '2' };
		expect(variantsFor([variant, other], 'maj', '1')).toEqual([variant]);
		expect(variantsFor([variant, other], 'm', '1')).toEqual([]);
	});

	it('keeps only well-formed variants from the JSON file', () => {
		expect(parseVariants([variant, { ...variant, note: 'pinky stretch' }])).toHaveLength(2);
		expect(parseVariants('nope')).toEqual([]);
		expect(
			parseVariants([
				{ ...variant, name: 3 },
				{ ...variant, route: [{ string: 0, offset: 0 }] },
				{ ...variant, route: [{ string: 0, offset: 0 }, { string: 'A' }] }
			])
		).toEqual([]);
	});
});
