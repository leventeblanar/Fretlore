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

export interface Metronome {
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
			nextTime += 60 / bpm;
			beat = (beat + 1) % beats;
		}
	}

	return {
		get running() {
			return timer !== null;
		},
		start() {
			if (timer) return;
			ctx = audioContext();
			if (!out) {
				out = ctx.createGain();
				out.gain.value = gainFor(volume);
				out.connect(ctx.destination);
			}
			beat = 0;
			nextTime = ctx.currentTime + 0.05;
			schedule();
			timer = setInterval(schedule, WAKE_MS);
		},
		stop() {
			if (timer) clearInterval(timer);
			timer = null;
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
