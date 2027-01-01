<script lang="ts">
	import { t } from '#lib/i18n/locale.svelte.ts';

	interface Props {
		prompt: string;
		options: readonly string[];
		/** Index of the right option. */
		answer: number;
		/** Shown once it is answered right. */
		explain: string;
		onright?: () => void;
	}

	let { prompt, options, answer, explain, onright }: Props = $props();

	let picked = $state<number | null>(null);

	function pick(i: number) {
		picked = i;
		if (i === answer) onright?.();
	}
</script>

<div class="question" role="group" aria-label={prompt}>
	<p class="prompt">{prompt}</p>
	<div class="options">
		{#each options as option, i (i)}
			<button
				type="button"
				class:right={picked === i && i === answer}
				class:wrong={picked === i && i !== answer}
				aria-pressed={picked === i}
				onclick={() => pick(i)}
			>
				{option}
			</button>
		{/each}
	</div>
	<p class="result" role="status">
		{#if picked === answer}
			<strong>{t().theory.shell.right}</strong> {explain}
		{:else if picked !== null}
			{t().theory.shell.wrong}
		{/if}
	</p>
</div>

<style>
	.question {
		display: grid;
		gap: var(--space-3);
	}

	.prompt {
		color: var(--color-text);
		font-weight: 500;
	}

	.options {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}

	button {
		min-width: 52px;
		min-height: 44px;
		padding: var(--space-2) var(--space-4);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		font-size: 14px;
		font-weight: 500;
		cursor: pointer;
	}

	button:hover {
		background: var(--color-surface-hover);
	}

	.right {
		border-color: var(--color-success);
		box-shadow: inset 0 0 0 1px var(--color-success);
	}

	.wrong {
		border-style: dashed;
		border-color: var(--color-danger);
	}

	.result {
		min-height: 1.6em;
		color: var(--color-text-secondary);
		line-height: 1.6;
	}

	.result strong {
		color: var(--color-success);
	}
</style>
