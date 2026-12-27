<script lang="ts">
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import ChevronUp from '@lucide/svelte/icons/chevron-up';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { shiftStrings, type StringRange } from '#lib/theory/progressions.ts';

	interface Props {
		/** The strings played, 1 = highest; null is all of them. */
		range: StringRange | null;
		/** Number of strings in the current tuning. */
		stringCount: number;
		disabled?: boolean;
		onchange: (range: StringRange | null) => void;
	}

	let { range, stringCount, disabled = false, onchange }: Props = $props();

	const m = $derived(t().progressions.run);
	// A range set on a guitar with more strings is cut to this one.
	const shown = $derived(
		range && {
			high: Math.min(range.high, stringCount),
			low: Math.min(range.low, stringCount)
		}
	);
	// The same number of strings, one string higher or lower, in the same position.
	const higher = $derived(shiftStrings(shown, stringCount, -1));
	const lower = $derived(shiftStrings(shown, stringCount, 1));
	const presets = $derived([3, 4].filter((n) => n < stringCount));
</script>

<div class="group" role="group" aria-label={m.moveStrings}>
	<button
		type="button"
		class="icon"
		aria-label={m.higherStrings}
		title={m.higherStrings}
		disabled={disabled || !higher}
		onclick={() => higher && onchange(higher)}
	>
		<ChevronUp size={20} />
	</button>
	<button
		type="button"
		class="icon"
		aria-label={m.lowerStrings}
		title={m.lowerStrings}
		disabled={disabled || !lower}
		onclick={() => lower && onchange(lower)}
	>
		<ChevronDown size={20} />
	</button>
</div>
<div class="group" role="group" aria-label={m.strings}>
	<button
		type="button"
		class="chip"
		aria-pressed={!disabled && !range}
		{disabled}
		onclick={() => onchange(null)}
	>
		{m.allStrings}
	</button>
	{#each presets as n (n)}
		<button
			type="button"
			class="chip"
			aria-pressed={!disabled && shown?.high === 1 && shown.low === n}
			{disabled}
			onclick={() => onchange({ high: 1, low: n })}
		>
			{m.topStrings(n)}
		</button>
	{/each}
</div>

<style>
	.group {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
	}

	.icon {
		display: inline-grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		color: var(--color-text);
		cursor: pointer;
		transition: background-color var(--duration);
	}

	.chip {
		min-height: 40px;
		padding: var(--space-1) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		color: var(--color-text-secondary);
		font: inherit;
		font-size: 13px;
		font-weight: 500;
		cursor: pointer;
	}

	.icon:hover:not(:disabled),
	.chip:hover:not(:disabled) {
		background: var(--color-surface-hover);
	}

	.chip[aria-pressed='true'] {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
		color: var(--color-primary);
	}

	button:disabled {
		opacity: 0.4;
		cursor: default;
	}

	button:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}
</style>
