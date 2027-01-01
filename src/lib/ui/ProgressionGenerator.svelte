<script lang="ts">
	import Dices from '@lucide/svelte/icons/dices';
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';
	import Undo from '@lucide/svelte/icons/undo-2';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { MAX_ITEMS } from '#lib/state/progression-selection.ts';
	import type {
		GenerateRequest,
		SeventhsMode,
		Variation
	} from '#lib/theory/progression-generator.ts';
	import SegmentedControl from './SegmentedControl.svelte';

	interface Props {
		/** The metronome's meter: quarter notes per bar. */
		beats: number;
		/** The last generated progression is still unchanged and can be taken back. */
		canUndo: boolean;
		/** Offer the arpeggio variation; chords to hold down have none. */
		arpeggios: boolean;
		ongenerate: (request: GenerateRequest) => void;
		onundo: () => void;
	}

	let { beats, canUndo, arpeggios, ongenerate, onundo }: Props = $props();
	const id = $props.id();

	let chords = $state(4);
	let sevenths = $state<SeventhsMode>('some');
	let variation = $state<Variation>('some');

	const m = $derived(t().progressions.generator);
	const seventhOptions = $derived(
		(['none', 'some', 'all'] as const).map((v) => ({ value: v, label: m.seventhModes[v] }))
	);
	const variationOptions = $derived(
		(['none', 'some', 'lots'] as const).map((v) => ({ value: v, label: m.variations[v] }))
	);

	const setChords = (n: number) => {
		if (Number.isFinite(n)) chords = Math.min(MAX_ITEMS, Math.max(1, Math.round(n)));
	};
</script>

<section class="generator" aria-labelledby="{id}-title">
	<h3 id="{id}-title">{m.title}</h3>
	<div class="fields">
		<div class="field">
			<span class="label" id="{id}-chords">{m.chords}</span>
			<div class="stepper" role="group" aria-labelledby="{id}-chords">
				<button
					type="button"
					aria-label={m.fewer}
					disabled={chords <= 1}
					onclick={() => setChords(chords - 1)}
				>
					<Minus size={16} />
				</button>
				<input
					type="number"
					min="1"
					max={MAX_ITEMS}
					aria-labelledby="{id}-chords"
					value={chords}
					onchange={(e) => setChords(Number(e.currentTarget.value))}
				/>
				<button
					type="button"
					aria-label={m.more}
					disabled={chords >= MAX_ITEMS}
					onclick={() => setChords(chords + 1)}
				>
					<Plus size={16} />
				</button>
			</div>
		</div>
		<div class="field">
			<span class="label" aria-hidden="true">{m.sevenths}</span>
			<SegmentedControl label={m.sevenths} options={seventhOptions} bind:value={sevenths} />
		</div>
		{#if arpeggios}
			<div class="field">
				<span class="label" aria-hidden="true">{m.variation}</span>
				<SegmentedControl label={m.variation} options={variationOptions} bind:value={variation} />
			</div>
		{/if}
	</div>
	<div class="actions">
		<button
			type="button"
			class="generate"
			onclick={() => ongenerate({ chords, sevenths, variation })}
		>
			<Dices size={18} />
			{m.generate}
		</button>
		{#if canUndo}
			<button type="button" class="secondary" onclick={onundo}>
				<Undo size={16} />
				{m.undo}
			</button>
		{/if}
		<p class="note">{m.meter(beats)}</p>
	</div>
</section>

<style>
	.generator {
		display: grid;
		gap: var(--space-3);
		padding: var(--space-4);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
	}

	h3 {
		font-size: 15px;
	}

	.fields {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-4) var(--space-5);
	}

	.field {
		display: grid;
		align-content: start;
		gap: var(--space-2);
		min-width: 0;
	}

	.label {
		font-size: 13px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-3);
	}

	.note {
		font-size: 12px;
		color: var(--color-text-muted);
	}

	.stepper {
		display: inline-flex;
		align-items: stretch;
		justify-self: start;
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		background: var(--color-header);
		overflow: hidden;
	}

	.stepper button {
		display: grid;
		place-items: center;
		width: 36px;
		border: 0;
		background: transparent;
		color: var(--color-text);
		cursor: pointer;
	}

	.stepper button:hover:not(:disabled) {
		background: var(--color-surface-hover);
	}

	.stepper input {
		width: 48px;
		min-height: 36px;
		border: 0;
		background: transparent;
		color: var(--color-text);
		font: inherit;
		font-family: var(--font-mono);
		font-weight: 600;
		text-align: center;
		appearance: textfield;
	}

	.stepper input::-webkit-inner-spin-button,
	.stepper input::-webkit-outer-spin-button {
		appearance: none;
		margin: 0;
	}

	.generate {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-height: 40px;
		padding: var(--space-2) var(--space-4);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		background: var(--color-header);
		color: var(--color-text);
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.generate:hover {
		background: var(--color-surface-hover);
	}

	.secondary {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-height: 32px;
		padding: var(--space-1) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		color: var(--color-text);
		font: inherit;
		font-size: 13px;
		font-weight: 600;
		cursor: pointer;
	}

	.secondary:hover {
		background: var(--color-surface-hover);
	}

	button:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	button:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}
</style>
