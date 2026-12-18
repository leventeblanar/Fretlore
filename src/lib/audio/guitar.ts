/**
 * Plays guitar notes in the browser: nylon-string samples (FluidR3_GM, CC BY 3.0),
 * one mp3 per note from E1 (MIDI 28) to E6 (MIDI 88) in static/sounds/guitar.
 * Each note is fetched the first time it is needed.
 */
import { asset } from '$app/paths';
import { audioContext } from './context.ts';

export const LOWEST = 28;
export const HIGHEST = 88;

let out: GainNode | null = null;
const buffers = new Map<number, Promise<AudioBuffer | null>>();
let generation = 0;
const playing = new Set<AudioBufferSourceNode>();

function context(): { ctx: AudioContext; out: GainNode } {
	const ctx = audioContext();
	if (!out) {
		out = ctx.createGain();
		out.gain.value = 0.8;
		out.connect(ctx.destination);
	}
	return { ctx, out };
}

// Raw mp3 bytes can be fetched any time; decoding needs the audio context, made on the first play.
const files = new Map<number, Promise<ArrayBuffer | null>>();

function fetchFile(midi: number): Promise<ArrayBuffer | null> {
	let file = files.get(midi);
	if (!file) {
		const url = asset(`sounds/guitar/${midi}.mp3` as Parameters<typeof asset>[0]);
		file = fetch(url)
			.then((r) => (r.ok ? r.arrayBuffer() : null))
			.catch(() => null);
		files.set(midi, file);
	}
	return file;
}

function load(midi: number): Promise<AudioBuffer | null> {
	let buffer = buffers.get(midi);
	if (!buffer) {
		const { ctx } = context();
		buffer = fetchFile(midi)
			.then((data) => (data ? ctx.decodeAudioData(data.slice(0)) : null))
			.catch(() => null);
		buffers.set(midi, buffer);
	}
	return buffer;
}

/** Fetch these notes now, so the first play does not wait for the network. */
export function preload(midis: readonly number[]): void {
	for (const m of midis) if (m >= LOWEST && m <= HIGHEST) void fetchFile(m);
}

export async function prepare(midis: readonly number[]) {
	return (await Promise.all([...new Set(midis)].map(load))).every(Boolean);
}

/** Play one note `delay` seconds from now; it rings for `length` seconds, then fades out. */
export async function play(midi: number, { delay = 0, length = 1.6, volume = 0.9, at = NaN } = {}) {
	if (midi < LOWEST || midi > HIGHEST) return;
	const { ctx, out } = context();
	const requested = generation;
	const buffer = await load(midi);
	if (!buffer || requested !== generation) return;
	const start = Number.isFinite(at) ? Math.max(ctx.currentTime, at) : ctx.currentTime + delay;
	const source = ctx.createBufferSource();
	source.buffer = buffer;
	const gain = ctx.createGain();
	gain.gain.setValueAtTime(volume, start);
	gain.gain.setValueAtTime(volume, start + length * 0.7);
	gain.gain.exponentialRampToValueAtTime(0.001, start + length);
	source.connect(gain).connect(out);
	source.start(start);
	source.stop(start + length + 0.05);
	playing.add(source);
	source.onended = () => playing.delete(source);
}

/** Strum notes low to high, `spread` seconds apart. */
export function strum(midis: readonly number[], spread = 0.035): void {
	midis.forEach((m, i) => void play(m, { delay: i * spread, length: 2.4, volume: 0.75 }));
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
