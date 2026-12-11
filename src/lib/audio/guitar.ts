/**
 * Plays guitar notes in the browser: nylon-string samples (FluidR3_GM, CC BY 3.0),
 * one mp3 per note from E2 (MIDI 40) to E6 (MIDI 88) in static/sounds/guitar.
 * Each note is fetched the first time it is needed. Browsers only start audio after
 * a click or key press, so the first call has to come from one.
 */
import { asset } from '$app/paths';

export const LOWEST = 40;
export const HIGHEST = 88;

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
const buffers = new Map<number, Promise<AudioBuffer | null>>();
const playing = new Set<AudioBufferSourceNode>();

function context(): { ctx: AudioContext; out: GainNode } {
	if (!ctx || !out) {
		ctx = new AudioContext();
		out = ctx.createGain();
		out.gain.value = 0.8;
		out.connect(ctx.destination);
	}
	if (ctx.state === 'suspended') void ctx.resume();
	return { ctx, out };
}

// Raw mp3 bytes can be fetched any time; decoding needs the audio context, made on the first play.
const files = new Map<number, Promise<ArrayBuffer | null>>();

function fetchFile(midi: number): Promise<ArrayBuffer | null> {
	let file = files.get(midi);
	if (!file) {
		const url = asset(`/sounds/guitar/${midi}.mp3` as Parameters<typeof asset>[0]);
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

/** Play one note `delay` seconds from now; it rings for `length` seconds, then fades out. */
export async function play(midi: number, { delay = 0, length = 1.6, volume = 0.9 } = {}) {
	if (midi < LOWEST || midi > HIGHEST) return;
	const { ctx, out } = context();
	const buffer = await load(midi);
	if (!buffer) return;
	const start = ctx.currentTime + delay;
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
	for (const s of playing) {
		try {
			s.stop();
		} catch {
			// Already stopped.
		}
	}
	playing.clear();
}
