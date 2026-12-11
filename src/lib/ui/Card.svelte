<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** Card heading; omit for a bare card. */
		title?: string;
		/** Large workspace cards get the panel gradient. */
		variant?: 'plain' | 'panel';
		/** Optional controls on the right of the heading. */
		actions?: Snippet;
		children: Snippet;
	}

	let { title, variant = 'plain', actions, children }: Props = $props();
</script>

<section class="card {variant}">
	{#if title || actions}
		<div class="head">
			{#if title}<h3>{title}</h3>{/if}
			{#if actions}<div class="actions">{@render actions()}</div>{/if}
		</div>
	{/if}
	{@render children()}
</section>

<style>
	.card {
		min-width: 0;
		padding: var(--space-5);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-lg);
		background: var(--color-surface);
	}

	.panel {
		background: var(--gradient-panel);
		background-color: var(--color-surface);
		box-shadow: var(--shadow-panel);
	}

	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		margin-bottom: var(--space-4);
	}

	@media (max-width: 767px) {
		.card {
			padding: var(--space-4);
		}
	}
</style>
