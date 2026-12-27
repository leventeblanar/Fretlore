import { DEFAULT_SETTINGS, type Meter } from './metronome.ts';
import type { Metronome } from '../audio/metronome.ts';

/** What the space bar can start and stop. */
export type Player = 'metronome' | 'backing';

interface Tempo {
	bpm: number;
	beats: Meter;
	clock: Metronome | null;
	/** The one used last: space starts and stops this one. */
	space: Player;
	/** Starts or stops the backing track; null while there is nothing to play. */
	toggleBacking: (() => void) | null;
}

// The layout owns the clock. Practice and the backing track can follow its beats with the
// click muted; the progression generator fills bars of the metronome's meter (`beats` per bar).
export const tempo = $state<Tempo>({
	bpm: DEFAULT_SETTINGS.bpm,
	beats: DEFAULT_SETTINGS.beats,
	clock: null,
	space: 'metronome',
	toggleBacking: null
});
