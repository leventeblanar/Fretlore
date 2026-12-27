/**
 * The drum kit: recorded hits from Virtuosity Drums (CC0) in static/sounds/drums, each drum
 * soft and hard with two takes, already balanced against each other.
 */
import { DRUMS, type Drum } from '../theory/grooves.ts';
import { createBank } from './samples.ts';

const TAKES = 2;
const LAYERS = ['soft', 'hard'] as const;
/** From this volume up the hard hit is played. */
const HARD = 0.6;

const ALL = DRUMS.flatMap((drum) =>
	LAYERS.flatMap((layer) => Array.from({ length: TAKES }, (_, i) => `${drum}-${layer}-${i + 1}`))
);
const bank = createBank<string>('drums', (name) => ALL.includes(name));

export const prepareDrums = () => bank.prepare(ALL);

let turn = 0;

/** Play one hit at audio time `at`; the takes alternate and vary a little, like a drummer. */
export function hit(
	out: AudioNode,
	drum: Drum,
	{ at, volume, cancelled }: { at: number; volume: number; cancelled: () => boolean }
) {
	const hard = volume >= HARD;
	const level = (hard ? volume : volume / HARD) * (0.92 + Math.random() * 0.16);
	const take = (turn++ % TAKES) + 1;
	void bank.play(`${drum}-${hard ? 'hard' : 'soft'}-${take}`, out, {
		at,
		volume: level,
		cancelled
	});
}
