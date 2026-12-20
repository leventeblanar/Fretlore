<script lang="ts">
	import { onMount } from 'svelte';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import ScaleFinder from '#lib/ui/ScaleFinder.svelte';
	import { buildChord } from '#lib/theory/chords.ts';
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
	import { windowChoices, windowLayout, scaleWindow } from '#lib/theory/scale/windows.ts';
	import { sameTuning, STANDARD, openMidi } from '#lib/theory/tuning.ts';
	import { scalePositions, shiftPosition, type Position } from '#lib/theory/positions.ts';
	import { scaleDegrees, scaleOnBoard, tonicName } from '#lib/theory/scales.ts';
	import { restoreTuning, tuning, withTuning } from '#lib/state/tuning.svelte.ts';
	import ScalePractice from '#lib/ui/ScalePractice.svelte';
	import {
		EXERCISES,
		exerciseSteps,
		nearbyWindow,
		type PracticePosition
	} from '#lib/theory/scale/exercises.ts';
	import Card from '#lib/ui/Card.svelte';
	import { scaleUsage } from '#lib/theory/scale/usage.ts';
	import { scaleInfo } from '#lib/scale-search.ts';
	import PositionPicker from '#lib/ui/PositionPicker.svelte';
	import BoardToolbar from '#lib/ui/BoardToolbar.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import ToneStrip from '#lib/ui/ToneStrip.svelte';
	import Select from '#lib/ui/Select.svelte';

	let sel = $state<Selection>({ ...DEFAULT_SELECTION });

	const info = $derived(scaleInfo(sel.scale));
	const scaleTitle = $derived(t().scales.names[sel.scale]?.title ?? sel.scale);
	const tonic = $derived(tonicName(sel.tonicPc, sel.scale));
	const degrees = $derived(scaleDegrees(tonic, sel.scale));
	const usage = $derived(scaleUsage(sel.scale, degrees));
	const guide = $derived(t().scales.usage);
	const notes = $derived(scaleOnBoard(tonic, sel.scale, tuning.current, sel.frets));
	const caged = $derived(supportsCaged(sel.scale) && cagedFits(tuning.current));
	const nps = $derived(degrees.length === 5 || degrees.length === 7);
	const inWindow = $derived(sel.system === 'window');
	const standard = $derived(sameTuning(tuning.current, STANDARD));
	const layout = $derived(windowLayout(tuning.current, sel.frets, sel.hand));
	const start = $derived(Math.min(Number(sel.position), layout.lastStart));
	const choices = $derived(
		inWindow && sel.position ? windowChoices(notes, degrees, tuning.current, sel.frets, start) : []
	);
	const selected = $derived(
		choices.find((c) => c.hand === sel.hand) ??
			choices.find((c) => c.hand === sel.hand.replace('-shift', '')) ??
			choices[0]
	);
	const windowPosition = $derived(selected?.shape ?? null);
	const positions = $derived(
		(inWindow
			? []
			: sel.system === 'caged' && caged
				? cagedPositions(tonic, sel.scale, tuning.current)
				: nps
					? scalePositions(tonic, sel.scale, tuning.current)
					: []
		).filter((p) => p.minFret >= 0 && p.maxFret <= sel.frets)
	);
	const base = $derived(positions.find((p) => p.id === sel.position) ?? null);
	const upper = $derived(base && base.maxFret + 12 <= sel.frets ? shiftPosition(base, 12) : null);
	const active = $derived(inWindow ? windowPosition : sel.octave && upper ? upper : base);

	let step = $state(0);
	let sound = $state(true);
	let repeat = $state(false);
	const following = $derived.by(() => {
		const next: PracticePosition[] = [];
		if (!active || !sel.exercise) return next;
		if (inWindow) {
			for (let fret = start + 1; fret <= layout.lastStart; fret++) {
				const shape = scaleWindow(notes, tuning.current, sel.frets, fret, sel.hand);
				if (shape) next.push(shape);
			}
		} else {
			for (const p of positions.slice(positions.findIndex((p) => p.id === active.id) + 1)) {
				next.push(sel.octave && p.maxFret + 12 <= sel.frets ? shiftPosition(p, 12) : p);
			}
		}
		return next;
	});
	const steps = $derived(
		sel.exercise
			? exerciseSteps(notes, sel.exercise, sel.alternate ? [active, ...following] : [active])
			: []
	);
	const current = $derived(steps[step]);
	const shown = $derived(current?.position ?? active);
	const alternative = $derived(
		sel.exercise && !steps.length
			? nearbyWindow(notes, tuning.current, sel.frets, active?.minFret ?? 0, sel.exercise)
			: undefined
	);
	const exerciseOptions = $derived([
		{ value: '', label: t().practice.off },
		...EXERCISES.map((value) => ({ value, label: t().practice[value] }))
	]);
	function useWindow(start: number) {
		sel.system = 'window';
		sel.hand = 'index';
		sel.position = String(start);
		sel.octave = false;
	}
	function changeSystem(system: PositionSystem) {
		sel.position = '';
		sel.system = system;
	}
	const systemChoice = {
		get value() {
			return sel.system;
		},
		set value(system: PositionSystem) {
			changeSystem(system);
		}
	};
	$effect(() => {
		if (!inWindow && !nps) changeSystem('window');
		else if (sel.system === 'caged' && !caged) changeSystem('3nps');
		if (!standard && sel.hand.endsWith('-shift'))
			sel.hand = sel.hand === 'index-shift' ? 'index' : 'little';
		if (inWindow && sel.position && selected) {
			if (Number(sel.position) !== start) sel.position = String(start);
			if (sel.hand !== selected.hand) sel.hand = selected.hand;
		}
		if (sel.position && !active) sel.position = '';
		if (sel.octave && !upper) sel.octave = false;
		if (sel.label === 'finger' && !windowPosition) sel.label = 'interval';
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

	const labelOptions = $derived<{ value: LabelMode; label: string }[]>([
		{ value: 'name', label: t().common.note },
		{ value: 'interval', label: t().common.interval },
		{ value: 'degree', label: t().common.degree },
		...(windowPosition ? ([{ value: 'finger', label: t().arpeggios.finger }] as const) : [])
	]);

	const systemOptions = $derived.by(() => {
		const options: { value: PositionSystem; label: string }[] = [];
		if (nps)
			options.push({
				value: '3nps',
				label: degrees.length === 5 ? t().scales.box : t().scales.threeNps
			});
		if (caged) options.push({ value: 'caged', label: 'CAGED' });
		options.push({ value: 'window', label: t().scales.window });
		return options;
	});
	const windowOptions = $derived.by(() => {
		const low = openMidi(tuning.current)[0] ?? 0;
		const labels = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];
		return [
			{ value: '', label: t().positions.wholeNeck },
			...Array.from({ length: layout.lastStart + 1 }, (_, i) => ({
				value: String(i),
				label: `${t().common.frets(i, i + 4 + Number(layout.shift))} · ${labels[(low + i - sel.tonicPc) % 12]}`
			}))
		];
	});
	const handOptions = $derived(
		choices.map(({ hand: value, cost }) => ({
			value,
			label:
				(start === 0 && !value.endsWith('-shift')
					? t().scales.openPosition
					: value.startsWith('index')
						? t().scales.index
						: t().scales.little) +
				(value.endsWith('-shift') ? ' · ' + t().scales.shift : '') +
				(choices.length > 1 && cost === choices[0]?.cost && cost !== choices.at(-1)?.cost
					? ' ★'
					: '')
		}))
	);
	// The pager above the neck: every window start, or every position of the system in
	// both octaves where it fits, from the nut up.
	const stops = $derived.by(() => {
		if (inWindow)
			return Array.from({ length: layout.lastStart + 1 }, (_, i) => ({
				id: String(i),
				octave: false,
				minFret: i,
				maxFret: i + 4 + Number(layout.shift)
			}));
		return positions
			.flatMap((p) => [
				{ id: p.id, octave: false, minFret: p.minFret, maxFret: p.maxFret },
				...(p.maxFret + 12 <= sel.frets
					? [{ id: p.id, octave: true, minFret: p.minFret + 12, maxFret: p.maxFret + 12 }]
					: [])
			])
			.sort((a, b) => a.minFret - b.minFret || a.maxFret - b.maxFret);
	});
	const stopIndex = $derived(
		sel.position === ''
			? -1
			: inWindow
				? start
				: stops.findIndex((x) => x.id === sel.position && x.octave === Boolean(sel.octave && upper))
	);
	/** The previous (-1) or next (1) stop along the neck, round from the end to the start. */
	function turn(delta: 1 | -1) {
		const n = stops.length;
		if (!n) return;
		const i = stopIndex < 0 ? (delta > 0 ? 0 : n - 1) : (stopIndex + delta + n) % n;
		const next = stops[i];
		if (!next) return;
		sel.position = next.id;
		sel.octave = next.octave;
	}
	const positionName = (p: Position) => {
		const name = p.name ? t().positions.name(p.name) : p.id;
		return p.variant ? `${name} · ${p.variant}` : name;
	};
	const shownName = $derived(
		inWindow ? t().scales.window : base ? positionName(base) : t().positions.wholeNeck
	);
	const shownRange = $derived(
		stopIndex < 0
			? null
			: `${range(active ?? stops[stopIndex] ?? { minFret: 0, maxFret: 0 })} · ${stopIndex + 1} / ${stops.length}`
	);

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

	const chord = $derived(sel.quality ? buildChord(tonic, sel.quality) : null);
	const chordPitches = $derived(new Set(chord?.tones.map((n) => n.pc)));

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
		<h1 class="visually-hidden">{tonic} {scaleTitle}</h1>
		<BoardToolbar {labelOptions} bind:label={sel.label} bind:frets={sel.frets}>
			<ScaleFinder
				bind:value={sel.scale}
				bind:quality={sel.quality}
				bind:pc={sel.tonicPc}
				{nameFor}
			/>
		</BoardToolbar>
		<div class="strip">
			<ToneStrip
				label={t().common.scaleDegrees}
				tones={degrees.map((d) => ({
					note: d.note,
					interval: d.interval,
					root: d.degree === 1,
					name: t().common.degreeN(d.degree)
				}))}
			/>
			{#if info}
				<details>
					<summary>{t().scales.picker.details}</summary>
					<div class="usage">
						{#if usage.source === 'chromatic'}
							<p>{guide.passing}</p>
						{:else}
							<p>{guide[usage.source]} <strong>{usage.chords.join(' · ')}</strong></p>
							{#if usage.mode}
								<p>
									{guide.mode(
										usage.mode.tonic + ' ' + t().scales.names[usage.mode.parent]?.title,
										usage.mode.degree
									)}
								</p>
							{/if}
							{#if sel.scale === 'dorian'}<p>{guide.dorian(tonic)}</p>
							{:else if sel.scale === 'lydian'}<p>{guide.lydian(tonic)}</p>
							{:else if sel.scale === 'mixolydian'}<p>{guide.mixolydian(tonic)}</p>
							{:else if sel.scale === 'locrian b4'}<p>{guide.altered}</p>
							{:else if sel.scale === 'mixolydian sharp 4'}<p>{guide.sharpFour}</p>
							{/if}
						{/if}
						<p>
							{#if usage.source !== 'chromatic'}{guide.line} ·
							{/if}<strong>
								{usage.line.map((d) => d.note + ' (' + d.interval + ')').join(' → ')}
							</strong>
						</p>
					</div>
					<div class="explanation">
						{#each degrees as d (d.degree)}
							<span>{t().common.degreeN(d.degree)} · {d.note} ({d.interval})</span>
						{/each}
					</div>
					{#if info.other.length}<p>{t().scales.aliases} · {info.other.join(' · ')}</p>{/if}
				</details>
			{/if}
		</div>
		<div class="pager">
			<div class="pager-buttons">
				<button
					type="button"
					class="icon"
					aria-label={t().common.previousPosition}
					disabled={!stops.length}
					onclick={() => turn(-1)}
				>
					<ChevronLeft size={20} />
				</button>
				<button
					type="button"
					class="icon"
					aria-label={t().common.nextPosition}
					disabled={!stops.length}
					onclick={() => turn(1)}
				>
					<ChevronRight size={20} />
				</button>
			</div>
			<p class="pager-now" aria-live="polite">
				<strong>{stopIndex < 0 ? t().positions.wholeNeck : shownName}</strong>
				{#if shownRange}<span>{shownRange}</span>{/if}
			</p>
		</div>

		<Fretboard
			{chordPitches}
			frets={sel.frets}
			tuning={tuning.current}
			{notes}
			label={sel.label}
			active={shown}
			step={current ?? null}
			fingers={current?.position?.fingers ?? windowPosition?.fingers ?? new Map()}
		/>

		<ul class="legend" aria-label={t().common.legend}>
			{#each legend as item (item.family)}
				<li><span class="swatch {item.family}" aria-hidden="true"></span>{item.text}</li>
			{/each}
			{#if active}
				<li><span class="swatch out" aria-hidden="true"></span>{t().common.outside}</li>
			{/if}
			{#if chord}<li>
					◎ {t().scales.chordTones} · {chord.symbol} · {chord.tones.map((n) => n.name).join(' ')}
				</li>{/if}
			<li class="hint">{t().scales.hoverHint}</li>
		</ul>

		<div class="positions">
			{#if systemOptions.length > 1}
				<div class="control">
					<span aria-hidden="true">{t().scales.system}</span>
					<SegmentedControl
						label={t().scales.systemName}
						options={systemOptions}
						bind:value={systemChoice.value}
					/>
				</div>
			{/if}
			{#if inWindow}
				<div class="controls windows">
					<div class="control">
						<Select
							label={t().common.whereOnNeck}
							groups={[{ label: t().scales.window, options: windowOptions }]}
							bind:value={sel.position}
						/>
					</div>
					{#if windowPosition}
						<div class="finger-choice">
							<Select
								label={t().scales.hand}
								groups={[{ label: t().scales.hand, options: handOptions }]}
								bind:value={sel.hand}
							/>
							{#if choices[0]?.cost !== choices.at(-1)?.cost}
								<small>★ {t().scales.easeHint}</small>
							{/if}
						</div>
					{/if}
				</div>
			{:else}
				<PositionPicker {positions} bind:value={sel.position} />
			{/if}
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

	<Card title={t().practice.title}>
		<div class="practice">
			<Select
				label={t().practice.exercise}
				groups={[{ label: t().practice.title, options: exerciseOptions }]}
				bind:value={sel.exercise}
			/>
			{#if following.length}
				<label class="alternate">
					<input type="checkbox" bind:checked={sel.alternate} />{t().practice.alternate}
				</label>
			{/if}
			{#if steps.length}
				<p>{t().practice.hint}</p>
				{#key steps}
					<ScalePractice
						bind:sound
						bind:repeat
						{steps}
						strings={tuning.current.strings.length}
						bind:index={step}
					/>
				{/key}
			{:else if sel.exercise}
				<p>
					{sel.exercise === 'nine' || sel.exercise === 'fourths'
						? t().practice.missingRun
						: t().practice.missing}
				</p>
				{#if alternative !== undefined}
					{@const target = alternative}
					<button onclick={() => useWindow(target)}>
						{t().practice.use} · {t().common.frets(target, target + 4)}
					</button>
				{/if}
			{/if}
		</div>
	</Card>
</div>

<style>
	.alternate {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		accent-color: var(--color-primary);
		font-size: 14px;
	}

	.windows,
	.finger-choice {
		min-width: 0;
		max-width: 100%;
	}
	.finger-choice {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-1);
	}
	.finger-choice small {
		color: var(--color-text-muted);
		font-size: 12px;
	}
	.windows :global(.field) {
		min-width: 0;
		max-width: 100%;
	}

	.practice {
		display: grid;
		gap: var(--space-3);
		grid-template-columns: minmax(0, 1fr);
	}
	.practice p {
		font-size: 13px;
		color: var(--color-text-muted);
	}
	.practice button {
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background: var(--color-surface-raised);
		color: var(--color-text);
		min-width: 40px;
		min-height: 40px;
		cursor: pointer;
	}
	.pager {
		display: grid;
		justify-items: start;
		gap: var(--space-2);
		margin-bottom: var(--space-3);
	}

	.pager-buttons {
		display: flex;
		gap: var(--space-2);
	}

	.pager-now {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--space-2);
		margin: 0;
	}

	.pager-now span {
		color: var(--color-text-muted);
		font-variant-numeric: tabular-nums;
	}

	.icon:disabled {
		opacity: 0.4;
		cursor: default;
	}

	.positions .control {
		align-items: end;
		flex-direction: row;
		flex-wrap: wrap;
	}

	.page {
		display: grid;
		gap: var(--space-4);
		max-width: 1600px;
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

	.strip,
	.explanation {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
	}
	.strip {
		justify-content: space-between;
		margin-bottom: var(--space-4);
	}
	details {
		font-size: 13px;
		color: var(--color-text-muted);
	}
	summary {
		cursor: pointer;
	}
	details[open] {
		width: 100%;
	}
	.explanation,
	details p {
		margin-top: var(--space-2);
	}
	.usage {
		margin-top: var(--space-3);
		padding-left: var(--space-3);
		border-left: 2px solid var(--color-primary);
		color: var(--color-text-secondary);
		font-size: 14px;
		line-height: 1.5;
	}
	.usage strong {
		color: var(--color-text);
	}
	.explanation span {
		padding: var(--space-1) var(--space-2);
		background: var(--color-surface-raised);
		border-radius: var(--radius-sm);
	}
	@media (hover: none) {
		.legend .hint {
			display: none;
		}
	}
</style>
