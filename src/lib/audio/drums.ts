/** A small drum kit synthesized with Web Audio: nothing to download. */
import type { Drum } from '../theory/backing.ts';

let noise: AudioBuffer | null = null;

function noiseBuffer(ctx: AudioContext): AudioBuffer {
	if (!noise) {
		noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
		const data = noise.getChannelData(0);
		for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
	}
	return noise;
}

/** A gain that jumps to `peak` at `time` and dies away in `decay` seconds. */
function envelope(ctx: AudioContext, out: AudioNode, time: number, peak: number, decay: number) {
	const env = ctx.createGain();
	env.gain.setValueAtTime(peak, time);
	env.gain.exponentialRampToValueAtTime(0.001, time + decay);
	env.connect(out);
	return env;
}

function tone(
	ctx: AudioContext,
	out: AudioNode,
	time: number,
	o: { type: OscillatorType; from: number; to: number; sweep: number; peak: number; decay: number }
) {
	const osc = ctx.createOscillator();
	osc.type = o.type;
	osc.frequency.setValueAtTime(o.from, time);
	osc.frequency.exponentialRampToValueAtTime(o.to, time + o.sweep);
	osc.connect(envelope(ctx, out, time, o.peak, o.decay));
	osc.start(time);
	osc.stop(time + o.decay);
}

function hiss(
	ctx: AudioContext,
	out: AudioNode,
	time: number,
	o: { type: BiquadFilterType; frequency: number; peak: number; decay: number }
) {
	const source = ctx.createBufferSource();
	source.buffer = noiseBuffer(ctx);
	const filter = ctx.createBiquadFilter();
	filter.type = o.type;
	filter.frequency.value = o.frequency;
	source.connect(filter).connect(envelope(ctx, out, time, o.peak, o.decay));
	source.start(time);
	source.stop(time + o.decay);
}

/** Play one hit at audio time `time`. */
export function hit(ctx: AudioContext, out: AudioNode, drum: Drum, time: number, volume: number) {
	const v = volume;
	if (drum === 'kick') {
		tone(ctx, out, time, { type: 'sine', from: 150, to: 48, sweep: 0.09, peak: v, decay: 0.28 });
		hiss(ctx, out, time, { type: 'lowpass', frequency: 1200, peak: v * 0.25, decay: 0.02 });
	} else if (drum === 'snare') {
		tone(ctx, out, time, {
			type: 'triangle',
			from: 230,
			to: 160,
			sweep: 0.05,
			peak: v * 0.45,
			decay: 0.12
		});
		hiss(ctx, out, time, { type: 'highpass', frequency: 1500, peak: v * 0.45, decay: 0.18 });
	} else if (drum === 'hat') {
		hiss(ctx, out, time, { type: 'highpass', frequency: 7500, peak: v * 0.25, decay: 0.05 });
	} else {
		tone(ctx, out, time, {
			type: 'triangle',
			from: 2100,
			to: 1700,
			sweep: 0.03,
			peak: v * 0.5,
			decay: 0.05
		});
	}
}
