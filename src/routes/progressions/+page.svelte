<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import Trash from '@lucide/svelte/icons/trash';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import VolumeX from '@lucide/svelte/icons/volume-x';
	import X from '@lucide/svelte/icons/x';
	import { play, preload, stopAll, strum } from '#lib/audio/guitar.ts';
	import { scaleOptions } from '#lib/catalog.ts';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import Fretboard from '#lib/fretboard/Fretboard.svelte';
	import {
		DEFAULT_PROGRESSION_SELECTION,
		MAX_ITEMS,
		PROGRESSION_SCALES,
		insertItem,
		moveItem,
		parseProgressionSelection,
		serializeProgressionSelection,
		type ProgressionItem,
		type ProgressionSelection
	} from '#lib/state/progression-selection.ts';
	import { arpeggioPositions } from '#lib/theory/arpeggios.ts';
	import { chordOnBoard } from '#lib/theory/chords.ts';
	import { diatonicChords, type DiatonicChord } from '#lib/theory/diatonic.ts';
	import { midiAt, type FretPos } from '#lib/theory/notes.ts';
	import { nearestPosition } from '#lib/theory/progressions.ts';
	import { scaleDegrees, scaleOnBoard, tonicName } from '#lib/theory/scales.ts';
	import { restoreTuning, tuning, withTuning } from '#lib/state/tuning.svelte.ts';
	import { REGIONS } from '#lib/theory/voicings.ts';
	import Card from '#lib/ui/Card.svelte';
	import KeyWheel from '#lib/ui/KeyWheel.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import Select from '#lib/ui/Select.svelte';

	const FRETS = 24;

	let sel = $state<ProgressionSelection>({ ...DEFAULT_PROGRESSION_SELECTION, items: [] });

	const scaleTitle = $derived(t().scales.names[sel.scale]?.title ?? sel.scale);
	const tonic = $derived(tonicName(sel.tonicPc, sel.scale));
	const degrees = $derived(scaleDegrees(tonic, sel.scale));
	const triads = $derived(diatonicChords(tonic, sel.scale, false));
	const sevenths = $derived(diatonicChords(tonic, sel.scale, true));
	const chordOf = (item: ProgressionItem): DiatonicChord | undefined =>
		(item.seventh ? sevenths : triads)[item.degree - 1];

	// The progression the user built, and the chord in focus (shown on the board).
	const lane = $derived(sel.items.flatMap((item) => chordOf(item) ?? []));
	const current = $derived(lane[sel.step] ?? null);
	const region = $derived(REGIONS[sel.region] ?? { minFret: 5, maxFret: 9 });

	// Each chord as an arpeggio, in the position nearest the chosen region: the hand stays put.
	const positionOf = (c: DiatonicChord) =>
		nearestPosition(arpeggioPositions(c.chord, tuning.current), region.minFret, FRETS);
	const active = $derived(current ? positionOf(current) : null);
	const route = $derived(active?.notes ?? []);
	// No chord in focus: the whole scale.
	const notes = $derived(
		current
			? chordOnBoard(current.chord, tuning.current, FRETS)
			: scaleOnBoard(tonic, sel.scale, tuning.current, FRETS)
	);

	// Playback: up through each chord's arpeggio, then on to the next chord.
	let note = $state(0);
	let playing = $state(false);
	let sound = $state(true);
	let tempo = $state<'slow' | 'medium' | 'fast'>('medium');
	const MS = { slow: 700, medium: 450, fast: 280 } as const;
	const routeKey = $derived(route.map((n) => `${n.string}-${n.fret}`).join(','));

	$effect(() => {
		void routeKey;
		note = 0;
	});

	// Fetch every note of the progression ahead, so playback does not stall at a chord change.
	$effect(() =>
		preload(lane.flatMap((c) => positionOf(c)?.notes.map((n) => midiAt(tuning.current, n)) ?? []))
	);

	const sing = (n: FretPos | undefined) => {
		if (sound && n) {
			void play(midiAt(tuning.current, n), { length: Math.max(1, (MS[tempo] / 1000) * 2.5) });
		}
	};

	$effect(() => {
		if (!playing) return;
		const timer = setInterval(() => {
			if (note + 1 < route.length) {
				note += 1;
			} else {
				sel.step = (sel.step + 1) % Math.max(1, lane.length);
				note = 0;
			}
			sing(route[note]);
		}, MS[tempo]);
		return () => clearInterval(timer);
	});

	// Nothing left to play: stop.
	$effect(() => {
		if (!lane.length) playing = false;
	});

	function toggle() {
		if (!lane.length) return;
		playing = !playing;
		if (playing) sing(route[note]);
		else stopAll();
	}

	const strumChord = (c: DiatonicChord | undefined) => {
		const shape = c ? positionOf(c) : null;
		if (sound && shape) strum(shape.notes.map((n) => midiAt(tuning.current, n)));
	};

	/** Focus a chord of the progression and strum it. */
	function focus(i: number) {
		if (!lane.length) return;
		playing = false;
		stopAll();
		sel.step = (i + lane.length) % lane.length;
		note = 0;
		strumChord(lane[sel.step]);
	}

	// Building the progression.
	function add(item: ProgressionItem, at = sel.items.length) {
		if (sel.items.length >= MAX_ITEMS) return;
		sel.items = insertItem(sel.items, item, at);
		focus(at);
	}

	function remove(i: number) {
		sel.items = sel.items.filter((_, k) => k !== i);
		if (sel.step >= sel.items.length) sel.step = Math.max(0, sel.items.length - 1);
		else if (i < sel.step) sel.step -= 1;
	}

	function move(from: number, to: number) {
		const focused = sel.items[sel.step];
		sel.items = moveItem(sel.items, from, to);
		if (focused) sel.step = sel.items.indexOf(focused);
	}

	function clear() {
		playing = false;
		stopAll();
		sel.items = [];
		sel.step = 0;
	}

	// Drag and drop: blocks from the palette are copied into the lane, lane items are moved.
	const DRAG_TYPE = 'application/x-fretnoesis-chord';
	type Dragged = { from: 'palette'; item: ProgressionItem } | { from: 'lane'; index: number };
	let laneEl = $state<HTMLOListElement>();
	let dropAt = $state<number | null>(null);

	function dragStart(e: DragEvent, data: Dragged) {
		if (!e.dataTransfer) return;
		e.dataTransfer.setData(DRAG_TYPE, JSON.stringify(data));
		e.dataTransfer.effectAllowed = data.from === 'palette' ? 'copy' : 'move';
	}

	/** Where a drop at the pointer would land: before the first item after the pointer. */
	function insertionIndex(e: DragEvent): number {
		const items = laneEl ? [...laneEl.querySelectorAll<HTMLElement>('[data-lane-item]')] : [];
		for (const [i, el] of items.entries()) {
			const r = el.getBoundingClientRect();
			if (e.clientY < r.top) return i;
			if (e.clientY <= r.bottom && e.clientX < r.left + r.width / 2) return i;
		}
		return items.length;
	}

	function dragOver(e: DragEvent) {
		if (!e.dataTransfer?.types.includes(DRAG_TYPE)) return;
		e.preventDefault();
		e.dataTransfer.dropEffect = e.dataTransfer.effectAllowed === 'move' ? 'move' : 'copy';
		dropAt = insertionIndex(e);
	}

	function drop(e: DragEvent) {
		const raw = e.dataTransfer?.getData(DRAG_TYPE);
		const at = dropAt ?? sel.items.length;
		dropAt = null;
		if (!raw) return;
		e.preventDefault();
		const data = JSON.parse(raw) as Dragged;
		if (data.from === 'palette') add(data.item, at);
		else move(data.index, at);
	}

	/** Keyboard on a lane item: Delete removes it, Shift + arrows move it. */
	function laneKey(e: KeyboardEvent, i: number) {
		if (e.key === 'Delete' || e.key === 'Backspace') {
			e.preventDefault();
			remove(i);
		} else if (e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
			e.preventDefault();
			const to = e.key === 'ArrowLeft' ? i - 1 : i + 2;
			if (to < 0 || to > sel.items.length) return;
			move(i, to);
		}
	}

	onDestroy(stopAll);

	// URL state: read once in the browser (the page is prerendered), then keep the URL in step.
	let ready = false;
	onMount(() => {
		restoreTuning(page.url.searchParams);
		sel = parseProgressionSelection(page.url.searchParams);
		ready = true;
	});
	$effect(() => {
		const query = withTuning(serializeProgressionSelection(sel)).toString();
		if (!ready) return;
		const search = query ? `?${query}` : '';
		if (search === location.search) return;
		// Same page, only the query changes (shallow: no navigation, no load, no scroll);
		// page.url.pathname already includes the base path.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(`${page.url.pathname}${search}`, { shallow: true, replace: true });
	});

	const nameFor = (pc: number) => tonicName(pc, sel.scale);

	const regionOptions = $derived(
		REGIONS.map((r, i) => ({
			value: i,
			label: r.minFret === 0 ? t().common.open : `${r.minFret}–${r.maxFret}`
		}))
	);

	const scaleGroups = $derived(scaleOptions(t(), (s) => PROGRESSION_SCALES.includes(s)));

	const labelOptions = $derived([
		{ value: 'name', label: t().common.note },
		{ value: 'interval', label: t().common.interval }
	] as const);

	const tempoOptions = $derived([
		{ value: 'slow', label: t().common.slow },
		{ value: 'medium', label: t().common.medium },
		{ value: 'fast', label: t().common.fast }
	] as const);

	const legend = $derived([
		{ family: 'root', text: t().common.root },
		{ family: 'third', text: t().common.third },
		{ family: 'seventh', text: t().common.seventh },
		{ family: 'other', text: current ? t().common.otherChordTones : t().common.otherScaleNotes }
	]);

	const palette = $derived([
		{ title: t().qualities.groups.triads, seventh: false, chords: triads },
		{ title: t().qualities.groups.fourNote, seventh: true, chords: sevenths }
	]);
</script>

<svelte:head>
	<title>{tonic} {scaleTitle} · {t().progressions.title} · FretNoesis</title>
</svelte:head>

{#snippet block(c: DiatonicChord)}
	<span class="block-numeral">{c.numeral}</span>
	<span class="block-symbol">{c.chord.symbol}</span>
	<span class="block-notes">{c.chord.tones.map((tone) => tone.name).join(' ')}</span>
{/snippet}

<div class="page">
	<Card variant="panel">
		<div class="hero">
			<div>
				<p class="eyebrow">{t().progressions.eyebrow} · {tonic} {scaleTitle}</p>
				<h1>
					{#if current}
						<span class="numeral">{current.numeral}</span>
						{current.chord.symbol}
					{:else}
						{tonic} {scaleTitle}
					{/if}
				</h1>
				<p class="formula">
					{#if current}
						{#each current.chord.tones as tone (tone.label)}
							<span>{tone.label}<small>{tone.name}</small></span>
						{/each}
					{:else}
						{#each degrees as d (d.degree)}
							<span>{d.interval}<small>{d.note}</small></span>
						{/each}
					{/if}
				</p>
			</div>
			<div class="control">
				<span aria-hidden="true">{t().common.labels}</span>
				<SegmentedControl
					label={t().common.labelsName}
					options={labelOptions}
					bind:value={sel.label}
				/>
			</div>
		</div>

		<Fretboard
			tuning={tuning.current}
			frets={FRETS}
			{notes}
			label={sel.label}
			{active}
			{route}
			step={current ? (route[note] ?? null) : null}
			describeAs={current ? 'chord' : 'scale'}
			name={current
				? t().arpeggios.boardName(current.chord.symbol, null)
				: `${t().board.name}, ${tonic} ${scaleTitle}`}
		/>

		<ul class="legend" aria-label={t().common.legend}>
			{#each legend as item (item.family)}
				<li><span class="swatch {item.family}" aria-hidden="true"></span>{item.text}</li>
			{/each}
			{#if current}
				<li><span class="swatch out" aria-hidden="true"></span>{t().common.outside}</li>
				<li><span class="line" aria-hidden="true"></span>{t().common.route}</li>
				<li><span class="ring" aria-hidden="true"></span>{t().common.sounding}</li>
			{/if}
		</ul>

		<div class="transport">
			<button
				type="button"
				class="icon"
				aria-label={t().progressions.previousChord}
				disabled={!lane.length}
				onclick={() => focus(sel.step - 1)}
			>
				<ChevronLeft size={20} />
			</button>
			<button
				type="button"
				class="primary"
				aria-pressed={playing}
				disabled={!lane.length}
				onclick={toggle}
			>
				{#if playing}<Pause size={18} /> {t().common.pause}{:else}<Play size={18} />
					{t().common.play}{/if}
			</button>
			<button
				type="button"
				class="icon"
				aria-label={t().progressions.nextChord}
				disabled={!lane.length}
				onclick={() => focus(sel.step + 1)}
			>
				<ChevronRight size={20} />
			</button>
			<button
				type="button"
				class="icon"
				aria-label={t().common.sound}
				aria-pressed={sound}
				title={sound ? t().common.mute : t().common.unmute}
				onclick={() => {
					sound = !sound;
					if (!sound) stopAll();
				}}
			>
				{#if sound}<Volume2 size={18} />{:else}<VolumeX size={18} />{/if}
			</button>
			<div class="control">
				<span aria-hidden="true">{t().common.tempo}</span>
				<SegmentedControl label={t().common.tempo} options={tempoOptions} bind:value={tempo} />
			</div>
			<div class="control">
				<span aria-hidden="true">{t().common.whereOnNeck}</span>
				<SegmentedControl
					label={t().common.regionOnNeck}
					options={regionOptions}
					bind:value={sel.region}
				/>
			</div>
		</div>
		<section class="lane-section" aria-labelledby="lane-title">
			<div class="lane-head">
				<h2 id="lane-title">{t().progressions.lane}</h2>
				{#if lane.length}
					<button type="button" class="secondary" onclick={clear}>
						<Trash size={16} />
						{t().progressions.clear}
					</button>
				{/if}
			</div>
			<ol
				class="lane"
				class:drop-end={dropAt !== null && dropAt >= lane.length}
				class:empty={!lane.length}
				bind:this={laneEl}
				aria-label={t().progressions.laneName}
				ondragover={dragOver}
				ondragleave={(e) => {
					if (!laneEl?.contains(e.relatedTarget as Node | null)) dropAt = null;
				}}
				ondrop={drop}
			>
				{#each lane as c, i (i)}
					<li
						class="lane-item"
						class:drop-before={dropAt === i}
						data-lane-item
						draggable="true"
						ondragstart={(e) => dragStart(e, { from: 'lane', index: i })}
						ondragend={() => (dropAt = null)}
					>
						<button
							type="button"
							class="block"
							class:current={i === sel.step}
							aria-current={i === sel.step ? 'step' : undefined}
							aria-label={t().progressions.item(i + 1, c.numeral, c.chord.symbol)}
							aria-keyshortcuts="Delete Shift+ArrowLeft Shift+ArrowRight"
							onclick={() => focus(i)}
							onkeydown={(e) => laneKey(e, i)}
						>
							{@render block(c)}
						</button>
						<button
							type="button"
							class="remove"
							aria-label={t().progressions.removeItem(i + 1, c.chord.symbol)}
							onclick={() => remove(i)}
						>
							<X size={14} />
						</button>
					</li>
				{:else}
					<li class="placeholder">
						{t().progressions.placeholder}
					</li>
				{/each}
			</ol>
		</section>

		<section class="palette-section" aria-labelledby="palette-title">
			<h2 id="palette-title">{t().progressions.palette}</h2>
			<div class="palette">
				{#each palette as row (row.title)}
					<div class="palette-row">
						<h3>{row.title}</h3>
						<ul class="blocks" aria-label={row.title}>
							{#each row.chords as c (c.degree)}
								<li
									draggable="true"
									ondragstart={(e) =>
										dragStart(e, {
											from: 'palette',
											item: { degree: c.degree, seventh: row.seventh }
										})}
								>
									<button
										type="button"
										class="block"
										aria-label={t().progressions.add(c.numeral, c.chord.symbol)}
										onclick={() => add({ degree: c.degree, seventh: row.seventh })}
									>
										<span class="degree">{t().common.degreeN(c.degree)}</span>
										{@render block(c)}
									</button>
								</li>
							{/each}
						</ul>
					</div>
				{/each}
				<p class="hint">{t().progressions.paletteHint}</p>
			</div>
		</section>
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

	h1 .numeral {
		margin-right: var(--space-2);
		color: var(--color-primary);
	}

	.formula {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3);
		margin-top: var(--space-1);
		font-family: var(--font-mono);
		font-size: 14px;
		color: var(--color-text-secondary);
	}

	.formula span {
		display: inline-flex;
		align-items: baseline;
		gap: 4px;
	}

	.formula small {
		font-family: var(--font-ui);
		font-size: 12px;
		color: var(--color-text-muted);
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

	.line {
		width: 20px;
		border-top: 2px dotted var(--color-text-secondary);
	}

	.ring {
		width: 12px;
		height: 12px;
		border: 2px solid var(--color-focus);
		border-radius: 50%;
	}

	/* The progression lane */
	.lane-section {
		display: grid;
		gap: var(--space-3);
		margin-top: var(--space-5);
	}

	.lane-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		min-height: 32px;
	}

	.lane-head h2 {
		font-size: 15px;
	}

	.lane {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		min-height: 104px;
		margin: 0;
		padding: var(--space-3);
		border: 1px dashed var(--color-border);
		border-radius: var(--radius-md);
		list-style: none;
		transition: border-color var(--duration);
	}

	.lane.empty {
		align-items: center;
		justify-content: center;
	}

	.lane:has(.drop-before),
	.lane.drop-end {
		border-color: var(--color-focus);
	}

	.placeholder {
		font-size: 13px;
		color: var(--color-text-muted);
		text-align: center;
	}

	.lane-item {
		position: relative;
		width: 120px;
		cursor: grab;
	}

	/* Where a dragged block would land: a bar before the item, or after the last one. */
	.lane-item.drop-before::before,
	.lane.drop-end .lane-item:last-child::after {
		content: '';
		position: absolute;
		top: 0;
		bottom: 0;
		width: 3px;
		border-radius: 2px;
		background: var(--color-focus);
	}

	.lane-item.drop-before::before {
		left: calc(-1 * var(--space-2) / 2 - 1.5px);
	}

	.lane.drop-end .lane-item:last-child::after {
		right: calc(-1 * var(--space-2) / 2 - 1.5px);
	}

	.remove {
		position: absolute;
		top: 4px;
		right: 4px;
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		padding: 0;
		border: 0;
		border-radius: var(--radius-sm);
		background: transparent;
		color: var(--color-text-muted);
		cursor: pointer;
	}

	.remove:hover {
		background: var(--color-surface-hover);
		color: var(--color-text);
	}

	/* Chord blocks: in the palette and in the lane */
	.block {
		display: grid;
		gap: 2px;
		width: 100%;
		padding: var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		color: var(--color-text);
		font: inherit;
		text-align: left;
		cursor: grab;
		transition:
			background-color var(--duration),
			border-color var(--duration);
	}

	.block:hover {
		background: var(--color-surface-hover);
	}

	.block.current {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
	}

	.block-numeral {
		font-size: 20px;
		font-weight: 700;
	}

	.block.current .block-numeral {
		color: var(--color-primary);
	}

	.block-symbol {
		font-family: var(--font-mono);
		font-size: 14px;
		font-weight: 600;
		color: var(--color-text-secondary);
	}

	.block-notes {
		font-size: 12px;
		color: var(--color-text-muted);
	}

	.palette-section {
		display: grid;
		gap: var(--space-3);
		margin-top: var(--space-5);
	}

	.palette-section h2 {
		font-size: 15px;
	}

	.palette {
		display: grid;
		gap: var(--space-4);
	}

	.palette-row {
		display: grid;
		gap: var(--space-2);
	}

	.palette-row h3 {
		font-size: 13px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.blocks {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.transport {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
		margin-top: var(--space-5);
		padding-top: var(--space-4);
		border-top: 1px solid var(--color-border);
	}

	.transport .control {
		margin-left: var(--space-4);
	}

	.icon {
		display: inline-grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		color: var(--color-text);
		cursor: pointer;
		transition: background-color var(--duration);
	}

	.icon:hover:not(:disabled) {
		background: var(--color-surface-hover);
	}

	.primary {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-width: 132px;
		min-height: 40px;
		padding: var(--space-2) var(--space-4);
		border: 0;
		border-radius: var(--radius-md);
		background: var(--color-primary);
		color: var(--color-on-primary);
		font: inherit;
		font-weight: 600;
		cursor: pointer;
		transition: background-color var(--duration);
	}

	.primary:hover:not(:disabled) {
		background: var(--color-primary-hover);
	}

	.primary:active:not(:disabled) {
		background: var(--color-primary-active);
	}

	.secondary {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-height: 32px;
		padding: var(--space-1) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		color: var(--color-text);
		font: inherit;
		font-size: 13px;
		font-weight: 600;
		cursor: pointer;
	}

	.secondary:hover {
		background: var(--color-surface-hover);
	}

	button:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	button:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}

	.hint {
		font-size: 13px;
		color: var(--color-text-muted);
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

	.degrees .root .note,
	.degrees .root .interval {
		color: var(--color-primary);
	}

	@media (max-width: 900px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (max-width: 480px) {
		.lane-item {
			width: calc(50% - var(--space-2) / 2);
		}
	}
</style>
