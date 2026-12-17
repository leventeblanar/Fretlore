<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { scaleOptions } from '#lib/catalog.ts';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import Fretboard from '#lib/fretboard/Fretboard.svelte';
	import type { LabelMode } from '#lib/fretboard/types.ts';
	import {
		DEFAULT_SELECTION,
		parseSelection,
		serializeSelection,
		type PositionSystem,
		type Selection
	} from '#lib/state/selection.ts';
	import { cagedFits, cagedPositions, supportsCaged } from '#lib/theory/caged.ts';
	import { scalePositions, shiftPosition } from '#lib/theory/positions.ts';
	import { scaleDegrees, scaleOnBoard, tonicName } from '#lib/theory/scales.ts';
	import { restoreTuning, tuning, withTuning } from '#lib/state/tuning.svelte.ts';
	import Card from '#lib/ui/Card.svelte';
	import KeyWheel from '#lib/ui/KeyWheel.svelte';
	import PositionPicker from '#lib/ui/PositionPicker.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import Select from '#lib/ui/Select.svelte';

	let sel = $state<Selection>({ ...DEFAULT_SELECTION });

	const scaleTitle = $derived(t().scales.names[sel.scale]?.title ?? sel.scale);
	const tonic = $derived(tonicName(sel.tonicPc, sel.scale));
	const degrees = $derived(scaleDegrees(tonic, sel.scale));
	const notes = $derived(scaleOnBoard(tonic, sel.scale, tuning.current, sel.frets));
	const caged = $derived(supportsCaged(sel.scale) && cagedFits(tuning.current));
	const positions = $derived(
		sel.system === 'caged' && caged
			? cagedPositions(tonic, sel.scale, tuning.current)
			: scalePositions(tonic, sel.scale, tuning.current)
	);
	const base = $derived(positions.find((p) => p.id === sel.position) ?? null);
	const upper = $derived(base && base.maxFret + 12 <= sel.frets ? shiftPosition(base, 12) : null);
	const active = $derived(sel.octave && upper ? upper : base);

	// Keep the selection consistent when the scale or fret count changes:
	// CAGED only for the modes, a position only if it still exists, an octave only if it fits.
	$effect(() => {
		if (sel.system === 'caged' && !caged) sel.system = '3nps';
		if (sel.position && !base) sel.position = '';
		if (sel.octave && !upper) sel.octave = false;
	});

	// URL state: read once in the browser (the page is prerendered), then keep the URL in step.
	let ready = false;
	onMount(() => {
		restoreTuning(page.url.searchParams);
		sel = parseSelection(page.url.searchParams);
		ready = true;
	});
	$effect(() => {
		const query = withTuning(serializeSelection(sel)).toString();
		if (!ready) return;
		const search = query ? `?${query}` : '';
		if (search === location.search) return;
		// Same page, only the query changes (shallow: no navigation, no load, no scroll);
		// page.url.pathname already includes the base path.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(`${page.url.pathname}${search}`, { shallow: true, replace: true });
	});

	const nameFor = (pc: number) => tonicName(pc, sel.scale);
	const range = (p: { minFret: number; maxFret: number }) => t().common.frets(p.minFret, p.maxFret);

	const fretOptions = [
		{ value: 22, label: '22' },
		{ value: 24, label: '24' }
	] as const;

	const labelOptions = $derived<{ value: LabelMode; label: string }[]>([
		{ value: 'name', label: t().common.note },
		{ value: 'interval', label: t().common.interval },
		{ value: 'degree', label: t().common.degree }
	]);

	const systemOptions = $derived<{ value: PositionSystem; label: string }[]>([
		{ value: '3nps', label: t().scales.threeNps },
		{ value: 'caged', label: 'CAGED' }
	]);

	const octaveOptions = $derived(
		base && upper
			? [
					{ value: 'low', label: range(base) },
					{ value: 'high', label: range(upper) }
				]
			: []
	);
	const octaveChoice = {
		get value() {
			return sel.octave ? 'high' : 'low';
		},
		set value(v: string) {
			sel.octave = v === 'high';
		}
	};

	const scaleGroups = $derived(scaleOptions(t()));

	const legend = $derived([
		{ family: 'root', text: t().common.root },
		{ family: 'third', text: t().common.third },
		{ family: 'seventh', text: t().common.seventh },
		{ family: 'other', text: t().common.otherScaleNotes }
	]);
</script>

<svelte:head><title>{tonic} {scaleTitle} · FretNoesis</title></svelte:head>

<div class="page">
	<Card variant="panel">
		<div class="hero">
			<div>
				<p class="eyebrow">{t().scales.eyebrow}</p>
				<h1>{tonic} {scaleTitle}</h1>
				<p class="formula">{degrees.map((d) => d.interval).join('  ')}</p>
			</div>
			<div class="controls">
				<div class="control">
					<span aria-hidden="true">{t().common.labels}</span>
					<SegmentedControl
						label={t().common.labelsName}
						options={labelOptions}
						bind:value={sel.label}
					/>
				</div>
				<div class="control">
					<span aria-hidden="true">{t().scales.frets}</span>
					<SegmentedControl
						label={t().scales.fretCount}
						options={fretOptions}
						bind:value={sel.frets}
					/>
				</div>
			</div>
		</div>

		<Fretboard frets={sel.frets} tuning={tuning.current} {notes} label={sel.label} {active} />

		<ul class="legend" aria-label={t().common.legend}>
			{#each legend as item (item.family)}
				<li><span class="swatch {item.family}" aria-hidden="true"></span>{item.text}</li>
			{/each}
			{#if active}
				<li><span class="swatch out" aria-hidden="true"></span>{t().common.outside}</li>
			{/if}
			<li class="hint">{t().scales.hoverHint}</li>
		</ul>

		<div class="positions">
			{#if caged}
				<div class="control">
					<span aria-hidden="true">{t().scales.system}</span>
					<SegmentedControl
						label={t().scales.systemName}
						options={systemOptions}
						bind:value={sel.system}
					/>
				</div>
			{/if}
			<PositionPicker {positions} bind:value={sel.position} />
			{#if octaveOptions.length}
				<div class="control">
					<span aria-hidden="true">{t().common.whereOnNeck}</span>
					<SegmentedControl
						label={t().common.positionOnNeck}
						options={octaveOptions}
						bind:value={octaveChoice.value}
					/>
				</div>
			{/if}
		</div>
	</Card>

	<div class="grid">
		<Card title={t().common.key}>
			<KeyWheel bind:value={sel.tonicPc} name={nameFor} />
		</Card>

		<Card title={t().common.scale}>
			<div class="scale">
				<Select label={t().common.scaleType} groups={scaleGroups} bind:value={sel.scale} />
				<ol class="degrees" aria-label={t().common.scaleDegrees}>
					{#each degrees as d (d.degree)}
						<li class:root={d.degree === 1}>
							<span class="degree">{t().common.degreeN(d.degree)}</span>
							<span class="note">{d.note}</span>
							<span class="interval">{d.interval}</span>
						</li>
					{/each}
				</ol>
			</div>
		</Card>
	</div>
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

	.legend {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-5);
		margin: var(--space-4) 0 0;
		padding: 0;
		list-style: none;
		font-size: 13px;
		font-weight: 500;
		color: var(--color-text-secondary);
	}

	.legend li {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
	}

	.swatch {
		width: 12px;
		height: 12px;
		border-radius: 50%;
	}

	.swatch.root {
		background: var(--note-root);
	}

	.swatch.third {
		background: var(--iv-teal);
	}

	.swatch.seventh {
		background: var(--iv-lavender);
	}

	.swatch.other {
		background: var(--note-tone);
		box-shadow: inset 0 0 0 1.5px var(--note-tone-outline);
	}

	.swatch.out {
		background: var(--note-out);
		box-shadow: inset 0 0 0 1.5px var(--note-out-outline);
		opacity: 0.6;
	}

	.legend .hint {
		margin-left: auto;
		color: var(--color-text-muted);
	}

	.positions {
		display: grid;
		gap: var(--space-4);
		justify-items: start;
		margin-top: var(--space-5);
		padding-top: var(--space-4);
		border-top: 1px solid var(--color-border);
	}

	.grid {
		display: grid;
		grid-template-columns: minmax(280px, 1fr) minmax(0, 2fr);
		gap: var(--space-4);
	}

	.scale {
		display: grid;
		gap: var(--space-4);
	}

	.degrees {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(88px, 1fr));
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

	@media (max-width: 900px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (hover: none) {
		.legend .hint {
			display: none;
		}
	}
</style>
