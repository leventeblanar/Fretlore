<script lang="ts">
	/** The twelve notes as a clock face, with the way from one note to another as an arc. */
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { foldOctave } from '#lib/theory/intervals.ts';

	interface Props {
		startPc: number;
		/** Signed semitones from the start to the second note. */
		distance: number;
		name: (pc: number) => string;
		/** In the middle, e.g. the number of semitones. */
		center: string;
		/** A note was pressed, or the second marker dragged there. */
		onend: (pc: number) => void;
		/** The first marker was dragged; left out, it cannot be. */
		onstart?: (pc: number) => void;
	}

	let { startPc, distance, name, center, onend, onstart }: Props = $props();

	const RADIUS = 104;
	const endPc = $derived(foldOctave(startPc + distance));
	const point = (pc: number, radius: number) => {
		const angle = (pc * Math.PI) / 6;
		return `${(Math.sin(angle) * radius).toFixed(2)} ${(-Math.cos(angle) * radius).toFixed(2)}`;
	};
	/** One semitone at a time, so a full turn is drawn too. */
	const arc = $derived.by(() => {
		const sign = Math.sign(distance);
		const turn = Math.min(12, Math.abs(distance));
		const from = startPc + distance - sign * turn;
		let path = `M ${point(from, 72)}`;
		for (let i = 1; i <= turn; i++)
			path += ` A 72 72 0 0 ${sign > 0 ? 1 : 0} ${point(from + sign * i, 72)}`;
		return path;
	});

	let ring = $state<HTMLDivElement>();
	let dragging = $state<'start' | 'end' | null>(null);
	/** A drag ends in a click on the marker it began on; that click is not a choice. */
	let moved = false;

	function pcAt(event: PointerEvent): number {
		const box = ring?.getBoundingClientRect();
		if (!box) return 0;
		const x = event.clientX - (box.left + box.width / 2);
		const y = event.clientY - (box.top + box.height / 2);
		return foldOctave(Math.round((Math.atan2(x, -y) * 6) / Math.PI));
	}

	function onpointerdown(event: PointerEvent, pc: number) {
		moved = false;
		if (pc === endPc) dragging = 'end';
		else if (pc === startPc && onstart) dragging = 'start';
	}

	function onpointermove(event: PointerEvent) {
		if (!dragging) return;
		const pc = pcAt(event);
		if (pc === (dragging === 'end' ? endPc : startPc)) return;
		moved = true;
		if (dragging === 'end') onend(pc);
		else onstart?.(pc);
	}

	function onclick(pc: number) {
		if (!moved) onend(pc);
		moved = false;
	}
</script>

<svelte:window
	{onpointermove}
	onpointerup={() => (dragging = null)}
	onpointercancel={() => (dragging = null)}
/>

<div class="ring" role="group" aria-label={t().theory.ring} bind:this={ring} class:dragging>
	<svg viewBox="-130 -130 260 260" aria-hidden="true">
		<circle r="72" />
		{#if distance !== 0}<path d={arc} />{/if}
	</svg>
	<p aria-hidden="true">{center}</p>
	{#each { length: 12 }, pc (pc)}
		{@const [x, y] = point(pc, RADIUS).split(' ')}
		<button
			type="button"
			class:root={pc === startPc}
			class:target={pc === endPc}
			class:draggable={pc === endPc || (pc === startPc && onstart)}
			style="--x: {x}px; --y: {y}px"
			aria-pressed={pc === endPc}
			aria-label={name(pc)}
			onpointerdown={(e) => onpointerdown(e, pc)}
			onclick={() => onclick(pc)}
		>
			{name(pc)}
		</button>
	{/each}
</div>

<style>
	.ring {
		position: relative;
		flex-shrink: 0;
		width: 260px;
		height: 260px;
		user-select: none;
	}

	svg,
	p {
		position: absolute;
		inset: 0;
	}

	circle,
	path {
		fill: none;
		stroke: var(--color-border-strong);
		stroke-width: 2;
	}

	path {
		stroke: var(--color-text);
		stroke-width: 6;
		stroke-linecap: round;
	}

	p {
		display: grid;
		place-items: center;
		font: 600 30px var(--font-mono);
	}

	button {
		position: absolute;
		top: calc(50% + var(--y) - 22px);
		left: calc(50% + var(--x) - 22px);
		width: 44px;
		height: 44px;
		padding: 0;
		border: 1.5px solid var(--color-border-strong);
		border-radius: 50%;
		background: var(--color-surface-raised);
		font-size: 14px;
		font-weight: 600;
		cursor: pointer;
	}

	button:hover {
		background: var(--color-surface-hover);
	}

	.draggable {
		/* Dragging a marker must not scroll the page. */
		touch-action: none;
		cursor: grab;
	}

	.dragging,
	.dragging button {
		cursor: grabbing;
	}

	.target {
		border-color: var(--color-text);
		box-shadow: 0 0 0 2px var(--color-text);
	}

	.root {
		border-color: var(--note-root);
		background: var(--note-root);
		color: var(--note-root-label);
	}
</style>
