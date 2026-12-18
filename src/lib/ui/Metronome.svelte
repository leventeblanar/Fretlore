<script lang="ts">
	import { tempo } from '#lib/state/tempo.svelte.ts';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { onDestroy, onMount } from 'svelte';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import Timer from '@lucide/svelte/icons/timer';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import { createMetronome, type Metronome } from '#lib/audio/metronome.ts';
	import {
		DEFAULT_SETTINGS,
		MAX_BPM,
		METERS,
		MIN_BPM,
		STORAGE_KEY,
		clampBpm,
		isAccent,
		isMeter,
		parseSettings,
		serializeSettings
	} from '#lib/state/metronome.ts';

	const bpm = $derived(tempo.bpm);
	let beats = $state(DEFAULT_SETTINGS.beats);
	let volume = $state(DEFAULT_SETTINGS.volume);
	let running = $state(false);
	/** The beat that is sounding now, -1 when stopped. */
	let current = $state(-1);
	/** Below 768px the controls fold into a panel under the header. */
	let open = $state(false);

	let root: HTMLDivElement;
	const panelId = $props.id();
	let metronome: Metronome | null = null;

	// Settings live in localStorage: read them in the browser, then keep them saved.
	let loaded = $state(false);
	onMount(() => {
		try {
			({ bpm: tempo.bpm, beats, volume } = parseSettings(localStorage.getItem(STORAGE_KEY)));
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

	function toggle() {
		if (!metronome) return;
		if (metronome.running) metronome.stop();
		else metronome.start();
		running = metronome.running;
	}

	onDestroy(() => {
		if (metronome) {
			metronome.stop();
			tempo.clock = null;
		}
	});

	function commitBpm(event: Event & { currentTarget: HTMLInputElement }) {
		tempo.bpm = clampBpm(event.currentTarget.value, bpm);
		// The value may be clamped back to what it was, which would not redraw the field.
		event.currentTarget.value = String(tempo.bpm);
	}

	function onMeter(event: Event & { currentTarget: HTMLSelectElement }) {
		const value = Number(event.currentTarget.value);
		if (isMeter(value)) beats = value;
	}

	/** Space starts and stops the metronome, unless the focus is in a field that types or opens. */
	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') open = false;
		if (event.key !== ' ' || event.repeat || event.defaultPrevented) return;
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target;
		if (
			target instanceof HTMLElement &&
			(target.isContentEditable ||
				target.closest('input:not([type="range"]), textarea, select') !== null)
		) {
			return;
		}
		event.preventDefault();
		spaceHandled = true;
		toggle();
	}

	// Some browsers click a focused button on the space keyup: swallow that too.
	let spaceHandled = false;
	function onkeyup(event: KeyboardEvent) {
		if (event.key !== ' ' || !spaceHandled) return;
		spaceHandled = false;
		event.preventDefault();
	}

	function onpointerdown(event: PointerEvent) {
		if (open && !root.contains(event.target as Node)) open = false;
	}
</script>

<svelte:window {onkeydown} {onkeyup} {onpointerdown} />

<div class="metronome" class:open bind:this={root}>
	<button
		class="play"
		class:running
		onclick={toggle}
		aria-label={running ? t().metronome.stop : t().metronome.start}
		title={running ? t().metronome.stopShort : t().metronome.startShort}
	>
		{#if running}
			<Pause size={18} strokeWidth={1.75} aria-hidden="true" />
		{:else}
			<Play size={18} strokeWidth={1.75} aria-hidden="true" />
		{/if}
	</button>

	<button
		class="toggle"
		onclick={() => (open = !open)}
		aria-label={t().metronome.settings}
		aria-expanded={open}
		aria-controls={panelId}
	>
		<Timer size={18} strokeWidth={1.75} aria-hidden="true" />
		<span>{bpm}</span>
	</button>

	<div class="controls" id={panelId}>
		<div class="dots" aria-hidden="true">
			{#each { length: beats }, i (i)}
				<span class:on={current === i} class:accent={isAccent(i, beats)}></span>
			{/each}
		</div>

		<label class="bpm">
			<input
				type="number"
				min={MIN_BPM}
				max={MAX_BPM}
				step="1"
				value={bpm}
				onchange={commitBpm}
				aria-label={t().metronome.tempo}
			/>
			<span aria-hidden="true">BPM</span>
		</label>

		<div class="meter">
			<select value={String(beats)} onchange={onMeter} aria-label={t().metronome.meter}>
				{#each METERS as m (m)}
					<option value={String(m)}>{m}/4</option>
				{/each}
			</select>
			<ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" />
		</div>

		<label class="volume">
			<Volume2 size={18} strokeWidth={1.75} aria-hidden="true" />
			<input
				type="range"
				min="0"
				max="100"
				step="1"
				bind:value={volume}
				aria-label={t().metronome.volume}
			/>
		</label>
	</div>
</div>

<style>
	.metronome {
		position: relative;
		display: flex;
		align-items: center;
		gap: var(--space-2);
		margin-left: auto;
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

	button:hover {
		background: var(--color-surface-hover);
	}

	button:focus-visible,
	input:focus-visible,
	select:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}

	.play {
		width: 36px;
	}

	.play.running {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
		color: var(--color-primary);
	}

	.toggle {
		display: none;
		padding: 0 var(--space-3);
		font-family: var(--font-mono);
		font-size: 13px;
	}

	.controls {
		display: flex;
		align-items: center;
		gap: var(--space-3);
	}

	.dots {
		display: flex;
		gap: var(--space-1);
	}

	.dots span {
		width: 8px;
		height: 8px;
		border-radius: var(--radius-pill);
		background: var(--color-border-strong);
	}

	.dots span.on {
		background: var(--color-text);
	}

	.dots span.on.accent {
		background: var(--color-primary);
	}

	.bpm {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		font-size: 12px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.bpm input {
		width: 64px;
		height: 36px;
		padding: 0 var(--space-2);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		background: var(--color-header);
		color: var(--color-text);
		font-family: var(--font-mono);
		font-size: 14px;
		text-align: center;
	}

	.meter {
		position: relative;
	}

	.meter select {
		height: 36px;
		padding: 0 var(--space-8) 0 var(--space-3);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		background: var(--color-header);
		color: var(--color-text);
		font-family: var(--font-mono);
		font-size: 14px;
		appearance: none;
		cursor: pointer;
	}

	.meter select:hover,
	.bpm input:hover {
		border-color: var(--color-text-muted);
	}

	.meter option {
		background: var(--color-surface);
		color: var(--color-text);
	}

	.meter :global(svg) {
		position: absolute;
		top: 50%;
		right: var(--space-2);
		transform: translateY(-50%);
		color: var(--color-text-muted);
		pointer-events: none;
	}

	.volume {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		color: var(--color-text-muted);
	}

	.volume input {
		width: 96px;
		accent-color: var(--color-text-secondary);
		cursor: pointer;
	}

	/* Narrow screens: play button and a toggle; the rest opens in a panel */
	@media (max-width: 767px) {
		.toggle {
			display: inline-flex;
		}

		.controls {
			display: none;
			position: absolute;
			top: calc(100% + var(--space-3));
			right: 0;
			z-index: 10;
			flex-direction: column;
			align-items: stretch;
			gap: var(--space-4);
			width: 240px;
			padding: var(--space-4);
			border: 1px solid var(--color-border);
			border-radius: var(--radius-lg);
			background: var(--gradient-panel);
			box-shadow: var(--shadow-panel);
		}

		.open .controls {
			display: flex;
		}

		.dots {
			justify-content: center;
		}

		.bpm input {
			flex: 1;
		}

		.meter select {
			width: 100%;
		}

		.volume input {
			flex: 1;
		}
	}
</style>
