/**
 * Metronome clicks on the Web Audio clock. A timer wakes every 25 ms and books the clicks
 * that fall in the next 100 ms at exact audio times, so timer jitter never shifts the beat
 * (the usual "lookahead" scheduler). The click is a short synthesized blip: higher and
 * louder on the accented first beat.
 */
import { isAccent, type Meter } from '../state/metronome.ts';
import { audioContext } from './context.ts';

const WAKE_MS = 25;
const AHEAD_S = 0.1;

/** Gets the audio time of each beat, its length in seconds and its place in the bar (0 = first). */
export type BeatListener = (time: number, seconds: number, beat: number) => void;

export interface Metronome {
	/**
	 * Follow the beats, whether or not they click. The clock keeps one bar for everyone:
	 * with `onBar` the listener joins at the next bar line (at once if nothing runs yet).
	 */
	follow(listener: BeatListener, options?: { onBar?: boolean }): () => void;
	start(): void;
	stop(): void;
	readonly running: boolean;
	setBpm(bpm: number): void;
	setBeats(beats: Meter): void;
	/** 0–100. */
	setVolume(volume: number): void;
}

/** `onBeat` gets the beat index (0 = first of the bar) as each click sounds, and -1 on stop. */
export function createMetronome(
	settings: { bpm: number; beats: Meter; volume: number },
	onBeat: (beat: number) => void
): Metronome {
	let { bpm, beats, volume } = settings;
	let ctx: AudioContext | null = null;
	let out: GainNode | null = null;
	let timer: ReturnType<typeof setInterval> | null = null;
	let audible = false;
	const listeners = new Set<BeatListener>();
	let nextTime = 0;
	let beat = 0;
	const pending = new Set<ReturnType<typeof setTimeout>>();
	const booked = new Set<OscillatorNode>();

	// Volume is a fader: square it so the low end is usable.
	const gainFor = (v: number) => (v / 100) ** 2;

	function click(ctx: AudioContext, out: GainNode, time: number, accent: boolean) {
		const osc = ctx.createOscillator();
		osc.type = 'triangle';
		osc.frequency.value = accent ? 1760 : 1320;
		const env = ctx.createGain();
		const peak = accent ? 1 : 0.6;
		env.gain.setValueAtTime(0, time);
		env.gain.linearRampToValueAtTime(peak, time + 0.002);
		env.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
		osc.connect(env).connect(out);
		osc.start(time);
		osc.stop(time + 0.06);
		booked.add(osc);
		osc.onended = () => booked.delete(osc);
	}

	function schedule() {
		if (!ctx || !out) return;
		while (nextTime < ctx.currentTime + AHEAD_S) {
			if (nextTime < ctx.currentTime - 0.1) nextTime = ctx.currentTime + 0.05;
			for (const listener of listeners) listener(nextTime, 60 / bpm, beat);
			if (audible) {
				const b = beat;
				click(ctx, out, nextTime, isAccent(b, beats));
				const id = setTimeout(
					() => {
						pending.delete(id);
						onBeat(b);
					},
					Math.max(0, (nextTime - ctx.currentTime) * 1000)
				);
				pending.add(id);
			}
			beat = (beat + 1) % beats;
			nextTime += 60 / bpm;
		}
	}

	function ensureClock() {
		if (timer) return;
		ctx = audioContext();
		if (!out) {
			out = ctx.createGain();
			out.gain.value = gainFor(volume);
			out.connect(ctx.destination);
		}
		beat = 0;
		nextTime = ctx.currentTime + 0.05;
		timer = setInterval(schedule, WAKE_MS);
		schedule();
	}
	function release() {
		if (audible || listeners.size) return;

		if (timer) clearInterval(timer);
		timer = null;
	}
	return {
		get running() {
			return audible;
		},
		follow(listener, { onBar = false } = {}) {
			let joined = !onBar;
			const own: BeatListener = (time, seconds, b) => {
				joined ||= b === 0;
				if (joined) listener(time, seconds, b);
			};
			listeners.add(own);
			ensureClock();
			return () => {
				listeners.delete(own);
				release();
			};
		},
		start() {
			if (audible) return;
			// A clock that already runs for a practice or the backing track keeps its bar.
			audible = true;
			ensureClock();
		},
		stop() {
			audible = false;
			release();
			for (const id of pending) clearTimeout(id);
			pending.clear();
			// Clicks already booked for the next few milliseconds must not sound after a stop.
			for (const osc of booked) {
				try {
					osc.stop();
				} catch {
					// Already ended.
				}
			}
			booked.clear();
			onBeat(-1);
		},
		setBpm(value) {
			bpm = value;
		},
		setBeats(value) {
			beats = value;
			beat %= beats;
		},
		setVolume(value) {
			volume = value;
			if (ctx && out) out.gain.setTargetAtTime(gainFor(volume), ctx.currentTime, 0.02);
		}
	};
}
