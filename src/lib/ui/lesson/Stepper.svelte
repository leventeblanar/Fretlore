<script lang="ts">
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';
	import { t } from '#lib/i18n/locale.svelte.ts';

	let {
		label,
		value = $bindable(),
		min = 0,
		max
	}: { label: string; value: number; min?: number; max: number } = $props();
</script>

<div class="stepper" role="group" aria-label={label}>
	<span class="label" aria-hidden="true">{label}</span>
	<div class="row">
		<button
			type="button"
			class="button"
			aria-label={t().theory.less(label)}
			disabled={value <= min}
			onclick={() => value--}
		>
			<Minus size={18} />
		</button>
		<output>{value}</output>
		<button
			type="button"
			class="button"
			aria-label={t().theory.more(label)}
			disabled={value >= max}
			onclick={() => value++}
		>
			<Plus size={18} />
		</button>
	</div>
</div>

<style>
	.stepper {
		display: grid;
		gap: var(--space-2);
	}

	.label {
		font-size: 13px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.row {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}

	button {
		width: 44px;
		padding: 0;
	}

	button:disabled {
		color: var(--color-text-muted);
		cursor: default;
		opacity: 0.5;
	}

	output {
		min-width: 2ch;
		font: 600 18px var(--font-mono);
		text-align: center;
	}
</style>
