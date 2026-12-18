<script lang="ts">
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { scaleOptions } from '#lib/catalog.ts';
	import { QUALITIES, buildChord } from '#lib/theory/chords.ts';
	import { scaleInfo, searchScales } from '#lib/scale-search.ts';
	import Select from './Select.svelte';

	let {
		value = $bindable(),
		quality = $bindable(),
		tonic
	}: { value: string; quality: string; tonic: string } = $props();
	let query = $state('');
	const info = $derived(scaleInfo(value));
	const required = $derived(quality ? buildChord('C', quality).tones.map((n) => n.pc) : []);
	const matches = $derived(searchScales(query, required));
	const filtering = $derived(Boolean(query.trim() || quality));
	const chords = $derived([
		{ value: '', label: t().scales.any },
		...QUALITIES.map((q) => ({ value: q.id, label: tonic + q.symbol }))
	]);
	function choose(id: string) {
		value = id;
		query = '';
	}
</script>

<div class="filters">
	<label>
		{t().scales.search}
		<input
			type="search"
			bind:value={query}
			placeholder={t().scales.placeholder}
			onkeydown={(e) => {
				if (e.key === 'Enter' && matches[0]) choose(matches[0].id);
			}}
		/>
	</label>
	<Select
		label={t().scales.contains}
		groups={[{ label: tonic, options: chords }]}
		bind:value={quality}
	/>
</div>
{#if filtering}
	<div class="summary">
		<span role="status">
			{matches.length ? t().scales.matches + ' · ' + matches.length : t().scales.empty}
		</span>
		<button
			onclick={() => {
				query = '';
				quality = '';
			}}
		>
			{t().scales.clear}
		</button>
	</div>
	{#if matches.length}
		<div class="results">
			{#each matches as item (item.id)}
				<button aria-pressed={value === item.id} onclick={() => choose(item.id)}>
					<span>{t().scales.names[item.id]?.label}</span>
					<small>{item.formula}</small>
				</button>
			{/each}
		</div>
	{/if}
{:else}
	<Select label={t().common.scaleType} groups={scaleOptions(t())} bind:value />
{/if}
{#if info}
	<div class="details">
		{#if filtering}<strong>{tonic} {t().scales.names[value]?.title}</strong>{/if}
		{#if info.other.length}<span>{t().scales.aliases} · {info.other.join(' · ')}</span>{/if}
		<span>
			{t().scales.pages} · {info.pages
				.map((p) => (p === 340 ? '340' : p + '–' + (p + 1)))
				.join(', ')}
		</span>
	</div>
{/if}

<style>
	.filters {
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
		gap: var(--space-3);
	}
	label,
	.details {
		display: grid;
		gap: var(--space-2);
	}
	label,
	.details,
	.summary {
		font-size: 13px;
		color: var(--color-text-muted);
	}
	input,
	button {
		font: inherit;
		color: var(--color-text);
		background: var(--color-header);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		padding: var(--space-2) var(--space-3);
		min-width: 0;
		min-height: 44px;
	}
	button {
		cursor: pointer;
		text-align: left;
	}
	button:hover {
		border-color: var(--color-text);
	}
	button[aria-pressed='true'] {
		color: var(--color-primary);
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
	}
	.results {
		display: grid;
		gap: var(--space-1);
		max-height: 260px;
		overflow: auto;
		padding: var(--space-1);
	}
	.summary,
	.results button {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--space-2);
		flex-wrap: wrap;
	}
	small {
		font-family: var(--font-mono);
		color: var(--color-text-secondary);
	}
	strong {
		color: var(--color-text);
	}
	@media (max-width: 600px) {
		.filters {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
