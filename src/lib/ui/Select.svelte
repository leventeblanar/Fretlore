<script lang="ts">
	import ChevronDown from '@lucide/svelte/icons/chevron-down';

	interface Group {
		label: string;
		options: readonly { value: string; label: string }[];
	}

	interface Props {
		label: string;
		groups: readonly Group[];
		value: string;
	}

	let { label, groups, value = $bindable() }: Props = $props();
	const id = $props.id();
</script>

<div class="field">
	<label for={id}>{label}</label>
	<div class="control">
		<select {id} bind:value>
			{#each groups as group (group.label)}
				<optgroup label={group.label}>
					{#each group.options as option (option.value)}
						<option value={option.value}>{option.label}</option>
					{/each}
				</optgroup>
			{/each}
		</select>
		<ChevronDown size={18} strokeWidth={1.75} aria-hidden="true" />
	</div>
</div>

<style>
	.field {
		display: grid;
		gap: var(--space-2);
	}

	label {
		font-size: 13px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.control {
		position: relative;
	}

	select {
		width: 100%;
		min-height: 44px;
		padding: var(--space-2) var(--space-8) var(--space-2) var(--space-3);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		background: var(--color-header);
		color: var(--color-text);
		font: inherit;
		font-weight: 500;
		appearance: none;
		cursor: pointer;
	}

	select:hover {
		border-color: var(--color-text-muted);
	}

	select:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}

	option,
	optgroup {
		background: var(--color-surface);
		color: var(--color-text);
	}

	.control :global(svg) {
		position: absolute;
		top: 50%;
		right: var(--space-3);
		transform: translateY(-50%);
		color: var(--color-text-muted);
		pointer-events: none;
	}
</style>
