import type { Messages } from './i18n/messages.ts';
import { arpeggioChordTypes } from './theory/arpeggio/chord-source.ts';

/** The scales offered on the Scales page (tonal names), grouped; src/lib/i18n names them. */
export const SCALE_GROUPS = [
	{ id: 'basic', scales: ['major', 'aeolian', 'harmonic minor', 'melodic minor'] },
	{ id: 'modes', scales: ['dorian', 'phrygian', 'lydian', 'mixolydian', 'locrian'] },
	{ id: 'pentatonic', scales: ['major pentatonic', 'minor pentatonic'] }
] as const satisfies readonly { id: string; scales: readonly string[] }[];

export const SCALES: readonly string[] = SCALE_GROUPS.flatMap((g) => g.scales);

/** Chord quality ids in the Chords and Arpeggios pickers, grouped as optgroups. */
export const QUALITY_GROUPS = [
	{ id: 'triads', qualities: ['maj', 'm', 'dim', 'aug', 'sus2', 'sus4'] },
	{ id: 'fourNote', qualities: ['7', 'maj7', 'm7', 'mMaj7', 'm7b5', 'dim7', 'maj7#5', '6', 'm6'] }
] as const satisfies readonly { id: string; qualities: readonly string[] }[];

type Groups = { label: string; options: { value: string; label: string }[] }[];

/** The scale picker's optgroups in the given language, optionally only some scales. */
export function scaleOptions(m: Messages, keep: (scale: string) => boolean = () => true): Groups {
	return SCALE_GROUPS.map((g) => ({
		label: m.scales.groups[g.id],
		options: g.scales.filter(keep).map((s) => ({ value: s, label: m.scales.names[s]?.label ?? s }))
	})).filter((g) => g.options.length);
}

/** The chord quality picker's optgroups in the given language. */
export function qualityOptions(m: Messages): Groups {
	return QUALITY_GROUPS.map((g) => ({
		label: m.qualities.groups[g.id],
		options: g.qualities.map((q) => ({ value: q, label: m.qualities.names[q] ?? q }))
	}));
}

/** Every quality id the Arpeggios page offers: the two groups above, then every other Tonal type. */
export const ARPEGGIO_QUALITIES: readonly string[] = [
	...QUALITY_GROUPS.flatMap((g) => g.qualities),
	...arpeggioChordTypes()
		.map((t) => t.id)
		.filter((id) => !QUALITY_GROUPS.some((g) => (g.qualities as readonly string[]).includes(id)))
];

/** The Arpeggios page's picker: triads, four-note chords, and "more" (the other Tonal types by symbol). */
export function arpeggioQualityOptions(m: Messages): Groups {
	const named = new Set<string>(QUALITY_GROUPS.flatMap((g) => g.qualities));
	return [
		...qualityOptions(m),
		{
			label: m.qualities.groups.more,
			options: ARPEGGIO_QUALITIES.filter((q) => !named.has(q)).map((q) => ({ value: q, label: q }))
		}
	];
}
