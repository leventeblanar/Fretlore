/**
 * A bank of sampled notes, one mp3 per MIDI number in static/sounds/{folder}. Each note is
 * fetched the first time it is needed; whoever plays it says where the sound goes.
 */
import { asset } from '$app/paths';
import { audioContext } from './context.ts';

export interface SampleOptions {
	/** Audio time to start at; now if it is left out or already past. */
	at?: number;
	/** Seconds it rings before it has faded out. */
	length: number;
	volume: number;
	/** Checked once the sample has loaded: true = do not play it after all. */
	cancelled?: () => boolean;
}

export function createBank(folder: 'guitar' | 'bass', lowest: number, highest: number) {
	// Raw mp3 bytes can be fetched any time; decoding needs the audio context, made on the first play.
	const files = new Map<number, Promise<ArrayBuffer | null>>();
	const buffers = new Map<number, Promise<AudioBuffer | null>>();
	const has = (midi: number) => midi >= lowest && midi <= highest;

	function fetchFile(midi: number): Promise<ArrayBuffer | null> {
		let file = files.get(midi);
		if (!file) {
			const url = asset(`sounds/${folder}/${midi}.mp3` as Parameters<typeof asset>[0]);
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
			const ctx = audioContext();
			buffer = fetchFile(midi)
				.then((data) => (data ? ctx.decodeAudioData(data.slice(0)) : null))
				.catch(() => null);
			buffers.set(midi, buffer);
		}
		return buffer;
	}

	return {
		/** Fetch these notes now, so the first play does not wait for the network. */
		preload(midis: readonly number[]): void {
			for (const m of midis) if (has(m)) void fetchFile(m);
		},
		/** Fetch and decode; false if any of them is not available. */
		async prepare(midis: readonly number[]): Promise<boolean> {
			return (await Promise.all([...new Set(midis)].map(load))).every(Boolean);
		},
		async play(
			midi: number,
			out: AudioNode,
			{ at = 0, length, volume, cancelled }: SampleOptions
		): Promise<AudioBufferSourceNode | null> {
			if (!has(midi)) return null;
			const ctx = audioContext();
			const buffer = await load(midi);
			if (!buffer || cancelled?.()) return null;
			const start = Math.max(ctx.currentTime, at);
			const source = ctx.createBufferSource();
			source.buffer = buffer;
			const gain = ctx.createGain();
			gain.gain.setValueAtTime(volume, start);
			gain.gain.setValueAtTime(volume, start + length * 0.7);
			gain.gain.exponentialRampToValueAtTime(0.001, start + length);
			source.connect(gain).connect(out);
			source.start(start);
			source.stop(start + length + 0.05);
			return source;
		}
	};
}
