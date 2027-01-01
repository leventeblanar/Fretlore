<script lang="ts">
	/** A chord on a ruler of semitones: every tone above the root is a slider. */
	import { t } from '#lib/i18n/locale.svelte.ts';
	import type { Chord } from '#lib/theory/chords.ts';
	import { STACK_RANGES } from '#lib/theory/harmony.ts';

	interface Props {
		chord: Chord;
		/** Semitones of the third, the fifth and the seventh. */
		offsets: number[];
	}

	let { chord, offsets = $bindable() }: Props = $props();

	const text = $derived(t().theory.chord);
	const COLUMNS = 12;
	let ruler = $state<HTMLDivElement>();
	let dragging = $state<number | null>(null);

	function move(i: number, to: number) {
		const [low, high] = STACK_RANGES[i] ?? [0, 0];
		const next = Math.min(high, Math.max(low, to));
		if (next !== offsets[i]) offsets = offsets.map((n, at) => (at === i ? next : n));
	}

	function onkeydown(event: KeyboardEvent, i: number) {
		const now = offsets[i] ?? 0;
		const to = {
			ArrowRight: now + 1,
			ArrowUp: now + 1,
			ArrowLeft: now - 1,
			ArrowDown: now - 1,
			Home: 0,
			End: COLUMNS
		}[event.key];
		if (to === undefined) return;
		event.preventDefault();
		move(i, to);
	}

	function onpointermove(event: PointerEvent) {
		const box = ruler?.getBoundingClientRect();
		if (dragging === null || !box) return;
		move(dragging, Math.round(((event.clientX - box.left) / box.width) * COLUMNS));
	}
	const release = () => (dragging = null);
</script>

<svelte:window {onpointermove} onpointerup={release} onpointercancel={release} />

<div class="scroller">
	<div class="stack" role="group" aria-label={text.stack}>
		<div class="ruler" bind:this={ruler}>
			<div class="line" aria-hidden="true"></div>
			{#each { length: COLUMNS + 1 }, n (n)}
				<span class="tick" style="--at: {n}" aria-hidden="true">{n}</span>
			{/each}
			{#each { length: offsets.length }, i (i)}
				{@const [low, high] = STACK_RANGES[i] ?? [0, 0]}
				<span class="range" style="--at: {low}; --size: {high - low}" aria-hidden="true"></span>
			{/each}
			<span class="tone root" style="--at: 0">
				<strong>{chord.root}</strong><small>1</small>
			</span>
			{#each offsets as semitones, i (i)}
				{@const [low, high] = STACK_RANGES[i] ?? [0, 0]}
				{@const tone = chord.tones[i + 1]}
				<span
					class="tone"
					class:dragging={dragging === i}
					style="--at: {semitones}"
					role="slider"
					tabindex="0"
					aria-label={text.tones[i]}
					aria-valuemin={low}
					aria-valuemax={high}
					aria-valuenow={semitones}
					aria-valuetext={text.tone(text.tones[i] ?? '', tone?.name ?? '', semitones)}
					onkeydown={(e) => onkeydown(e, i)}
					onpointerdown={() => (dragging = i)}
				>
					<strong>{tone?.name}</strong><small>{tone?.label}</small>
				</span>
			{/each}
		</div>
	</div>
</div>

<style>
	.scroller {
		width: 100%;
		overflow-x: auto;
		overscroll-behavior-x: contain;
	}

	.stack {
		/* Tones three semitones apart still fit side by side. */
		min-width: 310px;
		max-width: 900px;
		padding: 0 28px;
	}

	.ruler {
		position: relative;
		height: 96px;
	}

	.line {
		position: absolute;
		top: 32px;
		right: 0;
		left: 0;
		height: 2px;
		background: var(--color-border-strong);
	}

	.tick,
	.range,
	.tone {
		position: absolute;
		left: calc(var(--at) * 100% / 12);
	}

	.tick {
		top: 68px;
		font: 12px var(--font-mono);
		color: var(--color-text-muted);
		transform: translateX(-50%);
	}

	/* Where a tone can go: still a third, a fifth, a seventh. */
	.range {
		top: 27px;
		width: calc(var(--size) * 100% / 12);
		height: 12px;
		border-radius: var(--radius-pill);
		background: var(--color-border-strong);
	}

	.tone {
		top: 6px;
		display: grid;
		place-content: center;
		width: 54px;
		height: 54px;
		margin-left: -27px;
		border: 2px solid var(--note-tone-outline);
		border-radius: 50%;
		background: var(--note-tone);
		line-height: 1.15;
		text-align: center;
		user-select: none;
	}

	.tone[role='slider'] {
		/* Dragging a tone must not scroll the page. */
		touch-action: none;
		cursor: grab;
		transition: left var(--duration);
	}

	.tone.dragging {
		cursor: grabbing;
		border-color: var(--color-text);
	}

	.tone small {
		font: 11px var(--font-mono);
		color: var(--color-text-secondary);
	}

	.root {
		border-color: var(--note-root);
		background: var(--note-root);
		color: var(--note-root-label);
	}

	.root small {
		color: inherit;
	}
</style>
