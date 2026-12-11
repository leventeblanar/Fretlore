<script lang="ts">
	import Fretboard from '#lib/fretboard/Fretboard.svelte';
	import type { LabelMode } from '#lib/fretboard/types.ts';
	import { scalePositions } from '#lib/theory/positions.ts';
	import { scaleDegrees, scaleOnBoard, tonicName } from '#lib/theory/scales.ts';
	import { STANDARD } from '#lib/theory/tuning.ts';
	import Card from '#lib/ui/Card.svelte';
	import KeyWheel from '#lib/ui/KeyWheel.svelte';
	import PositionPicker from '#lib/ui/PositionPicker.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import Select from '#lib/ui/Select.svelte';
	import { SCALE_GROUPS, SCALES } from './catalog';

	let tonicPc = $state(9); // A
	let scale = $state('harmonic minor');
	let position = $state(0); // 0 = whole neck
	let frets = $state(24);
	let label = $state<LabelMode>('interval');

	const info = $derived(SCALES.find((s) => s.id === scale) ?? SCALES[0]);
	const tonic = $derived(tonicName(tonicPc, scale));
	const degrees = $derived(scaleDegrees(tonic, scale));
	const notes = $derived(scaleOnBoard(tonic, scale, STANDARD, frets));
	const positions = $derived(scalePositions(tonic, scale, STANDARD));
	const active = $derived(positions[position - 1] ?? null);

	// A pentatonic has 5 positions: fall back to the whole neck if the old one is gone.
	$effect(() => {
		if (position > positions.length) position = 0;
	});

	const nameFor = (pc: number) => tonicName(pc, scale);

	const fretOptions = [
		{ value: 22, label: '22' },
		{ value: 24, label: '24' }
	] as const;

	const labelOptions: { value: LabelMode; label: string }[] = [
		{ value: 'name', label: 'Hang' },
		{ value: 'interval', label: 'Intervallum' },
		{ value: 'degree', label: 'Fok' }
	];

	const scaleGroups = SCALE_GROUPS.map((g) => ({
		label: g.label,
		options: g.options.map((s) => ({ value: s.id, label: s.label }))
	}));

	const legend = [
		{ family: 'root', text: 'Alaphang' },
		{ family: 'third', text: 'Terc' },
		{ family: 'seventh', text: 'Szeptim' },
		{ family: 'other', text: 'Többi skálahang' }
	] as const;
</script>

<svelte:head><title>{tonic} {info?.title} · Fretlore</title></svelte:head>

<div class="page">
	<Card variant="panel">
		<div class="hero">
			<div>
				<p class="eyebrow">Skála</p>
				<h1>{tonic} {info?.title}</h1>
				<p class="formula">{degrees.map((d) => d.interval).join('  ')}</p>
			</div>
			<div class="controls">
				<div class="control">
					<span aria-hidden="true">Felirat</span>
					<SegmentedControl label="Hangpontok felirata" options={labelOptions} bind:value={label} />
				</div>
				<div class="control">
					<span aria-hidden="true">Bundok</span>
					<SegmentedControl label="Bundok száma" options={fretOptions} bind:value={frets} />
				</div>
			</div>
		</div>

		<Fretboard {frets} {notes} {label} {active} />

		<ul class="legend" aria-label="Jelmagyarázat">
			{#each legend as item (item.family)}
				<li><span class="swatch {item.family}" aria-hidden="true"></span>{item.text}</li>
			{/each}
			{#if active}
				<li><span class="swatch out" aria-hidden="true"></span>Fekvésen kívül</li>
			{/if}
			<li class="hint">Vidd az egeret egy hangra: az összes ugyanilyen hang kiemelődik.</li>
		</ul>

		<div class="positions">
			<PositionPicker {positions} bind:value={position} />
		</div>
	</Card>

	<div class="grid">
		<Card title="Hangnem">
			<KeyWheel bind:value={tonicPc} name={nameFor} />
		</Card>

		<Card title="Skála">
			<div class="scale">
				<Select label="Skálatípus" groups={scaleGroups} bind:value={scale} />
				<ol class="degrees" aria-label="Skálafokok">
					{#each degrees as d (d.degree)}
						<li class:root={d.degree === 1}>
							<span class="degree">{d.degree}. fok</span>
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
		align-items: center;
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
	}

	.legend .hint {
		margin-left: auto;
		color: var(--color-text-muted);
	}

	.positions {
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
