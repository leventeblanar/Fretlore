<script lang="ts">
	import type { Position } from '../theory/positions.ts';

	interface Props {
		positions: readonly Position[];
		/** 0 = whole neck, n = position n. */
		value: number;
	}

	let { positions, value = $bindable() }: Props = $props();
	const id = $props.id();

	const range = (p: Position) => `${p.minFret}–${p.maxFret}. bund`;
	const options = $derived([
		{ value: 0, title: 'Teljes nyak', sub: 'minden hang' },
		...positions.map((p) => ({ value: p.index, title: `${p.index}. fekvés`, sub: range(p) }))
	]);
</script>

<fieldset class="positions">
	<legend>Fekvés</legend>
	<div class="options">
		{#each options as option (option.value)}
			<label class:selected={option.value === value}>
				<input
					class="visually-hidden"
					type="radio"
					name={id}
					value={option.value}
					checked={option.value === value}
					onchange={() => (value = option.value)}
				/>
				<span class="title">{option.title}</span>
				<span class="sub">{option.sub}</span>
			</label>
		{/each}
	</div>
</fieldset>

<style>
	.positions {
		margin: 0;
		padding: 0;
		border: 0;
	}

	legend {
		margin-bottom: var(--space-2);
		padding: 0;
		font-size: 13px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.options {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}

	label {
		display: grid;
		gap: 2px;
		min-width: 104px;
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		cursor: pointer;
		transition:
			background-color var(--duration),
			border-color var(--duration);
	}

	label:hover {
		background: var(--color-surface-hover);
	}

	.title {
		font-size: 14px;
		font-weight: 600;
	}

	.sub {
		font-family: var(--font-mono);
		font-size: 12px;
		color: var(--color-text-muted);
	}

	label.selected {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
	}

	label.selected .title {
		color: var(--color-primary);
	}

	label:has(:focus-visible) {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}
</style>
