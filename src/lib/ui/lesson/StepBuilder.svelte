<script lang="ts">
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { cumulativeSteps } from '#lib/theory/scale/steps.ts';

	interface Props {
		/** Seven steps of 1 or 2 semitones. */
		steps: number[];
		/** Under the tiles: what each step leads to, the tonic first and its octave last. */
		labels?: readonly string[];
		/** Index of the note sounding now. */
		sounding?: number;
	}

	let { steps = $bindable(), labels = [], sounding = -1 }: Props = $props();

	const text = $derived(t().theory.lessons.scales);
	const offsets = $derived(cumulativeSteps(steps));
	const total = $derived(offsets.at(-1) ?? 0);
	/** Seven whole steps need 14 columns; the octave line stays at 12. */
	const COLUMNS = 14;

	const change = (i: number) =>
		(steps = steps.map((size, at) => (at === i ? (size === 2 ? 1 : 2) : size)));
</script>

<div class="scroller">
	<div class="strip" style="--columns: {COLUMNS}">
		<div class="tiles" role="group" aria-label={text.steps}>
			{#each steps as size, i (i)}
				<button
					type="button"
					class:half={size === 1}
					style="--at: {offsets[i]}; --size: {size}"
					aria-label={text.step(i + 1, size)}
					onclick={() => change(i)}
				>
					<strong>{size === 2 ? text.whole : text.half}</strong>
					<span>{size}</span>
				</button>
			{/each}
		</div>
		<div class="ruler" aria-hidden="true">
			{#each { length: COLUMNS + 1 }, n (n)}
				<span class:octave={n === 12} style="--at: {n}">{n}</span>
			{/each}
		</div>
		{#if labels.length}
			<div class="notes" aria-hidden="true">
				{#each labels as label, i (i)}
					<span
						class:root={i === 0 || (i === 7 && total === 12)}
						class:sounding={i === sounding}
						style="--at: {offsets[i]}"
					>
						{label}
					</span>
				{/each}
			</div>
		{/if}
	</div>
</div>
<p class="total" class:off={total !== 12} role="status">{text.total(total)}</p>

<style>
	.scroller {
		overflow-x: auto;
		overscroll-behavior-x: contain;
	}

	.strip {
		--unit: calc((100% - 32px) / var(--columns));
		position: relative;
		min-width: 660px;
		padding: 3px 0;
	}

	.tiles,
	.ruler,
	.notes {
		position: relative;
		height: 56px;
	}

	.ruler {
		height: 24px;
	}

	.notes {
		height: 34px;
	}

	button,
	.ruler span,
	.notes span {
		position: absolute;
		left: calc(16px + var(--at) * var(--unit));
	}

	button {
		display: grid;
		place-content: center;
		width: calc(var(--size) * var(--unit) - 4px);
		height: 52px;
		margin-left: 2px;
		padding: 0;
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		line-height: 1.2;
		text-align: center;
		cursor: pointer;
		transition:
			left var(--duration),
			width var(--duration),
			background-color var(--duration);
	}

	button:hover {
		background: var(--color-surface-hover);
	}

	.half {
		border-style: dashed;
		background: var(--color-header);
	}

	button span,
	.ruler span {
		font: 12px var(--font-mono);
		color: var(--color-text-muted);
	}

	.ruler span,
	.notes span {
		transform: translateX(-50%);
	}

	.ruler .octave {
		color: var(--color-text);
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.notes span {
		display: grid;
		place-items: center;
		min-width: 30px;
		height: 30px;
		border: 1.5px solid var(--note-tone-outline);
		border-radius: var(--radius-pill);
		background: var(--note-tone);
		font-size: 13px;
		font-weight: 650;
		transition: left var(--duration);
	}

	.notes .root {
		border-color: var(--note-root);
		background: var(--note-root);
		color: var(--note-root-label);
	}

	.notes .sounding {
		outline: 3px solid var(--color-focus);
	}

	.total {
		margin-top: var(--space-2);
		font-size: 14px;
		font-weight: 600;
		color: var(--color-success);
	}

	.total.off {
		color: var(--color-warning);
	}
</style>
