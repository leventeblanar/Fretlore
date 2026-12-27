<script lang="ts">
	import { tempo } from '#lib/state/tempo.svelte.ts';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { onDestroy, onMount } from 'svelte';
	import Minus from '@lucide/svelte/icons/minus';
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import Plus from '@lucide/svelte/icons/plus';
	import Timer from '@lucide/svelte/icons/timer';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import X from '@lucide/svelte/icons/x';
	import SegmentedControl from './SegmentedControl.svelte';
	import { createMetronome, type Metronome } from '#lib/audio/metronome.ts';
	import {
		DEFAULT_SETTINGS,
		MAX_BPM,
		METERS,
		MIN_BPM,
		STORAGE_KEY,
		clampBpm,
		isAccent,
		parseSettings,
		serializeSettings,
		stepBpm
	} from '#lib/state/metronome.ts';

	const bpm = $derived(tempo.bpm);
	const beats = $derived(tempo.beats);
	let volume = $state(DEFAULT_SETTINGS.volume);
	let running = $state(false);
	/** The beat that is sounding now, -1 when stopped. */
	let current = $state(-1);

	let dialog: HTMLDialogElement;
	const titleId = $props.id();
	let metronome: Metronome | null = null;

	const meterOptions = METERS.map((m) => ({ value: m, label: `${m}/4` }));

	// Settings live in localStorage: read them in the browser, then keep them saved.
	let loaded = $state(false);
	onMount(() => {
		try {
			({
				bpm: tempo.bpm,
				beats: tempo.beats,
				volume
			} = parseSettings(localStorage.getItem(STORAGE_KEY)));
		} catch {
			// Storage blocked: keep the defaults.
		}
		metronome = createMetronome({ bpm: tempo.bpm, beats, volume }, (beat) => (current = beat));
		tempo.clock = metronome;
		loaded = true;
	});

	$effect(() => {
		const settings = serializeSettings({ bpm, beats, volume });
		if (!loaded) return;
		try {
			localStorage.setItem(STORAGE_KEY, settings);
		} catch {
			// Storage full or blocked: the settings just are not remembered.
		}
	});

	// Read the settings before touching the metronome: `metronome` is not reactive, so while
	// it is still null an optional call would skip the reads and the effect would never rerun.
	$effect(() => {
		const settings = { bpm, beats, volume };
		metronome?.setBpm(settings.bpm);
		metronome?.setBeats(settings.beats);
		metronome?.setVolume(settings.volume);
	});

	/** Shown on the buttons while space would press them. */
	const key = $derived(tempo.space === 'metronome' ? ` (${t().common.space})` : '');

	function toggle() {
		if (!metronome) return;
		tempo.space = 'metronome';
		if (metronome.running) metronome.stop();
		else metronome.start();
		running = metronome.running;
	}

	onDestroy(() => {
		stopHold();
		if (metronome) {
			metronome.stop();
			tempo.clock = null;
		}
	});

	// The window: a modal dialog, closed with Escape, the close button or a click outside.
	function onBackdrop(event: PointerEvent) {
		if (event.target === dialog) dialog.close();
	}

	// Tempo buttons: a click steps by one; held down they jump by ten, repeating.
	const HOLD_DELAY = 400;
	const HOLD_REPEAT = 250;
	let holdTimer: ReturnType<typeof setTimeout> | undefined;
	let held = false;

	function startHold(event: PointerEvent, direction: 1 | -1) {
		if (event.button !== 0) return;
		stopHold();
		held = false;
		holdTimer = setTimeout(function jump() {
			held = true;
			tempo.bpm = stepBpm(tempo.bpm, direction, true);
			holdTimer = setTimeout(jump, HOLD_REPEAT);
		}, HOLD_DELAY);
	}

	function stopHold() {
		clearTimeout(holdTimer);
		holdTimer = undefined;
	}

	function step(direction: 1 | -1) {
		// A hold already moved the tempo: the click that ends it adds nothing.
		if (held) {
			held = false;
			return;
		}
		tempo.bpm = stepBpm(tempo.bpm, direction);
	}

	// The number: drag it up or down to change the tempo, click it to type.
	const PX_PER_BPM = 4;
	let field: HTMLInputElement;
	let drag: { id: number; y: number; bpm: number; moved: boolean } | null = null;

	function onFieldDown(event: PointerEvent) {
		// While typing, the pointer places the caret as usual.
		if (document.activeElement === field || event.button !== 0) return;
		event.preventDefault();
		field.setPointerCapture(event.pointerId);
		drag = { id: event.pointerId, y: event.clientY, bpm: tempo.bpm, moved: false };
	}

	function onFieldMove(event: PointerEvent) {
		if (!drag || event.pointerId !== drag.id) return;
		const dy = drag.y - event.clientY;
		if (!drag.moved && Math.abs(dy) < PX_PER_BPM) return;
		drag.moved = true;
		tempo.bpm = clampBpm(drag.bpm + dy / PX_PER_BPM, drag.bpm);
	}

	function onFieldUp(event: PointerEvent) {
		if (!drag || event.pointerId !== drag.id) return;
		const moved = drag.moved;
		drag = null;
		if (!moved && event.type === 'pointerup') {
			field.focus();
			field.select();
		}
	}

	function commitBpm(event: Event & { currentTarget: HTMLInputElement }) {
		tempo.bpm = clampBpm(event.currentTarget.value, bpm);
		// The value may be clamped back to what it was, which would not redraw the field.
		event.currentTarget.value = String(tempo.bpm);
	}

	function onFieldKey(event: KeyboardEvent & { currentTarget: HTMLInputElement }) {
		const steps: Record<string, [1 | -1, boolean]> = {
			ArrowUp: [1, false],
			ArrowDown: [-1, false],
			PageUp: [1, true],
			PageDown: [-1, true]
		};
		const move = steps[event.key];
		if (move) {
			event.preventDefault();
			tempo.bpm = stepBpm(clampBpm(event.currentTarget.value, bpm), ...move);
			event.currentTarget.value = String(tempo.bpm);
		} else if (event.key === 'Enter') {
			event.currentTarget.blur();
		}
	}

	/**
	 * Space starts and stops the metronome or the backing track, whichever was used last, unless
	 * the focus is in a field that types or opens.
	 */
	function onkeydown(event: KeyboardEvent) {
		if (event.key !== ' ' || event.repeat || event.defaultPrevented) return;
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target;
		if (
			target instanceof HTMLElement &&
			(target.isContentEditable ||
				target.closest('input:not([type="range"], [type="radio"]), textarea, select') !== null)
		) {
			return;
		}
		event.preventDefault();
		spaceHandled = true;
		if (tempo.space === 'backing' && tempo.toggleBacking) tempo.toggleBacking();
		else toggle();
	}

	// Some browsers click a focused button on the space keyup: swallow that too.
	let spaceHandled = false;
	function onkeyup(event: KeyboardEvent) {
		if (event.key !== ' ' || !spaceHandled) return;
		spaceHandled = false;
		event.preventDefault();
	}
</script>

<svelte:window {onkeydown} {onkeyup} />

<div class="metronome">
	<button
		class="open"
		onclick={() => dialog.showModal()}
		aria-haspopup="dialog"
		aria-label="{t().metronome.settings}: {bpm} BPM"
	>
		<Timer size={18} strokeWidth={1.75} aria-hidden="true" />
		<span class="name">{t().metronome.title}</span>
		<span class="tempo">{bpm}<small>BPM</small></span>
	</button>

	<button
		class="play"
		class:running
		onclick={toggle}
		aria-label={(running ? t().metronome.stop : t().metronome.start) + key}
		title={(running ? t().metronome.stopShort : t().metronome.startShort) + key}
	>
		{#if running}
			<Pause size={18} strokeWidth={1.75} aria-hidden="true" />
		{:else}
			<Play size={18} strokeWidth={1.75} aria-hidden="true" />
		{/if}
	</button>
</div>

<dialog bind:this={dialog} aria-labelledby={titleId} onpointerdown={onBackdrop}>
	<div class="window">
		<div class="titlebar">
			<h2 id={titleId}>{t().metronome.title}</h2>
			<button class="close" onclick={() => dialog.close()} aria-label={t().metronome.close}>
				<X size={18} strokeWidth={1.75} aria-hidden="true" />
			</button>
		</div>

		<div class="display">
			<button
				class="step"
				onclick={() => step(-1)}
				onpointerdown={(e) => startHold(e, -1)}
				onpointerup={stopHold}
				onpointerleave={stopHold}
				onpointercancel={stopHold}
				oncontextmenu={(e) => e.preventDefault()}
				disabled={bpm <= MIN_BPM}
				aria-label={t().metronome.slower}
				title={t().metronome.slower}
			>
				<Minus size={22} strokeWidth={2} aria-hidden="true" />
			</button>

			<label class="readout">
				<input
					bind:this={field}
					type="text"
					inputmode="numeric"
					autocomplete="off"
					value={bpm}
					onchange={commitBpm}
					onkeydown={onFieldKey}
					onpointerdown={onFieldDown}
					onpointermove={onFieldMove}
					onpointerup={onFieldUp}
					onpointercancel={onFieldUp}
					aria-label={t().metronome.tempo}
					title={t().metronome.tempoHint}
				/>
				<span aria-hidden="true">BPM</span>
			</label>

			<button
				class="step"
				onclick={() => step(1)}
				onpointerdown={(e) => startHold(e, 1)}
				onpointerup={stopHold}
				onpointerleave={stopHold}
				onpointercancel={stopHold}
				oncontextmenu={(e) => e.preventDefault()}
				disabled={bpm >= MAX_BPM}
				aria-label={t().metronome.faster}
				title={t().metronome.faster}
			>
				<Plus size={22} strokeWidth={2} aria-hidden="true" />
			</button>
		</div>

		<p class="hint">{t().metronome.tempoHint}</p>

		<div class="dots" aria-hidden="true">
			{#each { length: beats }, i (i)}
				<span class:on={current === i} class:accent={isAccent(i, beats)}></span>
			{/each}
		</div>

		<div class="row">
			<span class="label">{t().metronome.meter}</span>
			<SegmentedControl
				label={t().metronome.meter}
				options={meterOptions}
				bind:value={tempo.beats}
			/>
		</div>

		<label class="row volume">
			<span class="label">{t().metronome.volume}</span>
			<Volume2 size={18} strokeWidth={1.75} aria-hidden="true" />
			<input type="range" min="0" max="100" step="1" bind:value={volume} />
		</label>

		<button class="start" class:running onclick={toggle}>
			{#if running}
				<Pause size={18} strokeWidth={1.75} aria-hidden="true" />
				{t().metronome.stopShort}{key}
			{:else}
				<Play size={18} strokeWidth={1.75} aria-hidden="true" />
				{t().metronome.startShort}{key}
			{/if}
		</button>
	</div>
</dialog>

<style>
	.metronome {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}

	button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-2);
		height: 36px;
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		background: var(--color-surface);
		color: var(--color-text);
		font: inherit;
		cursor: pointer;
		transition:
			background-color var(--duration),
			border-color var(--duration),
			color var(--duration);
	}

	button:hover:not(:disabled) {
		background: var(--color-surface-hover);
	}

	button:disabled {
		opacity: 0.4;
		cursor: default;
	}

	button:focus-visible,
	input:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}

	.play {
		width: 36px;
	}

	.play.running,
	.start.running {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
		color: var(--color-primary);
	}

	.open {
		padding: 0 var(--space-3);
		font-size: 13px;
		font-weight: 500;
	}

	.open .tempo {
		font-family: var(--font-mono);
	}

	.open small {
		margin-left: var(--space-1);
		color: var(--color-text-muted);
		font-size: 11px;
	}

	/* The window */
	dialog {
		width: min(360px, calc(100vw - 2 * var(--space-4)));
		padding: 0;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-lg);
		background: var(--gradient-panel);
		color: var(--color-text);
		box-shadow: var(--shadow-panel);
	}

	dialog::backdrop {
		background: rgb(0 0 0 / 55%);
	}

	.window {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		padding: var(--space-4) var(--space-5) var(--space-5);
	}

	.titlebar {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	h2 {
		margin: 0;
		color: var(--color-text-muted);
		font-size: 12px;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.close {
		width: 32px;
		height: 32px;
		margin-right: calc(-1 * var(--space-2));
		border-color: transparent;
		background: transparent;
		color: var(--color-text-muted);
	}

	.display {
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: center;
		gap: var(--space-3);
		padding: var(--space-4);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-header);
	}

	.step {
		width: 48px;
		height: 48px;
		border-radius: var(--radius-pill);
		touch-action: none;
		user-select: none;
		-webkit-touch-callout: none;
	}

	.readout {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-1);
		color: var(--color-text-muted);
		font-size: 11px;
		font-weight: 600;
		letter-spacing: 0.08em;
	}

	.readout input {
		width: 100%;
		max-width: 140px;
		padding: 0;
		border: 0;
		border-radius: var(--radius-sm);
		background: transparent;
		color: var(--color-text);
		font-family: var(--font-mono);
		font-size: 48px;
		font-weight: 500;
		line-height: 1.1;
		text-align: center;
		cursor: ns-resize;
		touch-action: none;
		user-select: none;
	}

	.readout input:focus {
		cursor: text;
		user-select: text;
	}

	.hint {
		margin: calc(-1 * var(--space-2)) 0 0;
		color: var(--color-text-muted);
		font-size: 12px;
		text-align: center;
	}

	.dots {
		display: flex;
		justify-content: center;
		gap: var(--space-2);
	}

	.dots span {
		width: 12px;
		height: 12px;
		border-radius: var(--radius-pill);
		background: var(--color-border-strong);
	}

	.dots span.on {
		background: var(--color-text);
	}

	.dots span.on.accent {
		background: var(--color-primary);
	}

	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
	}

	.label {
		color: var(--color-text-muted);
		font-size: 13px;
		font-weight: 500;
	}

	.volume {
		color: var(--color-text-muted);
	}

	.volume .label {
		margin-right: auto;
	}

	.volume input {
		width: 140px;
		accent-color: var(--color-text-secondary);
		cursor: pointer;
	}

	.start {
		height: 44px;
		font-weight: 600;
	}

	/* Narrow screens: icon and tempo only in the header, then the tempo alone */
	@media (max-width: 767px) {
		.open .name {
			display: none;
		}
	}

	@media (max-width: 480px) {
		.open {
			padding: 0 var(--space-2);
		}

		.open > :global(svg) {
			display: none;
		}
	}
</style>
