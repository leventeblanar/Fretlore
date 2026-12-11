<script lang="ts">
	import Card from '#lib/ui/Card.svelte';
</script>

<svelte:head><title>Akkordok · Fretlore</title></svelte:head>

<Card variant="panel">
	<div class="empty">
		<p class="eyebrow">Hamarosan · v0.3</p>
		<h1>Akkordok</h1>
		<p>Lefogható voicingok régiónként, fordítások és hozzáadott hangok (9, 11, 13…).</p>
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
