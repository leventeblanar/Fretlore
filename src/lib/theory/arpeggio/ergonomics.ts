/**
 * Hand profiles and cost weights. Costs are integers so sums are exact and ties
 * are broken the same way every time.
 */

export type ProfileId = 'small' | 'standard' | 'large';

export interface HandProfile {
	id: ProfileId;
	/** How far (frets) the index can reach below its position, or the pinky above fret position + 3. */
	stretch: number;
	/** Most frets one hand position may cover, stretches included. */
	maxHandFrets: number;
	/** Physical limit for the frets one hand position covers. */
	maxSpanMm: number;
	/** Above this the span costs SPAN_MM per millimetre. */
	comfortSpanMm: number;
	/** Longest single position shift, in frets. */
	maxShift: number;
}

export const PROFILES: Readonly<Record<ProfileId, HandProfile>> = {
	small: {
		id: 'small',
		stretch: 1,
		maxHandFrets: 5,
		maxSpanMm: 140,
		comfortSpanMm: 110,
		maxShift: 5
	},
	standard: {
		id: 'standard',
		stretch: 1,
		maxHandFrets: 6,
		maxSpanMm: 165,
		comfortSpanMm: 125,
		maxShift: 7
	},
	large: {
		id: 'large',
		stretch: 2,
		maxHandFrets: 7,
		maxSpanMm: 190,
		comfortSpanMm: 140,
		maxShift: 9
	}
};

export const PROFILE_IDS: readonly ProfileId[] = ['small', 'standard', 'large'];

export const ERGONOMICS = {
	/** Note costs. */
	pinky: 3,
	stretch: 15,
	openInFretted: 5,
	/** Per fret above HIGH_FRET. */
	highFret: 1,
	highFretFrom: 15,
	/** Per millimetre above the profile's comfortable span. */
	spanMm: 1,
	/** Transition costs. */
	adjacentString: 2,
	skippedString: 30,
	rollSweep: 5,
	roll: 12,
	/** A partial index barre over a string that is not played (any family). */
	barreOverSkip: 40,
	slideShift: 20,
	slideShiftPerFret: 5,
	crossShift: 35,
	crossShiftPerFret: 8,
	jumpShift: 60,
	jumpShiftPerFret: 10,
	/** Shift while an open string rings: the hand is free. */
	openShift: 10,
	openShiftPerFret: 3,
	/** Each note beyond the second on one string (not in sweeps). */
	extraNoteOnString: 10
} as const;
