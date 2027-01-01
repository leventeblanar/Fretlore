<script lang="ts">
	/** A row of seven buttons: the degrees of a scale, or the chords built on them. */
	interface Props {
		label: string;
		items: readonly { top: string; bottom: string }[];
		/** 1–7. */
		value: number;
		onpick?: (degree: number) => void;
		/** The buttons can be dragged; the data is the degree. */
		draggable?: boolean;
	}

	let { label, items, value = $bindable(), onpick, draggable = false }: Props = $props();
</script>

<div class="degrees" role="group" aria-label={label}>
	{#each items as item, i (i)}
		<!-- A button cannot be dragged in every browser, so its wrapper is. -->
		<div
			role="presentation"
			{draggable}
			ondragstart={(e) => e.dataTransfer?.setData('text/plain', String(i + 1))}
		>
			<button
				type="button"
				aria-pressed={value === i + 1}
				onclick={() => {
					value = i + 1;
					onpick?.(i + 1);
				}}
			>
				<strong>{item.top}</strong>
				<span>{item.bottom}</span>
			</button>
		</div>
	{/each}
</div>

<style>
	.degrees {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}

	button {
		display: grid;
		width: 100%;
		min-width: 64px;
		min-height: 52px;
		padding: var(--space-1) var(--space-3);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		line-height: 1.3;
		text-align: center;
		cursor: pointer;
	}

	[draggable='true'] button {
		cursor: grab;
	}

	button:hover {
		background: var(--color-surface-hover);
	}

	button[aria-pressed='true'] {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
		color: var(--color-primary);
	}

	span {
		font-size: 13px;
		color: var(--color-text-secondary);
	}
</style>
