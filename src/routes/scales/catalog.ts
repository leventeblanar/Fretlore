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
