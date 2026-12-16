import type { Messages } from './i18n/messages.ts';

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
