<script lang="ts">
	import type { Snippet } from 'svelte';
	import { t } from '#lib/i18n/locale.svelte.ts';

	interface Props {
		prompt: string;
		hint: string;
		/** Shown once it is solved. */
		explain: string;
		/** Is what the learner built right? */
		check: () => boolean;
		onright: () => void;
		/** What to build it with, unless that is the experiment itself. */
		children?: Snippet;
	}

	let { prompt, hint, explain, check, onright, children }: Props = $props();

	const text = $derived(t().theory.shell);
	let result = $state<'right' | 'wrong' | null>(null);
	let hinted = $state(false);

	function submit() {
		result = check() ? 'right' : 'wrong';
		if (result === 'right') onright();
	}
</script>

<div class="challenge">
	<p class="prompt">{prompt}</p>
	{@render children?.()}
	<div class="buttons">
		<button type="button" class="button" onclick={submit}>{text.check}</button>
		<button type="button" class="button" aria-expanded={hinted} onclick={() => (hinted = !hinted)}>
			{text.hint}
		</button>
	</div>
	{#if hinted}<p>{hint}</p>{/if}
	<p class="result" role="status">
		{#if result === 'right'}
			<strong>{text.right}</strong> {explain}
		{:else if result === 'wrong'}
			{text.wrong}
		{/if}
	</p>
</div>

<style>
	.challenge {
		display: grid;
		gap: var(--space-3);
	}

	p {
		color: var(--color-text-secondary);
		line-height: 1.6;
	}

	.prompt {
		color: var(--color-text);
		font-weight: 500;
	}

	.buttons {
		display: flex;
		gap: var(--space-2);
	}

	.result {
		min-height: 1.6em;
	}

	.result strong {
		color: var(--color-success);
	}
</style>
