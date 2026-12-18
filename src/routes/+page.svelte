<script lang="ts">
	import { resolve } from '$app/paths';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import Card from '#lib/ui/Card.svelte';

	const home = $derived(t().home);
</script>

<svelte:head><title>FretNoesis</title></svelte:head>

<div class="page">
	<Card variant="panel">
		<h1>{home.title}</h1>
		<p class="lead">{home.lead}</p>

		<h2>{home.purposeTitle}</h2>
		<p>{home.purpose}</p>

		<h2>{home.feedbackTitle}</h2>
		<p>{home.feedback}</p>

		<a class="start" href={resolve('/scales')}>{home.start}</a>
	</Card>
</div>

<style>
	.page {
		max-width: 760px;
	}
	h1 {
		margin-bottom: var(--space-3);
		font-size: 28px;
		color: var(--color-text);
	}
	h2 {
		margin: var(--space-6) 0 var(--space-2);
		font-size: 16px;
		color: var(--color-text);
	}
	p {
		color: var(--color-text-secondary);
		line-height: 1.6;
	}
	.lead {
		font-size: 17px;
	}
	.start {
		display: inline-block;
		margin-top: var(--space-6);
		padding: var(--space-2) var(--space-4);
		border-radius: var(--radius-md);
		background: var(--color-primary);
		color: var(--color-on-primary);
		font-weight: 600;
		text-decoration: none;
	}
</style>
