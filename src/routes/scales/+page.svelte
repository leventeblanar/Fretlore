<script lang="ts">
	import Fretboard from '#lib/fretboard/Fretboard.svelte';
	import { scaleDegrees } from '#lib/theory/scales.ts';
	import Card from '#lib/ui/Card.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';

	// Fixed for now; the key and scale pickers come in the next v0.1 steps.
	const tonic = 'A';
	const scale = 'harmonic minor';
	const scaleLabel = 'harmonikus moll';

	const degrees = scaleDegrees(tonic, scale);

	let frets = $state(24);
	const fretOptions = [
		{ value: 22, label: '22' },
		{ value: 24, label: '24' }
	] as const;
</script>

<svelte:head><title>Skálák · Fretlore</title></svelte:head>

<div class="page">
	<Card variant="panel">
		<div class="hero">
			<div>
				<p class="eyebrow">Skála</p>
				<h1>{tonic} {scaleLabel}</h1>
				<p class="formula">{degrees.map((d) => d.interval).join('  ')}</p>
			</div>
			<div class="control">
				<span id="frets-label">Bundok</span>
				<SegmentedControl label="Bundok száma" options={fretOptions} bind:value={frets} />
			</div>
		</div>
		<Fretboard {frets} />
	</Card>

	<Card title="Skálafokok">
		<ol class="degrees">
			{#each degrees as d (d.degree)}
				<li class:root={d.degree === 1}>
					<span class="degree">{d.degree}. fok</span>
					<span class="note">{d.note}</span>
					<span class="interval">{d.interval}</span>
				</li>
			{/each}
		</ol>
	</Card>
</div>

<style>
	.page {
		display: grid;
		gap: var(--space-4);
		max-width: 1600px;
	}

	.hero {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: var(--space-4);
		margin-bottom: var(--space-5);
	}

	.eyebrow {
		font-size: 12px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.formula {
		margin-top: var(--space-1);
		font-family: var(--font-mono);
		font-size: 14px;
		color: var(--color-text-secondary);
		white-space: pre;
	}

	.control {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		font-size: 13px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.degrees {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
		gap: var(--space-3);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.degrees li {
		display: grid;
		gap: 2px;
		padding: var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
	}

	.degree {
		font-size: 12px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.note {
		font-size: 22px;
		font-weight: 700;
	}

	.interval {
		font-family: var(--font-mono);
		font-size: 13px;
		font-weight: 600;
		color: var(--color-text-secondary);
	}

	.degrees li.root {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
	}

	.root .note,
	.root .interval {
		color: var(--color-primary);
	}
</style>
