/**
 * The one AudioContext the app shares (guitar samples and metronome). Browsers only
 * start audio after a click or key press, so the first call has to come from one.
 */
let ctx: AudioContext | null = null;

export function audioContext(): AudioContext {
	ctx ??= new AudioContext();
	if (ctx.state === 'suspended') void ctx.resume();
	return ctx;
}
