<script lang="ts">
	import type { Snippet } from 'svelte';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { t } from '#lib/i18n/locale.svelte.ts';

	interface Props {
		/** Number of stops; the buttons are disabled when there are none. */
		count: number;
		/** Steps to the previous (-1) or next (1) stop. */
		turn: (delta: 1 | -1) => void;
		/** What is shown now: name, fret range, place in the list. */
		children: Snippet;
		/** More controls beside the arrows. */
		controls?: Snippet;
	}

	let { count, turn, children, controls }: Props = $props();
</script>

<div class="pager">
	<div class="pager-buttons">
		<button
			type="button"
			class="icon"
			aria-label={t().common.previousPosition}
			disabled={!count}
			onclick={() => turn(-1)}
		>
			<ChevronLeft size={20} />
		</button>
		<button
			type="button"
			class="icon"
			aria-label={t().common.nextPosition}
			disabled={!count}
			onclick={() => turn(1)}
		>
			<ChevronRight size={20} />
		</button>
		{@render controls?.()}
	</div>
	<p class="pager-now" aria-live="polite">
		{@render children()}
	</p>
</div>

<style>
	.pager {
		display: grid;
		justify-items: start;
		gap: var(--space-2);
		margin-bottom: var(--space-3);
	}

	.pager-buttons {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: var(--space-2);
		width: 100%;
	}

	.pager-now {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--space-2);
		margin: 0;
	}

	.pager-now :global(span) {
		color: var(--color-text-muted);
		font-variant-numeric: tabular-nums;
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
		font: inherit;
		cursor: pointer;
		transition: background-color var(--duration);
	}

	.icon:hover:not(:disabled) {
		background: var(--color-surface-hover);
	}

	.icon:disabled {
		opacity: 0.4;
		cursor: default;
	}

	.icon:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}
</style>
