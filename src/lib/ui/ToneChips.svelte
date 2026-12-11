<script lang="ts">
	interface Chip {
		id: string;
		/** Hint when the chip cannot be played in the current region, e.g. where it can. */
		unavailable?: string | undefined;
	}

	interface Props {
		label: string;
		chips: readonly Chip[];
		/** Selected chip ids. */
		value: string[];
		/** Canonical order for the selection. */
		order: readonly string[];
	}

	let { label, chips, value = $bindable(), order }: Props = $props();

	function toggle(id: string) {
		const next = value.includes(id) ? value.filter((v) => v !== id) : [...value, id];
		value = order.filter((o) => next.includes(o));
	}
</script>

<div class="chips" role="group" aria-label={label}>
	{#each chips as chip (chip.id)}
		{@const on = value.includes(chip.id)}
		<button
			type="button"
			class:on
			class:unavailable={!on && chip.unavailable}
			aria-pressed={on}
			title={!on ? chip.unavailable : undefined}
			aria-label={!on && chip.unavailable ? `+${chip.id}. ${chip.unavailable}` : undefined}
			onclick={() => toggle(chip.id)}
		>
			+{chip.id}
		</button>
	{/each}
</div>

<style>
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}

	button {
		min-width: 52px;
		min-height: 36px;
		padding: var(--space-1) var(--space-3);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		font-family: var(--font-mono);
		font-size: 13px;
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color var(--duration),
			border-color var(--duration),
			opacity var(--duration);
	}

	button:hover {
		background: var(--color-surface-hover);
	}

	button.on {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
		color: var(--color-primary);
	}

	/* Not playable in this region: dashed and muted, still clickable, explained in a tooltip. */
	button.unavailable {
		border-style: dashed;
		color: var(--color-text-muted);
	}
</style>
