<script lang="ts" generics="T extends string | number">
	interface Option {
		value: T;
		label: string;
	}

	interface Props {
		/** Accessible name of the group, e.g. 'Number of frets'. */
		label: string;
		options: readonly Option[];
		value: T;
	}

	let { label, options, value = $bindable() }: Props = $props();

	const name = $props.id();
</script>

<fieldset class="segmented">
	<legend class="visually-hidden">{label}</legend>
	{#each options as option (option.value)}
		<label class:selected={option.value === value}>
			<input
				class="visually-hidden"
				type="radio"
				{name}
				value={option.value}
				checked={option.value === value}
				onchange={() => (value = option.value)}
			/>
			{option.label}
		</label>
	{/each}
</fieldset>

<style>
	.segmented {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 2px;
		max-width: 100%;
		margin: 0;
		padding: 3px;
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		background: var(--color-header);
	}

	label {
		min-width: 44px;
		padding: var(--space-1) var(--space-3);
		border-radius: var(--radius-sm);
		color: var(--color-text-muted);
		font-size: 13px;
		font-weight: 600;
		text-align: center;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background-color var(--duration),
			color var(--duration);
	}

	label:hover {
		color: var(--color-text);
	}

	label.selected {
		background: var(--color-primary-soft);
		color: var(--color-primary);
		box-shadow: inset 0 -2px 0 var(--color-primary);
	}

	label:has(:focus-visible) {
		outline: 2px solid var(--color-focus);
		outline-offset: 1px;
	}
</style>
