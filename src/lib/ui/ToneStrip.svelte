<script lang="ts">
	/** The note row under the board toolbar: note name, interval, root in amber. */
	let {
		label,
		tones
	}: {
		label: string;
		tones: readonly {
			note: string;
			interval: string;
			root?: boolean;
			/** Screen-reader prefix, e.g. "Degree 3". */
			name?: string;
			/** Dotted underline with a tooltip (optional chord tones). */
			hint?: string;
		}[];
	} = $props();
</script>

<ol aria-label={label}>
	{#each tones as tone (tone.interval)}
		<li class:root={tone.root} class:hint={tone.hint} title={tone.hint}>
			{#if tone.name}<span class="visually-hidden">{tone.name}</span>{/if}
			<strong>{tone.note}</strong><span>{tone.interval}</span>
		</li>
	{/each}
</ol>

<style>
	ol,
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
	}
	ol {
		list-style: none;
		padding: 0;
		margin: 0;
	}
	li {
		padding: var(--space-1) var(--space-2);
		border-left: 1px solid var(--color-border-strong);
		font-size: 15px;
	}
	li span {
		color: var(--color-text-muted);
		font: 13px var(--font-mono);
	}
	.root,
	.root span {
		color: var(--color-primary);
	}
	li.root {
		border-color: var(--color-primary);
	}
	.hint strong {
		text-decoration: underline dotted;
		text-underline-offset: 3px;
	}
</style>
