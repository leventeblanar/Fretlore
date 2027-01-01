<script lang="ts">
	/** Buttons that can be switched on together, for exercises with several right answers. */
	let {
		label,
		options,
		picked = $bindable()
	}: { label: string; options: readonly string[]; picked: string[] } = $props();

	const toggle = (option: string) =>
		(picked = picked.includes(option) ? picked.filter((p) => p !== option) : [...picked, option]);
</script>

<div class="options" role="group" aria-label={label}>
	{#each options as option (option)}
		<button
			type="button"
			class="button"
			aria-pressed={picked.includes(option)}
			onclick={() => toggle(option)}
		>
			{option}
		</button>
	{/each}
</div>

<style>
	.options {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}

	button {
		min-width: 52px;
	}

	button[aria-pressed='true'] {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
		color: var(--color-primary);
	}
</style>
