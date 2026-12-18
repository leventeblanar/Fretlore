import { DEFAULT_SETTINGS } from './metronome.ts';
import type { Metronome } from '../audio/metronome.ts';

// The layout owns the clock. Practice can follow its beats with the click muted.
export const tempo = $state({ bpm: DEFAULT_SETTINGS.bpm, clock: null as Metronome | null });
