<script lang="ts">
	import Card from '#lib/ui/Card.svelte';
</script>

<svelte:head><title>Progressziók · Fretlore</title></svelte:head>

<Card variant="panel">
	<div class="empty">
		<p class="eyebrow">Hamarosan · v0.5</p>
		<h1>Progressziók</h1>
		<p>Egy skála fokaira épülő akkordok, fokonként végiglépkedve.</p>
	</div>
</Card>

<style>
	.empty {
		display: grid;
		gap: var(--space-2);
		max-width: 56ch;
		padding: var(--space-6) 0;
	}

	.eyebrow {
		font-size: 12px;
		font-weight: 500;
		color: var(--color-primary);
	}

	p:last-child {
		color: var(--color-text-secondary);
	}
</style>
