<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import Check from '@lucide/svelte/icons/check';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { COMING_LESSONS, LESSONS } from '#lib/lessons.ts';
	import { progress, resetProgress, restoreProgress } from '#lib/state/theory-progress.svelte.ts';

	onMount(restoreProgress);

	const text = $derived(t().theory);
	const started = $derived(Object.keys(progress.current).length > 0);
	let asking = $state(false);

	function reset() {
		resetProgress();
		asking = false;
	}

	const number = (n: number) => String(n).padStart(2, '0');
</script>

<svelte:head><title>{text.nav} · FretNoesis</title></svelte:head>

<div class="page">
	<h1>{text.title}</h1>
	<p class="lead">{text.lead}</p>
	<p>{text.how}</p>

	<ol aria-label={text.path}>
		{#each LESSONS as lesson, i (lesson.id)}
			{@const status = progress.current[lesson.id]}
			<li>
				<a href={resolve(lesson.href)}>
					<span class="number" aria-hidden="true">{number(i + 1)}</span>
					<span class="body">
						<strong>{text.lessons[lesson.id].title}</strong>
						<span>{text.lessons[lesson.id].question}</span>
					</span>
					{#if status}
						<span class="status" class:completed={status === 'completed'}>
							{#if status === 'completed'}<Check size={16} aria-hidden="true" />{/if}
							{text.status[status]}
						</span>
					{/if}
				</a>
			</li>
		{/each}
		{#each COMING_LESSONS as id, i (id)}
			<li class="coming">
				<span class="number" aria-hidden="true">{number(LESSONS.length + i + 1)}</span>
				<span class="body">{text.coming[id]}</span>
				<span class="status">{text.soon}</span>
			</li>
		{/each}
	</ol>

	{#if started}
		<div class="reset">
			{#if asking}
				<p role="alert">{text.reset.ask}</p>
				<button type="button" class="button" onclick={reset}>{text.reset.confirm}</button>
				<button type="button" class="button" onclick={() => (asking = false)}>
					{text.reset.cancel}
				</button>
			{:else}
				<button type="button" class="button" onclick={() => (asking = true)}>
					{text.reset.start}
				</button>
			{/if}
		</div>
	{/if}
</div>

<style>
	.page {
		max-width: 820px;
	}

	p {
		line-height: 1.6;
		color: var(--color-text-secondary);
	}

	.lead {
		margin: var(--space-3) 0 var(--space-2);
		font-size: 17px;
	}

	ol {
		display: grid;
		gap: var(--space-2);
		margin: var(--space-6) 0 0;
		padding: 0;
		list-style: none;
	}

	a,
	.coming {
		display: flex;
		align-items: center;
		gap: var(--space-4);
		padding: var(--space-4) var(--space-5);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-lg);
	}

	a {
		background: var(--color-surface-raised);
		text-decoration: none;
		transition: background-color var(--duration);
	}

	a:hover {
		background: var(--color-surface-hover);
	}

	.coming {
		padding-block: var(--space-3);
		border-style: dashed;
		color: var(--color-text-muted);
	}

	.number {
		font: 600 15px var(--font-mono);
		color: var(--color-text-muted);
	}

	.body {
		display: grid;
		flex: 1;
		min-width: 0;
	}

	.body strong {
		font-size: 16px;
	}

	.body span {
		font-size: 14px;
		color: var(--color-text-secondary);
	}

	.status {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
		font-size: 12px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.reset {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-3);
		margin-top: var(--space-6);
	}

	.completed {
		color: var(--color-success);
	}
</style>
