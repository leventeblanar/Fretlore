import { QUALITIES } from './theory/chords.ts';

/** The scales offered on the Scales page: tonal name → Hungarian labels. */
export interface ScaleInfo {
	/** Name tonal understands. */
	id: string;
	/** In the picker. */
	label: string;
	/** After the key in the page title: 'A harmonikus moll'. */
	title: string;
}

export const SCALE_GROUPS: readonly { label: string; options: readonly ScaleInfo[] }[] = [
	{
		label: 'Alapskálák',
		options: [
			{ id: 'major', label: 'Dúr (ión)', title: 'dúr' },
			{ id: 'aeolian', label: 'Természetes moll (eol)', title: 'természetes moll' },
			{ id: 'harmonic minor', label: 'Harmonikus moll', title: 'harmonikus moll' },
			{ id: 'melodic minor', label: 'Melodikus moll', title: 'melodikus moll' }
		]
	},
	{
		label: 'Modusok',
		options: [
			{ id: 'dorian', label: 'Dór', title: 'dór' },
			{ id: 'phrygian', label: 'Fríg', title: 'fríg' },
			{ id: 'lydian', label: 'Líd', title: 'líd' },
			{ id: 'mixolydian', label: 'Mixolíd', title: 'mixolíd' },
			{ id: 'locrian', label: 'Lokriszi', title: 'lokriszi' }
		]
	},
	{
		label: 'Pentatonok',
		options: [
			{ id: 'major pentatonic', label: 'Dúr pentaton', title: 'dúr pentaton' },
			{ id: 'minor pentatonic', label: 'Moll pentaton', title: 'moll pentaton' }
		]
	}
];

export const SCALES: readonly ScaleInfo[] = SCALE_GROUPS.flatMap((g) => g.options);

/** Chord qualities in the Chords and Arpeggios pickers, grouped as optgroups. */
export const QUALITY_GROUPS: readonly {
	label: string;
	options: { value: string; label: string }[];
}[] = [
	{ label: 'Hármashangzatok', ids: ['maj', 'm', 'dim', 'aug', 'sus2', 'sus4'] },
	{
		label: 'Négyeshangzatok',
		ids: ['7', 'maj7', 'm7', 'mMaj7', 'm7b5', 'dim7', 'maj7#5', '6', 'm6']
	}
].map((g) => ({
	label: g.label,
	options: g.ids.flatMap((id) => {
		const q = QUALITIES.find((x) => x.id === id);
		return q ? [{ value: q.id, label: q.label }] : [];
	})
}));
