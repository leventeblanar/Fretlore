/**
 * Plays guitar notes in the browser: nylon-string samples (FluidR3_GM, CC BY 3.0),
 * one mp3 per note from E1 (MIDI 28) to E6 (MIDI 88) in static/sounds/guitar.
 * This is the practising guitar; the backing track plays the same samples (`guitarBank`)
 * through its own output, so `stopAll` never silences it.
 */
import { audioContext } from './context.ts';
import { createBank } from './samples.ts';

export const LOWEST = 28;
export const HIGHEST = 88;

export const guitarBank = createBank<number>('guitar', (m) => m >= LOWEST && m <= HIGHEST);
export const preload = (midis: readonly number[]) => guitarBank.preload(midis);
export const prepare = (midis: readonly number[]) => guitarBank.prepare(midis);

let out: GainNode | null = null;
let generation = 0;
const playing = new Set<AudioBufferSourceNode>();

/** Play one note `delay` seconds from now; it rings for `length` seconds, then fades out. */
export async function play(midi: number, { delay = 0, length = 1.6, volume = 0.9, at = NaN } = {}) {
	const ctx = audioContext();
	if (!out) {
		out = ctx.createGain();
		out.gain.value = 0.8;
		out.connect(ctx.destination);
	}
	const requested = generation;
	const source = await guitarBank.play(midi, out, {
		at: Number.isFinite(at) ? at : ctx.currentTime + delay,
		length,
		volume,
		cancelled: () => requested !== generation
	});
	if (!source) return;
	// Stopped in the moment between booking the note and getting here.
	if (requested !== generation) {
		source.stop();
		return;
	}
	playing.add(source);
	source.onended = () => playing.delete(source);
}

/** Strum notes low to high, `spread` seconds apart: now, or at `at` on the audio clock. */
export function strum(
	midis: readonly number[],
	{ spread = 0.035, at = NaN, length = 2.4 } = {}
): void {
	midis.forEach((m, i) => {
		const delay = i * spread;
		void play(m, { delay, at: at + delay, length, volume: 0.75 });
	});
}

/** Silence everything that is still ringing. */
export function stopAll(): void {
	generation++;
	for (const s of playing) {
		try {
			s.stop();
		} catch {
			// Already stopped.
		}
	}
	playing.clear();
}
