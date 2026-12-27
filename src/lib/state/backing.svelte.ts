import type { BackingSource } from '../theory/backing.ts';

/**
 * What the backing track plays under. The Scales, Chords and Arpeggios pages set `source`;
 * it stays when the user moves to another page, so the band plays on.
 */
export const backing = $state({
	source: null as BackingSource | null,
	playing: false
});
