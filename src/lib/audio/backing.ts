/**
 * The backing band: follows the metronome's clock and books each beat's notes at exact
 * audio times. It asks for the plan at the start of every bar, so a change of scale, chord,
 * plan or style comes in on the next one.
 */
import type { BackingPlan } from '../theory/backing.ts';
import {
	BACKING_PARTS,
	BASS_HIGH,
	BASS_LOW,
	backingBar,
	countIn,
	planNotes,
	type BackingEvent,
	type BackingPart,
	type Style
} from '../theory/grooves.ts';
import { chordBeats } from '../theory/progression-generator.ts';
import { TICKS_PER_BEAT } from '../theory/progressions.ts';
import { audioContext } from './context.ts';
import { hit, prepareDrums } from './drums.ts';
import { guitarBank } from './guitar.ts';
import type { Metronome } from './metronome.ts';
import { createBank } from './samples.ts';

const bassBank = createBank<number>('bass', (m) => m >= BASS_LOW && m <= BASS_HIGH);

export interface Mix {
	/** 0–100. */
	volume: number;
	parts: Readonly<Record<BackingPart, boolean>>;
}

/** Balance of the three parts at full volume. */
const LEVEL: Readonly<Record<BackingPart, number>> = { guitar: 1.1, bass: 1.5, drums: 0.55 };
/** A sample that loads later than this is dropped: better silent than off the beat. */
const LATE_S = 0.05;

export interface Backing {
	setMix(mix: Mix): void;
	stop(): void;
}

/** Fetch and decode a plan's notes and the drums; false if some are missing. */
export const preparePlan = async (plan: BackingPlan, style: Style) => {
	const notes = planNotes(plan, style);
	const loaded = await Promise.all([
		guitarBank.prepare(notes.guitar),
		bassBank.prepare(notes.bass),
		prepareDrums()
	]);
	return loaded.every(Boolean);
};

/**
 * Start playing on the next bar line, after one bar of count-in. `onBar` gets the bar of the
 * plan as it starts to sound (-1 during the count-in). Returns the controls of this run.
 */
export function startBacking(
	clock: Metronome,
	options: {
		plan: () => BackingPlan | null;
		style: () => Style;
		beats: () => number;
		mix: Mix;
		onBar: (bar: number) => void;
	}
): Backing {
	const ctx = audioContext();
	const master = ctx.createGain();
	// Many voices at once: catch the peaks only. (The node's defaults squash the whole band.)
	const limiter = ctx.createDynamicsCompressor();
	limiter.threshold.value = -4;
	limiter.knee.value = 4;
	limiter.ratio.value = 12;
	limiter.release.value = 0.12;
	master.connect(limiter).connect(ctx.destination);
	const gains = {} as Record<BackingPart, GainNode>;
	for (const part of BACKING_PARTS) {
		gains[part] = ctx.createGain();
		gains[part].connect(master);
	}
	const timers = new Set<ReturnType<typeof setTimeout>>();
	let stopped = false;

	function setMix({ volume, parts }: Mix, glide = 0.02) {
		const set = (gain: GainNode, value: number) =>
			glide ? gain.gain.setTargetAtTime(value, ctx.currentTime, glide) : (gain.gain.value = value);
		set(master, (volume / 100) ** 2);
		for (const part of BACKING_PARTS) set(gains[part], parts[part] ? LEVEL[part] : 0);
	}
	setMix(options.mix, 0);

	function sound(event: BackingEvent, time: number, tick: number) {
		const { play, volume } = event;
		if (play.part === 'drums') {
			hit(gains.drums, play.drum, {
				at: time,
				volume,
				cancelled: () => stopped || ctx.currentTime > time + LATE_S
			});
			return;
		}
		const bank = play.part === 'bass' ? bassBank : guitarBank;
		play.midis.forEach((midi, i) => {
			const at = time + (play.part === 'guitar' ? i * 0.012 : 0);
			void bank.play(midi, gains[play.part], {
				at,
				length: event.length * tick,
				volume,
				cancelled: () => stopped || ctx.currentTime > at + LATE_S
			});
		});
	}

	let beat = 0;
	/** Bars since the plan came in; -1 = counting in. */
	let bar = -2;
	let plan: BackingPlan | null = null;
	let events: BackingEvent[] = [];

	const unfollow = clock.follow(
		(time, seconds, clockBeat) => {
			const meter = options.beats();
			const span = chordBeats(meter) as 3 | 4;
			// 1/4 and 2/4 are played as bars of four, counted here; otherwise the clock's bar rules.
			beat = meter >= 3 ? clockBeat : bar === -2 ? 0 : (beat + 1) % span;
			if (beat === 0) {
				bar++;
				if (bar >= 0) {
					const next = options.plan();
					if (next !== plan) {
						plan = next;
						bar = 0;
					}
				}
				events = bar < 0 ? countIn(span) : plan ? backingBar(plan, bar, span, options.style()) : [];
				const shown = bar < 0 || !plan ? -1 : bar % plan.bars.length;
				const id = setTimeout(
					() => {
						timers.delete(id);
						options.onBar(shown);
					},
					Math.max(0, (time - ctx.currentTime) * 1000)
				);
				timers.add(id);
			}
			const tick = seconds / TICKS_PER_BEAT;
			const from = beat * TICKS_PER_BEAT;
			for (const e of events)
				if (e.start >= from && e.start < from + TICKS_PER_BEAT)
					sound(e, time + (e.start - from) * tick, tick);
		},
		{ onBar: true }
	);

	return {
		setMix: (mix) => setMix(mix),
		stop() {
			stopped = true;
			unfollow();
			for (const id of timers) clearTimeout(id);
			timers.clear();
			// Notes already booked go silent with the output.
			master.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
			setTimeout(() => limiter.disconnect(), 150);
		}
	};
}
