/**
 * A bank of sampled notes, one mp3 per key (a MIDI number, or a drum) in static/sounds/{folder}. Each note is
 * fetched the first time it is needed; whoever plays it says where the sound goes.
 */
import { asset } from '$app/paths';
import { audioContext } from './context.ts';

export interface SampleOptions {
	/** Audio time to start at; now if it is left out or already past. */
	at?: number;
	/** Seconds it rings before it has faded out; left out, the sample plays to its end. */
	length?: number;
	volume: number;
	/** Checked once the sample has loaded: true = do not play it after all. */
	cancelled?: () => boolean;
}

export function createBank<Key extends number | string>(
	folder: 'guitar' | 'bass' | 'drums',
	has: (key: Key) => boolean
) {
	// Raw mp3 bytes can be fetched any time; decoding needs the audio context, made on the first play.
	const files = new Map<Key, Promise<ArrayBuffer | null>>();
	const buffers = new Map<Key, Promise<AudioBuffer | null>>();

	function fetchFile(key: Key): Promise<ArrayBuffer | null> {
		let file = files.get(key);
		if (!file) {
			const url = asset(`sounds/${folder}/${key}.mp3` as Parameters<typeof asset>[0]);
			file = fetch(url)
				.then((r) => (r.ok ? r.arrayBuffer() : null))
				.catch(() => null);
			files.set(key, file);
		}
		return file;
	}

	function load(key: Key): Promise<AudioBuffer | null> {
		let buffer = buffers.get(key);
		if (!buffer) {
			const ctx = audioContext();
			buffer = fetchFile(key)
				.then((data) => (data ? ctx.decodeAudioData(data.slice(0)) : null))
				.catch(() => null);
			buffers.set(key, buffer);
		}
		return buffer;
	}

	return {
		/** Fetch these notes now, so the first play does not wait for the network. */
		preload(keys: readonly Key[]): void {
			for (const m of keys) if (has(m)) void fetchFile(m);
		},
		/** Fetch and decode; false if any of them is not available. */
		async prepare(keys: readonly Key[]): Promise<boolean> {
			return (await Promise.all([...new Set(keys)].map(load))).every(Boolean);
		},
		async play(
			key: Key,
			out: AudioNode,
			{ at = 0, length, volume, cancelled }: SampleOptions
		): Promise<AudioBufferSourceNode | null> {
			if (!has(key)) return null;
			const ctx = audioContext();
			const buffer = await load(key);
			if (!buffer || cancelled?.()) return null;
			const start = Math.max(ctx.currentTime, at);
			const source = ctx.createBufferSource();
			source.buffer = buffer;
			const gain = ctx.createGain();
			gain.gain.setValueAtTime(volume, start);
			source.start(start);
			if (length !== undefined) {
				gain.gain.setValueAtTime(volume, start + length * 0.7);
				gain.gain.exponentialRampToValueAtTime(0.001, start + length);
				source.stop(start + length + 0.05);
			}
			source.connect(gain).connect(out);
			return source;
		}
	};
}
