import { DEFAULT_SETTINGS } from './metronome.ts';
import type { Metronome } from '../audio/metronome.ts';

// The layout owns the clock. Practice can follow its beats with the click muted; the
// progression generator fills bars of the metronome's meter (`beats` per bar).
export const tempo = $state({
	bpm: DEFAULT_SETTINGS.bpm,
	beats: DEFAULT_SETTINGS.beats,
	clock: null as Metronome | null
});
