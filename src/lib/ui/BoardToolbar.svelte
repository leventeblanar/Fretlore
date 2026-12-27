<script lang="ts" generics="T extends string">
	import type { Snippet } from 'svelte';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import SegmentedControl from './SegmentedControl.svelte';
	let {
		children,
		label = $bindable(),
		frets = $bindable(),
		labelOptions
	}: {
		children: Snippet;
		label: T;
		/** Left out on pages with a fixed neck: the fret count control is hidden. */
		frets?: 22 | 24;
		labelOptions: readonly { value: T; label: string }[];
	} = $props();
	const fretOptions = [
		{ value: 22, label: '22' },
		{ value: 24, label: '24' }
	] as const;
</script>

<div class="hero">
	{@render children()}
	<div class="controls">
		<div class="control">
			<span aria-hidden="true">{t().common.labels}</span>
			<SegmentedControl label={t().common.labelsName} options={labelOptions} bind:value={label} />
		</div>
		{#if frets !== undefined}
			<div class="control">
				<span aria-hidden="true">{t().scales.frets}</span>
				<SegmentedControl label={t().scales.fretCount} options={fretOptions} bind:value={frets} />
			</div>
		{/if}
	</div>
</div>

<style>
	.hero {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-4);
		margin-bottom: var(--space-3);
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3) var(--space-6);
	}

	.control {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		min-width: 0;
		gap: var(--space-3);
		font-size: 13px;
		font-weight: 500;
		color: var(--color-text-muted);
	}
</style>
